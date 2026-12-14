# APEX connection atlas

[Open the matrix](index.html) and choose **Throttle → Map Range** to replay the investigation. Select a row to see the endpoint types, the validator message and the shortest tested route. A check mark identifies a rendered socket trial. **New Stage 08 options** filters the same physical endpoint pairs to changed eligibility.

## Why a throttle cable looked broken

| Destination | Vehicle throttle in Stage 07 | Instrument throttle in Stage 07 | Stage 08 construction |
|---|---|---|---|
| Map to units | Raw ratio passes | Reverse boundary | Use the equivalent vehicle signal when prompted |
| Classic Map Range | Raw ratio passes | Reverse boundary | Same vehicle substitution |
| Typed Map Range, input A | Throttle opening differs from Proportion | Reverse boundary is checked first | Confirm the fresh input declaration and review endpoints. For local throttle also confirm the vehicle source |
| Numeric / Event Map Range | Raw number passes | Raw number passes | Connect directly. Review the numerical endpoints |

Both throttle sources describe the opening as a fraction. The classic input accepts an undeclared ratio. Its matching wire carries the number directly. Typed Map Range starts with **Proportion**. The quantity registry distinguishes these two semantic roles even though both are dimensionless. That distinction prevents accidental reinterpretation of other ratios such as gain or wet balance. A fresh typed mapper can instead adopt the source quantity explicitly.

The earlier Studio routing test sent any pair involving a Studio node to its own destination lookup. A WIRE19 input has no entry there. The message “Choose a compatible input” hid that ownership boundary. The assisted path substitutes the vehicle source with consent. A local LFO still cannot write backward to a global input. For local instruments choose instrument math, keep the source local and expose the desired parameter through the group. The numeric Studio mapper accepts both sources because the forward bridge can read a host value and its Value input permits raw numeric transfer. Its factory input span is 0–320. Set that to **0–1** for throttle.

## Scope and denominator

The baseline is Stage 07 at `ac81dd575d68729b4e4ea1dd65db3dd51b798e58`. The inventory reads the unfiltered Add Node control in a clean Chromium session. Its 325 entries include 193 host parameters, vehicle signals, the individual operation pickers and three composite inserts. The eight exact label collisions are Subtract, Multiply, Divide, Map Range, Spectral imprint, Engine RPM, Engine load and Throttle. The first four mix older functions with typed operations. Spectral imprint names a parameter and a processor. The last three each have vehicle and instrument readers. The recaptured Stage 08 menu has 373 distinct labels across 373 choices. Legacy offset still compiles historical presets and has no Add Node entry. Group creation wraps existing components through a selection command.

The three mechanism inserts expose 30 input aliases and 18 output aliases on existing nodes. Their real group declarations and concrete member endpoints are in `inventory.json → proxies`. A patch can also expose any eligible child port. Aliases share the member validator and are counted once at the underlying type level. The separate nested-group trial checks boundary exposure, outlet-first ordering, cut, reconnection, occupied single-input replacement and restoration.

The inventory expands distinct Studio Foundation operations, collection transforms and reductions, detector input choices, typed derivative profiles, MagnitudeIn units, stock constant units and selected configured maps. [Stage 08’s 373 menu entries](menu-08.json) include 48 instrument math shortcuts that select the corresponding Studio operations. The matrix covers 509 node configurations. It samples continuous settings and unit declarations. Composite graphs, all possible nested configurations, uploaded resources and the Cartesian product of all custom semantic labels are outside this denominator.

| Source → destination | Pairs evaluated | Stage 07 accepted and JSON recompiled |
|---|---:|---:|
| WIRE19 → WIRE19 | 126,711 | 69,024 |
| WIRE19 → Studio | 76,893 | 10,711 |
| Studio → WIRE19 | 45,279 | 0 |
| Studio → Studio | 27,477 | 2,714 |
| Recorded blip → recorded blip | 221 | 82 |
| Total | 276,581 | 82,531 |

The two general graph stores contribute 490 outputs × 564 inputs. The detector contributes 17 outputs × 13 inputs under its own link grammar. It cannot offer cross-editor sockets. The matrix excludes the 15,958 cross-editor combinations. A source and destination of the same operation use two instances, while a host control has a single identity and rejects a self-loop.

