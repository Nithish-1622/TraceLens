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
