# ElectroBayan V24 Patch Editor update

The starting revision was V24 at `a71e87b` on `feature/electrobayan-v15-dg-r4`. The build under review identifies itself as **ElectroBayan V24 — Patch Editor update** in the browser title and **Patch Editor · V24 update** inside the instrument. The other playable HTML revisions remain available. The canonical GitHub Pages host returned HTTP 403 from the Cloud proxy for the site root and both the V23 and V24 routes. The served Pages revision could not be determined.

## Reproduction and repair

On the starting build in Chromium, open the normal instrument, choose **Explore without samples**, and click **Patch**. Shift+A opens search immediately. Add a **Constant**, click its title, and press M to mute it. In the Inspector, type **35** in its value field and press **Enter**. The field commits, but the active element becomes `BODY`. M and X then leave the highlighted Constant untouched because those keys never reach the editor. Clicking its title again makes X work, and Undo restores it. The failure was reproduced on the actual HTTP page without forcing canvas focus.

Enter now returns focus to the canvas after committing an inspector or inline operand number. Native typing, number navigation, select menus, and field undo stay with their controls. The editor consumes cockpit keys whenever focus is inside it. A deliberate click back into the cockpit restores the cockpit bindings. Opening Patch, clicking a title, clicking a cable, and completing a map retain an editor keyboard target.

The editor keeps a single actionable selection. An inspected cable is separate from the highlighted set of cards. An ordinary edit cancels a click-armed cable first. During a pointer gesture, complete it or cancel it with Escape. Escape also clears pending box selection and search before closing the editor. Maps return to the canvas after confirmation or dismissal. SVG cable hit targets now keep their identity across redraws. Graph-only Undo and Redo restore the patch and pinned cards directly, avoiding a replay of the cockpit and audio settings.

**Search and add**, **Cancel action**, and **Selection actions** provide mouse alternatives. The Inspector labels a control's saved manual and effective values separately. A selected cable shows its live source value, its receiving operand, or a muted state. The input and output symbols retain their original form, with unit labels and armed, compatibility, count, and mute cues.

## Shortcut table

| Action | Binding |
| --- | --- |
| Select all / clear selection / box-select | A / Alt+A / B |
| Search operators and controls | Shift+A |
| Remove / toggle mute / duplicate operators | X / M / Shift+D |
| Fit graph / frame selection | Home / Numpad decimal |
| Undo / redo | Ctrl or Cmd+Z / Ctrl or Cmd+Shift+Z |
| Cancel | Escape, or Cancel action |
| Swap operands / toggle Node Wrangler | Alt+S / Shift+W |
| Bulk connection / detach outputs / review unused | Backslash opens bulk connect / Shift+Alt+D / Alt+X |
| Pin signal preview | Ctrl+Shift-click an output, or Preview selected |
| Merge percentage signals | Ctrl+Shift+numpad multiply, add, subtract, or divide |
| Connect / cut / insert | Click output then input, drag between sockets, Ctrl+right-drag across cables, or drag an operator title onto a cable |
| Quick connect by cards | Alt+right-drag to a card, with Shift to choose the operand |

The **Selection actions** menu offers Frame selection for keyboards without a numpad. The Wrangler offers merge, bulk connection, swap, detach, review, and preview buttons. Click a cable and use its Inspector actions when right-drag gestures are intercepted. Chromium on Linux exercised both Ctrl and Meta history bindings. Physical Chrome/macOS key delivery, macOS pointer conventions, and operating-system shortcut conflicts were outside the available environment.

## Registry and consumer evidence

The running V24 registry exposed **195 outputs** (187 controls and 8 telemetry signals), **181 control inputs**, and **28 operator sockets**. Six control outputs are intentionally source-only. The embedded R4 laboratory displayed 18 knobs with no Patch Editor ports. The attached [port ledger](apex-v24-port-ledger.csv) records the observed consumer or class for each registry output.

The instrumented audit varied each control and telemetry output, checked delivery through the graph, and observed all 181 driven values at named consumers. It checked subtraction, division, signed and magnitude Rate of Change, and reset across a discontinuity. Some controls are sampled by events. Examples include dispatcher playback rate and timing at an announcement, gear-click settings at gear selection, and the rail ignition delays when planning startup. These checks live at the consumer boundary. They cover routes and values without asserting the acoustics of a full sample library.

The browser interaction audit separately exercises socket/cable pointer actions, RPM to distance, normalized speed to dispatcher playback, occupied and invalid graph edges, cancellation, scrolling, preset reload, and legacy offset/unit migration. The focused V24 regression begins at the cockpit and includes the Enter regression, cable inspection and removal, and physical speed to dispatcher and Rate of Change unit checks. The audio audit measured the Bayan mixer with a controlled tone. A gain change from 0.25 to 0.75 moved measured RMS from about 0.0142 to 0.0423. The dispatcher fixture checks the next triggered clip's actual playback rate.

## Run the checks

From this directory, set `APEX_VERSION=24` and `CHROMIUM_PATH` to your Chromium executable. Run `node apex-v24-editor.test.cjs`, `node apex-patch-interaction.cjs`, and `node apex-patch-audit.cjs`. Set `AUDIT_JSON` for an expanded registry dump. The targeted regressions are also selected by the APEX CI workflow.

## Results on this build

The focused editor sequence passed in Chromium 156 on Linux. The broader pointer suite passed with WebGL and GPU acceleration disabled after the default browser run timed out while reloading the page late in the suite. The port and audio-consumer audit, workspace and Wrangler suites, Character audition, V24 behavior and offline audio tests, historical randomizer regressions, startup and signal-path fixtures, and all 20 terrain tests passed.
