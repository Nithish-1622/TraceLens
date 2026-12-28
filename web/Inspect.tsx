import type { Span } from "./graph";
export default function Inspect({ samples }: { samples: Span[] }) {
  const sorted = samples.map((s) => s.ms).sort((a, b) => a - b);
  const ids = [...new Set(samples.map((s) => s.instance).filter(Boolean))];
  const protocols = [
    ...new Set(samples.map((s) => s.protocol).filter(Boolean)),
  ];
  return (
    <>
      <label>
        Span P50 / P95{" "}
        <b>
          {[0.5, 0.95]
            .map((q) => sorted[Math.ceil(q * sorted.length) - 1].toFixed(1))
            .join(" / ")}{" "}
          ms
        </b>
      </label>
      <label>
        Distinct traces{" "}
        <b>{new Set(samples.map((s) => s.trace)).size} traces</b>
      </label>
      <label>
        Failed spans{" "}
        <b>
          {(
            (100 * samples.filter((s) => s.failed).length) /
            samples.length
          ).toFixed(1)}
          %
        </b>
      </label>
      <details>
        <summary>Instances & resources</summary>
        <p>Instance IDs · {ids.join(", ") || "Not observed"}</p>
        <p>Protocols · {protocols.join(", ") || "Not observed"}</p>
        <p>
          Worker limits, pool usage and queue pressure are not measured by these
          spans. Configure assumptions in Studio.
        </p>
      </details>
    </>
  );
}
