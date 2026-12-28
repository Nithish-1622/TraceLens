import type { Sweep } from "./model.ts";
export function alternatives(s: Sweep, name: string) {
  const station = s.candidate.nodes.find((n) => n.name === name);
  if (!station) return [];
  const workers = station.workers;
  return [
    ...new Set(
      [1, workers - 1, workers, workers + 1, workers * 2].filter(
        (w) => w >= 1 && w <= 128,
      ),
    ),
  ].map((w) => ({
    workers: w,
    input: {
      ...s,
      base: { ...s.base, route: s.candidate },
      candidate: {
        ...s.candidate,
        nodes: s.candidate.nodes.map((n) =>
          n === station
            ? { ...n, workers: w, source: "SIMULATED" as const }
            : n,
        ),
      },
    },
  }));
}
import type { Forecast } from "./result.ts";
export type Option = { workers: number; saved: Forecast };
export function rank(options: Option[]) {
  return options
    .map((o) => {
      const points = o.saved.report.points.filter(
        (p) => p.model === "Candidate",
      );
      return {
        ...o,
        passes: points.length > 0 && points.every((p) => p.passes),
        worst: Math.max(...points.map((p) => p.high)),
      };
    })
    .sort(
      (a, b) =>
        Number(b.passes) - Number(a.passes) ||
        a.workers - b.workers ||
        a.worst - b.worst,
    );
}
