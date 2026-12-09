#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
check() {
  python3 - <<'PY'
import json
pairs=json.load(open('comparison.json'))['pairs']
assert len([p for p in pairs if p["ref"].startswith('quiet-')])==2
for p in pairs:
    failed=[k for k,v in p['checks'].items() if not v]
    if failed: raise SystemExit(f'Stop gate at {p["obs"]}: {failed}')
PY
}
python3 analyze.py
check
for ms in 200 20 50 100; do
  for kind in analytical vehicle; do
    # Alternate acquisition order to reduce mode/order confounding.
    modes='obs ref'
    if [[ $kind == vehicle ]]; then modes='ref obs'; fi
    for mode in $modes; do
      name="stall-$ms-$kind-$mode"
      if [[ ! -f "runs/$name/manifest.json" ]]; then node run.cjs "$name" "${mode^^}" "$kind" "$ms"; fi
    done
    python3 analyze.py
    check
  done
done
