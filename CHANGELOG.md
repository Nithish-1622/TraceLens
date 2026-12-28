# TraceLens releases

Versioned candidates use annotated vMAJOR.MINOR.PATCH-rc.N tags on verified pre-production commits. Stable versions require reviewed promotion to main. Never move a published tag. Run ./version.sh VERSION before cutting a candidate, record changes here, run verification and push the annotated tag. CI checks agreement between the tag, Maven, npm and VERSION and archives tested packages.

## 0.1.0-rc.1

Retrospective baseline at 919b8d4. Service discovery, trace replay and seeded capacity comparison. The original package manifests predate synchronized versioning.

## 0.2.0-rc.1

Native Windows lifecycle, Windows CI, authenticated change events with polling recovery, seven-day incident retrieval, rolling baselines, ranked hypotheses and upstream impact evidence.

## 0.3.0-rc.1

Bounded network simulation, event playback, resource inspection, asynchronous cancellable jobs, empirical demand fitting, workload sweeps, explicit objectives, paired seeds, immutable forecasts and Windows k6 validation.

## 0.4.0-rc.1

Eight evidence-based architecture rules, reversible candidate edits, bounded resource search, persisted alternatives and explicit optimization trade-offs. Includes Windows runner files in the archive.

## 0.4.0-rc.2

Supersedes rc.1, which failed Windows module resolution. Uses distinct component names on case-insensitive filesystems and checks naming in CI.

## 0.5.0-rc.1

Local manifest and Jaeger imports, Docker and Kubernetes inventory adapters, Collector configuration, live edge reconciliation, editable topology previews and Windows integration documentation.

## 1.0.0-rc.1

Pre-production qualification build. Adds project and environment binding, an optional viewer role, ingestion key rotation, limiting of request sizes and rates, a recent-trace index, on-demand 3D rendering, live trace animation and Windows backup and restore checks. Review docs/security.md, docs/recovery.md and docs/distribution.md before installation. Use a dedicated database and back up before applying migrations.

## 1.0.0-rc.2

Use this candidate in preference to earlier builds. It moves to Spring Boot 4.2.1, Jackson 3, Tomcat 11.0.30 and PostgreSQL JDBC 42.7.15. The dependency workflow independently checks the npm lockfile and packaged JVM libraries, fails on high or critical findings and requires actual Spring Boot package detection. No schema changes from rc.1. The [portable distribution guide](docs/distribution.md) covers Windows installation.

## 1.0.0-rc.3

New TraceLens mark, locally hosted Google Sans, responsive trace metrics, curved 2D links and interactive service models with replay-driven packets. Desktop browsers with WebGL2 open in 3D. Small screens open in 2D.

## 1.0.0-rc.4

The root page now presents a guided checkout trace with an animated service map, a timing comparison and reduced-motion support. Bookmark /?workspace for direct access to the dashboard.

## 1.0.0-rc.5

Fork live topology into an editable candidate. Save immutable snapshots, import YAML, compare execution modes, inspect event playback and test throughput and queue objectives. See [validation and limitations](docs/transformation.md).

## 1.1.0-rc.1

Optional ticket booking sandbox with two booking processes, a cached catalog, throttling, Kafka, a notification queue and an isolated trace view. See [Windows setup and scope](docs/tickets.md).

## 1.1.0-rc.2

Count successful delivery by unique booking trace. A broker restart produced duplicate consumer spans for one mailbox row. The dashboard now respects the mailbox idempotency key.

## 1.1.0-rc.3

Both the main launcher and ticket companion support Windows PowerShell 5.1. Init generates configuration without building or starting services. Maintenance scripts may still require PowerShell 7.

## 1.1.0-rc.4

Add native Kafka startup for Windows, live booking database and broker metrics, reversible delivery holds and replay updates for late spans. See [ticket monitoring](docs/tickets.md).

## 1.1.0

Stable release of the Windows ticket sandbox and monitoring workspace. Run native Kafka with Windows PowerShell 5.1, follow a booking through payment and confirmation, inspect delivery backlog and replay late spans. The [ticket guide](docs/tickets.md) covers local setup and the synthetic web preview.
