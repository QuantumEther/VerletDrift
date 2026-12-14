# WIRE19 typed operation examples

[Open the interactive comparisons](index.html) or load an individual preset in the [Stage 07 synthesizer](../../stage-07/). All three fixtures use WIRE19's versioned `foundation` node. Load presets through the normal Stage 07 **Load preset** action. Open **Acoustic Studio → Patch Studio** and select a node to edit its operation, units, quantities and unconnected defaults. The **WIRE19 operators** group in the Add picker exposes 47 operations. The underlying kind stays the same when switching configurations. Its operation version and fields are serialized with the node.

| Example | Native graph | Preset |
| --- | --- | --- |
| A · RPM-dependent gain | Map 1,000–6,500 RPM to 0–1, Clamp, square the result, map into amplitude gain 0.15–0.55, then drive Master volume. | [RPM-dependent gain](rpmGain-preset.json) |
| B · Conditional gain | Compare RPM to 4,000 and throttle opening to 0.55, AND the two Boolean outputs, and use Select to choose 0.8 or 0.3 gain. | [RPM and throttle](conditional-preset.json) |
| E · Cents to playback ratio | Feed a typed 117-cent constant to Cents to frequency ratio. Edit the constant or replace the calculation. Inspect the output in the editor. This fixture has no audible target. | [Cents conversion](cents-preset.json) |

A and B change effective Master volume when imported. The two authored values are linear Amplitude gain before the host's Master DSP scaling. The static example browser runs only the operation library and shows graph output and direct calculation. It does not attempt to reproduce AudioParam automation or playback.

## Evaluation rules

Foundation nodes compile the operator contract before installing a graph. Incompatible or unverified quantities cannot drive a typed inlet. Same-quantity representations use the shared unit adapters. Boolean cables carry JavaScript Boolean values. They cannot drive numerical inlets or controls through implicit conversion. The legacy numerical nodes and their readers retain their previous rules.

An unconnected or muted inlet cable uses the saved socket default. A connected inlet with no value stays unavailable. Invalid arithmetic yields no output and a diagnostic. In this case the ordinary host target uses its normal no-driver fallback. Select chooses a value eagerly from the already evaluated upstream graph and reads only the selected branch's result. An unavailable unused branch can be ignored. Upstream scheduling, audio routing and event dispatch are unchanged.

WIRE19 compiles up to 160 custom nodes and 240 cables (existing limits) with acyclic, topologically ordered evaluation. Foundation adds a configured `version: 1` operator within a version 3 WIRE19 graph. An explicitly authored binding is required on all edges touching a Foundation node. Older saved graphs retain their prior versions and adapters. Edits to an operation are accepted only when its existing cables remain valid for the updated contract. If the revised quantity or sockets change, disconnect the affected cables before applying the change.

## Reproduction

From `research/apex-composition-lab/stage-07`, run `node build.mjs` and `node foundation-wire.test.cjs` with Playwright installed and Chromium available. Set `CHROMIUM_PATH` to a different browser installation. The fixture serves the full repository on loopback. In an instrumented page it substitutes deterministic telemetry readers, compares scalars with direct calculations at RPM limits and threshold boundaries, records precision and tests native preset round trips. The ordinary editor paths are exercised by quick addition, socket clicks, editing and reload. Invalid version, Boolean-to-numerical connection and invalid divide cases are also checked.

[Measured browser results](wire-results.json). [Graph definitions](foundation-graphs.js).
