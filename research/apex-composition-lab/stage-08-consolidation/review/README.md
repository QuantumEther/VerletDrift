# Independent first-use review

[Run the unfamiliar-operator trial](trial.html) · [Try the tuning graph exercise](practice.html) · [Stage 07](../../stage-07/) · [Stage 08](../../stage-08/)

## What the comparisons cover

I approached each opening screen in Chromium before reading its implementation. The brief had already identified the duplicate throttle labels. This was a technical review with that prior knowledge. No unfamiliar person has completed a timed trial. The five-minute target and subjective quality of the sound remain open.

On Stage 07 I chose **Open Acoustic Studio**, **Gallery**, scrolled the instrument list and opened Prometheus Drive. I found the principal graph commands quickly. The first throttle result was raw demand, and the remaining two signals had the same text. The Gallery did not reveal the editable Maqam degree tables. Returning to Cockpit exposed a tall page of control panels with two different library buttons. On Stage 08 the six named destinations, the current instrument and the **Audition** command were visible from entry. I tried **Node Editor** and **Instruments** before examining their adapters. An in-progress build clipped half the editor and had an incomplete Instruments module. The integration owner corrected the dialog positioning and completed loading before the measured comparison.

## Comparing the same steps

The paired task uses a clean context on each version. Activate the editor, open Add node, enter “throttle”, select the shared throttle, add it, switch to Cockpit, then reopen the editor. Each run checks whether the throttle remains pinned and selected and whether master volume changed. A pin tests an authoring edit. The separate construction trial tests audio routing. A nonmodal native dialog still counts as an overlay transition. Keyboard testing exercises Enter on focused buttons and checks search autofocus. Automated focus placement says little about a whole tab sequence, keyboard-only cabling or screen reader support.

[Stage 07 search](stage-07-search.jpg) · [Stage 08 search](stage-08-search.jpg) · [Stage 07 Cockpit](stage-07-cockpit.jpg) · [Stage 08 Cockpit](stage-08-cockpit.jpg) · [Reference measurements](stage-07.json) · [Successor measurements](stage-08.json)

| Viewport | 07 canvas | 08 canvas | 07 extra page height | 08 extra page height |
|---|---|---|---:|---:|
| 1280 × 800 | 938 × 438 | 960 × 513 | 2337 | 0 |
| 1440 × 960 | 1058 × 634 | 1080 × 673 | 2177 | 0 |
| 1920 × 1080 | 1281 × 752 | 1440 × 793 | 2057 | 0 |
| 2560 × 1440 | 1281 × 752 | 1920 × 1153 | 1697 | 0 |

All figures are CSS pixels. At all four sizes Add node and Start were inside their respective viewports. Add node used 13 px text in both versions. The power button grew from 8.5 to 13 px. Cockpit's outer page fits in Stage 08. This does not guarantee that longer instrument and mixer lists fit without local scrolling.

Each run used seven commands including the result selection, one editor level, a search popover and no blocking modal transitions. Both searches focused the query automatically. Both exposed three results. Stage 07 put raw demand first. Stage 08 put ordinary throttle first and distinguished the instrument-local variant. The automation made an explicit choice in both. The pin survived both round trips, Stage 08 retained its inspector selection, Stage 07 lost it and Master stayed at 0.7. A pin has no connection to reject. See the [independent connection tests](../connectivity/) for failed cables.

The final paired Chromium observation took 0.71 s in 07 and 1.25 s in 08 to operate Add node, fill the query and read the options. Returning via Cockpit until the performance control became visible took 1.52 s and 0.30 s respectively. These numbers include automation and scheduling delays and support no conclusion about typical speed. Earlier 07 exploratory runs used an incorrect selector for ownership and were discarded before the paired run.

