# z1 signal tracing

Open [z1](engine-sim-recorded-v9-electrobayan-z1-unified-library.html), choose **Explore without samples**, then open **Patch**. Select a node, control, or cable to see **Signal dependencies** in the inspector. Click either endpoint of a dependency to inspect it, or click the arrow to inspect the cable. The canvas camera stays put. Pin up to three outputs with **Ctrl+Shift-click** or **Preview selected** in Node Wrangler. All plots use the same trailing six-second clock. Their vertical ranges follow each signal's units and measured range.

The design follows the dependency view and probes in sections 7.3 and 11 of *Thinking Like Houdini: Procedural Graphs for APEX*. The existing evaluator remains the reference. Lookup follows validated cable IDs. Probe sampling uses a separate timer and reads the last evaluated values. Plotting and inspector updates do not rerun the graph or set audio parameters. Missing samples break the line. The most recent forward upshift engagement and announcement start within the window are marked. The dispatcher timing marker converts the scheduled Web Audio start to the browser's performance clock. The inspector records the rate once the audio clock reaches that start. The timestamp is a diagnostic alignment, with no hardware-output latency correction.

## Editing baseline

The starting z1 commit was `b8fa301db299c1099b91535bce90ae3eb148479f`. The existing real pointer and keyboard gate passed before the change. It opens Patch from the cockpit, uses Shift+A, A, M, X and Undo, and exercises toolbar focus, armed cables, drag cancellation and text/number fields. It did not reproduce a shortcut failure on that commit. Linux Chromium 156 ran with WebGL and GPU acceleration disabled. Physical macOS key delivery remains unverified. GitHub Pages responded with HTTP 403 from this environment, so its served revision could not be identified.

## Demonstrations

| Workflow | Browser interaction and observed result | Consumer evidence |
| --- | --- | --- |
| Physical speed → Rate of Change → Map Range → Distance | Built the patch through socket clicks and the mapping form. Traced Distance upstream to the derivative and speed. The inspector showed m/s, m/s², m, and the clamped mapping during acceleration. At steady speed the effective distance was 2 m. Removing the final cable restored the saved 1 m. Undo recovered the route. | The test read the existing Web Audio distance gain at the two mapped distances, including the accelerated upper bound of 10 m. Both matched the consumer's attenuation formula. |
| Physical speed → Map Range → Dispatcher playback rate | Built the second route and triggered an announcement. After the speed changed, the inspector showed 1.25× available and 1.00× last used. A pinned trace marked announcement start. Undo recovered a removed cable and the preset file reloaded the graph. | The announcement's actual AudioBufferSourceNode used 1.00×. The test used a controlled tone clip in place of the original speech assets. |

Telemetry motion in these tests was controlled in the browser fixture. Node placement, cabling, Map Range, dependency navigation, probe pins, and Undo used pointer or keyboard interaction. The graph/audio audit separately exercised 195 outputs, 181 control inputs, and 28 math sockets. The forward-upshift marker is wired to gear engagement and was not verified with a physical driving session.

## Timing

A test-only instrument measured the two connected demo routes together, with **3 operators and 5 cables**. Each mode used 60 simulated drive steps in the actual page with the inspector and three probes open. Editing additionally forced an inspector and graph redraw for each step. Numbers are p95 main-thread milliseconds in one headless run. Audio application measures the triggered setter callbacks, not downstream audio rendering. Canvas measures SVG draw work. The driving run drew the canvas twice, so its SVG number is only a small-sample observation.

| Phase | Driving | Editing |
| --- | ---: | ---: |
| Graph evaluation excluding audio callbacks | 0.2 ms | 0.2 ms |
| Audio-parameter callbacks | 0.2 ms | 0.2 ms |
| Readouts or inspector rebuild | 3.8 ms | 10.3 ms |
| SVG draw | 2.6 ms (2 draws) | 1.1 ms (60 draws) |

From this directory, run `APEX_TRACE_TIMING=1 node apex-z1-trace.test.cjs` for the demonstration and timing. Frontend work dominated this small fixture. The measurements do not establish a cook budget for larger graphs.

A first reusable subgraph could be the low-RPM strain circuit. Inputs are engine load and RPM. Output is normalized lugging drive. Expose RPM window, intensity, attack, and recovery.
