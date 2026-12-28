import { useState } from "react";
import { station, kinds, type Route, type Station } from "./model";
import { changes } from "./twin";
import { topology } from "./graph";
import { validate } from "./validate";
import { profile } from "./service";
export default function Builder({
  route,
  base,
  change,
  demo,
}: {
  route: Route;
  base: Route;
  demo: boolean;
  change: (r: Route) => void;
}) {
  const [selection, S] = useState(route.entry),
    [attach, A] = useState(false),
    [msg, M] = useState("");
  const n = route.nodes.find((x) => x.name === selection) ?? route.nodes[0];
  const g = topology([], route);
  const diff = changes(base, route);
  function update(p: Partial<Station>) {
    change({
      ...route,
      nodes: route.nodes.map((x) =>
        x === n ? { ...x, ...p, source: "SIMULATED" } : x,
      ),
    });
  }
  function add(k: Station["kind"]) {
    if (route.nodes.length >= 32) return M("32 station limit");
    let i = 1;
    while (route.nodes.some((x) => x.name === k.toLowerCase() + i)) i++;
    const name = k.toLowerCase() + i;
    change({
      ...route,
      nodes: [
        ...route.nodes,
        { ...station(name), source: "SIMULATED", kind: k },
      ],
      links: [...route.links, n.name + ">" + name],
    });
    S(name);
    A(false);
    M("");
  }
  function pick(name: string) {
    if (!attach) {
      S(name);
      M("");
      return;
    }
    const link = n.name + ">" + name;
    const next = {
      ...route,
      links: route.links.includes(link)
        ? route.links.filter((l) => l !== link)
        : [...route.links, link],
    };
    const issue = validate(next);
    if (issue && issue.includes("cycle")) M(issue);
    else {
      change(next);
      M("");
    }
    A(false);
  }
  return (
    <article>
      <div className="toolbar">
        <h3>Candidate branch</h3>
        <button onClick={() => change(structuredClone(base))}>
          Reset to baseline
        </button>
      </div>
      <p>
        Choose a parent, then click a resource or drag it onto the canvas. New
        stations inherit a call from the selection.
      </p>
      <div className="chiprow">
        {kinds.map((k) => (
          <button
            key={k}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", k)}
            onClick={() => add(k)}
          >
            + {k.toLowerCase()}
          </button>
        ))}
      </div>
      <div className="builder">
        <div
          className="board"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const k = kinds.find(
              (v) => v === e.dataTransfer.getData("text/plain"),
            );
            if (k) add(k);
          }}
        >
          <div
            className="plot"
            style={{
              minWidth: new Set(g.nodes.map((x) => x.x)).size * 175,
              minHeight: Math.max(
                315,
                ...g.nodes.map(
                  (x) => g.nodes.filter((y) => x.x === y.x).length * 135 + 130,
                ),
              ),
            }}
          >
            <svg width="100%" height="100%">
              <defs>
                <marker
                  id="tip"
                  orient="auto"
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                >
                  <path d="M0 0L6 3 0 6Z" fill="#9badde" />
                </marker>
              </defs>
              {g.edges.map((e) => {
                const a = g.nodes.find((x) => x.name === e.from)!,
                  b = g.nodes.find((x) => x.name === e.to)!;
                return (
                  <g key={e.from + ">" + e.to}>
                    <line
                      x1={a.x + "%"}
                      y1={a.y + "%"}
                      x2={b.x + "%"}
                      y2={b.y + "%"}
                      stroke="#7086b7"
                      strokeWidth="2"
                    />
                    <line
                      x1={a.x + "%"}
                      y1={a.y + "%"}
                      x2={(a.x + b.x) / 2 + "%"}
                      y2={(a.y + b.y) / 2 + "%"}
                      markerEnd="url(#tip)"
                      stroke="#7086b7"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </svg>
            {g.nodes.map((x) => {
              const m = route.nodes.find((y) => y.name === x.name)!,
                { Icon, color } = profile(m.name);
              return (
                <button
                  key={x.name}
                  aria-label={"Edit " + x.name}
                  className={
                    "node " +
                    (n === m ? "on " : "") +
                    (m.errorPercent ? "fault" : "")
                  }
                  style={{ left: x.x + "%", top: x.y + "%" }}
                  onClick={() => pick(x.name)}
                >
                  <Icon color={color} />
                  {x.name}
                  <small>
                    {m.kind} · {m.replicas ?? 1} × {m.workers}
                  </small>
                  {m.errorPercent > 0 && (
                    <span className="bad">{m.errorPercent}% fault</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div className="properties">
          <small>
            {n.source} · {n.samples.length} samples
          </small>
          <h2>{n.name}</h2>
          <label>
            Replicas
            <input
              disabled={demo}
              type="number"
              min={1}
              max={16}
              value={n.replicas ?? 1}
              onChange={(e) => update({ replicas: +e.target.value })}
            />
          </label>
          <label>
            {n.kind === "DATABASE" ? "Connections" : "Workers"}
            <input
              aria-label="Branch workers"
              type="number"
              min={1}
              max={128}
              value={n.workers}
              onChange={(e) => update({ workers: +e.target.value })}
            />
          </label>
          <label>
            Queue slots
            <input
              type="number"
              min={0}
              max={20000}
              value={n.queue}
              onChange={(e) => update({ queue: +e.target.value })}
            />
          </label>
          <button className={attach ? "on" : ""} onClick={() => A(!attach)}>
            {attach ? "Pick a target" : "Toggle connection"}
          </button>
          <button
            disabled={n.name === route.entry}
            onClick={() => {
              change({
                ...route,
                nodes: route.nodes.filter((x) => x !== n),
                links: route.links.filter(
                  (l) => !l.split(">").includes(n.name),
                ),
              });
              S(route.entry);
            }}
          >
            Remove
          </button>
          <h3>Failure lab · virtual only</h3>
          <div className="chiprow">
            <button onClick={() => update({ errorPercent: 100 })}>
              Outage
            </button>
            <button
              onClick={() =>
                update({
                  meanMs: Math.min(60000, n.meanMs * 3),
                  demand: "FIXED",
                  samples: [],
                })
              }
            >
              3× latency
            </button>
            <button onClick={() => update({ workers: 1, queue: 0 })}>
              Constrain pool
            </button>
            {n.kind === "CACHE" && (
              <button onClick={() => update({ hitPercent: 0 })}>
                Force misses
              </button>
            )}
            <button onClick={() => update({ errorPercent: 0 })}>
              Clear errors
            </button>
          </div>
        </div>
      </div>
      {msg && <p role="alert">{msg}</p>}
      <p aria-live="polite">
        {diff.join(" · ") || "Identical station settings and links"}
      </p>
    </article>
  );
}
