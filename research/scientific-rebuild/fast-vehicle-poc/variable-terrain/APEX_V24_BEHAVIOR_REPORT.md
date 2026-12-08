# ElectroBayan V24 behavior randomizer

Open [ElectroBayan V24](engine-sim-recorded-v9-electrobayan-v24-unified-library.html), choose **Explore**, then open **Patch**. **Total Randomize** auditions a character and a patch together. Use **A** and **B** during the same drive. **Keep patch** commits the take, and one Undo restores the starting settings and wiring. **Discard** restores A. The seed beside Total Randomize controls the combined roll. **Roll character** still uses its own seed and mode. **Wild Wiring** uses the broad V22-style generator and commits immediately, with Undo available.

Explicit seeds use the saved settings and graph, available layers, section locks, anchor, strength, family selection, and generator revision. Unseeded rolls also compare their time-aligned responses with recent takes. The generator measures each new branch against a fixed drive before offering it. It rejects candidates with insufficient motion at the intended moment, excess motion away from it, or invalid graph or control ranges. At present the live screen evaluates the graph; the audio screen below runs in the browser test.

## Drive the numbered takes

Serve the checkout over HTTP and open [the comparison cockpit](engine-sim-recorded-v9-electrobayan-v24-unified-library.html?compare=1). **Reference** and **Take 1–3** start each drive at idle in neutral with the patch graph closed. If the original library is unavailable, this mode uses loops from the engine recordings bundled with the repository. Press **1** to select first gear, hold **W** to accelerate, lift and press **2** to upshift, then reapply throttle. Press **S** to brake.

## Three seeded demonstrations

Use a fresh V24 session, **Normal** strength, and no section locks. The examples below use the engine variants, with the right-hand Bayan and interior coast assets unloaded. Values in the diagrams are rounded for reading. The Chromium test prints the full graph JSON for each seed.

### Rusted barge · Low-RPM strain · seed 47

```text
Engine RPM → Map Range [1298, 2780 RPM] → [1, 0] ─┐
Engine load → Curve (exponent 0.729) ──────────────┴→ Multiply
  → Smooth (97 ms attack, 228 ms release)
       ├→ Map Range [0, 0.814] → labourDrive
       └→ Smooth (65, 155 ms) → Map Range [0.170, 0.282] → rough
```

Load the engine in gear around 1,450 RPM, then keep pulling past 2,800 RPM. Expect a low throb under load that recedes as the engine revs. The branch stays quiet at unloaded idle. In the controlled replay the event is around **1.2–2.3 s**.

### Rally kei · Upshift articulation · seed 73

```text
Engine RPM → Signed Rate of Change (80 ms)
  → Map Range [−2876, −631 RPM/s] → [1, 0] ──┐
Forward upshift in progress ─────────────────┴→ Multiply
  → Smooth (35 ms attack, 115 ms release)
  → Map Range [+3.00, −3.39 dB] → treble
```

Lift and upshift from a higher RPM, then reapply throttle. Expect the high end to dip briefly during the falling-RPM portion of the shift. A throttle lift in the same gear leaves this branch quiet. In the controlled replay, compare the lift near **3.9 s** with the upshift near **6.5 s**. With the right-hand bank loaded and enabled, the same family can instead bring the reeds forward through `rbLevel`, with an optional `rbBright` branch.

### Luxury waft · Cabin and rolling response · seed 119

```text
Vehicle speed → Map Range [3.41, 15.99 m/s] → [0, 1]
  → Curve (exponent 1.127) → Smooth (198 ms attack, 293 ms release)
  → Map Range [+2.00, +7.60 dB] → bass
```

Build speed from a crawl to about 60 km/h and hold it. Expect the low end to fill in and settle at cruising speed. Revving while stationary leaves this branch quiet. In the controlled replay, listen around **8.4–10.7 s**. With the interior coast loop loaded and enabled, the same family can swell `coastLevel`. Source distance stays fixed during the speed gesture.

## Measurements and listening evidence

Chromium rendered the same 13.6-second telemetry trace through the existing lugging filters, engine EQ, and environment path. All takes used the same controlled input at 105, 315, and 4,920 Hz. Event contrast is the time-aligned B–A difference in the relevant tone, with the stationary B–A difference subtracted to separate the gesture from the character's resting color.

| Take | Measured event contrast | Active-window RMS A → B | B peak |
| --- | ---: | ---: | ---: |
| Rusted barge | +2.15 dB at 105 Hz | .078 → .093 | .228 |
| Rally kei | −3.55 dB at 4,920 Hz | .068 → .053 | .155 |
| Luxury waft | +3.48 dB at 105 Hz | .068 → .041 | .097 |

Across the designated quiet cases, the largest residual gesture contrast was 0.15 dB. The test also checked for silence, clipping, large adjacent-sample jumps, and sustained dominance of one fixture tone. These bounds describe this controlled signal. The Luxury waft take raised its low end relative to its own resting sound, while its combined character settings lowered absolute level relative to A.

The matched Wild Wiring seed 17 created 19 operators and 30 cables. Its event contrasts on this input were +0.07, approximately 0, and approximately 0 dB in the three windows. That is one comparison against the broad generator. Wild Wiring still explores a wide registry, while the three seeded behavior rolls produced distinct, timed changes in the audio tested here.

The WAV export gives one reference and three anonymously numbered takes. Play them before reading the reveal below. Each uses the same controlled trace and levels recorded by the test. The full external R4 engine, right-hand Bayan, and interior coast libraries were unavailable. The browser tests checked asset-dependent destination selection with fixture buffers. The sound of those recordings, their balance in the full cockpit mix, and a blind human driving and listening judgment remain unverified.

<details>
<summary>Reveal the controlled takes</summary>

- Take 1 is Luxury waft. Listen for a low-end swell as speed builds.
- Take 2 is Rusted barge. Listen for extra low-end weight during the early loaded passage.
- Take 3 is Rally kei. Listen for the short high-frequency dip during the upshift.

</details>

## Reproduce and review

From this directory, run the Chromium test with the installed Chromium executable. The first command also exports the controlled listening files.

```sh
APEX_AUDIO_DIR=/tmp/apex-v24-audio CHROMIUM_PATH=/usr/bin/chromium node apex-v24-behavior.test.cjs
CHROMIUM_PATH=/usr/bin/chromium node apex-v23-character.test.cjs
CHROMIUM_PATH=/usr/bin/chromium node apex-v22-total-randomize.test.cjs
node --test terrain.test.mjs
```

The browser test covers repeated A/B round trips, Discard, saved-state and autosave isolation, one-step Keep/Undo and Redo, a locked route with dependencies in another section, seeded repeatability, anchor-dependent graph generation, the Wild Wiring registry, and patch and global preset compatibility. Audition does not write the vehicle or its setup controls. The new generator protects `human`, `syncEase`, and their upstream dependencies because shift timing consumes them.

V24 carries forward V23's cockpit controls and continuous driving, vehicle dashboard, startup sequencer, recorded and legacy audio paths, library loader, radio, rail controls, spectral monitor, embedded D/G laboratory, patch presets, and node editor. The branch's standalone terrain, 3D vehicle research, and tire-recording tools retain their existing entry points. The V23 page remains available at its original URL.
