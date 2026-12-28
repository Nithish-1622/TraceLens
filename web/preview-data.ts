import type { Span } from "./graph";
const store = "tracelens.demo.spans.v1";
let serial = Date.now();
function checkout(timeout: boolean, age = 0): Span[] {
  const n = ++serial,
    trace = n.toString(16).padStart(32, "0").split("").reverse().join("");
  const start = BigInt(Date.now() - age) * 1000000n;
  const inventory = 10 + (n % 8),
    payment = timeout ? 370 : 17 + (n % 13);
  const rows: Span[] = [];
  function span(
    service: string,
    parent: string,
    at: number,
    ms: number,
    failed = false,
  ) {
    const id = String(rows.length + 1).padStart(16, "0");
    rows.push({
      service,
      parent,
      id,
      trace,
      nanos: String(start + BigInt(at) * 1000000n),
      ms,
      failed,
    });
    return id;
  }
  const root = span("gateway", "", 0, inventory + payment + 25, timeout);
  const orders = span("orders", root, 6, inventory + payment + 13, timeout);
  span("inventory", orders, 11, inventory);
  span("payments", orders, 16 + inventory, payment, timeout);
  return rows.reverse();
}
let spans: Span[] =
  JSON.parse(sessionStorage.getItem(store) ?? "null") ??
  Array.from({ length: 12 }, (_, i) => checkout(i === 3, 10000 * i)).flat();
export function capture(timeout: boolean) {
  spans = [...checkout(timeout), ...spans].slice(0, 200);
  sessionStorage.setItem(store, JSON.stringify(spans));
  window.dispatchEvent(new Event("preview:trace"));
  return { status: timeout ? 504 : 200 };
}
export const recent = () => spans;
export function incidents() {
  const errors = spans.filter((s) => s.failed);
  return [...new Set(errors.map((s) => s.trace))].map((trace) => {
    const path = errors.filter((e) => e.trace === trace);
    return { trace, affected: path.length, nanos: path.at(-1)!.nanos };
  });
}
