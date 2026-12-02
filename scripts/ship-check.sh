#!/bin/sh
# Everything must pass before a push: types, copy rules, unit tests, browser tests (fresh build).
set -e
npx tsc --noEmit -p .
node scripts/banned-words.mjs
npx vitest run --reporter=dot
out=$(npm run test:e2e 2>&1 || true); echo "$out" | grep -E "passed|failed|flaky" || true
echo "$out" | grep -qE "[0-9]+ failed|[0-9]+ flaky" && { echo "browser tests failed"; exit 1; }
echo "$out" | grep -qE "[0-9]+ passed" || { echo "browser tests did not run"; exit 1; }
echo "ship-check: all green"
