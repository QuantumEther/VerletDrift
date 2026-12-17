# New findings and expanded scope

Baseline is the unmodified local M4.4 application at 3b7a7abeda45cc0736f001659c142f5f2c1eae36. Stable IDs continue from Pass 01. JSON provides the full records.

## INV05-007 — Octave fold displays both output sockets as connected

**S3, confirmed.** The node has Folded and Unfolded outputs. Connecting only Folded causes both socket indicators to be filled. Connecting only Unfolded does the same. Each independent graph contained exactly one link with the correct source port, and the appearance persisted after saving and reopening. The cable and values remain port-specific, so this evidence concerns the visual connected-state indicator.

The jack renderer marks an output used when any connection has the node as source. It does not compare the link's output port. This is confusing when checking two register paths. Compare the saved minimized examples in projects, screenshot evidence and scripts/dual-socket.mjs. Count connected links by node and source port in a regression test.

## INV05-008 — Fit to source uses the signed range after Absolute slip

**S2, confirmed.** Start with projects/slip-expression.json and Play notes. At a manual slip of zero, the Absolute slip output is zero. Its downstream Map Range displays “Suggested source −1 to 1” and maps that zero to 0.5. The multiplied gain is 0.2 with the other ratio at 0.4, and the oscillator remains audible. Selecting “Fit to source” repeats those bounds. In two clean sessions, changing Map's From value to zero produced zero gain and silence. Both +0.5 and −0.5 then produced the same expected 0.2 gain, and the correction survived reopen.

The Map calculations are correct for the displayed settings. The surprise is that automatic fitting uses the generic signed Slip ratio type after a node explicitly described as magnitude. The bounds are labeled suggested, so a knowledgeable user can inspect and edit them. This is a source-specific suggestion and default that uses half the available mapping range. The experiment is a manual slip signal, not real vehicle telemetry. Evidence is in evidence/slip-expression.json and evidence/slip-fit-control.json.

The rangeOf function infers generic type ranges instead of a source-specific output domain. A separate lower-level survey also showed 1,000 Hz Pitch constant and 2,000 Hz Transpose outputs above the suggested 65–520 Hz range, so maps fitted to those suggestions clamp them. Those values demonstrate the broader limitation of suggestions. They do not prove every clamped result is a defect. Regressions should distinguish suggested musical ranges from strict physical output bounds and make clamping and output scope clear.

## Pass 01 findings with expanded scope

- **INV05-001, graph installation cost.** A synthetic 14-node/24-link reconvergent fixture took 4.75 seconds to add an unrelated control and 3.76 seconds to undo in the actual editor. A separate 13-node fixture took 1.31 seconds and the 14-node fixture 4.87 seconds in direct installs. These are individual timings on the specified headless machine, not a population benchmark. During a five-second UI stall, a separate AudioWorklet observer saw 1,727 consecutive non-silent audio blocks. That controlled test did not demonstrate an audio interruption. A separate default-engine graph with the same unrelated reconvergence showed a 3.69-second gap between instrumented control evaluations. Opening the palette releases held throttle, so the test does not show acceleration through the stall.
- **INV05-002, bypass.** A second actual UI construction placed a Map upstream of Transpose, which fed one reed. In two clean runs, bypass made Transpose and the reed unavailable and the reed's measured signal decayed to zero. Restoring processing restored the target and signal. The other reed kept playing. Evaluator probes showed the same unavailable propagation through Octave fold, Note tracking and Firing frequency. Oscillator, Sampler, Low-pass, Gain, Stereo field and Engine tone fell back to their own local values.
- **INV05-005, missing-resource count.** Reopening a project without a bank referenced by a published Roots source reproduced “0 missing” in Library while the attached sampler reported Missing bank. Reimporting the matching folder restored the shared identity.

## Newly tested without an observed defect

Connected and independent group duplicates preserved their respective external inputs through live duplicate, undo, redo, removal, and reopen. A copied gain and bank assignment were independently editable. Two expanded groups retained graph JSON and audio rack identities during tracing and collapse in the sampled session. A deliberately broken WAV import and a 32-file import canceled during playback reported their respective errors while the prior bank and active samplers remained assigned.

A single successful result does not prove all group, resource or timing combinations. The detailed coverage ledger lists the actual tests and limitations.
