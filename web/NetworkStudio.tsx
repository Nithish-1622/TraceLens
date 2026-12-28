import ExecutionControls, { pipeline, policyIssue } from "./ExecutionControls";
import Versions from "./Versions";
import Builder from "./Builder";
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

export default function NetworkStudio({
  spans,
  initial,
  demo,
}: {
  spans: Span[];
  initial?: { route: Route; trace?: string; id?: number };
  demo: boolean;
}) {
  const [parent, setParent] = useState<number | undefined>(initial?.id),
    [origin, setOrigin] = useState(initial?.trace);
  const [input, change] = useState(() =>
    initial
      ? {
          ...scenario(initial.route),
          candidate: structuredClone(initial.route),
        }
      : scenario(fixture()),
  );
  const { base, candidate, objective } = input;
  const { job, error, saved, history, open, run, cancel, fail, busy, reset } =
    useForecast();
  function load(graph: Route, id?: number) {
    setParent(id);
    setOrigin(undefined);
    reset();
    change({ ...scenario(graph), candidate: structuredClone(graph) });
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
  const policy = base.execution ?? pipeline;
  const issue =
    (objective.maximumQueue != null &&
    (!Number.isInteger(objective.maximumQueue) ||
      objective.maximumQueue < 0 ||
      objective.maximumQueue > 20000)
      ? "Peak queue must be an integer from 0 to 20,000."
      : "") ||
    ((objective.minimumThroughput ?? 0) < 0 ||
    (objective.minimumThroughput ?? 0) > 1e9
      ? "Invalid throughput objective."
      : "") ||
    validate(base.route) ||
    validate(candidate) ||
    policyIssue(base.route, policy, demo) ||
    policyIssue(candidate, policy, demo) ||
    (Math.max(base.route.nodes.length, candidate.nodes.length) *
      base.count *
      (policy.retries + 1) >
    200000
      ? "Maximum 200,000 potential visits per run."
      : "") ||
    ((candidate.nodes.length + base.route.nodes.length) *
      base.count *
      input.repeats *
      rates.length *
      (policy.retries + 1) >
    2000000
      ? "Reduce the sample size or repeats to stay within two million visits."
      : "");
  return (
    <section>
      <div className="top">
        <h1>Simulation Studio</h1>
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
            Fit from trace window
          </button>
        </div>
      </div>
      <p>
        Start with a declared fixture or fit successful exclusive span durations
        from the current window. Fewer than five samples use a fixed mean, with
        a 10 ms fallback when absent. Worker counts and queue limits remain
        assumptions.
      </p>
      <fieldset disabled={busy}>
        <Versions
          candidate={candidate}
          parent={parent}
          trace={origin}
          restore={load}
          select={setParent}
        />
        <ExecutionControls
          demo={demo}
          policy={policy}
          change={(execution) => setBase({ execution })}
        />
        <Builder
          demo={demo}
          route={candidate}
          base={base.route}
          change={(candidate) => change({ ...input, candidate })}
        />
        <Inventory load={load} spans={spans} route={candidate} />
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
            <p>
              {base.workload === "CLOSED"
                ? "Concurrent users wait for completion and think time before sending again."
                : "Arrival rate sets offered requests per second. Requests sets the total, not concurrency."}
            </p>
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
            {(["minimumThroughput", "maximumQueue"] as const).map((k) => (
              <label key={k}>
                {k === "maximumQueue"
                  ? "Peak queue / replica"
                  : "Minimum completed/s"}
                <input
                  type="number"
                  min="0"
                  placeholder="No limit"
                  value={objective[k] ?? ""}
                  onChange={(e) =>
                    change({
                      ...input,
                      objective: {
                        ...objective,
                        [k]: e.target.value === "" ? null : +e.target.value,
                      },
                    })
                  }
                />
              </label>
            ))}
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
        onClick={() =>
          run({
            ...input,
            base: { ...base, execution: policy },
            rates,
            architecture: parent,
          })
        }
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
                .then((s) => {
                  setParent(s.specification.architecture ?? undefined);
                  setOrigin(undefined);
                  change(s.specification);
                })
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
                .then((s) => {
                  setParent(s.specification.architecture ?? undefined);
                  setOrigin(undefined);
                  change(s.specification);
                })
                .catch(fail)
            }
          />
          <ResourceReport
            route={saved.specification.base.route}
            title="Baseline"
            r={saved.report.baseline}
          />
          <ResourceReport
            route={saved.specification.candidate}
            title="Candidate"
            r={saved.report.candidate}
          />
        </div>
      )}
    </section>
  );
}
