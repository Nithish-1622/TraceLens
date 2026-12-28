<div align="center">

<img src="web/public/tracelens.png" width="104" alt="TraceLens lens and branching trace" />

# TraceLens

**Explore service dependencies, replay failures, and test capacity changes before deployment.**

[![Build and tests](https://github.com/Nithish-1622/TraceLens/actions/workflows/verify.yml/badge.svg?branch=pre-production)](https://github.com/Nithish-1622/TraceLens/actions/workflows/verify.yml)
[![Windows](https://img.shields.io/badge/Windows-11-2563eb)](docs/setup.md)
[![Java](https://img.shields.io/badge/Java-21-b45309)](pom.xml)
[![License](https://img.shields.io/badge/license-MIT-16835d)](LICENSE)

[**Try the interactive demo**](https://tracelens-nithish.vercel.app/) · [Windows download](https://github.com/Nithish-1622/TraceLens/releases/tag/v1.1.0-rc.4) · [Documentation](#documentation) · [Changelog](CHANGELOG.md)

[Ticket booking walkthrough and Windows setup](docs/tickets.md) · [Try the synthetic ticket demo](https://tracelens.nithish16.me/?workspace&tickets)
</div>

TraceLens is a Windows-first digital twin for distributed systems. It reconstructs service calls from OpenTelemetry traces and lets you explore them in 2D and 3D. A Java discrete-event simulator compares changes to workers, queues, cache behavior, and database capacity without touching the running services.

[![TraceLens showing the checkout gateway, service dependencies, error evidence and a replay timeline](docs/screenshots/topology.png)](https://tracelens-nithish.vercel.app/)

Open the [product tour](https://tracelens-nithish.vercel.app/) to compare sample checkout timings or [enter the demo workspace](https://tracelens-nithish.vercel.app/?workspace) directly.

> **Preview scope** — The [Vercel demo](https://tracelens-nithish.vercel.app/) uses synthetic traces and browser-local simulations. Data stays in the current tab. The Windows application runs the Java engine and stores observations and experiments in PostgreSQL.

## Investigate a checkout failure

1. **Capture a request.** Select **Run checkout** to follow a request from the gateway through orders, inventory, and payments. Switch to 3D and inspect a service.
2. **Replay a timeout.** Select **Payment timeout**, then **Replay**. Inspect upstream errors and the evidence behind each ranked hypothesis. Missing spans can change the ranking.
3. **Compare alternatives.** Open **Simulation Studio**, fork a baseline, and change a worker pool or queue limit. Run a sweep to see which tested rates satisfy your latency, loss, and utilization objectives.

| Interactive topology | Network experiments |
| --- | --- |
| [![Three-dimensional service call graph](docs/screenshots/scene.png)](docs/screenshots/scene.png) | [![Baseline, candidate and workload controls](docs/screenshots/studio.png)](docs/screenshots/studio.png) |

## Run on Windows

Use the [prebuilt ZIP](docs/distribution.md) or build from source with Windows PowerShell 5.1 or PowerShell 7, JDK 21, Node.js 24, Git, and PostgreSQL 16+. Docker Desktop is optional.

```powershell
git clone --branch pre-production https://github.com/Nithish-1622/TraceLens.git
Set-Location TraceLens
powershell.exe -NoProfile -File .\TraceLens.ps1 Build
```

Create a dedicated database and configure [your local .env file](docs/setup.md). Then start the five Java processes.

```powershell
powershell.exe -NoProfile -File .\TraceLens.ps1 Start
```

Open [127.0.0.1:8080](http://127.0.0.1:8080) and sign in as `operator`. Use `Test` to run the Chromium workflows against an isolated demo, and `Stop` to shut down the application.

## Architecture

```mermaid
flowchart LR
    A[Instrumented services] -->|OTLP traces| B[Spring Boot]
    B <--> C[(PostgreSQL)]
    B <-->|REST and WebSocket| D[React and Three.js]
    B -->|Versioned scenario| E[Java simulator]
    E -->|Results and replay| B
```

Choose pipeline, sequential, parallel or asynchronous execution for a supported route. Validate estimates against measured traffic before sizing infrastructure. Read the [engineering record](docs/transformation.md) for verification and remaining limits.

## Documentation

| Goal | Guide |
| --- | --- |
| Install and run | [Windows setup](docs/setup.md) · [Release archive](docs/distribution.md) |
| Connect services | [OpenTelemetry, Docker, Kubernetes and Jaeger](docs/integrations.md) · [Sample manifest](integrations/checkout.json) |
| Understand the engine | [Architecture and contracts](docs/architecture.md) · [Network simulation](docs/network.md) |
| Validate a model | [k6 trials and JVM benchmarks](benchmarks/README.md) · [Verification record](PROGRESS.md) |
| Operate safely | [Security and access](docs/security.md) · [Backup and restore](docs/recovery.md) |

## Contributing

Base focused branches on `pre-production`. Include tests and verification results with each change. The `main` branch is reserved for owner-approved production releases. See [contributor guidance](AGENTS.md) and [version history](CHANGELOG.md).

## License

TraceLens is available under the [MIT License](LICENSE). Third-party components retain their respective licenses.
