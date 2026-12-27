export const kinds = [
  "GATEWAY",
  "SERVICE",
  "DATABASE",
  "CACHE",
  "QUEUE",
  "WORKER",
  "EXTERNAL",
] as const;
export type Station = {
  name: string;
  kind: (typeof kinds)[number];
  source: "OBSERVED" | "DECLARED" | "SIMULATED" | "INFERRED";
  workers: number;
  meanMs: number;
  queue: number;
  demand: string;
  samples: number[];
  hitPercent: number;
  errorPercent: number;
};
export type Route = { entry: string; nodes: Station[]; links: string[] };
export type Settings = {
  route: Route;
  count: number;
  rate: number;
  thinkMs: number;
  users: number;
  workload: string;
  seed: number;
};
export type Sweep = {
  base: Settings;
  candidate: Route;
  objective: {
    p95Ms: number;
    errorPercent: number;
    utilizationPercent: number;
  };
  rates: number[];
  repeats: number;
};
export function station(name: string): Station {
  return {
    name,
    kind: "SERVICE",
    source: "DECLARED",
    workers: 2,
    meanMs: 10,
    queue: 50,
    demand: "FIXED",
    samples: [],
    hitPercent: 0,
    errorPercent: 0,
  };
}
