# Stage IV · Acoustic Construction Studio

[Play the studio](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-04/)

Choose **Open Acoustic Studio → Hear this patch**. The opening instrument starts the public fixture engine and plays the filtered engine with a delayed return. Hold **Hold throttle** to drive it. Choose **Original cockpit only** to hear the same engine performance without the studio. In **Acoustic Laboratory**, select an audio cable and choose **Solo branch** to hear that branch alone.

## Instruments

Select a demo and click **Load demo**, then **Hear this patch**. The JSON files below also load through **Import patch**.

| Instrument | Gesture and editable relationship |
| --- | --- |
| [Parallel Engine Processing](instruments/parallel-engine-processing.json) | Hold throttle. The actual pre-FX engine stream splits into a multimode filter and a delayed gain return, then meets at a mixer. Solo the two branches or change the return gain. |
| [Living Mechanical Resonance](instruments/living-mechanical-resonance.json) | Strike the plate or engage a gear. Raise RPM and vary throttle and load while it rings. The Mechanical body group maps these signals to live pitch, cutoff, amplitude and filter resonance. |
| [Nonlinear Acoustic Mapping](instruments/nonlinear-acoustic-mapping.json) | Drive through mid-range. A curve opens the recorded engine's filter rapidly across a narrow RPM window. Drag the knee or invert it and repeat the gesture. |
| [User-Created Instrument](instruments/user-created-instrument.json) | Play the MIDI phrase. Enter Keyed body, then Sampler. Two generated, pitched Workshop samples provide an immediately playable instrument. Substitute a local bank or make an independent group instance. |
| [Acoustic Comparison](instruments/acoustic-comparison.json) | Compare the original engine, its isolated post-mix room return, then the original plus that return. Bypass the reverb in parallel mode to hear the return gate close. |

The demo picker also includes a dry/delayed crossfade, LFO-driven glass and the Stage III instruments.

![An RPM curve driving an engine filter](curve-studio.png)

## Signals and listening

| Source node | z1 or studio boundary |
| --- | --- |
| Recorded engine | `LOOP_BUS`, the shared V14 legacy/R4 recorded carrier before the startup/insert chain. Availability follows the selected, loaded renderer. |
| Engine pre-FX | `FX_INPUT`, after the labour processing and recorded-event sum, before engine EQ, room and environment processing. |
| Engine post-FX | `EB7.b.Engine`, the engine mix at its master feed. Routing settings such as Cathedral ownership affect what reaches this bus. |
| Modal resonator / Sample playback | Individual persistent studio voices. Their live amplitude and pitch respond after the strike. |

**Cockpit + instruments** is the default. Every patch output with an engine-tap dependency stays closed, including mixed voice/engine outputs. Use separate Patch outputs to hear independent voices in this mode. Taps and branch meters can observe the running signal. **Original cockpit only** silences the entire studio return. **Patch only** mutes the production mix at a unity monitor gate while the production renderers continue running. **Cockpit + wet returns** admits an engine-dependent output only when every engine path to it passes through an active wet-only delay or reverb. Muted dry cables still count. Use a distinct output for a parallel send. Explicitly authored sums can increase level. Each audio cable has a 0–1 branch gain and mute.

The studio return follows master volume and enters the existing headroom and output chain. An output feeding a production bus is never offered. The comparison switch operates at the monitor, with no insert into the renderer or production FX. Bayan foundation/extension, coupling, Cathedral early/late/output and mechanical taps already appear in the stock registries. Several feed gated or overlapping returns. They remain available to the existing analysis tools. Stage IV exposes the three identified engine boundaries for composition.

## Construction and inspection

