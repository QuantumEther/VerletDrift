# Investigation 05 — node system integrity, expressiveness and scalability

## Baseline and method

Investigated the isolated archive of commit 3b7a7abeda45cc0736f001659c142f5f2c1eae36 on the specified feature branch. Its remote branch tip matched. The default remote HEAD was a separate smoke backup branch. The local page identified M4.4 SmartCG-1. Chromium 156 headless on Debian 13 used a 1440 × 1000 viewport. Generated demo sounds and independently generated WAVs supplied the audio. The public page returned a proxy 403. The Debian executor did not provide a physical listening reference.

Pass A recorded the normal cockpit and Build workflow before consulting source. Pass B inspected the actual served inline implementation and its split-file counterparts. It exercised the production compiler and evaluator under synthetic graphs, then authored and operated fresh graphs through the visible UI. Pass C separated method errors from product behavior and reproduced high-value issues with comparison cases. See INVESTIGATION-05-CHECKPOINT and INDEPENDENT-VERIFICATION.md.

## Coverage by work package

| Work | Executed | Remaining limits |
| --- | --- | --- |
| A. Node inventory | 41 kinds, internal IDs, socket domains, defaults, category and palette visibility, parameter ranges and main dependencies | Full behavioral descriptors for every hidden field, factory-only configuration and local state |
| B. Compatibility | 1,845 ordered output-to-input pairs with named output selection and candidate execution, plus representative visible connections | Full interactive pair matrix, all connected-state conflicts, imported state, runtime outcomes for each pair |
| C. Math | 80 independent vectors, four invalid parameter checks, controller at idle and speed, measured oscillator and reed periods | Complete per-node numerical and temporal sweep including register transition hysteresis and all DSP |
| D. Transactions | Seeded wire edits, invalid replacement rollback, explicit undo/redo and graph invariants | Arbitrary edit interleavings, long histories and async recovery |
| E. SmartCG-1 | Two clean inline/trace passes, graph neutrality, port publication failure and repaired comparison | Multiple open groups under live audio, duplication, view persistence matrix, detailed interface reorder testing |
| F. Routing | Solver outputs and endpoint/card invariants on 212 synthetic routes, obstructed waypoint suspension, Frozen plus Layout Lock in UI | Human drag precision, crossings and z-order visual assessment, all lock/suspend combinations |
| G. Construction | Twelve challenges attempted with saved projects. Grouped-instance semantics and exact default acoustic/effect parity are partial | Independent native grouped instruments and repeated manual tests by other users |
| H. Audio | Rendered analyser buffers for oscillator and two reed branches, stop decay, controller swap and map bypass | Physical output, stereo channels, timing stress, clipping sweeps and acoustic judgment |
| I. Resources | Two WAVs, bound and independent selections, clean reopen without bank and digest relink | Master folder, cancellation, multi-bank stress, recorded engine interchange |
| J. Stateful | Eight deterministic seeds, 800 candidate edits and 380 graph permutation comparisons | UI sequence grammar, coalescing, races and parallel import/edit |
| K. Scaling | Compiler chain, deliberately reconvergent edit graph and isolated router with multiple geometries | Actual foreground editor latency and long-term heap/rack growth at high sustained loads |
| L. User experience | First-use notes, semantic overview, palette, inspector, trace and practical construction | Accessibility beyond keyboard socket activation, viewport sweeps and user study |
| M. Stage VI.3 | Static historical capability map tied to the archived README and current node kinds | Side-by-side rendered reference projects and musical parity |

One matrix fixture cannot exist with its two motor nodes. Counts document the test result rather than infer an application rejection for that particular socket pair. Generic “Number” input, numeric domains and adapters do not establish quantity correctness by themselves. A successful adapter transaction inserts a persistent, explicit Map Range node, and some numeric mismatches require intentional mapping.

## Engineering findings

The core topology model held up for the tested forward graphs. Successful wires produced an ordered dependency list and valid reachability. Invalid replacement left the old cable and history intact in the representative UI case. The design decision to validate a cloned candidate before committing changes is worth preserving.

Graph installation is more fragile than graph compilation. The state-preservation signature recursively traverses and serializes all incoming ancestors. The repeated graph fixture reveals a cost determined by the number and depth of paths, even when the number of nodes is small. Timing evidence and the instrumented check are in PERFORMANCE-REPORT.md.

