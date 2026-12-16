# Stage 09 · Milestone 3.2

## Start here

Open the standalone player or extract the release ZIP. Choose **Library → Load included demo bank → Create Bayan with this bank**. Name the instrument in the Inspector. Then choose **Build → Control existing → Bass Bayan · Level**, select **Throttle**, and connect. The transport slider stays set while you use the editor. See the [operating guide](README.md) and the illustrated walkthrough in the ZIP.

M3.2 uses the existing graph and preset formats. It was developed on `feature/apex-stage09-cockpit-m3-2` from verified M3.1 commit `95b83d70e40f6e6ff584f1712ff64373669e5ad2`. GitHub Pages continues serving M3.1.

## Independent reproduction

| Task | M3.1 baseline | M3.2 |
| --- | --- | --- |
| Load a bank before adding a sampler | Audition and preference. Creation required Instruments and a separate assignment. | Create, assign and route in one undoable edit. |
| Control a Bayan's Level | The sampler had Pitch and Strike sockets. Build added a second voice. | A Level ratio multiplies the existing trim. Cutoff still uses its original socket. |
| Assign a bank in Two manuals | All assignments said Use in Bayan. | Named targets and explicit choices for multi-voice groups. |
| Find a missing voice through nested Mix | The baseline branch check returned an empty reason. | A persistent missing-bank reason and a Cockpit Mix indicator, even with sounding siblings. |
| Open Second gear cold | Missing engine despite identical fixture bytes. | Exact digest resolves to embedded bytes. Saved file identity and mute survive. |
| Map C1 Rast to gain | Input 65–520 Hz. Seven zeros, then 0.000893. | Actual octave 32.7031957–65.4063913 Hz. |
| Reconnect after editing input endpoints | Reset to 65–520 Hz. | Preserves saved/manual bounds. Fit to source is explicit. |

The baseline comparison used the original HTML from the audited Git commit. The attached Research 13 files informed the checks and were kept outside Git. The measured fixture digest is `c9e915b22897d17fe1ef9e14955031340410e6cdebc732a731fc41c9becfe259`. A different WAV with the same name and duration was accepted as a distinct import, leaving the saved reference unresolved. The demo bank is available from a button and from five WAVs in the ZIP. The examples show missing dependencies before replacing a project. [Baseline data](verification/milestone32/m31-repro.json)

## Measured controls

Two independent instances used the generated bank. With the trims at 0.76, local Test set the selected throttle input to repeatable points. The pre-compressor analyser read each sampler's output. The comparator used the same unchanged routing throughout.

| Throttle ratio | Target multiplier | Bass applied gain | Bass peak | Right hand applied gain | Right hand peak |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 0.25 | 0.190 | 0.01330 | 0.760 | 0.07097 |
| 0.5 | 0.625 | 0.475 | 0.03326 | 0.760 | 0.07097 |
| 1 | 1 | 0.760 | 0.05321 | 0.760 | 0.07096 |

The vehicle session, sampler playhead and filter objects did not change during the scalar edits. The journey verified two sampler instances, unchanged bank ID and pitch, separate trims, filter continuity, single undo, edited bounds, a project reopen, an independent instrument import and a moved-folder relink. Returning the Test input to Live resumed actual vehicle telemetry. The measurements do not quantify subjective sound quality. [Audio readings](verification/milestone32/control-audio.json)

All eight C1 pads mapped monotonically from 0 to 1. Direct pitch matched each scale frequency at better than 1e-8 Hz for this test. A manual reversed interval from 58 to 37 Hz survived reconnection, undo, redo and reopen. The output hit the expected opposite endpoints and reported saturation. Fit to source restored the exact octave interval.

