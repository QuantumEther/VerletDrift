# Reproduction and package layout

The cumulative archive contains the unchanged first-pass package under ORIGINAL-INVESTIGATION-05, an exact copy of its original ZIP, and all Pass 02 work under TERRA-INVESTIGATION-05-PASS-02. Projects use generated signals only.

The application baseline is git commit 3b7a7abeda45cc0736f001659c142f5f2c1eae36, app path research/apex-composition-lab/stage-09/m42. Serve an isolated git archive of research/apex-composition-lab over HTTP. The scripts use APEX_URL if supplied, otherwise loopback port 3905 at that app path. They import Playwright from /workspace/.verlet-linux/node_modules/playwright/index.mjs and use CHROMIUM when supplied, otherwise /usr/bin/chromium. The baseline used Chromium 156 on Debian 13.

Run from the Pass 02 directory. Scripts write evidence and projects at those paths, so copy the directory before replaying. Several scripts read Pass 01 fixtures from /workspace/Investigation05. Restore ORIGINAL-INVESTIGATION-05 to that location on a new machine or adjust those fixture paths. scripts/cancel-import.mjs uses the included generated 32-file cancel-bank folder. Never use private recordings in these fixtures.

- dual-socket.mjs reproduces both incorrect connected indicators.
- slip-expression.mjs and slip-fit-control.mjs construct and verify the source-range issue. range-family.mjs is a synthetic evaluator probe.
- deep-ui.mjs measures a synthetic reconvergent graph through the editor. deep-audio.mjs and deep-live-control.mjs add temporary observer code to disposable pages. audio-worklet.mjs compares an audio-thread probe and a main-thread observer.
- duplicate.mjs, duplicate-pinned.mjs, roundtrip.mjs, roundtrip-repeat.mjs, remove-shared.mjs, shared.mjs, resource-replacement-live.mjs, invalid-import.mjs and cancel-import.mjs exercise ownership, history, import and playback.
- published-rewire.mjs, interface-live.mjs, groups-live.mjs, frozen-edit.mjs and capacity-ui.mjs cover group boundary and routing interactions.
- sequence.mjs executes reproducible seeded transactions using internal functions. live-history.mjs and events-live.mjs exercise UI control changes while playing.
- beating.mjs builds the two-oscillator composition and records analyser RMS samples.

AudioWorklet and ScriptProcessor probes attach to the disposable browser's audio graph. They measure its buffers and callbacks, not physical speakers. Instrumented graphs, observer effects, harness errors and unverified areas are described in the correction and coverage files.
