# Prepared control execution and cadence benchmark

## Two measured boundaries

The native Studio trial is a per-pass memo of pure local control reads. It uses a prepared dependency check against the validated composition and a reusable map capped by the graph's current nodes. It is off by default. Only the synchronous `audio.update` control pass is affected. Timed dispatch, LFO, external bridge values and scopes with an excluded dependency are left on the original read path. The map clears after every pass. Preparation and diagnostics remain separate from voice allocation and Worklet scheduling.

The native fan-out trial measures the existing Studio path and the same path with memo enabled. It uses a 41-node, 40-link typed graph and 70 output reads per batch pass. An outlying case with repeated long upstream paths makes cache reuse visible. The exact outputs are compared. A typical sparse patch can see a smaller benefit or an overhead. Profiling is optional and inclusive per-node time double-counts recursive descendants. It makes the work visible but changes its cost. Use the non-profiled comparison to compare costs, and the profiler to see what is being evaluated.

The browser lab uses repeatable virtual 60, 120, 144 and 240 Hz timestamps, plus irregular steps. It measures the work for interpreting and evaluating equivalent prepared and optimized scalar plans with multiple instruments, bounded nearest lookup, optional monitor writes and repeated edits. The reported budget comparisons measure CPU work against the chosen interval. A fast row cannot establish an actual browser's ability to sustain that display or audio rate. Plan-array bytes exclude VM structures. JS heap telemetry is approximate and may be unavailable. Cold and warm review results are included in machine-readable files.

## Reproduce on target hardware

Open [the benchmark](performance.html) on the Core Ultra 9 275HX and Apple M4. Run each configured cadence with the same graph size, instrument count and collection length. Repeat the most demanding trial with monitor and edits both on, then both off. Export JSON and record browser, CPU power mode and display setting. Keep the active window visible. Compare medians and tails, and check maximum numerical discrepancy before comparing speed. Run the native Studio **Prepared reads trial** independently with an audible fixture and reproduce the same editing gesture before comparing the reported totals.

In the measured native fan-out fixture, the median control pass moved from **1,475 µs to 25 µs** and P95 from **7,525 µs to 150 µs**. These values are per pass, measured in four-pass timing batches against 70 recursive reads. All end values matched exactly. The measurement favors repeat reads. A missing shareable subtree, timer quantization and CPU contention substantially change the ratio.

With eight synthetic 1,000-node instruments at the virtual 240 Hz cadence, P95 fell from **10,600 µs** interpreted to **200 µs** prepared and **100 µs** optimized. Seven of 300 prepared and optimized frames still crossed the virtual budget under repeated edits and concurrent browser load. Full execution and edit timing distributions and the actual retained arrays are in the results.

[Machine-readable results](performance-results.json)

The optional [topology drawing trial](graph-scale.html) measured 100, 250 and 500 synthetic operations. On the tested canvas at 500 operations, median draw times were about **175 µs** at topology detail and **13,950 µs** at full labels. This separates drawing density from computation and reinforces using navigation, groups and lower detail before expanding native graph size. It excludes DOM layout and production geometry. [Topology measurements](graph-scale-results.json)

## Real-time continuity

The dedicated Chromium test observes consecutive one-second blocks in a worklet tap connected to the existing mixed output. It uses the generated Stage I fixture and follows actual host simulation state while changing presentation. Initial orchestration, phase changes and actual output are distinct. Quiet windows, sample-frame gaps, individual sample steps, engine mode changes and AudioContext progress are reported. Without a loopback the test cannot measure OS or speaker underruns. Partial wall-clock coverage and feature builds used by the run are recorded explicitly.

```sh
# Serve the full checkout over loopback, then run from stage-07-phase-iv.
export NODE_PATH=/path/to/node_modules
export APEX_PHASE4_URL=http://127.0.0.1:3994/research/apex-composition-lab/stage-07/
APEX_CONTINUITY_SECONDS=600 node continuity.test.cjs
node phase4-browser.test.cjs
```
