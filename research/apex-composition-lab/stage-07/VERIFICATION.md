# Verification · Stage 07, Milestone 1

The Stage 06 reference is `368727dc3763caa26d45976a26d36850a51a983d`. The browser checks used headless Chromium 156.0.8078.79. Tests use localhost with the GitHub Pages project prefix. Use the commands in the [stage guide](README.md) to reproduce them.

| Check | Stage 06 baseline | Stage 07 |
| --- | --- | --- |
| Generated build verification | Passed | Passed |
| Transport suite | 28 concurrent voices, shared MIDI and analyzed WAV, seek/pause/restart/stop, release, bass folding, bell tail and spectral imprint passed | Same checks passed |
| Acoustic suite | Local sample/role assignment, pitch selectivity, audio-only bell tail, sympathetic excitation and cleanup passed | Same checks passed |
| Performance suite | Pinned-history reference, default bell waveform null, worker result equality and shared hardware benchmark passed | Same checks passed |
| Quantity definition suite | Stage 07 unit tests are isolated | Exact, scale-equivalent, same-dimension/distinct, mismatch, magnitude, mapping, missing metadata, saturation, mixed class and legacy cases passed |
| Inspector fixture | Preset read/restore and exact MIDI dispatch captured | Compared against Stage 06. Inspector assertions covered stock legacy flags, a blocked but convertible s→ms candidate, Studio's permitted incompatible RPM→gain edge, ignored level, parameter readback and current clamp. |

The cross-stage fixture restored matching WIRE19 and Studio payloads and evaluated input RPM values `[0, 0.5, 1200, 4200]` to gains `[0, 0.5, 1, 1]`. Both emitted the same accepted event for manual MIDI note 60, velocity 0.85. The controlled stereo offline render used 24,000 frames per channel at 48 kHz. Both buffers yielded the same SHA-256 over all float32 samples and the same peak of **0.027935**. The inherited performance suite also yielded a zero sampled waveform delta for its independent-renderer bell check. These are controlled equivalence fixtures. They do not establish perceived equivalence for recordings absent from the test environment.

## Inspector overhead

The closed-inspector test measured nine batches of 3,000 `wireFrame` calls on the same small graph. The first two batches were discarded from the median to reduce warm-up effects. Stage 06 measured **11.0 ms** and Stage 07 measured **11.7 ms** per batch. Batch ranges overlapped at 8.6–13.8 ms and 3.9–20.0 ms respectively. The measured difference falls within the run-to-run spread. It should not be interpreted as a precise overhead estimate.

The probe also counted reads attributable to the new inspector. Expanded details performed reads. Collapsed details, the hidden inspector, and the closed dialog performed **zero diagnostic reads** over the tested observation windows. Diagnostics run on a separate visible-only refresh and add no per-voice logic. The historical mixed-audio stress test uses the same Stage 06 benchmark page in both suites, so its clock variability does not quantify diagnostic overhead.

[Machine-readable fixture measurements](verification.json) · [Matched before screenshot](stage-06-inspector.png) · [Matched after screenshot](stage-07-inspector.png)