- Click or drag from an output to a compatible input. Audio fans out and mixers sum multiple inputs. Crossfade accepts distinct A and B inputs. Delay and convolution reverb are wet-only. Other processors include gain, multimode filter with Q, compressor, stereo panner and bounded waveshaping. The compiler rejects cycles across every branch, including muted routes.
- Shift-click card titles and choose **Group selection**. The boundary starts with the connected inputs and outputs. Select the group to edit its name, description, exposed sockets and internal controls. **Enter** and the breadcrumbs navigate its graph. **New instance**, **Export group**, **Load group** and **Ungroup** operate on the complete subgraph. Each instance has its own parameter records, IDs, voices and processors. Cross-boundary connections are validated against each enclosing group's interface.
- **Add nodes & controls** searches the z1 and studio palettes. Curve mapper supports 2–16 ordered points, linear or smooth interpolation, inverted shapes, input/output ranges, clamping and optional linear extrapolation. The blue marker follows the input and mapped output. Voice attack, decay, excitation and strike pitch are sampled on a trigger. Amplitude, bend and processor controls remain live. The sine LFO produces 0–1 at the frequency shown in Hz.
- Select a cable to mute, remove, probe or solo it. Double-click a studio cable to add a reroute point. Edit or remove individual coordinates in the inspector. Alt-drag a title to move a card. Middle-drag pans. The minimap navigates. **Canvas tools** includes find, alignment, vertical distribution and session bookmarks. **Auto layout** restores topology spacing. Ctrl/Cmd+Z undoes edits. Add Shift for redo.
- **Acoustic Laboratory** expands the same cable inspector. Activate an audio probe for a waveform, peak, RMS and a spectrum through Nyquist. Scalar probes show a bounded history of 100 readings and the manual and applied controls. Event probes show the last payload, count, age and active voice lifetimes. Inspection refreshes at most once per 85 ms. Leaving the view, changing selection or hiding the document releases the branch analyser. **Cockpit spectrum** opens z1's existing analyzer for registered production signals.
- **Sample banks** accepts local files or a folder. Root notes are inferred from names such as C4.wav and can be edited. Exports retain file names and root notes. To recover a missing file, reopen it under the saved bank name. Nearest-root playback, native tuning, maximum transposition, one-shot and sustained envelopes are independent controls. Looping requires explicit opt-in. MIDI note ends apply release to sustained playback. **Release notes** releases manual holds. Capacity is 12 active voices, four local banks, 48 files per bank and 64 MiB decoded across the banks. The Workshop bank is generated in memory. Local recordings are decoded in the browser.
- **Export composition** saves both z1 and studio state. Stage III mixed compositions, stock presets and Stage II event patches import through the shared preset and validation path. Stage IV compositions use schema version 4 for the acoustic graph. Interface selections, inspection and monitor mode are transient.

![Nested instrument hierarchy and exposed ports](instrument-studio.png)

## Verification and scope

The Chromium test drives the real z1 fixture in the Pages subdirectory layout. It measures the master and the added production monitor gate in the same audio context. With the engine running and a parallel construction loaded in the default listening mode, the measured original master peak was about 0.044, the sample-aligned subtraction residual was zero and the studio return peak was zero.

A controlled impulse through dry and 100 ms delay branches produced the following normalized peaks in a Chromium OfflineAudioContext. The output bus gain was 0.85.

| Crossfade | Dry arrival | Delayed arrival |
| --- | ---: | ---: |
| 0% | 0.42500 | 0.00000 |
| 25% | 0.31875 | 0.10625 |
| 100% | 0.00002 | 0.42500 |

Browser checks also cover real-engine processing, wet-only gating and bypass, branch solo, monitor disposal, group creation/export/import, nested navigation, independent instance parameters, complete preset restoration, curve inversion/undo, unchanged oscillator identity during live editing, sustained local playback/release, root recovery, typed cable clearance, Stage II/III compatibility and teardown.

On the inherited 34-node, 40-cable import, end-to-end redraw was approximately 1.6–2.0 seconds in this Cloud Chromium session. Instrumented path searches accounted for 1–42 ms across measured runs. The end-to-end figure includes file input, preset application, DOM layout and browser scheduling. Short orthogonal corridors are tried before bounded A*, cached geometry is reused and dragging uses temporary curves. There were zero cable-path attribute writes during the 350 ms idle observation. Overlap or an exhausted search budget produces a visible fallback path that can cross a card. Use spacing or reroute points to resolve it.

The initial verification covers the generated recorded-engine fixture, browser PCM and software routing. Subjective listening, private sample collections, R4 production recordings and hardware latency remain for musician review. Visual frames, arbitrary feedback, production-bus replacement, 2D modulation, a branch spectrogram and native z1 math encapsulation are deferred. The existing z1 operators can still drive group control inputs. Future spectral/spatial work can add typed audio processors at the studio processor factory or expose independently verified source buses at the host tap adapter. The Stage I timing gate remains deferred.

![Live engine branch inspection](engine-laboratory.png)

## Rebuild and test

Stage IV derives its host from Stage III commit `90175a64039cc868e39cf2ed158850a6eff417bc`. The build checks the Stage III HTML digest and uses named integration seams. All Stage IV code and instrument definitions live in this directory. It reuses the Stage III base stylesheet, stock z1 assets and Stage I public fixture through repository-relative URLs.

From this directory, with the repository's Playwright dependency and Chromium installed:

```sh
node build.mjs --check
node test.cjs
```

Run `node build.mjs` to regenerate `index.html` and the five instrument JSON files. Set `CHROMIUM_PATH` to choose the browser executable and `APEX_SCREENSHOTS=1` to refresh the three captures. To play locally, serve the repository root over HTTP and open `research/apex-composition-lab/stage-04/`.
