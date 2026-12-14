# Instruments and projects

Open [Instruments](../../stage-08/?view=instruments). Search by name or choose Learn, Gallery, Demos or Mine. The browser reads the actual factory collections. It lists Living resonance and Living Mechanical Resonance separately because the latter includes a group with multiple physical controls. Torque bell and Breathing glass are in Demos. Learn contains the Maqam family. Open takes you to Cockpit. Edit graph takes you to the same instrument in the editor. A graph replacement is undoable. Preview uses the native Studio audio path temporarily and stops existing notes. Closing restores the patch and listening mode. Auditioning a vehicle tap requires a running source. A copy with linked vehicle math requires Open and Undo.

## Try the examples

Use **Guided edit** in Learn for live readings and inspector shortcuts. Use **Help → Guided constructions → Build a throttle filter from scratch** for an empty graph. The lesson compares the current computed cutoff with the reference at the observed throttle. A single match does not prove the complete curve. Test idle, partial and wide throttle. For vehicle motion start the engine, then use W or drag the throttle pad in Cockpit. Audition a plate before moving the throttle. The RPM and Maqam voices read pitch on each strike.

| Editable instrument | Relationship | Source graph |
|---|---|---|
| [Filter](../../stage-08/?instrument=filter) | Pedal fraction × 7,800 + 200 Hz driving a low-pass filter | [JSON](../../stage-08/instruments/examples/filter.json) |
| [Pitch](../../stage-08/?instrument=pitch) | 0–12 semitones on the live resonator | [JSON](../../stage-08/instruments/examples/pitch.json) |
| [RPM harmonic](../../stage-08/?instrument=rpm) | One cycle per revolution, multiplied by order 12, floored at 55 Hz, then expressed in semitones from 440 Hz. Strike pitch clamps to ±36 semitones. | [JSON](../../stage-08/instruments/examples/rpm.json) |
| [Conditional](../../stage-08/?instrument=condition) | RPM below 2,000 and throttle above 80% selects 6,500 Hz. Otherwise 640 Hz. | [JSON](../../stage-08/instruments/examples/condition.json) |
| [Recorded blip](../../stage-08/?instrument=blip) | Select generated fixture explicitly or supply compatible engine audio. Enable the graph, then tap W at idle. Use Edit graph and Export graph in Classic. | [Historical graph](../../stage-07-phase-iv/blip-factory.json) |
| [Custom](../../stage-08/?instrument=custom) · [Rast](../../stage-08/?instrument=rast) · [Hijaz](../../stage-08/?instrument=hijaz) | With engine tracking off, pitch = tonic × 2^(cents/1,200). Change the table and tonic in the group. | [Custom table graph](../../stage-07-phase-iv/examples/maqam-custom.json) |
| [Twin filter groups](../../stage-08/?instrument=group) | Two independently editable voices expose decay and upper cutoff on Main. | [JSON](../../stage-08/instruments/examples/group.json) |
| [Nearest rod](../../stage-08/?instrument=rods) | Map pedal position to −3…8 m. The smallest absolute distance selects a pitch and a linearly attenuated gain. | [JSON](../../stage-08/instruments/examples/rods.json) |
| [Harmonics](../../stage-08/?instrument=harmonics) | Eight indexed partials, one selected generated audition voice. The inverse-power reduction is available separately. | [JSON](../../stage-08/instruments/examples/harmonics.json) |

## What travels in a file

