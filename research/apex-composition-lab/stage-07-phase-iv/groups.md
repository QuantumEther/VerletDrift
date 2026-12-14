# Reusable Studio groups and graph navigation

Studio's existing groups are executable collections of ordinary nodes. The engine evaluates their underlying links. The group card presents named boundary sockets, while source and target identifiers continue to name the real endpoints. Group selection preserves the three kinds of cable: incoming, internal and outgoing. Native validation rejects recursive membership and a cross-group connection without the corresponding exposed interface.

## Construct and reuse an instrument
Try the [Stereo color chain](stereo-color-group.json) through **Graph tools → Load group**. Its named audio input passes a tap or oscillator through native gain, low-pass filter and stereo panner nodes. Connect the named output to Patch output to hear it.

1. Open Patch Studio. Shift-click at least two node or group titles at the same level.
2. Open **Graph tools → Group selection**. Select the group card to see its inspector. **Enter group** opens its contents.
3. **Edit exposed sockets and controls** adds optional ports or parameters. Connected boundary ports must remain exposed. **Rename exposed ports** attaches a display name to an existing endpoint.
4. **New instance** creates independent node and group IDs and copies internal links. External links still belong to the original. Connect the copy through its exposed sockets when needed.
5. **Reusable group library** saves the self-contained group in this browser. The library is local to the site, holds up to 12 groups and has a combined 1 MiB budget. Export group creates a JSON file. Load group and Instantiate saved group validate before adding nodes. Original sample-bank references can require local resource recovery.

The normal Studio evaluator owns all instance history. Groups do not run a second evaluator. Copies have their own node IDs and parameters. They can share immutable resources such as loaded recordings. There is no linked-template update feature in this release. Active voices and runtime temporal state are transient across preset restoration.

## Expose a Main control

Add a numeric parameter to **Edit exposed sockets and controls**. Open its inspector row and select **Show on Main**. Set a display name, description, category and number or slider presentation. Range, step and default come from the node's verified field. Applicable quantity metadata comes from the shared registry. The **Exposed instrument controls** disclosure below the cockpit header shows the base editor, effective readback and writer status. **Open node** navigates to the original node. The editing transaction goes through Studio's graph compiler and history. Automation can continue to drive the effective value while the manual base changes. Collection-valued and nested operation configuration fields are edited in their node inspectors.

## Navigate

Breadcrumbs return to enclosing groups. New group contexts fit on first entry and remember pan, zoom and selection while the editor is open. Find accepts a node name, operation, unit or destination and can enter a nested group. **Previous selection** returns to the prior group context. **Trace connections** lists boundary cables and selects an actual cable. The existing minimap, Compact switch, Focus and bookmarks remain available.

Below 50% zoom the canvas lowers the contrast of secondary details on unselected cards. Nearer zoom restores ports and values. Selecting or focusing a card retains full detail. The implementation preserves the existing 35%–150% canvas range, card coordinates, socket hit areas and cable routing. This first semantic zoom pass intentionally keeps geometry stable. It is a legibility aid, with no claim of rendering-cost improvement or text readability at the furthest zoom.

## Verify

Run `NODE_PATH=/path/to/node_modules node groups.test.cjs` from Stage 07 with Chromium and Playwright installed. The browser fixture exercises native group selection, nested levels, connection retention, copy independence, zoom restoration, shared base editing and history, and valid and invalid group metadata. Remaining design questions include linked-template updates, arbitrary subgraphs as iteration bodies, immutable resource versioning across saved groups and a more compact low-zoom layout.

## Measured canvas checks

With `APEX_GROUP_BENCH=1`, the same Chromium test measures patch preparation, synchronous graph restore and canvas rebuild, then reads the actual fit and detail level. The full [layout observations](groups-layout-results.json) report width and height. Requiem's 45 nodes and 47 links appear as two top-level group cards across all four tested viewport sizes. They fit at 100% in that collapsed context. At 1280 × 800, the six-node patch fit at about 91% and the flat 48-node / 120-link stress graph reached the 35% zoom floor, with topology detail active. The dense rebuild took about 179 ms in that trial. These single-run rebuild observations include routing and presentation work. The prepared-execution benchmark covers evaluation separately. Graphs beyond production limits remain in the experimental benchmark.
