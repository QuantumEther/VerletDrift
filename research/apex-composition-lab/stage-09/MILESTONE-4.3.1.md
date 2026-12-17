# APEX Stage 09 · M4.3.1 cable routing

[Play the M4.3.1 prototype](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-09/m42/)

## Operating guide

1. Open the existing player. Use **Library → Load master folder** to use your extracted master. Use **Start engine** to drive, or **Open → Examples → Bayan without a car** to play notes.
2. Open **Build** or use **Edit at 100%** from the overview. **Routing** controls appearance and computation independently. **Adaptive** is smooth on clear forward runs and uses rounded detours around obstacles. **Technical** uses rounded orthogonal routes.
3. Click a cable to inspect it. Drag the cable or double-click it to add a waypoint. Drag the waypoint to move it. Double-click the handle to remove it. A dashed amber handle indicates an obstructed waypoint. Escape cancels an active drag. Each finished edit can be undone.
4. **Live** finds routes while you move a card. **On release** only extends existing routes to moving sockets until release. **Frozen** holds the recorded cable geometry, with terminal extensions when sockets move. A dashed cable flags a conflict. **Recalculate** updates unlocked visible routes once.
5. In the cable inspector, **Lock route** holds that cable across mode changes. **Recalculate route** updates that cable and keeps its lock. **Reset manual routing** removes its waypoints. **Layout Lock** protects placement and connections while leaving playback and parameter controls available.
6. When a dashed placement preview appears, choose **Use suggested position** to apply it. The optional **Magnetic placement** preference applies bounded assistance on release. Hold Alt when releasing a card to bypass it.
7. Save downloads a project. Open it again to recover waypoints, locks and Frozen geometry. Relink private samples through Library. The supplied Frozen example uses generated audio.

## Implementation

- Geometry comes from the rendered card bounds and socket-row centers, projected back into graph coordinates. Group cards expose the original node/socket IDs. When viewing a group, internal cables have their own route geometry.
- The router tries clear forward routes, then orthogonal candidates with short socket leads, destination-sorted fan-out, a previous corridor candidate and clearance passes of 12, 4 and 0 graph units. A bounded priority-queue search fills gaps when simple candidates fail. Candidate scoring includes path length, bends, prior route style, shared-source lanes, parallel overlap and crossing angles. A buried endpoint can escape via a nearby edge. A genuinely impossible route retains a visible perimeter fallback.
- The editor samples rendered curves for intersection tests and crossing separation. The SVG hit paths remain continuous. Selection and hover change trace styling. Pan, zoom and telemetry use the cached paths.
- Node motion coalesces through animation frames. A route is reconsidered when a terminal, prior route bounds, waypoint or shared-source lane is affected. Search and route scoring use bounded neighborhoods. On release uses an unmodified stored path as the basis for terminal previews. Frozen and per-cable locks retain the captured path and indicate conflicts without searching.
- Project version 5 accepts optional `graph.routing` and per-edge `visual.routes`. The edge key is source node and output port plus destination node and input port. Each view retains its own manual points and captured paths. Internal routes travel with duplicated instruments in their own group coordinates. Automatic candidates and caches are transient. Earlier supported projects need no migration.
- A visual edit goes through the existing Undo/Redo history. Its fast path keeps the audio evaluator and rack in place. The audio topology key uses signal endpoints and sockets. The production M4.1 entry regenerates byte for byte.

## Reproduce

From the Stage 09 directory in a checkout with Chromium and Python Playwright:

```sh
python3 build.py --prototype --out m42/index.html
python3 m42/test_routing.py /tmp/apex-routing-qa
```

The runner covers real pointer editing and saved-project recovery. It also measures the ten supplied Study 03 geometries, the eight short reverse gaps, and synthetic 10-, 30-, 60-, 90- and 96-node layouts. The browser results record solver, geometry and frame timing separately. For the preserved baseline use `ROUTING_BASELINE=1 APEX_ENTRY=/path/to/M4.3.html python3 m42/test_routing.py /tmp/apex-routing-baseline`. The optional local master regressions require an authorized extracted library. The existing strict audio timestamp assertion remains enabled.

## Limits

Routes prioritize keeping cables visible and outside card interiors where the geometry permits. Tight or overlapping cards may leave no clear departure. Locked or Frozen paths may cross a card after a move. A waypoint suspended by geometry is kept in the project until it is usable or removed. There are up to four ordered waypoints per cable. Recalculate operates in the current view. An unopened group first viewed while Frozen gets predictable initial routes and can then be explicitly recalculated. The group depth supported by Stage 09 is unchanged. Spatial sampling and crossing angles are estimates. Measurements from this Chromium session do not establish high-refresh performance or physical speaker continuity.

## Verification results

- Chromium passed 29 assertions spanning direct manipulation, Undo/Redo, locks, save/reopen, group duplication, active voice identity and cleanup. The browser evaluated 220 Study 03 routes in the two styles. It found zero cuts through unrelated, unburied cards and zero perimeter fallbacks. Twelve covered terminals required an escape. The post-routing metrics still include crossings and shallow intersections. All eight reverse separations passed in both styles.
- At the 96-node limit with 93 links, p95 Live solver time was 3.4 ms, and p95 geometry and SVG update time was 20.7 ms. Live reconsidered at most three cables per sampled movement. On release and Frozen did zero solves while the card moved. All 15 idle windows performed zero solves. Chromium's frame interval p95 was 33.4 ms in that synthetic Live case. With the recorded engine and live edits, the sustained test had a 33.4 ms p95 frame interval. These are measurements from this cloud machine.
- Eighty repeated movements retained 93 route records and 93 SVG hit paths. JavaScript heap use after a forced collection increased by about 27 kB in that run. This short measurement does not establish a long-session memory bound.
- The previous editor, fixed-seed renderer, master import and malformed-master regressions ran successfully. The recorded renderer comparison matched all 10 Foundation and 57 Extension textures. Historical checks passed 154 acoustic observations and 41 M4.1 numeric cases. The preserved M4.1 HTML matched the previous bytes.
- During the 123.55-second recorded-drive test with graphical and sound edits, the monitor observed no missing or repeated blocks, clipping, or out-of-order samples across 5,380,224 independent sample counter observations. The strict AudioWorklet timestamp check still failed with six discontinuities totalling 768 frames of absolute timestamp error. Physical listening conditions were outside the browser test.
- The geometry metrics, scale runs and browser assertions are available in the [machine-readable QA report](m42/routing-qa.json).
