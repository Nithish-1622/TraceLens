import { lazy, Suspense, useState } from "react";
import type { Route } from "./model";
import { topology } from "./graph";
const Scene = lazy(() => import("./Scene"));
export default function DraftView({ model }: { model: Route }) {
  const [three, T] = useState(false),
    [selected, S] = useState(""),
    [gl] = useState(
      () => !!document.createElement("canvas").getContext("webgl2"),
    );
  const node = model.nodes.find((n) => n.name === selected) ?? model.nodes[0];
  const graph = topology([], model);
  return (
    <details>
      <summary>Candidate preview · {model.nodes.length} stations</summary>
      <button disabled={!gl} onClick={() => T(!three)}>
        {three ? "Show 2D" : "Show 3D"}
      </button>
      <p>
        {node.name} · {node.kind} · {node.workers} workers · {node.source}
      </p>
      {three ? (
        <div style={{ height: 380 }}>
          <Suspense fallback="Loading scene">
            <Scene
              kinds={Object.fromEntries(
                model.nodes.map((n) => [n.name, n.kind]),
              )}
              graph={graph}
              selected={node.name}
              choose={S}
              active={[]}
            />
          </Suspense>
        </div>
      ) : (
        <div
          className="plot"
          style={{
            height: Math.max(350, graph.nodes.length * 70),
            minWidth: Math.max(400, graph.nodes.length * 125),
          }}
        >
          <svg width="100%" height="100%">
            {graph.edges.map((e) => {
              const a = graph.nodes.find((n) => n.name === e.from)!,
                b = graph.nodes.find((n) => n.name === e.to)!;
              return (
                <line
                  key={e.from + ">" + e.to}
                  x1={a.x + "%"}
                  y1={a.y + "%"}
                  x2={b.x + "%"}
                  y2={b.y + "%"}
                  stroke="#96a7ff"
                  strokeWidth="2"
                />
              );
            })}
          </svg>
          {graph.nodes.map((n) => (
            <button
              key={n.name}
              className={"node " + (n.name === node.name ? "on" : "")}
              style={{ left: n.x + "%", top: n.y + "%" }}
              onClick={() => S(n.name)}
            >
              {n.name}
            </button>
          ))}
        </div>
      )}
    </details>
  );
}
