# Stage 07 · Milestone 3

[Open Stage 07](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) · [Stage 06 reference](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-06/) · [Milestone 2 reference](https://github.com/QuantumEther/VerletDrift/tree/d8b7ce8edd48fbb028ca9079be3fa4d8348060ac/research/apex-composition-lab/stage-07)

## Share one extracted value

1. Open **Patch Studio**, select **Add nodes & controls**, and search for **MagnitudeIn**. Choose **WIRE19** to distribute the result to WIRE19 or Studio. Choose **Studio** when the source or consumers are part of a Studio patch.
2. Choose a **Reference unit**, then connect a verified quantity of that kind. The default is RPM/s. For example, a source of 0.005 rev/s² produces the number 0.3 in RPM/s.
3. Fan out the numeric output to Map Range nodes with scalar inputs or to Studio Map and Curve nodes. Each branch can choose its own scaling. The output is a plain number and carries no implied gain, percentage or normalization.

A single connection can still use the Milestone 2 **Connect with MagnitudeIn** edge action. The new node is useful when several destinations share one reference unit. A compatible reference edit updates its input binding in the same undo step. An incompatible edit is rejected. The node waits when its input is missing, muted or nonfinite. Downstream operators retain their own fallback policy.

## Quantity metadata

The following descriptors were checked against the actual host ranges and their consumers in the [Stage 06 source](https://github.com/QuantumEther/VerletDrift/blob/368727dc3763caa26d45976a26d36850a51a983d/research/apex-composition-lab/stage-06/index.html).

| Host endpoints | Verified metadata | Consumer |
| --- | --- | --- |
| Low-RPM threshold | Rotational speed in RPM | Engine labour threshold |
| Resonance Q | Filter quality factor | Lugging filter Q |
| Bayan fine detune | Pitch interval in cents | Reed frequency ratio |
| Bayan resolution | Duration in milliseconds | Root smoothing time |
| Engine convolution mix | Wet balance as a fraction | Engine FX branch mix |
| Reflection strength | Reflection strength as a fraction | Spatial reflection control |
| Road texture level | Road texture blend as a fraction | Rolling and coast layers |
| Spectrum shadow, midtone, highlight | Three separate response quantities expressed in percent | Spectral display curve |

Existing saved raw bindings retain raw transfer, even when both endpoints now have verified descriptions. A newly authored link uses the expanded classifier. Similar dimensions alone still do not authorize conversion.

## Persistence and runtime

The node stores its reference unit with its configuration. Both existing runtimes reuse the shared quantity registry and prepared inlet binding. WIRE19 reads the result through its ordered scalar evaluator. Studio reads it through its existing control evaluator, including at strike boundaries. A saved inlet must have a verified exact or equivalent-unit binding. Choosing the wrong dimension, leaving a raw inlet in an imported patch, or tampering with its reference is rejected during preparation.

The node uses the Stage 07 WIRE19 v3 and Studio v5 formats, including when a Studio group holds an unwired node. Existing node and link definitions are retained. Reverse Studio-to-WIRE19 routing and generalized unit arithmetic are outside this milestone.

## Verification

The Chromium browser test added both node variants through the real catalog and connected two destinations to each. WIRE19 delivered 0.3 to both branches from 0.005 rev/s². Studio delivered −0.3 to both branches from −0.005 rev/s². Reference edits switched the outputs to ±0.005, undo and redo restored the expected values, and muted inlets stopped emitting. Import rejected an unbound inlet atomically. The existing raw road texture route held 0.38 through both runtime reads. A newly authored route from that same quantity to Studio gain required an explicit map. A new 0.12-semitone WIRE19 cable reached the verified Bayan detune inlet as 12 cents.

The Stage 07 inspector fixture produced identical stereo PCM hashes for Stage 06 and the candidate. The Milestone 2 delay fixture again produced a zero maximum sample delta across both channels. Build, quantity, adapter, transport, acoustics and performance suites passed, including the existing controlled bell waveform null. These fixtures use controlled audio and do not represent private recordings or real-device listening.

Run from Stage 07:

```sh
node build.mjs --check
node quantities.test.cjs
node adapters.test.cjs
node inspector.test.cjs
node connections.test.cjs
node magnitude.test.cjs
node regressions.cjs
```

[Fan-out and metadata measurements](m3-verification.json)
