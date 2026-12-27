import Inventory from "./Inventory";
import DraftView from "./DraftView";
import Advice from "./AdvicePanel";
import Search from "./PlanSearch";
import { useState } from "react";
import { fixture, scenario, type Route } from "./model";
import { calibrate } from "./calibration";
import type { Span } from "./graph";
import RouteEditor from "./RouteEditor";
import { validate } from "./validate";
import { useForecast } from "./useForecast";
import Capacity from "./Capacity";
import ResourceReport from "./ResourceReport";

export default function NetworkStudio({ spans }: { spans: Span[] }) {
  const [input, change] = useState(() => scenario(fixture()));
  const { base, candidate, objective } = input;
  const { job, error, saved, history, open, run, cancel, fail, busy, reset } =
    useForecast();
  function load(graph: Route) {
    reset();
    change(scenario(graph));
  }
  function setBase(delta: Partial<typeof base>) {
    change({ ...input, base: { ...base, ...delta } });
  }
  const rates =
    base.workload === "CLOSED"
      ? [base.rate]
      : [
          ...new Set([
            Math.max(1, Math.floor(base.rate / 2)),
            base.rate,
            Math.min(10000, base.rate * 2),
          ]),
        ];
  const issue =
    validate(base.route) ||
    validate(candidate) ||
    ((candidate.nodes.length + base.route.nodes.length) *
      base.count *
      input.repeats *
      rates.length >
    2000000
      ? "Reduce the sample size or repeats to stay within two million visits."
      : "");
  return (
    <section>
      <div className="top">
        <h1>Network studio</h1>
        <div className="actions">
          <button onClick={() => load(fixture())}>Load checkout fixture</button>
          <button
            disabled={!spans.length}
            onClick={() => {
              try {
                load(calibrate(spans));
              } catch (e) {
                fail(e);
              }
            }}
          >
            Fit from live window
          </button>
        </div>
      </div>
      <p>
        Start with a declared fixture or fit successful exclusive span durations
        from the live window. Fewer than five samples use a fixed mean, with a
        10 ms fallback when absent. Worker counts and queue limits remain
        assumptions.
      </p>
      <p>
        Each request visits reachable stations once in topological order,
        serially. Cache hits end the route. Use acyclic graphs with up to 32
        stations.
      </p>
      <fieldset disabled={busy}>
        <Inventory load={load} spans={spans} route={base.route} />
        <DraftView model={candidate} />
        <div className="columns">
          <RouteEditor
            title="Baseline model"
            route={base.route}
            change={(route) => setBase({ route })}
          />
          <RouteEditor
            title="Candidate model"
            route={candidate}
            change={(candidate) => change({ ...input, candidate })}
          />
          <article>
            <h3>Experiment</h3>
            <label>
              Workload
              <select
                value={base.workload}
                onChange={(e) => setBase({ workload: e.target.value })}
              >
                {["FIXED", "POISSON", "BURST", "RAMP", "CLOSED"].map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </label>
            {(["count", "rate", "users", "thinkMs", "seed"] as const)
              .filter((k) =>
                k === "rate"
                  ? base.workload !== "CLOSED"
                  : k === "users" || k === "thinkMs"
                    ? base.workload === "CLOSED"
                    : true,
              )
              .map((k) => (
                <label key={k}>
                  {
                    {
                      count: "Requests",
                      rate: "Target / s",
                      users: "Users",
                      thinkMs: "Think ms",
                      seed: "Seed",
                    }[k]
                  }
                  <input
                    type="number"
                    value={base[k]}
                    onChange={(e) => setBase({ [k]: +e.target.value })}
                  />
                </label>
              ))}
            <label>
              Seeds (2–10)
              <input
                type="number"
                min={2}
                max={10}
                value={input.repeats}
                onChange={(e) => change({ ...input, repeats: +e.target.value })}
              />
            </label>
            <h3>Objectives</h3>
            {(["p95Ms", "errorPercent", "utilizationPercent"] as const).map(
              (k) => (
                <label key={k}>
                  {
                    {
                      p95Ms: "P95 ms",
                      errorPercent: "Loss %",
                      utilizationPercent: "Utilization %",
                    }[k]
                  }
                  <input
                    type="number"
                    value={objective[k]}
                    onChange={(e) =>
                      change({
                        ...input,
                        objective: { ...objective, [k]: +e.target.value },
                      })
                    }
                  />
                </label>
              ),
            )}
            <button
              onClick={() =>
                change({ ...input, candidate: structuredClone(base.route) })
              }
            >
              Fork baseline
            </button>
          </article>
        </div>
      </fieldset>
      {issue && <p role="alert">{issue}</p>}
      <button
        disabled={busy || !!issue}
        className="primary"
        onClick={() => run({ ...input, rates })}
      >
        Run network sweep
      </button>
      {busy && (
        <>
          <progress value={job?.progress} max={100} />
          <button onClick={cancel}>Cancel run</button>
        </>
      )}
      {job && (
        <span role="status">
          {" "}
          {job.state} · {job.progress}%
        </span>
      )}
      {error && <p role="alert">{error}</p>}
      <h3>Version history</h3>
      <div className="history">
        {history.map((h) => (
          <button
            disabled={busy}
            key={h.id}
            onClick={() =>
              open(h.id)
                .then((s) => change(s.specification))
                .catch(fail)
            }
          >
            #{h.id} {h.parent ? "from #" + h.parent : ""}
          </button>
        ))}
      </div>
      {saved && (
        <div key={saved.id}>
          <Capacity saved={saved} />
          <Advice saved={saved} apply={change} />
          <Search
            saved={saved}
            restore={(id) =>
              open(id)
                .then((s) => change(s.specification))
                .catch(fail)
            }
          />
          <ResourceReport title="Baseline" r={saved.report.baseline} />
          <ResourceReport title="Candidate" r={saved.report.candidate} />
        </div>
      )}
    </section>
  );
}
