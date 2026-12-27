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