An earlier contended run lost the selection in both versions and took 1.12 s and 4.63 s for search. After fixes the paired run retained the unconnected throttle selection in Stage 08. A separate integration check restored a selected mapping. The initial Stage 08 editor opened the default instrument at 35% zoom. **Fit graph** improved readability. The original dependency inspector showed zero downstream links for a vehicle map driving an instrument filter. The socket cable was present and the audio parameter did respond. Use **Explain** to inspect cross-runtime paths. The updated editor fits the graph automatically on first opening and follows outgoing instrument connections in the dependency inspector.

## Build, hear and revise

The [operator-path test](construction.cjs) used the normal interface from an empty instrument with no imported graph. Its [graph and measurement record](construction.json) includes the interaction sequence. [Inspect the built graph](built.jpg).

1. In **Instruments**, choose **New instrument** and **Start empty**. Add **Throttle**, **Multimode filter**, **Manual trigger**, **Modal resonator** and **Patch output**. Choose the ordinary vehicle throttle. Use **Fit graph**.
2. Select the throttle output and filter cutoff input. Check the input and output ranges, then apply the mapping. Connect the manual event to the resonator trigger, the resonator audio to the filter and the filter to Patch output. Select Map Range to inspect its result.
3. Return to Cockpit, start the demo engine, audition at idle and audition again while holding W. Stop the engine. Save an instrument copy on the device. Start empty again, open that copy, select Map Range and change **Upper endpoint default** to 3,200 Hz. Choose **Apply operation**.

The initial construction run passed with 49 recorded actions, including clearing the graph to prove restoration. It measured the actual Web Audio filter at 180 and 6,000 Hz, and the instrument bus peaks reached 0.09065 and 0.10318. The pitch source was a modal resonator. The engine recording was a generated demo. The serialized graph comparison checked Studio IDs and port connections plus the vehicle operator ID, kind and upper bound. It also confirmed the revised bound after reload. The first pointer-driven attempt built the graph but timed out after ten seconds waiting for engine startup. The successful retry activated buttons with Enter, allowed 35 seconds for startup and enabled browser autoplay. The initial run used APEX_FILTER_HIGH=6000. The final build reran all 49 actions using the default 200–8,000 Hz lesson range. The Web Audio filter reached 200 Hz at idle and 8,000 Hz under W. Peaks were 0.12103 and 0.07617. The dependency inspector also showed both downstream connections. The JSON records this final run and the accompanying screenshot.

## What still needs observation

Use the trial sheet to separate finding a preset from independently making an instrument. The first observer records the first audible change, save, reload and revision separately. Repeat with an independent operator in the opposite order. Use separate profiles, the same audio device, and the same recordings for both versions. The sheet records raw observations locally and downloads JSON. The seven optional questions load the actual Custom Maqam graph and follow its cable IDs. The mathematical checks run APEX operations on isolated values. The final interval problem tests a small numerical relationship. Arbitrary graph construction requires a separate operator trial. The browser test accepted seven correct answers, rejected seven incorrect answers and read back one test-only observer download.

Additional tasks for the observer include changing a tuning degree, exposing a group parameter, tracing gain, recovering a missing file, restoring an earlier state and identifying a sound source. A successful automated fixture load alone gives no evidence that an operator would find these actions. A [recovery check](../recovery.json) reconnected two generated files one at a time, restored roots 60 and 72, triggered the second sample and confirmed the missing-file message on reopening the session. Resource recovery still needs original recordings and operator observation. No control should be retired on this evidence.

## Scale and resource limits

The [scale run](scale.json) uses the actual shared Studio model, editor and Web Audio engine in Stage 07. A test-only closure exposes Studio and its native canvas. The normal compiler enforces 48 primitive nodes and 120 links. The Custom Maqam group contains 24 members. Two independent copies plus their common output request 49 nodes, and the stock validator rejects them. Sharing one manual trigger between the groups fits exactly. The two tables and their tonic settings remain separate. Their tonic constants are 220 Hz and 330 Hz. The nested variant wraps both groups in another group while preserving both outputs. Separate filter tests use multiple Workshop sample voices and independent processing paths.

