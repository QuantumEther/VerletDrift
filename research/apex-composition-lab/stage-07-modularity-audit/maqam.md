# Maqam, rāga and modal registers

[Open the reconstruction laboratory](maqam.html) · [Importable experimental graph](maqam-graph.json) · [Numerical results](maqam-results.json) · [PCM comparison](maqam-pcm.json) · [Browser observations](maqam-browser.json)

The permanent modal sections contain two instruments with different pitch ownership. V6 supplies four interval offsets to V2's sampled legacy voices. V7 is an independent musical voice bank, with a distinct mode table and transport. V8 expands V7's drone into up to three voices. Selecting a mode in one instrument does not select the same mode in the other. These tables and composed phrases are artistic approximations. Traditional maqam melodic development, ornamentation rules, phrase grammar and tuning practice would require additional representation.

## V6 supplies voicing data to V2

[Source, Stage 07 index.html lines 2579–2674](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L2579-L2674) · [V6 table and controls](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L3105-L3156)

- Seventeen presets set four simultaneous voice intervals in cents and switch all four voices on. Rast uses −1200, +350, +700 and +1050 cents. Each separate value becomes a ratio by (2^{c/1200}). Western V2 presets use their original ratios. Manual input clamps cents to ±2400 and marks the preset Custom. The `Preserve modal intonation` checkbox suppresses the idle detune spread only while a recognized modal preset is selected. Editing a voice into Custom can therefore restore detuning.
- The legacy root normally starts at (RPM × cylinders / 120 × legacyRatio). Optional register folding multiplies by powers of two to reach [196,392) Hz. The primary note mode, when it has a MIDI quantization result, replaces this with (440 × 2^{(m-69)/12}). WIRE19-effective `ebDetune` applies as a ratio afterward. Active V7 tonic sharing with `eb7Sync` bypasses these calculations.
- When cadence is enabled, clutch above 0.45 or shifting freezes the previous root. Invalid or unavailable live state releases voices in the host. Otherwise interpolate in log-frequency with (α=1-e^{-Δt/τ}), (τ=max(25ms, resolutionMs/3)). Unheld steps above 0.75 octaves jump directly. Following a hold, the glide resumes even across such steps. V7 sharing and initialization take the requested root immediately.
- Normalize RPM between idle and redline. Dynamic amplitudes use ([1, 0.35+0.65r, 0.2+0.8r, clamp((r-0.15)/0.65,0,1)]). Multiply each enabled voice's gain by its weight. Divide by (max(1,sum g_i)). The separate legacy bus scales this by Primary Bayan level × room-independent legacy level × 0.65 × optional pressure expression (0.24+0.76sqrt{throttle}).
- The final voice frequency multiplies smoothed root by interval ratio and (2^{s_i/1200}). The spread (s_i) is ([-1,-0.45,0.45,1]) times the active detune spread, tapering by (1-throttle) if convergence is enabled. Closest sample anchor minimizes absolute log-frequency distance. Keep the current anchor within a 35-cent bias, enforce playback-rate range [0.28,3], and release a voice below 0.003 gain. The production sample backend handles looping, crossfades, 35 ms rate smoothing and 55 ms gain smoothing. A separate wet convolution path also receives the V1 bus.

The experiment matches the V6 scheduling boundary before anchor selection and Web Audio smoothing. It simulates previous state, cadence, RPM, room-independent gain and the primary MIDI root input. The actual V1 quantizer, bank, timbre, wet room and oscillator or buffer lifecycle remain host dependencies.

## V7 and V8 generate a separate instrument

[Source, mode, custom scale and note functions](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L3159-L3200) · [Voice update and controls](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L3201-L3278) · [V8 patterns](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L3280-L3330)

The 19 factory rows contain a **scale**, a four-offset **chord**, and an explicit **phrase**. The editor accepts 2–24 distinct cents values, includes zero, excludes 1200, validates finiteness, sorts and deduplicates the array. Custom voicing selects root, second entry, middle entry and last entry. Its phrase goes up the scale, adds 1200, reverses the nonzero degrees and returns to the root. The fifth interval field supplies a drone register. Mode and playback changes reset phrase epoch. The engine need not run. Stopped fallback RPM is 930.