Of 82,531 accepted drafts, 31,622 use direct wiring, 222 use representation conversion, 50,386 use an inserted mapping and 301 configure the legacy rate input. **24,398 direct cables carry raw numbers.** Their successful round trip proves structural compatibility only. Legacy range clipping can erase variation. A separate saturation tag marks possible excursions where ranges are declared.

Of 194,050 refused pairs, 127,141 have intentional restrictions, 2,113 match exactly or convert by scale across the reverse boundary and 64,796 are unresolved. The latter includes 64,795 with insufficient semantic metadata and one matching Q descriptor with conflicting socket tags. This is a count of port pairs including many shared implementation paths. Class F, G, I or J requires evidence beyond an unexplained or semantically ambiguous refusal. A zero count in these classes cannot rule out additional failures.

## Stage 08 eligibility

The canvas offered **125,300 of 276,581** pairs, retaining all 82,531 previous paths. The **42,769** new offers comprise 12,912 within WIRE19, 18,184 forward into Studio, 10,917 within Studio and 756 source substitutions from Studio toward WIRE19. Of the new options, 15 address verified reverse-compatible pairs, 200 have unresolved metadata, and 42,554 can offer an alternative to an intentionally restricted direct cable. For instance the user can review an explicit map between two different quantities. No new reverse runtime bridge is implied.

For the eight original throttle cases, the baseline admits four and Stage 08 completes all eight with the necessary confirmation actions. The new paths are a typed declaration for vehicle throttle and three substitutions for local throttle, including one that also configures the typed map.

## Five ports with no baseline witness

[Compiler witnesses by node](examples.json) record each available operand and output independently. They establish the smallest accepted cable or mapped pair in the sampled set. They cannot establish an end-to-end acoustic path through arbitrary combinations of those edges.

- Both typed Decibels to amplitude gain inputs need a typed **Decibel level** source. A classic dB constant lacks this role. A typed −6 dB constant yields approximately 0.501187.
- Global MagnitudeIn in N·m needs a verified torque source. Use a typed N·m constant or keep the live Engine torque source and MagnitudeIn local to the instrument.
- Global MagnitudeIn in Q matches the quality-factor metadata on `boomQ`, but the original host socket still advertises scalar. The Stage 08 diagnostic points at the verified Studio MagnitudeIn route. A global typed Q constant also works.
- Editable Table defaults to Pitch interval in cents. Collection Value defaults to Number. Choose the same Pitch interval element declaration on the reader before wiring. The initial mismatch makes the table look isolated in the sampled matrix.

## Evidence and reproduction

Run the commands in this directory from a checkout with Node, Playwright and Chromium installed. Set `CHROMIUM_PATH` to the browser executable if necessary. A temporary loopback server instruments lexical access to the two native stores in memory. No test helpers are installed in deployed audio code.

```sh
node audit.cjs
node audit.cjs --successor
node sockets.cjs
node sockets.cjs --successor
node examples.cjs
node atlas.test.cjs
```

`inventory.json` assigns stable node IDs and per-node input and output keys. Each record carries the available numerical and semantic contract, execution rate, signal class, multiplicity, defaults and ranges. Null denotes an undeclared value. Socket tags are distinct from verified computational units. The configuration catalogue includes shared enums, fields and limits. Requiredness refers to compiler acceptance. Missing excitation, a silent input or an unloaded recording can still leave a valid graph silent.

Read `matrix.json` as `records[cells[outputIndex * inputs.length + inputIndex]]`. A −1 cell lies outside the same-editor test population. Quantity compatibility comes from the shared registry. The validator prepares a fresh edge or native mapping draft, then compiles the JSON round trip. The canvas test calls the native candidate predicate separately. For detector links the graphical test uses the selector's declared type filter and calls the detector compiler. `successor.json` contains changed cell indices and new eligibility values. Stage 08 assistance can require confirmation, substitution or an additional operation. Eligibility counts measure offers. Only the recorded trials establish completed gestures.

[Sockets 07](sockets-07.json) and [sockets 08](sockets-08.json) record rendered port activations with confirmation actions where required. The captured baseline used Enter on socket buttons. The Stage 08 sweep and rerunnable script activate their DOM click handlers directly. [State 07](state-07.json) and [state 08](state-08.json) test additional declarations, nested groups and persistence. The fixture checks 250 ms → 0.25 s. It also captures the configured 220 Hz low endpoint at idle. These checks cover scalar behavior on selected paths. The matrix does not replay every accepted draft through audio, test every physical controller or imply that a particular mapping sounds useful.
