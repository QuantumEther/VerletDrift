# Graph execution research

Open [the browser benchmark](benchmark.html), select a graph size and topology or run the Maqam workloads. The page uses bundled deterministic fixtures and exports results as JSON. The [cloud measurements](execution-results.json) add isolated production runtime probes and system metadata.

## Compared boundaries

| Path | What changes |
|---|---|
| Interpreted scalar graph | Allocate a per-pass ID-to-value object and one argument array per node, dispatch by operation name, evaluate the nodes in source/topological order. |
| Prepared scalar tape | Validate IDs, arity, finite constants and topological dependencies before activation. Convert operation names and references to numeric opcodes and slot indices. Read/write preallocated Float64 scratch. |
| Optimized scalar tape | Use the prepared tape and also fold literal inputs, propagate their slot values, merge structurally identical pure operations and prune unreferenced pure calculations. Condition select remains eager in its upstream nodes. |
| Maqam source oracle | Extracted native V6/V7/V8 operations and controls, instrumented with simulated DOM, AudioParam and audio endpoints. Purpose-built composition with historical control semantics. |
| Maqam interpretation | Prior recursive modal JSON study, including dynamic lexical objects and collection loops. |
| Maqam prepared plans | Prevalidated known operations, specialized scalar functions, direct numeric lexical slots, preallocated instance scratch, and specialized map/flatMap/nearest loops. Evaluation still creates real output collections. The optimized variant folds pure constants and literal conditionals. Maqam conditionals keep the earlier study's lazy branches. |
| Production probes | Pinned baseline WIRE19 evaluator on multiply-add graphs and Studio's existing recursive scalar cable motion inspection on chains of 1, 10 and 46 maps. These include real runtime mechanisms the microbenchmark does not implement. |

The Maqam fixtures are bundled copies from the modularity audit at `c2c2a56` with its copied `maqam-engine.js`, `maqam-oracle.js` and `maqam-graph.js` sources in that order. No production audio algorithm or graph evaluator changed. No eval, generated source or Wasm is needed in either plan.

## Results

Headless Chromium 156.0.8078.79 on Linux x64, AMD EPYC 9V74 host model, five visible logical CPUs and a four-core cgroup quota. Node 24.22.3 started the harness. Warm-ups were excluded. The scalar fixtures cover six sizes, five topologies, and 64 input points for equality. A setup sample averages ten preparations. One evaluation sample is the batch elapsed time divided by its evaluation count. Per-workload batch length adapts upward when the browser timer is too coarse. P95, P99 and worst are distributions of batch averages. Batch timing reduces timer quantization and can conceal spikes inside a batch.

| 1,000-node topology | Interpreted median µs | Prepared median µs | Optimized median µs | Optimized P99 µs | Instructions after optimization |
|---|---:|---:|---:|---:|---:|
| Chain | 168 | 6.00 | 5.50 | 85.0 | 1,000 |
| Fan-out and fan-in | 172 | 3.75 | 5.00 | 16.5 | 1,000 |
| Conditional | 180 | 4.75 | 3.00 | 11.0 | 668 |
| Constants | 166 | 5.50 | 1.75 | 3.0 | 334 |
| Repeated with dead work | 188 | 5.00 | 2.00 | 19.5 | 335 |

Optimized scalar setup medians for those five 1,000-node fixtures were about 0.63–1.05 ms. The individual plan rebuild after editing the first coefficient took 0.90–1.60 ms. Preparing an edit left the previous output unchanged until the replacement was selected. Plan arrays for those workloads occupied 9,412–28,040 bytes, excluding JS structures and VM overhead. The dynamic interpretation performs an explicit ID value object allocation and potentially 1,000 argument arrays per evaluation. Scalar prepared execution has no explicit per-tick temporary allocations. Allocation optimization by the engine was not measured. Chromium's approximate JS heap increased during the suite; retained results, JIT, collector timing and unrelated VM allocations prevent interpreting this as a leak or per-node memory measurement.

| Modal workload | Source oracle median µs | Interpreted median µs | Prepared median µs | Folded median µs | Folded P99 µs |
|---|---:|---:|---:|---:|---:|
| V6 | 6.25 | 36.11 | 9.03 | 6.60 | 36.11 |
| V7 | 16.67 | 244.44 | 20.83 | 22.22 | 500.00 |

