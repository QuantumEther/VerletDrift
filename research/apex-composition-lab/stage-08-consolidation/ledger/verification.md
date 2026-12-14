# Control verification and migration evidence

[Search the ledger](index.html) · [Native observations](observations.json) · [Stage 08 comparison](parity.json) · [Architecture](architecture.md)

## Results

Chromium 156 at 44,100 Hz passed **102 of 102** parameter scenarios in Stage 07 and matched all 102 through the embedded Stage 08 host. The runs reported no page exceptions. The second run compared all serialized observations, including original, manual edit, reset, reload and driven state where supported. No additional preset field appeared in the Stage 08 census. The focus here is the consumer inside the shared runtime. Parent workspace controls need their own interaction evidence.

| Scenario | New adjustments | Observation |
|---|---:|---|
| Acoustic editor | 48 | Four receiver values, 42 source coordinates, enable switch and listening mix. Observed panner positions, propagation delay or original path gain. |
| Spatial renderer | 17 | Width, pan and distance for five sources plus global depth and mono output. Observed branch gains or panner targets. |
| Engine processing | 1 | Bypass changed processed gain. |
| Maqam | 16 | Chord and drone cents, gains, voice gates, drone budget, solo and octave pattern. Observed oscillator and gain schedules. |
| Startup | 20 | Clip boundaries, delays, overlap and fades propagated into timeline positions and durations. |

The preserved individual evidence count rises from **59/459 (12.85%) to 161/459 (35.08%)**. There are 298 outstanding. Of the prior 59, 35 have Phase III controlled target evidence, nine have Phase IV target observations, two retain prior numerical evidence and thirteen retain specific source traces. The new 82 parameter-to-AudioParam checks and 20 timeline checks do not establish listening equivalence. In particular, 46 hidden coordinate records correspond to reusable position sliders and a target selector. Counting these as 46 independent visible knobs would overstate interface complexity.

## Method

Playwright intercepts a local test URL and serves repository files. Test-only bindings expose the host functions and cabin endpoints. A wrapper observes the original Web Audio scheduling call after invoking it. Scenarios use the mounted fields, dispatch input and change events, compare the native consumer against formulas or independent timing deltas with absolute error below 1e-8, and require a changed output. Each restores the original control and output before replaying the saved field via a JSON round trip and the native preset validator. This isolates each preset setting while retaining graph, vehicle and tuning state. It omits unrelated setting handlers and does not exercise full file selection. All 24 registered WIRE19 targets in this set also accepted a typed constant that replaced effective value while preserving base.

The geometry scenarios use the visible target selector and corresponding range input. Source paths use native routing with silent input and a disconnected destination. Maqam tests use the real oscillator scheduler with a fixed 220 Hz tonic and steady pattern except for the explicit pattern change. Startup supplies a three-second door and four-second hiss duration to the rail plan. It schedules no recording. The first harness attempts missed the HTML base, observed a constructor's immediate initialization before scheduled targets, and matched extra numeric companions to sliders. Correcting the route, triggering the native output-mode change and selecting range fields resolved these harness issues. No runtime changes were made to obtain passes.

## Reading the ledger

- 1,052 original [Phase IV records](https://github.com/QuantumEther/VerletDrift/blob/ac81dd575d68729b4e4ea1dd65db3dd51b798e58/research/apex-composition-lab/stage-07-phase-iv/updated-inventory.json) retain their stable IDs. Historical line references reflect the original audit. Use keys and owner names when lines have shifted. The [current source index](source-map.json) lists mounted dependencies and lexical hits for surfaces, shortcuts, files, persistence and audio. It can include inactive code. The [mounted snapshot](controls.json) covers 822 identified controls, including 410 preset fields, plus 72 candidate surfaces and role markers. Anonymous and late-created controls need further interaction checks.
- The 168 additional mounted keys and 64 cross-cutting behaviours are separate review records. Their sum with historical rows counts references, with overlap. All 459 historical adjustment keys were mounted. Hidden, disabled and asset-dependent controls require contextual access checks.
- Shared service indicates the original owner remains reachable through the host architecture. Classic fallback records retain their original control. Integration needed marks behaviour-level preservation work. Unverified includes transient, composite and unmatched keys. A measured consumer pass certifies that test case only. The workspace reports cover migrated interactions.
- The review filters flag 183 potential asset checks using prior operating conditions or rail families, 157 outstanding adjustments with empty individual consumer source evidence and 320 prior advanced-placement candidates. These overlapping screening sets are heuristics. Empty evidence does not prove a missing consumer. No tested adjustment failed or proved redundant. No adjustment is approved for retirement. Whether the operator wants an advanced control pinned remains a personal decision.
- Likely consolidation targets include duplicated search affordances, independent placement preferences, multiple controller representations and the blip's repeated scalar operations. Distinct clocks, acoustic gates and parameter writers prevent treating these as interchangeable. Preserve V7/V8, the dispatcher, private-bank playback and legacy routing until matching hardware and resource trials exist.

## Repeat

From this directory in a full repository checkout, use Node with Playwright and Chromium. Set `CHROMIUM_PATH` for a browser outside `/usr/bin/chromium`. The route is handled in-process. Python 3 regenerates the inventory from the prior records and both observations.

```sh
node probe.cjs
node probe.cjs --stage08
python3 inventory.py
node viewer.test.cjs
```

