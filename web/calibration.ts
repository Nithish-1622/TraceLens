import type { Span } from "./graph.ts";
import { topology } from "./graph.ts";
import { station, type Route } from "./model.ts";
export function exclusive(s: Span, trace: Span[]) {
  const ranges = trace
    .filter((c) => c.trace === s.trace && c.parent === s.id)
    .map((c) => {
      const a = Number(BigInt(c.nanos) - BigInt(s.nanos)) / 1e6;
      return [Math.max(0, a), Math.min(s.ms, a + c.ms)];
    })
    .sort(([a], [b]) => a - b);
  let cursor = 0,
    total = 0;
  for (const [a, b] of ranges) {
    total += Math.max(0, b - Math.max(a, cursor));
    cursor = Math.max(cursor, b);
  }
  return Math.max(0.001, s.ms - total);
}
export function calibrate(spans: Span[]): Route {
  const g = topology(spans);
  if (!g.nodes.length) throw Error("Capture telemetry before calibration.");
  const nodes = g.nodes.map((n) => {
    const samples = n.samples
      .filter((s) => !s.failed)
      .slice(0, 500)
      .map((s) => exclusive(s, spans))
      .filter((ms) => ms <= 60000);
    return {
      ...station(n.name),
      source: "INFERRED" as const,
      samples,
      demand: samples.length >= 5 ? "EMPIRICAL" : "FIXED",
      meanMs: samples.length
        ? Number((samples.reduce((a, b) => a + b) / samples.length).toFixed(3))
        : 10,
    };
  });
  return {
    entry:
      g.nodes.find((n) => !g.edges.some((e) => e.to === n.name))?.name ??
      nodes[0].name,
    nodes,
    links: g.edges.map((e) => e.from + ">" + e.to),
  };
}
