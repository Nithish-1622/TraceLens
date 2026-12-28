import { deliveredBookings } from "./graph";
import { useEffect, useState, useRef } from "react";
import type { Span } from "./graph";
import { api } from "./api";
type Stats = {
  sold: number;
  outbox: number;
  waiting: number;
  retries: number;
  broker: string;
  hold: number;
};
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
  const [stats, setStats] = useState<Stats | null>(),
    generation = useRef(0);
  useEffect(() => {
    let active = true,
      timer = 0;
    async function refresh() {
      const id = generation.current;
      try {
        const snapshot = await api("tickets/stats");
        if (active && id === generation.current) setStats(snapshot);
      } catch {
        if (active && id === generation.current) setStats(null);
      } finally {
        if (active) timer = window.setTimeout(refresh, 2000);
      }
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  async function request(action: string) {
    setBusy(true);
    try {
      const r = await api("tickets/" + action, {});
      if (action === "hold" || action === "resume") {
        generation.current++;
        setStats(r);
        setResult(
          action === "hold"
            ? "Publisher held. Book a ticket to queue a confirmation."
            : "Publisher resumed. Follow the queue as it drains.",
        );
        return;
      }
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
      {stats === null && (
        <p>
          Ticket service offline. Run demo/tickets/Start.ps1 with -NativeKafka.
        </p>
      )}
      {stats && (
        <section className="delivery" aria-label="Booking delivery">
          <div className="actions">
            <strong>Kafka · {stats.broker}</strong>
            <span>
              {stats.hold > 0
                ? "Publisher held · " + Math.ceil(stats.hold) + "s"
                : "Publisher active"}
            </span>
            <button
              disabled={busy}
              onClick={() => request(stats.hold > 0 ? "resume" : "hold")}
            >
              {stats.hold > 0 ? "Resume delivery" : "Hold delivery 30s"}
            </button>
          </div>
          <div className="ticketStats">
            {[
              ["Seats left", 500 - stats.sold],
              ["Outbox", stats.outbox],
              ["Awaiting mail", stats.waiting],
              ["Publish retries", stats.retries],
            ].map(([label, value]) => (
              <div key={label}>
                <small>{label}</small>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <small>
            {demo
              ? "Simulated tab totals"
              : "Seat and mail totals from the ticket database · retries since startup"}{" "}
            · refreshed every 2s
          </small>
        </section>
      )}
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
