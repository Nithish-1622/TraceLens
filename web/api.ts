import { delivery, ticket, capture, incidents, recent } from "./preview-data";
import { comparison, sweep } from "./preview-engine";
import type { Forecast } from "./result";
import type { Sweep } from "./model";
type Job = { state: string; id: string; progress: number; version: number };
const jobs = new Map<string, Job>();
const versions: Forecast[] = JSON.parse(
  sessionStorage.getItem("network") ?? "[]",
);
const experiments: { id: number; data: string }[] = JSON.parse(
  sessionStorage.getItem("experiments") ?? "[]",
);
export async function api(path: string, body?: unknown): Promise<any> {
  if(path.startsWith("v1/architectures")){
    const key="twin.v1"
    const rows=JSON.parse(sessionStorage.getItem(key)??"[]")
    if(body){
      const item={...body,id:(rows[0]?.id??0)+1,created:new Date().toISOString()}
      sessionStorage.setItem(key,JSON.stringify([item,...rows].slice(0,30)))
      return item
    }
    if(path.startsWith("v1/architectures?trace="))return rows.filter((r:{trace:string})=>r.trace===path.split("=")[1])
    if(path==="v1/architectures")return rows
    const v=rows.find((x:{id:number})=>x.id===Number(path.split("/")[2]))
    if(!v)throw Error("Demo snapshot expired")
    return v
  }
  if (path === "workspace")
    return {
      project: "Checkout demo",
      environment: "Preview",
      version: "1.1.0-rc.4",
    };
  if (path === "spans") return recent();
  if(["tickets/stats","tickets/hold","tickets/resume"].includes(path))return delivery(path.split("/")[1]);
  if(path.startsWith("tickets/"))return ticket(path.split("/")[1]);
  if (path === "checkout")
    return capture((body as { timeout: boolean }).timeout);
  if (path === "incidents") return incidents();
  if (path.startsWith("traces/"))
    return recent().filter((s) => s.trace === path.split("/")[1]);
  if (path === "experiments") return [...experiments];
  if (path === "compare") {
    const value = {
      id: (experiments[0]?.id ?? 0) + 1,
      data: JSON.stringify(
        comparison(body as Parameters<typeof comparison>[0]),
      ),
    };
    experiments.unshift(value);
    experiments.splice(20);
    sessionStorage.setItem("experiments", JSON.stringify(experiments));
    return value;
  }
  if (path.startsWith("forecasts/jobs/")) {
    const job = jobs.get(path.split("/")[2])!;
    if (path.endsWith("/cancel") && job.state === "Running")
      job.state = "Cancelled";
    return { ...job };
  }
  if (path.startsWith("forecasts/"))
    return versions.find((v) => v.id === Number(path.split("/")[1]));
  if (!body) return [...versions];
  const input = structuredClone(body) as Sweep;
  const job: Job = {
    id: crypto.randomUUID(),
    progress: 0,
    version: 0,
    state: "Running",
  };
  jobs.set(job.id, job);
  sweep(input, (v) => {
    job.progress = v;
    return job.state === "Running";
  })
    .then((report) => {
      if (!report || job.state === "Cancelled") return;
      const version = {
        id: (versions[0]?.id ?? 0) + 1,
        created: new Date().toISOString(),
        parent: Number(path.split("=")[1]) || null,
        specification: input,
        report,
        engine: "Browser preview",
      };
      versions.unshift(version);
      versions.splice(15);
      sessionStorage.setItem("network", JSON.stringify(versions));
      job.version = version.id;
      job.progress = 100;
      job.state = "Complete";
    })
    .catch(() => (job.state = "Failed"));
  return { ...job };
}