The control/data boundary needs a firmer contract. In the baseline, a bypassed map falls back successfully at an oscillator but produces an unavailable pitch at a cabled reed sampler. Audio traces omit non-audio ancestors of audio nodes. Library's missing counter omits missing typed Reed sampler and Roots resources. These cases are particularly harmful because the user can see a coherent graph with feedback that contradicts how it behaves.

Groups publish underlying node sockets with stable IDs and retain a common execution graph. This makes the inline/inside projection useful. It also exposes a weak allocator validation boundary and leaves future nesting and reusable instances to be designed explicitly. Port metadata should be repairable at open rather than fail on the next edit.

## Direct answers to the final assessment

1. **Trust as a musical construction environment.** Yes for the small generated patches and actions exercised. No broad trust claim for larger live edits, absent-resource recovery or complex authored instruments.
2. **Demonstrably reliable.** Candidate rollback, acyclic planning, representative undo and redo, wired pitches, multiple generated registers, local save/open, and the tested direct audio routes.
3. **Promising but insufficiently verified.** Long-running Web Audio, realistic imports, visual routing under dense motion, and grouped duplication while playing.
4. **Misleading behavior.** Bypass promises destination-default use even when a wired reed falls silent. “Upstream dependencies” for an audio publication omits controlling branches. Library can say zero missing with required banks absent.
5. **Understanding without code.** Small patches are understandable with the inspector and trace. The user must experiment for unavailable signals, default takeover, type inference and bank ownership.
6. **Predicting reconnections.** Matching typed sockets are generally predictable. Legacy automatic maps, inferred output ranges and per-receiver behavior of missing values add uncertainty.
7. **Graph versus runtime.** The sampled audio topology tracked graph connections. Silver bullets such as audio reachability and a moving meter only describe parts of runtime state. Gate, pitch, bank and master-path diagnostics are also required.
8. **Vehicle-independent instruments.** Proven for three generated scalar-pitch branches. Live vehicle-specific behavior remains encapsulated in specialized inputs and processors. General polyphonic instruments were not established.
9. **SmartCG-1 and context.** Inline expansion and published slot traces preserve meaningful context. Output scope and offscreen navigation still leave work for diagnosing interactions.
10. **Substantially larger compositions.** The measured installation bottleneck and flat graph limits make current architecture unsuitable as-is. The tested solver and compiler alone do not set the practical limit.
11. **Highest leverage primitives.** Unit-aware math, explicit normalized conversion, comparison/selection, curves, smoothing/hysteresis, timestamped note events and voice ownership.
12. **Historical capabilities not reproducible with visible primitives.** Shared MIDI/acoustic-field transport with polyphonic identities, independent multivoice manuals, spectral imprint, modal body excitation and Cathedral Field acoustics need new runtime functionality or specialized DSP.
13. **Five most consequential findings.** Reconvergent edit cost, sampler bypass silence, incomplete output trace, invalid group allocator on import and missing-bank summary mismatch.
14. **Next milestone.** Stabilize control state reconciliation, fallback semantics, import validation and complete diagnostics. Validate those with representative authored projects before raising capacity.
15. **Decisions to retain.** Compile-before-commit, typed sockets, explicit maps, physical units, generated examples, local resource identity and graph-neutral group views.
16. **Local versus architectural changes.** Fix allocator validation, diagnostics enumeration and trace labels locally. Define system-wide contracts for unavailable signals, resource ownership, instrument instancing and event timing.
17. **Unexpected finding.** A compact reconvergent graph made edit reconciliation substantially slower than compilation of a much larger chain. Path duplication and nested JSON string escaping explain the difference.
18. **Uncertainty.** Platform deployment, real recordings, sustained resource churn, physical audio, timing anomalies, complete UI connectivity, device performance and historical musical parity.

## Read the evidence

DEFECT-REGISTER.json has stable IDs. COMPATIBILITY-MATRIX.csv contains raw socket rows. TEST-HARNESS contains the exact procedures. EXAMPLE-PROJECTS contains the authored and diagnostic fixtures. The interactive report embeds a register, compatibility lookup, timings and screenshots for offline review.
