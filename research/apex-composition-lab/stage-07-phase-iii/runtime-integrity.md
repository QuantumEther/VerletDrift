# Parameter ownership and tuning restoration

## Master

The original slider listener scheduled Master before the WIRE19 registration listener recomputed its effective value. The frame consumer refreshed changes at receiving destinations only. If Master appeared solely upstream in a route, the original listener could schedule a cached value and the frame consumer would see no destination change to repair.

The host now schedules Master once after resolving WIRE19. The direct initialization sets the same effective gain before connecting the graph. Later writes retain the original multiplier and time constant.

```text
Manual base or one valid incoming override
    → evaluate WIRE19 and clamp normalized gain
    → multiply by 0.65
    → Master GainNode trajectory toward target, time constant 25 ms
```

The consumer skips an identical target. An inactive route leaves the native base effective. A unit adapter precedes the destination clamp. Overriding Master changes its effective output as a graph source, as before. Controls that use different downstream consumer groups retain their existing order. No upstream graph semantics or physical output stages were changed.

| Configuration | Base | Effective | Scheduled before | Scheduled after |
|---|---:|---:|---:|---:|
| Standalone | 0.8 | 0.8 | 0.52 | 0.52 |
| Source only, first edit | 0.4 | 0.4 | 0.52 | 0.26 |
| Source only, next edit | 0.3 | 0.3 | 0.26 | 0.195 |
| Incoming 0.65 with 0.45 fallback | 0.45 | 0.65 | 0.4225 | 0.4225 |
| Both sides connected | 0.45 | 0.65 | 0.4225 | 0.4225 |
| Incoming cable removed | 0.45 | 0.45 | 0.2925 | 0.2925 |

The Chromium regression also observes actual calls into Web Audio after rapid consecutive edits with the audio context suspended. The final base of 0.31 submits 0.2015 and resumes toward it. A restored preset with a base of 0.75 submits 0.4875. The test checks the browser's reported GainNode value after allowing it to settle. The readback is not a synchronized sample of the audio render thread.

## V7 committed tuning

V7 used a draft text field, a factory selector and a mutable committed table. An ordinary preset saved the first two and replayed the factory selector, clearing the committed table. The restore now reads a versioned optional `tuning` entry.

```json
{"tuning":{"version":1,"v7Custom":[0,117,471,690]}}
```

A null `v7Custom` denotes the factory mode. The active table is validated before altering settings. A fresh committed table reuses the original chord and phrase formulas, then restores the saved per-voice offsets and displayed text. Graph-only optimizations compare tuning as well as settings. A historical preset does not say whether its text was applied. The importer treats the distinct, valid custom text and exact computed chord offsets together as historical evidence of Apply. Ambiguous historical files retain their factory interpretation and draft text. The complete persisted state is available for presets saved in this revision.

The browser saves `[0,117,471,690]` with different uncommitted draft text and an edited 487.25-cent per-voice offset, reloads the page, then imports the download. The active custom degrees, draft text and voice offsets match before and after. A fixed 220 Hz audition produces pitch targets of 235.38 Hz and 291.51 Hz for the 117-cent and 487.25-cent voices. The probe reads the production synthesis targets from its UI. It does not establish perceptual equivalence for recorded banks.

## V6 canonical interval value

The V2/V6 reader consumes the ratio selector, while the cents field displays `1200 × log₂(ratio)`. The selector's ephemeral custom option was absent in a clean session. Preset translation removed the persisted ratio, leaving the cents field and effective tuning inconsistent.

Preset restore installs a validated numeric ratio option before selector replay and synchronizes the cents display from the restored ratio. The supported custom interval span stays at −2400 to +2400 cents. No new entry is needed in the preset for V6. This repairs historical presets carrying the original valid ratio and other fractional custom cases. The regression clears ephemeral options and checks 173.64, −179.625, −2400, 2400 and 0.15625 cents. Effective values agree within 1e-10 cents. The displayed field rounds to two decimals.

## Inspector

Choose **Ownership** on Main, use **Inspect parameter ownership** on a selected stock node or its incoming connection, or visit the synth with `?phase3=diagnostics` and use the welcome action. Audio starts only through the application's audio controls.

All registered WIRE19 controls can be compared on base, effective, source, active route, conversion and clamping. The Master has explicit requested, scheduled and reported AudioParam values. Opt-in instrumentation captures scheduled targets for the Bayan foundation, road texture, and three right-hand reed buses while they are selected. Other consumers show as uninstrumented. Their effective values must not be read as evidence of final DSP application. Studio's existing quantity inspector continues to display its separate bridge, latch and parameter information.

The highlighted values show distinctions such as manual override, clamp or an in-progress AudioParam trajectory. The schedule records browser and audio clocks. Base/writer change timestamps are sampled observations, and the evaluated sequence is local to the open inspector. The inspector polls every 160 ms, retains at most 24 samples per pane, and supports freeze/copy. When closed it does not poll or update history. It sends no audio-thread messages.

## Reproduction

From `stage-07/`, run `node runtime-integrity.test.cjs` with Playwright and Chromium available. The runner starts a loopback server and injects read-only test access and controlled edits into the generated HTML response. It wraps the actual Master scheduling method to observe arguments, exercises browser preset download and upload and checks live inspector compare/freeze/resume. The baseline branch of the test can be run with `--baseline`, `APEX_RUNTIME_REFERENCE` pointing at the preserved checkout and `APEX_RUNTIME_HTML` pointing at its Stage 07 entry point.
