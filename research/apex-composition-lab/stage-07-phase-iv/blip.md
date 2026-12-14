# Recorded throttle-blip instrument

[Native instrument](../stage-07/index.html?phase4=blip) · [Fixture lab](blip.html) · [Editable graph](blip-factory.json) · [Scenario traces](blip-results.json) · [Chromium audio measurements](blip-browser-results.json)

Start with **Explore recorded blip**. Load your original engine WAV through Sound Library or use **Start generated engine fixture**. Choose the source explicitly, then enable the graph. With focus outside text fields, tap W. Open **Edit graph** to set sensitivity, derivative window, threshold, hysteresis, RPM bounds, cooldown, mix, pitch and clip selection. Select a node to edit inputs. Apply validates and swaps the draft. Export the version-1 file or import it into this instrument's graph editor. Reload recalls the last graph in the browser and begins with playback disabled.

## Historical reference and resources

The earlier V2 recording implementation extracts three regions using a 4 ms endpoint fade from the user's 92.107-second engine WAV. These cuts and approximate starting speeds remain in Stage 07.

| Region | Seconds | Anchor RPM |
|---|---|---:|
| Idle floor-throttle | 52.285–52.685 | 960 |
| Low-mid | 53.140–53.650 | 1,290 |
| Upper-low | 53.975–54.415 | 1,750 |

The old trigger observes raw demand crossing 0.55, permits 700 through just below 2,000 RPM, enforces 75 ms between accepted onsets and chooses the least absolute log-RPM distance. It preserves recorded duration and pitch, ramps in over 18 ms and fades out over up to 75 ms. During the clip it lowers the legacy loop gain by 0.82 times shot strength and restores it with exponential smoothing. The one-shot enters the common FX chain. [Historic V2 source](../../scientific-rebuild/fast-vehicle-poc/variable-terrain/engine-sim-recorded-v9-electrobayan-v2.html)

The repository and inspected workspace have no `Audacity_RPMs_01_original.wav`. The Sound Library can still decode a local copy. It supplies the original time cuts when a compatible base WAV is loaded. A duration check cannot authenticate the contents. The instrument labels imported assets accordingly. The bundled Stage 01 engine fixture and the new three synthesized clips are generated signals. The published 1-second comparison also uses a generated engine tone. No original WAV or private recordings were copied into this milestone.

## State and timing

The graph uses the shared native timestamped journal. The app executes the graph in each captured input callback. It observes key and pointer changes before the simulator and Studio sample their inputs. It uses a dimensionless demand and a signed rate in ratio/s as distinct from subsequent filtered throttle. The derivative estimates gesture speed from changes over at most the configured interval. A first digital edge after idle does not reveal human pedal travel time. Duplicate timestamps are processed in delivery order with a finite 0.1 ms denominator for the estimate. Positive slope, hysteresis and rising-edge logic are separate nodes. Cooldown is applied after the RPM gate. Continuous demand does not rearm the rising-edge node. Gear, load, clutch engagement and running/shift flags are available as input nodes for alternate graphs.

Playback uses the existing host AudioContext and FX/loop buses. Legacy playback remains the default. A user opt-in with a usable bank replaces that trigger on the legacy renderer. R4 keeps its existing path because the graph's loop blend applies to the legacy loop bus. The sink ignores requests while stopped, stopping or suspended. It never queues them for later playback. Changing graph or bank releases the active voice. Apply, file import and enable reset transient state. New events retain their performance clock timestamps. The available audio clock is sampled at dispatch and used for scheduling without replaying past transients. The panel reports pre-FX peak observed by an analyser while it is open. An analyser readback is evidence of signal in that branch. It does not establish hardware-output onset or phase alignment between original takes.

The graph editor compiles a bounded directed acyclic graph, supports typed links and one playback destination, and imports and exports its own schema. The WIRE19 browser editor exposes the shared temporal operations separately. The blip graph uses a specialized production editor because native Studio audio/event sockets and WIRE19 control evaluation still run on separate clocks. It does not add an independent audio engine.

## Verification

The Node suite passed 12 deterministic scenarios for slow opening, rapid opening, a short impulse between simulated frame snapshots, release, repeated pulses and cooldown, sustained hold, low and high RPM, gear and clutch transitions, irregular cadence, and suspension followed by a fresh press. It also checks graph canonicalization, a zero sensitivity edit, invalid link types and cycle rejection. Gear and clutch changes alone do not trigger the default graph. The factory's speed threshold deliberately differs from the version that triggered solely by demand crossing.

The Chromium test started the generated Stage 01 engine, opted in and used actual keyboard input. It observed one scheduled low-RPM clip and a nonzero pre-FX peak with no legacy duplicate. In the recorded run, scheduling was at 15.221 audio seconds and the first observed nonzero poll was 15.232. System load stretched the delivered key-down/up interval in that run. The short-pulse claim therefore rests on the controlled input sequence and separate journal tests rather than treating a Playwright delay as an actual short host gesture.

A controlled 24 kHz OfflineAudioContext render compared the graph scheduler to the legacy envelope over 24,000 samples. The render used identical generated buffers, loop tone, phase and ordinary one-shot parameters. Maximum sample difference was 0. Output peak was 0.16175 and RMS was 0.07212. The maximum adjacent-sample change was 0.00544. This verifies the held-boundary envelope and loop blend. It does not establish historical audio equivalence, overlapping-shot equivalence or seamless phase alignment on original recordings. The production instrument retains boundary fades and optional pitch. Those mechanisms are deliberate controls rather than a measured guarantee of phase matching.

### Repeat the checks

From this directory, run `node blip.test.cjs` to rebuild the deterministic fixtures. Serve the repository root on port 3994 and run `node blip-browser.test.cjs` with Playwright and Chromium. `APEX_BASE` overrides the repository's HTTP root. The browser suite also exports the generated comparison WAV and the observation and PCM results.
