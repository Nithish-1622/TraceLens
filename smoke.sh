#!/bin/sh
set -eu
export BASE_URL=http://127.0.0.1:${PORT:-8080}
for attempt in $(seq 1 90); do
  code=$(curl -s -u "operator:$LENS_PASSWORD" -H 'Content-Type: application/json' -d '{"timeout":false}' "$BASE_URL/api/checkout" || true)
  if [ "$code" = '{"status":200}' ]; then break; fi
  sleep 2
done
test "$code" = '{"status":200}'
test "$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/api/spans")" = 401
test "$(curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/x-protobuf' -H 'X-Lens-Key: invalid' -d invalid "$BASE_URL/v1/traces")" = 401
test "$(curl -s -o /dev/null -w '%{http_code}' -u "operator:$LENS_PASSWORD" -H 'Content-Type: application/json' -d '{}' "$BASE_URL/api/compare")" = 400
cd web
npx playwright test workflow.spec.js
if [ -n "${VIEWER_PASSWORD:-}" ]; then
  test "$(curl -s -o /dev/null -w '%{http_code}' -u "viewer:$VIEWER_PASSWORD" "$BASE_URL/api/workspace")" = 200
  test "$(curl -s -o /dev/null -w '%{http_code}' -u "viewer:$VIEWER_PASSWORD" -H 'Content-Type: application/json' -d '{}' "$BASE_URL/api/checkout")" = 403
fi
