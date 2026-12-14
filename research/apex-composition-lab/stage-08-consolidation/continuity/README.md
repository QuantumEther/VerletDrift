# Corrected sustained continuity experiment

This benchmark targets the preserved [Stage 07 application](../../stage-07/) at `ac81dd575d68729b4e4ea1dd65db3dd51b798e58`. It checks whether playback survives a changing drive, graph edits and real workspace transitions. The Stage 08 interface has its own interaction tests.

## Findings

The earlier [Phase IV trace](../../stage-07-phase-iv/continuity-results.json) contains 40 successful destination matches out of 210 attempts. Its remaining 170 rows report a different view from the request. Every observation shows 930 RPM, Master 0.70 and zero Studio voices. The blocking Library dialog explains the subsequent navigation rejections. Its 72.4% render coverage describes that workload only.

[The 17-second development run](smoke1.json) exercised all six destinations with 17 correct transitions and two Library closures. Both edit cycles restored 5 → 4 → 5 nodes. The run failed the sample-clock test. It rendered 16.022 seconds in 17.140 wall seconds (93.48%) and flagged a 128-frame forward discrepancy in one worklet window. Its consecutive one-second report timestamps show no net offset. That evidence alone cannot establish 128 missing audible samples. This smoke used an initial 18% acceleration step, checked forward skips and recorded graph counts per row. The full run starts at 26%, checks either direction of clock error and summarizes the row counts.

## Ten-minute comparison

**The lower-load run passed the 90% coverage criterion. Both runs failed the strict callback clock check.** The application response hashes matched. The extra clock check sums absolute deviations inside the worklet. Neither that count nor the render shortfall directly measures samples lost at the speakers.

| Measurement | [Competing browser activity](results.json) | [Lower load](low-load.json) |
|---|---:|---:|
| Audio seconds / wall seconds | 523.712 / 600.002 | 596.811 / 600.001 |
| Coverage | 87.285% | 99.468% |
| Destinations reached / requested | 203 / 203 | 227 / 227 |
| Native Library closures | 33 | 37 |
| Restore, add, undo, redo cycles | 17 | 19 |
| Fresh strikes / attempts | 51 / 51 | 57 / 57 |
| Throttle responses / attempts | 17 / 17 | 19 / 19 |
| RPM range | 893–6458 | 930–6458 |
| Active Studio voices | 0–2 | 0–2 |
| Flagged clock windows / total | 7 / 523 | 10 / 596 |
| Absolute frame deviations | 1,792 | 2,560 |
| Adjacent report intervals with offsets | 2 / 522 | 0 / 595 |
| Peak | 0.06685 | 0.06733 |
| Clips, silent quanta, early losses, stops, exceptions | 0 each | 0 each |
| Animation frame median / P95 / worst, ms | 80.7 / 298.0 / 1544.8 | 56.7 / 108.5 / 535.9 |
| Worklet report median / P95, ms | 1069.1 / 1786.8 | 1004.2 / 1082.9 |
| Renderer task seconds | 592.36 | 595.01 |
| Sampled heap delta, bytes | +29,728,816 | +14,436,108 |

The lower-load run began after the other browser tests stopped. Across its 614.098-second process lifetime, including startup and shutdown, the container used 1,102.433 CPU seconds and reported quota throttling in 30 of 6,141 periods. Actual pedal pulse lengths ranged from 189 to 274.4 ms. All ten flagged windows had 256 frames of absolute deviation each. The net elapsed sample count matched across all adjacent one-second reports. A device loopback comparison with per-quantum signed offsets would help distinguish timestamp irregularities from audible gaps. Retain the strict failure pending that evidence.

## Ten-minute run with competing browser activity

**Failed** on coverage and the strict sample clock. The [full measurement](results.json) captured 523.712 seconds in 600.002 wall seconds at 44.1 kHz. Coverage was 87.285%. Seven of 523 worklet windows flagged 1,792 frames of absolute counter deviation in total. Across adjacent report timestamps, windows 99 and 100 showed offsets of −128 and +128 frames, with zero net offset. The recorded deviations cannot be translated directly to lost audible samples. The peak was 0.06685 with zero clipped samples and zero silent quanta.

All 203 requested destinations matched and reached their visible targets. Library closed 33 times. All 17 preset restores and node add/Undo/Redo sequences succeeded. RPM varied from 893 to 6,458, with neutral and first gear, zero to two simultaneous Studio voices and 51 fresh bell voices for 51 measured strikes. All 17 pulses reached the throttle criterion. Actual pulse durations ranged from 197 to 409 ms. No early voice loss, engine stop or script exception was observed.

Animation callbacks had a median interval of 80.7 ms, P95 of 298.0 ms and maximum of 1,544.8 ms. Worklet report delivery had a median interval of 1,069.1 ms and P95 of 1,786.8 ms. The sampled JavaScript heap ended 29,728,816 bytes above its first sample. Renderer task duration increased by 592.36 seconds.

The shared cloud environment had a four-core quota. A separate aggregate Linux control-group observation from 15:57:56 to 16:05:17 UTC on 2026-12-14 overlapped the last part of this run. The group used 1,599.134 CPU seconds in 440.744 wall seconds. CPU quota throttling was recorded for 2,752 of 4,407 periods. Other Chromium sessions were active. These figures cover the whole group and cannot isolate the cause of individual stalls.

