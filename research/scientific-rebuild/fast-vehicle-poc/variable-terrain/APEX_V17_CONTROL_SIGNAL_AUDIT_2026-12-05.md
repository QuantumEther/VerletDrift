# APEX V17 — control and signal-path audit (pass 1)

**Date:** Saturday, 5 December 2026 (Jerusalem)  
**Scope:** `research/scientific-rebuild/fast-vehicle-poc/variable-terrain/engine-sim-recorded-v9-electrobayan-v17-unified-library.html` on `feature/electrobayan-v15-dg-r4`, source before recorder commit, blob `1725656e827d074470db5920c41098caa415548f`.  
**Status:** static source audit and targeted unit checks, not an acoustically validated full-runtime audit. No sample assets were replaced.

## Executive findings

| Priority | Finding | Source evidence | Disposition |
|---|---|---|---|
| P0 | V17 preset export and undo history produce version V17, but the restore validator accepted only V13/V14. | `presetSnapshot`, `presetApply`, `histMove` | Fixed: add V17 to allowlist, initialize history after all panels, update save dialog. |
| P1 | Different acoustic controls are stacked, and their scopes are not visible enough. | `setupFX`, `setupEnvironment`, `eb2Init`, `eb10Init`, `spatialRoute` | Inspector implemented in pass 2; retain distinct physical roles pending measured comparison. |
| P1 | Startup has two orchestrators and a loop-only fade. Other running-dependent layers can enter at the mode transition independently. | `startEngine`, `startupCatch`, `running`, `r16BaseStart`, R4 `sync/update`, `eb2Update`, `eb10Update` | Unified timeline and separate envelopes implemented in subsequent commit; acoustic calibration pending. |
| P1 | Global preset history does not include R4 iframe controls; spectral controls are treated separately. | `settingElements`, `specPreset`, `v15Setup` | Document scope; make global presets versioned and include child state in a later change. |
| P1 | V7 mixer solo is not a whole-application solo: rail gate and some independently routed voices bypass the EB7 mixer. | `eb7Mixer`, `r16InitAudio`, `spatialRoute` | Labelled **Solo V7 within EB7 mixer** in pass 2; global solo not claimed. |
| P2 | Engine FX bypass also disables the labour effect, but does not bypass rail, cathedral, and separate spatial paths. | `applyFX`, `updateLabour`, `r16InitAudio` | Labelled **Bypass engine FX (not global)** in pass 2; scope documented in UI. |
| P2 | Legacy bayan reverb has two distinct upstream sends. | `eb2Init`: `EB.bus.connect(EB2.send)` and `EB2.bus.connect(EB2.send)` | **Correction to pass 1:** these are different sources (left manual and extra voices), not duplicate connections. Preserve both. |
| P2 | Rail independent contribution sliders already exist, but levels are simply multiplied and summed. Multiple high contributions can increase bus level and correlate destructively. | `r16Tick`, `r16Loop`, `r16UpdateBusGains` | Preserve sliders; add calibrated level match and optional spectral interaction after recordings are characterized. |
| P2 | R4 uses a separate monitor implementation and a different set of mode-dependent controls. | Parent `v15Setup`, child `APEX_R4_LINK.sync`, `update` | Label linked vs standalone controls; unify monitor data source/axes only after runtime verification. |
| P2 | Shutdown uses fixed absolute recorded trim points, whereas startup trim points are editable. | `beginShutdown`, `startEngine` | Include shutdown in timeline design, do not change its acoustics blindly. |

## Signal route and reverb inventory

The master level is applied at MASTER; final compressor and stereo/mono selector are downstream. Diagnostic taps can overlap and must not be added together as if they were disjoint stems.

| Function / stage | Scope and routing | Control family | Not equivalent to |
|---|---|---|---|
| Recorded combustion loops (legacy and R4) | LOOP_BUS → startupGate → EB4 insert → LABOUR_FX → FX_INPUT | engine controls, EB4, labour | recorded mechanical one-shots, rail |
| Recorded key/crank/shutdown | playEvent → FX_INPUT (bypasses loop startup gate, EB4, labour) | key/crank trim, gain, fade | loop fade |
| Engine FX | FX_INPUT → EQ → dry and first convolver/wet → processed; bypass → EB10.dry | fxBypass, HP/LP, bass/mid/treble, wet, decay | global room |
| Environment | processed → lowpass/bass/distance/pan + 3 delayed taps → EB10.dry | envPreset, envDistance, envAmount, envPan | convolver |
| Engine spatialization | EB10.dry → spatialRoute(engine) → EB7 Engine bus | spOutput, spImmersion, spWidth_engine, spPan_engine, spDist_engine, spReflections, spDiffuse | field spatial geometry |
| Legacy bayan room | EB.bus and EB2.bus → EB2.send → 3.8-s-buffer convolver → EB2.wet → EB7 Room | eb2Room, eb2Wet, eb7Room | engine-room wet/decay |
| Cathedral field | EB10 renderer → direct / early reflections / predelay + 5.2-s convolver → compressor → output | eb10Room, eb10Scale, eb10Spatial, field wet/solo | legacy room |
| Per-source spatial route | direct + HRTF + allpass/delay decorrelation → source destination | global spatial and per-source width/pan/distance | actual long-tail reverb |
| Rail | separate layer buses → rail_all gate → MASTER | r16Master, r16On_*, r16Gain_* | EB7 engine bus and engine FX |
| Final | MASTER → ANALYSER → compressor → stereo/mono sum → destination | vol, spOutput | individual pre-master taps |

