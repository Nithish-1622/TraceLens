import { findings, fork } from "./advice";
import type { Forecast } from "./result";
import type { Sweep } from "./model";
export default function Advice({
  saved,
  apply,
}: {
  saved: Forecast;
  apply: (s: Sweep) => void;
}) {
  const list = findings(saved);
  return (
    <article>
      <h3>Architectural recommendations · {list.length}</h3>
      <p>
        Evidence comes from candidate #{saved.id}, first seed. Each rule
        suggests a simulation. Effects remain uncertain until tested.
      </p>
      {!list.length && <p>No rule triggered for the modeled resources.</p>}
      {list.map((f) => (
        <details key={f.station + f.id}>
          <summary>
            {f.station} · {f.problem} · {f.id}
          </summary>
          <p>
            {f.evidence}. {f.experiment}.
          </p>
          <p>
            Assumption — {f.assumption}. Trade-off — {f.cost}.
          </p>
          <p>Verification — {f.verify}.</p>
          <button
            onClick={() => {
              apply(fork(saved.specification, f));
              window.scrollTo(0, 0);
            }}
          >
            Prepare experiment
          </button>
        </details>
      ))}
    </article>
  );
}
