import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Activity,
  Boxes,
  FlaskConical,
  Workflow,
  Pause,
  Play,
} from "lucide-react";
import TraceArt from "./TraceArt";
import { profile } from "./service";
import "./landing.css";
const repo = "https://github.com/Nithish-1622/TraceLens";
const features = [
  {
    Icon: Boxes,
    title: "Map dependencies",
    text: "Switch between a 2D graph and an interactive 3D view. Select a service to inspect its callers, downstream requests and error counts.",
  },
  {
    Icon: Activity,
    title: "Replay a failure",
    text: "Scrub through a trace to see which calls overlap. Follow errors back to a possible source and check the evidence behind each hypothesis.",
  },
  {
    Icon: FlaskConical,
    title: "Test capacity",
    text: "Change worker counts, service times or request rates in Simulation Studio. Compare predicted latency against a baseline before changing infrastructure.",
  },
];
function Brand() {
  return (
    <a className="brand" href="#home">
      <img width="43" height="43" src="/tracelens.png" alt="" />
      TraceLens
    </a>
  );
}
function Landing() {
  const [slow, set] = useState(false);
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("shown");
            observer.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -5% 0px" },
    );
    document.querySelectorAll(".rise").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const toggle = (
    <div className="switch" role="group" aria-label="Example scenario">
      {["Normal checkout", "Payment timeout"].map((t, i) => (
        <button key={t} aria-pressed={slow === !!i} onClick={() => set(!!i)}>
          {t}
        </button>
      ))}
    </div>
  );
  const total = slow ? 409 : 62;
  return (
    <div id="home" className={paused ? "paused" : ""}>
      <header>
        <nav className="wrap">
          <Brand />
          <div className="links">
            <a href="#product">Product</a>
            <a href="#walkthrough">How it works</a>
            <a
              href={repo}
              aria-label="GitHub"
              title="View TraceLens on GitHub"
              style={{ padding: 8 }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                {/* GitHub mark via Simple Icons */}
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
            </a>
          </div>
          <a className="open" href="?workspace">
            Open workspace <ArrowUpRight size={17} />
          </a>
        </nav>
      </header>
      <main>
        <section className="hero wrap">
          <div>
            <div className="eyebrow">
              <Activity size={19} /> Distributed tracing & simulation
            </div>
            <h1>
              Trace every call.
              <br />
              <span>Find the delay.</span>
            </h1>
            <p>
              Follow a request across your services, replay the moment it fails,
              and test capacity changes before you deploy.
            </p>
            <div className="actions">
              <a className="primary" href="?workspace">
                Explore TraceLens <ArrowRight size={19} />
              </a>
              <a href="#walkthrough">
                See how it works <ArrowDown size={17} />
              </a>
            </div>
          </div>
          <figure>
            <TraceArt slow={slow} />
            <figcaption>
              {toggle}
              <button
                className="pause"
                aria-label={paused ? "Play animation" : "Pause animation"}
                onClick={() => pause(!paused)}
              >
                {paused ? <Play size={15} /> : <Pause size={15} />}
              </button>
            </figcaption>
          </figure>
        </section>
        <section id="product" className="wrap band">
          <div className="rise">
            <div className="eyebrow">
              <Workflow size={18} /> Product
            </div>
            <h2>From a single trace to a capacity plan.</h2>
          </div>
          <div className="cards">
            {features.map(({ Icon, title, text }, i) => (
              <article
                key={title}
                className="rise"
                style={{ transitionDelay: i * 0.09 + "s" }}
              >
                <Icon size={29} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="wrap tour band" id="walkthrough">
          <div className="rise">
            <div className="eyebrow">
              <Activity size={18} /> Interactive example
            </div>
            <h2>Where did checkout slow down?</h2>
            <p>
              Compare two sample traces. Each bar shows when a service started
              and how long it ran. Parent spans include time spent waiting for
              child calls.
            </p>
            {toggle}
          </div>
          <div className="chart rise" aria-live="polite">
            <div className="caption">
              Checkout trace <b>{total} ms</b>
            </div>
            {["gateway", "orders", "inventory", "payments"].map((name, i) => {
              const duration = [total, total - 12, 14, slow ? 370 : 23][i];
              return (
                <div key={name} className="span">
                  {name}
                  <div>
                    <i
                      style={{
                        marginLeft: ([0, 6, 11, 30][i] / total) * 100 + "%",
                        width: (duration / total) * 100 + "%",
                        background:
                          i === 3 && slow ? "#ff805f" : profile(name).color,
                      }}
                    />
                  </div>
                  {duration} ms
                </div>
              );
            })}
            <p>
              {slow
                ? "Payments took 370 ms and timed out. That accounts for the entire 347 ms increase in checkout time."
                : "Checkout finished in 62 ms. Switch to Payment timeout to see how a single slow call affects the whole request."}
            </p>
          </div>
        </section>
        <section className="wrap end band rise">
          <img src="/tracelens.png" alt="" width="70" />
          <h2>Follow your first request.</h2>
          <p>
            Open the workspace and select <b>Run checkout</b> to start a trace.
          </p>
          <a href="?workspace" className="primary">
            Open workspace <ArrowRight size={18} />
          </a>
          <p className="note">
            The hosted demo uses synthetic traces stored in your tab.{" "}
            <a href={repo + "#readme"}>
              Set up locally <ArrowUpRight size={14} />
            </a>
          </p>
        </section>
      </main>
      <footer className="wrap">
        <Brand />
        <a href={repo + "/releases"}>Releases</a>
        <a href={repo + "/blob/main/LICENSE"}>MIT License</a>
        <a href={repo}>
          GitHub <ArrowUpRight size={14} />
        </a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Landing />);
