import { useState, useEffect } from "react";
import type { Sweep } from "./model";
import type { Forecast } from "./result";
import { api } from "./api";
type Job = { state: string; id: string; progress: number; version: number };
export function useForecast() {
  const [job, J] = useState<Job>(),
    [error, E] = useState(""),
    [saved, S] = useState<Forecast>(),
    [history, H] = useState<{ id: number; parent: number | null }[]>([]);
  const fail = (e: unknown) => E(String(e));
  async function open(id: number) {
    const record = await api("forecasts/" + id);
    S(record);
    return record as Forecast;
  }
  useEffect(() => {
    api("forecasts").then(H).catch(fail);
  }, [saved]);
  useEffect(() => {
    if (!job?.id || !["Running", "Queued"].includes(job.state)) return;
    const timer = setTimeout(async () => {
      try {
        const latest: Job = await api("forecasts/jobs/" + job.id);
        J(latest);
        if (latest.state === "Complete") await open(latest.version);
      } catch (e) {
        fail(e);
        J(undefined);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [job]);
  async function run(input: Sweep) {
    E("");
    J({ id: "", state: "Queued", progress: 0, version: 0 });
    try {
      const latest = await api(
        "forecasts" + (saved ? "?parent=" + saved.id : ""),
        input,
      );
      J(latest);
      if (latest.state === "Complete") await open(latest.version);
    } catch (e) {
      fail(e);
      J(undefined);
    }
  }
  async function cancel() {
    try {
      if (job?.id) J(await api("forecasts/jobs/" + job.id + "/cancel", {}));
    } catch (e) {
      fail(e);
    }
  }
  return {
    job,
    error,
    saved,
    history,
    open,
    run,
    cancel,
    fail,
    reset: () => S(undefined),
    busy: !!job && ["Running", "Queued"].includes(job.state),
  };
}
