import type { Span } from "./graph";
import { useEffect, useState } from "react";
import { api } from "./api";
import type { Version } from "./twin";
export default function TraceLinks({
  path,
  open,
}: {
  path: Span[];
  open: (v: Version) => void;
}) {
  const [list, L] = useState<Version[]>([]),
    [error, E] = useState("");
  const trace = path[0].trace;
  useEffect(() => {
    let alive = true;
    L([]);
    E("");
    api("v1/architectures?trace=" + trace)
      .then((v) => {
        if (alive) L(v);
      })
      .catch((e) => {
        if (alive) E(String(e));
      });
    return () => {
      alive = false;
    };
  }, [trace]);
  const byId = new Map(path.map((s) => [s.id, s]));
  return (
    <details>
      <summary>
        Request path · {path.length} spans · {list.length} linked snapshots
      </summary>
      <p>
        Reconstructed from retained spans. Overlapping times can include nested
        calls and clock skew. Saved branches are separate from historical
        observations.
      </p>
      {error && <p role="alert">{error}</p>}
      {list.map((v) => (
        <button
          key={v.id}
          onClick={() =>
            api("v1/architectures/" + v.id)
              .then(open)
              .catch((e) => E(String(e)))
          }
        >
          Inspect #{v.id} · {v.label}
        </button>
      ))}
      <table>
        <thead>
          <tr>
            {[
              "Caller",
              "Service",
              "Instance",
              "Protocol",
              "Offset (ms)",
              "Duration (ms)",
              "Span ID",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {path.map((s) => (
            <tr key={s.id} className={s.failed ? "bad" : ""}>
              <td>
                {s.parent
                  ? (byId.get(s.parent)?.service ?? "Missing parent")
                  : "Entry"}
              </td>
              <td>{s.service}</td>
              <td>{s.instance ?? "Unknown"}</td>
              <td>{s.protocol ?? "Unknown"}</td>
              <td>
                {(
                  Number(BigInt(s.nanos) - BigInt(path[0].nanos)) / 1e6
                ).toFixed(2)}
              </td>
              <td>{s.ms.toFixed(2)}</td>
              <td>{s.id}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
