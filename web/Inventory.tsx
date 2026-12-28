import { useState } from "react";
import type { Route } from "./model";
import type { Span } from "./graph";
import { manifest } from "./manifest";
export default function Inventory({
  load,
  spans,
  route,
}: {
  load: (r: Route) => void;
  spans: Span[];
  route: Route;
}) {
  const [file, F] = useState<ReturnType<typeof manifest>>(),
    [error, E] = useState("");
  const seen = new Set(spans.map((s) => s.service));
  async function read(f: File) {
    try {
      F(undefined);
      E("");
      if (f.size > 1048576) throw Error("Maximum file size is 1 MiB");
      F(manifest(await f.text()));
    } catch (e) {
      E(String(e));
    }
  }
  function download() {
    const data = {
      format: "tracelens",
      entry: route.entry,
      links: route.links,
      services: route.nodes.map(
        ({
          name,
          kind,
          workers,
          meanMs,
          replicas,
          queue,
          hitPercent,
          errorPercent,
          demand,
          samples,
        }) => ({
          replicas,
          queue,
          hitPercent,
          errorPercent,
          demand,
          samples,
          name,
          kind,
          workers,
          meanMs,
        }),
      ),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = "architecture.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <details>
      <summary>Import or export architecture</summary>
      <p>
        Review a TraceLens manifest, Docker or Kubernetes inventory, or Jaeger
        trace export locally. Importing replaces the draft. Worker settings
        remain assumptions. Export includes candidate parameters and calibration
        samples. Review the file before sharing.
      </p>
      <label>
        Open JSON or YAML
        <input
          type="file"
          accept=".json,.yaml,.yml"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) read(f);
          }}
        />
      </label>
      <button onClick={download}>Export topology</button>
      {error && <p role="alert">{error}</p>}
      {file && (
        <>
          <h3>
            {file.source} · {file.route.nodes.length} services ·{" "}
            {file.route.links.length} calls
          </h3>
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Trace window</th>
                <th>Replicas</th>
                <th>Generation</th>
              </tr>
            </thead>
            <tbody>
              {file.route.nodes.map((n) => {
                const m = file.metadata.find((x) => x.name === n.name);
                return (
                  <tr key={n.name}>
                    <td>{n.name}</td>
                    <td>{seen.has(n.name) ? "Observed" : "No spans"}</td>
                    <td>{m?.replicas ?? "—"}</td>
                    <td>{m?.generation ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button onClick={() => load(file.route)}>Load reviewed graph</button>
          <button
            disabled={!file.route.nodes.some((n) => seen.has(n.name))}
            onClick={() => {
              const names = new Set(file.route.nodes.map((n) => n.name));
              const byId = new Map(
                spans.map((s) => [s.trace + s.id, s.service]),
              );
              const calls = spans.flatMap((s) => {
                const from = byId.get(s.trace + s.parent);
                return from &&
                  from !== s.service &&
                  names.has(from) &&
                  names.has(s.service)
                  ? [from + ">" + s.service]
                  : [];
              });
              load({
                ...file.route,
                links: [...new Set([...file.route.links, ...calls])],
              });
            }}
          >
            Merge matching calls
          </button>
        </>
      )}
    </details>
  );
}
