# Baseline and compatibility

The working branch is `feature/apex-stage07-sound-library`. Its remote HEAD at the start matched the published Phase III commit `77e2a5ad50293e37884ce7c544a4866ca70501f2`. Work was integrated in a separate worktree from this commit. The preceding research reports and original Stage 06 files remain available at their existing locations.

## Entry points and existing contracts

- [Stage 07 production host](../stage-07/) loads Phase III WIRE19 and Studio from the same page. Its base URL resolves the original `apex-radio.js` in the variable-terrain directory.
- WIRE19 graph versions 1–3, Stage 07 Studio compositions through v6, and the historical preset parser remain baseline inputs. The shared scalar library has 48 choices. The native test suite checks legacy raw connections, versioned unit adapters, diagnostic traces and figures, keyboard authoring, generated recordings, gallery and bank flows, and the V6/V7 and Master repairs.
- WIRE19 executes a synchronized host control sweep. Studio reads host and graph-local values, periodically applies continuous parameters after at least 32 ms and uses its own event latching path. AudioContext and Worklet clocks remain authoritative for scheduled audio. Original caps are 160 custom WIRE19 nodes/240 cables and 48 Studio nodes/120 cables.
- File assignment, decode success, an eligible role, playback use and measured audible contribution are separate. Presets retain resource references. They cannot in general recover a missing local file.
- Reviewed Phase III measured contracts, existing adjustment evidence, modularity dependencies, and Proposal D scope. No additional Proposal E source or original review PDF was available in the inspected checkout. Its reported findings in the brief informed navigation and non-execution checks.

## Baseline run

The build check passed. Fifteen of seventeen existing suites passed in the captured baseline run. Studio's existing strict browser test failed on a stale card paint while it was replacing a composition. An unchanged-assertion recheck with full exception stack reproduced the same read of a removed node. Phase IV checks that the card still has a live backing object before painting its input defaults.

The inherited Stage 06 performance suite reached its controlled PCM, sample-accurate onset, polyphony and worker assertions. It then reported zero observed live benchmark blocks for at least one workload. The raw initial result is preserved without broadening the time or relaxing the assertion. Browser resource contention is plausible and was not established as the cause.

[Baseline suite results](baseline-results.json) · [Candidate results](candidate-results.json)
