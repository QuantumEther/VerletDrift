# Verification summary

## Original code and reconstruction boundaries

| Trial | Compared at | Result | Scope limit |
|---|---|---|---|
| Labour excitation | Native WIRE19 scalar and actual Stage 07 labour gain/noise path in OfflineAudioContext | Maximum scalar error 5.55 × 10⁻¹⁷. 117,504 controlled PCM samples matched. | Fixed calibration. Changing threshold and floor exposed 0.179 maximum scalar error until graph constants were brought back into agreement. |
| Limiter excitation | Native monitor graph, injected control with actual CycleRenderer | Maximum scalar error 1.11 × 10⁻¹⁶. 144 cut events, phase and 132,608 PCM samples matched. | The production graph has no public limiter replacement port. Fixed configured redline and generated carrier. |
| Extended RPM overlap | Native monitor graph, injected weights with actual CycleRenderer | Maximum weight error 1.11 × 10⁻¹⁶. 132,608 controlled PCM samples matched. | Assumed all banks. Removing ×1.5 produced a maximum weight error of 1 before implementing fallback. |
| Road coasting | Native compatible scalar subset, and a separate experimental scalar composition | Native subset 1.11 × 10⁻¹⁶ on restricted inputs. Full context diverged by 0.231029. Proposed scalar DAG matched target, blend and gain in 1,600 frames and seven synthetic boundaries. | Production lacks some inputs and a compatible target; no recorded road PCM comparison. |
| V6 tuning | Extracted source against experimental serialized dataflow | 2,448 frames. Zero observed Hz, cents and gain difference. | Audio interfaces stubbed. Stateful recurrence tested at the fixture boundary. |
| V7/V8 tuning | Extracted source against experimental serialized dataflow, then shared deterministic sine renderer | 29,700 frames. Zero observed Hz, cents and gain difference. 192,000 controlled PCM samples matched. | Sample-based registers, real voice allocation, custom preset apply/restore and room processing require separate tests. |
| Studio duration adapter | Manual 0.25 s and verified 250 ms adapter in a controlled browser fixture | 36,000 frames at 48 kHz. Zero maximum sample difference. | This validates the tested adapter and fixture only. |

The [native trials](recon.html) provide imported presets, measurement traces, synchronized listening and failure cases. [Maqam](maqam.html) provides the independent experimental graph, stochastic-free reference fixtures, pitch plots and A/B playback. Controlled PCM matches are numerical evidence for the particular audio test. Listening judgments and equivalence using the original recording libraries remain open.

## Timing and regression limits

The Node Maqam interpreter with tracing took approximately 2,516 µs median per V7 evaluation versus 217 µs for the extracted source and fixture. The interpreted graph allocates collections. Compile stable tables, preallocate scratch space and cache deterministic subgraphs before scheduling a real-time implementation. These data do not establish a production CPU budget. WIRE19 batch medians for the three native acoustic graphs ranged from approximately 2.9 to 13.8 µs per graph for the tested browser fixtures. Their empty-graph baselines were approximately 1.1–1.4 µs. Different hosts, control paths and measured boundaries prevent direct comparison.

The existing Stage 07 node and browser suite reruns passed eight of nine. The typed Rate of Change browser test timed out waiting for a release below −1 ratio/s. A diagnostic rerun observed a release of −0.522 ratio/s, with frame intervals around 83–233 ms. This shows sign preservation in an irregularly sampled run. Threshold observability remains a limitation. The corresponding numerical suite passed. [Raw suite reruns](node-test-reruns.json)

Three primary ownership defects were reproduced in browser tests. A shared volume source can leave the applied gain one edit behind. A V7 preset can display restored custom text while applying Rast. A V6 preset can display a custom interval while applying a fallback ratio. Preset round trips for the four documented native graph fixtures passed at their defined scope. The legacy tuning restore defects must be addressed before removing authoring access. [Ownership evidence](conflicts.md)

The audit browser script checks data discovery, source links, independent dependency views, transitive requirement selection, local decisions, JSON/CSV round trips and layout on 960, 1280 and 1440 CSS-pixel widths. See the [assertion results](audit-check-results.json). Private sound libraries, physical I/O, device scheduling, long-run allocation and representative headphones listening remain outside the measurement.
