import type { Route } from "./model.ts";
export function validate(route: Route) {
  const names = new Set(route.nodes.map((n) => n.name));
  const links = route.links.map((s) => s.split(">"));
  if (
    !names.has(route.entry) ||
    names.size !== route.nodes.length ||
    names.size > 32
  )
    return "Use 1–32 unique stations with a valid entry.";
  if (
    links.length > 96 ||
    links.some((pair) => pair.length !== 2 || pair.some((n) => !names.has(n)))
  )
    return "Every call must connect known stations using from>to.";
  if (new Set(route.links).size !== links.length)
    return "Remove duplicate calls.";
  const reachable = new Set([route.entry]);
  for (const n of reachable)
    for (const [a, b] of links) if (a === n) reachable.add(b);
  if (reachable.size !== names.size)
    return "Every station must be reachable from the entry.";
  for (const n of names) {
    const next = new Set(links.filter(([a]) => a === n).map(([, b]) => b));
    for (const x of next) {
      if (n === x) return "Break the dependency cycle before simulating.";
      for (const [a, b] of links) if (a === x) next.add(b);
    }
  }
  return "";
}
