# Network simulation

Open Simulation Studio for a declared checkout fixture or fit demand to the latest telemetry window. Fitting subtracts the union of child intervals clipped to each successful parent span. Up to 500 samples per service supply an empirical distribution after five observations. With fewer observations the model uses the sample mean, or 10 ms when empty. Missing child spans and client overhead bias this approximation. Worker counts and queue capacities require manual verification.

Fork the discovered route or import JSON or YAML. Each station must be reachable from one entry. Pipeline follows a single path. Sequential holds callers while children run in order. Parallel waits for all child calls. Async acknowledges publication separately from delivery. One mode applies to the tree. Shared descendants and cycles are unsupported. Configure up to 16 replicas per station with least-busy or round-robin routing. Full queues refuse admission. Immediate retries consume the visit budget. In-flight work can continue after a deadline.

For mean m, uniform service times span 0.5m to 1.5m. Log-normal demand has log standard deviation 0.5 with a mean correction. Exponential demand uses inverse CDF sampling. Arrival options are fixed, Poisson, ten-at-once bursts, a request-index ramp from 10% to 100%, and closed users who wait a fixed think time after each terminal outcome. Ties release resources before new arrivals. Random draws use request and station indices plus a run seed. Matching station order is important for paired experiments.

## Contracts and budgets

POST /api/forecasts accepts a Sweep defined in web/model.ts and optionally a parent version query parameter. GET /api/forecasts/jobs/{id} returns state, progress and version. POST JSON {} to /api/forecasts/jobs/{id}/cancel to interrupt. GET /api/forecasts lists recent versions. GET /api/forecasts/{version} returns the original input, report, engine, parent and creation time.

A job uses 2–10 seeds and up to eight rates. The browser selects half, nominal and twice the target for open traffic, clipped to 1–10,000 requests per second. Closed runs vary user count through separate experiments. A rate passes only when every replicate has completions and meets the specified successful-request P95, utilization and loss limits. The highest passing tested rate is specific to those sampled conditions. The empirical min–max range excludes runs without completions.

Each run permits at most 200,000 station visits, each sweep at most two million. Two concurrent jobs and six queued jobs share one process. The latest 100 job handles are ephemeral. Completed reports persist. Simulation replay retains up to 250 aggregated time bins across the run for each nominal first-seed run. The legacy single-service comparison uses a separate kernel and version history.

## Experiment suggestions

The rule engine reads the stored candidate at the nominal workload and first seed only. It checks worker utilization at 90%, database mean waiting above 1 ms, cache hits below 70%, queue rejection, modeled failures at shared dependencies, worker backlog over five requests, mean demand above or equal to 50 ms with observed queuing, and utilization below 15% after at least 100 visits. Unvisited resources are excluded. Each suggestion lists its evidence, assumptions and costs. Prepare experiment copies the saved candidate to a new baseline and changes one candidate parameter. Always rerun to check losses, P95 and utilization.

Architecture search varies one named worker pool across the distinct valid values of one, current workers minus one, current, current plus one and twice current. It submits each as a separate child forecast. Plans passing every sampled point rank first, followed by fewer workers then lower worst P95. This bounded local search has no global optimality guarantee. Cancellation interrupts the active child and leaves completed versions intact.
