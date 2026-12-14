# Phase III integration and next phase

## Trace ownership before changing delivery

Each tracked control has a manual or preset base. The evaluator observes one valid graph writer at a scalar destination and retains the original fallback and clamp rules. The effective value then reaches a particular consumer. The consumer can use a further mix factor, gate, or scheduled time constant. The ownership inspector separates those values and shows the writer and edge where present. A retained AudioParam or a sample during slew is evidence about that endpoint, with its own clock.

The Master repair moves scheduling to the post-evaluation consumer boundary. The host's 0.65 multiplier and 25 ms smoothing remain the same. V7 stores an explicit committed custom scale separately from the draft degree field. V6 restores the effective ratio before replaying the rest of the preset and reconciles the cents display with it. Historical V7 presets without that explicit state can only recover a custom table in cases supported by their existing chord data. Arbitrarily edited older custom chords can remain ambiguous. [Runtime methods and results](runtime-integrity.md)

## One operation contract, two owners

Both runtimes compile a versioned Foundation node configuration against the shared quantities and operations libraries. Existing nodes retain their own contracts. Comparison enforces compatible semantic quantities. Boolean values keep their type and need a Boolean input. Exact or linearly convertible quantities can connect with explicit serialized adapter metadata. Operations reject missing or invalid connected values before those values reach DSP. Existing consumer fallback still applies when an invalid control driver produces no value.

WIRE19 uses its existing per-frame topological sweep. Studio retains its demand-driven numeric reads, event latching and 32 ms minimum interval for periodic audio parameter updates. The WIRE19-to-Studio bridge delivers scalar results through its existing host reference. Cross-runtime writer authority still belongs to the original target owner. The typed Select chooses a value. Both upstream branches can be evaluated under either runtime's current scheduling. [Operation contracts](operations.md)

The authoring work fits within the existing editor. A single configurable node contains operation selection and editable defaults, quantities and units. A type edit with incompatible connected ports is rejected before application. Valid edit, save and import go through runtime validation and the existing history mechanisms. WIRE19 foundation configs use versioned operation payloads. Studio patches containing Foundation export as schema version 6 and keep explicit typed cables. Legacy patches retain their earlier shapes.

## Reconstruction evidence

| Experiment | What the graph does | Native evidence and limit |
|---|---|---|
| A · RPM gain | Maps RPM, squares a normalized ratio, and maps/clamps to an amplitude gain | WIRE19 preset round trip. Direct calculation matched the tested points. |
| B · Conditional acoustic value | Compares RPM and throttle, computes AND and selects between gain values | WIRE19 editor connection turned a .3 fallback into .8. Tests included values on both sides of both thresholds. |
| C · Throttle gesture | Detects positive and negative typed throttle rate and applies Boolean gating | Native import, signed comparison and pp/s bridge measured. One-shot dwell, hysteresis and cooldown run in the isolated sequence lab. |
| D · Maqam pitch | Selects fixed or tracked tonic, multiplies a register factor and expands four explicit intervals | Studio reconstructed 96 pitch targets with zero measured Hz error in the controlled comparison. Tables, nearest selection, clocks and timbre remain separate. |
| E · Editable mathematical relationship | Converts cents into a frequency ratio with a typed constant | Native editor and WIRE19 round trip. The editable formula and direct answer are shown in the math examples. |

[Native graph presets and results](examples/index.html) · [Gesture evidence](gesture-native-results.json) · [Maqam operation matrix](maqam-operations.csv)

The experimental V7 graph contains 39 identifiers with the structural group, or 38 operations without it. The matrix records exact scalar kernels, compatible compositions, partial semantics and unresolved operations separately. In particular, integer bitwise XOR, mixed scalars/records/lists and stateful phrase and nearest-table algorithms require additional contracts. The native pitch patch replaces a physically meaningful subset at the measured target boundary.

## Execution and iteration findings

Isolated benchmarks compare the prior interpreter, prepared instruction order and optimized plans. Constant propagation, elimination and common expression reuse are useful only when there is work to remove. A prepared plan can tie or beat a more aggressively optimized plan on a particular workload. Treat preparation and edits separately from evaluation, and preserve stable identities for state, events, diagnostics and tails.

The collection prototype demonstrates transformations, reduction and deterministic nearest selection. The first production extension should use immutable typed, bounded tables and auditable specialized kernels. A future zone can expose current row, index, accumulator and output. Bound nested work at preparation time, retain state by stable element identity and require explicit latency for feedback. Pay attention to reset, muted routes and recompilation. [Execution lab](benchmark.html) · [Iteration prototype](iteration.html)

The measured production graph constraints remain 160 custom WIRE19 nodes and 240 cables, and 48 Studio nodes and 120 cables per patch. The benchmark includes graphs beyond those limits to measure experimental kernels. Hardware timing and scheduling on the Intel Core Ultra laptop and Apple M4 require local runs. Browser timestamps, CPU quota, memory reads and batch timing establish only the measured environment.

## Coverage and next phase

The independent dependency closure reproduced the nine quoted frequencies and the exact best ten-family result of 15 out of 38 eligible behaviours. The updated solver includes direct and transitive frequency, immediate and prerequisite-assisted marginal gains, scope and estimated cost. An implementation of scalar arithmetic, comparisons and logic increases what can be composed. It does not by itself complete any of the original 38 grouped residuals if their unrelated prerequisites remain missing. [Coverage explorer](coverage.html)

1. Trial a timestamped gesture source with an explicit gate-to-event contract at the existing host boundary. Evaluate actual pedal-sampling observability and preserve the signed derivative contract. Make a throttle blip an opt-in graph experiment first.
2. Introduce immutable typed tables, nearest selection and deterministic reduction for a V7 tuning proof. Keep degree table persistence, stable index and tie policy in focus. Start with the existing custom scale and one alternate bank and test voice targets before routing real recordings.
3. Expand provenance to additional independent parameters and quantify source-only propagation beyond Master. Keep any replacement of GUI controls gated on matched sample-bank audio and legacy preset restores.
4. Evaluate a prepared native control evaluator behind an explicit opt-in with unchanged graph semantics, before considering a production switch. Keep arrays and feedback opt-in, with independent state and bounded resource budgets.

Fixed tonic, cents interval and register controls are now candidates for promotion to parameters on a composed group once the dependencies above are evaluated. Full Maqam transport, orchestration, gain normalization from collections, matched sample selection and timed voice allocation remain substantial work.
