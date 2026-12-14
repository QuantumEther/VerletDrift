# Control inventory and source census

The inventory is keyed by stable control ID, graph definition or named operation. It follows one Stage 07 revision, `1006137db33cfe8f8b694c0972a69c9e77cccd0a`, whose production subtree is unchanged from `bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c`. The independent browser pass ran Chromium on the locally served app. No private recordings entered the audit.

- [Control data as CSV](controls.csv)
- [Control data as JSON](controls.json)
- [Machine-readable browser evidence and counts](control-results.json)
- [Control paths and code anchors](control-paths.json)
- [Specific control traces](control-specifics.json)
- [Previous Proposal D coverage](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07-proposal-d/explorer.html)

## Counting

The 1,019 Proposal D record IDs remain addressable. The fresh census adds independently addressable mounted controls missing as separate IDs and eight implicit rule records. Some newly indexed launch buttons, summaries and file inputs are alternate presentations of previously named actions. They should not be counted as additional acoustic behaviors. Graph definitions include parameter rows by node kind rather than multiplying by every node instance. Dedicated categories separate read-only canvases, individual adjustments, action controls, editor operations, graph definitions and hidden rules. Numerical anchors and checks are in control-results.json. Distinct anonymous action signatures are a browser coverage indicator and are excluded from the primary denominator. A signature can recur across contexts or refer to an individual option in a repeated list.

The audit distinguishes four levels of evidence. Numerical output is a targeted browser check. A specific source trace follows a parameter to an identified consumer with source and interaction checks where available. A family trace identifies the owning subsystem and representative operation. It does not establish individual causal consequence for every field within that subsystem. Low-confidence rows record uncertainty explicitly. A visible or mounted element does not establish that its feature is active. Catalogue metadata establishes authoring structure, with eligibility depending on runtime and attached assets.

## Reading a row

| Field | What it establishes |
|---|---|
| Source and links | Entry reference and literal source references. Some host scripts are generated into the app. Literal hits are navigation aids. |
| Downstream source | Representative active calculation or renderer entry, usually shared by a family. |
| Manual default and observed | Default is the cold host snapshot for settings, or the first authoritative mounted value where available. Observed comes from the fresh probe. A markup and applied default can differ. |
| Range, step and options | Browser constraints for editable fields. Runtime tolerances and clamps can be narrower. |
| Inputs, outputs, execution and consequence | Source-specific evidence when marked high. Family context otherwise. Separate evidence fields show exact expression fragments and handlers. |
| Equivalent | Existing graph authoring affordance or prerequisite. Driving a legacy input is an indirect equivalent. |
| Conflict | Verified control interactions or generic scope. A row can have overlapping writers at different stages of the processing chain. |
| Recommendations | UI placement and implementation disposition are independent. Node inspector or exposed group placement can be conditional on a later verified graph migration. |

The browser verified a master scheduling target of 0.26 for a 0.40 slider value and a 25 ms time constant. In cold-engine V7 Rast with a fixed 220 Hz root, chord and diagnostic sine, the output targets were 220.000, 269.292, 329.628 and 403.482 Hz. Editing the second voice from 350 cents to 137 cents produced a target of 238.117 Hz, within 10⁻⁹ Hz of 220 × 2^(137/1200). The probe measured control and oscillator targets. It did not assess listening quality or capture speaker output.

The browser captured cold or active configurations in Welcome, Gallery, Patch Studio, Acoustic Lab, Performance, advanced vehicle settings, advanced sound settings and the embedded R4 interface. The census found 655 identified host elements and 88 R4 elements, including disabled instances. With the native R4 panel open, 104 of its 143 mounted controls were CSS-visible. Counts include anonymous controls. Earlier Proposal D interaction samples verified the partial folder, running engine, listener controls and spectral freeze on the identical production implementation. They are useful visual references with the report's scope labels.

Tests used the page's real element listeners. The survey wrapped listener registration to capture handler excerpts and added a response-local readout for registry and DSP targets. No committed production code was modified. For generic family evidence, ranges and labels are taken from native fields and registries, with separate stored preset behavior. Derived readouts such as elapsed configuration or non-ID repetition were not counted as separate parameters.

## Ownership and candidate placement

Master gain, Primary Bayan, V7 primary bus, right-hand level, imprint and sympathetic resonance are independently meaningful. Primary driver controls and current-state readouts belong on Main. Only the principal session gain stage has a claim to a permanent master slot. The V7 and V8 collections can eventually be exposed as optional grouped parameters or factory presets once typed pitch, bounded collection and temporal behavior are established. Score transport and asset loading are reusable application services. WIRE19 parameter pins currently alter exposure or connect to an owning adjustment. A graph parameter with a similar label does not supersede owner semantics.

Twelve earlier consolidations concern common entry points such as opening the same library. They do not prove duplicate audio or simulation algorithms. Retire no production behavior based on this census. A new factory composition can earn replacement status only after live edit, transport, multiple owners, old presets and audio checks.

## Blockers to exhaustive verification

Actual effect cannot be established for every instance without an eligible DG pack, production Bayan and rail datasets, user MIDI hardware and historical presets. R4 embeds a distinct renderer; hidden child controls, disabled integrations, externally managed lifecycle and hold-state need further tests. Conditional branches can be reached by combinations of loaded assets, selection, events and saved versions. The probe samples relevant states and expects future audits to add those evidence cases without changing row IDs. It is insufficient to conclude that an unseen or dormant control can be removed.

## Reproduce

Serve the repository root, set APEX_URL to the Stage 07 entry point and run from this audit directory. Use Node and Playwright with Chromium. The source survey requires the full repository.

```sh
export APEX_URL=http://127.0.0.1:42732/research/apex-composition-lab/stage-07/
export CONTROL_PROBE_OUTPUT=/tmp/apex-stage07-control-census.json
node probe-controls.cjs
python3 generate-controls.py
```
