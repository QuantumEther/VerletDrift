# Native graph reconstruction trials

[Open the reconstruction lab](recon.html) · [Machine-readable results](recon-results.json)

Four trials start from an empty WIRE19 graph. Each generated preset uses the Stage 07 preset schema and only existing node kinds. Their Stage Studio graphs are empty. Import a preset in Stage 07 through **Acoustic Studio → Patch Studio → Import patch**. Save your working patch first. These files replace the current preset, including current powertrain settings and both graphs. They contain no recording payloads.

The experiments use the implementation at `bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c`, unchanged in repository baseline `1006137db33cfe8f8b694c0972a69c9e77cccd0a`. Source line numbers below refer to that Stage 07 tree.

| Trial | Tested independence | Production boundary |
|---|---|---|
| Low-RPM labour | RPM window, power curve and load product drive the stock destination. The B path invalidates the legacy labour target. | `labourDrive` is a supported live override. Existing sources, smoothing, filters, enable state and shift acoustics still run. The preset works audibly with the usual engine asset. |
| Acoustic limiter | Stock RPM and throttle generate a fixed-redline cut command. The command bypasses the original formula in the controlled renderer. | A graph can compute the scalar. The preset lacks a destination into the Phase engine scheduler. Import verifies graph authoring and persistence only. |
| Extended-RPM source envelopes | The graph independently generates four ordered weights for a complete set of banks. The harness substitutes all four weights before rendering. | The host has no matching four weight destinations or asset readiness signals. For missing-bank cases the numerical experiment proves that the same graph can diverge. |
| Road texture | Speed onset and closed throttle contribute independently. The B trace omits the unavailable legacy inputs. | The preset computes an inspectable scalar. Driving `coastLevel` would multiply the legacy envelope, so the trial deliberately avoids it. |

## Low-RPM labour

`index.html:1867–1924` derives a positive load from clutch torque, full-torque normalization, throttle and clutch engagement. `engineLoad` already exposes that exact derived signal. The host's original remaining excitation is

```text
load × clamp((threshold − RPM) / max(1, threshold − 930), 0, 1)^1.15
```

The graph uses **Map Range** with reversed output and fixed threshold at 2,500 RPM, **Signal shaping** with curve exponent 1.15, then **Multiply** with `engineLoad`. WIRE19 drives `labourDrive` with the product. Patched active input supersedes the automatic target and manual floor in `updateLabour`. Path B sets the legacy target to NaN while leaving diagnostic load available. Agreement therefore requires the graph's excitation to reach the host consumer. An active patch still lets the host apply Labour intensity, enabled state and attack/release. A manual floor and editable threshold are separate control contracts. Replaying a floor of .23 and threshold of 2,750 without changing the graph demonstrates a discrepancy. Migration requires explicit control precedence and live mapping endpoints, or a composed replacement that preserves the old floor and threshold.

Both paths instantiate the original `setupLabourFX` from `index.html:1876`. They schedule its AudioParam updates against an identical input timeline and use Chromium OfflineAudioContext to render its actual filter, firing-rate oscillator, wet/dry and trim paths. A deterministic triangle signal stands in for the recorded engine. Inputs include a clutch cut, idling, intermittent bypass, return toward neutral, engine off and a change in Labour intensity.

## Limiter cut and extended-RPM weights

`index.html:6994` multiplies two Smoothstep gates and the scaled strength to obtain the **acoustic** cut depth. `index.html:2034` has a separate drivetrain torque cutoff, outside this trial. For fixed redline 6,500 RPM the two graph inputs map 6,340–6,482 RPM and .15–.8 pedal to `u∈[0,1]`. The exported implementation expands each Smoothstep using seven native nodes:

```text
u²(3 − 2u) = u² + u²(1 − u) + u [u(1 − u)]
```

Distinct Sum inputs avoid a duplicate source/port link. A fixed redline substitutes for `poweredLimit()`, which also supports 10,000 RPM. A/B drives the original `CycleRenderer` from `index.html:1517` with identical synthetic PCM and separately computed cuts. It tests the legacy renderer itself, including its firing pattern, interpolation and phase, without measuring real-time worklet scheduling.