The synchronized trace fed one signed Rate output into four map modes and independent press and release Thresholds. A 100 ms step measured ±10 ratio/s, a 50 ms step ±20. The signed −10…10 map gave 0.5 at rest. Press, release and magnitude modes gave 0 with the default 0…10 input. Fast changes saturated the map but still reached Threshold signed and unbounded by the map. Press events occurred at 200 and 1150 ms and release at 400 ms. Cooldown suppressed the intervening repeats. A slow gesture stayed below threshold. Throttle, brake and clutch gave the same results. At 30, 60, 120 and 240 Hz an exactly sampled 100 ms ramp stayed at ~10 ratio/s, while a full single-frame jump measured the frame rate in ratio/s. These are controlled evaluator traces, separate from the variable cadence of real driving. The supplied review identifies different pedal inputs in the original figure’s late map and trigger sections. This figure shares one input and time base. [Trace data](verification/milestone32/mapping.json) · [Plot](verification/milestone32/pedal-trace.png)

## Verification

Chromium passed the visible M3.2 journey, synchronized mapping, packaged examples, M2 import and Studio interchange, M3-compatible drive and bank fixtures, M3.1 project compatibility, shared controllers, pins, processed Solo and graph readability. The lifecycle suite completed 100 Bayan cycles, 40 each for RPM oscillator and Moving reeds, and 20 mixed batches without residual nodes, links or active voices. At 90 nodes and 1280 × 800 the overview kept 13 px titles and supported switching to editable local wiring. [Lifecycle](verification/milestone32/lifecycle.json) · [Readability](verification/milestone32/scale.json) · [Processed Solo](verification/milestone32/monitor.json)

The matched engine render against Stage 07 passed the existing idle and steady tolerances. Across six windows the largest measured RMS difference was 0.183 dB. Both ZIPs were extracted and tested in Chromium over local HTTP. Each opened the correct player, started its engine, loaded the included bank and added a throttle-controlled Bayan. All eight walkthrough images decoded. [Engine reference](verification/milestone32/reference.json)

The private build used the available original engine and C1 recordings. The existing private acceptance run verified four cumulative banks, independent settings with shared buffers, processed sustain, finite bells and a fresh-session relink from moved copies. The archives include references for local relinking. The full separate libraries and private test material remain local.

The strict AudioWorklet timestamp criterion was retained. The mixed workload reached 86 nodes during a second-gear drive. The first run overlapped functional browser tests and reported 112.0 s of render, 88.63% coverage, 1,280 frames of absolute timestamp error, zero sample-counter ordering errors, zero repeated blocks and zero clips. Three absent blocks were at observer startup. Their 8.71 ms fell within the old 120 ms quiet threshold. Coverage, clock and the newer absent-block criterion failed. Signed timestamp deviations cancelled within clusters. The M3.1 browser-only control already reproduced this class of timestamp jump without APEX. The independent counter covers its own stream. Physical output was unavailable. [Overlapping run](verification/milestone32/clock-concurrent.json)

In the isolated repeat, coverage passed at 99.48% across 123.0 s of render. All 123 reports had engine and sampler audio. The strict clock still failed with 1,792 frames of absolute deviation across 12 jumps during insertion/removal. The three absent blocks were again the first three probe quanta. There were zero sequence errors over 5,424,000 reference samples, zero repeated blocks and zero clipped samples. Identity, silence-duration threshold, voice bounds and cleanup all passed. This distinguishes the clock and startup observations from a verified mid-drive signal dropout. [Isolated run](verification/milestone32/clock-isolated.json)

## Scope and limits

One-level groups and the same 96-node limit remain. Large patches use the existing overview. Source recommendations describe an operating interval. They do not bound the physical derivative. An event route can require a pedal gesture or Test hit. Muting, disconnected routing and missing media are separate reasons. Bank assignment does not change the default preference unless requested. D/G manifests are recognized as needing a different engine. General library unloading and Milestone 4 are outside this release.

## Repeat

Use Chromium and Python Playwright from a full checkout. Run `python3 build.py`, then `python3 m32_browser.py`, `python3 m32_mapping.py` and `python3 m32_resources.py`. The test output directory is set by M3_PROOF. See the M3.1 report for lifecycle, processed Solo, compatibility and continuity test commands. Generate the plot with `python3 m32_plot.py mapping.json pedal-trace.png`. Build a personal edition outside Git with the same explicit recording arguments documented in M3.1.
