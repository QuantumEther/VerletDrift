# One history, two views

**Try it.** Start the engine in B, hold W briefly and Mark the release. Change Primary Bayan, move the listener and make another mark. Open Analysis and compare the two cards. Recall applies only the marked master, Bayan and listener XY values through session history. Undo reverses this edit. Marks survive a tap change. Each stores the active patch name, preview identity, vehicle inputs, levels, listener, source, timestamp and a downloadable spectral profile. The latest three survive until reload. They do not reconstruct the graph, file set, voices or audio. A marker on the waterfall denotes the marked timestamp on the same source.

Hold fixes the displayed evidence at its newest sample. Pause capture in Analysis stops collecting new spectral frames, matching the intent of the old Freeze. Neither pauses the independent 15-second telemetry buffer. Frames CSV exports the reviewed spectral series metadata. Past 15 s JSON exports available telemetry and matching marks. Release returns to live history, including any gaps. Changing tap, smoothing or FFT starts a fresh spectrum, with confirmation on a held view. Clear discards the spectral series. Reset zoom retains it.

The spectrum is generated from controls, independent of the demonstration oscillators. Source names model tap selection, **not** actual connectivity or availability. Studio pin is a proposed synthetic inspection path. Absolute dB, sample identity, cycles, precise FFT timing and acoustical judgments cannot be inferred. Synthetic peaks broaden with smaller windows, using 512 logarithmic bins over 10 Hz–24 kHz. A 40 ms host tick limits both paint and capture even when higher targets are selected. Frequency order divides by revolutions per second. RPM map estimates peaks in 100 rpm columns. Display curves affect the heatmap only. In production, distinguish no tap, silent tap and instrument disabled before offering restart. Preserve measured sample identity under the cursor.

Stage 07 index.html lines 1330–46, 7628–32, 7647–95, 8684–8721 and 9178 distinguish display, acquisition, registered sources, multi-track retrospective export and spectral calculus. Calculator transforms, level curve graph, sample-wrap and cut markers, dual resolution, cycle microscope, original audio exports and actual health diagnostics remain reference descriptions only. To add a real order tracker, register a projection in analysis.js beside RPM map, provide its axis and hover units, key derived rows by frame and RPM reference, and extend the profile export and matrix. Reuse acquisition and the two viewports. No instrument or navigation change is needed.

## Scheduling contract

Production recommendation for a loaded session, independent of prototype DSP. Preserve the audio clock, simulation, both graph evaluators, MIDI and capture worklet under transitions. Do not reconnect audio paths on mount. Preserve timestamp gaps if the browser suspends work.

| Context | Presentation | Acquisition and input |
|---|---|---|
| Cockpit | Draw one dial and one waterfall from current telemetry. Cap text updates separately. | Capture armed taps. Driving keys outside editors only. |
| Collapsed | Stop raster work for the monitor. Keep a recording flag visible if applicable. | Retain armed history and driving. |
| Studio | Draw visible graph and selected inspectors only. | Keep host transport and history. Route keys to authoring. |
| Gallery | Update list on edits and audition status. | Keep working signal independent of preview. Release drive keys. |
| Blocking dialog | Suspend covered plots. | Continue armed acquisition. Release held controls and isolate focus. |
| Minimized or hidden tab | Stop page drawing and polls. | Release keys. Preserve intent. Check context and clocks on return, report missed frames and interrupted recording. Do not fabricate missing data. |

The prototype skips hidden document ticks and does not rasterize detached, zero-size or dialog-covered monitor canvases. It bounds spectral storage at 800 frames plus a held snapshot and retains at most 400 retrospective samples. It still allocates frame arrays and redraws a full visible raster. Production should evaluate a ring of reusable buffers and incremental dirty columns against resizing, high refresh rates and long captures before adoption.

## Observations

In the prior Stage 07 probe on this baseline (technical-considerations.md), Gallery and Studio still submitted 15 and 16 waterfall image writes over roughly one second each with the fixture running. In Proposal D headless Chromium at 1280 × 800, monitor-probe.cjs counted detached canvas image writes, a proxy for this renderer's raster passes. The live view produced 25 over 1004 ms, collapsed 0 over 1003 ms, Analysis 26 over 1005 ms, held 0 over 1002 ms and resumed 25 over 1003 ms. The reported history grew from 34 frames before collapse to 94 in Analysis, held at 94 and showed 153 after release. These short probes use different renderers and do not establish comparative CPU savings or explain discontinuities. Repeat with Node, Playwright and the served app.html URL as the first argument to monitor-probe.cjs. Validate production scheduling separately with matched drives, capture load, long tasks, worklet underruns and synchronized loopback audio.