Three convolver constructions are present in the parent code: the engine FX convolver, the EB2 legacy bayan room, and EB10 cathedral room. In addition, there are non-convolver reflection/diffusion paths. Similar names do not prove redundant behavior. A single global environment plus per-source sends may be a better UX in the future, but only after a controlled audio equivalence test.

## Pass 2 — runtime inspection and scope labeling (5 December 2026)

Implementation: `78e87d3a78878da573d03a7c578510dfa1cb509b`. The **Signal-path inspector** is now available from the floating dock.

- Live DOM inventory of parent and linked R4 controls, including generated and hidden/collapsed controls; linked values and actions are identified separately. Search by ID/label/category. Editable value controls can be adjusted via their actual input/change handlers.
- Non-audible stereo diagnostic analyser branches, disconnected when idle. Named groups expose engine dry/wet/bypass, environment direct/reflection taps, legacy bayan send/wet, cathedral early/late, per-source spatial paths, startup envelopes, rail, and output.
- A1/A2 repeated-baseline and B intervention windows (2/4/8 seconds). Both baseline windows must match; the selected control must change; other setting/vehicle/asset differences, within-window interaction, unstable RPM/gear/load, sparse snapshots, and changing node identity are flagged. Baseline variation is used as a conservative threshold.
- Measured quantities: sampled stereo RMS and peak, left/right RMS, stereo correlation, normalized five-band FFT energy distribution and spectral centroid. Parameter readouts are nominal Web Audio values. These are sampled measurements, not continuous peak/LUFS, phase-aligned null tests, or proof of acoustic equivalence.
- Compact per-control audit ledger persists in browser storage when available; JSON export includes the live inventory, declared path descriptors, recent full comparison sessions and ledger. Audio and control state are not uploaded automatically.
- Engine convolution, legacy bayan room and cathedral field labels now distinguish their scope. The prior alleged duplicate legacy reverb connection was rechecked: `EB.bus` and `EB2.bus` are distinct sources. No connection was removed. 

The previous static inventory below is a historical snapshot, not a count of the modified UI. Runtime browser/acoustic validation remains pending. Do not remove controls merely because one operating state produced no resolved change; test relevant active modes and source availability first.

## Control inventory method

Mechanical scan of literal input/select/textarea/button IDs in the parent and decoded same-origin R4 srcdoc, plus expansion of known control-generator families. Result: **470 named controls enumerated** (388 parent, 82 R4). This is not an exhaustive live DOM census: controls without IDs, data-driven gear buttons, dynamically selected options, controls generated by other patterns, and conditional active states require live testing. There were no duplicate literal control IDs within either scope. Identical IDs across the iframe boundary are separate controls. A zero direct reference is not evidence of a dead control: examples include ratio indices, `eb9V`, `rbV`, spatial prefix lookups and event delegation.

The list below is the initial audit register, not a list of controls approved for deletion. Literal string mentions and direct dollar-helper calls are lexical counts; generated families are explicitly identified. An authoritative runtime registry should record each control's owner, active modes, intended parameter, actual audio node, automation schedule, default, reset/preset behavior, and measured output effect.

## Runtime test protocol for the next audit pass

1. Load matching V17 library; pin renderer version, sample rate, all controls, and fixed scenarios.
2. Capture 15 s final + registered taps with baseline settings; then sweep one control at a time (min/default/max, active and inactive mode, repeat).
3. Compare latency-adjusted waveforms, RMS/peak, band energy, spectral flux, stereo coherence and decay/impulse response; separately validate telemetry/UI-only controls against their intended outputs.
4. Repeat for R4/DG and legacy renderer, engine off/crank/idle/load/overrun, clutch disengaged, shift, rail enabled/disabled, cathedral enabled/disabled, mono/headphones/stereo. Check routing invariants and preset round trip.
5. Mark each control verified, mode-gated, alias/macro, inert, conflicting, or unknown; remove only verified duplicates after preset migration and blind A/B comparison.
6. Add regression scenarios for startup transition, speed-dependent rolling, upshift RPM decay and loaded lugging. Do not confuse overrun (negative torque) with lugging (positive requested load at low RPM).

## Flight recorder verification

Implemented in commit `0d32bddc008d731c30dfd1fc2c606e1eebfe882e`. Node mock tests passed for early and wrapped snapshots, stereo order, mono upmix, disconnect silence, requested-frame clipping, CRC32, IEEE float WAV header/data, and ZIP creation; system unzip verified entries. Parent JavaScript parsed before both commits. Browser audio-thread load, real library audio, actual download, and long-running performance remain to be verified in a real browser. Recorder tracks use shared AudioContext frames, up to 15 s; after arming, a 160 MiB history budget caps track count depending on sample rate. The manifest records omissions and track availability, settings and app telemetry. It does not record microphone, desktop audio, or raw library assets.

## Named control register

