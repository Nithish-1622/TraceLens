# Release gates

1. Foundation through replay — verify OTLP identities, out-of-order joins, no invented edges, keyboard interaction and 2D fallback.
2. Simulation and versioning — verify deterministic seeds, saturation limits and immutable parentage. Add calibrated workloads and multi-service execution before making architecture-wide predictions.
3. Failure intelligence — validate hypotheses on partial traces and introduce confidence estimates only after measuring accuracy against labelled faults.
4. Prediction — compare held-out workloads with estimates, report intervals and error distributions, then consider architecture recommendations.
5. Production — establish project isolation, rate limits, retention policies, load tests, accessibility checks, restore drills and release review. Defer optional AI until evidence-backed rules are validated.

For benchmarks record hardware, JVM flags, build SHA, seeds, warmup and sample count. Report median and p95 cost across repeated runs for throughput, memory and frame time. Keep simulated time separate from wall time.
