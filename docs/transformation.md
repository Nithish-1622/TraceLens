# Twin workspace engineering record

Baseline 3ba7c63. The original specification, audit and transformation request require observable behavior behind each control. The shipped tour exposes simulated tab data at the public URL. Windows serves a protected UI plus Java and PostgreSQL. Keep the same components and exclude the preview transport from Java builds.

| Stage | Existing implementation and gap | Acceptance check |
|---|---|---|
| 1 | Telemetry records service names only. Route objects and forecasts lack reusable versions. | Preserve instance evidence, create and read immutable parented versions, validate routes and restore after restart. |
| 2 | Separate tabs and a mean-only inspector. | Navigate a shared project shell, inspect percentiles, search and return to an open experiment. |
| 3 | Graph joins exist but animation keys on destination. | Two callers sharing a child must not both light. Retain selection across renderers and scrub the actual request. |
| 4 | Two disconnected studios, raw link strings, first 250 events. | Fork a selected graph, edit resources visually, compare branches and seek to the last virtual event. |
| 5 | Network traverses a serial list. | Verify explicit synchronous, parallel and asynchronous policies, resource release, deadline and retry limits with deterministic cases. |
| 6 | Existing sweeps, heuristic recommendations and search. | Compare saved inputs and measured outcomes, inspect loss and objective failures, apply a proposed change and rerun. |
| 7 | PowerShell, Collector, Compose and browser tests. | Exercise connection guidance, fallback, branch persistence, real checkout and synthetic demo separately. |

## Backend to UI map

| Capability | Access and verification |
|---|---|
| OTLP and WebSocket | Integration status and live map. Verify a new trace after running the instrumented demo. A socket alone does not establish exporter health. |
| Discovery and component statistics | Explorer uses the same service identities and parent evidence in both projections. Inspector metrics are windowed span statistics. |
| Trace reconstruction and anomaly ranking | Replay aligns span timestamps. Incident archive opens retained failures. Investigation presents ranked evidence and missing parents. |
| Versioning, branching and persistence | Studio saves station graphs separately from forecast reports. Retrieve the parent to verify immutable inputs. Project/environment are installation boundaries. |
| Workloads and scheduler | Studio selects arrival process, resources, seeds and objectives. Job progress is polled. The playback clock comes from returned events. |
| Simulation, comparison and capacity | Review first-seed resource results separately from repeated sweep envelopes. No real workload is injected by a virtual experiment. |
| Intelligence | Inspect a rule and prepare a new candidate. Search explores one worker pool. Verify changes with another run. |
