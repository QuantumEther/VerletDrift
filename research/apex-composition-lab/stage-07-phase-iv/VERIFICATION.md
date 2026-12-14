# Verification and scope

Dedicated native tests cover event order and independent readers, actual input transitions with frame delivery held, malformed typed collection bindings, native table editing and undo, group copies and released source aliases, supported Finder navigation and ownership. The independent review used all four requested viewports. The feedback lab also tests deterministic output and stability.

The [draft test](interface-results.json) measured a scheduled gain of 0.28 with the saved value still at 0.72. Discard returned the schedule to 0.72. Apply saved 0.43, and normal Undo restored 0.72. The fixture voice had ended by the time the modal preview was exercised. These results establish scheduling and state isolation. Sustained audible A/B is unverified.

## Sustained generated-engine trial

The integrated browser ran for **600.059 wall seconds** with 210 navigation observations across all six workspace IDs and three live graph additions. It logged no engine stops or JavaScript exceptions. Its final-output worklet measured 19,165,440 sample frames at 44.1 kHz, equivalent to **434.590 audio seconds**. Within the captured blocks there were no sample-clock gaps, clips or silent stretches above the test's threshold. Minimum measured one-second RMS was 0.02239 and the maximum adjacent-sample step was 0.000228.

The trial **failed** its 90%-of-wall-clock render coverage assertion at **72.4%**. It exercised the generated fixture while other cloud tests were running. The comparison does not prove the cause of the wall-clock deficit, full ten-minute audio continuity, device output stability, memory growth over a full real-time playback or absence of missed audible events. Script hashes identify the exact integrated candidate loaded for this test. The later Finder and draft refinements have their own independent browser results.

[Ten-minute wall-clock measurements](continuity-results.json) · [Early harness smoke](continuity-smoke-results.json)

## Original recordings and regressions

The historical throttle-blip WAV and original sampled Maqam banks were unavailable. Matched original-recording phase, blend and orchestration remain open. The three isolated resonators use generated audio and the reverse-publication proof uses an explicitly delayed typed channel.

[Baseline regression record](baseline-results.json) · [Candidate regression record](candidate-results.json) · [Independent review](independent-review.md)

## Regression outcomes

All fourteen existing Stage 07 application suites passed. The inherited quality and performance suites passed in the serial run. The original inherited transport test timed out while waiting for resumed MIDI voices during the parallel attempt and the first serial run. A diagnostic captured 28 active voices after resume. The unchanged full transport suite then passed in isolation. All seventeen existing suites passed across the recorded candidate runs. The initial timing failures and exact reproduction commands remain part of the report.

The baseline repeated stale-card exception no longer appears in the candidate's unchanged Studio assertion. The baseline live benchmark recorded a no-block failure. The candidate serial inherited performance suite returned a controlled PCM maximum difference of zero and nonzero live benchmark blocks. Direct production playback comparisons still depend on the user's actual hardware and recordings.

[Initial parallel attempts](parallel-regression-attempts.json) · [Resume observations](transport-resume-observations.txt) · [Diagnostic probe](transport-resume-probe.cjs)

The extracted research pages passed the independent Chromium smoke with external requests blocked. The historical V2 source link found in that preliminary package now points to its online source. The final package builder checks ZIP CRC, relative files and HTML anchors.
