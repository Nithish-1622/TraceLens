#!/bin/sh
set -eu
service() {
  OTEL_SERVICE_NAME="$2" java -Xmx128m -javaagent:/demo/agent.jar -cp /demo Checkout "$@" &
}
service 9003 inventory -
service 9004 payments -
service 9002 orders localhost:9003,localhost:9004
service 9001 gateway localhost:9002
wait -n
exit 1
