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
  const [network, setNetwork] = useState(false);
  const [spans, set] = useState<Span[]>([]),
    [selected, choose] = useState(""),
    [trace, T] = useState(""),
    [mode, M] = useState(gl && innerWidth > 900 ? "3D" : "Map"),
    [studio, S] = useState(false),
    [error, E] = useState(""),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [progress, P] = useState(1),
    [playing, R] = useState(false);
  const [archive, setArchive] = useState<Span[]>([]);
  const [incidents, setIncidents] = useState<
    { trace: string; nanos: string; affected: number }[]
  >([]);
  async function openIncident(id: string) {
    try {
      const data = await api("traces/" + id);
      if (!data.length) throw Error("Trace expired");
      setArchive(data);
      T(id);
      P(0);
      R(true);
    } catch (e) {
      N(String(e));
    }
  }
  const [status, setStatus] = useState("Connecting");
  useEffect(() => subscribe(set, E, setStatus), []);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    const timer = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / 4000);
      P(p);
      if (p === 1) R(false);
    }, 32);
    return () => clearInterval(timer);
  }, [playing, trace || spans[0]?.trace]);
  async function checkout(timeout: boolean) {
    B(true);
    N("Sending request…");
    try {
      const { status } = await api("checkout", { timeout });
      N("Checkout · HTTP " + status + " · synthetic trace");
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
      R(true);
    }
    latest.current = current;
  }, [current, trace]);
  const node = graph.nodes.find((n) => n.name === selected) ?? graph.nodes[0];
  const Icon = profile(node?.name ?? "").Icon;
  const offset = (s: Span) =>
    Number(BigInt(s.nanos) - BigInt(path[0].nanos)) / 1e6;
  const duration = Math.max(0.001, ...path.map((s) => offset(s) + s.ms));
  const active = path
    .filter(
      (s) =>
        progress < 1 &&
        offset(s) <= duration * progress &&
        offset(s) + s.ms >= duration * progress,
    )
    .map((s) => s.service);
  const suspect = suspected(path)[0];
  const lookup = (name: string) => graph.nodes.find((n) => n.name === name)!;
  return (
    <>
      <header>
        <strong><a href="/" aria-label="TraceLens home" style={{display:"flex",alignItems:"center",gap:7,color:"inherit",textDecoration:"none"}}>
          <img width="42" height="42" src="/tracelens.png" alt="" />
          TraceLens
        </a></strong>
        <nav>
          <button
            className={!network && !studio ? "on" : ""}
            onClick={() => {
              setNetwork(false);
              S(false);
            }}
          >
            <Workflow />
            Architecture
          </button>
          <button
            className={studio ? "on" : ""}
            onClick={() => {
              setNetwork(false);
              S(true);
            }}
          >
            <FlaskConical />
            Simulation Studio
          </button>
          <button
            className={network ? "on" : ""}
            onClick={() => {
              S(false);
              setNetwork(true);
            }}
          >
            <Network /> Network studio
          </button>
        </nav>
        <small className={error ? "bad" : "good"}>
          ● {error ? "Disconnected" : status}
        </small>
      </header>
      <main>
        <div className="preview-note"><b>Interactive preview</b> Synthetic traces · Browser simulation · Saved in this tab only</div>
        {error && <p role="alert">{error}</p>}
        {network ? (
          <NetworkStudio spans={spans} />
        ) : studio ? (
          <Studio
            service={node?.name ?? "service"}
            nodes={graph.nodes.map((n) => n.name)}
            links={graph.edges.map((e) => e.from + ">" + e.to)}
          />
        ) : (
          <>
            <div className="top">
              <div>
                <small>
                  {workspace
                    ? workspace.project +
                      " / " +
                      workspace.environment +
                      " · v" +
                      workspace.version
                    : "Workspace"}
                </small>
                <h1>Service topology</h1>
              </div>
              <div className="actions">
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
              </div>
            </div>
            {path.length > 0 && (
              <section className="metrics" aria-label="Selected trace metrics">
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
              onToggle={(e) => {
                if (e.currentTarget.open)
                  api("incidents")
                    .then(setIncidents)
                    .catch((e) => N(String(e)));
              }}
            >
              <summary>Incident archive · this tab</summary>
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
              <article className="map">
                <div className="toolbar">
                  <span>
                    <Workflow size={16} /> {graph.nodes.length} services ·{" "}
                    {graph.edges.length} links
                  </span>
                  <div>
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
                    <p>Run checkout to capture a distributed trace.</p>
                    <button onClick={() => checkout(false)} disabled={busy}>
                      Send request
                    </button>
                  </div>
                ) : mode === "3D" && graph.nodes.length <= 48 ? (
                  <div className="scene">
                    <Suspense fallback="Loading scene…">
                      <Scene
                        graph={graph}
                        active={active}
                        selected={node.name}
                        choose={choose}
                      />
                    </Suspense>
                    <small className="hint">
                      Drag to orbit · Scroll to zoom
                    </small>
                  </div>
                ) : (
                  <div className="plot">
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
                              active.includes(b.name) ? "#52deaf" : "#6677b2"
                            }
                            strokeWidth="2"
                            strokeDasharray="6 4"
                            className={active.includes(b.name) ? "flow" : ""}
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
              <article>
                <div className="toolbar">
                  <h3>
                    <Activity />
                    Trace replay
                  </h3>
                  <select
                    aria-label="Trace"
                    value={trace}
                    onChange={(e) => {
                      T(e.target.value);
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
                      R(true);
                    }}
                    aria-label="Replay"
                  >
                    <RotateCcw />
                    Replay
                  </button>
                </div>
                <Evidence path={path} history={spans} choose={choose} />{" "}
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
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