| Interaction | Calculation |
|---|---|
| Fixed tonic | `fixedHz × 2^register` |
| Continuous tracked tonic | `max(10,RPM×cylinders×ratio/120) × 2^register`, without octave fold |
| Scale-snapped tonic | Convert the unshifted tracked tonic relative to fixed Hz into cents. Search the floor octave and its two neighbors. Use the nearest candidate, retaining the first in scan order on exact ties. Convert back to Hz and apply register. |
| Chord | Use the four current interval controls, clamped to ±2400 cents |
| Scale / phrase | Index the scale traversal or phrase with `floor(max(0,age)×tempo) mod length`. Melody occupies one voice. |
| Ensemble | Index the same phrase independently for each voice after subtracting `voiceIndex × spreadMs / 1000`. Non-sine timbres add per-voice sinusoidal vibrato in cents. |
| RPM degree | Scale index is `floor(clamp((rpm−930)/5570,0,0.999999) × count)`. Only the first melody voice plays. |
| Drone | Add three pattern-dependent offsets to voice 5's interval. Scale support searches nearest to 350 and 500 cents, using 700 where explicitly present. Pulse uses a linear attack and exponential decay. Swell uses cosine. Evolving pattern uses deterministic 32-bit hash indices. |
| Gain | Divide all voice weights by the greater of 1 and the sum of melody gains plus the original drone budget. Multiply by 0.85 and optional `0.3 + 0.7√throttle` when running. Pattern accent redistributes or attenuates the drone budget. Drone solo gates melody. |
| DSP endpoint | Schedule oscillator/sample pitch with `max(5ms, glideMs/3)`. Schedule gain with 25 ms time constant. Silence targets outside [18 Hz, 0.35 × sample rate). Pitch endpoint is clamped separately. |

The V7 clock accumulates active control time. V8 pattern time is the elapsed audio-context time since the last pattern change. V7 and V2 are polled from the host animation callback and each has a 20 ms guard and 100 ms elapsed-time cap. This is a maximum control rate of 50 Hz. A conventional 60 Hz display can yield about 30 updates per second when every other frame clears the guard. Audio endpoints run on the audio clock. V2 updates before V7 in the host frame, so a V2 read of the shared tonic can observe the previous V7 update. The fixture presents both clocks explicitly and compares target calculations at matched samples. It skips asynchronous browser timing and voice handoff.

Live V7 can use sine, modeled additive reed, calibrated screened sample or richer sample selection. Bank analysis uses a 32768-point windowed FFT and near-target parabolic peak refinement. Voices in screened sample mode only consider anchors with harmonic-energy ratio at least 0.75. Rich sample mode can use the full profiled pool. Both choose the nearest profile in absolute log-frequency and fall back when unavailable or out of range. The source profiles, partial capture, per-voice morph and room or spatial routing belong to reusable specialized processing. The experiment supplies sine rendering only.

## Reconstructions and cost

```text
                ┌─ fixed / track / nearest scale octave ───┐
RPM · ratio ────┤                                          ↓
time · cents ───┴─ lookup chord / phrase / degree ──→ cents → ratio
V8 phase · list ── choose / pulse / swell ──→ budget         ↓
                                                 seven pitch and gain targets
                                                        ↓
                                              controlled sine bank
```

The experiment starts from isolated data and generic operators. It serializes the two compositions as group expressions with explicit inputs, arithmetic, comparisons, bounded maps, nearest selection and output records. The legacy source runs only for A. B bypasses the legacy modal calculations. Both share the same test oscillator bank. The JSON has a separate versioned schema and is accepted by the experimental laboratory. Stage 07 editors will reject it. In the current editors, individual offsets can be set by constants and sample pitches can be derived from notes or maps. This covers fragments only. WIRE19 lacks scale lists, typed nearest selection, general sequencing, and a safe target for the V7 custom resource. Studio supports musical sources, maps and sample playback but lacks this composable pitch-and-clock dataflow and an equivalent persistent multi-oscillator voice bank. A hand-built static preset cannot independently reproduce V6, V7 or V8.

