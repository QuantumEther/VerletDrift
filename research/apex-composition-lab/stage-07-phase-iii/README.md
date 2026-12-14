# APEX Stage 07 · Phase III

Open [the research dashboard](index.html) and [technical report](report.html). The [Stage 07 synthesizer](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) runs on the existing Pages branch. Compatible presets load into the normal graph editors.

The research ZIP uses a repository-shaped directory tree. Extract it, then open the top-level **index.html**. The local math, gesture, execution, iteration and coverage pages work offline. If the browser restricts local files, from the extracted root run `python3 -m http.server 3976 --bind 127.0.0.1`, then open http://127.0.0.1:3976/. Tests that reproduce the native app require a full checkout and Chromium. Audio assets for original recordings are managed by the existing Sound Library.

## Try the entries

1. In the [live ownership demo](diagnostics.html) choose the diagnostics option on the welcome screen, then compare Master with another control. With a context initialized, inspect scheduled gain and the time constant separately from the observed AudioParam.
2. Choose **Typed operation** in WIRE19 or Studio's Add dialog. Pick an operation, set socket units and defaults, then **Apply operation**. For a cross-unit cable, author the connection through the editor to save its validated adapter.
3. Open [math examples](examples/index.html) for importable WIRE19/host presets and direct numeric comparison. Import the [Maqam pitch patch](examples/maqam-pitch-studio.json) through Studio's composition import. The tonic selector chooses between a fixed root and a tracked RPM mapping with a 10 Hz floor. Independent intervals and registers remain editable.
4. Open [the benchmark](benchmark.html) on each target machine and record browser, selected load, power mode and timing distributions. The benchmark uses CPU-side browser execution.
5. Edit and run [the iteration prototype](iteration.html), or select prerequisite families in [coverage](coverage.html). Both keep experimental state separate from the synthesizer.

## Evidence and scope

- [Baseline procedure and logs](BASELINE.md)
- [Operation contracts](operations.md)
- [Derivative timing and gesture tests](timing.md)
- [Native examples](examples/README.md)
- [Maqam operation inventory](maqam-operations.csv)
- [Individual control traces](parameter-audit-results.csv)
- [Capability counts and optimization](coverage-results.json)

The architecture preserves independent runtimes. WIRE19 owns host routes and signals. Studio reads a supported bridge and owns its local control, audio and event graph. The 48 entries in the shared registry are editor choices, including constants and selection. This count does not imply 48 capabilities missing from the original system or 48 newly reconstructible instruments.

Master, V6 and V7 are targeted repairs. The ownership inspector supports representative scheduled consumers and WIRE19 parameter provenance. It does not observe internal sample-by-sample worklet state. Existing graph caps and scheduling remain in place. The lab's prepared plans, iteration zones, temporal gesture classifier and collection kernels are isolated research.
