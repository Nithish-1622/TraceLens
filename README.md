# TraceLens

Visualize the architecture. Understand the execution. Simulate the future.

TraceLens is a Windows-first engineering workspace with separate operator and viewer roles. It reconstructs calls from OpenTelemetry spans and compares capacity assumptions with a Java discrete-event simulator. This is a pre-production build.

## Windows 11 quick start

Install PowerShell 7.4+, Git for Windows, Node.js 24, a JDK 21 with JAVA_HOME configured, and PostgreSQL 16 or later. Use a dedicated empty database owned by a local login. The native path runs on Windows without Docker or WSL.

```powershell
git clone --branch pre-production https://github.com/Nithish-1622/TraceLens.git
Set-Location TraceLens
pwsh -File .\TraceLens.ps1 Build
```

Create a file named .env in the project folder. Replace these example settings with your local PostgreSQL credentials and two different long random secrets (use 32 hexadecimal characters or more). Keep .env private. The PostgreSQL service must be running.

```ini
DB_URL=jdbc:postgresql://127.0.0.1:5432/tracelens
DB_USER=tracelens
LENS_PROJECT=checkout
LENS_ENV=local
DB_PASSWORD=replace-with-database-password
LENS_PASSWORD=replace-with-operator-password
INGEST_TOKEN=replace-with-random-hex-token
```

```powershell
pwsh -File .\TraceLens.ps1 Start
pwsh -File .\TraceLens.ps1 Test
pwsh -File .\TraceLens.ps1 Stop
```

After Start, visit http://127.0.0.1:8080 and sign in as operator with LENS_PASSWORD. Leave it running while working. Test exercises the demo and saves experiments. Stop shuts down only the Java processes launched by this script. Logs are under target. Reserve ports 19001 through 19004 for the demo.

### Optional Docker Desktop setup on Windows

With Docker Desktop running in Linux container mode, use a fresh checkout and run `pwsh -File .\TraceLens.ps1 Compose`. This builds the app and generates .env if absent. Use the same Test command, then `pwsh -File .\TraceLens.ps1 Down` to stop containers. Keep the database password unchanged across restarts.

### Alternate POSIX setup

Use Linux with JDK 21, Node 24, npm, curl, sha256sum, Docker and Compose v2. The initial build needs Maven Central and npm access. Run at the repository root.

```sh
git switch pre-production
./build.sh
# Generate these once. Keep the same database password across restarts.
(umask 077; set -C; {
  echo "LENS_PASSWORD=$(openssl rand -hex 24)"
  echo "INGEST_TOKEN=$(openssl rand -hex 24)"
  echo "DB_PASSWORD=$(openssl rand -hex 24)"
} > .env)
docker compose up -d
docker compose ps
```

Open http://localhost:8080 with username **operator** and the LENS_PASSWORD from .env. Allow the four demo JVMs time to initialize. Set PORT in .env to change the host port. Use `docker compose down` before rebuilding the mounted jar. The database volume persists.

1. Click **Run checkout**. Wait for the next three-second refresh. The gateway calls orders, which calls inventory and payments. Toggle 3D on WebGL2 browsers and select a service to inspect its spans.
2. Choose **Payment timeout**. The payments process waits 350 ms and returns HTTP 504. Inspect the deepest observed errors. Select a trace to isolate it and scrub the waterfall or play it over four seconds.
3. Select payments and **Model capacity**. Compare the default one and two replicas. Change the database pool and cache hit probability. Save a run and reuse its candidate as the baseline for a child version. These changes never modify the running services.

## Verify

```sh
(cd web && npx playwright install chromium)
set -a
. ./.env
set +a
./smoke.sh
```

The smoke test sends real synthetic requests and creates experiments. Run it in the isolated demo workspace. For iteration use `./mvnw test`, `cd web && npm test` or `npm run dev` from web with the API running on port 8080. API_URL overrides the Vite proxy target.

## Instrument another local application

Set OTEL_SERVICE_NAME, OTEL_EXPORTER_OTLP_TRACES_PROTOCOL=http/protobuf, OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=http://localhost:8080/v1/traces and OTEL_EXPORTER_OTLP_TRACES_HEADERS=x-lens-key=YOUR_INGEST_TOKEN on an instrumented process. Use an alphanumeric token. Send uncompressed batches. All input shares one workspace. Use only trusted synthetic data. Do not expose the HTTP listener publicly.

See [architecture and contracts](docs/architecture.md) and [verification](PROGRESS.md).

## Release policy

Use phase branches and focused conventional commits. Integrate verified commits on pre-production. Promote to main through an owner-reviewed release pull request. Never force push, directly push production changes or automatically merge a release.

## Network experiments

Use [Network studio](docs/network.md) to edit a dependency graph, fit demand, introduce resource failures, sweep workloads and compare versions. Follow the [Windows validation guide](benchmarks/README.md) to compare the demo model with a separate k6 run.

## Integrations

See [Connecting applications from Windows](docs/integrations.md) for the optional Collector, Java, Python and Node.js instructions, offline Docker and Kubernetes metadata exports and JSON imports. Load [the sample manifest](integrations/checkout.json) into Network studio to inspect a branch without application telemetry.

## Operating and upgrading

Read the [security model](docs/security.md) before connecting applications. Follow [backup and recovery](docs/recovery.md) before applying database migrations. Versioned pre-releases are on [GitHub Releases](https://github.com/Nithish-1622/TraceLens/releases). To prepare a new version on a release branch use `pwsh -File .\ops\Set-Version.ps1 -Version 1.0.0-rc.2` with the next unused version. Update CHANGELOG.md and run Build and Test before tagging. Stable promotion requires owner review.

## Screenshots

[Service topology](docs/screenshots/topology.png) · [3D workspace](docs/screenshots/scene.png) · [Network studio](docs/screenshots/studio.png)
