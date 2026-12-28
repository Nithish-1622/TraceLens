"""Single-host ticket sandbox. Run with a local Kafka broker and TraceLens."""

import contextlib, itertools, json, os, queue, secrets, sqlite3, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from confluent_kafka import Producer, Consumer
from opentelemetry.proto.collector.trace.v1.trace_service_pb2 import (
    ExportTraceServiceRequest,
)

key = os.environ["INGEST_TOKEN"]
lens = os.getenv("TICKET_LENS", "http://127.0.0.1:8080")
broker = {
    "broker.address.family": "v4",
    "bootstrap.servers": os.getenv("TICKET_BROKER", "127.0.0.1:9092"),
}
topic = "lens.ticket.confirmed"
jobs = queue.Queue(32)
exports = queue.Queue(1024)
replicas = itertools.cycle([19101, 19102])
lock = threading.Lock()
expiry = 0
cached = ""
arrivals = []
database = os.getenv("TICKET_DB", "tickets.sqlite3")


def db():
    return contextlib.closing(sqlite3.connect(database, timeout=3))


@contextlib.contextmanager
def span(ctx, name, protocol="http"):
    trace, parent = ctx
    sid = secrets.token_hex(8)
    batch = ExportTraceServiceRequest()
    resource = batch.resource_spans.add()
    resource.resource.attributes.add(key="service.name").value.string_value = name
    s = resource.scope_spans.add().spans.add(
        trace_id=bytes.fromhex(trace),
        span_id=bytes.fromhex(sid),
        parent_span_id=bytes.fromhex(parent),
        name=name,
        start_time_unix_nano=time.time_ns(),
    )
    s.attributes.add(key="network.protocol.name").value.string_value = protocol
    try:
        yield (trace, sid), s
    except Exception:
        s.status.code = 2
        raise
    finally:
        s.end_time_unix_nano = time.time_ns()
        try:
            exports.put_nowait(batch.SerializeToString())
        except queue.Full:
            print("Trace buffer full", flush=True)


def export():
    while True:
        data = exports.get()
        try:
            with urlopen(
                Request(
                    lens + "/v1/traces",
                    data,
                    {"Content-Type": "application/x-protobuf", "X-Lens-Key": key},
                ),
                timeout=3,
            ) as r:
                r.read()
        except Exception as e:
            print("Trace export failed", type(e).__name__, flush=True)


def call(port, ctx, action):
    body = json.dumps([ctx, action]).encode()
    with urlopen(Request(f"http://127.0.0.1:{port}/", body), timeout=6) as r:
        return json.load(r)


def edge(ctx, action):
    global expiry, cached
    with span(ctx, "cdn-edge") as (edge_ctx, root):
        now = time.monotonic()
        if action == "catalog" and now < expiry:
            return 200, "Cache hit · " + cached
        with span(edge_ctx, "rate-limiter", "local") as (_, limit), lock:
            arrivals[:] = [t for t in arrivals if now - t < 5]
            if len(arrivals) >= 4:
                root.status.code = limit.status.code = 2
                return 429, "Retry after 5 seconds"
            arrivals.append(now)
            port = next(replicas)
        with span(edge_ctx, "load-balancer") as (lb, bal):
            status, note = call(port, lb, action)
            if status >= 400:
                root.status.code = bal.status.code = 2
            if action == "catalog" and status == 200:
                cached = note
                expiry = now + 30
            return status, note


def book(ctx, action, port):
    with span(ctx, "booking-" + ("a" if port == 19101 else "b")) as (
        api,
        s,
    ), db() as conn:
        if action == "catalog":
            with span(api, "event-catalog", "sqlite"):
                sold = conn.execute("select count(*) from seats").fetchone()[0]
                return 200, f"Neon Nights · {500-sold} seats at last refresh"
        with span(api, "seat-inventory", "sqlite") as (_, seat):
            conn.execute("begin immediate")
            number = conn.execute("select count(*)+1 from seats").fetchone()[0]
            if number > 500:
                seat.status.code = s.status.code = 2
                return 409, "Sold out"
            conn.execute("insert into seats values (?,?)", (number, ctx[0]))
        status, note = call(19103, api, action)
        if status != 200:
            s.status.code = 2
            conn.rollback()
            return status, note
        with span(api, "booking-db", "sqlite") as (record, _):
            conn.execute("insert into outbox values (?,?)", record)
            conn.commit()
        return 201, f"Seat {number} reserved"


