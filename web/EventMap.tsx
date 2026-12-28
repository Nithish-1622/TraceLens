import type { Route } from "./model";
import type { Frame } from "./result";
import { topology } from "./graph";
import { useMemo } from "react";

export default function EventMap({
  route,
  frame,
}: {
  route: Route;
  frame: Frame;
}) {
  const graph = useMemo(() => topology([], route), [route]);
  const rows = Math.max(
    ...graph.nodes.map((n) => graph.nodes.filter((x) => x.x === n.x).length),
  );
  return (
    <div className="board">
      <div
        className="eventGraph"
        style={{
          minWidth: new Set(graph.nodes.map((x) => x.x)).size * 174,
          height: Math.max(170, (rows + 1) * 82),
        }}
      >
        <svg width="100%" height="100%">
          {graph.edges.map((edge) => {
            const a = graph.nodes.find((n) => n.name === edge.from)!,
              b = graph.nodes.find((n) => n.name === edge.to)!;
            return (
              <line
                key={edge.from + ">" + edge.to}
                x1={a.x + "%"}
                y1={a.y + "%"}
                x2={b.x + "%"}
                y2={b.y + "%"}
                stroke="#60708e"
                strokeWidth={2}
              />
            );
          })}
        </svg>
        {graph.nodes.map((n) => {
          const current = n.name === frame.station;
          const bad = /failed|refused|rejected|timeout/i.test(frame.event);
          return (
            <div
              key={n.name}
              className={
                "eventNode " + (current ? (bad ? "lost" : "processing") : "")
              }
              style={{ top: n.y + "%", left: n.x + "%" }}
            >
              {n.name}
              {current && (
                <>
                  <strong>{frame.event}</strong>
                  <small>
                    R{frame.replica} · {frame.busy} busy · {frame.queued} queued
                  </small>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
