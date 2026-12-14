# Legacy behavior and parameter ownership

This ledger indexes 64 behavior compounds. A compound is an observable signal or operation with a distinct input/output contract. One compound can own many controls. A control such as Primary Bayan level can be consumed by several compounds. Class is assigned to the behavior scope stated in each record. The denominator excludes thousands of possible preset, gear, source and node combinations. Exhaustiveness remains unverified.

| Class | Count | Evidence and scope |
|---|---:|---|
| A | 5 | Native graph supports resonator triggering, MIDI filtering, parallel engine processing, quantity conversion and typed derivative. Uses shared resources and read-only source taps. |
| B | 1 | Multiple Gain nodes reproduce a fixed steady-state coefficient. Live automation paths can differ. |
| C | 31 | Partial reconstruction. Examples include unavailable simulation signals, dynamic source allocation and inaccessible native mix handoff. |
| D | 7 | Reusable additions could express the bounded behavior named in the row. Runtime and integration still require implementation. |
| E | 11 | A specialized processor is appropriate. Recorded acoustic body already exposes a usable encapsulation for one mechanism. |
| F | 6 | Compiler, persistence, loader and observation belong to shared services. |
| G | 1 | Sound Library command can share implementation while retaining original contextual launch points. |
| U | 2 | V9 imprint's active reachability and its legacy controls need further investigation. V10 uses some of the same state. |

The six A/B rows represent 6/64 ≈ 9.4% of this reviewed set. 31/64 ≈ 48.4% are partially reproducible. Advancing from partial to independently reproducible requires the complete set shown per row. The capability matrix counts projected coverage only for C/D rows whose requirements are all selected. Such a match describes a design hypothesis, pending implementation, integration and verification.

[JSON ledger](behaviors.json) · [CSV ledger](behaviors.csv) · [Source ledger](behaviors.tsv)

## Time and precedence

```text
Pointer and keyboard handlers → raw pedal demand → recorded blip on crossing
                                       ↓
                          throttle ramp → 5 ms-bounded physics steps
                                       ↓
                 vehicle and WIRE19 snapshots → Studio frame / event dispatch
                                       ↓
                legacy layer-specific control updates → Web Audio automation
```

The host schedules an animation-frame loop. Vehicle time is capped at 50 ms per frame and subdivided into steps of at most 5 ms. Legacy ride/coast behavior is computed using the frame-stamped state. Engine loop mix refresh checks more than 22 ms elapsed and occurs before the current frame's WIRE evaluation. V7 and left-manual updates check at least 20 ms, right reeds and rail check 30 ms. At 60 Hz these checks produce quantized update intervals. WIRE19 uses capped dt for most controls and real elapsed seconds for Rate of Change. GPU, worklet, Web Audio and scheduler execution are separate clock domains.

