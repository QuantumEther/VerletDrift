# Milestone 2 verification

The tests used the repository’s Playwright runner with headless Chromium. Asset paths were exercised locally. The baselines were Stage 06 and a detached worktree at Milestone 1 commit `065acb5afcc8519155d755a423042f5362985055`.

| Test | Evidence |
| --- | --- |
| Stage 06 and Milestone 1 baselines | Build checks and existing transport, acoustic and performance suites passed. The Milestone 1 quantity and browser inspector suites passed in the baseline worktree. |
| Milestone 2 and inherited suites | Generated build checks and quantity/adapter tests passed. The candidate runs the Stage 06 suites against the Milestone 2 page, with historical reference pages and the standalone hardware benchmark retained. Fixtures cover 28 concurrent voices, MIDI and analyzed audio transport, spectrum imprint, bell tails, authority of local recordings, and cleanup. |
| Adapter math and safety | Both conversion directions tested where supported. The fixtures include −25%, 145% → 1.45 before destination clamp, negative angles, timebase and rotation units. Same-dimension semantic mismatches, incompatible dimensions, tampered formats and a pitch/frequency mismatch are rejected. |
| Persistence and legacy parity | WIRE19 v3 and Studio v5 restored identically. Undo and redo restored the binding. Studio node duplication kept a magnitude reference. The old unbound RPM→gain cable still clamped at 1. Unsupported saved endpoints were rejected. Older test presets clamped `[0, 0.5, 1200, 4200]` to gains `[0, 0.5, 1, 1]` and produced the same accepted MIDI event and stereo PCM hash on Stage 06 and the candidate. |
| Live and latched reads | 0.25 s → 250 ms through WIRE19 and 250 ms → 0.25 s for Studio delay. A manual event reached sample playback with 0.25 s attack, and the live delay AudioParam settled at 0.25 s. Inspector readback separately displayed 250 ms, 0.25 s, and the effective target. |
| Magnitude and map behavior | Both 0.3 RPM/s and 0.005 rev/s² yielded 0.3 with the stored RPM/s reference. Two Studio destinations produced the same magnitude. Changing display units left it unchanged. Existing identity-range behavior, reversed Studio endpoints and extrapolating Curve were exercised. |
| Controlled acoustic comparison | An explicit Map and the new conversion both set 0.25 s for the same delay-chain fixture. Across both channels of 36,000 rendered frames at 48 kHz, maximum PCM difference was **0**. Peak was **0.169515**, RMS **0.013430**, and onset was frame **12,473** at a 0.0001 absolute threshold. This demonstrates equivalence for that controlled patch and does not establish perceptual equivalence in other DSP states or private recordings. |

## Performance

- Closed-inspector batch test, 3,000 host frame passes with two warm-up batches discarded. Stage 06 median **11.2 ms**, Milestone 2 median **11.9 ms**. The probe observed **zero** additional diagnostic reads with the inspector closed.
- Alternating 1.2-second windows on the live adapter patch produced animation-frame p95s of **50.0 and 33.4 ms closed**, and **33.4 and 50.0 ms open**. These short cloud measurements vary with scheduling. They show no consistent penalty in this fixture and are not a device audio deadline measurement.
- Converted branches use precomputed coefficients. The graph hot path performs a scalar multiply and retains the destination's existing behavior. Inspector classification and formatting run separately while the details are visible.

[Machine-readable measurements](m2-verification.json)

## Repeat

From the Stage 07 directory:

```sh
node build.mjs --check
node quantities.test.cjs
node adapters.test.cjs
node inspector.test.cjs
node connections.test.cjs
node regressions.cjs
```

Set `APEX_M2_SCREENSHOTS` to a directory when recapturing the matched before/after screenshots from the connection suite.
