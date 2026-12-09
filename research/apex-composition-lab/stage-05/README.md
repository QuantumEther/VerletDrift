# APEX · Instrument Studio

[Open Stage V on GitHub Pages](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-05/)

Choose **Open Acoustic Studio → Hear this patch** to strike Titan Cathedral. Open **Gallery** to play an instrument or open its editable patch. **Perform** shows the controls for the loaded instrument. Slider changes sound during the gesture and save as one edit when released. **Patch Studio** shows the graph, and **Acoustic Lab** opens a wider inspector. The cockpit, transport, graph and monitors use one running instrument. Use **Hear original** to compare against the cockpit mix.

## Instruments

| Instrument | Play it |
| --- | --- |
| [Titan Cathedral](instruments/titan.json) | Strike three modal layers. Try Weight and Bronze, then raise Chamber to hear the predelayed room. Gear engagement can strike the same instrument. |
| [Mechanical Leviathan](instruments/leviathan.json) | Play to start the recorded fixture engine. Hold throttle, then solo Hull and Exhaust to hear the filtered carrier and delayed metallic return separately. |
| [Imperial Organ](instruments/imperial.json) | Play the original minor progression on three generated pitch-tracked ranks. Start the fixture and raise RPM to open the swell. |
| [Prometheus Drive](instruments/prometheus.json) | Drive the fixture to hear the carrier brighten and a ringing metal layer bend upward. Clutch release and redline add accents. |
| [Mechanical Requiem](instruments/requiem.json) | Play for the opening toll and glass phrase. Add gear and clutch strikes, leaving space for the tails. |
| [ElectroBayan Atelier](instruments/atelier.json) | Play the synthetic reed fallback, then load a local bank under **Patch & assets → Sample banks** and assign it in **Reed bank**. The sample voice keeps looping off. |

The files are editable graph presets. Use **Patch & assets → Import patch** to open one. Graph presets retain the note sequence, node names, frames and sample metadata. The organ and reed samples are generated locally and are audition surrogates. The engine demos reuse the public Stage I recorded fixture. Private samples stay in the user's browser.

![Six editable instruments in the gallery](gallery.png)

## Working with the graph

- Click or drag an output to an input. A valid drop onto an occupied single-input socket replaces the old cable in one undo step. Mixer, audio and event sockets that accept multiple routes append the cable. An invalid edit preserves the existing graph.
- Click a cable or a socket with one cable to select it. **Delete**, **Backspace** or **X** acts on the selection. During a pending cable gesture, those keys cancel it. To delete nodes, select their titles. Use **Move source** or **Move destination** in the cable inspector, or drag from an occupied input. **Alt-drag** on an output moves the selected or sole cable. An empty drop cancels. **Ctrl/Cmd+Z** undoes, and **Ctrl/Cmd+Shift+Z** redoes.
- Use the **Enter** button on a group and the breadcrumb to leave it. **From parent** and **To parent** ports show connections at the current boundary. **Graph tools → Canvas tools** includes named visual frames, align, distribute and bookmarks. Frames follow selected cards and remain independent of computational groups. **Compact** hides secondary card readouts. The sockets remain visible. **Focus** dims unrelated cards. Double-click a cable to add a reroute point.
- Choose **Acoustic Lab**, select a cable and use **Inspect signal**, **Solo branch** or **Pin monitor**. A pinned probe stays visible while another node is selected. Branch solo replaces playback at the monitor until inspection ends. The **Listen** selector also offers isolated patch audio and cockpit with wet returns.

![Named nodes, directional cables and group boundary ports](nested-instrument.png)

![Titan Cathedral’s performance controls](performance.png)

## Cable motion

Arrowheads always point from source to destination. Turquoise dotted control cables use actual normalized values and preserve sign independently of direction. The cable inspector reports the value, expected range and available units. Orange event cables carry a moving marker when an event is dispatched. The destination outline is anchored to acceptance time. Purple audio cables use post-gain stereo peak and RMS where a meter is assigned. The measured branch may be quiet, muted, clipping or unmeasured. Observation adds a stationary diamond to the existing cable.

**Graph tools → Cable motion** has intensity, global and per-type switches, and a reduced-motion preference that follows the operating system by default. The SVG activity layer shares cached geometry with the editor while keeping its own visual elements and no pointer targets. Monitoring is prioritized by selection, observation and visibility. Six reusable stereo slots refresh at about 12 Hz. Offscreen work and hidden-tab audio taps are suspended.

![A live engine branch pinned beside filter controls](engine-laboratory.png)

## Verification

The Stage IV browser review included 18 perspectives across creative direction, graphic design, typography, industrial instruments, UX, HCI, ergonomics, interaction, motion, visual effects, information and graph visualization, professional audio, modular synthesis, accessibility, rendering, sound design and QA. Reviewers used Chromium at 1366×768 and 1512×1020, auditioned real engine and sampled patches, navigated a nested instrument, and used the cable inspector. The resulting design puts performance controls beside the graph, combines seldom-used commands into disclosures and uses distinct signal encodings. A second review drove fixes to keyboard focus, compare labels, macro units, boundary ports and the position of cable actions.

Stage IV reproduced the original deletion defect by arming an output and pressing X. Stage V browser checks exercised cable-only deletion, both-end reconnection, invalid replacements, undo/redo including Chromium Meta shortcuts, branch solo, nested groups, live engine playback, old presets, local banks and cleanup. A controlled PCM step measured 0.33953 before a cable removal, 0.33903 just after, 0.17034 halfway through the gain ramp and zero after settling. Topology changes that would briefly introduce a loop or expose an unsafe dry path use immediate disconnection.

The 34-node, 40-cable composition import reached the first complete draw in 276 ms, including 7 ms in routing and zero path writes in the idle window. Earlier runs took about 2.0–2.8 s before the same-settings import shortcut. The fast path preserves the running cockpit when saved vehicle, analysis and audio settings match exactly. A preset that changes those settings still uses the full restore procedure.

The dense motion test used 32 audio cables. A 516 ms active sample measured 30 animation callbacks and 0.30 ms p95 JavaScript rendering time, with zero cable-path geometry writes. A separate quiet window had zero animation callbacks. A shared source split through branch gains of 1.0 and 0.25 produced a measured RMS ratio of 0.250. These timings characterize Cloud Chromium in the test sequence.

The six instruments rendered with peak PCM of approximately 0.041–0.094 in controlled browser tests using generated voices and a public engine slice. Live Gallery playback was also exercised for all six. The screenshots and software tests do not establish subjective acoustic quality or high-refresh physical performance. Fallback wire routes still show if obstacle-free routing exhausts its budget. The inspector is resizable and collapsible, with a wider default in Lab. Free-form docking, hardware MIDI and generalized spectral/spatial authoring remain outside Stage V. The Stage I timing gate remains deferred.

## Build and test

Stage V builds from the digest-pinned Stage IV host at commit `59730fe43debad5a0b33e3abd13248c2da1c2025`. Serve the repository root over HTTP and open `research/apex-composition-lab/stage-05/`. Run the following with the repository's Playwright installed and Chromium available.

```sh
node build.mjs --check
node test.cjs
node edit-test.cjs
node motion-test.cjs
node showcase-test.cjs
```

Run `node build.mjs` to regenerate the HTML and instrument JSON files. Set `APEX_SCREENSHOTS=1` when running `test.cjs` to capture the representative views.
