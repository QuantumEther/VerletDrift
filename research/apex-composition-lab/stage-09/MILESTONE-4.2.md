# Stage 09 M4.2 · Authoring ElectroBayan

The opt-in prototype is at [m42/index.html](m42/index.html). The main Stage 09 player is M4.1. The same sources regenerate the existing M4.1 entry byte for byte without the prototype flag. No runtime browser storage is shared. Prototype project downloads use version 5 and the M4.2 name prefix. Older project files are read into a copy and stay on disk as saved.

## Architecture decision

The practical test is to construct a playable ElectroBayan from an empty patch, then change how it gets pitch and expression without replacing the samplers. Two designs were considered.

| Design | Authoring | Playback and migration |
|---|---|---|
| Extend Reed coupling with named outputs | Four directly usable outputs would improve inspection. Firing frequency, pressure and register logic would still be one processor unless each part were replaceable. | Compact and low risk to migrate. Harder to reuse pressure, folding or weighting individually. |
| Editable graph around specialist reed samplers | Hertz, gain, bank metadata and timing become independent connections. A third register or different control curve uses ordinary nodes. Explicit publishing keeps the collapsed instrument compact. | More graph nodes and cables. The existing renderer, rack, prepared banks, smoothing and Web Audio nodes are shared. A checked build overlay isolates the experiment. |

The prototype takes the second approach. A graph recipe contains the acoustic decisions. The sampler owns calibrated loop playback, anchor hysteresis, rate limits, smoothing and release. The engine keeps the existing physical and D/G algorithms. The build overlay checks each integration point and fails on source drift. It still needs a maintainable shared API if this design is adopted in the main editor.

## M4.1 audit and reproduction

From the factory drive, Reed coupling received RPM (required, positive, vehicle Running), throttle (ratio, zero if absent), optional cents (zero) and optional level ratio (unity). Synthesis cylinder count, harmonic, fold, quantization, static cents, pressure, primary and fill were settings. A resolver kept a cached packet with a minimum 20 ms update interval and its own note hysteresis. The packet held two pitch targets and two control gains. Each sampler resolved its bank, retained anchors and followed an independent 20 ms minimum control interval. Pitch and gain smoothers ran on the audio clock. The shared cabin and master were separate audio paths.

Attaching a second Foundation with no path to Output showed the same 248 Hz requested pitch at idle. Its rack held no active voice. Adding an unwired Scale offset inside the group added Offset, Depth and a cents output to the old boundary. The disconnected Foundation added another Audio output and prevented instrument export. With two different Foundation root tables, changing node order alone changed observed Extension weighting from approximately 0.3132 to 0.36. The first connected Foundation affected fill even when it had no audible path.

| Nodes | Dependency and state |
|---|---|
| RPM, throttle, speed, brake, clutch, gear, demand, engine running | Vehicle telemetry or state. Manual Test on familiar scalar inputs overrides telemetry. The slip example uses a separate signed manual test value. |
| Constants, Map Range, absolute slip, firing, transpose, octave fold, pressure curve, multiply ratios | Explicit inputs plus settings. Maps clamp their input and preserve units at both ends. Firing takes RPM and an optional Boolean gate. The octave node publishes independently routable Folded and Unfolded outputs. |
| Note tracking, Add offsets, Scale offset, Maqam, pads, Rate of change, Threshold | Musical values or events. Note tracking, Rate and Threshold retain temporal state. Maqam retains the editable tuning table and pad selection. |
| Sustain bank reference and Extension weight | A bank reference names a prepared resource and profile. Its Roots output is metadata, with no audio connection. Weight depends on pitch, fill and that explicit bank. A missing reference uses the historical empty-bank weight. A missing bank at a sampler leaves it silent. |
| Reed sampler, Sampler, Oscillator, synthetic tone, Recorded engine | Signal controls plus local settings. Voices own playback state. Recorded engine uses host services and its recording. Reed sampler accepts Hz and linear gain, with local pitch and gain fallbacks. An unavailable incoming pitch remains inactive. |
| Gain, Mix, Low-pass, Stereo field, Reed cabin, Output | Real audio connections and local settings or control inputs. The cabin uses the existing driver chain and ignition envelope in the driving recipe. Output, fader and limiters remain downstream. |
| Legacy coupling, Foundation and Extension | Supported for archived projects. Their original behavior is flagged at import. The editable M4.2 recipe uses declared bank connections. |

No signed longitudinal tire-slip ratio is available in the current telemetry bridge. The historical drivetrain has a clutch speed difference in RPM. The slip example labels its manual signal and keeps its 110–440 Hz and zero-at-rest amplitude maps independent.

## Control and interface contract

