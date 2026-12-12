# APEX Stage 07 · Quantity inspector

**Current release:** [Typed Rate of Change](TYPED-RATE.md). Earlier releases include the [Phase 4 graph overview](PHASE-4.md) and [authoring trial](AUTHORING-TRIAL.md). [Milestone 3 reusable MagnitudeIn and metadata](MILESTONE-3.md). [Milestone 2 connection guide and examples](MILESTONE-2.md). The remainder documents Milestone 1 at commit 065acb5afcc8519155d755a423042f5362985055.

[Open Stage 07](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) · [Open the independent Stage 06 reference](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-06/)

In **Patch Studio**, select a cable and expand **Quantity diagnostics** in the inspector. It gives the quantities and units at both ends, source and destination readings, current runtime rules, and any explicit operation or range limit. Control values describe parameter targets before downstream DSP smoothing. A latched parameter shows a next-trigger preview. Audio, event and spectrum connections retain their native monitors.

Use **Compare another input** on a selected source node or cable to check a potential destination. It separates the current validator's decision about a direct cable from the quantity classification. For instance, a seconds-to-milliseconds pair can be convertible even though WIRE19 blocks a direct cable. Its existing mapper may already offer a visible Map Range. An RPM-to-gain cable in Studio can be permitted while having incompatible dimensions. The inspector describes the clamp and suggests explicit mapping if the relation is intentional.

[Before · Stage 06](stage-06-inspector.png) · [After · Stage 07](stage-07-inspector.png)

The screenshots use the same controlled patch with a 1,200 RPM constant linked to a gain. The cable's saved level is zero, which Studio ignores on control edges. Stage 07 exposes the source value, effective gain of 1, and saturation together.

## Architecture

```text
Stage 06 pinned host HTML  -> Stage 07 generated shell
                           -> existing WIRE19 validator and scalar scheduler
                           -> existing Studio graph, events, spectra and audio
Selected endpoint adapters -> shared descriptor registry -> read-only inspector
```

`build.mjs` checks the pinned Stage 06 HTML SHA-256, changes the page identity and stage-specific cache and recovery keys, and adds the inspector integration. Stage 07 references the Stage 06 application modules at their existing URLs. The Stage 06 reference remains independently accessible, and its source files are unchanged. This milestone adds no third graph store, evaluator or patch format. Stage-specific session keys keep Stage 07 recovery and recording analysis separate. The inherited performance preferences remain browser-local and shared with Stage 06. Export and import existing presets to transfer work explicitly.

`quantities.js` holds the shared definitions and pure classifier. `quantity-inspector.js` resolves the selected WIRE19 or Studio endpoint, then passes its descriptor into that classifier. WIRE19 values come from the host frame and readback. Studio values come from its current parameter and signal reads. The inspector does not own a control, schedule an audio action, change history or write metadata into a preset. The collapsed section is created for a selection only. Detailed readouts refresh at 5 Hz while visible. Hidden or closed inspectors cancel refresh work. The optional port picker builds its lists when opened and tests a candidate with the existing validator only when chosen.

### Descriptor and diagnostic contract

| Descriptor | Meaning |
| --- | --- |
| `signalClass`, `dataType` | Scalar control is finite float64 when present. Audio, discrete events and octave-band profiles retain different data classes and native execution semantics. |
| `dimension`, `quantity` | Physical dimension describes a size relationship. Semantic identity distinguishes, for example, rotation rate and acoustic frequency even when both share inverse time. |
| `unit`, `displayUnit` | Runtime measurement representation and display representation. Existing WIRE19 fractions display as percentages. Diagnostic values label the underlying numbers. |
| `representation`, `scale` | Fraction, percent, numerical coefficient, angle, log-level, pitch interval or linear value. A scale is a reference factor for comparative diagnostics only. Unknown or nonlinear relationships have no factor. A proposed coefficient is never applied to a cable. |
| `range` | Scalar bounds or explicit map endpoints where verified. A saturation report distinguishes the supplied value from a current clamp. Source bounds indicate possible excess, and extrapolating curves have no inferred output bound. |
| `rate`, `temporal` | Host telemetry, WIRE19 frame, Studio control read, event latch, PCM render or profile refresh, with temporal hints such as stateful derivative or live parameter target. |