| Experiment | Samples and scope | Difference |
|---|---|---|
| V6 | 2,448 frames. All 17 modal sets × 144 sequential steps. State carried through suspension and resolution, mode flags, octave fold, shared tonic, detune, MIDI input and pressure changes. | 0 Hz, 0 cents and 0 gain maximum for measured targets |
| V7/V8 | 29,700 frames. 19 factory modes and one custom scale × 11 patterns × five playback modes × three root modes × nine boundary and automation cases. Includes muted voices, drone solo, low sample-rate cutoff and non-sine targets. | 0 Hz, 0 cents and 0 gain maximum for measured targets |
| Controlled PCM | 192,000 float samples per side, four seconds at 48 kHz. Same phase start, glide, gain smoothing and quantized-root RPM sweep. Sine voices only. | 0 RMS and peak error. Reference RMS 0.0580, peak 0.1859. |
| Research evaluation | Median of 15 warmed 100-frame batches on the cloud Node runtime. Includes oracle stubs and tracing. | V6 original 59 μs vs graph 408 μs. V7 original 217 μs vs graph 2,516 μs. |

The target tolerance was <1e−7 cents and <1e−12 absolute gain. The PCM tolerance was peak <1e−6 full scale. These numerical results establish the tested extracted control projections and the chosen controlled renderer. No sample-bank acoustic equivalence, click-free production migration, CPU budget or perceptual conclusion follows. The per-frame graph allocates intermediate arrays and scope records. Bind iteration counts at compile time, cap sequence storage, reuse voice buffers and precompute invariant scale ranges. A direct compiled DAG and a separate benchmark are prerequisites for real-time conclusions. The serialized research evaluator is capped at 128 items per bound operation, 64 nesting levels and 70,000 evaluation visits. Its independent benchmark is control-rate only.

## Persist and migrate

Host presets save individual DOM fields and two graphs. A numeric field can be restored while the runtime continues to use a different underlying selection. V7 retains custom pitches in `EB7.custom`, which is derived by the Apply action and absent from the preset payload. The restore sequence applies the factory mode selector and replays the string field. That activates factory scale data despite the displayed custom string. V6 custom ratios rely on dynamically added selector options and cents editor events. An arbitrary custom ratio may not exist in a clean page on preset import. Register, degree list, phrase, pattern and transpose state deserve a versioned resource with stable types and round-trip tests. Closing the legacy disclosure also actively disables modal and related switches, including tonic sharing. In Chromium, native Save Preset and preset import reproduced both mismatches. V7 displayed the custom list and the 177.25-cent voice field but confirmed a Hijaz pitch set after import. V6 displayed 284.13 cents while the ratio control held 1.2, equivalent to 315.64 cents. Separate browser tests drove the laboratory’s A/B, valid and invalid import, custom scale and audio transport controls. [Original instrument capture](maqam-original.jpg) · [Laboratory capture](maqam-experiment.jpg).

1. Introduce versioned typed scale resources, preserving order, pitch units, stable tie policy and explicit root reference. Test old saved values and mark cases whose original resource cannot be recovered.
2. Add pure pitch ratio conversion, bounded lookup, nearest and explicit epoch/phase as opt-in reusable operations. Prototype V7 chord, then mode traversal and drone support. Small lists justify a bounded nearest operation before general-purpose loops.
3. Pass a validated pitch/gain vector to a reusable sustained voice endpoint. Keep envelope, phase continuity, calibrated anchors and releases with that endpoint. Validate ownership and graph-off behavior before any legacy bypass.
4. Package the factory modes, voices and sequences in versioned groups. Expose tonic, performance, level and scale as group parameters. Consider moving mode-specific controls from the permanent surface only after separate preset, audible, sampled and performance validation.

To regenerate, run `node maqam-build.cjs` against the reference checkout, then `node maqam-check.cjs` and `node maqam-pcm.cjs`. The browser probe uses a loopback HTTP server at the repository root, Playwright and Chromium. Run `node maqam-browser.cjs` with `APEX_HTTP` pointing at the served composition laboratory parent and `CHROMIUM_PATH` as needed. The extracted JSON, Javascript, WAVs and interactive laboratory are available without the baseline checkout.
