# Which APEX should I use?

**Open [Stage 08](../stage-08/) for everyday construction and playing.** It is the intended successor. The [Stage 07 reference](../stage-07/) stays accessible for comparison and work that depends on the previous interface. The existing default deployment entry still points to its original application.

## First sound

1. Open the [throttle filter](../stage-08/?instrument=filter). Select **Cockpit** and **Start demo engine**. The demo uses a generated engine recording. Wait for RUNNING.
2. Choose **Patch only** under Listen if you want to isolate the instrument. Click **Audition** to strike the plate. Hold **W** during the tail, then release it. Alternatively, hold the throttle pad and drag horizontally. The plate should brighten as the filter opens. At 0%, 50% and 100% actual throttle, the target is 200, 4,100 and 8,000 Hz. The physical pedal request precedes the simulated opening.
3. Switch to **Node Editor**. Select Map Range to inspect its settings, or select a cable for its reading. Change the upper endpoint to 3,200 Hz, apply and listen again. **Undo** restores the previous edit. Under **Listen**, return to **Cockpit + instruments** to hear both paths.

## Building independently

**Create an instrument** under [Instruments](../stage-08/?view=instruments) → **New instrument → Start empty**. For the first guided build use **Help → Guided constructions → Build a throttle filter from scratch**. Opening the empty instrument replaces the active instrument graph. Save an instrument or project first for a permanent copy.

**Build the filter** by adding Throttle, Multimode filter, Manual trigger, Modal resonator and Patch output. Choose Low-pass. Drag Throttle to Cutoff, review input 0–1 and output 200–8,000 Hz and apply. Connect Manual trigger to the resonator trigger. Connect resonator audio to filter audio, then filter audio to Patch output. Use Fit graph to find the outputs. To work in the opposite direction, drag a free input into empty space, or use Shift+Enter on a focused socket. The example uses an eight-second plate. A shorter bell tail is also usable.

**Find Maqam** under Instruments → Learn. [Rast](../stage-08/?instrument=rast), [Hijaz](../stage-08/?instrument=hijaz) and [Custom tuning](../stage-08/?instrument=custom) open directly. Choose Guided edit in the browser to jump to the degree table, tonic or index. The custom lesson's 300-cent degree at 240 Hz gives a target near 285.41 Hz. These editable instruments cover tuning and sampled excitation. The full older musical systems remain in Classic.

**Reuse a group** by selecting its card and expanding Reusable group library. Choose Save group to library and Instantiate saved group. For an exported group use Graph tools → Load group. Connect its ports and expose parameters on Main for Cockpit. The [twin groups](../stage-08/?instrument=group) demonstrate independent edits. Members count against the 48-node execution limit even when collapsed.

**Save and reopen** with the persistent Save and Open buttons. Choose Instrument for a reusable graph. A custom vehicle math dependency carries the vehicle graph with it. Choose Entire project for both main graphs, vehicle configuration, tuning, analysis, mix and resource references. Select Save on this device or Download JSON. Open accepts local copies and supported JSON. Files, MIDI playback position, running voices, preferences and the specialist blip graph have separate lifetimes. Reconnect local recordings in Library. Export blip edits in the blip editor.

## What is making sound?

**Cockpit** shows the listening mode, active instrument, engine state, voice count, sample or voice names where available and a live mix monitor. A running voice can still be muted or have zero gain. Check the meters and Listen selection. **Mixer** lists actual incoming cables and controls, including gain, pan and wet balance when those nodes exist. Inspect opens the native ownership view for supported host parameters. Use the pin buttons to bring chosen controls to Cockpit.

**Node Editor → Explain** follows actual inputs, outputs, group exposures, mute flags and upstream dependencies. Node help in the creation menu describes default port contracts. A cable carrying a number can still be inactive, out of range, muted or connected to a setting sampled only at the next trigger. Check that the voice has an event, audio reaches Patch output and required recordings are loaded.

**Analysis** measures the chosen bus. Freeze keeps a view, Pause stops new view samples, Hold reference overlays an amber spectrum, and the marker reads a frequency bin. The combined mix is upstream of output dynamics. Choose Final mix to observe the post-processing output. Advanced spatial editing, MIDI and bank authoring, full spectral tools, the recorded-blip editor, historical transport, rail and specialized synthesis controls still use **Classic**. These tools retain the session while open.

## Why the original cable failed

There are **three production graph evaluators**. Vehicle controls and instruments share the Node Editor. A separate recorded-blip editor handles the third, timestamped evaluator. Most construction uses one canvas. The isolated feedback and reverse-publication experiments remain research tools.

Both throttle signals measure the same engine opening. Instrument-local values cannot flow directly into global operations. The old typed mapper also required a generic Proportion even when a signal meant Throttle opening. The new editor offers a corresponding vehicle source or an explicit declaration for a fresh map. Raw throttle demand is a separate pre-smoothing signal.

**Four of the original eight connections worked directly. All eight have now been completed in browser tests.** Across 276,581 tested port pairs the audit found 2,113 exact or convertible pairs blocked by the reverse direction. Stage 08 offers 15 equivalent source alternatives within that subset. Another 64,796 original refusals need more metadata or validation, including a quality-factor socket discrepancy. The editor now offers 125,300 paths, up from 82,531. The 42,769 additional offers include artistic remapping. These offers still need individual validation and listening. [Explore individual pairs](connectivity/)

## What remains

The [ledger](ledger/) tracks 459 historical adjustments. Individual evidence now covers 161. The additional 102 tests compare concrete scheduling targets and startup plans. Of those, 46 are stored coordinates operated through shared sliders. Duplicated search commands, label collisions and alternate controller views can be consolidated. No musical control or complete subsystem has enough evidence for retirement. The 298 remaining adjustments, original sample banks, ownership transitions and historical patch round trips need further evidence.

The first-use comparison shows less page scrolling and more canvas space at all four desktop sizes. Ten Studio examples produced instrument-bus audio and survived save, clear and reload. A separate empty-canvas task built, played and revised a filter using ordinary controls. Only that construction has a complete from-scratch operator-path test. Other examples were authored as native graph files, opened through Instruments, auditioned and tested at selected editing steps. An unfamiliar human has yet to attempt the [five-minute trial](review/trial.html). The [optional exercise](review/practice.html) is independent of instrument operation.

**Continuity verdict** is in the [two-run record](continuity/README.md). **Both ten-minute experiments failed the combined criterion.** The first rendered 87.29% of wall time during competing browser activity. The lower-load run rendered 99.47%, above the required 90%. It completed 227 of 227 transitions with 57 of 57 strikes, zero silent quanta and zero clipped samples. Ten windows failed the strict clock comparison even though consecutive reports showed zero net displacement. This does not demonstrate a device dropout. Both runs target the Stage 07 engine and workspace navigation. The Stage 08 workspace test is shorter. The repository lacks four optional recordings for the gear knob and sped-up layers. Requests for these return 404 in local playback. Cloud captures measure browser rendering and scheduling. Speaker output, hardware performance, subjective sound and the original private recordings remain unverified.

[Review portal](./) · [Application and research ZIP](APEX-Stage-08.zip) · [Graph tests](authoring/editor-results.json) · [File compatibility](instruments/compatibility.json) · [Workspace checks](workspaces.json) · [Extracted copy](extracted.json) · [File recovery](recovery.json)
