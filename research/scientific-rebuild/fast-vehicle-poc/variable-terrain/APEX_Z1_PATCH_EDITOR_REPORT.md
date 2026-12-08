# ElectroBayan z1 manual Patch Editor

Open [ElectroBayan z1](engine-sim-recorded-v9-electrobayan-z1-unified-library.html) from the repository's HTTP server. Choose **Explore without samples** and click **Patch**. Press **Shift+A**, search for **Constant**, and add it. Click its title, press **A**, **M**, **X**, then **Ctrl/Cmd+Z**. Undo brings back the muted operator.

The starting revision was [V24](engine-sim-recorded-v9-electrobayan-v24-unified-library.html) at `d0f1df28cac1cfb6ca4a9c6d89a87f6e33f4c0ed` on `feature/electrobayan-v15-dg-r4`. The name `z1` appears in the entry filename, browser title, cockpit, Patch Editor, and saved preset metadata. The Cloud proxy returned HTTP 403 for the GitHub Pages root and both revision paths, so the Pages revision could not be determined. The local HTTP response showed the expected title and entry path for each build.

## Reproduced failure

The straight cockpit-to-editor sequence passed on the V24 branch head. It failed after these additional steps on the actual V24 HTTP page:

1. Undo a deletion to restore the muted Constant.
2. Press **Shift+A**, type a search query, then click the Constant's title while Add is still open.
3. Press **M**, then **X**. The Constant stays muted and remains on the canvas.

The canvas owned keyboard focus and the Constant was highlighted. V24 still had its Add panel open, and its keyboard handler skipped edit commands whenever Add was visible. In z1, clicking another editor target dismisses Add after the pointer action. A shortcut invoked outside Add can also dismiss it and proceed. The same sequence on the z1 HTTP page unmuted and deleted the Constant. The browser regression also commits numbers with Enter, checks native search input, and exercises the editor after zooming, clicking the toolbar, selecting a cable, arming an output, and cancelling a drag. Closing Patch returned **A** to the clutch and **W** to the throttle.

Click-to-connect is cancelled before an unrelated editor command. Escape releases a live pointer gesture and leaves the canvas ready for the next edit. An invalid drop reports the blocker, such as an occupied input, and preserves the existing cables. Selection stays tied to the visible card or cable. Graph Undo and Redo also restore pins, including an explicit pin or unpin. The inspector shows a control's saved manual and driven values. Math inspectors show the formula, live or manual operands, and output, while cable rows identify each source and receiving operand.

## Shortcut and gesture checks

| Binding | Action verified | Visible alternative |
| --- | --- | --- |
| A, Alt+A, B, Shift-click title | Select all, clear, box-select, toggle a card | Selection actions |
| Shift+A | Open searchable Add for operators, controls, and telemetry | Search and add |
| X, M, Shift+D | Delete, mute or unmute, duplicate operators and their internal wiring | Selection actions, cable and node inspectors |
| Home, Numpad decimal | Fit the graph, frame the selected card or cable | Fit graph, Frame selection |
| Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Escape | Undo, redo, cancel the active operation | Undo, Redo, Cancel action |
| Alt+S, Shift+W | Swap the A/B feeds, open Node Wrangler | Swap inputs, Node Wrangler |
| Ctrl+Shift-click an output | Pin the source trace; read its name, value, and unit | Preview selected |
| Ctrl+Shift+numpad arithmetic | Combine two selected outputs through an explicit math node | Choose Operation, then Combine A and B |
| Backslash, Shift+Alt+D, Alt+X | Open bulk connect, detach outgoing cables, review unused operators before deletion | Node Wrangler |
| Ctrl+right-drag, Alt+right-drag, Shift+Alt+right-drag | Cut cables, lazy-connect, lazy-connect with operand choice | Remove cable, socket clicks, Control library |
| Drag an operator title onto a cable | Insert the operator on an existing connection | Reconnect through free sockets |

Automatic layout continues to place cards. Free placement with **G** remains deferred. The tests ran in Linux Chromium 156 with GPU acceleration and WebGL disabled. Chromium received Ctrl and Meta history shortcuts, but physical Chrome on macOS and OS interception of modified clicks or numpad chords were outside the available environment.

## Graph and audio evidence

- **Browser interactions:** The focused regression starts at the cockpit with real pointer and keyboard events. The inherited pointer and Wrangler suites cover wire clicks and drags, cuts, insertion, invalid drops, cancel and recovery, long cables in a scrolled compact viewport, mute and manual fallback, and history. RPM maps explicitly to Distance. Physical vehicle speed maps from m/s to Dispatcher playback factor, and the Rate of Change node adopts m/s as its input and m/s² as its output.
- **Validation and compatibility:** Direct graph checks reject self-links, cycles, duplicates, occupied sockets, unsupported destinations, and unit mismatches. They check subtraction and division operand order and signed versus magnitude rates. The browser reloads a saved patch, migrates old offset/unit links, and imports a preset actually generated and kept in V24. The imported settings, graph, and vehicle match the saved take.
- **Registry and consumers:** z1 verified **195 outputs** (187 controls and 8 telemetry signals), **181 driven inputs**, and **28 operator sockets**. Six controls are source-only. All socket probes and named consumer traces matched the existing [V24 port ledger](apex-v24-port-ledger.csv), including event-sampled gear, startup, rail, and dispatcher paths. The embedded R4 lab retains 18 independent knobs. With fixture audio, the Dispatcher used the patched playback rates of **0.875×** and **1.125×** at announcement start. The Bayan mixer test raised gain from **0.25** to **0.75**, with measured RMS changing from **0.01416** to **0.04238**.

## Scope and retained routes

z1 removes the Patch and Character randomizers, their seed controls, scoring, candidate history, preview and keep controls, and the seeded comparison route. The authored patch recipes, global presets, session recovery, and Undo remain available. The engine, transmission, clutch and brake controls, continuous driving cockpit, dashboards, startup sequence, library loader, radio and rail panels, spectral tools, and embedded D/G lab are carried forward. The independent upshift comparison, clip auditions, and playback variation are available. The separate terrain, steering, 3D inspection, and tire-observatory experiments retain their existing routes. Earlier ElectroBayan HTML files remain playable from their original paths.

From this directory, set `APEX_VERSION=z1` and run `node apex-z1-editor.test.cjs`, `node apex-patch-interaction.cjs`, `node apex-v22-wrangler.test.cjs`, and `node apex-patch-audit.cjs`. Set `AUDIT_JSON` to collect the full registry and audio probes. The APEX workflow also runs the predecessor regressions, with Character and randomizer checks on the revisions that include them.
