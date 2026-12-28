import { useMemo, useState } from "react";
import { baseline, investigate } from "./incidents";
import type { Span } from "./graph";
export default function Evidence({
  path,
  history,
  choose,
}: {
  path: Span[];
  history: Span[];
  choose: (s: string) => void;
}) {
  const [window, setWindow] = useState(30);
  const report = useMemo(
    () => investigate(path, history, window),
    [path, history, window],
  );
  const rows = path.map((s) => ({ s, base: baseline(history, s, window) }));
  return (
    <details>
      <summary>
        Investigation · {report.affected.length} affected services ·{" "}
        {report.missing} missing parents
      </summary>
      <p>
        Observed trace {path[0].trace} ·{" "}
        {new Date(Number(BigInt(path[0].nanos) / 1000000n)).toLocaleString()}
      </p>
      <label>
        Prior spans per service
        <select
          value={window}
          onChange={(e) => setWindow(Number(e.target.value))}
        >
          {[10, 30, 60, 100].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <p>
        Only earlier spans from the live window are used. Sampling coverage is
        unknown. Five samples are required. Overlapping client and server spans
        can skew estimates.
      </p>
      <table>
        <thead>
          <tr>
            {[
              "Service",
              "Samples",
              "Median ms",
              "MAD ms",
              "EWMA ms",
              "Error rate",
              "State",
            ].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ s, base: b }) => (
            <tr key={s.id}>
              <td>{s.service}</td>
              <td>{b.count}</td>
              {[b.center, b.mad, b.ewma, 100 * b.errorRate].map((v, i) => (
                <td key={i}>
                  {b.count ? v.toFixed(1) + (i === 3 ? "%" : "") : "—"}
                </td>
              ))}
              <td>{b.state}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {report.candidates.length > 0 && (
        <>
          <h3>Ranked hypotheses</h3>
          <p>
            Points reflect supporting and conflicting evidence. Correlation
            alone cannot establish causation. Check downstream logs before
            intervening.
          </p>
        </>
      )}
      {report.candidates
        .slice(0, 10)
        .map(({ s, score, upstream, contrary, late }) => (
          <div key={s.id}>
            <button onClick={() => choose(s.service)}>
              {s.service} · {score} points
            </button>
            <p>
              Span {s.id} failed after {s.ms.toFixed(1)} ms. Upstream errors:{" "}
              {upstream.join(" ← ") || "none observed"}.{" "}
              {contrary.length
                ? "Also failed downstream: " +
                  contrary.map((c) => c.service).join(", ")
                : "No failing child observed."}{" "}
              {late && "Check clock skew."}
            </p>
          </div>
        ))}
    </details>
  );
}
