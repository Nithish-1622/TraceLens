import { deliveredBookings } from "./graph";
import { useState } from "react";
import type { Span } from "./graph";
import { api } from "./api";
export default function Tickets({
  spans,
  demo,
  follow,
}: {
  spans: Span[];
  demo: boolean;
  follow: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState("");
  async function request(action: string) {
    setBusy(true);
    try {
      const r = await api("tickets/" + action, {});
      setResult(r.status + " · " + r.note + " · " + r.trace.slice(0, 8));
      follow(r.trace);
    } catch (e) {
      setResult(
        String(e).includes("503")
          ? "Start the Windows ticket companion with demo/tickets/Start.ps1."
          : String(e),
      );
    } finally {
      setBusy(false);
    }
  }
  const rows = (service: string) => spans.filter((s) => s.service === service);
  const edge = rows("cdn-edge")
    .map((s) => s.ms)
    .sort((a, b) => a - b);
  const metrics = [
    ["Requests", edge.length],
    [
      "Edge P95",
      edge.length
        ? edge[Math.ceil(edge.length * 0.95) - 1].toFixed(1) + " ms"
        : "—",
    ],
    ["Reserved", rows("booking-db").filter((s) => !s.failed).length],
    ["Rate limited", rows("rate-limiter").filter((s) => s.failed).length],
    ["Declined", rows("payment-sandbox").filter((s) => s.failed).length],
    ["Mail delivered", deliveredBookings(spans)],
  ];
  return (
    <article className="ticketPanel">
      <small>
        NEON NIGHTS　 /　 {demo ? "SYNTHETIC PREVIEW" : "LOCAL TICKET SANDBOX"}
      </small>
      <h2>Ticket booking</h2>
      <p>
        500 seats · Test payments only. Browse twice within 30 seconds to see a
        cache hit. A rush attempts up to six bookings and stops at the first
        rate limit.
      </p>
      <div className="actions">
        {[
          ["book", "Book ticket"],
          ["catalog", "Browse shows"],
          ["decline", "Decline card"],
          ["burst", "Ticket rush"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={key === "book" ? "primary" : ""}
            disabled={busy}
            onClick={() => request(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <p role="status">{busy ? "Contacting ticket service…" : result}</p>
      <div className="ticketStats">
        {metrics.map(([title, value]) => (
          <div key={title}>
            <small>{title}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>
      <small>
        Recent ticket traces · up to 50 shared requests · notification delivery
        is asynchronous
      </small>
    </article>
  );
}
