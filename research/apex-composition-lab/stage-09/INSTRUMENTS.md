# Instrument architecture · Stage 09 M3.1

## Authority and identity

The saved APEX09 v4 graph is the only authored signal model. The compiler checks the same 96-node, 192-link acyclic graph and emits a temporary execution order, socket types, Output ancestry and a small pad index. A group, overview tile, exposed parameter, pin and Mix row all address original IDs. There is no evaluation inside a group card. Editing, including rewiring during playback, reconciles the rack by ID and trigger mode.

| Concept | Representation and lifetime |
| --- | --- |
| Native source | Recorded engine has one motor node. Its vehicle, decoded recording, startup sequence, phase renderer and existing effects stay in the production host. Driving can continue with no motor node. A sampler similarly hides buffer choice, anchor tracking and allocation behind a voice node. |
| Ordinary component | An input, controller, source, processor, mixer or Output is a normal graph node. Authoring can leave it unconnected. A node is removable alone. |
| Composite instance | One named group with its own stable ID and a disjoint set of member IDs. No nesting. The Bayan encloses voice and filter. Moving reeds encloses voice and panner. RPM oscillator leaves its editable mapping on the parent. Entering a group changes projection only. |
| Definition | An APEX09-Instrument v1 snapshot or project template. Export includes non-audio input ancestry and requires one audio exit. Insertion clones parameters, roots and internal IDs, reuses matching live telemetry and creates fresh devices. A rename never writes through to the template. |
| Shared resource | Vehicle inputs are unique by kind. Controllers can fan out. A content ID resolves into a session bank whose decoded buffers outlive a voice. Each instance owns its own playhead, level, tuning overrides and bounded release set. Project JSON recalls references, never scan permission. Legacy embedded clips can still be present. |

New instances take an available display name, up to 32 characters. Names are editable and can repeat. The interface adds the instance ID where duplicate names would be ambiguous. Opening a saved project preserves its names. Pins use node ID and parameter key. Several sources inside one composite have separate level and mute rows. Their processed S target is the same composite exit.

## Removal transaction

M3 inserted external controllers and a return mixer but deleted only group members. M3.1 records optional provenance on the actual objects during insertion in instruments.js. lifecycle.js applies it within the normal change → compile → install transaction.

1. Start at the explicitly removed members. For whole-instrument removal, protect internal producers with an additional user branch and their input ancestry. Retained members become ordinary nodes. The normal return cable is tagged with returnPath. A single downstream processor can remain as unfinished work after its source is removed.
2. Walk backward only along detached inputs. A node marked auto support is reclaimable once all its consumers are in the deletion set. Shared tuning and physical inputs live until their last use. An active Test input stays. Creating a group takes ownership of its selected members. Keep as independent node clears automatic cleanup. Pinning an ordinary instrument parameter follows its owner through removal and undo.
3. Only inspect affected automatic sums. A return to a sole remaining unity A cable can be spliced if the original 1 and 0.32 levels, both-input mode, unmuted state, no pins and a single tagged continuation still hold. Preserve lone B attenuation. Remove an empty untouched sum and consider its successor. Using the editor to rewire a sum promotes it to manual. An automatically provided empty Output can disappear. An original Output stays.
4. Remove dangling pins and exposures. Recompute musical eligibility, selection and monitor tap before updating controls. Retire removed Web Audio objects, disconnect their routes and release their voices. Continue using the same master, host and unaffected sources. A single history edit covers this operation. Undo restores structure and starts newly restored sources afresh. History is bounded to 60 entries.

Manual connections, unsupported historical provenance and disconnected drafts never authorize a global orphan sweep. In particular a v4 M3 project may already have abandoned nodes. Its invalid target is repaired without guessing which of those nodes it is safe to destroy. If a user manually unplugs a support chain, it stays available for rewiring. The explicit Pad routing shortcut can discard its superseded exclusive automatic tuning and keys in the same undoable edit.

## Play and monitor contracts

A pad destination needs a manual or key-driven Maqam feeding Pitch directly on an oscillator or non-Strike sampler with a path to Output. Eligibility is structural. Mute, missing media, a closed gain and out-of-range notes still affect actual sound. RPM-driven degrees, event-only strike voices, abstract mappings and detached scales stay editable outside the pad list. The selected scale wins while eligible, then the first eligible voice in saved node order. A new musical insertion selects its own route. Shared destinations list their consumers. Pad buttons and Z through L use the same target. The compiler never persists the derived index.

