#!/bin/sh
set -eu
if [ "$#" = 1 ]; then
  echo "$1" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?$'
  test -z "$(git tag --list "v$1")"
  printf '%s\n' "$1" > VERSION
  sed -i "/<artifactId>tracelens<\/artifactId>/s|<version>.*</version>|<version>$1</version>|" pom.xml
  (cd web && npm version "$1" --no-git-tag-version --ignore-scripts)
fi
version=$(cat VERSION)
grep -Fq "<artifactId>tracelens</artifactId><version>$version</version>" pom.xml
test "$version" = "$(node -p "require('./web/package.json').version")"
test "$version" = "$(node -p "require('./web/package-lock.json').version")"
test "${GITHUB_REF_TYPE:-branch}" != tag || test "$GITHUB_REF_NAME" = "v$version"
