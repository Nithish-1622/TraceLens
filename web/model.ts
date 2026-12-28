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
  replicas?: number;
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
  execution?: {
    mode: string;
    retries: number;
    deadlineMs: number;
    routing: string;
  };
  route: Route;
  count: number;
  rate: number;
  thinkMs: number;
  users: number;
  workload: string;
  seed: number;
};
export type Sweep = {
  architecture?: number;
  base: Settings;
  candidate: Route;
  objective: {
    p95Ms: number;
    errorPercent: number;
    utilizationPercent: number;
    minimumThroughput?: number | null;
    maximumQueue?: number | null;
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
export function fixture(): Route {
  return {
    entry: "gateway",
    nodes: [
      { ...station("gateway"), kind: "GATEWAY" },
      station("orders"),
      { ...station("cache"), kind: "CACHE", hitPercent: 40 },
      { ...station("database"), kind: "DATABASE", meanMs: 25 },
    ],
    links: ["gateway>orders", "orders>cache", "cache>database"],
  };
}
export function scenario(route: Route): Sweep {
  return {
    base: {
      route,
      count: 500,
      rate: 50,
      workload: "POISSON",
      users: 20,
      thinkMs: 100,
      seed: 42,
    },
    candidate: {
      ...route,
      nodes: route.nodes.map((n) => ({
        ...n,
        workers: Math.min(128, n.workers + 1),
        source: "SIMULATED",
      })),
    },
    objective: { p95Ms: 250, errorPercent: 1, utilizationPercent: 90 },
    rates: [25, 50, 100],
    repeats: 3,
  };
}
