import { calibrate } from "./calibration.ts";
import type { Span } from "./graph.ts";
import type { Route } from "./model.ts";

export type Version = {
  id: number;
  label: string;
  parent: number | null;
  trace: string | null;
  created: string;
  route: Route;
};
export function discovered(spans: Span[]): Route {
  const inferred = calibrate(spans);
  return {
    ...inferred,
    nodes: inferred.nodes.map((n) => ({ ...n, source: "INFERRED" })),
  };
}
export function changes(a: Route, b: Route) {
  const rows: string[] = [];
  if (a.entry !== b.entry) rows.push("Entry → " + b.entry);
  for (const n of a.nodes)
    if (!b.nodes.some((m) => m.name === n.name)) rows.push("Removed " + n.name);
  for (const n of b.nodes) {
    const before = a.nodes.find((m) => m.name === n.name);
    if (!before) {
      rows.push("Added " + n.name);
      continue;
    }
    for (const k of [
      "kind",
      "workers",
      "replicas",
      "meanMs",
      "queue",
      "hitPercent",
      "errorPercent",
      "demand",
    ] as const)
      if (
        (k === "replicas" ? (before[k] ?? 1) : before[k]) !==
        (k === "replicas" ? (n[k] ?? 1) : n[k])
      )
        rows.push(n.name + " · " + k + " " + before[k] + " → " + n[k]);
    if (JSON.stringify(n.samples) !== JSON.stringify(before.samples))
      rows.push(n.name + " · calibration changed");
  }
  for (const edge of a.links)
    if (!b.links.includes(edge)) rows.push("Removed " + edge);
  for (const edge of b.links)
    if (!a.links.includes(edge)) rows.push("Added " + edge);
  return rows;
}
export function traceFlow(path: Span[], time: number) {
  const edges = new Map<string, { fraction: number; failed: boolean }>();
  const byId = new Map(path.map((s) => [s.trace + s.id, s]));
  const active = new Set<string>();
  if (!path.length) return { edges, active };
  for (const s of path) {
    const elapsed =
      time - Number(BigInt(s.nanos) - BigInt(path[0].nanos)) / 1e6;
    if (elapsed < 0 || elapsed >= s.ms) continue;
    active.add(s.service);
    const p = byId.get(s.trace + s.parent);
    if (!p || p.service === s.service) continue;
    const key = p.service + ">" + s.service;
    edges.set(key, {
      fraction: elapsed / s.ms,
      failed: s.failed || !!edges.get(key)?.failed,
    });
  }
  return { edges, active };
}
