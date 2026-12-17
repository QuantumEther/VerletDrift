# Stage 09 M4.4 · Smart Cable Groups

[Play the synthesizer](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-09/m42/)

## Operating guide

Select **ElectroBayan** in the Cockpit or patch overview. Click **Expand inline** in the inspector or **⊞** on the instrument. The patch stays editable around it. Choose **Inputs** to zoom to the left boundary or **Outputs** to inspect the right. **Fit all** gives context. **↶ View** goes back to the previous focus. Drag the background to pan and scroll to zoom.

- Click **Expression** on Group Input. Follow Pressure curve outside, or choose Multiply ratios to inspect the internal destination. The inspector lists dependencies, including the two register branches. **End trace** or Escape clears the highlight.
- **Pitch** comes from Firing frequency in Hz. **Transpose** and **Level** initially read 0 cents and 1 ratio from the local settings. Hollow and dashed paths show a publication without an external cable. **Mix** on Group Output shows Reed cabin and its parent destination. Select the corresponding parent cable and choose Trace to start from outside.
- Drag a header to move a processor, either interface card, or the whole enclosure. Double-click the instrument header or choose **Edit inside** for its dedicated workspace. The **Patch** breadcrumb returns to the parent. Use **Edit** on an interface card to publish, rename, reorder or hide a socket. Connected removals require confirmation.
- The enclosure’s **+ Node** adds a member. The parent toolbar adds to the patch. In the dedicated workspace, Add node creates a member. Drag between compatible sockets. Drag a cable to add a waypoint and select it to lock its route. Use **Routing → Frozen** to hold paths and **Layout Lock** to protect placement. Save downloads a version 5 project. Reopen through **Open** and relink local recordings in Library.
- Try **Open → Examples → Two Bayans · shared controllers**. Expand both, then adjust one local gain. For recorded playback use **Library → Load master folder** once with the extracted master. Start the engine, hold A, select 1, apply W and release A.

## Architecture and compatibility

Stage 09 stores each musical device once in graph.nodes. A signal edge is the tuple of source ID, output port, destination ID and inlet. Groups contain disjoint member IDs. A published socket has a stable local ID, direction, label, member ID and member port. The compiler validates those bindings and checks external edges against the interface. The engine consumes the original flat signal graph. The two movable cards and their dashed default relationships never enter the processing order or audio rack. Legacy groups with implicit interfaces can display their actual crossing edges through a derived projection.

The renderer builds a parent scene and one translated local scene per open instrument. Each uses the existing node renderer and cable solver. An enclosure is a measured obstacle in the parent. Members and portal cards are obstacles in local space. The published boundary aligns with its interface row. Separate hit-testable segments connect the boundary, portal and real socket. Bounds come from the actual cards and local coordinates. Nearby parent cards can be displayed at temporary offsets while the instrument is open. Collapse removes those offsets. Internal and dedicated views reference the same coordinates, including manually positioned interfaces.

Signal reading uses the active output port, existing local-input policy or an audio meter. Tracing starts at the member binding, follows actual crossing edges and visits unique internal dependencies. Input traces show downstream influence and output audio traces walk upstream through audio inputs. Control influence on a sampler does not imply identical values at its output. Labels and trace actions use the current interface. The editor delegates gestures once and updates values separately from geometry.

Optional presentation44 in the project stores open IDs and cameras. Group panels44 stores edited local interface positions. Manual points, captured routes and locks stay on their original links under their routing scopes. Old projects default to compact instruments and derived interface positions. The existing duplication logic copies member positions, remaps member and published IDs, and copies local route records into the new scope. Layout history excludes navigation. Interface movement uses the visual Undo path. Stored layouts have finite-coordinate checks.

## Verification and limits

Run from Stage 09 with Chromium and Python Playwright installed.

```sh
python3 build.py --prototype --out m42/index.html
python3 m42/test_groups.py /tmp/apex-group-results
python3 m42/test_routing.py /tmp/apex-route-results
```

The group suite drives the visible editor, checks a saved Frozen project and measures synchronous computation and animation-frame intervals separately. The repeated test checks the snapshot, history, SVG path count and compile/rack calls over 100 open/close pairs and 15 entry/return pairs. Scale runs add stationary control cards to actual instruments. The 10-node case groups a smaller sampler patch. The largest cases include two Bayans. These are short cloud measurements. Heap samples span different scene sizes and cannot establish long-term memory behavior.

- Full-instrument views can be small. Use the fixed Inputs and Outputs shortcuts to work at a readable scale. The transition uses a brief fade with reduced-motion support. At high density rebuilding visible cards and measuring the changed scene can exceed a frame budget.
- Published relationships support tracing and editing through the interface. Manual pins apply to real signal cables. Derived interface segments initialize their own route caches when first displayed. Frozen and locked routes can conflict with enlarged boundaries. Recalculate explicitly where appropriate.
- Temporary displacement is heuristic. Crowded arrangements can still overlap. Magnetic assistance is available within a group and in the compact graph. The expanded parent uses reversible displacement.
- Navigation offers direct dependency choices. A sequential guided walker remains deferred. Nested semantic ownership is rejected by the existing validator. Recursion requires parent-aware membership, validation of binding chains, scoped history, duplication and migration.
- Historical M4.1 and the master importer remain available. No acoustic algorithm changed. Browser audio measurements do not establish physical speaker performance.
