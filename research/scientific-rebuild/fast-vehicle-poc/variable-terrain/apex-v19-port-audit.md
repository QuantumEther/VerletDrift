# APEX V19 patch editor audit

Monday, December 7, 2026 · Jerusalem · #APEX #PatchEditor #WebAudio

**395 distinct sockets passed** on the feature branch, starting at `1214834`. The ledger has one row per socket, with its unit, test values, consumer or downstream result. Raw ratios in the ledger use 0–1 for 0–100%. [Per-port ledger](apex-v19-port-ledger.csv)

| Endpoint family | Inputs | Outputs |
|---|---:|---:|
| Registered cockpit controls | 181 | 187 |
| Simulation telemetry | 0 | 6 |
| Explicit math nodes, including the migrated offset | 12 | 9 |
| **Total** | **193** | **202** |

The cockpit and canvas are two views of the same endpoints. A temporary control inserted and replaced after startup also passed and is excluded from the totals. The embedded R4 panel had 18 local knobs and exposed zero patch sockets.

## What changed

- Cockpit and canvas sockets display peer names, cable counts and connection states. The cockpit keeps the input on the left and output on the right. A socket’s badge stays clear of its hit area. Both views allow dragging and keyboard wiring.
- Searching for a destination while holding a source armed preserves the connection operation. Escape and invalid drops clear the pending drag. The canvas scrolls at its edges during cable drags. Card resizes and scrolls update the cable geometry.
- The editor handles patch keystrokes locally. Search and numeric fields retain native text editing. Canvas buttons and focused knobs no longer throttle, brake, or shift the vehicle.
- Original and metro gear events consume the patched gain and mechanism settings. A master-volume patch established before audio startup initializes the master bus at the driven gain.
- Added inputs for the spectral display controls, room-view orbit, dispatcher test warning number and the three Bayan texture-build settings. Moving a texture setting takes effect at the next build. Varying FFT smoothing updates both analysers without wiping accumulated capture frames.
- Dispatcher drive, horn and trim now use dB. The upshift accent uses a ratio, the test warning number uses thousands of RPM, the spectral tilt uses dB/octave and the ensemble register uses octaves. Old graph edges affected by corrected units preserve their numeric transfer and display “saved numeric mapping.” New connections use strict unit checks. New saves use graph format 2.
- Preset history includes spectral settings. Two existing V17 regression runners had obsolete source boundaries. Their extraction and the startup fixture’s cabin-return dependency were repaired. Both pass with their original assertions.

## Shortcuts

| Action | Blender default | APEX behavior |
|---|---|---|
| Connect | Left-drag socket to socket | Drag output to input. Clicking the two ports or activating them with Tab and Enter/Space also works. |
| Cut links | Ctrl + right-drag across links | Cross one or more cables and release to cut as one undoable edit. Escape cancels. |
| Lazy Connect | Alt + right-drag between nodes | Begin and end on the cards. Uses the first compatible free operand. |
| Lazy Connect with socket choice | Shift + Alt + right-drag | Focuses the first compatible operand on the receiving card. Click or activate the desired labeled input. Each APEX card has one output. |
| Insert into link | Drag a node onto a link | Drag an existing math node’s title onto a cable. Uses its first compatible free input and validates both replacement links before committing. The canvas lays out nodes automatically. |
| Undo / redo | Ctrl + Z / Shift + Ctrl + Z | Same inside the editor, with Cmd also accepted. Search and numeric fields retain their text shortcuts. |

The **Patch shortcuts** disclosure contains the bindings. Official references: [Blender node editing](https://docs.blender.org/manual/en/latest/interface/controls/nodes/editing.html) and [Node Wrangler](https://docs.blender.org/manual/en/latest/addons/node_wrangler.html).

## Verification

**Chromium pointer and keyboard.** Real mouse-down, move and release events exercised the cockpit and canvas, compatible and occupied inputs, invalid drops, Escape, source fan-out, lazy connect, operand choice, cutting and insertion. Tested 1460 × 1050 and 440 × 740 viewports, edge scrolling, and both ends of a cable spanning five graph columns. Also checked keyboard connection, undo/redo, library search while armed, focus in number/search fields, cockpit throttle isolation and event cancellation for browser-reserved key chords.

**Browser graph and production consumers.** The fixture enumerated the actual registry and sockets. It changed each output twice and checked the value at a same-unit downstream node. It drove each ordinary input from a typed constant, observed the exact value in a named production consumer and disconnected it to check the manual fallback. It exercised every labeled math operand independently. Graph validation rejected self-links, cycles, incompatible units, duplicates, occupied single inputs and telemetry destinations. Tested full-page preset reload, old modulation-to-offset migration and a legacy numeric-unit edge. These checks use graph APIs in Chromium; the pointer tests cover representative workflows.

**Web Audio measurements.** A 440 Hz test tone through the primary Bayan bus measured RMS **0.0141** at gain **0.25** and **0.0424** at gain **0.75**. Disconnect restored its manual gain. The original gear-click gain node received **0.22**. At 50 and 150 km/h, the dispatcher scheduled actual buffer sources at **0.875×** and **1.125×**. Disconnect restored **0.96×**. Synthetic PCM clips exercised the ordinary file picker and decoder.

**Scope and limits.** Six knob outputs are intentionally source-only. Coupling intensity writes two manual settings, the four powertrain draft controls apply through the stopped-vehicle configuration action, and engine convolution decay rebuilds the impulse response. Score seek and the four selection-dependent room-coordinate knobs expose no graph ports. Tested desktop Linux headless Chromium 131 with generated audio and simulation states. Physical trackpads, touch hardware, other browser engines, subjective sound quality, and the complete original sound library were untested. Consumer-read evidence is recorded separately from the measured audio paths.

## Reproduce

From this directory with Playwright and Chromium installed:

```sh
node apex-patch-audit.cjs
node apex-patch-interaction.cjs
node apex-signal-path-audit.test.cjs
node apex-startup-sequence.test.cjs
```

Set `CHROMIUM_PATH` to select a Chromium executable. Set `AUDIT_JSON` to an output filename to capture the per-port measurements from the first command. The browser fixtures expose diagnostic hooks only in the test response.
