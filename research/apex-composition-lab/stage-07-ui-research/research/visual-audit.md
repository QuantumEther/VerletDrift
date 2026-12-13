# Visual audit · APEX Stage 07

## What the operator sees

I opened the deployed revision bffbe3e from its local source in Chromium at 1280 × 800, with a new session and an unloaded engine. I opened the Sound Library, dismissed the welcome screen, opened Acoustic Studio, selected Gallery and then Patch Studio. Dimensions below are rounded CSS pixels from bounding rectangles and computed styles. They describe this startup state at 100% zoom. Font metrics, status text and assets can change wrapping.

| Area | Measured or directly observed | Design implication |
| --- | --- | --- |
| Cockpit header | 1198 × 221. The engine lab, rail, acoustic editor, session, capture, sequencer and analysis actions all compete in four rows. | Reserve a stable, shallow navigation and transport area. Surface only current readiness and time-sensitive actions there. |
| Tachometer | Canvas at x 370, y 368, size 520 × 296. High-contrast moving needle, redline, central RPM and small gear indication. The direct gear grid starts at the lower left. | Preserve the arc, redline and numeric center as redundant encodings. Align the gear and pedal feedback spatially with the dial, including in neutral. |
| Cockpit inputs | Top edges of key throttle at y 802, clutch and brake at 813, master readout at 860, second gear readout at 913 and throttle at 950. Spectrum spans y 1841–2288. Body scroll height 3019. | Simultaneity is the constraint. Shrinking type cannot bridge this distance. Keep a working waterfall beside or directly below compact instrumentation. |
| Levels | Primary Bayan at the right shows 35% twice, separated from Master. Its pair of routing controls and dial take up several rows. The master value uses 9.5 px text. | Use one editable base value and a distinct effective reading only when driven. Show ownership and units. Reserve full routing detail for selection. |
| Sound Library | 740 × 720, 14 px base and 16 px corner radius. Master folder action 151 × 31 with 7 px radius. Readiness footer clearly identifies the required base recording. Different rows place “Missing” at different horizontal positions. | Keep readiness adjacent to Start. Align status and recovery actions vertically. Explicitly label required and optional rows to avoid a wall of equally urgent omissions. |
| Studio | Dialog 1252 × 772 occupies 94.4% of the viewport. The 13 px Add node button is 77 × 29 with 3 px corners. Canvas begins at y 328 after wrapped controls. | Drive, transport, library and graph tools all compete for vertical space. Preserve a minimal instrument strip and give editing its own contextual tools. |
| Gallery | The first three instruments show Play and Open patch. A second row is partly visible. A miniature topology distinguishes voice structure, while the top bar still describes the current composition. | Keep summaries and small route diagrams for comparison. Mark the audible, selected and edited objects separately. Keep activation separate from audition, especially with unsaved edits. |

Primary Bayan here means the visible host control `ebLevel`. The WIRE19 registry also names a V7 primary bus `eb7Primary`. Neither the visual resemblance nor a repeated word establishes common gain ownership. The above y coordinates describe distinct DOM controls. The canvas itself also shows a small gear indicator, so a cropped screen is not devoid of gear information.

## Why the screens feel separate

The host uses blue-black surfaces, amber outlines on many unrelated actions and a luminous central dial. Studio shifts to green-charcoal surfaces, peach-filled Play controls, smaller radii and compact typography. Stack these over the Sound Library's larger modal geometry and three different levels of visual emphasis appear to mean “primary”. Studio also has both Perform and Performance labels. Use descriptive names for the instrument playing surface and the resource monitor. Separate patch browsing from the recording library through object names in verbs, for example “Replace WAV” and “Activate patch”.

A 94% overlay with adjustable transparency would superimpose cable labels and animated traces on a moving dial. Neither contrast nor input ownership would be predictable. Keep graph and monitor surfaces opaque. A temporary press-and-hold peek could be evaluated for orientation with the editor paused visually and hit testing explicitly owned by one layer. Independent input dispatch or routing through transparent pixels should be excluded. A split view gives consistent targets, while an inspector dock can reclaim space when closed. Floating panels need snapping, keyboard access, restoration and an unobscured home for live status.

## Conventions worth carrying over

- Audio consoles keep the control stage, amount, meter and mute together. Identify where each strip sits relative to the master, spatial processing and voice envelope. A global solo must describe its scope.
- Engineering instruments keep source and scale markings adjacent to the plot. A freeze indicator and cursor time should stay on the plot, especially when live capture continues. Keep plot colors local to its legend.
- Modular editors distinguish sockets by shape and text. A selected connection should expose its source, units, adapter, destination, base and effective value. Keep cable contrast stable across bright and dark readings.
- A browser can preserve selection during comparison. The currently sounding patch needs its own stable line while the selection moves. Today's Gallery actions both load an instrument before switching views.

These are proposed conventions, not findings from a participant study. Test legibility under peripheral viewing, with color vision differences, under OS scaling and while holding drive keys. Check the smallest desktop first, then use extra width for signal history or inspection instead of enlarging the header.

## Source trail

- [Host tokens, gauge, pedal, master and drive layout](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L894)
- [Primary Bayan and V7 bus names](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L3346)
- [Sound Library dialog and sticky readiness footer](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07/index.html#L8118)
- [Inherited Studio surface and control styles](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-06/workspace.css#L1)
- [Gallery actions, layout and focus handling](https://github.com/QuantumEther/VerletDrift/blob/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-06/workspace.js#L56)
