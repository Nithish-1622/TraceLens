#!/bin/sh
set -eu
./version.sh
(cd web && npm ci && npm test && npm run build)
${MVN:-./mvnw} clean verify
mkdir -p target/demo
javac --release 21 -d target/demo demo/Checkout.java
curl -fsSL https://repo.maven.apache.org/maven2/io/opentelemetry/javaagent/opentelemetry-javaagent/2.15.0/opentelemetry-javaagent-2.15.0.jar -o target/demo/agent.jar
echo '7ecffb5fdda5d2e0fd0125abaffa218146a23dc2402d5c7b30cf5a2f2c3ff241  target/demo/agent.jar' | sha256sum -c -
# Only compiled, non-secret assets are shared with the unprivileged Compose JVMs.
chmod 755 target/demo
chmod 644 target/demo/*.class target/demo/agent.jar target/tracelens.jar demo/start.sh
