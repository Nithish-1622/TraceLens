# Pre-production verification

The tested local workflow covers Java 21, PostgreSQL 16, four OpenTelemetry-instrumented HTTP processes, a React production build and Chromium.

- Maven verify passed two simulation tests covering exact single-request demand, cache bypass, deterministic saturation, percentile ordering and replica scaling.
- Node passed the graph test covering out-of-order spans, trace isolation and failure origin inference.
- Compose started successfully after reducing image and container storage. The smoke script checked unauthorized access, invalid credentials and invalid model input. Playwright exercised HTTP 200 and 504, four discovered services, inspection, replay, comparison and a child version with three links. WebGL is conditional in the test.
- The packaged and Vite workflows passed. An earlier Vite proxy rule intercepted api.ts. Limiting the proxy to /api/ fixed development loading.

## Open work

This build models a selected service with a database and cache. Graph snapshots preserve context but do not drive a full distributed simulation. The demo uses synthetic HTTP services and does not run real payment processing, Redis or an application datastore. Polling, finite history, name-based identity and simple layout limit scalability. Error origins are hypotheses. Dedicated incident storage, WebSocket delivery, calibrated prediction, advanced architecture advice, distributed execution, optional AI, project isolation, SSO, and formal performance and accessibility baselines remain open. No production deployment has been validated.

## 0.2 release candidate

The Windows runner verified native Java processes, PostgreSQL and Chromium in GitHub Actions run 52152205126. WebSocket notifications now supplement polling. Incident history is reconstructed from indexed span data. Unit tests cover baseline leakage, warm-up, incomplete evidence and failure propagation. Investigation is heuristic and limited to retained samples.

## 0.3 release candidate

Network studio now executes bounded serial DAG workloads independently of the original single-service simulator. Verified locally with 19 Java tests, 6 TypeScript tests, 2 Chromium workflows and separate k6 trials documented under benchmarks. Simulation playback is bounded. The arrival profiles do not cover arbitrary trace mixes or parallel fork/join semantics.

## 0.4 release candidate

All 17 browser-domain tests and 19 Java tests passed. Three Chromium scenarios verified the local Compose distribution, including comparison across five worker plans and preparing a recommendation. No production deployment actions are exposed.

## 0.5 release candidate

Verified 23 TypeScript tests, 19 Java tests and four Compose browser scenarios, including import and preview. The adapters accept offline extracts. Live Kubernetes access, a running external Collector and third-party application SDKs were not exercised.
