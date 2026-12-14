# Live drive · Milestone 1

Base **e0ce18ee7542feee2095fd730c2692c70d55097b** was still the tip of `feature/apex-stage07-sound-library` at delivery. All changes on `feature/apex-stage09-live-drive` live under this entry. No Pages or default app changes. See [the player guide](README.md) for reproduction and local startup.

## What runs where

| Area | Authority and boundary |
| --- | --- |
| Workbench | Adapted the supplied application, including its draggable cards, editor, pads, inspector and bounded control graph. The original HTML stays in the personal package. Maqam Rast starts silent with a single action to play. Bayan drive keeps simulated faders and its timed phrase. |
| Previous host | Stage 08's host.js transforms Stage 07 through editor-transform.js at load time. app.js and desk.js coordinate its frame, session snapshots, presets, channels and instrument loading. The old monitor and its private controls are unnecessary here. The old applications still own full legacy sessions. |
| Vehicle | On first use, vehicle.js unpacks one inert, offscreen Stage 07 document. production.js exposes load, start, stop, gear, pedal and release, and publishes ApexApplication session snapshots directly from the native tick. No frame scraping or synthetic control actions. The workbench owns commands and recording selection. Only the host owns measured values. Blur and transport changes release inputs. |
| Recorded sound | Stage 07 decode, startup, vehicle state, cycle playback and production processing remain in the host. The generated Stage I base.wav uses the same loader. The original personal engine WAV was unavailable. The workbench accepts a local 92.107 s WAV, subject to the original duration tolerance. The loader cannot judge recording content. |
| Output | The host's engine taps, Studio return and internal mix stay upstream. Its final sum goes to one workbench inlet in the shared AudioContext. No parallel dry connection. The visible engine and sampler branches reach Mix, Output, master, compressor and the final meter. Solo changes monitoring. Mix A/B meters are downstream of the respective branch gains. There is one device destination. |
| Reeds | The approved sampler still plays the notes. The personal edition uses Natural and Authority C1 PCM. The public edition synthesizes two labeled C1 substitutes. The short blip comes from the repository's generated Phase IV comparison. The historical Studio Maqam bus and full production multisample Bayan are separate instruments. |
| Host linkage | build.py checks unique boundary anchors and inlines dependencies once. Changes to Stage 07 require checking these hooks. Host welcome, persisted session restore, optional high/knob files and the nested GPU experiment are omitted. No remote asset fetch is needed. Stop cancels and fades the session instead of playing an extended shutdown. The host is reused, with its tick parked when off. |

The Live drive graph has ten editable nodes. RPM from 930 to 5,700 selects degrees 0–7. Measured opening from 0 to 1 maps to 300–7,000 Hz. Pulling that cable restores the filter's 2,200 Hz setting. Engine runs through that filter into A and the sampled voice reaches B. The same Map Range and Mix work in other patches. Graph validation rejects feedback, incompatible sockets, duplicate owners and multiple engines. Changing an audio topology can rebuild and fade the rack. Parameter edits and dragging leave the running vehicle in place. UI and scalar updates remain frame scheduled. Very short gestures and background operation are timing dependent.

## Files and compatibility

APEX09 v2 saves the graph, node placement, source binding, levels, tuning, selected degree, loop, master and standalone faders. Validation precedes replacement. Playback, current gear, held keys, transient solo, undo history and runtime phase are outside the file. A local engine file stays on the computer and is relinked by SHA-256. A renamed file with the same digest can be selected. A local sampler slot embeds mono audio up to 30 s if used. Replacing the shared sample slot is outside undo. Keep patch files with embedded audio or personal filenames private. The browser controls download completion.

Original v1 JSON remains readable. Built-in reeds resolve in the receiving edition with a notice on mismatch. Studio template transfer uses the original compiler and supports the Maqam table, tonic and degree or the throttle-filter mapping. The octave maps to the final stored degree. Studio playback and other parameters, orchestration, unrelated graphs, presets and bank libraries do not round-trip. Keep the original file. Unsupported topology is refused. No automatic migration or write-back.

## Operator verification

Chromium on Linux, headless, gesture-required playback over loopback HTTP. Results describe browser signals, not perceived quality or hardware delivery. Direct file navigation was restricted in the managed browser. On macOS use the Python command in the guide if required. No installation of a server package or executable script is necessary.

