import type { Result } from "./result";
import Playback from "./Playback";
export default function ResourceReport({
  r,
  title,
}: {
  r: Result;
  title: string;
}) {
  return (
    <article>
      <h3>{title} · first seed</h3>
      <p>
        {r.completed} completed · {r.rejected} rejected · {r.failed} failed
      </p>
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
      <Playback frames={r.frames} />
    </article>
  );
}
