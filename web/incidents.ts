import type { Span } from "./graph.ts";
export function median(values: number[]) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return (
    (sorted[Math.floor((sorted.length - 1) / 2)] +
      sorted[Math.floor(sorted.length / 2)]) /
    2
  );
}
export function baseline(history: Span[], sample: Span, window: number) {
  const previous = history
    .filter(
      (s) =>
        s.trace !== sample.trace &&
        s.service === sample.service &&
        BigInt(s.nanos) < BigInt(sample.nanos),
    )
    .sort((a, b) => Number(BigInt(b.nanos) - BigInt(a.nanos)))
    .slice(0, window)
    .reverse();
  const center = median(previous.map((s) => s.ms));
  const mad = median(previous.map((s) => Math.abs(s.ms - center)));
  const limit = center + Math.max(1, 3 * 1.4826 * mad);
  const abnormal = (s: Span) => s.failed || s.ms > limit;
  const streak = [...previous].reverse().findIndex((s) => !abnormal(s));
  const prior = streak < 0 ? previous.length : streak;
  const count = previous.length;
  return {
    count,
    center,
    mad,
    limit,
    ewma: previous.reduce((v, s) => 0.8 * v + 0.2 * s.ms, previous[0]?.ms ?? 0),
    errorRate: previous.filter((s) => s.failed).length / Math.max(count, 1),
    state:
      count < 5
        ? "Warming up"
        : abnormal(sample)
          ? prior >= 2
            ? "Sustained"
            : "Anomaly"
          : prior >= 2
            ? "Recovered"
            : "Normal",
  };
}
export function investigate(path: Span[], history: Span[], window: number) {
  const byId = new Map(path.map((s) => [s.id, s]));
  const affected = new Set(path.filter((s) => s.failed).map((s) => s.service));
  const missing = path.filter((s) => s.parent && !byId.has(s.parent)).length;
  const candidates = path
    .filter((s) => s.failed)
    .map((s) => {
      const observed = baseline(history, s, window);
      const children = path.filter((c) => c.parent === s.id);
      const contrary = children.filter((c) => c.failed);
      const upstream = new Set<string>(),
        seen = new Set([s.id]);
      let p = byId.get(s.parent);
      while (p && !seen.has(p.id)) {
        seen.add(p.id);
        if (p.failed && p.service !== s.service) upstream.add(p.service);
        p = byId.get(p.parent);
      }
      const late = children.some((c) => BigInt(c.nanos) < BigInt(s.nanos));
      const score =
        (contrary.length ? 0 : 4) +
        Math.min(3, upstream.size) +
        (observed.count >= 5 && s.ms > observed.limit ? 2 : 0) -
        (late ? 1 : 0) -
        (s.parent && !byId.has(s.parent) ? 2 : 0);
      return { s, observed, contrary, late, upstream: [...upstream], score };
    })
    .sort(
      (a, b) =>
        b.score - a.score || Number(BigInt(a.s.nanos) - BigInt(b.s.nanos)),
    );
  return { missing, affected: [...affected], candidates };
}
