# Stage II · Interactive Event-Based Acoustic Composition

Open **Event Patch** from the z1 cockpit or its existing Patch editor. The Event Patch panel can stay open while you drive. Its hold buttons use the stock throttle and clutch paths. **Strike** on the manual trigger auditions the default bell with the engine off.

## Play the demos

| Patch | What to play |
| --- | --- |
| **Torque bell** | Start the fixture engine and wait for 930 RPM. Select first gear to ring the bell. To compare torque, return to neutral and turn off Assisted clutch. Hold **A** and press **1**. Repeat while holding **W** to give the engine torque during engagement. |
| **Redline shimmer** | With the engine running and in neutral, enable **Extended rev** and hold **W** until the engine crosses 6,500 RPM. The same event strikes a steel plate and plays an air tick. |
| **Clutch percussion** | Hold **A** to open the clutch and release it. At speed, the same sample plays at a higher pitch. |
| **MIDI glass** | Play the built-in phrase, play the note buttons or load an SMF MIDI file and press **Play phrase**. Notes address the same sample and glass nodes with pitch and velocity. |

The bell, glass and plate are synthesized modal instruments. The drive button uses the generated Stage I engine recording when no engine recording is loaded. The stock z1 library loader can still load the user's sounds locally.

## Make a patch

1. Choose **New patch**. Add **Manual trigger** and either **Modal resonator** or **Sample playback**.
2. Click the orange **Event** output, then the voice's **Trigger** input. Press **Strike**. Adjust intensity, attack, decay and pitch on the voice.
3. Add a vehicle signal and **Map Range**. Connect the signal's cyan **Value** output to the map's **Value** input. Connect the map output to the desired voice parameter.
4. Select a connection in the footer and click **Disconnect** to remove it. An active voice finishes the envelope started at its trigger. **Stop tails** clears all Event Patch voices and stops the phrase.
5. Use **Export patch** and **Import patch** to exchange a versioned JSON patch. The latest edit also restores in this browser. A local audio file stays in memory. Select **Local sample** in a Sample playback node and reload the audio file after reopening the page.

A voice's scalar inputs are sampled together when it receives a trigger. Map Range converts the source domain with the stock z1 clamped mapping. Physical source units are RPM, signed net engine torque in N·m, throttle and load ratios, and speed in km/h. Routed parameters are limited to the ranges shown by their controls. Each modulation inlet accepts one cable. A trigger inlet can receive several event sources. Voice allocation is capped at 12 simultaneous voices and a decay of at most ten seconds.

## z1 reuse and isolation

The stock patch editor already has continuous signals, math and saved presets. The engine and other subsystems already have internal one-shots and sustained resonances. Their triggers and voice lifetimes belong to those subsystems. E03 exposes reusable event sockets and independent acoustic voices in a sibling panel inside the same cockpit.

| Capability | Stage II implementation |
| --- | --- |
| Vehicle data | Reads z1's existing patch registry for RPM, throttle, engine load, vehicle speed and clutch engagement. Reads the existing physical net engine torque. No new physics state. |
| Event sources | Uses z1's accepted gear selection site, an upward crossing of its stock 6,500 RPM redline with 120 RPM of rearm hysteresis, and clutch release from below 22% to at least 70% engagement. MIDI files use z1's parser. Note buttons and manual trigger nodes provide parked audition. |
| Acoustic playback | Uses the existing AudioContext and master mixer. New reusable one-shot playback and modal resonator nodes allocate their own bounded tails. The original engine, Bayan and Cathedral keep their DSP and paths. |
| Editing and persistence | The stock continuous patch editor remains available. The Event Patch extension adds typed event sockets, scalar conversion, live connection edits and its own versioned graph. Existing z1 presets and the event graph have separate storage keys and exports. |

`index.html` is the generated deployment copy. `build.mjs` pins the production z1 source hash and aborts when an insertion site changes. The adapter observes gear engagement and drives one frame callback. It does not replace any renderer. The added sample and resonator output goes through the existing master and limiter. No recordings are uploaded by the lab.

Stage I timing and non-interference remain unresolved and are explicitly deferred. Stage II tests exercise functionality, audible signal paths, and resource cleanup without reopening the timing gate.

## Run locally

Serve the repository root over HTTP and open `research/apex-composition-lab/stage-02/`. GitHub Pages serves the same entry. For the targeted Chromium check use the checkout's existing Playwright installation.

```sh
node research/apex-composition-lab/stage-02/build.mjs --check
node research/apex-composition-lab/stage-02/test.cjs
```