## What the harness does

- Starts Chromium with an empty browser profile and loads the generated Stage I engine WAV via Studio Drive. In the test response only, it exposes Stage 07's native state, control handlers, history commands, Studio and audio context. The application files stay intact.
- Restores an in-memory Studio preset with a manual trigger, 10-second bell, gain and output. It clicks **Hear this patch**, enables native spectrum capture and waits for a live voice before measurement.
- Repeats a twelve-transition sequence across Cockpit, Studio, Mixer, Analysis, Gallery and Library. After Library it clicks the native **Close** button. It checks the navigation API result, current view, visible target layout and modal identity. A mismatch stops the loop and records the failed row. The second verifier also replays a stale Library response on a copy as a negative control.
- Each cycle restores the four-node preset, adds a foundation node, checks Undo and Redo, modifies gain and repeatedly auditions the patch. These are native Studio operation calls. Only the Studio patch is restored. The engine keeps running.
- Drives from idle through first gear with stepped pedal demand at 26%, 38% and 50%, shifts to neutral, requests a 76% throttle blip for 160 ms and releases. The benchmark feeds the real pedal demand handler directly. Elapsed pulse lengths include timer scheduling delays. It samples the actual simulated throttle just before release. A response under 30% counts as missed. This measures control response and makes no claim about the historical blip recording or a physical pedal.
- Changes Master between 0.68 and 0.55. Checks for at least 100 RPM of variation and verifies gear, speed, throttle, voice count, graph state, Master values and spectral frame changes.
- Counts a missed audition when a fresh bell voice fails to appear by the next animation frame. It watches the most recent strike each animation frame until replacement or retirement. Disappearance before four audio seconds counts as early loss. This covers sustained tails during navigation. Individual voices are not isolated from the mix. Natural retirement, loss after the check interval and perceived audibility need separate assessment.

## Interpreting measurements

The worklet observes the first channel at the existing final output sum after dynamics processing and stereo/mono selection. Its output feeds a silent branch. The time series contains peak, RMS, adjacent-sample step, frames at or above an absolute magnitude of 0.999, silence and sample-clock discrepancies. A silent render quantum has peak below 0.00001. A continuous silent run over 120 ms fails. Silence runs span report boundaries.

Render coverage divides counted frames by sample rate and monotonic wall seconds. The threshold is 90%. Only completed worklet windows of approximately one audio second are counted. Setup of timing probes and delivery of the final report can shift this estimate at the boundaries. The independent clock check compares each worklet callback's reported frame with the previous expected end. The verifier also compares adjacent report timestamps against their sample counts. A repeated frame number followed by a jump can cause two discrepancy counts with zero net offset across the window. A flagged clock still fails the strict check.

Frame times are browser animation callback intervals. Report intervals measure delivery to JavaScript of worklet summaries. Chrome DevTools Protocol reports renderer task time and sampled JavaScript heap usage. Heap changes include collection timing and the benchmark's own arrays. These values cannot establish a memory leak, audio-thread CPU cost, physical device latency or speaker continuity. No loopback device was attached. The generated engine and synthesized bell cannot establish equivalence to private recordings. The optional extended-RPM file probe for sped_up_x2.5.wav returned HTTP 404. Both runs used the standard generated fixture and did not enable extended revs.

## Run locally on Apple Silicon or Windows

Use Node 22 or newer, Python 3 and the checked-out repository or extracted application tree with its original directory structure. Run from its root. Close other benchmark workloads and avoid sleeping the machine. Record the operating system, CPU, browser build and power mode with your results. The standard profile uses headless Chromium with GPU and WebGL disabled for repeatability. It does not exercise the RTX GPU or a hardware playback path.

In one terminal on macOS run `python3 -m http.server 4511 --bind 127.0.0.1`. On Windows use `py -3 -m http.server 4511 --bind 127.0.0.1`. In a second terminal at the same root, run the following commands. The scratch directory keeps browser tooling and new results separate from the published measurements.

```sh
mkdir apex-bench
cd apex-bench
node -e "for (const f of ['run.cjs','verify.cjs']) require('node:fs').copyFileSync('../research/apex-composition-lab/stage-08-consolidation/continuity/'+f, f)"
npm init -y
npm install playwright@1.58.2
npx playwright install chromium
node run.cjs
node verify.cjs
```

A failed check exits with status 1. Run the verifier even after a failed trial if the JSON was written. The default output is `results.json` in the current directory. Set `CHROMIUM_PATH` for a local Chromium executable. Set `APEX_CONTINUITY_OUTPUT` for another filename and pass it to `node verify.cjs <filename>`. Set `APEX_CONTINUITY_SECONDS` to 35 for a quick smoke test. Restore 600 for acceptance. A shorter trial always fails the verifier's duration requirement. The cloud run used Node 24.22.3, Playwright 1.58.2 and system Chromium 156.0.8078.79.

[Harness](run.cjs) · [Independent verifier](verify.cjs) · [Busy trace](results.json) · [Lower-load trace](low-load.json)
