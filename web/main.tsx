import Tickets from "./Tickets";
import TraceLinks from "./TraceLinks";
import Connect from "./Connect";
import Inspect from "./Inspect";
import { traceFlow, discovered } from "./twin";
import type { Route } from "./model";
import { validate } from "./validate";
import {
  Plug,
  History,
  PanelLeft,
  Maximize,
  Search,
  GitFork,
} from "lucide-react";
import NetworkStudio from "./NetworkStudio";
import Evidence from "./Evidence";
import { subscribe } from "./live";
import { lazy, Suspense, useState, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Boxes,
  Workflow,
  FlaskConical,
  Play,
  Activity,
  TriangleAlert,
  Network,
  RotateCcw,
} from "lucide-react";
import { topology, suspected, type Span } from "./graph";
import { profile } from "./service";
import Studio from "./Studio";
import { api } from "./api";
import "./style.css";
import "./workspace.css";
const Scene = lazy(() => import("./Scene"));
const gl = !!document.createElement("canvas").getContext("webgl2");
const fmt = (v: number) => v.toFixed(1) + " ms";
function App() {
  const [workspace, W] = useState<{
    project: string;
    environment: string;
    version: string;
  }>();
  useEffect(() => {
    api("workspace")
      .then(W)
      .catch((e) => E(String(e)));
  }, []);
  const [keep, keepStudio] = useState(false);
  const [connect, C] = useState(false),
    [fold, F] = useState(false),
    [speed, V] = useState(1),
    [query, Q] = useState(""),
    [draft, D] = useState<{
      route: Route;
      trace?: string;
      id?: number;
      key: number;
    }>(),
    [camera, K] = useState("Orbit"),
    [reset, Z] = useState(0);
  const [network, setNetwork] = useState(false);
  const [tickets, showTickets] = useState(
    new URLSearchParams(location.search).has("tickets"),
  );
  const [allSpans, set] = useState<Span[]>([]),
    [selected, choose] = useState(""),
    [trace, T] = useState(""),
    [mode, M] = useState(gl && innerWidth > 900 ? "3D" : "Map"),
    [studio, S] = useState(false),
    [error, E] = useState(""),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [progress, P] = useState(1),
    [playing, R] = useState(false);
  const [tick, restart] = useState(0);
  const [archive, setArchive] = useState<Span[]>([]);
  const [incidents, setIncidents] = useState<
    { trace: string; nanos: string; affected: number }[]
  >([]);
  async function openIncident(id: string) {
    try {
      const data = await api("traces/" + id);
      if (!data.length) throw Error("Trace expired");
      setArchive(data);
      showTickets(data.some((s: Span) => s.service === "cdn-edge"));
      T(id);
      P(0);
      restart((t) => t + 1);
      R(true);
    } catch (e) {
      N(String(e));
    }
  }
  const spans = useMemo(() => {
    const ticketIds = new Set(
      allSpans.filter((s) => s.service === "cdn-edge").map((s) => s.trace),
    );
    return allSpans.filter((s) => ticketIds.has(s.trace) === tickets);
  }, [tickets, allSpans]);
  const [status, setStatus] = useState("Connecting");
  useEffect(() => subscribe(set, E, setStatus), []);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - (progress * 4000) / speed;
    const timer = setInterval(() => {
      const p = Math.min(1, ((performance.now() - start) * speed) / 4000);
      P(p);
      if (p === 1) R(false);
    }, 32);
    return () => clearInterval(timer);
  }, [playing, speed, tick, trace || spans[0]?.trace]);
  async function checkout(timeout: boolean) {
    B(true);
    N("Sending request…");
    try {
      const { status } = await api("checkout", { timeout });
      N(
        "Checkout · HTTP " +
          status +
          (demo ? " · synthetic trace" : " · awaiting telemetry"),
      );
      T("");
      P(1);
      R(false);
      setTimeout(() => N(""), 5000);
    } catch (e) {
      N(String(e));
    } finally {
      B(false);
    }
  }
  const { visible, ids, current, path, graph } = useMemo(() => {
    const visible =
      archive.length && trace === archive[0].trace
        ? [...archive, ...spans.filter((s) => s.trace !== trace)]
        : spans;
    const ids = [...new Set(visible.map((s) => s.trace))];
    const current = ids.includes(trace) ? trace : ids[0];
    const path = visible.filter((s) => s.trace === current).reverse();
    const graph = topology(trace && current === trace ? path : spans);
    return { visible, ids, current, path, graph };
  }, [archive, trace, spans]);
  const latest = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (
      current &&
      latest.current !== current &&
      !trace &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      P(0);
      restart((t) => t + 1);
      R(true);
    }
    latest.current = current;
  }, [current, trace]);
  const node = graph.nodes.find((n) => n.name === selected) ?? graph.nodes[0];
  const Icon = profile(node?.name ?? "").Icon;
  const offset = (s: Span) =>
    Number(BigInt(s.nanos) - BigInt(path[0].nanos)) / 1e6;
  const duration = Math.max(0.001, ...path.map((s) => offset(s) + s.ms));
  const flow = traceFlow(path, progress * duration),
    active = [...flow.active];
  const demo = status === "Demo";
  function show(view: string) {
    if (view === "network") keepStudio(true);
    C(view === "connect");
    S(view === "single");
    setNetwork(view === "network");
    window.scrollTo(0, 0);
    if (view === "incidents" || view === "timeline")
      requestAnimationFrame(() => {
        const el = document.getElementById(view);
        if (el instanceof HTMLDetailsElement) el.open = true;
        el?.scrollIntoView({ block: "center" });
      });
  }
  function fork() {
    try {
      const route = discovered(trace ? path : spans),
        issue = validate(route);
      if (issue) throw Error(issue + " Select a single compatible trace.");
      D({ route, key: Date.now(), trace: trace || undefined });
      show("network");
    } catch (e) {
      N(String(e));
    }
  }
  function step(direction: number) {
    R(false);
    setArchive(path.slice().reverse());
    T(current);
    const times = [
      ...new Set(
        path
          .flatMap((s) => [offset(s), offset(s) + s.ms])
          .map((t) => t / duration),
      ),
    ].sort((a, b) => a - b);
    P(
      direction > 0
        ? (times.find((t) => t > progress) ?? 1)
        : (times.reverse().find((t) => t < progress) ?? 0),
    );
  }
  const suspect = suspected(path)[0];
  const lookup = (name: string) => graph.nodes.find((n) => n.name === name)!;
  return (
    <>
      <div className={"desk " + (fold ? "fold" : "")}>
        <header>
          <button aria-label="Toggle navigation" onClick={() => F(!fold)}>
            <PanelLeft />
          </button>
          <a aria-label="TraceLens home" className="wordmark" href="/">
            <img src="/tracelens.png" width="35" alt="" />
            TraceLens
          </a>
          <button
            className="scope"
            title="Project and environment settings"
            onClick={() => show("connect")}
          >
            {workspace
              ? (tickets ? "Ticket booking" : workspace.project) +
                " / " +
                workspace.environment +
                " · v" +
                workspace.version
              : "Workspace"}
          </button>
          <div className="find">
            <Search size={16} />
            <input
              type="search"
              list="services"
              aria-label="Find service"
              placeholder="Find service"
              value={query}
              onChange={(e) => {
                Q(e.target.value);
                if (graph.nodes.some((n) => n.name === e.target.value)) {
                  choose(e.target.value);
                  show("map");
                }
              }}
            />
            <datalist id="services">
              {graph.nodes.map((n) => (
                <option key={n.name}>{n.name}</option>
              ))}
            </datalist>
          </div>
          <small className={error ? "bad" : "good"}>
            ● {error ? "Disconnected" : status}
          </small>
        </header>
        <nav className="rail">
          <small>OBSERVE</small>
          <button
            className={!connect && !network && !studio && !trace ? "on" : ""}
            onClick={() => {
              T("");
              show("map");
            }}
          >
            <Workflow />
            Architecture
          </button>
          <button onClick={() => show("incidents")}>
            <TriangleAlert />
            Incidents
          </button>
          <button
            disabled={!current}
            className={trace && !network && !studio && !connect ? "on" : ""}
            onClick={() => show("timeline")}
          >
            <History />
            Trace replay
          </button>
          <small>EXPERIMENT</small>
          <button
            className={network || studio ? "on" : ""}
            onClick={() => show("network")}
          >
            <FlaskConical />
            Simulation Studio
          </button>
          <button disabled={!node} onClick={fork}>
            <GitFork />
            Fork architecture
          </button>
          <small>WORKSPACE</small>
          <button
            className={connect ? "on" : ""}
            onClick={() => show("connect")}
          >
            <Plug />
            Integrations
          </button>
        </nav>
        <main>
          <div className="source">
            {demo
              ? "Synthetic traces · Browser simulation · Saved in this tab only"
              : "OTLP · " +
                (spans.length
                  ? spans.length + " retained spans"
                  : "Awaiting spans") +
                " · Java simulation"}{" "}
            {trace && !network && !studio && !connect ? " / Replay" : ""}
          </div>
          {error && <p role="alert">{error}</p>}
          {(network || studio) && (
            <div className="actions">
              <button
                className={network ? "on" : ""}
                onClick={() => show("network")}
              >
                Architecture experiment
              </button>
              <button
                className={studio ? "on" : ""}
                onClick={() => show("single")}
              >
                Single service
              </button>
            </div>
          )}
          {(network || draft || keep) && (
            <div hidden={!network}>
              <NetworkStudio
                key={draft?.key}
                spans={spans}
                initial={draft}
                demo={demo}
              />
            </div>
          )}
          {connect ? (
            <Connect
              spans={spans}
              status={error ? "Disconnected" : status}
              done={() => show("map")}
            />
          ) : network ? null : studio ? (
            <Studio
              service={node?.name ?? "service"}
              nodes={graph.nodes.map((n) => n.name)}
              links={graph.edges.map((e) => e.from + ">" + e.to)}
            />
          ) : (
            <>
              <div className="top">
                <div>
                  <h1>Service topology</h1>
                </div>
                <div className="actions">
                  <button
                    onClick={() => {
                      showTickets(!tickets);
                      T("");
                      choose("");
                      setArchive([]);
                      R(false);
                      P(1);
                    }}
                  >
                    {tickets ? "Back to checkout" : "Ticket booking"}
                  </button>
                  {!tickets && (
                    <>
                      <button disabled={busy} onClick={() => checkout(true)}>
                        <TriangleAlert color="#e8b35c" />
                        Payment timeout
                      </button>
                      <button
                        disabled={busy}
                        className="primary"
                        onClick={() => checkout(false)}
                      >
                        <Play />
                        Run checkout
                      </button>
                    </>
                  )}
                </div>
              </div>
              {tickets && (
                <Tickets
                  spans={spans}
                  demo={demo}
                  follow={(id) => {
                    T(id);
                    choose("cdn-edge");
                    P(0);
                    restart((t) => t + 1);
                    R(true);
                  }}
                />
              )}
              {path.length > 0 && (
                <section
                  className="metrics"
                  aria-label="Selected trace metrics"
                >
                  <div>
                    <span>Trace duration</span>
                    <b>{fmt(duration)}</b>
                  </div>
                  <div>
                    <span>Services</span>
                    <b>{new Set(path.map((s) => s.service)).size}</b>
                  </div>
                  <div>
                    <span>Spans</span>
                    <b>{path.length}</b>
                  </div>
                  <div>
                    <span>Failed spans</span>
                    <b className={path.some((s) => s.failed) ? "bad" : "good"}>
                      {path.filter((s) => s.failed).length}
                    </b>
                  </div>
                </section>
              )}
              <details
                id="incidents"
                onToggle={(e) => {
                  if (e.currentTarget.open)
                    api("incidents")
                      .then(setIncidents)
                      .catch((e) => N(String(e)));
                }}
              >
                <summary>
                  Incident archive · {demo ? "this tab" : "last 7 days"}
                </summary>
                <div className="history">
                  {!incidents.length && <p>No retained failures</p>}
                  {incidents.map((i) => (
                    <button key={i.trace} onClick={() => openIncident(i.trace)}>
                      {new Date(
                        Number(BigInt(i.nanos) / 1000000n),
                      ).toLocaleString()}{" "}
                      · {i.affected} affected · {i.trace.slice(0, 8)}
                    </button>
                  ))}
                </div>
              </details>
              {notice && <p role="status">{notice}</p>}
              <div className="layout">
                <article
                  className="map"
                  style={
                    mode === "Map" || graph.nodes.length > 48
                      ? { overflow: "auto" }
                      : undefined
                  }
                  id="canvas"
                >
                  <div className="toolbar">
                    <span>
                      <Workflow size={16} /> {graph.nodes.length} services ·{" "}
                      {graph.edges.length} links
                    </span>
                    <div>
                      <button
                        title="Full screen"
                        aria-label="Full screen"
                        onClick={() =>
                          document.fullscreenElement
                            ? document.exitFullscreen()
                            : document
                                .getElementById("canvas")
                                ?.requestFullscreen?.()
                        }
                      >
                        <Maximize />
                      </button>
                      {mode === "3D" && (
                        <button
                          aria-label="Reset camera"
                          title="Reset camera"
                          onClick={() => {
                            K("Orbit");
                            Z(reset + 1);
                          }}
                        >
                          <RotateCcw />
                        </button>
                      )}{" "}
                      {mode === "3D" && (
                        <select
                          aria-label="Camera"
                          value={camera}
                          onChange={(e) => {
                            K(e.target.value);
                            Z(reset + 1);
                          }}
                        >
                          {["Orbit", "Isometric", "Top down", "Focus"].map(
                            (c) => (
                              <option key={c}>{c}</option>
                            ),
                          )}
                        </select>
                      )}
                      <button
                        className={
                          mode === "Map" || graph.nodes.length > 48 ? "on" : ""
                        }
                        onClick={() => M("Map")}
                      >
                        2D
                      </button>
                      <button
                        disabled={!gl || graph.nodes.length > 48}
                        title={
                          graph.nodes.length > 48
                            ? "Select a smaller trace for 3D"
                            : gl
                              ? "Rotate and zoom"
                              : "WebGL2 unavailable"
                        }
                        className={mode === "3D" ? "on" : ""}
                        onClick={() => M("3D")}
                      >
                        3D
                      </button>
                    </div>
                  </div>
                  {!node ? (
                    <div className="empty">
                      <Boxes size={48} />
                      <h2>Discover your first service</h2>
                      {tickets ? (
                        <p>Book a ticket to capture a trace.</p>
                      ) : (
                        <>
                          <p>Run checkout to capture a distributed trace.</p>
                          <button
                            onClick={() => checkout(false)}
                            disabled={busy}
                          >
                            Send request
                          </button>
                        </>
                      )}
                    </div>
                  ) : mode === "3D" && graph.nodes.length <= 48 ? (
                    <div className="scene">
                      <Suspense fallback="Loading scene…">
                        <Scene
                          graph={graph}
                          active={active}
                          flows={flow.edges}
                          cameraMode={camera}
                          reset={reset}
                          selected={node.name}
                          choose={choose}
                        />
                      </Suspense>
                      <small className="hint">
                        Drag to orbit · Scroll to zoom
                      </small>
                    </div>
                  ) : (
                    <div
                      className="plot"
                      style={
                        graph.nodes.length > 5
                          ? {
                              minWidth:
                                new Set(graph.nodes.map((n) => n.x)).size * 180,
                              minHeight: Math.max(
                                400,
                                ...graph.nodes.map(
                                  (n) =>
                                    graph.nodes.filter((x) => x.x === n.x)
                                      .length *
                                      140 +
                                    140,
                                ),
                              ),
                            }
                          : undefined
                      }
                    >
                      <svg
                        width="100%"
                        height="100%"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                      >
                        {graph.edges.map((e) => {
                          const a = lookup(e.from),
                            b = lookup(e.to);
                          return (
                            <path
                              key={e.from + ">" + e.to}
                              vectorEffect="non-scaling-stroke"
                              fill="none"
                              d={`M${a.x} ${a.y} C${(a.x + b.x) / 2} ${a.y},${(a.x + b.x) / 2} ${b.y},${b.x} ${b.y}`}
                              stroke={
                                flow.edges.get(e.from + ">" + e.to)?.failed
                                  ? "#ff8383"
                                  : flow.edges.has(e.from + ">" + e.to)
                                    ? "#52deaf"
                                    : "#6677b2"
                              }
                              strokeWidth="2"
                              strokeDasharray="6 4"
                              className={
                                flow.edges.has(e.from + ">" + e.to)
                                  ? "flow"
                                  : ""
                              }
                            />
                          );
                        })}
                      </svg>
                      {graph.nodes.map((n) => (
                        <button
                          key={n.name}
                          style={{ left: n.x + "%", top: n.y + "%" }}
                          className={
                            "node " +
                            (n.name === node.name ? "on " : "") +
                            (active.includes(n.name) ? "active" : "")
                          }
                          onClick={() => choose(n.name)}
                        >
                          {(() => {
                            const { Icon, color } = profile(n.name);
                            return <Icon color={color} />;
                          })()}
                          {n.name}
                          <small
                            className={
                              n.samples.some((s) => s.failed) ? "bad" : "good"
                            }
                          >
                            {n.samples.length} spans
                          </small>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
                <article className="inspector">
                  <small>INSPECTOR</small>
                  <h2>
                    <Icon color={profile(node?.name ?? "").color} />{" "}
                    {node?.name ?? "No selection"}
                  </h2>
                  {node && (
                    <>
                      <label>
                        Mean span{" "}
                        <b>
                          {fmt(
                            node.samples.reduce((a, b) => a + b.ms, 0) /
                              node.samples.length,
                          )}
                        </b>
                      </label>
                      <label>
                        Error spans{" "}
                        <b>
                          {node.samples.filter((s) => s.failed).length} /{" "}
                          {node.samples.length}
                        </b>
                      </label>
                      <Inspect samples={node.samples} />
                      <h3>Calls</h3>
                      {graph.edges
                        .filter((e) => e.from === node.name)
                        .map((e) => (
                          <button key={e.to} onClick={() => choose(e.to)}>
                            → {e.to}
                          </button>
                        ))}
                      {!graph.edges.some((e) => e.from === node.name) && (
                        <p>No downstream spans</p>
                      )}
                      <h3>Called by</h3>
                      {graph.edges
                        .filter((e) => e.to === node.name)
                        .map((e) => (
                          <button key={e.from} onClick={() => choose(e.from)}>
                            {e.from}
                          </button>
                        ))}
                      {!graph.edges.some((e) => e.to === node.name) && (
                        <p>No upstream spans</p>
                      )}
                      <hr />
                      <button
                        onClick={() => {
                          setNetwork(false);
                          S(true);
                        }}
                      >
                        <FlaskConical />
                        Model capacity
                      </button>
                    </>
                  )}
                </article>
              </div>
              {path.length > 0 && (
                <article id="timeline">
                  <div className="toolbar">
                    <h3>
                      <Activity />
                      Trace replay
                    </h3>
                    <select
                      aria-label="Trace"
                      value={trace}
                      onChange={(e) => {
                        const id = e.target.value;
                        if (id)
                          setArchive(visible.filter((s) => s.trace === id));
                        T(id);
                        R(false);
                        P(1);
                      }}
                    >
                      <option value="">Latest · all services</option>
                      {ids.map((id) => (
                        <option key={id} value={id}>
                          {id.slice(0, 12)} ·{" "}
                          {visible.some((s) => s.trace === id && s.failed)
                            ? "Error"
                            : "OK"}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        setArchive(path.slice().reverse());
                        T(current);
                        P(0);
                        restart((t) => t + 1);
                        R(true);
                      }}
                      aria-label="Replay"
                    >
                      <RotateCcw />
                      Replay
                    </button>
                  </div>
                  <div className="actions">
                    <button onClick={() => step(-1)}>Previous event</button>
                    <button
                      onClick={() => {
                        if (!playing) {
                          T(current);
                          setArchive(path.slice().reverse());
                          if (progress === 1) P(0);
                        }
                        R(!playing);
                      }}
                    >
                      {playing ? "Pause trace" : "Resume trace"}
                    </button>
                    <button onClick={() => step(1)}>Next event</button>
                    <select
                      aria-label="Trace speed"
                      value={speed}
                      onChange={(e) => V(+e.target.value)}
                    >
                      {[0.25, 0.5, 1, 2, 4].map((v) => (
                        <option key={v} value={v}>
                          {v}×
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        T("");
                        P(1);
                        R(false);
                      }}
                    >
                      Latest window
                    </button>
                  </div>
                  <p>
                    Trace {current} · {path[0].service} · {fmt(duration)} ·{" "}
                    {path.filter((s) => s.failed).length} failed spans
                  </p>
                  <TraceLinks
                    path={path}
                    open={(v) => {
                      D({ key: Date.now(), id: v.id, route: v.route });
                      show("network");
                    }}
                  />
                  <Evidence
                    path={path}
                    history={spans}
                    choose={(name) => {
                      choose(name);
                      document
                        .getElementById("canvas")
                        ?.scrollIntoView({ block: "center" });
                    }}
                  />{" "}
                  {suspect && (
                    <p className="bad">
                      Possible origin · {suspect.service} reported an error in{" "}
                      {fmt(suspect.ms)} with no failing child in this trace.
                      Missing spans may change this conclusion.
                    </p>
                  )}
                  <label>
                    <input
                      aria-label="Replay position"
                      type="range"
                      min="0"
                      max="1"
                      step=".001"
                      value={progress}
                      onChange={(e) => {
                        R(false);
                        setArchive(path.slice().reverse());
                        T(current);
                        P(+e.target.value);
                      }}
                    />
                    {fmt(duration * progress)}
                  </label>
                  {path.map((s) => (
                    <button
                      key={s.id}
                      className="row"
                      onClick={() => choose(s.service)}
                    >
                      <span>{s.service}</span>
                      <div>
                        <i
                          style={{
                            left: (offset(s) / duration) * 100 + "%",
                            width: (s.ms / duration) * 100 + "%",
                            background: s.failed
                              ? "#ef737b"
                              : profile(s.service).color,
                            opacity: offset(s) > progress * duration ? 0.2 : 1,
                          }}
                        />
                      </div>
                      {fmt(s.ms)}
                    </button>
                  ))}
                </article>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