`index.html:1589–1600` computes extended-bank weight as successive Smoothstep splits of the remaining gain. The graph reproduces the three fixed windows and outputs four scalar values. When ×1.5 is missing the host chooses windows using the available roles. The report includes max error when replaying that case against the full-availability graph. The experiment does not reconstruct `selectPair` anchor selection and per-anchor scheduling, access bank file data or combine drive, coast and rapid branches. Both render paths substitute externally calculated weights into the same renderer and fixture.

## Road texture and unconnected capabilities

`index.html:6825–6849` calculates `roll × clamp(.32 + .43×closed + .13×back + .07×slowing + .05×brake − .14×pull + .04×shift, 0, 1)`. The native graph computes `roll × (.32 + .43×closed)` from the physical speed and throttle. Reverse speed uses the same absolute-speed stock signal. The restricted oracle clears all other contributions. The full oracle retains these inputs, revealing the residual instead of absorbing it into playback gain. A complete reconstruction additionally needs a mode gate, normalized signed torque, longitudinal acceleration along travel, the brake flag and full shift state. The existing upshift signal is narrower. The legacy contains a near-stop special release time and an epsilon reset beyond its scalar target. These are additional constraints on full waveform parity.

The production graph compiler rejected wiring a typed throttle-rate scalar directly to a Studio sample trigger. It also rejected the proposed `vehicle-speed` derivative profile. The result constrains two distinct ideas. The versioned Rate of Change can support future acceleration metadata, and an explicit scalar-to-event adapter needs state and payload semantics before it can reproduce the existing blip scheduler.

## Reproduce and interpret

Run with Node, Playwright and Chromium from this audit directory in the full repository. Set `APEX_ROOT` to the checked-out repository root if needed. The harness serves the reference from localhost and injects instrumentation only into the experimental response. Uninstrumented Stage 07 separately imports each generated preset and its actual Export composition button produces the round-trip JSON. The default browser download path is unnecessary for this test because the test captures the generated Blob before navigation.

```sh
npm install --no-save playwright@1.58.2
CHROMIUM_PATH=/usr/bin/chromium node recon-check.cjs
```

The lab uses measured frames, including the exact fixture inputs, at each scrub position. It shows the topology from the serialized preset. It can play synchronized original and graph control renders and switch gain between them. On a browser that restricts local script requests to WAVs, serve the extracted directory over a local HTTP server. These are repeatable measurements and bounded hypotheses. Graph parameters are inspected in the lab and editable in Stage 07 after native import. Replay is deterministic and does not re-evaluate edits in the lab.

The browser timing harness measures repeated native evaluation over 4,500 calls per batch, reports the median of seven batches, and compares with an otherwise identical empty graph. This includes reading the stock sources and graph-side allocation. It excludes editor rendering, production clock contention, sustained audible load, AudioWorklet deadlines and memory. The rendered signals test phase and numerical equivalence only at these inputs and time steps. Tolerances are 1e-12 for dimensionless control error and 1e-6 full scale for PCM. Private recordings and external asset timing were unavailable. No perceptual equivalence claim was tested.

## Measured results

| Trial | Nodes / cables | Peak control difference | PCM samples | Peak and RMS PCM difference | Median native evaluator μs / call |
|---|---:|---:|---:|---:|---:|
| Low-RPM labour | 3 / 5 | 5.55e−17 | 117,504 | 0 / 0 | 2.93 |
| Acoustic limiter | 17 / 31 | 1.11e−16 | 132,608 | 0 / 0 | 8.80 |
| Extended-RPM source envelopes | 31 / 54 | 1.11e−16 across all four outputs | 132,608 | 0 / 0 | 13.80 |
| Road target | 17 / 30 | 1.11e−16 with only speed and throttle. 0.231029 with full context. | — | — | 7.31 |

The empty graph took between 1.11 and 1.38 μs per call across the matched batches. The limiter produced 144 cut events on both paths with identical event traces and zero final phase difference. The three PCM cases are digitally identical in the measured fixture. The export keeps one WAV per case and uses that file on both sides of the player. This saves space while preserving the actual bytes observed in the independent renders.

All four presets passed native Import patch and canonical serialization through Export composition. Authoring uses available WIRE19 nodes and ports. Node construction was scripted in this trial. The native graph catalog confirmed Multiply and Multiply Add by search, and source inspection established the other building blocks. No manual construction time was collected.
