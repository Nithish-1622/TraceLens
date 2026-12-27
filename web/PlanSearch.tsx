import { useState, useRef, useEffect } from "react";
import type { Forecast } from "./result";
import { alternatives, rank, type Option } from "./search";
import { api } from "./api";
export default function Search({
  saved,
  restore,
}: {
  saved: Forecast;
  restore: (id: number) => void;
}) {
  const [name, N] = useState(saved.specification.candidate.entry),
    [rows, R] = useState<Option[]>([]),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const stop = useRef(false);
  const current = useRef("");
  function cancel() {
    stop.current = true;
    if (current.current)
      api("forecasts/jobs/" + current.current + "/cancel", {}).catch((e) =>
        E(String(e)),
      );
  }
  useEffect(() => () => cancel(), []);
  const plans = alternatives(saved.specification, name);
  async function search() {
    stop.current = false;
    B(true);
    E("");
    R([]);
    try {
      for (const plan of plans) {
        if (stop.current) break;
        let job = await api("forecasts?parent=" + saved.id, plan.input);
        current.current = job.id;
        if (stop.current) {
          cancel();
          break;
        }
        while (!stop.current && ["Queued", "Running"].includes(job.state)) {
          await new Promise((resolve) => setTimeout(resolve, 350));
          job = await api("forecasts/jobs/" + job.id);
        }
        if (stop.current) break;
        if (job.state !== "Complete") throw Error(job.state);
        const result = await api("forecasts/" + job.version);
        R((old) => [...old, { workers: plan.workers, saved: result }]);
      }
    } catch (e) {
      E(String(e));
    } finally {
      B(false);
      current.current = "";
    }
  }
  return (
    <article>
      <h3>Architecture search</h3>
      <p>
        Vary one worker pool. Rank configurations passing every tested rate by
        fewest workers. All other candidate settings remain fixed.
      </p>
      <label>
        Pool
        <select
          disabled={busy}
          value={name}
          onChange={(e) => {
            N(e.target.value);
            R([]);
          }}
        >
          {saved.specification.candidate.nodes.map((n) => (
            <option key={n.name}>{n.name}</option>
          ))}
        </select>
      </label>
      {busy ? (
        <button onClick={cancel}>Cancel search</button>
      ) : (
        <button onClick={search}>Search {plans.length} alternatives</button>
      )}
      {error && <p role="alert">{error}</p>}
      <ol>
        {rank(rows).map((r) => (
          <li key={r.workers}>
            <button disabled={busy} onClick={() => restore(r.saved.id)}>
              #{r.saved.id} · {r.workers} workers · {r.passes ? "pass" : "miss"}{" "}
              ·{" "}
              {r.saved.report.candidate.completed
                ? r.worst.toFixed(1) + " ms worst P95"
                : "no completions"}
            </button>
          </li>
        ))}
      </ol>
    </article>
  );
}
