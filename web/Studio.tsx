import { useState, useEffect } from "react";
import { api } from "./api";
const initial = {
  replicas: 1,
  serviceMs: 15,
  connections: 3,
  databaseMs: 20,
  cachePercent: 10,
};
const workload = { rate: 80, count: 2000, seed: 42 };
const labels = {
  replicas: "Replicas",
  serviceMs: "Service (ms)",
  connections: "DB connections",
  databaseMs: "Query (ms)",
  cachePercent: "Cache hits (%)",
  rate: "Requests / s",
  count: "Requests",
  seed: "Seed",
};
type Result = {
  p50: number;
  p95: number;
  p99: number;
  throughput: number;
  serviceUtil: number;
  databaseUtil: number;
};
type Snapshot = { id: number; data: string };
type Architecture = { service: string; nodes: string[]; links: string[] };
export default function Studio(observed: Architecture) {
  const [architecture, setArchitecture] = useState(observed);
  const { service, nodes, links } = architecture;
  const [base, B] = useState(initial),
    [branch, C] = useState({ ...initial, replicas: 2 }),
    [load, L] = useState(workload),
    [history, H] = useState<Snapshot[]>([]),
    [selected, S] = useState<Snapshot>(),
    [error, E] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api("experiments")
      .then(H)
      .catch((e) => E(e.message));
  }, []);
  function fields<T extends typeof initial | typeof workload>(
    obj: T,
    change: (v: T) => void,
  ) {
    return Object.entries(obj).map(([k, v]) => (
      <label key={k}>
        {labels[k as keyof typeof labels]}
        <input
          type="number"
          required
          min={
            k === "cachePercent" || k === "seed" ? 0 : k === "count" ? 10 : 1
          }
          max={
            k === "cachePercent"
              ? 100
              : k === "count"
                ? 20000
                : k === "rate"
                  ? 5000
                  : k === "seed"
                    ? 2147483647
                    : k.endsWith("Ms")
                      ? 10000
                      : 128
          }
          value={v}
          onChange={(e) => change({ ...obj, [k]: Number(e.target.value) })}
        />
      </label>
    ));
  }
  async function compare() {
    setBusy(true);
    E("");
    try {
      const s = await api("compare", {
        baseline: base,
        candidate: branch,
        ...load,
        service,
        nodes,
        links,
        parent: selected?.id,
      });
      S(s);
      H([s, ...history].slice(0, 50));
    } catch (e) {
      E(String(e));
    } finally {
      setBusy(false);
    }
  }
  const snapshot = selected && JSON.parse(selected.data);
  const metrics: { [k: string]: string } = {
    p50: "Median · ms",
    p95: "P95 · ms",
    p99: "P99 · ms",
    throughput: "Requests / s",
    serviceUtil: "Service · %",
    databaseUtil: "Database · %",
  };
  return (
    <section>
      <h2>Simulation Studio</h2>
      <p>
        Hypothetical capacity model for {service}. Poisson arrivals, fixed
        service times, FIFO queues. Inputs are manual estimates.
      </p>
      <details>
        <summary>
          Architecture · {nodes.length} services · {links.length} links{" "}
          {selected ? " · branching from #" + selected.id : ""}
        </summary>
        <p>{nodes.join(" · ")}</p>
        {links.map((link) => (
          <div key={link}>{link.replace(">", " → ")}</div>
        ))}
        <button
          onClick={() => {
            setArchitecture(observed);
            S(undefined);
          }}
        >
          Use current topology
        </button>
      </details>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          compare();
        }}
      >
        <div className="columns">
          <article>
            <h3>Workload</h3>
            {fields(load, L)}
          </article>
          <article>
            <h3>Baseline</h3>
            {fields(base, B)}
          </article>
          <article>
            <h3>Candidate</h3>
            {fields(branch, C)}
          </article>
        </div>
        <button className="primary" disabled={busy}>
          Compare & save
        </button>{" "}
        <button type="button" onClick={() => C({ ...base })}>
          Reset candidate
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <h3>Experiment history</h3>
      {history.length === 0 && (
        <p>Run a comparison to save your first version.</p>
      )}
      <div className="history">
        {history.map((h) => (
          <button
            key={h.id}
            className={selected?.id === h.id ? "on" : ""}
            onClick={() => {
              S(h);
              const {
                baseline,
                candidate,
                service,
                nodes = [],
                links = [],
                parent,
                ...params
              } = JSON.parse(h.data).input;
              setArchitecture({ service, nodes, links });
              B(baseline);
              C(candidate);
              L(params);
            }}
          >
            #{h.id} · {JSON.parse(h.data).input.service}
          </button>
        ))}
      </div>
      {snapshot && (
        <article>
          <h3>
            Saved run #{selected?.id} · {snapshot.input.service} · seed{" "}
            {snapshot.input.seed}
          </h3>
          {snapshot.input.parent && (
            <p>Parent version #{snapshot.input.parent}</p>
          )}
          <button onClick={() => B(snapshot.input.candidate)}>
            Use candidate as baseline
          </button>
          <table>
            <thead>
              <tr>
                <th>Estimate</th>
                <th>Baseline</th>
                <th>Candidate</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(metrics).map(([key, title]) => {
                const value = (r: Result) =>
                  r[key as keyof Result] * (key.endsWith("Util") ? 100 : 1);
                const a = value(snapshot.baseline),
                  b = value(snapshot.candidate);
                return (
                  <tr key={key}>
                    <td>{title}</td>
                    <td>{a.toFixed(2)}</td>
                    <td>{b.toFixed(2)}</td>
                    <td>{(b - a).toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p>
            {snapshot.candidate.serviceUtil > 0.9
              ? "High service utilization. Test additional replicas."
              : snapshot.candidate.databaseUtil > 0.9
                ? "High database utilization. Test a larger pool."
                : "Neither modeled resource exceeded 90% utilization."}
          </p>
        </article>
      )}
    </section>
  );
}
