import { parse } from "yaml";
import { station, kinds, type Route, type Station } from "./model.ts";
type Inventory = {
  route: Route;
  source: string;
  metadata: { name: string; replicas: number; generation?: number }[];
};
function validName(n: unknown): string {
  if (typeof n !== "string" || !/^[A-Za-z0-9._-]{1,80}$/.test(n))
    throw Error("Invalid service name");
  return n;
}
function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw Error("Expected a JSON object");
  return v as Record<string, unknown>;
}
function integer(x: unknown, min: number, max: number) {
  if (typeof x !== "number" || !Number.isInteger(x) || x < min || x > max)
    throw Error("Invalid capacity or revision");
  return x;
}
export function manifest(text: string): Inventory {
  if (text.length > 1048576) throw Error("File exceeds 1 MiB");
  const data = record(
    text.trimStart().startsWith("{")
      ? JSON.parse(text)
      : parse(text, { maxAliasCount: 0, uniqueKeys: true }),
  );
  if (Array.isArray(data.data)) return jaeger(data.data);
  if (data.format === "docker" || data.format === "kubernetes") {
    if (!Array.isArray(data.services) || data.services.length > 32)
      throw Error("Invalid inventory");
    const metadata = data.services.map((s) => {
      const raw = record(s);
      return {
        name: validName(raw.name),
        replicas: integer(raw.replicas, 0, 100000),
        generation:
          raw.generation === undefined
            ? undefined
            : integer(raw.generation, 0, Number.MAX_SAFE_INTEGER),
      };
    });
    const { route } = manifest(
      JSON.stringify({
        format: "tracelens",
        services: metadata.map(({ name }) => ({ name })),
      }),
    );
    route.nodes.forEach((n) => (n.source = "OBSERVED"));
    return { source: data.format, metadata, route };
  }
  if (data.format !== "tracelens") throw Error("Unsupported format");
  if (
    !Array.isArray(data.services) ||
    !data.services.length ||
    data.services.length > 32
  )
    throw Error("Use 1–32 services");
  const nodes: Station[] = data.services.map((item) => {
    const raw = record(item);
    const node = station(validName(raw.name));
    if (raw.kind !== undefined) {
      const kind = kinds.find((k) => k === raw.kind);
      if (!kind) throw Error("Unknown resource type");
      node.kind = kind;
    }
    if (raw.queue !== undefined) node.queue = integer(raw.queue, 0, 20000);
    if (raw.replicas !== undefined)
      node.replicas = integer(raw.replicas, 1, 16);
    if (raw.errorPercent !== undefined)
      node.errorPercent = integer(raw.errorPercent, 0, 100);
    if (raw.hitPercent !== undefined)
      node.hitPercent = integer(
        raw.hitPercent,
        0,
        node.kind === "CACHE" ? 100 : 0,
      );
    if (raw.samples !== undefined) {
      if (
        !Array.isArray(raw.samples) ||
        raw.samples.length > 500 ||
        raw.samples.some((v) => typeof v !== "number" || !(v > 0 && v <= 60000))
      )
        throw Error("Invalid samples");
      node.samples = raw.samples;
    }
    if (raw.demand !== undefined) {
      if (
        typeof raw.demand !== "string" ||
        ![
          "FIXED",
          "UNIFORM",
          "EXPONENTIAL",
          "LOG_NORMAL",
          "EMPIRICAL",
        ].includes(raw.demand) ||
        (raw.demand === "EMPIRICAL" && !node.samples.length)
      )
        throw Error("Invalid distribution");
      node.demand = raw.demand;
    }
    if (raw.workers !== undefined) node.workers = integer(raw.workers, 1, 128);
    if (raw.meanMs !== undefined) {
      if (
        typeof raw.meanMs !== "number" ||
        !(raw.meanMs > 0 && raw.meanMs <= 60000)
      )
        throw Error("Invalid mean latency");
      node.meanMs = raw.meanMs;
    }
    return node;
  });
  const names = new Set(nodes.map((n) => n.name));
  if (names.size !== nodes.length) throw Error("Duplicate service");
  const entry = validName(data.entry ?? nodes[0].name);
  if (!names.has(entry)) throw Error("Missing entry");
  const edges = data.links ?? [];
  if (!Array.isArray(edges) || edges.length > 96) throw Error("Invalid links");
  const links = edges.map((l) => {
    if (
      typeof l !== "string" ||
      l.split(">").length !== 2 ||
      l.split(">").some((n) => !names.has(n))
    )
      throw Error("Unknown endpoint");
    return l;
  });
  return { source: data.format, metadata: [], route: { nodes, entry, links } };
}

function jaeger(traces: unknown[]): Inventory {
  const names = new Set<string>(),
    links = new Set<string>();
  let count = 0;
  for (const trace of traces) {
    const t = record(trace),
      services = record(t.processes);
    if (!Array.isArray(t.spans)) throw Error("Missing trace spans");
    const owners = new Map<string, string>();
    for (const item of t.spans) {
      const s = record(item);
      if (
        ++count > 2000 ||
        typeof s.spanID !== "string" ||
        typeof s.processID !== "string" ||
        owners.has(s.spanID)
      )
        throw Error("Invalid trace span");
      const name = validName(record(services[s.processID]).serviceName);
      owners.set(s.spanID, name);
      names.add(name);
    }
    for (const item of t.spans) {
      const s = record(item);
      const to = owners.get(String(s.spanID));
      if (Array.isArray(s.references))
        for (const ref of s.references) {
          const r = record(ref);
          if (r.refType !== "CHILD_OF" || r.traceID !== s.traceID) continue;
          const from = owners.get(String(r.spanID));
          if (from && to && from !== to) links.add(from + ">" + to);
        }
    }
  }
  const entry = [...names].find(
    (n) => ![...links].some((l) => l.endsWith(">" + n)),
  );
  const { route } = manifest(
    JSON.stringify({
      format: "tracelens",
      entry,
      services: [...names].map((name) => ({ name })),
      links: [...links],
    }),
  );
  route.nodes.forEach((n) => (n.source = "OBSERVED"));
  return { source: "Jaeger", route, metadata: [] };
}