| User operation | Authority and scope |
|---|---|
| Save → Instrument | Native Studio graph with nodes, links, group exposures, bank metadata, embedded score and mechanism settings when present. If a cable depends on a custom vehicle math node the file pairs the Studio patch with the full WIRE19 graph in an instrument_version 1 envelope. Opening this pair replaces both graphs. |
| Save → Entire project | Native presetSnapshot, version electrobayan-v17. Includes vehicle configuration, settings, tuning, analysis settings, both graphs and a reference list for assigned resources. Open calls presetImport and displays migration notes. Running engine state, MIDI transport position, recordings, transient voices, undo history and the separately saved blip are outside this file. |
| Save on this device / Download JSON | Local copies are appended under apex.stage08.files.v1. Open and Mine list local copies. Duplicate saves an independent named copy. Download gives a portable JSON file. Session recovery is separate in APEX_STAGE_VIII_STUDIO_SESSION. |
| Older global presets and compositions | v13, v14 and v17 use the host preset translator. Historical Export composition can contain an entire global preset. Review the replacement scope. Missing fields can retain the current setting or use a legacy default. |
| WIRE19 | The native loader accepts versions 1–3, including old raw numeric links. Opening standalone vehicle routing validates the current instrument against the proposed graph before replacement. |
| Studio and demos | Native compile accepts graph versions 3–7 and normalizes according to represented features. Historical Stage II event patches use the existing migrate adapter. Factory instruments, demos and learning examples load through the same graph owner. Existing vehicle routes persist when opening a standalone Studio patch. |
| Group | Select the card → Reusable group library → Save group to library. Instantiate saved group copies internal wiring and allocates new IDs. For portable groups use Export group, then Load group under Graph tools. Connect external ports after insertion. The existing origin-local apex.stage07.groups.v1 store is shared. |
| Blip | Separate timestamped evaluator and editor. Stage 08 uses apex.stage08.blipGraph.v1. Open recognizes its historical JSON and passes it through the specialist importer. Export edits before replacing. |
| Resource | Local audio and MIDI must be loaded separately. Reconnect missing sources in Library or the editor’s bank tools. File names and root notes are references. Generated Workshop bronze and the generated blip fixture do not establish original recording equivalence. |
| Preferences | Panel preferences, pinned controls and workflow questionnaires are local to the browser or session, outside the project graph. |

## Verification

Serve the repository root on port 4514. Use Node with Playwright and Chromium. Override CHROMIUM_PATH or APEX_ROOT as needed. Run the scripts individually.

- [verify.cjs](verify.cjs) operates browser controls, samples the Studio bus, clears the instrument and compares the reopened normalized graph to its saved state. [Results](results.json)
- [edit.cjs](edit.cjs) exercises table, tonic and group controls. [Edits](edits.json)
- [compatibility.cjs](compatibility.cjs) opens representative historical schemas and exercises blip import. [Results](compatibility.json)
- [examples.cjs](examples.cjs) constructs the new factory files using the existing validators. These are authored presets. The tests do not prove every example can be built unaided from an empty canvas. The first-use study covers the separate hand-built filter path.

An early run was blocked by a missing work-in-progress workspace module. Another caught duplicate preview controls when two catalog selections resolved concurrently. The latest request now supersedes older selections. The first specialist import restored data but left the patch dialog over the editor. The importer now closes it first.

### Recorded checks

Chromium compiled all 27 Gallery and Demo patches. The ten Studio learning graphs each produced nonzero PCM on the Studio bus and all ten matched their normalized saved graph after clearing and reopening. The largest observed absolute peaks per example ranged from 0.01189 to 0.08551. These measurements cover a brief generated or synthesized audition at the instrument bus. Device output and original library playback require separate checks.

The custom tuning lesson changed row 2 from 117 to 300 cents and the tonic from 220 to 240 Hz. The calculated pitch went from 235.382 to 261.626 to 285.410 Hz. The final pitch survived a save, switch to Twin filter groups and reload. Editing the first ceiling and the second decay via Cockpit preserved the two other controls. The historical blip graph imported through Open and a keyboard gesture scheduled a single generated slice with a pre-effects peak of 0.174.

The v13 fixture translated an older contribution selector while preserving master 0.42. The v2 raw link kept its numeric transfer. The v4 missing-bank fixture retained two recording references in a project round trip. In compatibility.json, project.intact lists differing fields, so an empty array means all checked fields matched. Missing and partially assigned recordings still require operator review. A historical file without recoverable metadata cannot restore missing samples, and full original-bank playback was outside this check.

[Keyboard drive](drive.cjs) captured [36 animation-frame observations](drive.json) across five instruments with the generated engine running. Computed control outputs matched the reference equations on every sampled frame. The conditional filter switched from 640 to 6,500 Hz, nearest rod changed from index 0 to 4, the RPM harmonic ranged from 268.61 to 721.43 Hz, live pitch reached 10.70 semitones and the mapped filter ranged from 200 to 7,154.73 Hz. This short run checks the response to sampled input. It provides limited temporal resolution and excludes unobserved full-scale endpoints.
