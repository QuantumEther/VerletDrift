# APEX D · Full-complexity interface study

Extract the ZIP and open **index.html**. If your browser restricts local scripts, serve the extracted folder with `python3 -m http.server 3941 --bind 127.0.0.1` and open http://127.0.0.1:3941/. The prototype needs no recordings or runtime installation. External source links and the earlier studies need a connection.

Open **app.html**, start the engine, enable sound at low volume and hold W. Press 2, change the Primary Bayan level and drag the listener. Mark a moment, then try **Analysis**. Under **Gallery** select another instrument, audition it and end preview before opening a draft. Try **Find / Review** with “right-hand reed amplitude”, “extended-RPM”, “independent resonance” and “effective destination”. The feature explorer records scope per operation. To preserve your work stay within the application tabs. Switching fixtures with confirmation discards session edits.

## Decision

**Proceed to an operator trial only.** A complete name-to-destination index is feasible. A coherent, fully operational replacement remains unproven. The strongest result is simultaneous driving, gain adjustment, inspection and spectral history at desktop sizes. The weakest is the boundary between playing and detailed authoring. Opening Studio releases current pedal demand, Fit reduces a 45-node patch to 28% at 1280, and a compact inspector cannot replace the original graph editors. Mixer also risks becoming a catalog of controls without enough task guidance.

## Acceptance and risks

* **Demonstrated in the study** — All 1,019 indexed records have dispositions and destinations. Cockpit avoids vertical page scrolling at tested sizes and retains a readable plot. Gallery, Studio, Mixer and Library use the same session and control conventions. Parameter changes and preview recovery were sampled across views. Large graph inspection, library recovery and monitoring are interactive. An independent adversarial review was completed.
* **Partial** — Criteria 3–5 and 8–10 remain open for full parity. Startup and control discovery sampled several runtime states, without exercising every bank, legacy file, event source, hidden menu or hardware configuration. Detailed operations can be represented only by a review record. Graph creation and rewiring, comprehensive shortcut support, exact recording contribution, spatial map editing, actual playback of recorded banks, real MIDI and diagnostic capture are examples of gaps. Even implemented parameter controls may only update a draft. No historical project round trip was attempted. Six R4 control dispositions remain unresolved.
* **Transfer risk** — Criteria 12 and 13 are supported by selected browser journeys. Arbitrary simultaneous writes, complete discoverability and sustained usability are unproven. No inference about acoustic quality, hardware timing, uninterrupted audio or production CPU load follows from these tests.

## Validation

Chromium ran 134 assertions at 1280 × 800, 1440 × 960, 1920 × 1080, 2560 × 1600, 1100 × 680 and 1024 × 640. The last uses 1.25 device scale as a layout proxy for 125% zoom on a 1280 display. Native browser zoom and OS font scaling remain untested. The four required Cockpit plots measured 796 × 270, 901 × 368, 1218 × 441 and 1844 × 758 CSS pixels. Geometry checks sample center hit testing in the performance surfaces, width overflow and button clipping. They cannot detect all obscured content or assess readability. Screenshot comparisons use equal viewport sizes and related tasks. Production was loaded with a generated fixture in Phase I. The same graph, recordings and elapsed audio were not replayed.

The integrated trials cover throttle, clutch, shifting, reverse protection, modal release, editing focus, collapse, XY edits, undo/redo, two-way control sharing, preview, activation and return, graph size and draft persistence. At 1440 they include four finder probes and failed replacement recovery. Dedicated suites add library readiness, Studio fit and tracing, 106 Gallery entries, 488 Mixer control instances, the searchable register and synthetic raster activity. See linked raw results. Variants reuse definitions and do not count as additional factory instruments.

## Incremental plan

1. Ask the operator to find a right-hand body, identify three gains, follow a driven cable, restore a missing bank and return to driving. Compare against production with the same task and no coaching. Record errors, time away from the dial, unintended sound changes and lost selections.
2. Validate the six R4 ownership questions and audit the highest-use visual-only rows against current assets. Decide whether driving keys need a deliberate latched performance mode outside Cockpit. Retest long names, alternate presets and modifier shortcuts.
3. Only after review, trial a read-only projection of real runtime state in isolation. Compare effective values, event ordering, voice continuity, trace clocks and PCM. Require confirmed equivalence before connecting shared writes or undo.
4. Gate any subsequent rollout by owner and workspace, preserve the original editor as a fallback and require fresh approval before retirement or production work.

## Reproduce

With Node 22+, Playwright 1.58.2 and Chromium installed, run the following from the served study folder in another terminal. Set CHROMIUM_PATH for a nonstandard executable. The last command builds the report pages locally with Python and Pandoc.

```sh
export STUDY_URL=http://127.0.0.1:3941/
export D_URL=$STUDY_URL
node validate.cjs
node library-check.cjs
node studio-check.cjs
node gallery-check.cjs
node explorer-check.cjs
node monitor-probe.cjs "${STUDY_URL}app.html"
python3 publish.py
```

Optional source extraction requires the full reference repository including the previous research package. Serve the repository root on port 3990. From this study directory set APEX_URL to http://127.0.0.1:3990/research/apex-composition-lab/stage-07/ and export it. Run observe.cjs, extract-gallery.cjs and extract-studio.cjs with Node, then run inventory.py with Python. These commands regenerate derived files and use a temporary survey under /tmp. They are unnecessary for normal review.
