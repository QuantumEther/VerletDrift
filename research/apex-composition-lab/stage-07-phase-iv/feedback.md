# Delayed modal feedback and signal publication

[Hear the coupled-resonator lab](feedback.html) · [Run the publication demo](bridge.html)

Both experiments are scoped to this research directory. The feedback audio is a deterministic synthesis fixture built without vehicle, instrument or user recordings. A native browser proof of publication extends the loopback server response in memory. It uses the real Studio and WIRE19 evaluators, with its own explicit bridge source.

## Delayed feedback

Each resonator stores a complex mode z. For sample n, the processor rotates the prior state, converging contributions and optional impulse as follows.

```text
z_i[n] = rotate(2 π f_i / Fs) ×
         (self_i × z_i[n−1] + Σ gain_ij × z_j[n−delay_ij] + impulse_i[n])
r_i = exp(−1 / (Fs × decaySeconds_i))
couplingFraction = 1 − exp(−couplingRate / Fs)
self_i = r_i × (1 − couplingFraction), or r_i when there are no incoming edges
gain_ij = r_i × couplingFraction × weight_ij / Σ incoming weights
```

Rotation conserves the complex magnitude and the nonnegative coefficient sum for each row is r_i < 1. The triangle inequality bounds the maximum mode amplitude over a finite render with zero initial state by the sum of absolute injected impulses. This restricted contract excludes arbitrary signed high-gain feedback. Audio playback applies a soft output constraint at ±0.24 full scale plus a short start fade. Observation distance attenuates the mix by 1/(1+d²) without changing the network.

Removing explicit delayed edges yields the instantaneous dependency graph. It must topologically sort. A zero-sample edge can appear in an acyclic part of a patch. A loop of zero-sample edges is rejected with its concrete path. Delayed edges that have a return path appear as causal witnesses in the topology panel. Positive delays round to the nearest sample and are at least one sample. Each accepted graph has at most 12 modes, 48 edges, 250 ms of delay, 16 impulses and eight seconds of rendered audio. The interactive example has three modes and six independently enabled routes.

Each successful Apply or Strike with edits validates the graph, allocates the bounded ring and resets its memory. The old immutable buffer continues until a successful render or Stop. A failed edit leaves an audible take already in progress. New playback is gated until validation passes. Changing sample rate rebuilds the delay in physical time and restarts state. The UI exposes a graph export and generated WAV download. Event recursion is outside the experiment.

### Distinguishing delays

| Delay | Domain and guarantee |
| --- | --- |
| Previous simulation step | One completed physics evaluation. State can advance several substeps during a rendered frame. |
| Previous control evaluation | One completed control transaction, with a variable real-time interval. Duplicate wall timestamps still require a newer sequence. |
| Explicit sample delay | One or more PCM samples on a stable sample clock. The lab uses this guarantee in the audio model. |
| Audio-block delay | One completed audio block, with latency dependent on the audio scheduler and configured block size. |
| Event-domain feedback | A scheduled event with explicit time or sequence, bounded queue and event-storm handling. Both experiments leave event feedback out of the execution path. |

### Measured reference

The 48 kHz reference renders 192,000 mono PCM samples and one impulse. It measured 0.103738 peak and 0.006187 RMS. The peak modal magnitudes were 0.580, 0.099 and 0.105. Both neighbours measured zero with coupling off. At 2 ms instead of 19 ms, the neighbour peaks were 0.084 and 0.087. Reducing each decay to 75 ms reduced late energy. The FFT peak was 216.797 Hz, with FFT bins spaced 5.859 Hz. These are digital measurements in uncalibrated units.

Nine stress cases across 44.1, 48 and 96 kHz each used 16 impulses and three delay settings. All samples were finite, the largest measured modal magnitude was 1.5172 and the protected PCM peak did not exceed 0.2281. The analytical bound was 16 for each stress case. The default three-mode delay memory used 43,824 bytes of Float64 ring storage. The evidence covers this restricted feedback model, independent of hardware audio timing or arbitrary physical coupling.

Chromium at 1280 × 800 scheduled the 192,000-sample buffer in a running audio context. The browser exported a valid mono 48 kHz PCM WAV, rendered four plots and rejected an all-zero-delay loop. At 768 × 790 the lab fit the viewport width.

[Feedback measurements](feedback-results.json) · [Browser evidence](feedback-browser-results.json) · [Experiment graph](feedback-example.json) · [Reference WAV](feedback-reference.wav)

## Signal publication

For each control evaluation, the subscriber reads one previous committed value. Studio can stage a publication during the evaluation. A read after staging still sees the previous committed value. A commit atomically exposes the staged sample to the next evaluation. An omitted publication clears the mailbox and reveals the manual base on the following evaluation. Storage holds at most one committed sample and one staged sample. An increasing sequence and nondecreasing millisecond clock determine delivery. The control interval can vary. Audio-clock conversion belongs in the consumer when it schedules a value.

The version-one contract declares a stable publication ID, an authorized writer, a consumer ID, matching semantic quantities and the two units. The shared quantity registry validates and scales the percent representation to a ratio. Only the declared writer can stage a sample, once per evaluation. Competing writers produce explicit diagnostics. Applying or undoing a configuration resets publication history and starts at the manual base. Undo restores settings only. An absent publication, inactive route or reset clears the prior write.

```text
WIRE19 current effective Master
    → existing Studio stock-control read
    → Studio multiply and addition
    → publish in percent
    → committed mailbox available on next evaluation
    → WIRE19 subscribes in ratio
    → effective Master
```

The Chromium fixture registers a synthetic input in the served copy and connects it to the real WIRE19 Master target. Native Studio reads Master, applies a 0.25 multiplier and 0.30 intercept, and publishes the typed result. With a base of 0.80, the effective results were 0.80, 0.50, 0.425 and 0.40625 over the first four evaluations. The Master AudioParam targets agreed with the host multiplier of 0.65, including 0.52, 0.325 and 0.27625. The ten-evaluation test includes an equal timestamp, variable cadence, a declined writer, missed publication and a native connection conflict. It verifies scheduled values and connection semantics. Audible device output remains unmeasured.

The next production step should use explicit, registered publisher and subscriber operations with the same one-transaction boundary. An optional instantaneous route would need combined cross-runtime graph validation and a shared execution order. The research contract exposes a delayed reverse route, with no event replay, consumer arbitration or automatic conversion between unrelated physical quantities.

[Native publication trace](bridge-results.json) · [Channel definition](bridge-example.json)

## Repeat the experiments

Run these from this directory. The native test requires a checkout with Stage 07 and its baseline resources, Playwright and a Chromium executable identified by CHROMIUM_PATH. The browser pages can be served independently when the shared Stage 07 quantities.js is present at its relative URL.

```sh
node feedback.test.cjs
node bridge-native.test.cjs
node feedback-browser.test.cjs
```