- Ran the prototype and both editions with the supplied assertions. The harness serves the selected file on loopback and keeps capture WAVs temporary. Tests cover Rast and Hijaz, cents edits, the standalone drive, imported samples, pitch, invalid drops, blank-canvas construction, auto-mapping, undo, redo, trace, mute, solo and Studio transfer. The legacy extra test dispatches a pointer event. The Live drive test uses mouse selection and reconnection. The focus test explicitly emits blur if the headless tab does not take focus.
- Reopened an edited v1 Bayan drive from the original application, exported v2, canceled startup and restarted twice. Tested v2 saved sound and layout in a fresh session, replay, invalid files during play, missing WAV, canceled selection, relink, switching and stop. No private engine WAV was involved.
- Stage 07 quantity, operation, temporal, typed-rate, collection, Foundation Studio, connection and runtime-integrity regressions passed. Existing Stage 08 opened both supported template exports.
- The [layout baseline](verification/layout-before.json) and [new layout](verification/layout-after.json) fit at 1280×800, 1440×900 and 1920×1080 with no page overflow. Opening Rast differed in 346–356 pixels confined to the tonic text. Paired screenshots stay in the personal ZIP. On 32 moves, median / approximate p95 milliseconds from pointer handler entry to animation callback were 0.8 / 5.6 original, 0.5 / 2.3 migrated and 2.0 / 2.3 while driving. These are small samples that exclude display latency.
- [Sustained trial](verification/sustained.json) used the generated engine and supplied reeds. Live drive → Bayan drive → Live drive took 133.63 s including starts and the verified patch switch. Two active windows totaled 121.33 s wall and 120.001 s of whole-second audio reports at 44.1 kHz. During 32 confirmed filter edits, revving and clutch use, both branch meters and the reed voice were active at 120/120 checks. No sample-frame gaps, samples ≥0.999 absolute, or silent blocks below 1e-5 peak. Maximum peak 0.14633. The test allows ≤120 ms consecutive quiet and 90–101% coverage. Deliberate stops and the transition are outside the continuity windows. An earlier probe kept reporting after detachment, invalidating that run. Scoped records and explicit shutdown fixed the measurement before rerunning both windows.

### Acoustic checks

The [engine-only comparison](verification/reference.json) used the Stage I fixture in both players. reference.py observes the original final bus without feeding that probe to the speakers. It matches the workbench low-pass (300 Hz idle, 7,000 Hz full, Q 0.65), branch gain 0.92, master 0.55 and compressor. Eight 8,192-frame windows per state gave these results.

| Neutral | Original RMS | Live RMS | Difference | Strongest bin in both |
| --- | ---: | ---: | ---: | ---: |
| 930 RPM | 0.01597 | 0.01586 | −0.060 dB | 32.30 Hz |
| 6,500 RPM | 0.01527 | 0.01510 | −0.096 dB | 215.33 Hz |

The screens allow <50 RPM, <0.01 opening, <1.5 dB RMS and <6 Hz strongest-bin difference. Separate starts are not synchronized sample comparisons.

[Private player operator readings](verification/operator.json) use medians over eight windows. The seven-value rows give A peak, B peak, post-compressor peak, RPM, km/h, opening ratio and applied cutoff Hz. Idle final peaks were 0.0265 engine, 0.0638 reeds, 0.0941 both and 0 with master down. In isolation and individual mute trials the excluded branch measured zero. Neutral stayed at zero speed. Clutch, first gear (17.6 km/h), brake and return to neutral worked. Rewiring at full rev changed the actual cutoff from the local 2,200 Hz to the edited 5,600 Hz.

After a requested 75 ms pedal tap the raw demand was already zero while opening still measured 0.474. This checks separation of the two signals. Browser timing is variable. For spectral verification the narrow idle fixture gave an unstable high-band ratio and failed the 10× criterion on one run. A seeded broadband WAV through the same file loader at 930 RPM gave 39.85 dB greater summed FFT power above 200 Hz at 14,000 versus 45 Hz cutoff, with the original 10× threshold retained. This shows that the filter processes sound. The difference on the narrow demo source can be subtle.

The original 37 workbench, 11 extra, 7 drive and 4 transfer checks passed on the unchanged player and both new editions. The pitch check reads the live buffer source's playbackRate and the final meter. The third degree changed from 80.06 Hz to 82.41 Hz and then 81.08 Hz by tuning. Changing the live RPM map's High from 7 to 2 at full rev changed playbackRate from 4.000 to 2.448. Undo stops sound in the supplied workbench. A first test assumed playback continued. The corrected test checks the stop and starts the restored graph again to verify 4.000.

### Next single migration

Bring the production Bayan multisample resolver and voice allocation behind the existing sampler card. Preserve the same pitch cable, root display, level, relinking and solo tests. This addresses the largest remaining difference when ascending from one transposed reed through several degrees. Leave full orchestration, hardware input and Cathedral migration for separate work.
