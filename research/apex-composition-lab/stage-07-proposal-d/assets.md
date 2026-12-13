# Sound Library · assignments and readiness

Open [Recovery](app.html?view=library&session=D). Filter **Needs attention**. Inspect the left manual’s retained file, then choose **Repair 5 issues**. Test failure on the base engine. Start remains available because the proposed transaction retains the last valid recording. **Replace** assigns an alternate fixture. Undo restores the previous assignment and error. Test bad trims to see why a loaded file may still block startup.

Select **Empty session** then **Scan master folder** to clear assignments. Try the bundled WAV, then scan **Invalid manifest**. DG and Rail can succeed independently. **Partial folder** preserves previous assignments and reports a missing reference. **Complete folder** restores master roles. Use **Extended WAVs** for a batch or select a specific ratio for one assignment. **Presets** changes only two mix values in D. **Save snapshot** stores those values for this page session. No file chooser, filesystem persistence, parsing or decoding takes place.

## Production evidence and proposed destinations

| Baseline source | Roles and dependencies | D |
|---|---|---|
| Stage 07 index.html 6853–6874 and 8248–8360 | Master folder partitions ElectroBayan, DG R4 and Rail R2. The optional library.json governs explicit relative paths. Name fallback and single MIDI discovery are separate from parsing a manifest. | Master scenarios and role inspector. Filename aliases shown as guidance. |
| index.html 1589–1656, 7913–7925, sound-library.js 19–32 | Original WAV supplies engine, key and crank regions and shutdown. Invalid trim boundaries prevent startup. Shift and coast are separate files. Each extended WAV has a duration and harmonic check. | Engine group with six assignments. No invented shutdown picker. |
| index.html 6231, 6726–6744, sound-library.js 135–175 | Left source and recovered right instrument.json with paired files. MIDI, audio analysis and exported fields share the score-source workflow. | Manuals and Scores. Right fixture has 60 pitches and 121 files. Loading does not imply playback. |
| index.html 7763–7778 and 8310–8359 | DG engine.json plus stationary/manifest.json, anchors and hybrid pairs. Rail uses a 14-file minimum and optional alternatives. | Mechanisms. Search coherent to find the 124-file DG fixture. Rail uses the 28 R2 filenames. |
| Stage 07 studio.js 467–532 and Stage 06 mechanisms.js 4–20, quality.js 43–80 | Named Studio sample banks have filenames and MIDI roots. They are distinct from the original EB manuals and R2 loader. Generated audition alternatives do not establish recording availability. | Studio banks. Session B populates both manuals and the three Studio Bayan banks separately. Change a root, press ♪ for a synthetic pitch, unload and relink to preserve the root. Forget clears metadata. One custom slot demonstrates naming. E adds a future glass bank. |
| index.html 7513–7540 and 7598–7617 | Global JSON includes graphs, settings, vehicle state, analysis and library references. No embedded recordings. | Presets panel models the command and recovery flow. No compatible JSON import/export. |

## Boundaries

**Loaded** means a fixture assignment exists. **Running** identifies the engine assignment during the simulated drive. The preview oscillators read no recordings. The music-note button generates a 300 ms MIDI-root sine through the shared listener pan with gain sampled from Master. It checks pitch independently of the continuous Sound switch. No live sample attribution, blend weights, per-voice tracing or real decoding is inferred. A production inspector should subscribe to actual per-source use, including silence, fallbacks and release tails.

The source loader clears raw before decode at index.html 1649–1655, and sound-library.test.cjs expects a failed engine replacement to block startup. D deliberately stages replacements and retains prior assignments. Bulk repair, the assignment browser, undoable fixture swaps and bad-trim simulation are design proposals. Source validation, shutdown-tail waits, exact failover, relinking and memory limits require testing before adopting these changes. Real bank limits are 12 metadata slots and 48 filenames per bank. D does not enforce production-wide slot management.

Run `STUDY_URL=http://127.0.0.1:42699/ node library-check.cjs` with the study served at that URL, Playwright installed and Chromium available. Override CHROMIUM_PATH as needed. [Browser results](library-results.json) cover recovery, fixture scans, two-value recall, relinking, root preview invocation and independent assignments. These checks do not measure audio.
