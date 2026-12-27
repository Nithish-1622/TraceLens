# TraceLens

Visualize the architecture. Understand the execution. Simulate the future.

TraceLens is a local, single-operator engineering workspace. It reconstructs calls from OpenTelemetry spans and compares capacity assumptions with a Java discrete-event simulator. This is a pre-production build.

## Run locally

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
