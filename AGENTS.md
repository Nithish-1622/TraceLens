# TraceLens contributor guide

Keep the Java 21 simulation kernel independent of Spring and persistence. The Spring MVC boundary validates requests, stores OTLP evidence through JDBC and serves the React TypeScript app. Keep observed evidence separate from user assumptions. Never log raw telemetry or commit local credentials.

Use conventional commits on phase branches. Integrate verified work on pre-production and reserve main for owner-approved releases. Follow README.md to run ./build.sh and ./smoke.sh. Record actual outcomes and unresolved limitations in PROGRESS.md. Add migrations instead of editing applied SQL.
