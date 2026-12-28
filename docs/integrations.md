# Connecting applications from Windows

Use a separate TraceLens installation and PostgreSQL database for each project and environment. Set unique credentials in each .env. Keep ingress on loopback. Supply INGEST_TOKEN to an OpenTelemetry Collector process through its environment. Never include it in committed configuration. Run the collector on the same machine with integrations/collector.yaml. It accepts OTLP gRPC on 4317 and OTLP HTTP on 4318, and forwards uncompressed trace batches to port 8080. Change its destination when using another port.

In a new PowerShell terminal for the application set the following common options.

```powershell
$env:OTEL_SERVICE_NAME='store'
$env:OTEL_EXPORTER_OTLP_ENDPOINT='http://127.0.0.1:4318'
$env:OTEL_EXPORTER_OTLP_PROTOCOL='http/protobuf'
$env:OTEL_METRICS_EXPORTER='none'
$env:OTEL_LOGS_EXPORTER='none'
```

- Java or Spring Boot — launch with `java -javaagent:target/demo/agent.jar -jar my-app.jar` after building TraceLens.
- Node.js — install @opentelemetry/api and @opentelemetry/auto-instrumentations-node in the application. Launch with `node --require @opentelemetry/auto-instrumentations-node/register app.js`.
- Python — install opentelemetry-distro and opentelemetry-exporter-otlp in the application environment. Run `opentelemetry-bootstrap -a install` and then `opentelemetry-instrument python app.py`.
- Other SDKs — export traces to the same endpoint with stable service names and propagate W3C trace context on outbound requests.

Send a test transaction, inspect the observed services and verify missing parent counts. Keep the original application configuration available for rollback. Local examples assume compatible SDKs. Do not export private application data without a review of captured attributes.

## Offline topology import

Under Network studio open Import or export architecture. Upload integrations/checkout.json or a JSON object using format tracelens, an entry service name, a services array of name, kind, workers and meanMs, and a links array of from>to strings. The supported kinds are GATEWAY, SERVICE, DATABASE, CACHE, QUEUE, WORKER and EXTERNAL. Only service names and calls are retained from Jaeger JSON exports. The browser rejects files over 1 MiB. Inspect all service names before saving experiments.

For inventory exports select only a project or namespace you control.

```powershell
.\integrations\Export-Docker.ps1 -Project shop | Set-Content shop.json
.\integrations\Export-Kubernetes.ps1 -Namespace staging | Set-Content staging.json
```

These optional commands use the active Docker or kubectl context. They omit secrets, environment variables and raw deployment specs. Ready replicas and deployment generation appear alongside current live service coverage. Counts do not set worker capacity. Choose Merge matching live calls or enter edges by hand. Name matches are tentative. Generation metadata alone cannot establish that a deployment caused an error. The import file remains local until a derived graph is submitted.
