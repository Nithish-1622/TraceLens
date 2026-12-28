# Pre-production verification

## 0.1 foundation

The tested local workflow covers Java 21, PostgreSQL 16, four OpenTelemetry-instrumented HTTP processes, a React production build and Chromium.

- Maven verify passed two simulation tests covering exact single-request demand, cache bypass, deterministic saturation, percentile ordering and replica scaling.
- Node passed the graph test covering out-of-order spans, trace isolation and failure origin inference.
- Compose started successfully after reducing image and container storage. The smoke script checked unauthorized access, invalid credentials and invalid model input. Playwright exercised HTTP 200 and 504, four discovered services, inspection, replay, comparison and a child version with three links. WebGL is conditional in the test.
- The packaged and Vite workflows passed. An earlier Vite proxy rule intercepted api.ts. Limiting the proxy to /api/ fixed development loading.

## 0.2 release candidate

The Windows runner verified native Java processes, PostgreSQL and Chromium in GitHub Actions run 52152205126. WebSocket notifications now supplement polling. Incident history is reconstructed from indexed span data. Unit tests cover baseline leakage, warm-up, incomplete evidence and failure propagation. Investigation is heuristic and limited to retained samples.

## 0.3 release candidate

Network studio now executes bounded serial DAG workloads independently of the original single-service simulator. Verified locally with 19 Java tests, 6 TypeScript tests, 2 Chromium workflows and separate k6 trials documented under benchmarks. Simulation playback is bounded. The arrival profiles do not cover arbitrary trace mixes or parallel fork/join semantics.

## 0.4 release candidate

All 17 browser-domain tests and 19 Java tests passed. Three Chromium scenarios verified the local Compose distribution, including comparison across five worker plans and preparing a recommendation. No production deployment actions are exposed.

## 0.5 release candidate

Verified 23 TypeScript tests, 19 Java tests and four Compose browser scenarios, including import and preview. The adapters accept offline extracts. Live Kubernetes access, a running external Collector and third-party application SDKs were not exercised.

## 1.0 release candidate

Local verification passed 24 Java tests, 23 TypeScript tests and five Chromium workflows. The viewer could read metadata and received HTTP 403 for an operator write. Live WebSocket status was checked in the browser. The network screen fit a 390 px viewport without document overflow. Full WCAG conformance has not been audited.

A separate PostgreSQL restore retained the same workspace identity, 1,204 spans, 24 forecasts and 17 experiments as the source. GitHub Actions run 52154726252 also exercised native Windows services and the PowerShell restore drill. See benchmarks/README.md for the scheduler and k6 results.

### Deployment limits

A single application instance and database serve one project and environment. Additional workspaces require separate installations, databases and ports. The synthetic demo does not operate a real financial service. Imported deployment data is a point-in-time snapshot. Multi-host execution, arbitrary traffic mixes, general causal inference, optional scientific or AI services and automated remediation are outside this build. No customer environment, external ingress, SSO, enterprise multi-tenancy, continuous cluster synchronization or production rollout has been validated. Review the outstanding constraints and release criteria before promotion.

## 1.0.0-rc.3 visual refresh

The TypeScript suite passed 23 tests and Maven verified 24 Java tests. Chromium passed five isolated preview workflows. Checked 1366px desktop and 390px phone layouts, the bundled Google Sans face and the 3D to 2D transition. Replaced detached HTML label roots after reproducing a missing service during replay. WebGL2 is optional. The 3D module is loaded separately and is about 1 MB before compression. The preview uses tab-local synthetic data.

## 1.0.0-rc.4 product tour

The production frontend built and 23 TypeScript tests passed. Six browser workflows passed against the isolated preview, including the mobile tour with reduced motion. Checked widths of 320, 390, 1024 and 1440 pixels. The illustrated timings are fixed examples, separate from observed workspace data.

## 1.0.0-rc.5

Eight browser workflows passed on Compose and again on the public synthetic preview. See [acceptance evidence and remaining scope](docs/transformation.md).

## Ticket delivery monitoring · 1.1.0-rc.4

The booking and publisher-delay browser tests passed against Java, PostgreSQL and Kafka. All ten public browser flows passed against the synthetic preview. Local suites passed 31 Java and 28 frontend tests. [Walkthrough and screenshot](docs/tickets.md).
