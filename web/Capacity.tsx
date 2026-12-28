import { changes } from "./twin";
import type { Forecast } from "./result";
export default function Capacity({ saved }: { saved: Forecast }) {
  const {
    specification: s,
    report: { points },
  } = saved;
  const closed = s.base.workload === "CLOSED";
  return (
    <article>
      <h2>Capacity envelope · #{saved.id}</h2>
      <p>
        {s.architecture ? "Architecture #" + s.architecture + " · " : ""}
        {s.base.execution?.mode ?? "Legacy model"} ·{" "}
        {changes(s.base.route, s.candidate).join(" · ") ||
          "Same station settings"}
      </p>
      <p>
        First seed · candidate minus baseline ·{" "}
        {saved.report.baseline.completed && saved.report.candidate.completed
          ? (saved.report.candidate.p95 - saved.report.baseline.p95).toFixed(
              2,
            ) + " ms P95"
          : "P95 unavailable"}{" "}
        ·{" "}
        {(
          saved.report.candidate.throughput - saved.report.baseline.throughput
        ).toFixed(2)}{" "}
        completed/s
      </p>
      <p>
        {saved.engine} · {s.repeats} paired seeds starting at {s.base.seed}. P95
        ≤ {s.objective.p95Ms} ms · errors ≤ {s.objective.errorPercent}% ·
        utilization ≤ {s.objective.utilizationPercent}%.
        {s.objective.minimumThroughput != null &&
          " Throughput ≥ " + s.objective.minimumThroughput + "/s."}
        {s.objective.maximumQueue != null &&
          " Queue ≤ " + s.objective.maximumQueue + " per replica."}
      </p>
      {!closed &&
        ["Baseline", "Candidate"].map((model) => {
          const max = Math.max(
            0,
            ...points
              .filter((p) => p.model === model && p.passes)
              .map((p) => p.offered),
          );
          return (
            <p key={model}>
              {model} · highest tested passing rate{" "}
              {max ? max + " req/s" : "none"}
            </p>
          );
        })}
      <table>
        <thead>
          <tr>
            {[
              "Branch",
              closed ? "Users" : "Offered / s",
              "P95 range · ms",
              "Mean completed / s",
              "Mean lost",
              "All seeds pass",
            ].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.model + p.offered}>
              <td>{p.model}</td>
              <td>{closed ? s.base.users : p.offered}</td>
              <td>
                {p.completedRuns
                  ? p.low.toFixed(1) + " – " + p.high.toFixed(1)
                  : "No completions"}
                <span
                  className="capacitybar"
                  style={{
                    width:
                      (100 * p.high) /
                        Math.max(1, ...points.map((x) => x.high)) +
                      "%",
                    background:
                      p.high > s.objective.p95Ms ? "#ef9479" : "#94afff",
                  }}
                />
              </td>
              <td>{p.throughput.toFixed(1)}</td>
              <td>{p.error.toFixed(2)}%</td>
              <td className={p.passes ? "good" : "bad"}>
                {p.passes ? "Yes" : "No"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Observed simulation ranges across seeds with completions. Failed and
        rejected requests count toward losses. These estimates have no
        guaranteed prediction coverage.
      </p>
    </article>
  );
}