| Scope | ID | Kind | Declaration family | Literal mentions outside declaration | Direct $ calls |
|---|---|---|---|---:|---:|
| Parent | `powerBtn` | button | literal | 6 | 3 |
| Parent | `engine` | select | literal | 11 | 3 |
| Parent | `vol` | range | literal | 5 | 3 |
| Parent | `neutralBtn` | button | literal | 1 | 1 |
| Parent | `autoBtn` | button | literal | 1 | 1 |
| Parent | `downBtn` | button | literal | 1 | 1 |
| Parent | `upBtn` | button | literal | 1 | 1 |
| Parent | `pedal` | button | literal | 4 | 3 |
| Parent | `loadHigh` | button | literal | 1 | 0 |
| Parent | `extendedRev` | checkbox | literal | 1 | 1 |
| Parent | `carPreset` | select | literal | 5 | 4 |
| Parent | `hpPower` | range | literal | 2 | 0 |
| Parent | `mass` | range | literal | 3 | 0 |
| Parent | `finalDrive` | range | literal | 3 | 0 |
| Parent | `engineInertia` | range | literal | 3 | 0 |
| Parent | `tractionAssist` | checkbox | literal | 1 | 1 |
| Parent | `applyCar` | button | literal | 1 | 1 |
| Parent | `revertCar` | button | literal | 1 | 1 |
| Parent | `clutchPedal` | button | literal | 3 | 1 |
| Parent | `brakePedal` | button | literal | 3 | 1 |
| Parent | `assist` | checkbox | literal | 2 | 2 |
| Parent | `autoLaunch` | checkbox | literal | 1 | 1 |
| Parent | `human` | range | literal | 2 | 1 |
| Parent | `syncEase` | range | literal | 2 | 1 |
| Parent | `gearProfile` | select | literal | 4 | 3 |
| Parent | `ratio0` | number | literal | 0 | 0 |
| Parent | `ratio1` | number | literal | 0 | 0 |
| Parent | `ratio2` | number | literal | 0 | 0 |
| Parent | `ratio3` | number | literal | 0 | 0 |
| Parent | `ratio4` | number | literal | 0 | 0 |
| Parent | `ratio5` | number | literal | 0 | 0 |
| Parent | `ratio6` | number | literal | 0 | 0 |
| Parent | `applyRatios` | button | literal | 1 | 1 |
| Parent | `loadKnob` | button | literal | 1 | 0 |
| Parent | `previewKnob` | button | literal | 1 | 1 |
| Parent | `knobLevel` | range | literal | 2 | 1 |
| Parent | `clipPrev` | button | literal | 1 | 1 |
| Parent | `clipPlay` | button | literal | 1 | 1 |
| Parent | `clipNext` | button | literal | 1 | 1 |
| Parent | `labourOn` | checkbox | literal | 2 | 2 |
| Parent | `labourAmount` | range | literal | 2 | 1 |
| Parent | `labourThreshold` | range | literal | 2 | 1 |
| Parent | `labourBass` | range | literal | 2 | 1 |
| Parent | `boomHz` | range | literal | 2 | 1 |
| Parent | `boomGain` | range | literal | 2 | 1 |
| Parent | `boomQ` | range | literal | 2 | 1 |
| Parent | `rough` | range | literal | 2 | 1 |
| Parent | `labourAttack` | range | literal | 1 | 1 |
| Parent | `labourRelease` | range | literal | 1 | 1 |
| Parent | `resetLabour` | button | literal | 1 | 1 |
| Parent | `phaseOn` | checkbox | literal | 3 | 3 |
| Parent | `envPreset` | select | literal | 3 | 2 |
| Parent | `envDistance` | range | literal | 3 | 2 |
| Parent | `envPan` | range | literal | 3 | 2 |
| Parent | `envAmount` | range | literal | 3 | 2 |
| Parent | `resetEnv` | button | literal | 1 | 1 |
| Parent | `fxBypass` | checkbox | literal | 4 | 4 |
| Parent | `bass` | range | literal | 2 | 0 |
| Parent | `mid` | range | literal | 2 | 0 |
| Parent | `treble` | range | literal | 1 | 0 |
| Parent | `hp` | range | literal | 3 | 1 |
| Parent | `lp` | range | literal | 2 | 1 |
| Parent | `wet` | range | literal | 2 | 1 |
| Parent | `decay` | range | literal | 3 | 2 |
| Parent | `resetFx` | button | literal | 1 | 1 |
| Parent | `libraryOverlay` | button | literal | 5 | 1 |
| Parent | `startBtn` | button | literal | 4 | 1 |
| Parent | `loadOther` | button | literal | 1 | 1 |
| Parent | `loadKnobOverlay` | button | literal | 1 | 0 |
| Parent | `loadHighOverlay` | button | literal | 1 | 0 |
| Parent | `sourceFile` | file | literal | 4 | 3 |
| Parent | `knobFile` | file | literal | 3 | 2 |
| Parent | `highFile` | file | literal | 3 | 2 |
| Parent | `eb9File` | file | literal | 3 | 1 |
| Parent | `eb9Track` | select | literal | 6 | 3 |
| Parent | `eb9Play` | button | literal | 1 | 1 |
| Parent | `eb9Pause` | button | literal | 1 | 1 |
| Parent | `eb9Stop` | button | literal | 1 | 1 |
| Parent | `eb9Seek` | range | literal | 7 | 5 |
| Parent | `eb9On` | checkbox | literal | 10 | 9 |
| Parent | `eb9Mix` | range | literal | 1 | 0 |
| Parent | `eb9Sync` | range | literal | 0 | 0 |
| Parent | `eb9Over` | range | literal | 0 | 0 |
| Parent | `eb9Decay` | range | literal | 0 | 0 |
| Parent | `eb10Spatial` | range | literal | 0 | 0 |
| Parent | `eb10Scale` | range | literal | 0 | 0 |
| Parent | `eb10Room` | range | literal | 0 | 0 |
| Parent | `eb10Material` | select | literal | 2 | 2 |
| Parent | `eb10Expand` | button | literal | 2 | 2 |
| Parent | `eb10Excite` | range | literal | 0 | 0 |
| Parent | `eb10Ahead` | range | literal | 0 | 0 |
| Parent | `eb10Behind` | range | literal | 0 | 0 |
| Parent | `eb10Elastic` | checkbox | literal | 1 | 1 |
| Parent | `eb10WetSolo` | checkbox | literal | 5 | 5 |
| Parent | `ebCyl` | select | literal | 10 | 10 |
| Parent | `eb9Tol` | range | literal | 0 | 0 |
| Parent | `eb9Boost` | range | literal | 0 | 0 |
| Parent | `eb9Transpose` | range | literal | 0 | 0 |
| Parent | `eb9Speed` | range | literal | 0 | 0 |
| Parent | `eb9Loop` | checkbox | literal | 2 | 2 |
| Parent | `eb9Melody` | checkbox | literal | 2 | 2 |
| Parent | `eb9Bypass` | button | literal | 1 | 1 |
| Parent | `rbFolder` | file | literal | 3 | 1 |
| Parent | `rbOn` | checkbox | literal | 4 | 3 |
| Parent | `rbLevel` | range | literal | 1 | 0 |
| Parent | `rbImprint` | range | literal | 3 | 1 |
| Parent | `rbResonance` | range | literal | 3 | 1 |
| Parent | `rbInertia` | range | literal | 1 | 0 |
| Parent | `rbBright` | range | literal | 1 | 0 |
| Parent | `rbTol` | range | literal | 0 | 0 |
| Parent | `rbMidi` | range | literal | 0 | 0 |
| Parent | `rbField` | range | literal | 0 | 0 |
| Parent | `rbShift` | range | literal | 0 | 0 |
| Parent | `ebFile` | file | literal | 2 | 1 |
| Parent | `ebEnabled` | checkbox | literal | 11 | 7 |
| Parent | `ebLevel` | range | literal | 6 | 5 |
| Parent | `ebRatio` | select | literal | 6 | 5 |
| Parent | `ebMode` | select | literal | 5 | 4 |
| Parent | `ebFold` | checkbox | literal | 4 | 3 |
| Parent | `ebPressure` | checkbox | literal | 4 | 3 |
| Parent | `ebDetune` | range | literal | 7 | 6 |
| Parent | `eb3On` | checkbox | literal | 7 | 5 |
| Parent | `eb3Depth` | range | literal | 2 | 1 |
| Parent | `eb3Throttle` | checkbox | literal | 1 | 1 |
| Parent | `eb3Donor` | select | literal | 1 | 1 |
| Parent | `eb3Bass` | checkbox | literal | 1 | 1 |
| Parent | `eb3Limit` | range | literal | 2 | 1 |
| Parent | `eb3Smooth` | range | literal | 2 | 1 |
| Parent | `eb3Trim` | range | literal | 2 | 1 |
| Parent | `eb3Only` | button | literal | 2 | 1 |
| Parent | `eb3Ref` | button | literal | 2 | 1 |
| Parent | `eb3Restore` | button | literal | 1 | 1 |
| Parent | `eb4On` | checkbox | literal | 13 | 12 |
| Parent | `eb4Preset` | select | literal | 5 | 4 |
| Parent | `eb4RefPitch` | select | literal | 3 | 2 |
| Parent | `eb4Donor` | select | literal | 3 | 2 |
| Parent | `eb4Interp` | select | literal | 3 | 2 |
| Parent | `eb4Throttle` | checkbox | literal | 3 | 1 |
| Parent | `eb4Protect` | checkbox | literal | 3 | 2 |
| Parent | `eb4Reveal` | button | literal | 1 | 1 |
| Parent | `eb4AB` | button | literal | 1 | 1 |
| Parent | `eb4Restore` | button | literal | 1 | 1 |
| Parent | `eb5On` | checkbox | literal | 4 | 4 |
| Parent | `eb5Offset` | checkbox | literal | 2 | 2 |
| Parent | `eb5Flatten` | range | literal | 2 | 1 |
| Parent | `eb5Overlap` | range | literal | 2 | 1 |
| Parent | `eb5Length` | range | literal | 2 | 1 |
| Parent | `eb5Rebuild` | button | literal | 1 | 1 |
| Parent | `eb5Spread` | range | literal | 3 | 2 |
| Parent | `eb5Ref` | button | literal | 1 | 1 |
| Parent | `eb2On` | checkbox | literal | 8 | 4 |
| Parent | `eb2Preset` | select | literal | 8 | 8 |
| Parent | `eb2Level` | range | literal | 2 | 1 |
| Parent | `eb2Registers` | checkbox | literal | 1 | 1 |
| Parent | `eb2Converge` | checkbox | literal | 1 | 1 |
| Parent | `eb2Spread` | range | literal | 2 | 1 |
| Parent | `eb2Cadence` | checkbox | literal | 1 | 1 |
| Parent | `eb2Resolve` | range | literal | 2 | 1 |
| Parent | `eb6Exact` | checkbox | literal | 1 | 1 |
| Parent | `eb6Enable` | button | literal | 1 | 1 |
| Parent | `eb2Room` | checkbox | literal | 7 | 3 |
| Parent | `eb2Wet` | range | literal | 2 | 1 |
| Parent | `eb2Reference` | button | literal | 3 | 2 |
| Parent | `eb7On` | checkbox | literal | 15 | 14 |
| Parent | `eb7Audition` | button | literal | 1 | 1 |
| Parent | `eb7Restore` | button | literal | 1 | 1 |
| Parent | `eb7Solo` | checkbox | literal | 8 | 7 |
| Parent | `eb7Scale` | select | literal | 2 | 2 |
| Parent | `eb7Play` | select | literal | 5 | 5 |
| Parent | `eb7RootMode` | select | literal | 7 | 7 |
| Parent | `eb7Timbre` | select | literal | 4 | 4 |
| Parent | `eb8Pattern` | select | literal | 3 | 3 |
| Parent | `eb8Speed` | range | literal | 4 | 4 |
| Parent | `eb8Depth` | range | literal | 3 | 3 |
| Parent | `eb8Solo` | checkbox | literal | 5 | 4 |
| Parent | `eb8Audition` | button | literal | 1 | 1 |
| Parent | `eb8Restore` | button | literal | 1 | 1 |
| Parent | `eb7Sync` | checkbox | literal | 2 | 1 |
| Parent | `eb7Expression` | checkbox | literal | 1 | 1 |
| Parent | `eb7Degrees` | text | literal | 2 | 2 |
| Parent | `eb7Apply` | button | literal | 1 | 1 |
| Parent | `eb7Capture` | button | literal | 1 | 1 |
| Parent | `eb7Calibrate` | button | literal | 1 | 1 |
| Parent | `eb7Inspect` | select | literal | 1 | 1 |
| Parent | `eb7Reference` | button | literal | 1 | 1 |
| Parent | `undoBtn` | button | literal | 2 | 2 |
| Parent | `redoBtn` | button | literal | 2 | 2 |
| Parent | `presetSave` | button | literal | 1 | 1 |
| Parent | `presetOpen` | button | literal | 1 | 1 |
| Parent | `presetFile` | file | literal | 3 | 2 |
| Parent | `libraryOpen` | button | literal | 5 | 1 |
| Parent | `libraryFolder` | file | literal | 6 | 5 |
| Parent | `coastFile` | file | literal | 2 | 1 |
| Parent | `coastOn` | checkbox | literal | 1 | 1 |
| Parent | `coastLevel` | range | literal | 4 | 4 |
| Parent | `v12Couple` | select | literal | 3 | 2 |
| Parent | `v12Coupling` | range | literal | 2 | 2 |
| Parent | `spImmersion` | range | literal | 3 | 0 |
| Parent | `unifiedFill` | range | literal | 3 | 2 |
| Parent | `limiterStrength` | range | literal | 2 | 1 |
| Parent | `specOn` | checkbox | literal | 12 | 8 |
| Parent | `specClear` | button | literal | 2 | 2 |
| Parent | `specExport` | button | literal | 1 | 1 |
| Parent | `specFull` | button | literal | 1 | 1 |
| Parent | `keyDb` | number | literal | 1 | 0 |
| Parent | `keyIn` | number | literal | 1 | 0 |
| Parent | `keyOut` | number | literal | 1 | 0 |
| Parent | `keyFade` | number | literal | 1 | 0 |
| Parent | `crankDb` | number | literal | 1 | 0 |
| Parent | `crankIn` | number | literal | 1 | 0 |
| Parent | `crankOut` | number | literal | 1 | 0 |
| Parent | `catchMs` | number | literal | 1 | 0 |
| Parent | `idleFade` | number | literal | 1 | 0 |
| Parent | `startupReplay` | button | literal | 1 | 1 |
| Parent | `rpmMapAxis` | select | literal | 2 | 2 |
| Parent | `rpmMapDraw` | button | literal | 1 | 1 |
| Parent | `specSource` | select | literal | 7 | 5 |
| Parent | `specMode` | select | literal | 3 | 1 |
| Parent | `specFFT` | select | literal | 3 | 1 |
| Parent | `specRefresh` | select | literal | 5 | 4 |
| Parent | `specSeconds` | select | literal | 7 | 6 |
| Parent | `specRegion` | select | literal | 5 | 5 |
| Parent | `specBlack` | range | literal | 4 | 3 |
| Parent | `specWhite` | range | literal | 4 | 3 |
| Parent | `specGamma` | range | literal | 4 | 3 |
| Parent | `specShadow` | range | literal | 7 | 5 |
| Parent | `specMid` | range | literal | 10 | 9 |
| Parent | `specHigh` | range | literal | 6 | 5 |
| Parent | `specTilt` | range | literal | 2 | 1 |
| Parent | `specSmooth` | range | literal | 2 | 1 |
| Parent | `specPalette` | select | literal | 3 | 2 |
| Parent | `specCustom` | text | literal | 3 | 1 |
| Parent | `specMin` | number | literal | 4 | 2 |
| Parent | `specMax` | number | literal | 4 | 2 |
| Parent | `specReset` | button | literal | 1 | 1 |
| Parent | `specWeak` | button | literal | 1 | 1 |
| Parent | `specContrast` | button | literal | 1 | 1 |
| Parent | `specZoomReset` | button | literal | 2 | 2 |
| Parent | `spOutput` | select | literal | 2 | 2 |
| Parent | `spDepth` | range | literal | 2 | 0 |
| Parent | `spDiffuse` | range | literal | 2 | 0 |
| Parent | `spReflections` | range | literal | 2 | 0 |
| Parent | `spWidth_engine` | range | literal | 0 | 0 |
| Parent | `spPan_engine` | range | literal | 0 | 0 |
| Parent | `spDist_engine` | range | literal | 0 | 0 |
| Parent | `spWidth_road` | range | literal | 0 | 0 |
| Parent | `spPan_road` | range | literal | 0 | 0 |
| Parent | `spDist_road` | range | literal | 0 | 0 |
| Parent | `spWidth_bayan` | range | literal | 0 | 0 |
| Parent | `spPan_bayan` | range | literal | 0 | 0 |
| Parent | `spDist_bayan` | range | literal | 0 | 0 |
| Parent | `spWidth_coupling` | range | literal | 0 | 0 |
| Parent | `spPan_coupling` | range | literal | 0 | 0 |
| Parent | `spDist_coupling` | range | literal | 0 | 0 |
| Parent | `spWidth_mechanics` | range | literal | 0 | 0 |
| Parent | `spPan_mechanics` | range | literal | 0 | 0 |
| Parent | `spDist_mechanics` | range | literal | 0 | 0 |
| Parent | `spWidth_legacy` | range | literal | 0 | 0 |
| Parent | `spPan_legacy` | range | literal | 0 | 0 |
| Parent | `spDist_legacy` | range | literal | 0 | 0 |
| Parent | `r2fps` | select | literal | 2 | 2 |
| Parent | `r2axis` | select | literal | 3 | 3 |
| Parent | `r2omin` | number | literal | 2 | 2 |
| Parent | `r2omax` | number | literal | 3 | 3 |
| Parent | `r2harm` | checkbox | literal | 1 | 1 |
| Parent | `r2wrap` | checkbox | literal | 1 | 1 |
| Parent | `r2cut` | checkbox | literal | 1 | 1 |
| Parent | `r2dual` | checkbox | literal | 3 | 2 |
| Parent | `r2cross` | number | literal | 1 | 1 |
| Parent | `r2record` | button | literal | 3 | 3 |
| Parent | `r2cycles` | select | literal | 1 | 1 |
| Parent | `v15Backend` | select | literal | 3 | 3 |
| Parent | `v15State` | select | literal | 2 | 2 |
| Parent | `v15Blips` | checkbox | literal | 1 | 1 |
| Parent | `v15Open` | button | literal | 1 | 1 |
| Parent | `v15Expand` | button | literal | 1 | 1 |
| Parent | `v15Close` | button | literal | 1 | 1 |
| Parent | `r16Close` | button | literal | 1 | 1 |
| Parent | `r16OpenBank` | button | literal | 3 | 2 |
| Parent | `r16File` | file | literal | 3 | 3 |
| Parent | `r16HumType` | select | literal | 2 | 2 |
| Parent | `r16HissType` | select | literal | 5 | 5 |
| Parent | `r16PitchSource` | select | literal | 1 | 1 |
| Parent | `r16PreviewFile` | select | literal | 3 | 2 |
| Parent | `r16Preview` | button | literal | 2 | 2 |
| Parent | `r16PreviewStop` | button | literal | 1 | 1 |
| Parent | `r16Reset` | button | literal | 1 | 1 |
| R4 | `open` | button | literal | 1 | 1 |
| R4 | `file` | file | literal | 9 | 7 |
| R4 | `start` | button | literal | 4 | 3 |
| R4 | `stop` | button | literal | 3 | 2 |
| R4 | `rpm` | range | literal | 14 | 12 |
| R4 | `state` | select | literal | 12 | 11 |
| R4 | `renderer` | select | literal | 10 | 9 |
| R4 | `inertia` | range | literal | 4 | 3 |
| R4 | `res` | range | literal | 3 | 2 |
| R4 | `vol` | range | literal | 4 | 3 |
| R4 | `limiter` | checkbox | literal | 5 | 4 |
| R4 | `cancel` | button | literal | 2 | 1 |
| R4 | `event` | select | literal | 2 | 2 |
| R4 | `playevent` | button | literal | 3 | 3 |
| R4 | `hbase` | select | literal | 6 | 3 |
| R4 | `strength` | range | literal | 7 | 4 |
| R4 | `h2fade` | number | literal | 4 | 1 |
| R4 | `hmix` | range | literal | 8 | 5 |
| R4 | `mapon` | checkbox | literal | 7 | 6 |
| R4 | `align` | checkbox | literal | 4 | 3 |
| R4 | `hlo` | range | literal | 6 | 0 |
| R4 | `hmid` | range | literal | 6 | 0 |
| R4 | `hhi` | range | literal | 6 | 0 |
| R4 | `cross1` | number | literal | 5 | 2 |
| R4 | `cross2` | number | literal | 4 | 1 |
| R4 | `savepoint` | button | literal | 1 | 1 |
| R4 | `resetmap` | button | literal | 1 | 1 |
| R4 | `preferA` | button | literal | 1 | 0 |
| R4 | `preferD` | button | literal | 1 | 0 |
| R4 | `preferH` | button | literal | 1 | 0 |
| R4 | `bad` | button | literal | 1 | 0 |
| R4 | `exportmap` | button | literal | 1 | 1 |
| R4 | `importmap` | button | literal | 1 | 1 |
| R4 | `mapfile` | file | literal | 3 | 3 |
| R4 | `dgCenter` | number | literal | 3 | 1 |
| R4 | `dgHyst` | number | literal | 3 | 1 |
| R4 | `dgFade` | number | literal | 3 | 1 |
| R4 | `dgAlign` | checkbox | literal | 3 | 2 |
| R4 | `specOn` | checkbox | literal | 14 | 13 |
| R4 | `specClear` | button | literal | 2 | 2 |
| R4 | `specExport` | button | literal | 1 | 1 |
| R4 | `specBins` | button | literal | 1 | 1 |
| R4 | `specFull` | button | literal | 1 | 1 |
| R4 | `specSource` | select | literal | 4 | 3 |
| R4 | `specMode` | select | literal | 2 | 1 |
| R4 | `specFFT` | select | literal | 2 | 1 |
| R4 | `specRefresh` | select | literal | 5 | 4 |
| R4 | `specSeconds` | select | literal | 7 | 6 |
| R4 | `specRegion` | select | literal | 5 | 5 |
| R4 | `specBlack` | range | literal | 5 | 4 |
| R4 | `specWhite` | range | literal | 4 | 3 |
| R4 | `specGamma` | range | literal | 4 | 3 |
| R4 | `specShadow` | range | literal | 7 | 5 |
| R4 | `specMid` | range | literal | 10 | 9 |
| R4 | `specHigh` | range | literal | 6 | 5 |
| R4 | `specTilt` | range | literal | 2 | 1 |
| R4 | `specSmooth` | range | literal | 2 | 1 |
| R4 | `specPalette` | select | literal | 3 | 2 |
| R4 | `specCustom` | text | literal | 3 | 1 |
| R4 | `specMin` | number | literal | 4 | 2 |
| R4 | `specMax` | number | literal | 4 | 2 |
| R4 | `specReset` | button | literal | 1 | 1 |
| R4 | `specWeak` | button | literal | 1 | 1 |
| R4 | `specContrast` | button | literal | 1 | 1 |
| R4 | `specZoomReset` | button | literal | 2 | 2 |
| R4 | `r2fps` | select | literal | 3 | 3 |
| R4 | `r2axis` | select | literal | 3 | 3 |
| R4 | `r2omin` | number | literal | 2 | 2 |
| R4 | `r2omax` | number | literal | 3 | 3 |
| R4 | `r2harm` | checkbox | literal | 1 | 1 |
| R4 | `r2wrap` | checkbox | literal | 1 | 1 |
| R4 | `r2cut` | checkbox | literal | 1 | 1 |
| R4 | `r2dual` | checkbox | literal | 3 | 2 |
| R4 | `r2cross` | number | literal | 1 | 1 |
| R4 | `r2record` | button | literal | 3 | 3 |
| R4 | `r2cycles` | select | literal | 5 | 5 |
| R4 | `g3backend` | select | literal | 6 | 6 |
| R4 | `m4backend` | select | literal | 5 | 5 |
| R4 | `m4fps` | select | literal | 1 | 1 |
| R4 | `m4persist` | range | literal | 2 | 1 |
| R4 | `m4zoom` | select | literal | 6 | 5 |
| R4 | `m4norm` | checkbox | literal | 2 | 1 |
| Parent | `eb2VoiceOn0` | checkbox | eb2 voices | — | — |
| Parent | `eb2VoiceRatio0` | select | eb2 voices | — | — |
| Parent | `eb2VoiceGain0` | range | eb2 voices | — | — |
| Parent | `eb6VoiceCents0` | number | eb6 voices | — | — |
| Parent | `eb2VoiceOn1` | checkbox | eb2 voices | — | — |
| Parent | `eb2VoiceRatio1` | select | eb2 voices | — | — |
| Parent | `eb2VoiceGain1` | range | eb2 voices | — | — |
| Parent | `eb6VoiceCents1` | number | eb6 voices | — | — |
| Parent | `eb2VoiceOn2` | checkbox | eb2 voices | — | — |
| Parent | `eb2VoiceRatio2` | select | eb2 voices | — | — |
| Parent | `eb2VoiceGain2` | range | eb2 voices | — | — |
| Parent | `eb6VoiceCents2` | number | eb6 voices | — | — |
| Parent | `eb2VoiceOn3` | checkbox | eb2 voices | — | — |
| Parent | `eb2VoiceRatio3` | select | eb2 voices | — | — |
| Parent | `eb2VoiceGain3` | range | eb2 voices | — | — |
| Parent | `eb6VoiceCents3` | number | eb6 voices | — | — |
| Parent | `eb4Mix` | range | EB4_CFG | — | — |
| Parent | `eb4Morph` | range | EB4_CFG | — | — |
| Parent | `eb4Residual` | range | EB4_CFG | — | — |
| Parent | `eb4Beat` | range | EB4_CFG | — | — |
| Parent | `eb4BeatHz` | range | EB4_CFG | — | — |
| Parent | `eb4Tilt` | range | EB4_CFG | — | — |
| Parent | `eb4Body` | range | EB4_CFG | — | — |
| Parent | `eb4Partials` | range | EB4_CFG | — | — |
| Parent | `eb4Response` | range | EB4_CFG | — | — |
| Parent | `eb4Trim` | range | EB4_CFG | — | — |
| Parent | `eb7Engine` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Primary` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Legacy` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Room` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Harmony` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Tonic` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Ratio` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Register` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Glide` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Tempo` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Spread` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Vibrato` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7VibRate` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Drone` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7Morph` | range | EB7_MIX/PARAMS | — | — |
| Parent | `eb7VoiceOn0` | checkbox | eb7 voices | — | — |
| Parent | `eb7Cents0` | number | eb7 voices | — | — |
| Parent | `eb7Gain0` | range | eb7 voices | — | — |
| Parent | `eb7VoiceOn1` | checkbox | eb7 voices | — | — |
| Parent | `eb7Cents1` | number | eb7 voices | — | — |
| Parent | `eb7Gain1` | range | eb7 voices | — | — |
| Parent | `eb7VoiceOn2` | checkbox | eb7 voices | — | — |
| Parent | `eb7Cents2` | number | eb7 voices | — | — |
| Parent | `eb7Gain2` | range | eb7 voices | — | — |
| Parent | `eb7VoiceOn3` | checkbox | eb7 voices | — | — |
| Parent | `eb7Cents3` | number | eb7 voices | — | — |
| Parent | `eb7Gain3` | range | eb7 voices | — | — |
| Parent | `eb7VoiceOn4` | checkbox | eb7 voices | — | — |
| Parent | `eb7Cents4` | number | eb7 voices | — | — |
| Parent | `eb7Gain4` | range | eb7 voices | — | — |
| Parent | `r16Enable` | checkbox | r16Setup | — | — |
| Parent | `r16Choreo` | checkbox | r16Setup | — | — |
| Parent | `r16Master` | range | r16Setup | — | — |
| Parent | `r16On_` | checkbox | r16Setup | — | — |
| Parent | `r16Gain_` | range | r16Setup | — | — |
| Parent | `r16HumLead` | range | r16Setup | — | — |
| Parent | `r16DoorGap` | range | r16Setup | — | — |
| Parent | `r16HumRun` | range | r16Setup | — | — |
| Parent | `r16StartDelay` | range | r16Setup | — | — |
| Parent | `r16Door` | checkbox | r16Setup | — | — |
| Parent | `r16StartHiss` | checkbox | r16Setup | — | — |
| Parent | `r16StopDelay` | range | r16Setup | — | — |
| Parent | `r16TailHold` | range | r16Setup | — | — |
| Parent | `r16StopHiss` | checkbox | r16Setup | — | — |
| Parent | `r16Settle` | checkbox | r16Setup | — | — |
| Parent | `r16Relay` | checkbox | r16Setup | — | — |
| Parent | `r16Order` | range | r16Setup | — | — |
| Parent | `r16Fade` | range | r16Setup | — | — |
| Parent | `r16Hyst` | range | r16Setup | — | — |
| Parent | `r16Mix_steady` | range | r16Setup | — | — |
| Parent | `r16Mix_tonal` | range | r16Setup | — | — |
| Parent | `r16Mix_roll` | range | r16Setup | — | — |
| Parent | `r16Mix_rollHarm` | range | r16Setup | — | — |
| Parent | `r16Mix_rollMetro` | range | r16Setup | — | — |
| Parent | `r16RollRef` | range | r16Setup | — | — |
| Parent | `r16BrakeHiss` | checkbox | r16Setup | — | — |
| Parent | `r16Regulate` | checkbox | r16Setup | — | — |
| Parent | `r16Backlash` | checkbox | r16Setup | — | — |
| Parent | `r16Recharge` | range | r16Setup | — | — |
| Parent | `r16Cooldown` | range | r16Setup | — | — |
| Parent | `r16On_hum` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_hum` | range | r16 levels | — | — |
| Parent | `r16On_acc` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_acc` | range | r16 levels | — | — |
| Parent | `r16On_dec` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_dec` | range | r16 levels | — | — |
| Parent | `r16On_steady` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_steady` | range | r16 levels | — | — |
| Parent | `r16On_roll` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_roll` | range | r16 levels | — | — |
| Parent | `r16On_hiss` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_hiss` | range | r16 levels | — | — |
| Parent | `r16On_events` | checkbox | r16 levels | — | — |
| Parent | `r16Gain_events` | range | r16 levels | — | — |
| Parent | `r16Open` | button | r16Setup | — | — |
