# Stage 09 M4.3 · Load the master once

The opt-in player stays at [m42/index.html](m42/index.html). The source baseline was `f7e2228e488aceea15dbffebfb8d632e5fb46c04` on `feature/apex-stage09-cockpit-m3-2`. The unmodified baseline accepted the folder and decoded ten left and 57 right anchors, yet the two-Bayan patch still used a generated engine and four generated reeds. Its D/G help directed the user to the builder.

## First drive

1. Open **Open → Examples → Two Bayans · shared controllers** or open your saved patch.
2. Open **Library → Load master folder** and select the extracted master containing `library.json`. This replaces the eligible assignments in one Undo transaction. **Add sample bank** and **Add recording** remain additive.
3. Read the engine, Foundation and Extension rows. For the two-Bayan patch, each hand shows two linked voices. Press **Start engine**. If the car is running, **Restart with recording** returns it to neutral and switches explicitly. The current engine keeps playing until that action.
4. Save the project. Its references and source policies travel with it. Select the master again after a page reload or in a new player. Browser file permission and decoded media are session resources.

Choosing an individual recording pins that source. Choose **Follow master** at its selector to restore role-based assignment. Library's **Source policies** reset applies the same choice across the patch. A connected Bank cable continues to override the reader's local fallback. Existing unlabelled custom references are preserved. Exact V16 private-pack references are recognized by a combined content and metadata identity, which was compared against the prepared M4.2.1 player. Older custom references without a match stay unchanged and appear in the summary.

## Isolation and fallback

The prototype resolves role files relative to the selected manifest. The base WAV is size, frame, duration and decode checked. D/G tables must match the base SHA, structural metadata, anchor ranges and frames. Missing, mismatched or malformed D/G leaves an explicitly labelled recorded base. Shift and extended takes are enabled as a complete validated set. The production renderer still performs its own decode checks. The right bank must supply all 57 notes. A corrupt note leaves the previous complete bank in place. Foundation uses the same long-take texture code as the prepared edition. D/G worklet banks are keyed by asset and metadata content, and retired processors disconnect before a different bank starts. File objects stay in the page and never cross into the AudioWorklet.

Cancelled or rejected staging leaves previous assignments intact. The same file contents produce the same references regardless of path or name. Older decoded banks stay subject to the 384 MiB session budget. The worklet descriptor cache keeps six revisions and a reopened session can relink older media. Master import does not add Rail, coasting, MIDI or unrelated samples. The app does not upload the folder or store a copy. The unflagged build preserves M4.1 byte for byte.

## Reproduce

From Stage 09, run `python3 build.py --prototype`. Ordinary Chromium QA is `python3 m42/qa421.py --out ./qa-results`. The loader journeys require the authorized V16 directory in `APEX_MASTER`. Run `python3 m42/test_master.py` and `python3 m42/test_master_failures.py`. For the texture comparison, set `APEX_PREPARED` to the prepared M4.2.1 player and run `python3 m42/compare_master.py`. Reference cases use the external 154- and 41-case packs with the existing editor test. `M43_MASTER` enables the real folder path in `cockpit_sustain.py`. Timing assertions are unchanged.

Visible Chromium tests exercised the shared, RPM/road, factory, six-node and third-register examples. The shared patch produced nonzero taps on all four voices from the expected recorded buffers. The engine reported D at idle, G above 4,000 RPM and D after reducing demand. Reloaded projects resolved their recordings with one new folder selection. The fixed-seed comparison found identical samples in all ten Foundation textures and all 57 Extension textures against the previously prepared V16 player. These are digital checks. Physical listening, different vendor masters and direct file launch on the user's machine remain unverified. Use the loopback launcher where necessary. D25 remains a separate follow-up.
