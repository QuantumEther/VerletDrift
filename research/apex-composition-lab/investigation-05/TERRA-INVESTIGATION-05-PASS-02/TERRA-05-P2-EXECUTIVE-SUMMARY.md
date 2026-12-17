# Investigation 05 — Pass 02

The second pass strengthens confidence in the tested group editing workflows and identifies two additional user-facing issues. The overall assessment is **more cautious for musical correctness and large graph editing**, with improved confidence in the specific duplication, persistence and resource-isolation cases that were exercised.

- **INV05-007** — connecting either one of Octave fold's two outputs makes both socket indicators look connected. Saved links remain correct.
- **INV05-008** — “Fit to source” after Absolute slip suggests the signed −1 to 1 range even though its input is a magnitude. A zero-slip signal mapped to 0.5 and produced sound. Manually using 0 to 1 restored zero output.
- **INV05-001 expanded** — an actual editor operation on a synthetic 14-node reconvergent graph took 4.75 seconds and undo took 3.76 seconds. An instrumented default-engine fixture showed a 3.69-second pause in control evaluation.
- **INV05-002 expanded** — the Map Bypass fallback problem also propagates through Transpose and can silence its downstream reed. Two independent UI runs restored sound when processing resumed.
- **INV05-005 expanded** — Library's zero-missing count also overlooked a missing bank referenced through a group Roots node.

Two independent copies kept their expected external connections and separately editable parameters. A shared generated bank could be pinned before duplication and changed for one copy while audio was running. Undo, redo, canceled import and a malformed import preserved the examined prior resources. Eight save/reopen cycles preserved one two-group graph and its view. Four deterministic seeds exercised 480 mixed operations, including 112 undo/redo pairs, without an observed graph invariant failure.

Three new musical projects are included. A pair of oscillators produced a measured approximately one-second beat. A manual-slip magnitude controlled a multiplied oscillator gain and exposed the source-range suggestion issue. A third patch numerically adds two bounded pitch values by repurposing cents and Map Range nodes. It illustrates an available workaround and its clamping limits. These are bounded generated examples. This pass did not establish historical polyphonic or acoustic parity.

A ScriptProcessor observer missed callbacks around edits. A separate AudioWorklet saw contiguous non-silent blocks while that happened. During the five-second UI stall in a related test, 1,727 observed blocks remained contiguous and non-silent. This does not establish physical speaker continuity or behavior on other hardware.

Further work has the greatest return in active-audio event histories, multi-group routing and trace accuracy, actual device and long-duration behavior, and measured Stage VI.3 reference comparisons. The full coverage ledger and correction record distinguish source observations, simulated graphs and editor interactions.

## Answers to the requested questions

1. **New knowledge** — two new visual/range findings, a multi-second UI stall and a control-evaluation pause, successful sampled group/resource isolation, and an audio-thread control for the observer-gap hypothesis.
2. **Changed conclusions** — confidence increased for the particular duplication and restore paths. The original socket and construction coverage was narrower than its headline counts could suggest. No original defect was disproved. Numerical addition is possible as a bounded workaround, so the expressiveness conclusion needs that qualification.
3. **Most consequential new defects** — incorrect source-fit bounds can produce unintended audible gain. The two-output indicator can mislead connection diagnosis.
4. **Broader existing defects** — state reconciliation stalls actual editor actions, bypass unavailability affects more than one receiver, and missing-bank accounting also omits a Roots-linked bank.
5. **Additional architectural limitations** — generic type ranges do not convey the output domain of a transformation, and controller evaluation shares the blocked main-thread scheduling boundary. The tested duplication model is a positive capability within flat graph limits.
6. **Insufficiently investigated** — the complete interactive compatibility matrix, many simultaneous groups, long audio and memory runs, import cancellation at every phase, private assets, device behavior, and historical musical parity.
7. **Greatest immediate return** — repair and regression-test state reconciliation and fallback/range semantics using the minimized projects, followed by musician-guided testing and measured active-audio behavior.
8. **Overall assessment** — more cautious about predictable musical control and responsiveness, more confident in the specific group and resource scenarios now tested.
9. **Most surprising** — a 14-node graph can stall an unrelated edit for several seconds while the independent audio observer continues to receive non-silent blocks.
10. **With substantially more time** — test complex authoring and audio on real devices, run long randomized state/resource sequences, validate source-specific ranges across every socket, and compare representative Stage VI.3 instruments with controlled output recordings.