The best measured prepared variants eliminated 81.7% of the V6 median interpreter latency and 91.5% of the V7 median interpreter latency on these inputs, retaining exact outputs. The numerical input checksum and harness without graph work took roughly 0.011 µs median, near the timer resolution when extrapolated from its long batch. The prepared V7 without folding beat the folded variant in this run. Folding covered 15 V7 subexpressions and none in V6. The large speedup is consistent with avoiding runtime scope copies and dynamic operation dispatch. This comparison changes several mechanisms at once, so it does not isolate the individual contribution of each. The tail limits headroom in a shared browser VM. The source oracle timings include instrumentation and control simulation, and cannot be equated to production voice cost or compared directly to the previous Node timings.

At its production limit of 160 custom nodes, the pinned WIRE19 multiply-add fixture's median was 51.43 µs. At 46 maps the isolated scalar-path Studio diagnostic median was 17.14 µs. The native Studio graph caps at 48 custom nodes, and WIRE19 at 160 in the pinned baseline. The 1,000-node tapes are laboratory examples. The browser nearest test compared 64 targets on a 128-row sample table with identical results. It measured 4.00 µs median for a full scan and 0.063 µs median for the prepared lookup, after a 95.31 µs average table preparation. Adjacent tied scores can make lookup cost larger than a pure binary search, but the table is capped.

The 64 Maqam fixtures per version matched prepared outputs against the earlier interpreter exactly. Relative to the extracted native oracle they differed by at most 4.44 × 10⁻¹⁶ across the compared control-domain outputs. [The full-grid test](modal-plan.test.cjs) covers the prior audit's 2,448 V6 and 29,700 V7/V8 inputs. These are calculations and control values. No audio or device benchmarks accompany these numbers.

## Qualification and follow-up

A small checked evaluation plan and typed slots are sufficient for many pure graphs. Preserve unoptimized and optimized execution for diagnostics, and include renderer timer resolution, CPU affinity, power settings and unrelated load in performance reports. Run equal benchmark versions on both target computers. These data do not establish a safe workload budget for the Intel Core Ultra 9 275HX/RTX 5090 Laptop or Apple M4.

Perform type resolution, conversion factor choice, graph shape validation and resource compilation once at edit time where possible. Bind shared immutable tables by stable version. Publish prepared plans at defined safe boundaries, and keep a known valid plan active if preparation fails. Use explicit versioning for operation semantics and output quantity validation. Cache dependency changes only for pure, time-independent nodes. Route selected internal diagnostics to an observer so the optimizer keeps those nodes live while selected. Suppress neither state transitions nor events merely because the final numerical output is unchanged. Reject instantaneous loops, or insert an explicitly clocked previous-value edge. The optimizer's CSE/dead work applies solely to its hardcoded pure benchmark opcodes.

Keep the audio-rate path for DSP and smoothing on the audio clock or worklet. A simulation step owns physics updates, and timestamped input or music events use their own clock domains and a bounded handoff. Scalar graph evaluation can consume coherent snapshots at the configured control rate and commit parameter targets with smoothing. For a numerical UI display, read the latest snapshot rather than rescheduling evaluation. Assets load outside the render path, and voices using the old prepared snapshot can finish naturally. Do not move collection lookup to each audio sample or tie all the clocks to rAF.

Compiled graph replacement, cross-domain scheduling, memory growth under prolonged editing, actual scene costs and larger fixtures on the two target devices require separate verification. No production execution engine migration was undertaken.

## Reproduction

Run the browser page locally or open it from Pages. For the recorded native comparison, set `BASELINE_REPO` to a checkout at the audit commit before running `node execution-bench.cjs`. The script requires Playwright and defaults to `/usr/bin/chromium`; override with `CHROMIUM_PATH`. The pinned production test entry is instrumented only in its local server response. The source is not patched. Run `node modal-plan.test.cjs` for the full independent value comparison and `node iteration.test.cjs` for bounded collection cases.

The published JSON includes the actual clock readings, preparation and evaluation distributions, numerical equality checks and the exact baseline commit for the native probes.
