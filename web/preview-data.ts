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

let cachedUntil = 0,
  replica = 0,
  arrivals: number[] = [];
let until = Number(sessionStorage.getItem("publisher-until") ?? 0);
let pending: Span[][] = JSON.parse(
  sessionStorage.getItem("pending-mail") ?? "[]",
);
export function delivery(action: string) {
  if (action === "hold") until = Date.now() + 30000;
  if (action === "resume") until = 0;
  sessionStorage.setItem("publisher-until", String(until));
  const hold = Math.max(0, (until - Date.now()) / 1000);
  if (!hold && pending.length) {
    for (const group of pending) {
      const shift = BigInt(Date.now()) * 1000000n - BigInt(group[0].nanos);
      for (const span of group) span.nanos = String(BigInt(span.nanos) + shift);
      spans = [...group.reverse(), ...spans].slice(0, 500);
    }
    pending = [];
    sessionStorage.removeItem("pending-mail");
    sessionStorage.setItem(store, JSON.stringify(spans));
    window.dispatchEvent(new Event("preview:trace"));
  }
  return {
    sold: Number(sessionStorage.getItem("ticket-seat") || 0),
    hold,
    broker: "Simulated",
    waiting: pending.length,
    outbox: pending.length,
    retries: 0,
  };
}
export function ticket(action: string): {
  status: number;
  note: string;
  trace: string;
} {
  if (action === "burst") {
    let result = ticket("book");
    for (let i = 1; i < 6 && result.status !== 429; i++)
      result = ticket("book");
    return result;
  }
  const trace = crypto.randomUUID().replaceAll("-", "");
  const rows: Span[] = [];
  const now = Date.now();
  function add(
    service: string,
    parent: string,
    offset: number,
    ms: number,
    failed = false,
    protocol = "http",
  ) {
    const id = (rows.length + 1).toString(16).padStart(16, "0");
    rows.push({
      trace,
      id,
      parent,
      service,
      nanos: String(BigInt(now + offset) * 1000000n),
      ms,
      failed,
      protocol,
    });
    return id;
  }
  const finish = (status: number, note: string) => {
    spans = [...rows.reverse(), ...spans].slice(0, 500);
    sessionStorage.setItem(store, JSON.stringify(spans));
    window.dispatchEvent(new Event("preview:trace"));
    return { status, note, trace };
  };
  const browse = action === "catalog",
    decline = action === "decline";
  if (browse && cachedUntil > now) {
    add("cdn-edge", "", 0, 2);
    return finish(200, "Cache hit · Neon Nights");
  }
  arrivals = arrivals.filter((t) => now - t < 5000);
  const limited = arrivals.length >= 4;
  const root = add(
    "cdn-edge",
    "",
    0,
    limited ? 5 : browse ? 26 : 111,
    limited || decline,
  );
  add("rate-limiter", root, 1, 2, limited, "local");
  if (limited) return finish(429, "Retry after 5 seconds");
  arrivals.push(now);
  const lb = add("load-balancer", root, 4, browse ? 21 : 105, decline);
  const api = add(
    ++replica % 2 ? "booking-a" : "booking-b",
    lb,
    6,
    browse ? 17 : 100,
    decline,
  );
  if (browse) {
    add("event-catalog", api, 7, 12, false, "sqlite");
    cachedUntil = now + 30000;
    return finish(200, "Neon Nights · cached for 30 seconds");
  }
  add("seat-inventory", api, 9, 5, false, "sqlite");
  add("payment-sandbox", api, 16, 80, decline);
  if (decline) return finish(402, "Card declined · seat released");
  const seat = Number(sessionStorage.getItem("ticket-seat") || 0) + 1;
  if (seat > 500) {
    rows.slice(0, 5).forEach((s) => (s.failed = s.service !== "rate-limiter"));
    rows.pop();
    return finish(409, "Sold out");
  }
  sessionStorage.setItem("ticket-seat", String(seat));
  const db = add("booking-db", api, 97, 6, false, "sqlite");
  const kafka = add("kafka", db, 117, 8, false, "kafka");
  const queue = add("message-queue", kafka, 132, 47, false, "fifo");
  add("ticket-mailer", queue, 135, 40, false, "local");
  if (until > Date.now()) {
    pending.push(rows.splice(-3));
    sessionStorage.setItem("pending-mail", JSON.stringify(pending));
  }
  return finish(201, "Seat " + seat + " reserved");
}
