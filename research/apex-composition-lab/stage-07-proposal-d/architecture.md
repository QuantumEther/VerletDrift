# The session survives a change of view

The reference is the Pages branch **feature/apex-stage07-sound-library** at **baffe8d277432f5865037209ff779cd06879fc73**. Its Stage 07 subtree is unchanged from **bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c**. The intervening publication added the [Phase I package](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07-ui-research/). The comparisons use that study's original reference captures. Stage 07 imports mechanisms and UI from earlier stages, which remain part of the evidence.

## How to read the instrument

```text
Working session (interface context, lifetime of this page)
 │
 ├─ Library → identified recording → loaded role → eligible voice
 │          ↳ named sample bank → key / root mapping ↗
 ├─ Vehicle inputs → simulation → telemetry → host audio and WIRE19
 │                                └→ supported Studio control references
 ├─ Gallery instrument → patch draft → groups → nodes → typed ports
 │                         │          ↳ exposed parameters / mappings
 │                    activation → live patch → voices / constituents
 ├─ Host mechanisms + patch output → listening mix → master
 │         ↑ listener geometry                           │
 └─ Tap of a chosen signal → bounded spectrum             └→ output
                 ↳ marks with configuration references
    Retrospective capture and diagnostics have separate lifetimes.
```

This diagram describes relationships. Actual insertion points depend on the host listening mode. A session is a UI boundary over several existing owners. “Project” would require a durable versioned package of graphs, asset references and state. No such universal document is assumed. The host preset serializes selected settings. A Studio patch describes connections and node parameters. Neither promises to contain the recordings, live transport, previous capture or transient voice history.

A recording is a source file. A role is the responsibility assigned to one or more files. A bank is a collection with selection metadata. Identification, successful decoding, eligibility, selection and actual contribution at a given moment differ. A missing optional layer need not block an engine. Library shows assignments and readiness. Production would need voice-level attribution before it could show exactly which samples were audible.

An instrument is a named arrangement in Gallery. A constituent such as a reed body can be driven by an acoustic mechanism shared by multiple arrangements. A node is a graph instance, a signal is its time-varying input or output, and a mapping defines how values relate. Manual base, evaluated destination and latched event value need their own labels. An analysis source is an observation point. Freezing a picture and pausing acquisition are distinct actions. A saved mark references a measurement and some settings. Recalling those settings leaves the previous event in history.

## Navigation hierarchy

| Persistent command | First view | Detail and return |
|---|---|---|
| APEX D | Review portal | Launch a fresh study. Use the workspace tabs to retain edits. |
| Cockpit | Dial, gear, keyboard demand, pedals, two levels, waterfall | Listener, mix, compact selection, Trace throttle, Analysis |
| Sound Library or Preset | Roles, filters, readiness | Files, recovery and session snapshot |
| Gallery | Search, filters and active identity | Audition, select, activate, previous, body controls, draft editor |
| Mixer | Session stages and editable numeric definitions | Search and reveal in a family, constituent or related bank |
| Patch Studio | Full draft and contextual inspector | Focus, group, cable, pin and return |
| Analysis | Same acquisition and held history | Regions, marks, inspection, export and specialist references |
| Find / Review | Search by name, ID, source or alias | Destination and status in footer. Explorer opens independently. |

A's named workspaces scale to the larger catalog. B's fixed performance cluster stays in Cockpit, where listening and small edits are frequent. Keeping it in a full editor would leave too little graph area. C's comparison workflow becomes optional evidence in a single analysis stream. A separate trace application or another independent mix panel would complicate ownership. Hidden editing workspaces do not retain keyboard demand. The running engine returns to idle when W is released by navigation. This is a material compromise for sustained play.

## Implementation and extension

The shell owns S and command routing. A change records affected keys, coalesces nearby range edits on the same field and retains 60 session commands. Key handlers release on focus loss and view changes. Text and dialog focus take priority. Selecting a workspace rebuilds its DOM, with selection and local view state held by modules. Reload clears this in-memory experiment. The Sound Library has a separate proposed transaction for replacement. No browser storage or automatic preset migration is necessary. A history operation cannot restore speaker output or undo a physical keypress.

For a real integration keep the host and two graph runtimes authoritative. Register controls by owner, stable ID, version, units, defaults, dependency and read/write command. One session projection can subscribe to effective values at a UI rate. Send edits through that owner's validator and scoped history. Resolve WIRE19 references explicitly. Keep ownership and persistence tests before consolidating even two identically labelled fields. Version proposed layouts separately from patch documents. Preserve unknown fields on round trips and require an explicit migration preview before changing meaning.

To add Resonant Glass, register its Gallery descriptor and 32 draft macros in gallery.js, add its bank in library.js, declare RPM and bow pressure inputs and diagnostic taps in the mechanism contract, then map only supported controls to graph-data.js through the Studio extractor. Session E exercises the first two steps. The bow, contact and ring diagnostics are design labels. There is no compiled graph for Glass. A real instrument would also require DSP, assets, mappings, validation and an analysis source. No new top-level workspace or keyboard handler is needed.

For a new analysis tool such as a crest-factor trace, add the source definition and units in analysis.js, a bounded accumulator at capture rate, an Analysis selector and one visible renderer. Subscribe to an existing tap where timing permits. A calibrated crest factor requires time-domain peaks and RMS. It cannot be recovered from the illustrated waterfall. Add a matrix record and a hidden-render test. No second decoder or change to vehicle processing is implied.

## Investigation and decisions

The integration lead reviewed the earlier proposals, controller and focus behavior, created the shell, control conventions, driving loop, portal and cross-workspace tests. One specialist expanded the inventory using runtime probes. A second traced asset roles and failure handling. A third traced gain ownership and built the instrument surfaces. A fourth extracted the graphs and tested limits. A fifth studied acquisition and rendering. The independent reviewer challenged the integrated result against the baseline. Their reports are linked in the portal.

We accepted corrections to reverse selection, temporary sound, search aliases, missing-graph handling and asset warnings. We retained activation with missing banks only as an explicitly labelled identity test. Enforcing a universal block would incorrectly assume every dependency is mandatory. We kept Focus rather than adding a second scale reset. It recenters, which may be inconvenient. We rejected a permanent full-width driving strip inside Studio because even the available viewport yields a 28% overview on the largest built-in graph.
