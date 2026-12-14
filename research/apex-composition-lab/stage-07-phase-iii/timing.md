# Typed derivative timing and throttle gesture

## Clock and sampling contract

WIRE19 sees the **filtered** opening at the end of each vehicle animation frame. It divides the change in opening by the uncapped elapsed time between those frames. The simulation and its exponential throttle filter instead integrate at most 50 ms in one frame. Throttle attack uses a 45 ms time constant, and release uses 25 ms. The legacy Studio control refresh and physical audio sample clock are separate. Studio can read WIRE19's latest cached derivative and explicitly convert ratio/s to percentage points/s by multiplying by 100.

For valid samples at times \(t_i\), the operator computes \((x_i-x_{i-1})/(t_i-t_{i-1})\). The first timed sample and the first sample after a gap greater than 250 ms have zero output. A duplicate, invalid or decreasing interval consumes no sample and retains the last valid output. Missing/nonfinite input clears the history. A nonfinite arithmetic result leaves the output inactive while storing the latest finite input for the next sample. Muting, disconnecting, upstream edits, switching engine mode, undo and preset restoration clear history where Phase II did so. No runtime policy changed in Phase III.

A one-number threshold must be paired with a sampling contract. A brief physical pulse between frame samples disappears from the graph. A pause longer than 250 ms can rebase over an entire release so that the next measurable slope is smaller than −1 ratio/s in magnitude. Even shorter irregular frames may under-report slope relative to the physical signal because the filter integrates capped model time and the derivative divides by uncapped wall time. That is an expected sampling effect. Substituting capped time in the derivative would describe a different rate and exaggerate motion under load.

## Reproduced release threshold and test change

The preserved Phase II browser test twice timed out after passing the positive threshold check. Its diagnostic run saw +2.8753 and −0.5217 ratio/s across 37 frames, with late frame intervals around 83–233 ms. That trace shows real under-threshold release at the evaluator output. It does not identify the unobserved input transition time. A fresh isolated baseline run passed (+13.389 and −16.698 ratio/s, 17 recorded frames).

The deterministic clock model supplies a synthetic rapid press, then passes a 265 ms gap spanning the lift. It reads +10.8195 and −0.3978 ratio/s. The first falling frame rebases to zero. The next frame observes only the remaining decayed tail. A pulse that starts at 8 ms and ends at 26 ms is completely missed by a 36 ms cadence. These are sufficient mechanisms for threshold misses in frame sampling. They do not identify hardware latency or prove that any one historical sample was lost for a particular reason.

The automated browser gate now uses **real pointer hold and release** with controlled timestamps delivered to the original host frame callback, after the fixture starts normally. It retains the original strict threshold checks (> +1 and < −1), domain/unit assertions, signed cross-runtime fan-out, graph reconnect and import tests. It also independently checks the host smoothing equation, the gap reset, duplicate timing retention and the converted Studio readout on each controlled frame. The fixture includes 12–230 ms nonzero derivative intervals plus zero and 280 ms clock cases. The measured controlled peaks were +18.565 and −22.976 ratio/s. The wall-clock probe is still available as an explicit strict run. On failure it prints the observed trace and returns an error.

- [Numerical clock cases and modeled miss](derivative-clock-results.json)
- [Isolated prior-browser baseline](derivative-browser-baseline.json)
- [Controlled browser measurement](derivative-browser-results.json)
- [Previous audit diagnostics](../stage-07-modularity-audit/node-test-reruns.json)

## Experiment C

Load [the throttle detector preset](gesture-native-preset.json) through Patch Studio → Patch & assets → Import patch. Its WIRE19 graph has the verified typed Rate of Change (throttle ratio profile), two comparisons (> +4 ratio/s and < −4 ratio/s), a typed Boolean constant, and two AND gates. The continuous flags are deliberately distinguishable from events. Studio also receives the signed scalar via the original percentage-points-per-second bridge. The native preset is silent. Chromium import and preset round trip preserved both polarity flags, the Boolean enable gate, and the signed bridge magnitude. [Native import and browser lab evidence](gesture-native-results.json)

The [gesture laboratory](gesture.html) uses the same derivative function, comparison and Boolean operation registry. It implements an isolated event rule with timing constraints. A qualifying onset must be followed by a qualifying lift at least 30 ms and at most 230 ms later. An accepted pair enters a 105 ms cooldown. Holding either flag cannot retrigger the event, and a quiet sample below 2 ratio/s re-arms onset. A missing rate, disabled gate or gap over 250 ms clears the in-progress gesture. A duplicate or decreasing timestamp is ignored. The output is a bounded synthetic event with timestamp, duration and signed peaks. No handler schedules audio, and an existing audio asset is unnecessary.

| Input shape | Rise/fall flags at 60 Hz | One-shot count |
|---|---:|---:|
| Rapid application and lift | 5 / 3 | 1 |
| Gradual application | 0 / 0 | 0 |
| Rapid release after steady hold | 3 / 3 | 0 |
| Two separated blips | 10 / 6 | 2 |
| Sustained throttle | 4 / 0 | 0 |
| Threshold oscillation | 2 / 0 | 0 |

The irregular-cadence case misses the one-shot release in the otherwise qualifying rapid press. The stateful logic cannot recover input transitions that its upstream sampler never observed. Audibly sensitive transient triggering should eventually read timestamped input events or a separately bounded high-rate sample stream, with controls and audio event scheduling kept in their respective domains.

## Reproduce

Use the repository checkout so the lab can import the production quantity and operation scripts. From `stage-07`, run `node typed-rate.test.cjs` and `node typed-rate-browser.test.cjs` with Playwright available. Set `CHROMIUM_PATH` for another installed Chromium. To keep the original strict wall-clock amplitude probe, set `APEX_RATE_REALTIME=1`. From `stage-07-phase-iii`, run `node derivative-clock.test.cjs`, `node gesture.test.cjs` and `node gesture-native.test.cjs`. Set `APEX_PHASE3_WRITE=1` to regenerate JSON.
