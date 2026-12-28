# Engineering design and limits

## Observation

Four Java processes exchange HTTP requests in one demo container. The OpenTelemetry Java agent creates and propagates spans. Spring MVC accepts OTLP protobuf on POST /v1/traces with X-Lens-Key. A batch is limited to 1 MiB and 2,000 spans. Invalid protobuf returns 400, excess returns 413. JDBC writes a batch to PostgreSQL with a unique trace and span ID pair. Duplicate exports have no effect. Names must match [a-zA-Z0-9._-]{1,80}. The receiver drops arbitrary attributes, events, headers and payloads before storage. Names and IDs can still identify applications. Expiration runs hourly for spans older than seven days. Saved experiments remain until the database is removed.

The HTTP Basic operator can use every API below. The optional viewer is limited to authenticated reads. See [security](security.md). JSON writes require application/json. Browser clients stay on the same origin. Use TLS and a proper identity layer before any network deployment.

| Method | Route | Contract |
|---|---|---|
| GET | /api/spans | Up to 1,500 spans from the 50 most recently received traces. Fields trace, id, parent, service, nanos (decimal string), ms and failed |
| POST | /api/checkout | Boolean timeout selects a fixed demo path. Response status is the upstream HTTP code |
| POST | /api/compare | Input described below. Returns id, created and data containing serialized versioned results |
| GET | /api/experiments | Latest 50 saved runs, newest first |

The browser joins parents inside one trace only. It collapses same-service spans for topology edges and retains them for the waterfall. Each observed cross-service parent-child pair adds evidence to a directed call. Breadth-first levels place services from roots to dependencies. Cycles without roots use level zero. The 2D and 3D views share selection and graph data. No dependency is inferred for an absent parent. A failed span without a failed child is a possible origin. Sampling, clock skew, late delivery and truncation weaken this heuristic. Mean span times include nested client work.

## Single-service experiments

The separate [network simulator](network.md) models multiple dependent stations. The single-service contract below remains available for simple cache and database comparisons.

Example POST /api/compare

```json
{
 "service":"payments","nodes":["orders","payments"],"links":["orders>payments"],"parent":null,
 "rate":80,"count":2000,"seed":42,
 "baseline":{"replicas":1,"serviceMs":15,"connections":3,"databaseMs":20,"cachePercent":10},
 "candidate":{"replicas":2,"serviceMs":15,"connections":3,"databaseMs":20,"cachePercent":10}
}
```

Each version freezes the client-supplied topology, model pair, engine version, workload and estimates in JSONB. Parent IDs refer to earlier runs. The topology is context for a single-service model. Only the selected service and its hypothetical database consume simulated resources.

The first arrival occurs at zero. Subsequent intervals are exponential with mean 1000/rate ms. Split random streams pair arrivals and cache uniforms across scenarios. A priority queue orders virtual events by time, stage and request index. Each stage reserves the earliest available worker in FIFO order. A hit skips the database. Service workers are released before database waiting. Demand is fixed, queues are unbounded within the finite run, and all work drains. Throughput is completion count divided by elapsed virtual seconds. Utilization is busy time divided by elapsed time and pool size. Percentiles use nearest ranks. These finite-run estimates include startup and drain, with no calibration or confidence intervals.

Each model permits 1–128 workers and connections, 1–10,000 ms demand and 0–100% hits. Workloads allow 1–5,000 arrivals/s and 10–20,000 requests. Two comparisons can run simultaneously per JVM. Excess receives 429. Memory is linear in request count. Event scheduling costs O(n log n).

## Decisions

A Java 21 modular monolith and PostgreSQL keep operation local. Direct JDBC handles batches and immutable JSON snapshots. Flyway owns schema changes. React and Three.js load the WebGL scene on demand. Authenticated change events, periodic snapshot reconciliation and a shared graph projection keep replay independent of a persistent connection. The current renderer targets small graphs. Large graphs need aggregation, layout workers and rendering budgets.

## Incident investigation

The same-origin authenticated /events WebSocket coalesces changes into spans.changed.v1 notifications at 500 ms intervals. The UI refreshes on connection, retries with 1–30 second backoff, polls every three seconds during outages and reconciles every 30 seconds while online. GET /api/incidents lists the latest 100 failing trace IDs. GET /api/traces/{id} fetches up to 1,500 retained spans for replay.

The live history supplies earlier, other-trace samples per service. After five samples, an error or latency above the median plus max(1 ms, 3 × 1.4826 × MAD) is anomalous. Three consecutive anomalies count as sustained. EWMA uses alpha 0.2. Scores give four points for no observed failing child, one per distinct failing upstream service capped at three, and two for unusually high latency. Missing direct parents subtract two points and reverse timestamp order subtracts one. These heuristics are not probabilities. Archive retention follows span retention.
