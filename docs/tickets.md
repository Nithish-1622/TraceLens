# Neon Nights ticket sandbox

[Try the simulated workspace](https://tracelens.nithish16.me/?workspace&tickets). This browser version generates example traces and retains them in the tab. The screenshot below comes from the installed backend.

![Local booking trace](screenshots/tickets.png)

## Run with real telemetry on Windows

Use a trusted development machine. Install the [native Windows release](distribution.md), Python 3.12 x64 and Java 21. Native Kafka uses the included Maven wrapper and JDK 21. Docker Desktop is optional. Keep the TraceLens app on Windows so it can reach the companion on loopback. Run from the release directory in two Windows PowerShell 5.1 or PowerShell 7 terminals.

1. Configure PostgreSQL and .env as described in the README. Start the compiled app with `powershell.exe -NoProfile -File .\TraceLens.ps1 Start`.
2. In the second terminal run `powershell.exe -NoProfile -File .\demo\tickets\Start.ps1 -NativeKafka`. The first run resolves Apache Kafka 3.9.1 libraries from Maven Central with strict checksum checks. This creates a Python environment, starts a single local Kafka broker and launches four HTTP processes. Allow the broker a few seconds to start.
3. Open [Ticket booking](http://127.0.0.1:8080/?workspace&tickets) using the operator account, adjusting the port if needed. Alternatively select **Architecture → Ticket booking**.
4. Stop the companion with Ctrl+C. Native Kafka keeps its files under demo/tickets/.broker. To use Docker Desktop instead, omit -NativeKafka and stop the container with `docker compose -f demo/tickets/kafka.yaml stop`. Keep the same broker between runs. Stop TraceLens with `powershell.exe -NoProfile -File .\TraceLens.ps1 Stop`.

Use ports 19100–19103 and 9092–9093 only on loopback. Local processes can submit demo traffic. No real payments, personal information or outbound mail are involved. The local seat database resides in demo/tickets/tickets.sqlite3. Keep the same broker and database between runs.

## What to observe

- **Book ticket** returns 201. The edge checks a sliding limit of four origin requests in five seconds. A round-robin router forwards to one of two HTTP booking replicas. SQLite serializes the seat allocation while the payment service responds. A successful transaction persists a seat and outbox row together.
- A publisher forwards the outbox event to Kafka topic lens.ticket.confirmed. A consumer waits for the bounded FIFO worker to write a local mailbox record before committing its offset. Trace IDs deduplicate mailbox entries. Delivery can follow the HTTP response. If Kafka is offline, check for delayed delivery after restart.
- **Decline card** returns 402 and rolls back the seat. Inspect payment-sandbox and replay the failed trace.
- **Browse shows** twice within 30 seconds. The first lookup reads inventory. A hit returns the cached catalog with only the edge span. Seat counts can be stale between refreshes.
- **Ticket rush** attempts up to six real sandbox bookings, stopping at the first 429. Wait five seconds before retrying. The sandbox sells out at 500 seats.

## Inspect a delivery delay

1. Choose **Hold delivery 30s**, then **Book ticket**. The transaction reserves a seat. The publisher waits before sending new events to Kafka. Existing work can finish.
2. Watch **Outbox** and **Awaiting mail** rise. Choose **Resume delivery** or let the timer expire. The outbox shrinks after broker acknowledgement. Mail can arrive later.
3. Replay the booking to follow the Kafka and worker spans. Delivery counts use unique trace IDs so an event retry cannot double the count.

The installed panel polls every two seconds. Broker connectivity comes from a Kafka metadata request. Outbox counts unpublished records and awaiting mail counts seats without a mailbox entry. Publish retries reset when the companion restarts. This hold tests a publisher delay and leaves Kafka available. The hosted version models the hold in tab storage.

The separate recent trace panel computes counts and P95 from the latest shared 50 traces, filtered to the ticket scenario. These are trace-derived measurements. They exclude broker internals, hardware utilization and independent infrastructure metrics. A local cache models one CDN edge. The limiter, load balancer and queue are embedded components. The notification queue uses an in-memory worker and the Kafka broker is single-node. Do not use this demo as a production deployment.

## Browser verification

With Node 24 and the companion running, install web dependencies and Playwright Chromium as in the Windows guide. Set BASE_URL to the local TraceLens origin and LENS_PASSWORD to the operator password for the test process. From web run `npx.cmd playwright test tickets.spec.js`. This consumes demo seats. Run against an isolated test database.
