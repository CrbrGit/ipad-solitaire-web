#!/usr/bin/env bash
# Runs all tests, or only the suites named: rules, play, app. Everything runs in Docker, without network.
# The browser tests (play, app) want 2 GB of memory (MEMORY) or more, so GitHub runs them at each push. Once, with network: scripts/test.sh prepare
set -euo pipefail
cd "$(dirname "$0")/.."
IMAGE=mcr.microsoft.com/playwright:v1.56.1-noble
as_me=(--rm --init -u "$(id -u):$(id -g)" -e HOME=/tmp)
if [ "${1:-}" = prepare ]; then
  mkdir -p .work/pw
  exec docker run "${as_me[@]}" -e PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 -v "$PWD/.work/pw:/pw" -w /pw "$IMAGE" sh -c 'npm init -y >/dev/null; npm i --no-fund --no-audit playwright@1.56.1'
fi
python3 scripts/stamp.py --check
[ $# -gt 0 ] || set -- rules play app
mkdir -p shots .work/pw
for suite in "$@"; do
  echo "== $suite"
  # One process per suite, so that the browser starts with free memory.
  docker run "${as_me[@]}" --network none --memory "${MEMORY:-2000m}" --shm-size 600m -e PLAYWRIGHT_DIR=/pw -v "$PWD:/w" -v "$PWD/.work/pw:/pw:ro" -w /w "$IMAGE" \
    node --test --test-timeout=240000 --test-reporter=spec ${ONLY:+--test-name-pattern="$ONLY"} "tests/$suite.test.mjs"
done
