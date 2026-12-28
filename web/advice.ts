import type { Station, Route, Sweep } from "./model.ts";
import type { Result, Forecast } from "./result.ts";
type Metric = Result["resources"][number];
export type Finding = {
  id: string;
  station: string;
  problem: string;
  evidence: string;
  experiment: string;
  cost: string;
  assumption: string;
  verify: string;
  delta: Partial<Station>;
};
type Rule = (
  n: Station,
  m: Metric,
  r: Route,
) => Omit<Finding, "station"> | undefined;
const rules: Rule[] = [];
export function findings(record: Forecast): Finding[] {
  const route = record.specification.candidate;
  return route.nodes.flatMap((n) => {
    const m = record.report.candidate.resources.find((x) => x.name === n.name);
    if (!m || !m.visits) return [];
    return rules.flatMap((rule) => {
      const f = rule(n, m, route);
      return f ? [{ ...f, station: n.name }] : [];
    });
  });
}
export function fork(input: Sweep, f: Finding): Sweep {
  const route = input.candidate;
  return {
    ...input,
    base: { ...input.base, route },
    candidate: {
      ...route,
      nodes: route.nodes.map((n) =>
        n.name === f.station
          ? { ...n, ...f.delta, source: "SIMULATED" as const }
          : n,
      ),
    },
  };
}
rules.push((n, m, r) => {
  if (m.utilization >= 0.9 && n.workers < 128 && n.kind !== "DATABASE")
    return {
      id: "Saturation",
      problem: "Worker saturation",
      evidence: (m.utilization * 100).toFixed(1) + "% busy",
      experiment: "Add one worker",
      cost: "Additional CPU and memory",
      assumption: "Requests can execute independently",
      verify: "Lower P95 without extra loss",
      delta: { workers: n.workers + 1 },
    };
});
rules.push((n, m, r) => {
  if (n.kind === "DATABASE" && m.meanWait > 1 && n.workers < 128)
    return {
      id: "Pool",
      problem: "Database pool waiting",
      evidence: m.meanWait.toFixed(2) + " ms mean wait",
      experiment: "Add one connection",
      cost: "Additional server contention",
      assumption: "Database has spare capacity",
      verify: "Reduce waiting without increasing losses",
      delta: { workers: n.workers + 1 },
    };
});
rules.push((n, m, r) => {
  if (n.kind === "CACHE" && n.hitPercent < 70)
    return {
      id: "Cache",
      problem: "Low modeled cache coverage",
      evidence: n.hitPercent + "% assumed hits",
      experiment: "Increase modeled hits by 10 points",
      cost: "Freshness and invalidation complexity",
      assumption: "Reusable keys exist",
      verify: "Check lower downstream traffic and P95",
      delta: { hitPercent: n.hitPercent + 10 },
    };
});
rules.push((n, m, r) => {
  if (m.refused > 0 && n.queue < 20000)
    return {
      id: "Refusal",
      problem: "Requests rejected",
      evidence: m.refused + " rejected at admission",
      experiment: "Add ten queue slots",
      cost: "Longer tail latency under load",
      assumption: "Bursts are temporary",
      verify: "Compare loss and P95 together",
      delta: { queue: Math.min(20000, n.queue + 10) },
    };
});
rules.push((n, m, r) => {
  if (
    n.errorPercent > 0 &&
    r.links.filter((l) => l.endsWith(">" + n.name)).length > 1
  )
    return {
      id: "Shared",
      problem: "Shared dependency at risk",
      evidence: n.errorPercent + "% failure assumption, multiple callers",
      experiment: "Test halving failure rate",
      cost: "Redundancy may cost more",
      assumption: "Failures are independent",
      verify: "Check terminal failures and added load",
      delta: { errorPercent: Math.floor(n.errorPercent / 2) },
    };
});
rules.push((n, m, r) => {
  if (
    m.visits >= 100 &&
    m.utilization < 0.15 &&
    n.workers > 1 &&
    m.refused === 0
  )
    return {
      id: "Idle",
      problem: "Potential excess capacity",
      evidence: m.visits + " visits below 15% utilization",
      experiment: "Remove one worker",
      cost: "Less burst headroom",
      assumption: "Demand remains in the sampled range",
      verify: "All tested objectives still pass",
      delta: { workers: n.workers - 1 },
    };
});
rules.push((n, m, r) => {
  if (
    (n.kind === "QUEUE" || n.kind === "WORKER") &&
    m.peakQueue > 5 &&
    n.workers < 128
  )
    return {
      id: "Consumer",
      problem: "Consumer backlog",
      evidence: m.peakQueue + " queued at peak",
      experiment: "Add one consumer",
      cost: "More downstream concurrency",
      assumption: "Ordering permits concurrent consumption",
      verify: "Reduce peak depth and waiting time",
      delta: { workers: n.workers + 1 },
    };
});
rules.push((n, m, r) => {
  if (n.meanMs >= 50 && n.demand !== "EMPIRICAL" && m.meanWait > 0)
    return {
      id: "Latency",
      problem: "Slow service under contention",
      evidence: n.meanMs + " ms assumed demand",
      experiment: "Test a 20% demand reduction",
      cost: "Optimization engineering time",
      assumption: "The service has reducible work",
      verify: "Verify against independent measurements",
      delta: { meanMs: n.meanMs * 0.8 },
    };
});
