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
  const nodes = names.map((name) => {
    const level = names.filter((n) => depth(n) === depth(name));
    const samples = spans.filter((s) => s.service === name);
    return {
      name,
      samples,
      x: width ? 15 + (70 * depth(name)) / width : 50,
      y: (100 * (level.indexOf(name) + 1)) / (level.length + 1),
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
