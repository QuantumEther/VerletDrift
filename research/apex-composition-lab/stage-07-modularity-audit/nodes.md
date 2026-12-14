# Production graph capability audit

Chromium read the Stage 07 application from the Pages development branch at 1006137db33cfe8f8b694c0972a69c9e77cccd0a. Stage 07 files match bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c. [Node registry CSV](nodes.csv) · [Parameter socket registry CSV](node-targets.csv) · [Factory group templates](node-templates.json) · [Probe measurements](node-probe-results.json)

## What can be authored

| Domain | Production authoring | Boundary |
| --- | --- | --- |
| WIRE19 | 13 addable operators, 8 stock sources, control sockets on eligible host ranges and math nodes | A fourteenth kind is the legacy offset produced by migration. WIRE19 carries finite JS numbers. Shape and Smooth use ratio sockets. No audio samples, collection types or event outlets. |
| Studio | 36 types across vehicle, events, control, audio, spectral and voices. Three catalog entries instantiate groups using those types. | No generic arithmetic beyond scalar mappings, scalar-to-event conversion, custom output to WIRE19, or feedback. Spectrum ports transport fixed band profiles. |
| Bridge | WIRE19 and host symbols can supply Studio control inputs. The editor can show both graphs. | Studio stock references are read-only. Outputs cannot address WIRE19 or host inlets. Native audio taps are host resources. |
| Groups | Studio nesting, input/output and parameter exposure, export and instantiation. | Groups package node instances and references. They do not execute as typed functions or loop bodies. |
| Host parameter I/O | 193 controls in the live stock parameter registry, of which 181 exposed an input. | An input socket does not prove every code path consumes the driver. Twelve controls were read-only. Embedded frames can have visually wrapped controls that are not host sockets. |

The [JSON registry](nodes.json) records sockets, quantities, field ranges, precision, default settings, scheduling, authoring, state and persistence. The observed default configurations are one point within the catalogue's representation options. The runtime WIRE19 validator defines configurable units and fallbacks at [index.html, lines 3472–3548](../stage-07/index.html#L3472). Studio defines control bounds independently of signal classes at [model.js, lines 4–84](../stage-07/model.js#L4). JS control precision is binary64. FFT bins are Float32 followed by JS reductions. Event payloads and timestamps use JS values. Native Web Audio sample stream and AudioParam implementation precision depend on the browser. Hardware quantization and roundoff were not measured.

## Routing and timing

```text
DOM pedal demand ─┬─> host immediate triggerBlip threshold
                  └─> assisted and smoothed frame throttle → host vehicle substeps
                                               │
                                        WIRE19 DAG ──> host effective controls
                                               │        (one active driver)
                                               └─> Studio stock read
                                                   on demand, event or AudioParam update
Host native audio buses ───────────────────────> Studio taps → Web Audio → Patch output
Studio host events and score ──────────────────> filter + dispatch → voice allocation
```

