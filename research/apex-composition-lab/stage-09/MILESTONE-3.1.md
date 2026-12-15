# Stage 09 · M3.1 verification

Dedicated branch `feature/apex-stage09-cockpit-m3-1` from verified M3 `ef685ae0cdc716eb74f9a1f794e4800f215365ce`. All changes stay in Stage 09. Public deployment, original host, recording algorithms and older editions remain unchanged. See the [guide](README.md), [instrument model](INSTRUMENTS.md), [M4 proposal](M4-ELECTROBAYAN.md) and [measurements](verification/milestone31/).

## Confirmed defects and results

Linux headless Chromium 156, Playwright, gesture-required Web Audio over loopback. Automated measurements do not establish subjective quality, physical device latency or speaker continuity.

| Test | M3 | M3.1 |
| --- | --- | --- |
| Add and remove a Bayan once | 5 nodes, 3 cables, 3 rack devices | 2 nodes, 1 cable, 2 devices |
| Repeat 30 times | 92 nodes, 61 cables, 32 devices | 2 nodes, 1 cable, 2 devices |
| Remove second Bayan, play 03, reopen | Tuning 80.06 Hz, source 65.41 Hz, rendered 65.27 Hz | Tuning and playback-rate-derived source 80.06 Hz, rendered 80.08 Hz |
| Two instances | Duplicate Bayan labels | Bayan 1 and Bayan 2, independently renameable |
| S on Bayan | Sampler tap | Low-pass exit |

[M3](verification/milestone31/m3-defects.json) and [M3.1](verification/milestone31/defects.json) used identical operations. The supplied stale-target project also reproduced the pitch error and recovered on load. A Hann-windowed 16,384-sample master capture with zero padding checked the dominant component. The original file and all disconnected components were retained locally. The pad list previously tested only the input of each scale. It now follows direct pitch consumers to Output. Group membership formerly missed external support and return mixes. Scoped provenance allows conservative pruning. An intermediate shared-controller test found stale UI reads between graph mutation and installation. Controls now refresh after plan replacement.

**Lifecycle and cost.** [Driving run](verification/milestone31/lifecycle.json) completed 100 consecutive Bayan pairs, 40 RPM oscillator pairs, 40 Moving reeds pairs and 20 mixed batches of five with reordered removals and shared telemetry. After each batch the original engine session, master bus and motor survived. Every checkpoint showed 2 nodes, 1 cable, 2 rack devices and zero additional active sampler, bank or oscillator voices. Collected JS heap went from 7.37 MiB to 8.51 after 100 Bayans and 8.67 after all batches. Embedder heap went from 12.43 to 12.50 MiB and backing storage from 42.99 to 46.84 MiB. History capped at 60. These counters include host activity and exclude unreported native allocations. They cannot rule out long-term growth.

[Parked M3](verification/milestone31/m3-cost.json) and [parked M3.1](verification/milestone31/cost.json) began with two rack devices and zero musical voices. The median synchronous add/remove time per ten-pair batch went from 21.70 to 43.85 ms on M3 and 18.55 to 18.25 ms on M3.1. Collected JS heap after 30 pairs grew by 1.24 versus 0.75 MiB. M3.1 backing storage stayed at 2.43 MiB. These are single browser runs with history enabled. They exclude repaint and device latency.

**Processed monitoring.** The generated reeds beat over time, making successive spectral ratios unreliable. [The controlled test](verification/milestone31/monitor.json) injected equal 40 and 320 Hz components into the real sampler, played at 2× and captured the post-limiter stereo signal. The ratio of power above 300 Hz to power below 150 Hz measured +0.08 dB at 4,800 Hz cutoff, −37.21 dB at 40 Hz and approximately 0 dB for raw audition. In Moving reeds Solo, speed Test restored a left/right RMS change from 0.0740/0.0114 to 0.0151/0.0736. The direct engine remained audible, mute measured zero and returning to mix preserved settings and source identity.

