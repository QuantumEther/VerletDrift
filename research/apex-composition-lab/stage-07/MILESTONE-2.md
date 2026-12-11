# Stage 07 · Milestone 2

[Open the application](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) · [Milestone 1 source at 065acb5](https://github.com/QuantumEther/VerletDrift/tree/065acb5afcc8519155d755a423042f5362985055/research/apex-composition-lab/stage-07) · [Stage 06 reference](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-06/)

## Authoring

- Connect compatible sockets as usual. When both endpoints declare the same verified quantity in equivalent units, the editor creates one cable with a unit conversion. **Quantity diagnostics** shows the source, factor, converted value, and effective destination value. The destination can still apply its existing clamp or smoothing.
- Use **Map Range** or Curve for intentional normalization, nonlinear transforms, or different quantities. WIRE19 keeps its explicit mapping dialog, including **Map next connection**. Studio requires an explicit mapping for new known mismatches. Previously saved raw cables keep their established transfer rules.
- For **MagnitudeIn**, select a source or cable, expand **Quantity diagnostics → Compare another input**, select a numeric Map or Curve inlet, choose a reference unit, then select **Connect with MagnitudeIn**. Both 0.005 rev/s² and 0.3 RPM/s yield 0.3 with reference RPM/s. Display formatting does not affect the stored operation.
- WIRE19 fraction/percent constants and Map ports have an optional quantity declaration. Assign **Amplitude gain** to a 35 percent constant before wiring it to a Studio gain inlet. An undeclared percentage follows the prior runtime rules. The two stock lugging time controls were verified against their consumers and use seconds.

| Connection | Newly authored behavior |
| --- | --- |
| Same verified quantity and representation | Direct scalar transfer. |
| Same verified quantity, equivalent units | Compile one scale factor. Conversion adds no clamp, offset or normalization. |
| Both quantities verified and distinct | Require explicit remapping, even for identical dimensions. Rotation rate and acoustic frequency have distinct meanings. |
| Incompatible dimensions with verified quantities | Reject a new direct cable or route through an explicit mapping. |
| Explicit MagnitudeIn | Apply the source-to-reference scale and emit a number through a numeric Map or Curve inlet. |
| Missing or ambiguous metadata | Use the existing WIRE19 literal-socket or Studio signal-class validation without inferring a scale. |
| Old saved connection | Keep raw transfer, old unit exceptions, clamps, and intentional maps. |

Supported linear representations include s/ms/min/h, verified fraction/percent, rpm/krpm/rev/s, m/s and km/h, degrees/rad, and pitch intervals in cents/semitones/octaves. The registry includes rotational acceleration for magnitude extraction. Audio, event and spectrum routes retain their own data types. WIRE19 remains upstream of Studio for cross-runtime control.

## Serialization and migration

Examples of the version 1 binding record:

```json
{"version":1,"kind":"unit","from":"ms","to":"s","quantity":"Duration"}
{"version":1,"kind":"magnitude","from":"rev/s²","referenceUnit":"rpm/s","quantity":"Rotational acceleration"}
```

New direct verified links have an **exact** binding. Unverified new links have a **raw** binding. Older links have no binding. An explicit remap remains an authored node, with its original input clamp, output endpoints, fallback or extrapolation. Only intent is saved. Preparation validates fields against the endpoints and derives the coefficient once. The evaluator applies it before the destination's existing behavior. Undo, redo and copy keep the binding. Reconnecting a magnitude cable preserves its reference when the new endpoints are eligible.

Typed WIRE19 exports use graph version 3. Typed Studio exports, including self-contained groups, use composition version 5. Older readers reject these versions rather than silently discard the binding. Untagged legacy data still exports in its existing v2/v4 format. Stage 07 accepts supported historical payloads, including WIRE19's raw unit exceptions and the earlier Studio migration. Mixed graphs preserve every old edge individually. There is no automatic migration.

The shared registry is in `quantities.js`. WIRE19 prepares adapters with its existing topological graph, and Studio prepares them with its existing typed model. Studio reads at the same live and event-latched points as before. The build derives the Stage 07 shell and three Studio modules from Stage 06, with targeted changes in the build scripts. The earlier application files remain separate. Build and test Milestone 1 by checking out the commit linked above and running its Stage 07 commands.

## Graph comparison

| Equivalent delay-control path | Control nodes | Control cables | Connection gestures |
| --- | ---: | ---: | ---: |
| 250 ms constant → Map Range (0–1,000 ms to 0–1 s) → delay time | 3 | 2 | 2 |
| 250 ms constant → unit adapter → delay time | 2 | 1 | 1 |
| Reduction | 1 (33%) | 1 (50%) | 1 (50%) |

The counts include both endpoints and assume nodes already exist. The old path also needs matching Map endpoints. The complete patch has six nodes and five cables before, and five nodes and four cables after. The two paths agree over the controlled interval. The Map can still behave differently outside that interval, so existing maps are retained.

[Before · Explicit Map Range](m2-explicit-map.png) · [After · Converted cable](m2-converted-cable.png)

## Limits and proposed Milestone 3

MagnitudeIn is an explicit edge adapter. A reusable node could be clearer for high fan-out or when the extracted signal needs its own name. This milestone tests the simpler edge form and its persistence. Coverage is limited to verified quantities, registered linear representations, and numeric Map/Curve inputs for extraction. It leaves affine and logarithmic conversions, unit-polymorphic arithmetic, automatic patch migration, additive modulation, and reverse Studio-to-WIRE19 routing for separate decisions.

1. Review real patches for repeated MagnitudeIn fan-out. If it is common, define a reusable node and its output type while preserving the edge syntax.
2. Expand verified endpoint metadata with executable consumer checks. Add patch fixtures for mixed typed/legacy links, clock boundaries and live restore.
3. Investigate parameter aliases and explicit modulation policy without changing ownership or old patch behavior. Gate new semantics on numerical, event, PCM and compatibility checks.
4. Measure whole-app overhead on actual hardware before considering scalar scheduling changes. Keep specialized runtimes while parity and authoring benefits are assessed.

[Regression and performance results](M2-VERIFICATION.md)
