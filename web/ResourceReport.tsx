import type { Route } from "./model";
import type { Result } from "./result";
import Playback from "./Playback";
export default function ResourceReport({
  r,
  title,
  route,
}: {
  r: Result;
  route: Route;
  title: string;
}) {
  return (
    <article>
      <h3>{title} · first seed</h3>
      <p>
        {r.completed} completed · {r.rejected} rejected · {r.failed} failed
      </p>
      <p>
        {r.completed
          ? ["p50", "p95", "p99"]
              .map(
                (k) =>
                  k.toUpperCase() +
                  " " +
                  (r[k as "p50" | "p95" | "p99"]?.toFixed(2) ?? "—") +
                  " ms",
              )
              .join(" · ")
          : "No successful responses"}{" "}
        · {r.throughput.toFixed(2)} completed/s
      </p>
      {r.timeouts !== undefined && (
        <p>
          {r.timeouts} deadline failures (included in failed) ·{" "}
          {r.deliveryFailures} background delivery failures
        </p>
      )}
      <table>
        <thead>
          <tr>
            {[
              "Station",
              "Utilization",
              "Peak queue",
              "Wait ms",
              "Rejected",
            ].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.resources.map((w) => (
            <tr key={w.name}>
              <td>{w.name}</td>
              <td>
                <meter min={0} max={1} value={w.utilization} />{" "}
                {(100 * w.utilization).toFixed(1)}%
              </td>
              <td>{w.peakQueue}</td>
              <td>{w.meanWait.toFixed(2)}</td>
              <td>{w.refused}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Playback route={route} frames={r.frames} />
    </article>
  );
}