**Regression.** Drive, edge, responsive UI, M2 compatibility, defect replay, lifecycle, monitor, graph-size, illustrated journey and engine-reference tests passed. Coverage includes the eleven examples, legacy manual and embedded projects, Studio tuning and mapping, bank assignment, Test and Live, explicit stops, export, group editing, shared keys, manual fan-out, pins, undo/redo, invalid imports and exact reopen. The [second-gear drive](verification/milestone31/drive.json) changed the mapped oscillator from 739.19 to 369.77 Hz and the same sampler from 80.08 to 82.43 Hz. [Stage 07 reference](verification/milestone31/reference.json) matched idle and steady dominant bins within 6 Hz. RMS deltas were below 0.18 dB across six windows, within the 1.5 dB idle and steady criterion. The [illustrated journey](verification/milestone31/journey.json) held second gear and engine identity through saving. Confirmed project replacement deliberately stops transport.

**Private checks.** Verified the original engine digest and four cumulative banks locally. Two instances shared a buffer while retaining independent levels and voices. Removal preserved the surviving playhead. The low bank’s prepared C1 loop sustained through its filter. Other finite anchors may play through once even in sustain mode. Bell Solo and retrigger used non-looping sources. A fresh session first reported missing media, then reproduced the saved graph and audio on all four instruments after scans of moved copies. Personal recordings, templates, paths, fingerprints, inventories and captures are excluded from public files.

## Fit and editing

Minimum CSS title sizes from computed font × scale, M3 → M3.1. [Before](verification/milestone31/m3-scale.json) and [after](verification/milestone31/scale.json) use matching counts. At 0.16 M3 can also crop the full graph. Below 0.84 M3.1 uses a scrollable card overview with 13–14 px titles, controller relationships and direct focus. This trades simultaneous cable detail for readable navigation. Local wiring remains draggable. At each nontrivial size the test focused the last instrument, renamed it, edited its member level, returned home and focused the engine. The 2-node case checked the reference view. No page overflow.

| Nodes | 1280 × 800 | 1440 × 900 | 1920 × 1080 | 2560 × 1600 |
| --- | --- | --- | --- | --- |
| 2 | 15.86 → 15.86 | 15.86 → 15.86 | 15.86 → 15.86 | 15.86 → 15.86 |
| 10 | 7.95 → 13 | 10.01 → 13 | 13.91 → 13.91 | 15.86 → 15.86 |
| 25 | 3.67 → 13 | 4.62 → 13 | 6.42 → 13 | 12.31 → 12.31 |
| 50 | 2.08 → 13 | 2.44 → 13 | 3.38 → 13 | 6.49 → 13 |
| 90 | 2.08 → 13 | 2.08 → 13 | 2.08 → 13 | 3.69 → 13 |

## Strict continuity remains open

[Earlier M3](MILESTONE-3.md) recorded 768 frames of absolute stamp error. The same unchanged M3 test passed on this replay. The additional observer now records clock, expected and actual ramp values, exact repeated left blocks, missing inputs and maximum adjacent block step. The original thresholds remain unchanged, including zero timestamp error, 90–101% coverage, no clipping, at most 120 ms consecutive quiet, bounded voices and simultaneous engine and sampler signal. The new observer additionally flags absent and repeated blocks.

| Run | Audio s | Coverage | Absolute clock error, frames | Counter errors | Quiet ms | Frame p95 ms |
| --- | --- | --- | --- | --- | --- | --- |
| [M3 replay](verification/milestone31/m3-sustained.json) | 124 | 99.29% | 0 | 0 | 0 | 33.4 |
| [M3.1 live edits](verification/milestone31/sustained.json) | 120 | 97.03% | 256 | 0 | 8.71 | 83.3 |
| [Mixed workloads](verification/milestone31/matrix.json) | 117 | 94.94% | 768 | 0 | 0 | 83.3 |
| [Contention](verification/milestone31/contention.json) | 121 | 95.83% | 256 | 0 | 0 | 133.4 |
| [Isolated mixed run](verification/milestone31/isolated.json) | 122 | 99.52% | 1,536 | 0 | 0 | 33.4 |

