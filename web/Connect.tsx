import { useState } from "react";
import type { Span } from "./graph";
import { topology } from "./graph";
const repo = "https://github.com/Nithish-1622/TraceLens";
export default function Connect({
  spans,
  status,
  done,
}: {
  spans: Span[];
  status: string;
  done: () => void;
}) {
  const [method, M] = useState("Java"),
    [name, N] = useState("checkout");
  const methods: Record<string, string> = {
    Java: "java -javaagent:target/demo/agent.jar -jar app.jar",
    "Node.js":
      "npm install @opentelemetry/api @opentelemetry/auto-instrumentations-node\nnode --require @opentelemetry/auto-instrumentations-node/register app.js",
    Python:
      "pip install opentelemetry-distro opentelemetry-exporter-otlp\nopentelemetry-bootstrap -a install\nopentelemetry-instrument python app.py",
    Docker: "./integrations/Export-Docker.ps1",
    Kubernetes: "./integrations/Export-Kubernetes.ps1",
    "JSON / YAML / Jaeger":
      "Open Simulation Studio → Import or export architecture → Open JSON. Review the extracted graph before loading it.",
  };
  const valid = /^[a-zA-Z0-9._-]{1,80}$/.test(name),
    demo = status === "Demo",
    graph = topology(spans);
  const matched = graph.nodes.find((n) => n.name === name);
  return (
    <article className="connect">
      <h1>Connect an application</h1>
      <p>
        {demo
          ? "Synthetic preview · This site cannot receive telemetry. Install the Windows application to connect your own services."
          : "This installation is bound to the project and environment shown above. Use a separate database for each environment."}
      </p>
      <a href={repo + "/releases"}>Windows packages ↗</a> ·{" "}
      <a href={repo + "/blob/pre-production/docs/integrations.md"}>
        Integration guide ↗
      </a>
      <h3>1 · Choose a source</h3>
      <select
        aria-label="Integration method"
        value={method}
        onChange={(e) => M(e.target.value)}
      >
        {Object.keys(methods).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      {["Java", "Node.js", "Python"].includes(method) ? (
        <>
          <label>
            Service name
            <input value={name} onChange={(e) => N(e.target.value)} />
          </label>
          <h3>2 · Start the local Collector</h3>
          <p>
            Set INGEST_TOKEN privately in the Collector environment. Use the
            token configured on the local installation. Run the application
            commands in a separate PowerShell terminal.
          </p>
          <pre>otelcol-contrib --config integrations/collector.yaml</pre>
          {valid ? (
            <pre>{`$env:OTEL_SERVICE_NAME='${name}'
$env:OTEL_EXPORTER_OTLP_ENDPOINT='http://127.0.0.1:4318'
$env:OTEL_EXPORTER_OTLP_PROTOCOL='http/protobuf'
$env:OTEL_LOGS_EXPORTER='none'
$env:OTEL_METRICS_EXPORTER='none'
${methods[method]}`}</pre>
          ) : (
            <p role="alert">
              Use letters, digits, dots, underscores or hyphens only.
            </p>
          )}
          <h3>3 · Send a request to your service</h3>
          <p>
            {demo
              ? "Demo data only"
              : status +
                " · " +
                (matched
                  ? matched.samples.length + " retained spans for " + name
                  : "Awaiting matching service spans")}
          </p>
        </>
      ) : (
        <>
          <p>
            Offline import · inventory metadata alone cannot prove request
            relationships. Use the TraceLens manifest schema for JSON or YAML.
          </p>
          <pre>{methods[method]}</pre>
        </>
      )}
      <p>
        {graph.nodes.length} services · {graph.edges.length} observed
        connections in the current window. Missing instrumentation can hide
        dependencies.
      </p>
      <button onClick={done}>Open architecture</button>
    </article>
  );
}
