# Phase III baseline

The working branch is `feature/apex-stage07-sound-library`. Its remote HEAD at the start of Phase III was `c2c2a56bfcfb48b9a413a6769443aaf31076458f`. The Stage 07 application at that revision has the same Git tree as the audited app at `bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c`. The initial worktree preserves that revision for comparisons.

## What was rerun

The generated-file check, all ten Stage 07 unit and browser suites and all three inherited Stage 06 regression suites passed in the baseline run. The inherited suites load Stage 07 for the candidate and preserve their historical reference URLs. The typed derivative browser threshold passed on this run. The preceding audit recorded two failures under irregular frame scheduling, so this pass does not establish reliable threshold detection under load.

The logs include fitted scalar signals, accepted patch transitions, generated test PCM, schedule and browser checks, samples of bridge values and control and audio benchmark outputs. [Baseline regression evidence](baseline-results.json)

## Reference materials

- The published [control and behaviour inventory](../stage-07-modularity-audit/index.html) describes original numeric routes and evidence from the browser.
- The [ownership probe](../stage-07-modularity-audit/conflict-probe-results.json) reproduced the source-only Master lag and mismatched V6 and V7 preset restores at the same application tree.
- The [native WIRE19 trials](../stage-07-modularity-audit/recon-results.json) include coasting, limiter and RPM-dependent bank blend traces. The [Maqam measurements](../stage-07-modularity-audit/maqam-results.json) identify the boundaries of the controlled pitch and gain comparison.
- Historical coverage includes [typed throttle](../stage-07/typed-rate-example.json), [typed RPM](../stage-07/typed-rate-rpm-example.json), Studio and WIRE19 bridge fixtures, old Stage III serialization, spectral editor operations and controlled MIDI or voice allocation.
- The preceding architecture decisions retain documented raw bindings and versioned adapters. WIRE19 runs before the Studio read. Layered gains, saved curves and timed transport retain their own owner and clock. Experimental execution operates on copied graphs outside host playback.

Run commands from the matching checkout under `research/apex-composition-lab/stage-07/` with Node, Playwright and Chromium available. Set `CHROMIUM_PATH` for the browser binary and `NODE_PATH` if Playwright is installed in a different checkout.

```sh
node build.mjs --check
for suite in *.test.cjs; do node "$suite"; done
for suite in test.cjs quality-test.cjs performance-test.cjs; do node regressions.cjs "$suite"; done
```
