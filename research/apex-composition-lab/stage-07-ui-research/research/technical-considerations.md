# State, routing and rendering

The inspected deployment is [bffbe3e](https://github.com/QuantumEther/VerletDrift/tree/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07). Source locations below refer to that revision. Recommendations describe a future interface. The design studies simulate these interactions.

## Who owns an edit?

| Operation | Deployed owner and evidence | Proposed interface contract |
|---|---|---|
| Drive | The host owns keys, pointer state, current gear, engine mode, active vehicle, draft settings and pending ratios. Studio forwards commands to the host. A Studio start can load the generated fixture when raw audio is absent. See index.html 2069–2092, 7543–7576, 9221–9238. | One input dispatcher. Show draft versus active gearing and readiness. Expose fixture provenance and the stop-in-neutral guard before import. Keep ignition separate from asset selection. |
| Choose recordings | sound-library.js 18–52 and 106–145 separates component recognition, individual decode, readiness and startup. An old asset can survive selection of another folder. A role's scan status alone cannot prove which buffer is playing. | Per role track pending selection, recognition, decoder progress, current decoded generation, current consumer and last error. Retain the previous generation until successful replacement where loader behavior permits. When a loader cleared its buffer, show an empty role. Reject stale asynchronous completions using request IDs. Offer retry for that role. A preset can identify requirements without rehydrating files. |
| Adjust a Cockpit parameter | wireManual reads a host element. wireEvaluate chooses the bound signal or fallback then clamps, and wireRead returns the effective value. A saved legacy offset can sum with the manual setting. See index.html 3393–3394, 3762, 3775–3806. | A mirrored knob writes through the host's manual command. Show a separate marker for effective value with source, mute, clamp and timing details on demand. While a signal replaces manual input, explicitly label editing the fallback. Preserve old offset semantics. |
| Adjust a Studio parameter | studio.js 30–89 resolves macro preview, modulation, range limits and graph replacement. Event parameters can latch on trigger. A field key such as gain is local to a node. | Identify the graph instance, node ID and field. Distinguish the saved value, preview, next trigger value or live target, and measured level. A target readout cannot promise a particular instantaneous smoothed gain. |
| Set mix and listener | ebLevel contributes to several voice paths including EB, EB2 and UNI. eb7Primary is a distinct bus control. vol drives MASTER and Studio copies MASTER gain to its return. Listening isolation gates returns separately. See index.html 2579, 2667, 3346–3348, 3773, 6989, 9204–9218. | Group by signal path. Keep a direct Primary Bayan fader and master. Label stage and tap, show any solo or comparison route, and keep listener coordinates, performance expression, voice amplitude, bus gain and final trim independent. |
| Change instrument | Stage 06 workspace.js 58–82 routes both Play and Open patch through load. Stage 07 studio.js 68–92 and 542–545 reconcile the graph, and changing name may silence audio. The shared score transport is exposed through the host at index.html 9193–9203. | Browsing changes selection only. Inspect a draft without activating it. Separate score playback, preview and activation. Label active, previewed, edited and audible identities, including any isolation. Preview requires tested routing and explicit cancel, described below. |

### A safe route from the graph to a Cockpit value

Expose the existing WIRE19 target as a searchable endpoint from the parameter inspector. For example, choose Primary Bayan level, reveal its actual host target, select a stock modulator, then show the proposed binding and any required explicit mapping. Validate the candidate with the runtime's existing author and prepare functions before a single undoable commit. A cable inspector should identify the input's source quantity, unit and value, adapter scale, effective result, limits and manual fallback. For a typed throttle rate of −10 ratio/s, extracting in pp/s yields −1,000. A generic motion meter's fallback range of ±1 can flag a valid value. Use the actual target bounds or label the scale unbounded. See studio.js 550–562 and Stage 06 motion.js 209–216.

Studio can consume WIRE19 control values through host.stockValue and the shared descriptor bridge. The host exposes specific audio taps for recorded, pre and post paths. These do not imply arbitrary routing back from a Studio output to a stock parameter. Show an unsupported direction as unavailable. Future reverse edges would need a clock contract, cycle policy, ownership and migration tests. A translucent dialog leaves the underlying page inert while modal and complicates contrast. A split view with a docked parameter picker can present a real supported endpoint without click-through behavior.

## Incremental architecture

**Presentational work.** Normalize labels, units and selection affordances. Reuse an existing control in a new location where its identity and event ancestry are safe. Place one shared spectrum view in the visible pane and restore its cursor, view and selection. Provide focus return and detail drawers. Keep navigation, inspector selection and zoom separate from the audio patch.

**Adapter work.** Assign stable, owner-qualified keys such as stock/ebLevel and studio/instance/node/gain. Provide shared descriptors for title, scope, quantity, computational and display units, range, step, default, precision, automation, update policy, prerequisites and editable state. Delegate read, write, preview, commit, revert and subscribe to the owner. Watch out for presetSnapshot and settingElements in index.html 7511–7521. Moving an element into the patch dialog or cloning it with another id can alter the persisted settings. Maintain the existing serialization allowlist and test complete saved objects before and after each move. Add an instrument by registering its manifest, graph template, required asset roles, exposed parameters, metering taps and safe preview behavior. Render those descriptors with the common field, meter, asset and inspector components.

**Changes requiring runtime validation.** A safe preview could use a temporary isolated instrument output, one audition return and a bounded fade between returns. Keep the active graph, bank references, score position, vehicle state, history and autosave independent. Account for memory and CPU during overlap. If isolation is infeasible, offer a clearly marked pre-rendered example and separate explicit load. Cancel releases the preview's voices, graph connections and object URLs. Activation validates dependencies first and applies a single transaction. Preserve live transport where feasible and disclose any necessary stop before commit.

**History and focus.** Current history retains up to 80 snapshots, coalesces changes with a 280 ms timer and can restore graphs without replaying all settings. Saved session recovery and file selection have separate lifetimes. Preserve that division. Start one edit on pointer down or the first key change, update live, commit once at gesture end and restore on Escape. Undo should not rewind driving, file access or meter selection. Explicitly warn when restoring vehicle settings requires stopping. Suppress driving shortcuts while typing, in menus and inside blocking dialogs. Always release held inputs on interruption, including lost focus or capture. Restore the initiating control on close and retain canvas pan, zoom and inspector selection per instrument. Current workspace.js calls fit on entry to Patch and Lab, so retaining framing needs explicit handling.

## Continuous work in the deployed application

The host animation frame advances the vehicle, WIRE19 and Studio, then updates multiple displays. WIRE19 visual readouts run at intervals of at least 85 ms. Studio's frame handles events every frame, live audio updates after at least 32 ms and painting after at least 85 ms. These are scheduling thresholds under animation-frame timing. Slowing the complete loop changes control sampling and event observability. See index.html 2069–2092, 3799–3806 and studio.js 683–700.

The spectral monitor already separates capture and display. An 8 ms main-thread poll samples against the audio clock when due. It records at most 1,800 frames or about 32 seconds, whichever limit is reached first. Source or FFT changes reset capture. Freeze suspends new samples. Hiding the document suppresses sampling. The display checks document visibility and its own refresh setting. A covering dialog can leave the document visible. See index.html 7628–7632 and 7686–7688.

### Browser observation

A Playwright probe wrapped selected canvas context methods before startup. It counted calls after a 300 ms settling delay in each view of the actual application at 1440 × 960. With the engine off the gauge and scope were both cleared once per observed animation frame, including 46 frames under Gallery and 58 under Patch Studio. With the generated fixture running the same probe observed the following.

| Foreground view | Observation window | Animation frames | Gauge clears | Scope clears | Spectrum putImageData calls |
|---|---:|---:|---:|---:|---:|
| Gallery | 1.043 s | 18 | 18 | 18 | 15 |
| Patch Studio | 1.095 s | 22 | 22 | 22 | 16 |
| Cockpit | 1.062 s | 23 | 23 | 23 | 16 |

These counts confirm submitted drawing work behind the Studio dialog. They do not measure compositor cost, CPU savings or audio dropouts. Headless Chromium ran under shared load with GPU acceleration disabled. Repeat with the packaged automation/observe-rendering.cjs, Playwright and a browser. Supply the locally served baseline URL as the first argument and optionally --drive for the fixture. Set CHROMIUM_PATH for a system installation.

### Visibility policy to validate

| Surface state | Render policy | Data policy |
|---|---|---|
| Driving | One tachometer and one waterfall. Update the needle from the newest snapshot, limit text and meter refresh separately. | Preserve all required simulation, control, audio, capture and event clocks. |
| Collapsed or fully covered | Stop chart rasterization and offscreen DOM updates. Show a compact capture status only when visible. | Keep armed live spectral history advancing at the selected rate in the visible document. Show gaps when sampling is interrupted. |
| Frozen | Redraw only on inspection, resize or settings changes. | Retain the frozen history. Mark stale time and explicitly resume. Keep retrospective audio recording and event dispatch separate. |
| Expanded analysis or split view | Move the same renderer or use a cached overview. Avoid two full-resolution analyser passes for one tap. | Share frames by source, FFT and clock. Start a new labeled segment on incompatible capture changes. |
| Background browser tab | Stop visual work. On return request one fresh frame and show the elapsed gap. | Respect browser suspension. Never infer silence from a missing sample or promise continuous recording during OS suspension. |

Maintain one visibility map for selected, obscured and collapsed panels. Only visible subscribers request drawing. Use bounded buffers, recycle storage only after history consumers release it, batch layout reads before writes, invalidate routing only on geometry changes, and update changed text in place. A high refresh rate should not force all inspectors or charts to match it. Measure the effect on a representative device before moving work off-thread.

Test the same drive, score, loaded bank, tap, display density and graph across views with rendering on and selectively suppressed. Compare frame-time distributions, long tasks, layout time, allocation and garbage collection, active voices, decoding, worker traffic, audio render capacity and synchronized loopback discontinuities. Include rapid navigation, repeated resizing and return from background. Compare historical presets, scalar traces, event order and controlled PCM before release. Investigate browser scheduling, DSP load, hardware buffers and device changes alongside rendering. The source of reported audible interruptions remains open.