The Studio bridge exposes WIRE stock IDs, values and quantity metadata. Studio reads through stockValue. Engine taps resolve to LOOP_BUS, FX_INPUT and EB7.b.Engine. EB7.b.Engine receives several paths, so its scope exceeds an isolated post-FX engine stem. [Bridge declarations](../stage-07/index.html#L9183-L9202)

## Conflicts and overlap

| Shared context | Native writers, readers and sequencing | Effect on graph reconstruction |
|---|---|---|
| Ordinary WIRE destination | Manual DOM value persists separately. One authored route copies source, scales only with prepared adapter, clamps at destination. A missing/muted source falls back to manual. Legacy import inserts a compatibility node which adds a smoothed envelope to manual. | Preserve replacement vs additive behavior, and explain raw, effective and consumed values separately. [WIRE19](../stage-07/index.html#L3702-L3804) |
| Coupling macro | v12Coupling handler reads its DOM value and writes separate rbResonance/rbImprint DOM bases. Downstream rbV reads each through WIRE. WIRE exposes v12Coupling as source. Preset restore replays controls then explicitly restores both saved bases. | Macro split and direct branch override coexist. Model macro as explicit two-target edit. [Macro](../stage-07/index.html#L6886-L6907) · [Restore](../stage-07/index.html#L7543-L7575) |
| Labour Drive | Manual drive floors calculated load with max. An active route replaces the internal contribution. Running gate and FX bypass condition the smoothed state. | A value of 0.2 can differ depending on whether it came from the manual slider or a cable. Expose arbitration state. [Labour](../stage-07/index.html#L1896-L1917) |
| Primary Bayan pitch | V7 shared-root consumers observe an enabled, synchronized, active root. Foundation, extension and V2 update on own clocks. V7 updates later in tick, so earlier consumers may see prior root. Root/anchor heuristics differ by mechanism. | Label desired and applied pitch and anchor separately. Preserve previous-frame ordering until intentionally revised. [Frame order](../stage-07/index.html#L2069-L2094) · [V7 tonic](../stage-07/index.html#L3192-L3202) |
| Score transport | Studio observes shared snapshot and emits events with its own dedupe. Host field position advances later in tick. Shared playback commands delegate to host buttons. Host field, right-hand influence and Studio voice triggering can all consume the same score. | Keep one transport and independently route note events. [Bridge](../stage-07/index.html#L9183-L9202) · [Event dispatch](../stage-07/studio.js#L151-L177) |
| Legacy sample layers | Quality monitor sync shadows dedicated Bells/Bayan with matching active Studio sample-bank routes or listen isolation. Solo and release use additional decisions. Same-name instrument controls may only share media. | Distinguish a bank identity, allocator and monitoring owner. Test duplicate activation and tails before consolidation. [Quality](../stage-06/quality.js#L258-L305) |
| Studio parameter | Active scalar edge replaces node manual for its own inlet, clamped after conversion. Strike reads event parameters at dispatch. Live audio nodes use supported live fields. Scalar cable levels are accepted in schema but edgeValue does not multiply them. | Legacy scalar and event levels must retain behavior. Expose whether consumption is latched or live. [Parameter evaluation](../stage-07/studio.js#L31-L65) |
| Studio audible output | Listen modes classify provenance using structural routes including muted cables. Parallel permits processed engine returns and avoids duplicate direct engine path. Host listening/solo gates coordinate with patch output. | Use explicit Tap, Insert and Return roles. Validate transitions with PCM. [Output provenance](../stage-06/audio.js#L274-L304) |
| Startup and rail | Audio-time plan, seq token and rail generation overlap. r16Tick avoids overwriting hum under active SEQ ownership; stalls suppress planned shutdown choreography. | Scope writes in single transport transaction. [Rail](../stage-07/index.html#L7944-L7974) · [Startup](../stage-07/index.html#L8546-L8613) |
| Simulation draft restore | Gear and vehicle parameters use separate pending and active values. Apply/restore require stationary neutral/idle. Reverse ratio sign is restored at commit. | Explicit commands and validator for structural edits. [Apply gate](../stage-07/index.html#L1767-L1789) · [Preset](../stage-07/index.html#L7543-L7577) |

## Proposed destination contract

Each target needs an owner, stable ID, quantity/unit, mutability and clock. Keep requested, base and effective values distinguishable. Let a graph contribute explicit replacement, offset or scale, with deterministic ordering and conflict validation. Define mute, disconnect, invalid source, undo and in-flight transition behavior. Apply adapters once at the chosen boundary. Separate numerical and acoustic clipping reports. Use scoped transactions for group edits, preset restore, voice handoff and takeover of a live route. Preserve serialized legacy evaluation.

Use native audio/simulation processors and asset services where graph ordering cannot supply the applicable clock, feedback, continuity or allocation invariant. Route observation through optional probes scoped to an owner.

## Coasting experiment

[Interactive synchronized plot](coast.html) · [Research preset](coast-experimental-preset.json) · [Measurements and samples](coast-results.json) · [Repeatable test](coast-audit.cjs)

The research evaluator starts from an empty composition and executes a serialized acyclic graph of reusable scalar operations plus one prior state. The oracle extracts coastSmooth, coastTarget and coastUpdate directly from pinned host source into a separate VM with deterministic telemetry, level, source-scale and AudioParam stubs. The graph calls none of those functions.

The graph computes speed magnitude, roll window, throttle response, torque and acceleration weights, enable gate, conditional attack/release, one-pole blend, release cutoff and level multiplier. Restoring its serialized data creates fresh state. Both runs receive 1,600 mixed-dt frames over 38.8 simulated seconds. Inputs cover throttle, gear engagement, forward/reverse travel, shift, brake, disable/enable and level changes. Seven additional boundaries exercise stationary, off, reverse, roll window endpoints, combined brake/shift and release to exact zero.

Target, blend and requested gain have peak and RMS error **0** within a 10⁻¹² tolerance. Timings include VM and harness overhead. The research schema requires the isolated evaluator. A native reconstructor still needs signed telemetry, safe ownership and selection plus smoothing state. Audio sample playback, AudioParam scheduling, original engine coast crossfade, field mute and output routing are outside this equivalence result.

```sh
node coast-audit.cjs
python3 build-behaviors.py
```

Run the test beside pinned Stage 07 source. Saved results, the research preset and report are readable offline.
