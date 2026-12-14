# From hosted synthesizer to reusable instruments

## Runtime boundaries

```text
Input events and selected files
     │
     ├── Vehicle and transport state ── simulation telemetry
     │                                         │
     │                          WIRE19 scalar/control evaluator
     │                             │                          │
     │                     host parameter targets    valid scalars via bridge
     │                             │                          ↓
     ├── Existing engine and acoustic mechanisms ───→ Studio graph and voice scheduler
     │          │                                           │
     └──────────┴────────────── listening paths and master ←─┘
                               │
                               └── analysis taps and retrospective capture
```

| Owner | Actual implementation | Reusable boundary |
|---|---|---|
| Vehicle and transport | Stage 07 host state, `stepVehicle`, `throttleState`, `tick`, startup sequencing and gear events | Publish raw versus effective control signals, clocked accepted telemetry and events. Leave solver substeps, device input and transport under host authority. |
| WIRE19 | Host evaluator and editor in `stage-07/index.html` with metadata and versioned edge adapters in `quantities.js` | Use the currently verified typed endpoint contracts. Add generic operators as versioned opt-ins. |
| Studio | `stage-07/model.js`, `studio.js`, `editor.js`. Stage 06 audio, routing, mechanisms, spectral and ecosystem modules provide execution services. | Reuse audio, event and signal operators with explicit graph interfaces. Keep native scheduling and allocation constraints. |
| Bridge | Studio binds control ports to host stock signals or named WIRE outputs. Explicit L/R engine taps reach audio routes. Graph overview observes and authors supported edges through the owning runtimes. | Preserve direction, types and effective values. A unified view does not make Studio control an arbitrary WIRE source. |
| Audio engine | Web Audio nodes and continuous renderer Worklets for the phase engine, EB4 and Cathedral. Host also contains or loads sample selection, rail, DG, spatial paths and reactive layers. | Expose deliberate processing boundaries and taps. Reuse renderer kernels when compositional wiring moves control logic outward. |
| Persistence | `presetSnapshot`, `presetTranslate`, `presetApply`, graph export/import, Studio JSON and group mechanisms, resource manifests and bank relink flows | Separate definitions, references and live state. Validate unknown or unsupported settings explicitly. Preserve original preset compatibility. |

Within host `tick`, physics advances with elapsed time capped at 50 ms and substeps capped around 5 ms. Throttle smoothing uses distinct 45 ms attack and 25 ms release. WIRE19 then evaluates and Studio follows. Driver, coasting, Bayan, spatial and other acoustic routines follow in their own order and sometimes rate-limit calls. The worklets own their audio sample clocks. A fast derivative can only observe the input stream sampled at its port. A graph clock cannot recover a missed raw event. See [node runtime inventory](nodes.md) and [ownership probe](conflicts.md).

## Interface placement and migration criteria

**Keep directly accessible.** Session readiness, transport, pedals, gear, stopped/engine state, master, primary mix and monitoring. Treat direct work with engine recordings, driver controls and important audible feedback as workflow primitives.

**Make optional on Main.** Draft voice balance, right-hand resonance, listener mix, performance-critical gesture or tuning controls and exposed DSP parameters. Promotion should refer to stable owner and parameter identity, show manual and driven values and never move the writer into the view.

**Try a factory graph.** A particular Maqam root plus a scale table, octave policy, mode, pattern and voice mix can be an editable instrument composition. Hand author a few substantially different systems first. Group inspection should reveal every transformation and keep editable data independent of the algorithm. Retain the original factory patch and compare numerical traces, notes and real routed audio before proposing any retirement.

**Keep specialist interfaces where they earn their space.** Calibration, collection loading, timeline geometry, spectrum acquisition, preset recovery and source attribution provide editing or validation affordances that are useful even when a parameter is promoted. The controls inventory records each proposed interface action and implementation separately.

## Empty graph workflow

Start with an empty Studio patch and use available event sources, voices, routing and exposed parameters. Choose a factory template, inspect its nested graph and save an independent copy. Select explicit asset handles and use an existing WIRE19 scalar reference when a signal belongs to the host. The graphs currently have different ownership and validation rules. A WIRE19 reference port is an input, not an arbitrary inter-runtime wire. WIRE19 and Studio can each contribute to the workflow before any evaluator convergence is considered.

The complete goal still needs editable typed resources and bounded search, generic decision and temporal operators, stable target and port identities, compatible signal adapters and explicit group interfaces. It also needs a composition registry that maps instance-specific state and exposes only valid Main controls. The resource broker, audio scheduler and simulation kernel remain infrastructure available to graphs. No independent graph language is proposed.

## Capability economics and sequencing

The [record-by-record matrix](coverage.csv) lists signals, outputs, equivalents, direct capabilities and transitive prerequisites. [Machine results](coverage.json) rank added families together with their prerequisite bundles. The interactive model recomputes marginal gains after every selection. Percentages use projected C/D residuals with complete known prerequisites as the denominator. Existing A/B behaviours, specialized-only E rows, infrastructure, unresolved and overlap rows are separate. The numerator measures scoped audit rows, not code paths, runtime expense or retireable controls. C rows may still reuse a substantial specialized primitive. Cross-class claims require reviewing each row's limits.

| Sequence | Scope and acceptance gate | Why it comes here |
|---|---|---|
| 1 | Instrument and version representative parameter paths. Show base, effective value, actual target and owner. Reproduce the Master source lag and custom V7 preset restore with dedicated regression fixtures. | Enables trustworthy equivalence testing and avoids changing the legacy write contract. Instrumentation should be small and isolated before any corrective migration. |
| 2 | Add unit-aware compare/select and a timestamped throttle gesture example against typed Rate of Change and raw input. Keep its detector independent from excitation. Test signed thresholds, dwell, hysteresis, cooldown and bad sampling phases. | A small reusable path serves pedal and clutch work and tests safe temporal semantics without changing DSP. |
| 3 | Add versioned typed tables, bounded lookup and shared pitch conversion. Build a new opt-in factory tuning group and compare with V6/V7/existing sampling paths. | Directly addresses the requested interface reduction and exercises the collection design with real musical data. |
| 4 | Expose one audited graph group parameter on Main, then test versioned routing and ownership independently across both runtimes. | Allows a reversible move of several technical controls into a group. No automatic migration is needed. |
| 5 | Evaluate wider engine/rail/spatial/spectral exposure only after phase, sample continuity, scheduling and true recorded audio are verified. | Bundles show theoretical gains, while routing and resource changes have the largest runtime and compatibility exposure. |

The smallest useful implementation trial is a read-only base/effective/applied trace and a versioned gesture detector wired into a disposable test instrument. Add a tuning-table milestone next if reducing Maqam-specific permanent controls is the primary goal. Arithmetic and collection nodes reuse the shared quantity registry. No clock-rate changes or runtime merger are required for these trials.

## Collection execution contract

Start with immutable fixed-capacity tables and deterministic index, nearest, argmin and reduce. Use declared units and stable tie-break order. Sort or validate resources at edit or load time. Bind each operation to a control or event clock with a per-pass budget and explicit empty/out-of-range outcomes. Reuse buffers, and invalidate only after data changes. For an eventual bounded iteration zone, declare a maximum element count, nested execution budget, scope, ordered element and accumulator input, result type, state isolation and overflow action. Prohibit implicit audio-rate allocation, arbitrary recursion, unpredictable work and instant feedback. Voice pool scheduling is a specialized bounded processor. A collection graph may inspect or select requests, while allocation and tails stay on the appropriate clock.
