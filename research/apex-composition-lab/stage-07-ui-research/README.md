# APEX Stage 07 · UI research

Extract the entire ZIP and open **index.html**. From the review portal, choose a design or compare screenshots at one of four desktop sizes. Click a frame to enlarge it, then choose Actual pixels for a native-resolution view. The research notes are built into the portal. The CSV opens in a spreadsheet.

**Start with B.** Choose **Load demo folder**, **Use base.wav**, select a preset, and press **Start engine**. Toggle Sound for low-level synthesized audio. Try W for throttle, A for clutch, S for brake, 1–6 for gear selection and N for neutral. Drag the throttle for partial demand. Move the listener and Primary Bayan control. Switch the waterfall source, freeze it, then inspect an instrument in the Gallery. Audition enables synthetic audio. Activate is separate. Refresh to reset any study. Headphones at a comfortable low level are sufficient.

The three studies share deterministic source formulas, keyboard handling and a short rolling history. Their scheduling follows browser timers. Captures can differ in exact timing. Audio consists of simple oscillators. Stage 07, libraries, local recordings and a network connection are unnecessary for interaction. The tone model is illustrative. Small graphs demonstrate selection, endpoint semantics and inspection. Vehicle physics, decoding, patch persistence, full authoring, MIDI and production sonics remain outside the simulation. The [inventory](research/feature-inventory.csv) preserves the scope of the real application. The current reference was **bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c** on the sound-library branch.

## Review routes

- [A · Unified workstation](proposals/A/index.html) uses a persistent drive rail with task workspaces.
- [B · Driver’s console](proposals/B/index.html) places a tool tray next to fixed driving instrumentation.
- [C · Trace desk](proposals/C/index.html) organizes investigation around a retained trace and three comparison marks.
- [Comparison](evaluation/comparison.html), [weighted evaluation](evaluation/scoring.md), [decision and future trial](evaluation/recommendation.md), [validation](evaluation/validation.md).
- [Component library](design-system/component-library.html) shows source versus target, input safety and readiness states.

## Repeat the checks

Managed Chromium in the study blocked local file navigation. If a browser blocks local HTML, run the following command in this extracted directory and go to http://127.0.0.1:3790/ in a browser.

```sh
python3 -m http.server 3790 --bind 127.0.0.1
```

For automation only, use Node.js 22+ with Playwright 1.58.2 and Chromium. Install Playwright in the extracted folder or its parent. Use its bundled browser or set CHROMIUM_PATH to an installed executable. In a second terminal in this directory, run the following to regenerate one design's captures or check it without rewriting images. Use A, B or C, followed optionally by a width such as 1280. Each run writes checks.json. The reference capture expects the exact Git checkout served at 127.0.0.1:3789 from its repository root. Set APEX_URL to its full Stage 07 directory URL if needed.

```sh
npm install --no-save playwright@1.58.2
npx playwright install chromium
export STUDY_URL=http://127.0.0.1:3790/
node automation/capture-screenshots.js B
node automation/validation-tests.js B 1280
node automation/capture-screenshots.js current
```

Omit the name to run all four builds with both servers available. The separate render probe accepts a baseline URL and optional --drive. The reference source is available [on GitHub](https://github.com/QuantumEther/VerletDrift/tree/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c). The packaged screenshots and review work independently of that repository. No production edits or publication are part of this study.
