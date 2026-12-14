# Production interface integration

Open [the native production projection](../stage-07/index.html?phase4=workspace) and choose **Explore without samples**. This enters the optional workspace panel after the native welcome screen. In Classic, **Workspaces** opens the same panel. Both presentations share the same running instance. The panel reads the current host RPM, gear, raw and simulated throttle, listener geometry, master, Primary Bayan, Studio voice count, library readiness, and the existing analyser's latest data. If a renderer, AudioContext, voice count or analysis frame is unavailable, the panel reports that explicitly. Freeze holds a local observation while production continues to run.

## Production Finder

Open **Find controls** or press Ctrl+K / Command+K from Classic or Studio. Search accepts names, aliases, IDs and filters such as `type:parameter`, `unit:Hz`, `owner:session`, `status:missing`, `status:clamped`, `connected:false` and `group:Maqam`. The live result list includes mounted host settings, native graph components, cables, groups, operations, exposed group controls, factory instruments, sample bank references, resource status, units and workspaces.

Selecting a result only changes Finder selection. **Locate** reveals and focuses the native item. It can open the owning native workspace or disclosure. A setting gated by an unavailable native dialog or host mode stays gated. **Inspect ownership** opens the Phase III inspector for a registered stock control. The dependency view shows upstream and downstream edges. **Execute** appears as a separate button for reviewed commands. Finding Engine power never starts or stops it. The same contextual key route works while Studio has focus. The Finder releases held driving inputs through the host and captures corresponding raw release transitions. It leaves an unrelated modal open and returns focus when dismissed. Search text stays out of session presets. The Finder emits optional local action milestones with duration, without carrying the query text.

## Application API

`ApexApplication.version` is **1**. It provides the following observation calls. Graph and workspace locators explicitly change UI context. Reviewed command execution is a separate method.

| Area | Calls |
|---|---|
| Navigation | `navigation.current()`, `navigation.open(workspace)` |
| Parameters | `parameters.list()`, `parameters.inspect(id)` |
| Graph | `graph.list()`, `graph.locateNode(id)`, `graph.trace(id)` |
| Session | `session.getActiveInstrument()`, `session.snapshot()` |
| Library | `library.getReadiness()` |
| Monitoring | `monitoring.getState()` |
| Finder | `search.query(text)`, `search.open(text)` |
| Reviewed authoring commands | `commands.execute(id)` |

The live parameter list uses native settings, the WIRE19 registry and promoted group bindings. Graph nodes, cables and commands live in distinct records. Stock base and effective values come from the host owners. Audio readback is exposed for the supported Phase III consumers. An unknown dimension or application value remains unset. The unloaded test exposed 443 live host settings. This is a count of distinct returned IDs at that sampled state. Generic mounted settings have verified presentation and owner but may lack a measured computation path. Directory assignment detail, decoded bank availability, engine startup readiness and live contribution are separate facts. Engine readiness verifies the current recorded base and startup trim. A decoded optional recording does not imply an active voice using it. Embedded child values remain owned by that renderer.

## Draft and monitoring state

The current production patch, historical preset and audio voices remain session state. The prototype stages one unmodulated live Studio field outside the graph. In the Workspaces panel open **Draft one live instrument field**. Activate Studio audio and start a sounding patch before selecting Audition. An audition uses Studio's existing transient macro read. Discard restores the previous read, and Apply commits the validated field by native Studio mutation and history. Closing or navigating away discards the preview. A draft refuses application after graph replacement. Draft values and frozen monitor snapshots are local to this interaction and never enter stored presets. This proof is a single live-field variation, with native Save Preset after Apply. Full graph draft audition across independent execution plans remains open.

## Existing ownership findings

The unloaded native test measured Primary Bayan base/effective **0.35**, Right-hand level **0.50**, Right-hand imprint **0.00**, and Right-hand sympathetic resonance **0.65**. Selecting combined coupling and setting amplitude to **0.40** yielded **0.20** each for imprint and resonance. Primary and right level stayed fixed. No bank or audible contribution was inferred from these numeric readouts.

Browser inspection found the six embedded R4 controls preserved. Open is available and delegates to the parent library when present. Start and Stop are hidden and disabled in the integrated child. RPM and operating state are visible and disabled. The parent retains simulation authority and sends them through `APEX_R4_LINK.sync`. The child volume remains editable and separate from host Master. The DG carrier pack was unavailable in the test, leaving its audible gain relationship unverified. The child limiter remained disabled. The production base URL also resolved `apex-radio.js` to the existing variable-terrain asset. An extra copy was unnecessary.

[Measured native ownership and dependency resolution](interface-ownership-results.json)

## Verification

Run `node interface.test.cjs` with Playwright and Chromium installed and the repository root served on port 3994. Set `PHASE4_HOST` to an alternate origin. The test uses one native page at each requested viewport and an in-memory inspection adapter for the existing host. It checks actual focus, state, key release, modal isolation, navigation, single-field audition and native undo. It does not model playback based on UI status text or introduce a second production instance.

The short native draft run observed one generated resonator voice at launch. During the subsequent modal interaction its tail ended. The actual GainNode scheduled **0.28** during preview while the saved field remained **0.72**. Discard rescheduled **0.72**, Apply saved **0.43**, and native Undo restored **0.72**. The instantaneous GainNode read immediately after scheduling remained approximately **0.72**. These are target and ownership measurements. They do not establish an audible A/B comparison of a sustained voice.

[Interaction and draft evidence](interface-results.json) · [Finder layout and focus at all four requested sizes](interface-layout-results.json)
