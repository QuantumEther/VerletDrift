# State, collections and iteration

Open [the isolated lab](iteration.html). Edit a cents collection and sample rows. **Transform** converts cents to a ratio, multiplies by root Hz, and selects a sample by absolute distance in cents. **Compare searches** runs the full scan and prepared sorted lookup on the same inputs. Results expose the selected sample and proposed playback rate. The rod track steps an editable set of physical positions through distance, exponential attenuation, hysteresis and a cooldown-protected rising edge. The graph labels show the processing stages and their data order. The prototype has no arbitrary body source editor.

## Execution contract

| Operation | Output and order | Failure and bounds |
|---|---|---|
| Editable table and constant list | Snapshot ordered rows at Apply. Row ID persists across sorting. Editing preserves units declared for each column. | Limit inputs to 128 rows here. Validate finite numerical fields, unique nonempty names and supported units before applying. |
| Range and checked At | Ascending integer indices from 0. Return validity separately from value. | Reject negative, fractional or oversized length. An invalid index yields an invalid result. |
| Concat, Slice, Reverse and Length | Preserve row identity and explicit order. A reversed or sorted table has the source row identity plus a new position. | Check final capacity on concatenation. The preview has immutable copies at edit boundaries. |
| Min, Max, Argmin and Argmax | Rank a finite metric in one declared quantity. First row wins exact ties. Empty lists have an explicit missing result. | Reject NaN/Infinity. Do not invent a row at index zero. |
| Map, Filter and FlatMap | Enumerate ordered input with `row` and `index` slots. Map returns one output per item. Filter preserves relative order. FlatMap appends bounded output rows in source order. | Bound input/output capacity. Use declared static upper bounds for nested products. |
| Reduce | Pass current accumulation value in order. Require initial value and stable numeric reduction semantics. | Empty input gives the initial value. Pairwise/parallel summation can change floating-point order and needs an explicit mode. |
| For Each and Bounded For / Repeat | Bounded For evaluates explicit indices. A purpose-built zone can produce a table, sum or event schedule. Iteration index drives a body selected through a fixed operation catalog. | No JavaScript snippets in a saved graph. Charge the product of static cardinality bounds when nesting. |
| Nearest | Linear scan supports an arbitrary typed metric. Prepared lookup uses a sorted scalar coordinate and signed adjacent distances. | Prepared nearest only applies to monotonic static coordinates. Tie by original row index. Walk additional equal-score neighbors if float64 rounds distinct positions to identical distances. |

The prototype implements bounded map, filter, flatMap, reduce, repeat, checked access, stable sort and full/ordered nearest lookup. Its shared budget allows up to 128 items per collection, four nested levels and at most 16,384 visits per pass. A cooperative cancel signal is read between visits. A synchronous JavaScript loop cannot receive a later UI click until it yields. For larger offline jobs, use a chunked worker with cancellation and publish the complete revision atomically. The rod scanner commits the new latch table after all rows validate. An invalid row, duplicate ID, non-increasing time or cancellation leaves its prior state intact.

## Clocked state

Use a state snapshot and two phases for shared evaluation. First read previous slots and evaluate the topologically sorted pure graph exactly once for this revision. Then commit staged state changes in stable graph order. An explicit Delayed edge reads the previous committed value for the declared clock. Reject cycles that would depend on state written in the same cycle.

| Proposed state | Initialization | Runtime transition |
|---|---|---|
| Previous Value / Memory | User-supplied typed initial value, or explicit invalid until first accepted sample. | Output previous sample and stage the latest. Freeze on duplicate timestamps. |
| Accumulator / Integrator | Specified typed zero or initial value. | Apply chosen numerical integration rule with actual elapsed time. Document missing, duplicate and long-gap behaviour separately. |
| Counter / Timer | Zero counter, inactive elapsed state. | Count accepted edges. Time uses its owner clock and start/stop semantics, including pause and resume. |
| Sample and Hold | Initial value. | Latch source only at a designated event. Specify what happens when data and event arrive on the same revision. |
| Delay | Bounded sample/timestamp ring. | Advance at declared rate. Reset/prime on reconnect unless clock owner supplies continuity and compatible history. |
| Rising / Falling Edge / Change | Initial condition from first sample, no startup fire by default. | Compare against previous accepted state. Distinguish invalid input and Boolean false. |
| Hysteresis | Initialize from explicitly chosen reference sample or stable false. | Require valid lower and upper thresholds, hold inside the band. |
| Cooldown | Initially armed. | Timestamp a successful emitted event. For missed edges during cooldown, define whether to drop, queue latest or emit on rearm. |
| State Machine | Named initial state and explicit transition table. | Evaluate ordered guards. Allow one transition per tick unless a bounded transition count is declared. |

A shared node group creates independent state per instance. A per-row state key combines persistent group instance, iteration-zone ID and stable row ID. On edit transfer compatible slots by typed stable key, initialization generation and clock identity. If an input or clock changed materially, reset deliberately. Disconnect removes work; on reconnect avoid manufacturing edges from stale values. Choose freeze-on-bypass or continue-on-bypass per node, and expose that choice. Do not persist timestamps, audio envelopes or buffers by default. Persist configuration and optional musical state as a separate versioned, bounded snapshot. Reset on incompatible state schema. The example rod scanner freezes on invalid time, removes retired rows, holds between thresholds and drops rising edges that happen in cooldown.

## Editor and scheduler proposal

Represent each iteration zone as a labeled subgraph with collection and fixed capture inputs, a typed `row` port, integer `index` port and result/cardinality output. Show the maximum nested work on its border and provide preview of intermediate values by selected row ID. Only stateless operations should be available inside the first production zone. A future per-row duration or gate can be enabled after state identity and resource budgets are established. Clearly label the loop order, active row and missing-result policy.

For the tuning example, build target Hz by converting a cents table to ratios and multiplying by a typed frequency. Reuse a validated sample root table and ordered nearest kernel. Endpoint playback may use resource handles, voice limits and event clock scheduling. Keep actual allocation, streaming and DSP inside the native processor. For rods, publish a frame of timestamped excitation and note targets. Commit them once after selecting voices. Prepared kernels can cache immutable sorted coordinates, reuse typed numeric scratch and batch work at suitable control cadence. A 240 Hz display target does not mean every table must be scanned at 240 Hz, and browser rAF should not drive audio or timestamped MIDI.

## Verification

Run `node iteration.test.cjs` from this directory for capacity, empty lists, invalid access, cancellation, tie and search agreement, scanner reset and independent instances. The [browser benchmark data](execution-results.json) also records the tuning lab's prepared/full-search equality and native UI editing checks. These experiments operate on generated tables and do not load recorded instruments.