hold_until = 0
retries = 0
broker_state = "Checking"


def monitor():
    global broker_state
    from confluent_kafka.admin import AdminClient
    from confluent_kafka import KafkaException

    client = AdminClient(broker)
    while True:
        try:
            metadata = client.list_topics(timeout=2)
            broker_state = "Connected" if metadata.brokers else "Offline"
        except KafkaException:
            broker_state = "Offline"
        time.sleep(3)


def snapshot():
    with db() as conn:
        sold, pending, waiting = conn.execute("""
            select count(*), (select count(*) from outbox), count(*) - count(mailbox.trace)
            from seats left join mailbox using(trace)
        """).fetchone()
    return dict(
        sold=sold,
        outbox=pending,
        waiting=waiting,
        retries=retries,
        broker=broker_state,
        hold=max(0, round(hold_until - time.monotonic(), 1)),
    )


def publish():
    global retries
    producer = Producer({**broker, "message.timeout.ms": 4000})
    while True:
        with db() as conn:
            row = conn.execute("select trace,parent from outbox limit 1").fetchone()
            if row and time.monotonic() >= hold_until:
                with span(row, "kafka", "kafka") as (message, s):
                    errors = []
                    producer.produce(
                        topic,
                        key=row[0],
                        value=json.dumps(message),
                        on_delivery=lambda e, m: errors.append(e),
                    )
                    if producer.flush(5) or not errors or errors[0]:
                        s.status.code = 2
                        retries += 1
                        time.sleep(1)
                        continue
                    conn.execute("delete from outbox where trace=?", (row[0],))
                    conn.commit()
        time.sleep(0.05)


def consume():
    consumer = Consumer(
        {
            **broker,
            "group.id": "lens-mail",
            "auto.offset.reset": "earliest",
            "enable.auto.commit": False,
        }
    )
    consumer.subscribe([topic])
    while True:
        m = consumer.poll(1)
        if not m or m.error():
            continue
        ctx = json.loads(m.value())
        with span(ctx, "message-queue", "fifo") as (job, _):
            done = threading.Event()
            jobs.put((job, done))
            done.wait()
        consumer.commit(message=m, asynchronous=False)


def notify():
    while True:
        ctx, done = jobs.get()
        with span(ctx, "ticket-mailer", "local"), db() as conn:
            time.sleep(0.04)
            conn.execute("insert or ignore into mailbox values (?)", (ctx[0],))
            conn.commit()
        done.set()


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        global hold_until
        port = self.server.server_port
        if self.headers.get("Origin") or self.headers.get("Sec-Fetch-Site"):
            return self.send_error(403)
        if port == 19100 and self.path in ("/stats", "/hold", "/resume"):
            if self.path != "/stats":
                hold_until = time.monotonic() + 30 if self.path == "/hold" else 0
            result = snapshot()
        elif port == 19100:
            if self.path not in ("/book", "/decline", "/catalog", "/burst"):
                return self.send_error(404)
            for _ in range(6 if self.path == "/burst" else 1):
                trace = secrets.token_hex(16)
                status, note = edge(
                    (trace, ""), "book" if self.path == "/burst" else self.path[1:]
                )
                if status == 429:
                    break
            result = dict(trace=trace, status=status, note=note)
        else:
            ctx, action = json.loads(
                self.rfile.read(int(self.headers["Content-Length"]))
            )
            if port == 19103:
                with span(ctx, "payment-sandbox") as (_, s):
                    time.sleep(0.08)
                    result = [200, "Paid"]
                    if action == "decline":
                        s.status.code = 2
                        result = [402, "Card declined · seat released"]
            else:
                result = book(ctx, action, port)
        data = json.dumps(result).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def serve(port):
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    threading.Thread(target=export, daemon=True).start()
    server.serve_forever()


if __name__ == "__main__":
    from multiprocessing import get_context

    with db() as conn:
        conn.executescript("""pragma journal_mode=WAL;
  create table if not exists seats(number integer primary key,trace text unique);
  create table if not exists outbox(trace text primary key,parent text);
  create table if not exists mailbox(trace text primary key);""")
    for port in range(19101, 19104):
        get_context("spawn").Process(target=serve, args=(port,), daemon=True).start()
    for work in [publish, consume, notify, monitor]:
        threading.Thread(target=work, daemon=True).start()
    serve(19100)
