export type Span = {
  instance?: string | null;
  protocol?: string | null;
  trace: string;
  id: string;
  parent: string;
  nanos: string;
  ms: number;
  service: string;
  failed: boolean;
};
const venue: Record<string, [number, number]> = {
  "cdn-edge": [13, 22],
  "rate-limiter": [37, 22],
  "load-balancer": [61, 22],
  "booking-a": [85, 22],
  "booking-b": [85, 50],
  "event-catalog": [85, 78],
  "seat-inventory": [61, 50],
  "payment-sandbox": [61, 78],
  "booking-db": [37, 50],
  kafka: [13, 50],
  "message-queue": [13, 78],
  "ticket-mailer": [37, 78],
};
export function topology(
  spans: Span[],
  draft?: { nodes: { name: string }[]; links: string[] },
) {
  const names = [
    ...new Set(
      draft ? draft.nodes.map((n) => n.name) : spans.map((s) => s.service),
    ),
  ].sort();
  const byId = new Map(spans.map((s) => [s.trace + s.id, s]));
  const links = new Map<string, { from: string; to: string; spans: Span[] }>();
  for (const s of spans) {
    const from = byId.get(s.trace + s.parent)?.service;
    if (!from || from === s.service) continue;
    const key = from + ">" + s.service;
    const link = links.get(key) ?? { from, to: s.service, spans: [] as Span[] };
    link.spans.push(s);
    links.set(key, link);
  }
  for (const call of draft?.links ?? []) {
    const pair = call.split(">");
    if (pair.length === 2 && pair.every((name) => names.includes(name)))
      links.set(call, { from: pair[0], to: pair[1], spans: [] });
  }
  const edges = [...links.values()];
  const depths = new Map<string, number>();
  const queue = names.filter((n) => !edges.some((e) => e.to === n));
  for (const n of queue) depths.set(n, 0);
  for (const n of queue)
    for (const e of edges)
      if (e.from === n && !depths.has(e.to)) {
        depths.set(e.to, depths.get(n)! + 1);
        queue.push(e.to);
      }
  const depth = (n: string) => depths.get(n) ?? 0;
  const width = Math.max(...names.map(depth), 0);
  const booking =
    names.length >= 6 &&
    names.includes("cdn-edge") &&
    names.every((n) => Object.hasOwn(venue, n));
  const nodes = names.map((name) => {
    const level = names.filter((n) => depth(n) === depth(name));
    const samples = spans.filter((s) => s.service === name);
    return {
      name,
      samples,
      x: booking
        ? venue[name][0]
        : width
          ? 15 + (70 * depth(name)) / width
          : 50,
      y: booking
        ? venue[name][1]
        : (100 * (level.indexOf(name) + 1)) / (level.length + 1),
    };
  });
  return { nodes, edges };
}
export function suspected(spans: Span[]) {
  return spans.filter(
    (s) =>
      s.failed &&
      !spans.some((c) => c.trace === s.trace && c.parent === s.id && c.failed),
  );
}

/** The mailbox uses trace as its idempotency key across Kafka redeliveries. */
export function deliveredBookings(
  spans: Pick<Span, "trace" | "failed" | "service">[],
) {
  return new Set(
    spans
      .filter((s) => s.service === "ticket-mailer" && !s.failed)
      .map((s) => s.trace),
  ).size;
}

// Agents may export children, parents and asynchronous consumers in separate batches.
export function withLateSpans(archive: Span[], live: Span[], trace: string) {
  if (!archive.length || archive[0].trace !== trace) return live;
  const byId = new Map(archive.map((s) => [s.id, s]));
  for (const span of live) if (span.trace === trace) byId.set(span.id, span);
  return [
    ...Array.from(byId.values()).sort((a, b) =>
      Number(BigInt(b.nanos) - BigInt(a.nanos)),
    ),
    ...live.filter((s) => s.trace !== trace),
  ];
}
