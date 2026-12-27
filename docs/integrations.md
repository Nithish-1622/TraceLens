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