The classifier can return exact match, convertible representation, same dimension with a different semantic quantity, incompatible dimensions or classes, or unverified metadata. Intentional remapping and legacy preservation remain separate labels. Magnitude extraction is suggested for explicit numeric map inputs with a dimensional source. Saturation is independent of compatibility. It can be possible or observed on an otherwise compatible cable. The runtime decision shown next to it remains the existing WIRE19 or Studio decision. Field values, missing input, disabled edges, native mute/branch behavior and declared transformations use their existing semantics.

### Limits

Core vehicle quantities, verified stock acoustic bindings and Studio's known parameter fields are mapped. Other WIRE19 control labels were historically inferred from DOM text. Their dimensions and semantics stay unverified until checked against consumers. Generic rows marked physical units such as Hz can have a known dimension without an assigned semantic quantity. Map/Curve fields with unlabeled numeric domains remain intentional remaps with unverified quantities. The inspector exposes existing DSP transforms where known. It does not decode every downstream consumer, show the instantaneous ramped AudioParam, or reinterpret a profile as scalar data.

The cloud baseline uses controlled recordings and MIDI fixtures in Chromium. Hardware and private banks retain their Stage 06 validation requirements. See [Verification](VERIFICATION.md) for exact runtime and performance evidence.

## Reproduce

From this directory, with Chromium and Playwright available:

```sh
node build.mjs --check
node quantities.test.cjs
node inspector.test.cjs
node regressions.cjs
```

`regressions.cjs` runs the checked-in Stage 06 suites with the candidate page URL pointed at Stage 07. Historical reference URLs and the inherited benchmark stay intact. Set `APEX_STAGE07_SCREENSHOTS` to a directory to recapture the matched screenshots. Run `node test.cjs`, `node quality-test.cjs`, and `node performance-test.cjs` from Stage 06 for the untouched baseline.

## Proposed Milestone 2

1. Agree on an explicit compatibility and authoring policy for new links. Start with duration, equivalent fractions/percentages for verified quantities, rotation rate and vehicle speed. Approve which legacy links stay raw and what the inspector should display.
2. Prototype a versioned, explicit adapter record on the authoring side. Audit WIRE19's existing Map Range suggestions before introducing a second authoring surface. Compare saved maps against adapter outputs at endpoints, outside ranges, and with reversed or missing inputs. Keep runtime ownership and preserve saved legacy values.
3. Consider an explicit `MagnitudeIn(referenceUnit)` operation after the adapter contract passes serialization and display-unit independence tests. Record the reference unit. Reject semantic reinterpretation unless modeled as an authored operation.
4. Require browser parity across historical patches, numerical and waveform baselines, event ordering, note-off, saved round trips and performance. Treat new format support, automatic conversions and synthesis changes as separate approval decisions.

## Sound Library

Open **Sound Library** from the welcome screen or the Cockpit. Select the
extracted master folder once. The panel shows which components APEX
recognized, reports decoding progress, and identifies missing or invalid
files. Individual replacements use the original decoders. The DG R4 and
Rail R2 rows also accept their existing component folders.

**Start engine** becomes available when the original engine is loaded,
its startup trims fit the recording, and loading has finished. Optional
omissions are reported in place. Presets remain a separate import because
they carry settings, while recordings are selected separately.

Run `node build.mjs --check`, then `node sound-library.test.cjs` from this
directory. Set `APEX_CAPTURES` to write browser screenshots. The test uses
synthetic PCM for the original engine, coasting and Rail R2 and a malformed
DG R4 manifest. Authentic DG banks, Bayan manuals and shifted RPM recordings
require the corresponding user library.
