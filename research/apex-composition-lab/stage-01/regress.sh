#!/usr/bin/env bash
set -eu
lab=$(cd "$(dirname "$0")" && pwd)
repo=${APEX_REPO:-"$lab/../VerletDrift"}
cd "$repo/research/scientific-rebuild/fast-vehicle-poc/variable-terrain"
export CHROMIUM_PATH=${CHROMIUM_PATH:-"$lab/chromium.sh"} APEX_VERSION=z1 APEX_TRACE_TIMING=1
unset AUDIT_JSON APEX_TEST_MP3
mkdir -p "$lab/diagnostics"
result=0
for script in apex-patch-audit.cjs apex-z1-editor.test.cjs apex-z1-trace.test.cjs apex-startup-sequence.test.cjs apex-acoustic-analysis.test.mjs apex-acoustic-import.test.cjs; do
  if node "$script" > "$lab/diagnostics/$script.log" 2>&1; then echo "$script PASS"; else echo "$script FAIL"; result=1; fi
done
exit "$result"
