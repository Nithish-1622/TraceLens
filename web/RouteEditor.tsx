import { kinds, type Route, type Station, station } from "./model";
import { useState } from "react";
export default function RouteEditor({
  route,
  change,
  title,
}: {
  route: Route;
  change: (r: Route) => void;
  title: string;
}) {
  const [name, setName] = useState("");
  function update(n: Station, delta: Partial<Station>) {
    change({
      ...route,
      nodes: route.nodes.map((x) =>
        x === n ? { ...x, ...delta, source: "SIMULATED" } : x,
      ),
    });
  }
  return (
    <article>
      <h3>{title}</h3>
      <label>
        Entry
        <select
          value={route.entry}
          onChange={(e) => change({ ...route, entry: e.target.value })}
        >
          {route.nodes.map((n) => (
            <option key={n.name}>{n.name}</option>
          ))}
        </select>
      </label>
      {route.nodes.map((n) => (
        <details key={n.name}>
          <summary>
            {n.name} · {n.workers} workers · {n.meanMs} ms
          </summary>
          <p>
            {n.source} · {n.samples.length} calibration samples
          </p>
          <label>
            Resource
            <select
              value={n.kind}
              onChange={(e) =>
                update(n, {
                  kind: e.target.value as Station["kind"],
                  hitPercent: 0,
                })
              }
            >
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Demand
            <select
              value={n.demand}
              onChange={(e) => update(n, { demand: e.target.value })}
            >
              {[
                "FIXED",
                "EXPONENTIAL",
                "LOG_NORMAL",
                "UNIFORM",
                ...(n.samples.length ? ["EMPIRICAL"] : []),
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {(
            [
              "workers",
              "meanMs",
              "queue",
              "errorPercent",
              "hitPercent",
            ] as const
          ).map((k) =>
            k === "hitPercent" && n.kind !== "CACHE" ? null : (
              <label key={k}>
                {
                  {
                    workers: "Workers",
                    meanMs: "Mean ms",
                    queue: "Queue slots",
                    errorPercent: "Failure %",
                    hitPercent: "Hit %",
                  }[k]
                }
                <input
                  type="number"
                  step={k === "meanMs" ? 0.001 : 1}
                  min={k === "workers" ? 1 : k === "meanMs" ? 0.001 : 0}
                  max={
                    k === "queue"
                      ? 20000
                      : k === "workers"
                        ? 128
                        : k === "meanMs"
                          ? 60000
                          : 100
                  }
                  disabled={k === "meanMs" && n.demand === "EMPIRICAL"}
                  value={n[k]}
                  onChange={(e) => update(n, { [k]: +e.target.value })}
                />
              </label>
            ),
          )}
          <button
            disabled={route.nodes.length === 1}
            onClick={() => {
              const nodes = route.nodes.filter((x) => x !== n);
              change({
                entry: route.entry === n.name ? nodes[0].name : route.entry,
                nodes,
                links: route.links.filter(
                  (l) => !l.split(">").includes(n.name),
                ),
              });
            }}
          >
            Remove station
          </button>
        </details>
      ))}
      <label>
        Add station
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button
        disabled={
          !/^[a-zA-Z0-9._-]{1,80}$/.test(name) ||
          route.nodes.some((n) => n.name === name) ||
          route.nodes.length >= 32
        }
        onClick={() => {
          change({ ...route, nodes: [...route.nodes, station(name)] });
          setName("");
        }}
      >
        Add station
      </button>
      <label>
        Calls · one from&gt;to per line
        <textarea
          rows={5}
          value={route.links.join("\n")}
          onChange={(e) =>
            change({
              ...route,
              links: e.target.value ? e.target.value.split("\n") : [],
            })
          }
        />
      </label>
    </article>
  );
}