The compiler figure is a median of seven preparations. Restore plus refresh is one measurement. Render is a median of three canvas refreshes with forced geometry reads. It excludes compositor and display delay. Control figures use 25 batches of four passes over the selected pitch values. Repeated reads share a snapshot, so these timings do not bound the cost of continuously changing telemetry. Monitor time is a median of nine Studio UI updates with a live meter. The audio test fires the ordinary manual trigger and samples the output meter eight times at approximately 20 ms intervals. Voice counts refer to active Studio voices immediately after dispatch. Processor entries count runtime graph entries, distinct from the number of underlying Web Audio nodes. Session heap and DOM counts after voice stop and garbage collection include application, caches and previous activity. Serialized UTF-8 bytes measure the portable graph alone. Neither measure covers native DSP buffers or device memory.

| Workload | Cards / nodes / groups | Links | DSP entries / voices | Compile ms | Restore ms | Render ms | UI ms | JS MiB | Peak |
|---|---|---:|---|---:|---:|---:|---:|---:|---:|
| short | 2 / 25 / 1 | 28 | 2 / 1 | 1.00 | 25.80 | 56.00 | 0.00 | 6.7 | 0.00156 |
| medium | 2 / 25 / 1 | 28 | 2 / 1 | 0.90 | 27.50 | 55.50 | 0.00 | 7.5 | 0.00021 |
| long | 2 / 25 / 1 | 28 | 2 / 1 | 0.90 | 81.10 | 93.40 | 0.00 | 7.1 | 0.00020 |
| shared-trigger | 3 / 48 / 2 | 56 | 3 / 2 | 7.80 | 67.10 | 80.80 | 0.10 | 8.2 | 0.00015 |
| nested | 2 / 48 / 3 | 56 | 3 / 2 | 6.30 | 191.00 | 66.90 | 0.10 | 8.2 | 0.00098 |
| filters | 18 / 18 / 0 | 20 | 17 / 4 | 0.30 | 147.60 | 102.90 | 0.00 | 7.3 | 0.00000 |
| dense-filters | 47 / 47 / 0 | 50 | 46 / 5 | 0.40 | 93.00 | 147.10 | 0.10 | 8.0 | 0.00000 |

Short, medium and long use 4, 32 and 128 tuning degrees respectively. The paired graphs use two 8-degree tables. The parallel tests cascade 3 filters on each of 4 voices and 8 filters on each of 5 voices. Both filter fixtures registered active voices and returned zero meter peaks during the observation. The short meter readings alone left audio delivery unresolved. Observed zeros in control-read medians and some UI medians reflect coarse timer resolution. Prepared and ordinary reads agreed numerically. Measurements were collected during other cloud browser tests, so use them for workload characterization only.

A [second run](scale-repeat.json) followed the initial meter test with a 32,768-sample analyser on the Studio bus. The first attempt to attach before the first strike failed because audio had yet to initialize. The corrected run attached immediately after dispatch and sampled the longer window during the same eight polls. The four-voice bus reached 0.05654. The five-voice cascade measured only 0.00000481 (about −106 dBFS) with a zero display peak. Count this dense case as practically silent in the observed interval. Filter attenuation, attack timing and polling remain confounded. No change to gain, filtering or limits was made to improve this result. Use APEX_SCALE_OUTPUT=scale-repeat.json for a repeat with the additional analyser.

Keep execution limits explicit even when groups reduce visible card count. These short workloads provide no sustained overload margin for higher polyphony, additional live graphs or expensive effects. The 49th primitive should remain subject to validation pending a wider real-time trial. Sharing an event is an option only when both instruments should play together.

## Reproduce

Serve the repository root on loopback, with Node, Playwright and Chromium available. Run the following from this review directory with the server in a separate terminal. Set APEX_ROOT to the laboratory URL ending in a slash for another server and CHROMIUM_PATH for another executable. The scripts write their results here. Use a quiet machine for timings.

```sh
python3 -m http.server 4516 --bind 127.0.0.1 --directory ../../../..
```

```sh
node usability.cjs
node construction.cjs
node scale.cjs
node learning.cjs
```