The first runs overlapped other browser checks. Contention also blocked the main thread for 90 ms every 300 ms. The mixed workload alternated no edits, insert/remove, repeated controls, navigation, folder rescans and 86 nodes, with sustained voices and second-gear simulation throughout. Phase attribution is approximate because wall and audio clocks drift. The first mixed run recorded −128, −128, +256 and later −128, +128. Each next counter sample was correct. Each boundary step was below the run maximum and no complete left block repeated. This is evidence of a stamp anomaly without demonstrated sample loss in the pilot. It cannot exclude a different fault in the musical signal.

The live-edit run had 384 absent input frames and the same difference between pilot samples and total frames. Its observer did not yet record where those empty inputs occurred. A [bare Chromium probe](verification/milestone31/control-live.json) attached during context startup saw 1,408 absent frames and a stamp jump before the first sample. [Connecting while suspended](verification/milestone31/control.json) and then resuming yielded 5,468,416 samples without an error. Startup can contaminate the observation. This does not explain mid-run jumps or prove their cause. Browser thread scheduling and main-thread congestion remain plausible. No scheduler, limiter or renderer change is justified by these results.

In the isolated final drive, the only failed assertion was the strict clock. The three clusters were near 26.30 and 37.56 seconds during repeated insertion/removal and 102.34 seconds at the expansion to 86 nodes. No jumps occurred during steady driving, parameter work, navigation or rescans in this repeat. There were no absent or repeated blocks, no quiet or clipped samples at block thresholds and zero errors across 5,380,224 reference samples. Engine and bank were both active at 122/122 reports. The 1,536 total is the sum of absolute deviations. Signed deviations cancel within each cluster. The result points to a relationship with topology changes and warrants keeping the issue open. The counter verifies sample order in its own stream and cannot certify analog output or sample-accurate modulation scheduling.

**Independent topology control.** [Bare Web Audio with graph edits](verification/milestone31/churn.json) ran the same suspended-start control with no APEX scripts and one continuously connected, inaudible sample counter. Between context seconds 41 and 83, the main thread created, connected and disconnected twelve unrelated silent gain/filter/analyser chains every 80 ms. Across 525 batches the strict stamp criterion failed with 51,200 frames of absolute deviation. The first recorded jump was at 42.51 seconds. The log keeps the first 100 deviations, with totals over the whole run. There were zero missing input frames and zero counter errors over 5,468,416 samples. The unedited control passed. This reproduces the symptom without APEX and implicates Chromium graph mutation or scheduling. It does not identify the browser’s internal cause, exonerate every application edit or establish device continuity. Avoiding unnecessary topology work remains valuable. The stress rate is deliberately much higher than normal editing.

## Reproduction

Use the full checkout and the Python, Chromium, Playwright and NumPy setup in [M3](MILESTONE-3.md). Use a fresh M3_PROOF directory per player. For matched baseline tests set APEX_ENTRY to the M3 standalone and BASELINE=1 for cockpit_scale.py. cockpit_defects.py and cockpit_cost.py intentionally fail on M3. PAD_CASE optionally points to the privately supplied stale project. Run timing tests separately and retain JSON even when the strict assertion fails.

```sh
python3 build.py
for t in cockpit_test cockpit_edges cockpit_visual cockpit_lifecycle cockpit_defects cockpit_cost cockpit_monitor cockpit_scale cockpit_journey engine_compare
do
  python3 "$t.py"
done
APEX_M2=/tmp/apex09-m2.html python3 cockpit_compat.py
python3 cockpit_sustain.py
CLOCK_MODE=matrix python3 cockpit_sustain.py
CLOCK_MODE=contention python3 cockpit_sustain.py
python3 clock_control.py
CLOCK_CHURN=1 python3 clock_control.py
python3 release_cockpit.py /tmp/apex-m31-release
```

A private rebuild uses `python3 build.py --recordings /local/pcm --private-engine /local/original.wav --out /tmp/personal.html` with the original pair of 32 kHz mono signed 16-bit C1 PCM files named Natural.pcm and Authority.pcm. Package outside Git with `python3 release_cockpit.py /tmp/private-release --personal-player /tmp/personal.html --personal-instruments /local/templates`. Never publish that output.