- The driving recipe keeps **Engine RPM → Firing frequency** outside the generic instrument. Defaults are four synthesis cylinders and harmonic four. At 930 RPM the two targets are 248 and 124 Hz. At 3,000 RPM they are 200 and 400 Hz. The pressure curve is 0.24 + 0.76 × √throttle. At 25% it produces 0.62.
- The shared transpose comes before folding. The fold covers [196,392) Hz by default. Note handling and per-register fine transposition follow on separate paths. A ratio product applies expression, level and the 0.35 trim. Extension gain multiplies that result by the selected bank’s weight with the default 0.72 fill. The two registers sum before the driving cabin. Without a car they sum directly to Output.
- Edges save source node, named source port, destination node and destination socket. The compiler permits one source per socket and validates port existence, unit compatibility and cycles before installing the graph. The editor shows local fallbacks and current connected values. Connected zero remains zero. Control nodes update during the graph tick. Each sampler retains the previous 20 ms minimum callback interval and audio-clock smoothing. Pitch target, playback target and audio-path status are separate readouts.
- Published sockets map stable group-local IDs to member sockets. The Inspector lets you publish, rename, reorder, navigate to or hide each socket. Hiding a used socket lists affected cables and requires an explicit undoable disconnect. Removing a node with published sockets is rejected until those bindings are resolved. A designated main output stays the same when visible rows move. Additional outputs are available to wire deliberately. The group itself does not evaluate an extra graph.
- Imported v4 projects keep their connections and explicitly resolve the old default source socket. Existing cross-boundary routes become published sockets in the imported copy. Legacy Reed coupling lookup stays as saved for compatibility and is flagged. This prototype uses one level of groups and a maximum of 96 nodes and 192 edges, consistent with the original editor.

## Play the experiments

- **Bayan without a car**. Open from Examples and press Play notes. Change Pitch constant and Ratio constant separately, or feed Maqam into the published Pitch input.
- **Original VW drive**. Start engine. Hold A, choose 1, apply W and release A. Shift to 2 above 24 km/h. Change the Pressure curve exponent and Undo. Two Bayans and RPM plus road are separate editable variations.
- **Slip-driven Bayan**. Open the manual test and press Play notes. Set −0.10 or +0.10 to hear the same 220 Hz input. At zero the level map silences the instrument.
- **Third register**. Open the group. The third sampler has a separate gain and a pitch raised by 701.955 cents from the Foundation path. Open Group interface on the outer card and rename or reorder its independent tap. The tap is published with no external cable.
- **Empty patch**. Choose Open → Empty patch. Add Pitch constant, Reed sampler and Output. Wire the constant to Pitch and the sampler to Output. Press Play notes. Next add Octave fold, another Reed sampler, two Sustain bank references, a Ratio constant, Multiply ratios, Extension weight and Mix. Wire Folded and Unfolded to the respective samplers, choose Foundation and Extension profiles, then build the gain and bank paths shown in the guide. These are the same editor nodes used in the examples.

## Verification

The reference branch started at `9de6fa4f6f98cf3c83228cb452c1c1118b41776d`. The implementation uses the same drive kernels, recorded source IDs, selected texture preparation and Web Audio devices.

- Chromium constructed both registers from an empty patch through the visible node catalog and sockets, started them with the car off and proved that a connected zero silences the mix. The supplied 154 historical observations and 41 M4.1 cases passed through the production controls. The reference cases and observations remain local.
- An independent offline run used the same 506,880-frame, 44.1 kHz trace, preparations and seeds as the M4.1 bench. Control targets, fill and chosen anchors matched exactly at the sampled ticks. The D/G raw PCM matched bit for bit. The Foundation and Extension residuals were about −150 dB relative RMS. The fixed stereo driver comparison was about −115 dB. The bench uses the historical cabin, isolated playback functions and fixed output processing. It does not prove full live speaker parity. Browser checks exercise the live chain separately.
- The initial two-minute drive rendered 122.00 s of 124.10 s elapsed across 23 edits. It recorded no absent or repeated blocks, no clipping, no silent run and no pilot sample-counter ordering errors. It recorded two worklet timestamp jumps. The unchanged strict assertion failed. The final private run rendered 123.00 s in 125.45 s across 24 edits at 98.05% coverage. It sampled a maximum of two active and two retiring reed voices. It counted six timestamp discontinuities and one absent 128-frame block, with no repeats, clipping or sample-counter ordering errors. Its longest low-signal interval was 2.9 ms.
- The 100-cycle private test ran in second gear. It returned to the same node count, cable count, live rack, host engine and banks after every removal. It saw four active and four retiring reed voices at most. No removed voices remained after tails settled. Cold ignition including a 350 ms settle reached 10.02 s. The largest sampled process was approximately 1,396 MiB.
- No physical listening or speaker continuity claim is made. Clock discontinuities, group nesting, the remaining historical orchestra, Cathedral Field and any new tire model are outside this prototype.

## Reproduce

From Stage 09 in a full checkout, run `python3 build.py --prototype`. For the private edition run the existing `private_drive.py` with your V16 archive or folder and `--player m42/index.html`. Prepare outside Git. Keep the private standalone player, its saved projects and rendered recordings local.

Use Chromium and Playwright for `python3 m42/test.py` and `python3 m42/cycles.py`. Set `APEX_ENTRY` to the prepared HTML for private tests. Optional `M42_REFERENCE`, `M42_OBSERVED` and `M42_LEGACY` point to the external reference directory, observation output and original v4 project. Run the supplied checker on the generated observations. Run `cockpit_sustain.py` with a separate `M3_PROOF` directory, and `M42_COMPARE=1 python3 compare_drive.py` for the matched private component bench. Private input and output belong outside Git.

Adopt explicit source ports, independent pitch and gain, and deliberate group publishing if they hold up in creative use. Before migrating the main editor, revise the group editor to support several internal bindings per published control and replace the prototype’s checked build hooks with supported shared interfaces. Keep sample preparation, phase continuity, anchor management and voice cleanup specialized.
