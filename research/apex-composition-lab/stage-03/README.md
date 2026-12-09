# Stage III · APEX Patch Studio

[Open Patch Studio](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-03/). Choose **Open Patch Studio**, then **Audition** on the bell. To drive, choose **Start fixture engine**. Use **W** or **Hold throttle**, and **1** or **Gear +** to engage first.

| Demo | Try it |
| --- | --- |
| Torque bell | Engage first gear. For more variation, turn off Assisted clutch and compare engagements with the clutch held and with different throttle. Torque determines the initial excitation. |
| Living resonance | Start the fixture and audition the long bell. Hold throttle while it rings. The bell bends and the filter opens without another strike. |
| Musical vehicle | Play the MIDI phrase or import a MIDI file. Vehicle speed pans the pitched sample voices. |
| Acoustic processing chain | Fire the manual event, then follow both voices through the mixer, high-pass filter and gain. Select an audio cable or insert another processor. |
| Local instrument | In **Sample banks**, load a few notes or a folder into the **Local** bank and play the phrase. A filename like Bayan-A4.wav assigns MIDI note 69. Correct each root manually if needed. |

Selecting a demo previews its description. **Load demo** applies it. **Add nodes & controls** searches the shared catalog. Click or drag from an output to a compatible input. Select a cable to inspect, mute or remove it. Drop an unused compatible Map Range or audio processor on a cable to insert it. Alt-drag a title to move a card, middle-drag to pan, and use **Fit graph**, zoom or **Auto layout** to return to a readable view. **Selection actions** contains box selection, duplication and other editing tools.

![Torque bell with the resonator selected](torque-bell.png)

![Two acoustic voices routed through a mixer and processors](processing-chain.png)

## What is shared

The studio extends the stock z1 canvas, socket gestures, inspector, catalog, history and preset system. Stock controls and operators still run in z1's continuous evaluator. Their outputs can feed acoustic inputs on the same canvas. Event dispatch, sample and modal voice lifetimes, and Web Audio processors have their own execution paths. The acoustic extension stores its topology and positions inside the combined composition preset. Stock preset import remains available. Import a Stage II .e03.json file to retain its trigger-time modulation and add explicit output cables. Keep the original file for use in Stage II.

| Relationship | Canvas convention | Execution |
| --- | --- | --- |
| Control | Round socket, dotted cyan cable | Existing z1 controls and math, or an acoustic parameter. |
| Event | Diamond socket, dashed amber cable | One trigger with a short activity highlight. Select a voice to inspect its last trigger and parameters. |
| Audio | Square socket, solid violet cable | A Web Audio connection between voice, processor and output. |
| Observation | Existing trace display and inspector readings | Read-only. Observation creates no signal route. |

Excitation, attack, decay and strike pitch latch when a voice starts. Voice amplitude and pitch bend, and processor gain, cutoff and stereo pan, remain live with smoothing. Live bends preserve voice phase. Audio rewiring preserves unrelated voices. The audio extension limits a source to one outgoing audio route, permits several sources into a mixer or output, and rejects feedback. The generated fixture and modal instrument profiles work without a private library. Local files and decoded buffers stay in memory. Patches store the bank name and reload against a bank with that name. Root corrections stay in the current library session.

The router uses stock card anchors and hit targets, searches padded space around cards, and rounds orthogonal corners. Its strokes and hit paths sit behind cards. It keeps cached routes when a moved card leaves their path clear. Dense layouts can still crowd shared sockets or cross cables. A route with no available clearance is omitted until the cards move. Fitting a wide chain shrinks its controls. Zoom and pan for editing at normal scale. Reusable groups, feedback, delays, spectral cables and access to production audio buses are deferred. Some advanced bulk actions still apply to one execution domain at a time. The production engine, Bayan, Cathedral Field and other stock audio paths remain in the pinned z1 source. The Stage I timing investigation stays deferred.

## Verification

Serve the repository root over HTTP to run locally. Verify the generated entry and exercise the instrument with the checkout's Playwright installation.

    node research/apex-composition-lab/stage-03/build.mjs --check
    node research/apex-composition-lab/stage-03/test.cjs

Set APEX_SCREENSHOTS=1 when running the test to regenerate the two screenshots.

The test covers actual z1 startup and gear engagement, signal at the event output analyser, oscillator detune under throttle without a second trigger, simultaneous voices, live removal and undo of an audio cable, rejection of feedback, Stage II migration, local file decode and MIDI root selection, and tail cleanup. It checks cable clearance against unrelated cards in the processing demo, saves an Alt-drag position, collapses a card, and drag-connects a stock output to a voice. A 34-node, 40-cable browser run checks that routing finishes and idle telemetry writes no cable path geometry. This is a headless functional and acoustic check. The two screenshots document the tested desktop layout.