When a route disappears the affected voice releases and a stale sequence cannot run into another instrument. The M3 held-note model remains in place. Stop notes silences musical sources, Stop engine parks the car and Stop all clears both. Selecting a different destination alone does not stop unrelated drones.

| Listening action | Tap reaching master and limiter |
| --- | --- |
| Normal mix | Output including branch gains, buses and shared effects |
| Mix → S | The single connected audio exit of the selected group, after its internal processing and before external processing and bus trim. The level may be louder than in the full mix. Native engine uses its direct output. An ungrouped source follows its exclusive linear filter, gain and pan chain to the first split, group or mix. |
| Audition raw | A source node after its local level and mute, before subsequent processors. Library Audition separately previews a recording excerpt. |
| Monitor node | The selected processor or mixer output. Return to mix restores the master tap. |

Solo never writes mixer values. An internally recombined parallel chain is valid. Multiple connected exits, a disconnected group or an incoming shared audio feed require a specific node monitor. A shared downstream room or delay belongs to normal playback. Editing the graph re-resolves or cancels Solo. Monitoring does not restore mute, start a car, rewind a sample or persist across project replacement.

## Limits

The overview is a disposable, scrollable projection with direct links to real cards. Full wiring is edited locally. There is no automatic general obstacle router. Instrument authoring still has one group level. A generic pad cannot trigger an arbitrary effects parameter. Library-wide buffer eviction, an unrestricted nested instrument schema and new DSP domains are outside this revision.

## M3.2 controls and recording status

The sampler accepts a **Level** ratio cable. Its applied gain is the stored manual trim times the clamped 0–1 input. A missing input uses unity. Cutoff uses its cable value while connected and its manual parameter otherwise. The rack preserves the same audio devices through these scalar edits. Processed Solo still taps the same group exit.

Control existing adds ordinary vehicle input and Map Range nodes when needed. It previews occupied sockets, reuses an exclusive map where possible and makes one history edit. The instrument export follows its scalar ancestry into the definition. Vehicle sources are shared by kind on insertion, with conflicts reported when a source has a Test override. An external audio or grouped dependency must be included or detached before export. Banks travel as references. The confirmed example exception for an engine file is a byte-exact match to the bundled WAV.

Map Range stores optional automatic-bound flags and a rate response alongside its endpoints. Earlier maps keep their numbers and linear interpretation. Press, release and magnitude change the scalar entering the existing clamped map. A signed Rate cable into Threshold continues to use the raw rate. Source suggestions, destination suggestions and destination limits serve different purposes. Automatic bounds refresh on wiring or explicit Fit to source. Changing a tonic, degree table or rate sensitivity afterward can be followed by Fit to source if desired.

Library selects sample voices by stable ID and shows their current instrument names. The selection is explicit inside a group with multiple voices. The graph is still the authority for assignment. The shared status functions trace structural audio paths and check runtime resources and envelopes. They do not infer perceived loudness. A quiet sample may be passing a signal below an audible level.

## M4.0 driving instrument

The stored graph stays APEX09 v4. A new driveEdition value of 4 selects the split production path. A motor with wired set requires a positive RPM connection. A motor without it retains the old physical feed when unconnected. The dg request is honored only for the prepared edition's matching base identity. An ordinary replacement WAV uses V14. Editing a driving graph does not change the engine integrator.

Reed coupling is one control node. Its **Reeds** output carries the two pitch and gain pairs together, derived from RPM, Throttle and the connected foundation collection. It is accepted only at a register's Drive input. Scalar maps cannot produce or consume the packet. Each register has an independent trim, choice of sustain collection, voice set, quantization result from its resolver, and meter. Attach multiple independent instruments through Instruments. A single resolver uses the first wired Foundation bank in graph order for its fill reference. Use a separate coupling if another instrument needs a different basis.

The hands sum through an ordinary Mix. Reed cabin owns a production spatial route and the startup envelope, and releases both on removal. Disconnecting the entire instrument retires its voices. Solo on a component takes its post-trim signal before the cabin. Processed group Solo takes its common exit. Startup, engine and shift recordings enter one motor path and pass the graph mix before historical common processing. No demo oscillator backs a missing private bank. The prepared collection ID is a private project reference. Matching local imports can also supply sustained sources. Each drive instance is editable, duplicable and exportable using the same one-level group format as other instruments.

## M4.1 control composition

Reed coupling accepts an optional cents interval and a separate, bounded level multiplier. Graph edges retain one source per socket. The interval is applied before folding and note processing. Level multiplies the common expression before the two register gains split. Guided edits install the same Map Range, arithmetic and audio nodes as manual edits. See [the control contract and experiments](MILESTONE-4.1.md).
