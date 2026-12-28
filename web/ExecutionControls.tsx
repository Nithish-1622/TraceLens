import type { Settings, Route } from "./model";
type Policy = NonNullable<Settings["execution"]>;
export const pipeline: Policy = {
  mode: "PIPELINE",
  retries: 0,
  deadlineMs: 0,
  routing: "ROUND_ROBIN",
};
export function policyIssue(r: Route, p: Policy, demo: boolean) {
  if (r.links.length !== r.nodes.length - 1)
    return "Shared descendants need an explicit join policy. Use one upstream caller per station.";
  if (
    p.mode === "PIPELINE" &&
    new Set(r.links.map((l) => l.split(">")[0])).size !== r.links.length
  )
    return "Choose parallel, sequential or asynchronous dispatch for branching calls.";
  if (
    r.nodes.some(
      (n) =>
        !Number.isInteger(n.replicas ?? 1) ||
        (n.replicas ?? 1) < 1 ||
        (n.replicas ?? 1) > 16 ||
        !Number.isInteger(n.workers) ||
        n.workers < 1 ||
        n.workers > 128 ||
        n.queue < 0 ||
        n.queue > 20000 ||
        !Number.isInteger(n.queue),
    )
  )
    return "Check replicas (1–16), workers (1–128) and queue slots (0–20,000).";
  if (
    demo &&
    (r.nodes.some((n) => (n.replicas ?? 1) !== 1) || p.retries || p.deadlineMs)
  )
    return "Use the Java deployment for replicas, retries and deadlines.";
  if (
    !Number.isInteger(p.retries) ||
    p.retries < 0 ||
    p.retries > 3 ||
    !Number.isInteger(p.deadlineMs) ||
    p.deadlineMs < 0 ||
    p.deadlineMs > 600000
  )
    return "Use 0–3 retries and a deadline of 0–600,000 ms.";
  return "";
}
export default function ExecutionControls({
  policy: p,
  change,
  demo,
}: {
  policy: Policy;
  change: (p: Policy) => void;
  demo: boolean;
}) {
  return (
    <article>
      <h3>Call behavior · both branches</h3>
      <div className="stack">
        <select
          value={p.mode}
          aria-label="Call behavior"
          onChange={(e) => change({ ...p, mode: e.target.value })}
        >
          <option value="PIPELINE">Pipeline · one path</option>
          <option value="SEQUENTIAL">Sequential · blocking</option>
          <option value="PARALLEL">Parallel · wait for all</option>
          <option value="ASYNC">Asynchronous · publish</option>
        </select>
        {!demo && (
          <>
            <select
              aria-label="Replica routing"
              value={p.routing}
              onChange={(e) => change({ ...p, routing: e.target.value })}
            >
              <option value="ROUND_ROBIN">Round robin</option>
              <option value="LEAST_BUSY">Least busy</option>
            </select>
            <label>
              Error retries
              <input
                type="number"
                min="0"
                max="3"
                value={p.retries}
                onChange={(e) => change({ ...p, retries: +e.target.value })}
              />
            </label>
            <label>
              Deadline ms
              <input
                type="number"
                min="0"
                max="600000"
                value={p.deadlineMs}
                onChange={(e) => change({ ...p, deadlineMs: +e.target.value })}
              />
            </label>
          </>
        )}
      </div>
      <p>
        {
          {
            PIPELINE:
              "Each station releases its worker before handing off to the next.",
            SEQUENTIAL:
              "Callers hold a worker while children run in link order. A failure skips later siblings.",
            PARALLEL:
              "Callers hold a worker until all direct children return. A cache hit skips its subtree.",
            ASYNC:
              "Completion measures publisher acknowledgment. Background work drains separately. Delivery failures do not count as caller errors.",
          }[p.mode]
        }{" "}
        {demo
          ? "Browser approximation · use Java for replica routing, retries and deadlines."
          : "Retries are immediate on service errors. Zero disables the deadline. Admitted work drains after timeout."}
      </p>
    </article>
  );
}