1. A DOM key or pointer handler can cross the native blip threshold immediately. Each animation frame first applies shift assist to the pedal target, then slews with 45 ms rising and 25 ms falling constants. Vehicle integration uses substeps no greater than 5 ms under a 50 ms frame-dt clamp. WIRE19 receives snapshots after these substeps. [Host frame scheduling](../stage-07/index.html#L2062)
2. WIRE19 samples stock sources, evaluates linked nodes topologically and computes one effective value per target. Both derivatives use actual elapsed frame seconds. Other stateful math uses capped simulation dt. A graph edit or registered input change can cause an additional zero-duration evaluation. Muted or missing inputs may fall back to the manual setting. Grouped audio setters smooth again via Web Audio. A disconnected custom operator needs a link to participate in topological evaluation. [WIRE19 evaluation](../stage-07/index.html#L3775)
3. Studio reads control inputs at a ≥32 ms frame gate for periodic audio updates, plus graph edits and macro previews. Event latches sample again during dispatch. Studio does not have a single control evaluation cache. A branch can be recursively read for each target. Some bridge sources recompute a current telemetry read on request. Analyzer profiles use an additional ≥80 ms audio-clock gate. These thresholds are not fixed rates or audio sample frequencies. [Studio frame and dispatch](../stage-07/studio.js#L682) · [Profile update](../stage-06/spectral.js#L23)
4. WIRE19 adds terms in saved order and rejects a second cable to an ordinary inlet. Studio accepts many audio or event inputs, deduplicating same voice/note during one dispatch. It rejects several control/profile cables to a single inlet. An editor reconnect to an occupied single socket may replace the old cable as one commit. Both validators reject directed cycles, even with a Delay node. Studio applies level to audio branches. The levels accepted and serialized on control, event and profile edges are ignored in processing. [Studio compile rules](../stage-07/model.js#L124) · [Native branch gain](../stage-06/audio.js#L232)
5. Studio engine taps expose LOOP_BUS, FX_INPUT and EB7.b.Engine. A patch can process these host signals, while cycle generation and phase alignment stay within the host. Cathedral Room uses the host IR. It does not recreate the score-driven Cathedral mechanism. Spectral Imprint is eight peaking filters under profile control. It does not transport spectral phase or synthesize the analyzed waveform. [Host bridge](../stage-07/index.html#L9188) · [Studio processor switch](../stage-06/audio.js#L152)

## Verified compatibility and writer semantics

- Verified unit metadata distinguishes dimensional compatibility from semantic identity. Rotational speed and frequency have the same dimension. Similar numerical representations do not imply authoring compatibility. Ratio displays in percent, while a percent-valued signal computes 0–100. Unknown endpoints and explicit historical raw cables preserve numeric transfers. WIRE19 separately enforces legacy socket units where no adapter applies.
- Unit bindings store a versioned declaration and derive the scale at compile time. This preserves 250 ms ↔ 0.25 s. The verified linear group does not implement dB↔linear amplitude or hp↔watts. Some stock labels are inferred from UI text, which should stay distinct from authoritative metadata. [Quantity adapter source](../stage-07/quantities.js#L218)
- MagnitudeIn extracts a signed number in the selected declared reference. It does not apply abs. Numeric export units are not dimension-polymorphic arithmetic. WIRE19 clamps at registered destination reads and Studio clamps at numeric parameter reads. WIRE19 Map Range emits no value when disconnected. Studio map/curve evaluates its low endpoint. WIRE19 Map to units emits its explicit low endpoint. [WIRE19 operator execution](../stage-07/index.html#L3705) · [Studio numeric evaluation](../stage-07/studio.js#L42)
- Normal single-driver semantics use effective replacement and preserve the manual value. The migrated WIRE19 Legacy Offset adds a slewed reduction to the stored manual control. That compatibility code does not imply a general additive port. Studio macros preview then change the underlying control. Related procedural writes need separate ownership analysis.
- Legacy Rate of Change has an absolute-magnitude mode and slew. The ratio rate label uses pp/s for display after scaling by 100. The computational legacy stream remains ratio/s. The opt-in Typed Rate of Change supports throttle ratio, throttle percent and RPM only. It can preserve state when upstream identity matches. Startup, engine mode change, invalid input and long frame gaps re-prime. No additional raw input sampling occurs. Clutch telemetry is gear-gated engagement, so it doesn't restore the original pedal movement timing.
- Shape can emit sustained scalar threshold states. Studio trigger ports require discrete events. Host gear/redline/clutch detectors, manual buttons and musical source interpretation produce the available event stream. Existing ratios cannot be connected directly to audio trigger ports.

## Persistence, authoring and evidence

The global host preset saves manual settings, WIRE19 graph, Studio patch, vehicle configuration and analysis configuration. WIRE19 graph inputs accept v1–3 and export v2 or v3. Studio accepts v3–5 and exports v4 or v5. Stage II v1 compatibility uses a separate migration. Studio stores names and sample roots, group ports and score data. PCM, current transport and runtime derivative history stay transient. A composition with references to WIRE19 needs the same stock context or a host preset. [Preset snapshot and import](../stage-07/index.html#L7515) · [Studio export](../stage-07/studio.js#L373) · [Group compiler](../stage-07/model.js#L203)

Chromium added Multiply Add through the normal picker. A connected test graph returned 0.19999999999999998 and kept that exact result after serialization. The probe also tested denominator zero, disconnected maps, cycle and second-writer rejection, semantic rejection, ignored Studio control level, Studio reverse-route rejection, curve extrapolation and the 250 ms→0.25 s bridge. Tolerance for non-exact assertions was 1e−12.

The baseline controlled audio test rendered a damped strike over 36,000 samples at 48 kHz. Manual 0.25 s and adapted 250 ms both produced peak 0.1695153862, RMS 0.01342985954, onset frame 12473 and maximum sample delta zero. This verifies one adapted envelope setting and does not establish complete instrument equivalence. The [rerun records](node-test-reruns.json) preserve the original output and provenance. Authoring trial coverage includes hybrid trigger acceptance and preset/undo parity. Browser timings depend on renderer and concurrent load. They are not audio CPU or DSP render budgets.

## Evaluator timing

A Chromium evaluator-only probe compiled serial Multiply Add chains. It warmed each scenario for 150 iterations, then measured 15 batches of 400 calls to the normal WIRE19 evaluator with 1/60 s model dt. Results below are per-evaluation batch averages. The 95th percentile is the nearest-rank statistic over 15 batches, thus the largest observed batch average.

| Custom nodes | Cables | Median | p95 |
| --- | ---: | ---: | ---: |
| 0 | 0 | 0.00250 ms | 0.00825 ms |
| 48 | 48 | 0.01875 ms | 0.07825 ms |
| 160 | 160 | 0.04425 ms | 0.10600 ms |

This tests the stock evaluator without rendering, gesture capture, audio workloads, profile extraction or fresh graph compilation on each tick. It uses a simple homogeneous chain and one level destination. Per-call outliers or allocations cannot be inferred from batch averages. The isolated probe tracks evaluator cost, while the live integration tests separately show frame delays. Studio control/profile costs differ with recursion, sink count, and Web Audio workload. See [machine-readable samples](node-probe-results.json).

## Test coverage and one live threshold failure

Eight of nine baseline graph suites passed. The typed-rate browser suite twice timed out waiting for live release below −1 ratio/s. That timeout came after deterministic derivative, preset and inspector assertions and the positive live threshold. A shorter diagnostic wait captured actual signed release. It observed −0.5217 to +2.8753 ratio/s across 37 frames. The late trace contained sample intervals of roughly 83–233 ms in this headless environment. This establishes sign and bridge scale under that run and leaves the live threshold and timing behavior unverified on representative hardware. The frames include slow rendering and scheduling. They demonstrate why a frame sampler cannot substitute for timestamped input events during rapid gestures.

From this directory, run Node with Playwright available and Chromium installed. Set CHROMIUM_PATH when needed.

```sh
python3 node-notes.py
node node-audit.cjs
node node-rate-release-probe.cjs
```

The first two commands regenerate the registry from the preserved Stage 07 source and audit annotations. The last command reruns the original typed-rate browser checks in memory and logs elapsed times if live release misses its threshold. Existing suites can be rerun directly from the Stage 07 directory. Audio comparison results originate from connections.test.cjs. The release diagnostic is included in the rerun record.

## Remaining primitives

| Family | Existing equivalents | Missing for broader reconstruction |
| --- | --- | --- |
| Arithmetic | WIRE19 ratio operators, same-unit divide, constants, remapping, Studio curve | Unit-polymorphic arithmetic, min/max and abs, explicit typed log/power, rounding and fold, finite missing-value policy |
| Logic | Shape threshold/hysteresis, normalized reverse, window and range | Comparisons of arbitrary compatible quantities, Boolean type, switch and threshold events |
| Time | Legacy and typed derivatives, Smooth; Studio audio delay and LFO, host event latches | Timestamped raw input, generic gesture detector, bounded state/timers, sample and hold, scalar delay |
| Collections | Groups, internal nearest-root scan, fixed-band profiles | Typed tables, index, stable nearest/reducers, bounded user-driven map/iteration |
| Musical | Fixed semitone tuning inside voice DSP, score and MIDI source | Editable tuning operations, note quantization, event conversion, interval and octave folding outside instruments |
| Audio and spatial | Mix, gain, filters, convolution, pan, selective spectral processing | Host phase-aware engine, geometric scene/source transforms, reusable modal DSP boundaries, explicit delayed feedback policy |
| Authoring | Studio packages with exposed controls and groups | Promoted Main bindings, ownership/replacement contracts across domains and complete versioned asset-reference projects |

[Reusable operation contracts and collection bounds](node-capabilities.md)
