window.ApexPhase4Coverage={
  "source": {
    "capsRevision": "c2c2a56bfcfb48b9a413a6769443aaf31076458f",
    "notes": "Complexity and effort are relative scenario weights, not engineering duration or measured runtime speed.",
    "capabilities": [
      {
        "id": "typed-math",
        "name": "Quantity-aware arithmetic",
        "ports": "Compatible quantities → quantity in a declared representation",
        "definition": "Add and subtract like quantities. Products and quotients compose dimensions. Abs preserves units. Clamp uses compatible bounds. Multiplicative gain and dB need an explicit representation conversion.",
        "example": "Compare the signed throttle rate to a calibrated limit.",
        "requires": [],
        "complexity": 2,
        "cost": "Order, domain checks, and invalid-value behaviour must be specified. Scalar only initially.",
        "complexityLabel": "Medium",
        "effort": 3,
        "runtimeEstimate": "Low, fixed scalar operations",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "comparisons",
        "name": "Compare and select",
        "ports": "Two compatible values and optional Boolean predicate → Boolean or one selected value",
        "definition": "Compare after a declared conversion. Approximate equality uses an absolute tolerance in the input unit. Select requires compatible branches.",
        "example": "Gate when signed pedal rate exceeds +4 ratio/s.",
        "requires": [
          "typed-math"
        ],
        "complexity": 1,
        "cost": "Evaluate both scalar inputs eagerly in v1. Do not imply conditional audio graph evaluation.",
        "complexityLabel": "Low",
        "effort": 2,
        "runtimeEstimate": "Low, fixed scalar operations",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "logic",
        "name": "Boolean composition",
        "ports": "Boolean inputs → Boolean",
        "definition": "AND, OR, NOT, XOR. Convert scalar to a Boolean only through a declared threshold or Boolean conversion.",
        "example": "Require throttle rate, clutch state and gear context.",
        "requires": [
          "comparisons"
        ],
        "complexity": 1,
        "cost": "One evaluation per control tick. No implicit Boolean interpretation for arbitrary scalars.",
        "complexityLabel": "Low",
        "effort": 2,
        "runtimeEstimate": "Low, eager scalar selection",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "state",
        "name": "State and elapsed time",
        "ports": "Typed scalar or event plus time → typed state or event",
        "definition": "Previous value updates once per scheduler tick. Slew clamps Δx by rate × Δt. Integrator uses a declared numerical method, bounds and reset. Derivative derives its unit using elapsed seconds.",
        "example": "Track a signed rate through short pedal movement and reset after a long gap.",
        "requires": [
          "typed-math"
        ],
        "complexity": 2,
        "cost": "Use per-instance state, real elapsed time, explicit reconnect and preset restore policies.",
        "complexityLabel": "Medium",
        "effort": 4,
        "runtimeEstimate": "Moderate, state per instance",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "events",
        "name": "Timestamped event delivery",
        "ports": "Event with source clock, timestamp and typed payload → ordered event",
        "definition": "Stable order within a clock. Declare bridge delay and loss policy. Keep one-shot events distinct from level gates and declare note-off matching.",
        "example": "Carry velocity, note and time from a gesture or score into the voice system.",
        "requires": [],
        "complexity": 3,
        "cost": "Bound queue and burst sizes. Avoid automatic cross-clock reordering.",
        "complexityLabel": "High",
        "effort": 5,
        "runtimeEstimate": "Moderate, bounded queue",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "gesture",
        "name": "Gesture detector",
        "ports": "Signed rate, gate/context, thresholds, dwell and cooldown → event with intensity",
        "definition": "Use separate engage/release thresholds, hold the threshold for dwell, fire once, then re-arm after cooldown and release.",
        "example": "Separate a throttle blip from sustained throttle or an ordinary release.",
        "requires": [
          "logic",
          "state",
          "events"
        ],
        "complexity": 2,
        "cost": "Use a sample clock that can see the gesture. Record dropouts and preserve legacy trigger policy.",
        "complexityLabel": "Medium",
        "effort": 3,
        "runtimeEstimate": "Low, once per tick",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "collections",
        "name": "Bounded collection operations",
        "ports": "Fixed-capacity typed table, index or pure function → typed value or bounded list",
        "definition": "Index/length first, then explicit-order argmin, map and reduce. Give empty, out-of-range and tie cases declared outcomes.",
        "example": "Find nearest reachable sample root or scale entry.",
        "requires": [],
        "complexity": 2,
        "cost": "Compile bounds and reject excessive nesting. No heap allocation or dynamic sort at audio rate. Begin with specialized table operators.",
        "complexityLabel": "Medium",
        "effort": 4,
        "runtimeEstimate": "Variable, bounded by table size",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "tuning",
        "name": "Tuning tables and quantization",
        "ports": "Pitch, root, ordered scale table, tie policy → note, frequency or cents",
        "definition": "f = ref × 2^((note − refNote)/12). Quantization minimizes frequency or cents distance according to a named policy. Preserve each legacy system's ordering and tie rules.",
        "example": "Rebuild a V6 mode from an editable table and a shared quantizer.",
        "requires": [
          "typed-math",
          "collections"
        ],
        "complexity": 2,
        "cost": "Reuse immutable tables and bounded search. An explicit unit separates MIDI notes, Hz and ratios.",
        "complexityLabel": "Medium",
        "effort": 4,
        "runtimeEstimate": "Moderate, bounded lookup",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "acceleration",
        "name": "Verified vehicle signal sources",
        "ports": "Simulator inputs and outputs → typed scalar or event",
        "definition": "Publish accepted telemetry, its source clock and its sample interval. Derive rates through the shared temporal contract.",
        "example": "Expose brake and clutch travel, acceleration and torque without guessing them from RPM.",
        "requires": [
          "state"
        ],
        "complexity": 2,
        "cost": "Separate raw input, effective actuation and wheel response. Avoid changing the physics scheduler.",
        "complexityLabel": "Medium",
        "effort": 3,
        "runtimeEstimate": "Low, telemetry projection",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "routing",
        "name": "Explicit graph boundaries",
        "ports": "Typed audio, scalar or event port and target → connection",
        "definition": "Validate class, channel count, unit policy, latency and ownership. Persist port IDs and resolve through the runtime that owns them.",
        "example": "Connect a control to a supported engine or spatial stage and inspect dry/wet contribution.",
        "requires": [
          "ownership"
        ],
        "complexity": 3,
        "cost": "Never duplicate a dry route during insertion. Prepare and swap changes safely.",
        "complexityLabel": "High",
        "effort": 6,
        "runtimeEstimate": "Variable, live graph branches",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "ownership",
        "name": "Base value and modulation ownership",
        "ports": "Base, typed adapter, source and writer policy → effective target",
        "definition": "Choose one versioned policy per target. Publish effective value, writer, clip/override state and timestamp. Apply final owner validation.",
        "example": "Change a slider under modulation and recover its base when disconnected.",
        "requires": [],
        "complexity": 3,
        "cost": "Legacy overwrite, restore and clamp rules need regression coverage before changing any policy.",
        "complexityLabel": "High",
        "effort": 6,
        "runtimeEstimate": "Low per control, timing critical",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "feedback",
        "name": "Bounded delayed feedback",
        "ports": "Signal, explicit delay and gain policy → delayed signal",
        "definition": "Require a causal edge. Reject instantaneous cycles. Bound gain or require a declared stabilizer.",
        "example": "Patch a controlled regenerating delay.",
        "requires": [
          "routing",
          "state"
        ],
        "complexity": 3,
        "cost": "Inspect loop gain, latency, tail and allocation budgets. Keep existing acyclic patches unchanged.",
        "complexityLabel": "High",
        "effort": 7,
        "runtimeEstimate": "High, rate-dependent stability",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "simulation",
        "name": "Simulation processing boundary",
        "ports": "Vehicle parameters and sampled controls → telemetry and state events",
        "definition": "Retain the physics kernel's clutch solver, torque curve, drag and integration in a tested processor with exposed signals.",
        "example": "Observe clutch engagement and acceleration, or exchange an isolated test solver.",
        "requires": [
          "acceleration"
        ],
        "complexity": 3,
        "cost": "Preserve physical states and step policy. The simulator remains a host service.",
        "complexityLabel": "High",
        "effort": 7,
        "runtimeEstimate": "High, fixed-step budget",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "musical-dsp",
        "name": "Reusable voice and oscillator processing",
        "ports": "Pitch, gate or note event, velocity and modulation → signal and lifetime",
        "definition": "Compose a bounded oscillator or sample/resonator voice pool with explicit note-off, steals and release.",
        "example": "Fan pitch decisions into distinct voices without reimplementing voice scheduling in the graph.",
        "requires": [
          "events",
          "routing"
        ],
        "complexity": 3,
        "cost": "Audio-clock scheduling, tail continuity, bounded polyphony.",
        "complexityLabel": "High",
        "effort": 8,
        "runtimeEstimate": "High, voice × block",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "spectral-dsp",
        "name": "Reusable spectral operators",
        "ports": "Audio or spectral frames plus window, hop and phase policy → spectrum or audio",
        "definition": "Keep analysis frames, matching, resynthesis and phase continuity explicit. Offer separate spectral transforms and renderer.",
        "example": "Route a donor spectrum into a supported morph renderer.",
        "requires": [
          "routing"
        ],
        "complexity": 3,
        "cost": "Window/hop, throughput and latency need bounded processing and real audio verification.",
        "complexityLabel": "High",
        "effort": 8,
        "runtimeEstimate": "High, window/hop dependent",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "spatial-dsp",
        "name": "Spatial processing inputs",
        "ports": "Coordinates and acoustic state → gains, delays or processed buses",
        "definition": "Compute distance and attenuation explicitly. Keep HRTF, reflections and Doppler as specialized processing with declared units.",
        "example": "Expose geometry and an audio insert without altering existing listener semantics.",
        "requires": [
          "typed-math",
          "routing"
        ],
        "complexity": 3,
        "cost": "Validate differentiability where needed, sample interpolation and route continuity.",
        "complexityLabel": "High",
        "effort": 8,
        "runtimeEstimate": "High, channels and convolvers",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "engine-dsp",
        "name": "Recorded-engine processing inputs",
        "ports": "Recording stacks plus RPM, phase, overlap and blend controls → audio",
        "definition": "Expose tested interpolation, scan/synthesis and phase reference functions. Keep renderer, bank validity and DSP clock inside the processor.",
        "example": "Let a graph choose blend weights without duplicating the shared phase renderer.",
        "requires": [
          "routing",
          "resource"
        ],
        "complexity": 3,
        "cost": "Verify phase, wrap and limiter output with recorded assets and matched transport.",
        "complexityLabel": "High",
        "effort": 9,
        "runtimeEstimate": "High, sample-rate",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "config",
        "name": "Versioned resource schemas",
        "ports": "Definition, schema and migration → validated immutable resource",
        "definition": "Persist tables, curves, scales and bank references with version, provenance and defaults. Validate arrays and units before application.",
        "example": "Share one factory tuning table across independent instrument instances.",
        "requires": [
          "resource"
        ],
        "complexity": 2,
        "cost": "Preserve unknown fields and explicit compatibility policy.",
        "complexityLabel": "Medium",
        "effort": 4,
        "runtimeEstimate": "Low steady-state, load-time validation",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "transport",
        "name": "Transport and score scheduling",
        "ports": "Tempo, playhead, ordered note events → timed event stream",
        "definition": "Retain play/stop/seek boundaries, tempo-map rules and note-off cleanup. Expose timestamped events from the existing clock.",
        "example": "Drive voiced groups from a MIDI score and keep event time through bridges.",
        "requires": [
          "events",
          "resource"
        ],
        "complexity": 3,
        "cost": "Transport owns its clocks. Validate looping, pause, resume and seek.",
        "complexityLabel": "High",
        "effort": 6,
        "runtimeEstimate": "Moderate, clocked scheduling",
        "reusability": "Domain-specific reusable capability"
      },
      {
        "id": "resource",
        "name": "Resource loading and leases",
        "ports": "File or manifest reference → validated resource handle, readiness and error",
        "definition": "Resolve, decode and validate outside the render path, then swap atomically where supported.",
        "example": "Reuse recorded loops without losing the previous playable take when validation fails.",
        "requires": [],
        "complexity": 3,
        "cost": "References are serializable. Handles and decoded buffers have a separate lifetime.",
        "complexityLabel": "High",
        "effort": 6,
        "runtimeEstimate": "High asynchronous cost, low audio-thread overhead",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "observability",
        "name": "Taps and diagnostics",
        "ports": "Selected signal → bounded capture and inspector values",
        "definition": "Read without becoming a writer. Capture with a declared clock. Render only when visible.",
        "example": "Inspect actual writer, conversion, clamp and pitch trajectory through one selected tap.",
        "requires": [
          "ownership"
        ],
        "complexity": 2,
        "cost": "Limit copy rates and buffer sizes. Keep measurement and audio production isolated.",
        "complexityLabel": "Medium",
        "effort": 4,
        "runtimeEstimate": "Variable, bounded capture",
        "reusability": "Cross-domain primitive or infrastructure"
      },
      {
        "id": "authoring",
        "name": "Nested graph interfaces and promotion",
        "ports": "Group contract, parameter ID and instance → reusable graph and Main control",
        "definition": "Expose typed boundaries and parameter IDs, preserve units, state ownership and versioned references.",
        "example": "Load a factory scale instrument, inspect its pitch decisions and promote root to Main.",
        "requires": [
          "ownership",
          "config"
        ],
        "complexity": 3,
        "cost": "Preview changes as drafts. Meter graph size and use independent state per instance.",
        "complexityLabel": "High",
        "effort": 7,
        "runtimeEstimate": "Low steady-state, blocked edit path",
        "reusability": "Cross-domain primitive or infrastructure"
      }
    ],
    "behaviors": [
      {
        "id": "pedal-demand",
        "name": "Raw throttle demand arbitration",
        "category": "Vehicle",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L2061",
        "inputs": "Held keyboard; selected 25/55/100% level; pointer position and held state",
        "outputs": "Unsmoothed pedal demand in ratio",
        "path": "Take maximum of held pointer position and selected keyboard demand, using zero for an inactive input. Input handlers precede the simulation frame.",
        "equivalent": "Sum and range shaping exist. Neither raw held-source stream is available as an independent typed port, and Sum is not Maximum.",
        "missing": [
          "typed-math",
          "simulation"
        ],
        "evidence": "Direct formula and handlers",
        "limits": "Cockpit keyboard and pointer capture remain host responsibilities even with a reusable selector.",
        "interface": "Retain on Main",
        "implementation": "Retain host input; expose read-only demand streams",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "D",
          "boundary": "Native input changes are journalled before frame sampling.",
          "file": "temporal.md",
          "missing": "Separate raw source ownership and a full replacement of host arbitration."
        }
      },
      {
        "id": "pedal-smoothing",
        "name": "Throttle rise, release and shift suppression",
        "category": "Vehicle",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L2069",
        "inputs": "Raw pedal; stop pending; assist; shift phase and engage time",
        "outputs": "Applied throttle ratio for vehicle integration",
        "path": "During assist target is zero before selection and is multiplied by the clamped engagement fraction afterward. Integrate one-pole target with 45 ms attack and 25 ms release using dt capped at 50 ms.",
        "equivalent": "WIRE Smooth matches the one-pole arithmetic for nonnegative signals. Missing an exposed raw pedal, shift context, and safe write phase before physics.",
        "missing": [
          "simulation",
          "logic",
          "ownership"
        ],
        "evidence": "Direct formula and frame order",
        "limits": "Studio throttle is telemetry sampled after integration. Refeeding it double-filters and changes pedal timing.",
        "interface": "Retain on Main",
        "implementation": "Expose telemetry; preserve established simulation path",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "powertrain",
        "name": "Torque curve, power and vehicle configuration",
        "category": "Vehicle",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1750-L1808",
        "inputs": "Rated hp, RPM, mass, final drive, inertia, validated gear ratio drafts",
        "outputs": "Engine torque capacity and simulation constants",
        "path": "Clamped piecewise table interpolates 15 configured RPM anchors. Scale by hp × 745.699872 / (6500 × 2π/60 × 0.84). Draft commits require neutral, nearly stopped, and idle/off state.",
        "equivalent": "User curve can approximate the table. Decouple curve math from transactional simulation writes.",
        "missing": [
          "collections",
          "typed-math",
          "ownership",
          "simulation",
          "config"
        ],
        "evidence": "Direct fullTorque and configuration checks",
        "limits": "Studio smoothing/interpolation changes arithmetic if used with smooth interpolation. Array-like indexing is needed for arbitrary tables.",
        "interface": "Advanced configuration",
        "implementation": "Retain configuration transaction and use declarative table resource",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "gearbox-shift",
        "name": "Gear selection and synchronizer",
        "category": "Vehicle",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L1948-L2018",
        "inputs": "Gear request, shaft RPM, speed, assistance, clutch, guard, humanization",
        "outputs": "Actual selected gear; shaft speed; engagement event",
        "path": "Reject reverse while moving and reject unsafe target RPM; open, neutral and engage stages advance with bounded synchronization. An accepted gear change can call rbShift and studio.engaged.",
        "equivalent": "Gear event is observable after acceptance. Its existence does not recreate the state machine.",
        "missing": [
          "state",
          "logic",
          "events",
          "simulation",
          "ownership"
        ],
        "evidence": "Direct requestGear and stepVehicle",
        "limits": "Humanization uses non-seeded random draws in the running host. Matching replay requires stubbing RNG or replaying draws.",
        "interface": "Retain on Main",
        "implementation": "Reusable transition policy after state and transaction support",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": null
      },
      {
        "id": "clutch-solver",
        "name": "Clutch impulse and heat",
        "category": "Vehicle",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L1983-L1989",
        "inputs": "Engine angular velocity; road speed; signed ratio; disengagement; capacity; dt",
        "outputs": "New velocities, heat, slip and torque",
        "path": "J = clamp((ω − vk)/(1/I + k²/M), ±capacity × (1−disengaged)^1.6 × dt); engine loses J/I, vehicle gains Jk/M. Main dt subdivides to at most ~5 ms.",
        "equivalent": "Clutch release event and torque telemetry observe outcomes. A control-rate algebra graph lacks coupled integration and bounded impulse ownership.",
        "missing": [
          "simulation"
        ],
        "evidence": "Direct clutchStep and tick",
        "limits": "Energy and timestep invariants need an integrator primitive.",
        "interface": "Retain pedal on Main; model details advanced",
        "implementation": "Retain reusable simulation primitive",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "drag-brake",
        "name": "Rolling resistance, braking and acceleration",
        "category": "Vehicle",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2007-L2051",
        "inputs": "Vehicle speed; brake state; throttle; clutch impulse",
        "outputs": "Signed speed; acceleration; heat; stall state",
        "path": "Reduce speed magnitude by (0.12 + 0.00038 v² + brake × 6.5) × dt before applying clutch impulse; track change in speed per step; stall below 460 RPM after 0.12 s under engagement.",
        "equivalent": "Speed and brake can drive acoustic responses only; changing ratios in WIRE19 would not recreate this integration.",
        "missing": [
          "simulation",
          "state"
        ],
        "evidence": "Direct stepVehicle",
        "limits": "The 6.5 coefficient is a deceleration in m/s². ABS or wheel-slip fidelity is outside the model.",
        "interface": "Retain brake on Main",
        "implementation": "Keep in simulator",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "assist",
        "name": "Launch, traction and anti-stall logic",
        "category": "Vehicle",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L2017-L2051",
        "inputs": "Launch enable, throttle, RPM, speed, engaged gear and clutch",
        "outputs": "Target clutch and drive torque limit",
        "path": "Launch uses creep and bog guards; traction cap is M × 9.81 × 0.90 × wheelRadius / abs(ratio). Stall handler stops blips and loop voices and resets gear and mode.",
        "equivalent": "Map and Smooth shells can express one subcurve.",
        "missing": [
          "typed-math",
          "logic",
          "state",
          "simulation",
          "ownership"
        ],
        "evidence": "Direct calculations",
        "limits": "Replacement requires substep timing and one authoritative simulation writer.",
        "interface": "Advanced configuration",
        "implementation": "Retain compatibility while exposing policies separately",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": null
      },
      {
        "id": "engine-decode",
        "name": "Engine crop, loop preparation and RPM anchors",
        "category": "Engine",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L1483-L1517",
        "inputs": "Recording, embedded timed anchor definitions, quick-loop mode",
        "outputs": "Aligned sampled loop buffers",
        "path": "Construct windows around marked anchor times, using loop-specific phase and seam handling. Extended sources use frequency and duration checks before bank insertion.",
        "equivalent": "Studio sample bank can launch prepared loop files.",
        "missing": [
          "resource",
          "engine-dsp"
        ],
        "evidence": "Direct makeLoop, decodeShifted and decode",
        "limits": "A file importer cannot create identical source loops or phase data merely by assigning root notes.",
        "interface": "Consolidate under library",
        "implementation": "Retain preparation primitive and export inspectable metadata",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "engine-banks",
        "name": "Extended RPM bank weighting",
        "category": "Engine",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L1594-L1604",
        "inputs": "RPM, available base/1.5×/2×/2.5× banks",
        "outputs": "Conservative partition of bank weights",
        "path": "Iterate available banks in order. Emit remainder × (1−smoothstep(window)); carry remainder × smoothstep to next. Transfer windows are fixed per outgoing bank.",
        "equivalent": "Curve mapper can approximate a fixed window for all-present banks. Missing bank changes order and residual allocation.",
        "missing": [
          "collections",
          "typed-math",
          "logic",
          "resource"
        ],
        "evidence": "Direct sourceWeights recurrence",
        "limits": "Projection concerns weight outputs only. Coupling these to the original audio renderer is separate.",
        "interface": "Expose optional high-bank status",
        "implementation": "Reconstruct control policy with bounded fold",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": null
      },
      {
        "id": "engine-loop",
        "name": "Recorded drive, coast and rapid anchor mixing",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1672-L1719",
        "inputs": "RPM cap; throttle; readiness; coasting level; bank weights",
        "outputs": "Anchor amplitudes and play rates; phase messages or loop audio",
        "path": "Select bracketing anchors and weight linearly. Rapid slice is ≤0.35 of drive prior to limiter suppression. Coast is scaled by 1−0.17×road amount. Legacy rates are clamped; sources fade and retire.",
        "equivalent": "Engine taps present already-rendered audio. Studio has playback, blend and mixer without control-rate persistent retargeting to arbitrary anchor collections.",
        "missing": [
          "collections",
          "typed-math",
          "state",
          "resource",
          "routing",
          "engine-dsp"
        ],
        "evidence": "Direct selectPair and mix",
        "limits": "Tapping rendered engine preserves legacy anchor behavior internally.",
        "interface": "Retain engine status; advanced bank explorer",
        "implementation": "Retain renderer with inspectable selection inputs",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "engine-phase",
        "name": "Cycle-aligned AudioWorklet playback",
        "category": "Engine",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L1547-L1586",
        "inputs": "Prepared cycle tables, mixes, RPM, limiter",
        "outputs": "Rendered phase engine signal; cycle diagnostics",
        "path": "Host initializes worklet or fallback renderer, synchronizes aligned cycle profiles, then streams mix and cut messages to backend.",
        "equivalent": "Engine source taps expose rendered output. Generic Studio sample player retains its own buffer phase only.",
        "missing": [
          "engine-dsp"
        ],
        "evidence": "Source trace setupPhase and syncPhaseBanks",
        "limits": "Need cycle-boundary PCM and phase test before offering parity.",
        "interface": "Advanced configuration",
        "implementation": "Retain specialized engine DSP",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "engine-r4",
        "name": "Embedded DG R4 engine renderer",
        "category": "Engine",
        "class": "E",
        "confidence": "Medium",
        "source": "stage-07/index.html#L7705-L7741",
        "inputs": "Validated carrier pack, RPM control, host mode and backend",
        "outputs": "DG engine audio and diagnostic status",
        "path": "Host v15Link resolves embedded interface and v15Using checks readiness, backend and failure state. v15Tick transfers control state to iframe; embedded renderer source is in srcdoc.",
        "equivalent": "Graph can tap final host paths; no R4 node recreates internals.",
        "missing": [
          "engine-dsp",
          "resource"
        ],
        "evidence": "Host and embedded-source boundary",
        "limits": "Acceptance with a complete carrier pack and all embedded experiment controls unverified here.",
        "interface": "Advanced configuration",
        "implementation": "Encapsulate backend as specialized primitive",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "engine-limiter",
        "name": "Limiter excitation envelope",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6994",
        "inputs": "RPM; powered limit; throttle; limiter strength",
        "outputs": "Scalar cut for phase renderer",
        "path": "0.85 × strength × smoothstep(limit−160, limit−18, RPM) × smoothstep(0.15,0.8,throttle). Separate from torque taper in stepVehicle.",
        "equivalent": "Multiply and finite curve segments can match pieces. No general graph destination for the phase backend cut signal.",
        "missing": [
          "typed-math",
          "simulation",
          "ownership"
        ],
        "evidence": "Direct limiterAmount; sampled by mix",
        "limits": "Control envelope and underlying limiter cycle events are separate.",
        "interface": "Optional exposed parameter",
        "implementation": "Reconstruct envelope once backend has independent owned inlet",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "transient-blip",
        "name": "Recorded low-RPM throttle blip",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1424-L1458",
        "inputs": "Raw source; throttle demand crossing ≥0.55; RPM 700–<2000; start/stop mode; 75 ms cooldown",
        "outputs": "Native-rate one-shot; temporary loop ducking",
        "path": "Input handler calls triggerBlip at demand crossing 0.55 unless DG R4 blocks it. Select nearest recorded blip by log-RPM distance. Scale gain from 0.65 to 1; attack 18 ms; release ≤75 ms. Loop bus ducks to 1−0.82×strength and recovers by one-shot completion.",
        "equivalent": "Typed derivative and manual event→sample cover primitives. Trigger conditions, actual clip region selection and coordinated loop duck remain host-owned.",
        "missing": [
          "gesture",
          "events",
          "collections",
          "routing",
          "ownership",
          "resource"
        ],
        "evidence": "Direct triggerBlip and stopBlip",
        "limits": "A Rate of Change node alone cannot replace triggering; a post-engine tap already includes legacy traces.",
        "interface": "Optional group parameters",
        "implementation": "Separate gesture, clip selector and coordinated side-chain",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Timestamped input, graph and playback path verified with generated fixture. Original recording absent.",
          "file": "blip.html",
          "missing": "Historical bank waveform, crossfades and recording comparison remain."
        }
      },
      {
        "id": "engine-startup",
        "name": "Audio-clock startup/ignition timeline",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L8496-L8627",
        "inputs": "Ignition, prepared key/crank/idle clips, rail prelude, editable fades",
        "outputs": "AudioContext-timed shots, delayed layer gains, engine state transition",
        "path": "seqPlan places key, catch, Bayan and field entries. seqShot schedules clip and envelope. seqCatch changes runtime mode and gates. Cancellation uses generation and envelope holding.",
        "equivalent": "Sample trigger and envelope controls reproduce individual shots, not time origin and transition transaction.",
        "missing": [
          "transport",
          "events",
          "state",
          "routing",
          "ownership"
        ],
        "evidence": "Direct seqPlan, seqShot, seqCancel and seqCatch",
        "limits": "Wall-clock scheduled events would not reproduce audio-clock progress.",
        "interface": "Retain Start/Stop on Main; timeline as optional group",
        "implementation": "Retain scheduler infrastructure, express cue plan as data",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "shutdown",
        "name": "Engine stop and tail",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1724-L1736",
        "inputs": "Stop, RPM, audio context, shutdown recording",
        "outputs": "Fade loop, play clip, mode transition",
        "path": "Set stopPending above idle; begin shutdown waits for near idle, fades loop, plays tail and changes mode asynchronously.",
        "equivalent": "Native one-shot voice can play same prepared file. Stop handshake and mode restoration absent.",
        "missing": [
          "events",
          "state",
          "ownership",
          "transport"
        ],
        "evidence": "Direct stopEngine, beginShutdown and tick",
        "limits": "Do not bypass safety by routing a sample directly to mode write.",
        "interface": "Retain on Main",
        "implementation": "Retain transport transition, make clip preset replaceable",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "load-lug",
        "name": "Low-RPM labour and roughness",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1867-L1926",
        "inputs": "Gear, clutch, torque, throttle, RPM, threshold and manual drive",
        "outputs": "Conditional labour; dry/wet, bass, boom and pulse targets",
        "path": "load = clamp(Tclutch/Tmax) × clamp(throttle/0.5) when engaged. labour = load × clamp((threshold−RPM)/(threshold−930))^1.15. Apply separate attack/release then Drive arbitration.",
        "equivalent": "Typed scalar/mapping and Studio filters can shape a branch. Existing Drive inlet bypasses the internal target only when patched; downstream DSP and gates remain native.",
        "missing": [
          "typed-math",
          "logic",
          "simulation",
          "ownership",
          "routing"
        ],
        "evidence": "Direct functions plus WIRE readings active flag",
        "limits": "Available engine load stock is smoothed, unlike raw labourTarget load. No PCM claim from a lookalike filter graph.",
        "interface": "Optional exposed group parameters",
        "implementation": "Expose raw load terms and preserve reusable effects",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "engine-fx",
        "name": "Legacy engine filter and room insert",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1810-L1866",
        "inputs": "FX input, bypass, HP/LP, three EQ gains, IR decay and wet",
        "outputs": "Engine FX into environmental path or dry bypass",
        "path": "Direct pass selects EQ cascade then split into filtered dry and convolved wet. Seed 74291 LCG drives stereo impulse envelope (1−t)^3. LP cuts at sampleRate×0.48.",
        "equivalent": "Studio gain, filters, reverb and Crossfade approximate arrangement. No exact shelf/peaking parameters, seed-compatible IR path or insertion ownership.",
        "missing": [
          "routing",
          "spectral-dsp",
          "resource"
        ],
        "evidence": "Direct Web Audio setup and applyFX",
        "limits": "Existing post-FX tap contains effects rather than reconstructing them.",
        "interface": "Replace with exposed group after parity",
        "implementation": "Reuse Web Audio nodes and expose exact fixed IR and EQ primitives",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "environment",
        "name": "Environment presets and distance response",
        "category": "Space",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1826-L1846",
        "inputs": "Environment preset, distance in m, reflection amount, pan",
        "outputs": "Low-pass, low shelf, distance gain, 3 delayed branches",
        "path": "cut = max(1200, presetCut/(1+0.045(d−1))); gain = d^−0.85. Three image taps have preset delay and gain; direct gain reduced by 0.30 times summed tap gains.",
        "equivalent": "Studio supports delays, panner, filters, blend. Needs reusable table description, typed distance arithmetic and true host dry path replacement.",
        "missing": [
          "typed-math",
          "collections",
          "routing",
          "ownership"
        ],
        "evidence": "Direct environmentParams and effects setup",
        "limits": "Current Studio room differs from explicitly panned named delay taps. No HRTF equivalence implied.",
        "interface": "Factory graph preset; optional position",
        "implementation": "Extract response table and delay-tap processor",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "road-blend",
        "name": "Coasting and rolling blend",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6825-L6851",
        "inputs": "Road speed, throttle, signed normalized torque, engagement, signed acceleration, brake, shifting",
        "outputs": "Coasting blend and loop gain; engine coast reduction",
        "path": "Speed smoothstep × clamped weighted sum of closed throttle, drivetrain backload, braking and acceleration. Attack 0.38 s; moving release 0.48 s; stationary release 0.16 s. Playback stays 1×.",
        "equivalent": "Throttle and speed maps plus Studio sample can approximate. Adaptive smoothing and signed acceleration/torque context not expressible with current independently accessible stock.",
        "missing": [
          "typed-math",
          "logic",
          "state",
          "acceleration",
          "simulation",
          "routing",
          "ownership"
        ],
        "evidence": "Direct coastTarget, coastUpdate, mix",
        "limits": "Prepared coasting source is normalized and randomly offset. Need gain tap and seeded alignment for PCM.",
        "interface": "Optional exposed level; factory preset after verification",
        "implementation": "Extract blend control and native-rate source",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Timing, table and arithmetic primitives available. Original blend pipeline remains in service.",
          "file": "ARCHITECTURE.md",
          "missing": "Full brake/clutch/speed context, recording policy and output insertion."
        }
      },
      {
        "id": "rail-traction",
        "name": "Rail traction, overrun and anchor selection",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7886-L7898",
        "inputs": "Engine/shaft RPM, signed load, speed, active mode, hysteresis",
        "outputs": "Selected frequency anchor, overlap gain, playback rate",
        "path": "Use smoothstep at 1,000–1,900 RPM. Traction/overrun are opposite signed windows at 0.06–0.68 load. Retain prior anchor within best distance plus 2×hyst.",
        "equivalent": "Studio loop and scalar maps only approximate; nearest with history not provided to arbitrary prepared anchor sets.",
        "missing": [
          "typed-math",
          "collections",
          "state",
          "simulation",
          "resource",
          "routing"
        ],
        "evidence": "Direct r16Choose/r16Weights and r16Tick",
        "limits": "Separate pitch interpolation, gear-context muting and voice reuse in r16Tick. Generic Studio notes are triggered instead of continuously selected by frequency.",
        "interface": "Optional master; factory group later",
        "implementation": "Extract signed weighting and selection policy, retain playback primitive",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "rail-roll",
        "name": "Rail velocity loops and layered trims",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7997-L8034",
        "inputs": "Vehicle speed, roll reference, layer gains, sample availability",
        "outputs": "Three running road-velocity layers",
        "path": "Pace = clamp(speed / reference,0,4.5); weights normalized by max(1,hypot(layerGains)); individual persistent loops are updated and retired by slots.",
        "equivalent": "Studio nodes can mix loaded loops, with no matching normalization, continuous slot lifecycle or full live gain ownership.",
        "missing": [
          "typed-math",
          "collections",
          "state",
          "resource"
        ],
        "evidence": "Direct r16Tick and r16Loop",
        "limits": "Rail deep stems routed through optional split-listener mode, which complicates replacement.",
        "interface": "Expose group parameters",
        "implementation": "Extract static branch definitions and normalization",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "rail-choreo",
        "name": "Hum, relay, door and pneumatic choreography",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7897-L7944",
        "inputs": "Engine mode, prelude/shutdown, cancel token, enabled asset options",
        "outputs": "Audio-clock shots, hum/tail and cancellation",
        "path": "Tokenized waits and sequences coordinate clips. r16Tick distinguishes planned shutdown from a stall, and issues a delayed relay if enabled.",
        "equivalent": "Studio gear/clutch events and Sample can play unrelated replacements. No generalized timeline and transport cancellation routing.",
        "missing": [
          "transport",
          "events",
          "state",
          "routing",
          "ownership"
        ],
        "evidence": "Direct scheduling functions, sequence and tick",
        "limits": "Startup choreo partly integrated into seqStart; preserve token ownership across both paths.",
        "interface": "Consolidate startup controls; optional layer macros",
        "implementation": "Declarative cue plan on native scheduler",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "shift-sounds",
        "name": "Shift and driveline acoustic accents",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L9029-L9121",
        "inputs": "Shifting, fall/recovery, gear change, clutch and torque",
        "outputs": "Accent clips and filter/gain moments",
        "path": "gearShot and gearAccent select/rate/filter material; gearAcousticTick gates and schedules through shift state, controls body and overrun gain.",
        "equivalent": "Studio gear→sample can substitute one accent, but omits timed multi-branch behavior and continuous gear fall.",
        "missing": [
          "events",
          "transport",
          "gesture",
          "simulation",
          "routing"
        ],
        "evidence": "Direct gear acoustic implementation",
        "limits": "A continuously gated coating is not the same as an engagement one-shot.",
        "interface": "Factory graph preset with optional accents",
        "implementation": "Expose typed shift phases and split routing",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-left",
        "name": "Left-hand recorded foundation",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L2546-L2580",
        "inputs": "RPM, cylinder count, ratio, fold, mode, detune, pressure, left bank, V7 shared root",
        "outputs": "Chosen loop; continuous retune; foundation gain",
        "path": "Compute firing frequency RPM×cylinders/120, octave-fold to [196,392), optionally keep MIDI latch until >0.62 semitones, detune in cents, then allow shared-root replacement. Retain prior anchor within +35 cents.",
        "equivalent": "Studio sample can pick an event-time nearest root. Missing latching, anchor epsilon and retargeting under continuous pitch.",
        "missing": [
          "typed-math",
          "collections",
          "state",
          "tuning",
          "resource",
          "routing",
          "ownership"
        ],
        "evidence": "Direct foundationUpdate",
        "limits": "Rate outside 0.45–2.2 silences this layer; extension clamps instead. Keep separate semantics.",
        "interface": "Expose group pitch and level",
        "implementation": "Retain prepared recording primitive; extract pitch/selection policy",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-extend",
        "name": "Unified right-hand extension of primary Bayan",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6966-L6993",
        "inputs": "Target pitch, left-bank distances, right bank, unifiedFill and Primary level",
        "outputs": "Continuously retuned extension & duplicate metric",
        "path": "Nearest right sample is retained within 18 cents. Compute blend from min distances to original and octave-folded target and frequency. Clamp rate to 0.45–2.2. Right independent layer uses result for suppression.",
        "equivalent": "Nearest-sample assignment on events is inadequate. Explicit collection evaluation and dependency output needed.",
        "missing": [
          "collections",
          "typed-math",
          "tuning",
          "state",
          "resource",
          "ownership"
        ],
        "evidence": "Direct extensionGain/extensionUpdate and rbUpdate",
        "limits": "Independent RB voice and UNI can share assets but neither owns the other's gain.",
        "interface": "Optional exposed extension level",
        "implementation": "Extract policy while retaining oscillator/loop resource primitive",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-legacy",
        "name": "Bayan V2/V6 harmony and register layers",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L2638-L2679",
        "inputs": "Left bank, root, four voice ratios, register, spread, manual gains, cadence through shift",
        "outputs": "Four loop voice targets and room send",
        "path": "Hold root on cadence during shift/clutch; slew in log-frequency, except octave jump. Normalize raw branch amplitudes by max(1,sum). Exact tuning can suppress spread.",
        "equivalent": "Fixed four-voice Studio mixer demonstrates topology only. Need root policy, playback retargeting and optional timing gates.",
        "missing": [
          "typed-math",
          "logic",
          "state",
          "collections",
          "tuning",
          "resource"
        ],
        "evidence": "Direct eb2Update; ratio writes eb6Sync at 3120",
        "limits": "Room-only path exists without harmony. Root override is conditional on V7 activity.",
        "interface": "Factory graph preset and group macros",
        "implementation": "Retain legacy path until continuous voice controls match",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-right",
        "name": "Right-hand reeds pressure, register and allocation",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6754-L6820",
        "inputs": "Banks, firing rate, throttle, smoothed load, gears, score notes, old voices, UNI",
        "outputs": "Chosen <13 layers, voice gain plus imprint and sympathetic return",
        "path": "Match harmonics 1–16 by Gaussian cents distance weighted 1/√k. Mix score influence, normalize, rank with +0.045 existing voice priority, choose top 12 above 0.025 and retain a 24-voice cap.",
        "equivalent": "Recorded acoustic body supports event playback and some physical expression. No bounded ranking and migration of a live persistent bank.",
        "missing": [
          "collections",
          "typed-math",
          "tuning",
          "state",
          "resource",
          "musical-dsp"
        ],
        "evidence": "Direct rbMatch, rbRegister and rbUpdate",
        "limits": "Random offsets and residual filters preclude deriving waveform parity from pitch selection.",
        "interface": "Separate optional amplitude, trim and pressure inspectors",
        "implementation": "Extract ranking/coefficients. Reuse filtered sample and bus primitives",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-coupling",
        "name": "Right reed coupling mode and macro",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6886-L6907",
        "inputs": "Coupling intensity and route mode; direct imprint and resonance base controls",
        "outputs": "Two branch gains requested by macro",
        "path": "Mode writes one full target, both half targets, or zeros. Each physical branch consumes its own normalized gain so direct control can later differ.",
        "equivalent": "Two graph maps with selection and gain could compute values. Current WIRE macro wiring change does not own DOM writes by label.",
        "missing": [
          "logic",
          "typed-math",
          "ownership"
        ],
        "evidence": "Direct coupling handler and rbV branch consumers",
        "limits": "v12Coupling is a WIRE19 source and the legacy macro reads its DOM value. Preset restore reapplies separately saved resonance and imprint values after redispatch.",
        "interface": "Expose group mode and intensity; retain independent trims",
        "implementation": "Consolidate only the documented two-write macro",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Runtime parameter metadata and native scheduling preserved.",
          "file": "ownership-audit.md",
          "missing": "Complete authorable multi-parameter macro ownership."
        }
      },
      {
        "id": "bayan-spectral-eq",
        "name": "Bayan V3 donor harmonic EQ",
        "category": "Bayan",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2686-L2797",
        "inputs": "Selected engine/reed anchors, firing rate, depth, body protect, throttle gate",
        "outputs": "Band corrections on engine FX insert",
        "path": "Offline FFT profiles estimate relative power per harmonic band; control loop updates bounded filter corrections on engine source.",
        "equivalent": "Studio spectral band mask/imprint works at different bands and scheduling; multimode filter is insufficient to recreate donor analysis.",
        "missing": [
          "spectral-dsp",
          "routing"
        ],
        "evidence": "Direct eb3Profile, eb3Correct and eb3Update",
        "limits": "Mere similar-spectrum comparison does not validate energy grouping, poles or phase.",
        "interface": "Advanced preset",
        "implementation": "Retain as specialized spectral profile primitive",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "bayan-harmonic-resynthesis",
        "name": "Bayan V4 partial replacement/morph",
        "category": "Bayan",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2853-L2988",
        "inputs": "Extracted engine and donor partial arrays, mode, blend, tilt, firing frequency",
        "outputs": "Periodic resynth carrier mixed with engine insert",
        "path": "Normalize partial power and target distribution, then apply resynthesis/retune and mix. Methods use distinct target shapes.",
        "equivalent": "Studio spectral imprint receives band energy profile sidechain only; cannot provide arbitrary partial distribution.",
        "missing": [
          "spectral-dsp",
          "musical-dsp",
          "routing"
        ],
        "evidence": "Direct profile, target, worklet setup and update",
        "limits": "Recorded and synthesized partials cannot be interchanged on name alone.",
        "interface": "Advanced factory preset",
        "implementation": "Keep reusable partial-analysis and synthesis processors",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "bayan-texture",
        "name": "Extended nonstationary held texture",
        "category": "Bayan",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2997-L3108",
        "inputs": "Reed samples, seed, percentile/envelope variation, preparation settings",
        "outputs": "Long texture buffer selected as current loop",
        "path": "Offline seeded texture synthesis and correlation choose aligned segments/levels; bank replacement on configuration change.",
        "equivalent": "A loaded Studio loop can play its baked result only.",
        "missing": [
          "spectral-dsp",
          "resource"
        ],
        "evidence": "Direct eb5Texture/eb5Build and rightTexturePCM at 6914",
        "limits": "No claim that repeated looping recreates the generated texture.",
        "interface": "Advanced configuration",
        "implementation": "Offline reusable preparation operator",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "maqam-root",
        "name": "V7 pitch tables and root selection",
        "category": "Tuning",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3182-L3192",
        "inputs": "Editable degree table, fixed tonic, RPM, cylinders, ratio, register, root mode",
        "outputs": "Root Hz used by harmonic voices and optional shared root",
        "path": "Use fixed tonic, raw firing ratio, or nearest pitch in cents across three neighboring octaves. Multiply by 2^register. Tie selects first candidate (lower pitch in sorted table).",
        "equivalent": "Typed arithmetic and fixed per-patch lookup can emulate fragments. No editable arbitrary scale array, mode switch or generic quantization available.",
        "missing": [
          "collections",
          "tuning",
          "typed-math",
          "logic"
        ],
        "evidence": "Direct formulas; see isolated Maqam experiment",
        "limits": "Projection covers the numeric root, before smoothing, readers and audio.",
        "interface": "Replace panel with factory group and promoted tonic",
        "implementation": "Reconstruct numeric kernel after collection and unit operations",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "C",
          "boundary": "Native editable table, bounded nearest search and tuned outputs in an enterable group.",
          "file": "collections.html",
          "missing": "Remaining original scale/voice semantics and source-library equivalence."
        }
      },
      {
        "id": "maqam-score",
        "name": "V7 degree sequencing and ensemble offsets",
        "category": "Tuning",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L3193-L3199",
        "inputs": "Scale, phrase, chord, clock − epoch, tempo, spread and RPM",
        "outputs": "Voice cents or inactive sentinel",
        "path": "Chord reads indexed cents. RPM uses floor(clamp((rpm−930)/5570,0,0.999999)×count). Scale path ascends/descends; phrase and ensemble use modulo elapsed step count.",
        "equivalent": "Studio phrase editor can emit MIDI note events but cannot read the degree table, assign fractional cents or preserve the elapsed-phase policy.",
        "missing": [
          "collections",
          "typed-math",
          "logic",
          "state",
          "transport"
        ],
        "evidence": "Direct eb7Notes; see isolated Maqam experiment",
        "limits": "Tempo changes reindex elapsed clock immediately in legacy.",
        "interface": "Factory graph preset with mode and tempo",
        "implementation": "Extract deterministic sequence cursor and table resource",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "D",
          "boundary": "Map, index and typed lookup form reusable components.",
          "file": "collections.html",
          "missing": "Score transport, phrase/ensemble timing and event scheduling."
        }
      },
      {
        "id": "maqam-voice",
        "name": "V7 tuning voice rendering and global harmony bus",
        "category": "Tuning",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3245-L3273",
        "inputs": "Root, notes, drone patterns, voice gains, timbre, available profiles, throttle",
        "outputs": "Up to seven voice targets, gain/slew and sample/additive route",
        "path": "Pitch = root×2^((cents+ornament)/1200). Normalize by max(1,summed main gains + drone budget). Fallback chooses modeled/periodic layers when appropriate sample unavailable.",
        "equivalent": "Current resonator/sample voices cover audible alternatives only. Specific additive wave, retuned persistent voices and shared-root write destination unavailable.",
        "missing": [
          "tuning",
          "collections",
          "typed-math",
          "state",
          "musical-dsp",
          "resource",
          "ownership"
        ],
        "evidence": "Direct eb7Update and eb7Sample",
        "limits": "Oscillator phase, sample selection and WIRE19 mix order not implied by target accuracy.",
        "interface": "Expose voice and timbre macros",
        "implementation": "Reusable voice primitive with compatible policy",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "New numerical pitch group routes to an existing sample voice.",
          "file": "collections.html",
          "missing": "Independent sustained legacy bank scheduling, ensemble normalization and matching PCM."
        }
      },
      {
        "id": "drone-pattern",
        "name": "V8 drone and Tanpura-inspired patterns",
        "category": "Tuning",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L3287-L3339",
        "inputs": "Scale, RPM, pattern, depth, speed, audio clock",
        "outputs": "Three cents/amplitude pairs and audition snapshot",
        "path": "Each mode selects interval table and deterministic gain envelope (pulse or cosine swell). Evolve uses integer hash on clock segments. Audition temporarily replaces mode/solo controls, then Restore writes saved values.",
        "equivalent": "LFO/mapping can approximate one sway. Collection/index operations, deterministic clock, seeded indexed hash and multi-field audition transaction needed.",
        "missing": [
          "collections",
          "typed-math",
          "logic",
          "state",
          "transport",
          "ownership"
        ],
        "evidence": "Direct eb8Pattern/eb8Frame",
        "limits": "Constrained user scales and patterns are computational models, not verified reproductions of musical traditions.",
        "interface": "Factory presets; preview via explicit action",
        "implementation": "Compose patterns from data and bounded envelopes",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "D",
          "boundary": "Tables support degree lookup. Phase III reference still covers deterministic comparison.",
          "file": "collections.html",
          "missing": "Clock/phrase-state wiring and integer operations for V8 pattern generation."
        }
      },
      {
        "id": "score-transport",
        "name": "Host MIDI and acoustic-field transport",
        "category": "Scores & field",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L5985-L6100",
        "inputs": "SMF bytes; note, track and channel; transport and tempo",
        "outputs": "Parsed score, active events and playback position",
        "path": "Parse event/time data, index selected tracks, reconstruct active set on seek and advance with audio scheduling. Playback lifecycle gates field renderer separately from score motion.",
        "equivalent": "Studio Musical input receives shared score and can filter note events. It does not parse SMF independently or own host score timeline.",
        "missing": [
          "transport",
          "events",
          "resource"
        ],
        "evidence": "Direct eb9Parse/eb9Seek/eb9At and eb10Update",
        "limits": "Host parser and selected source still run under Studio import.",
        "interface": "Retain shared transport and loader",
        "implementation": "Retain parser and clock service; expose event feed",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "midi-imprint",
        "name": "Legacy score-target harmonic imprint",
        "category": "Scores & field",
        "class": "U",
        "confidence": "Medium",
        "source": "stage-07/index.html#L6054-L6138",
        "inputs": "Score notes, firing rate, overlap, harmonics, decay and wet mix",
        "outputs": "Target filter bank and wet carrier in legacy implementation",
        "path": "Velocity sqrt; select highest notes plus lowest; generate 1–4 harmonics; Gaussian align to engine orders 1–48; normalize before alignment. eb9Render cycles finite bandpass slots.",
        "equivalent": "Spectral imprint model differs from tuned engine-excited filter bank.",
        "missing": [
          "collections",
          "tuning",
          "spectral-dsp",
          "transport",
          "ownership"
        ],
        "evidence": "Direct formulas; active route status unresolved in V10 executable",
        "limits": "Historical names survive. eb10Update runs each frame, while complete live reachability of V9 renderer needs call graph and targeted browser evidence.",
        "interface": "Requires user decision after reachability verification",
        "implementation": "Retain temporarily for compatibility",
        "projectable": false,
        "authorability": "Requires further investigation",
        "before": "U",
        "phaseIV": null
      },
      {
        "id": "cathedral",
        "name": "Cathedral Field resonating bodies",
        "category": "Scores & field",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L6421-L6683",
        "inputs": "Score/field, playback position, speed, engine acoustic input, layers, room and material",
        "outputs": "Moving pitched rods with filtered excitation/spatial tail",
        "path": "Derive active bodies from note/time windows; use position and material partials, engine excitation and audio-clock filter modulation. Tail behavior continues after transport reaches end.",
        "equivalent": "Studio body, spectral tools, panner and reverb compose related instruments with different control law and route.",
        "missing": [
          "collections",
          "spectral-dsp",
          "spatial-dsp",
          "musical-dsp",
          "routing",
          "transport"
        ],
        "evidence": "Direct eb10Frame/Render/Update",
        "limits": "Voice matching, occlusion, excitation and tail semantics require controlled PCM before omission.",
        "interface": "Expose field macros and retain dedicated spatial editor",
        "implementation": "Retain specialized processor, expose body allocator interfaces",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "acoustic-field",
        "name": "Imported spectral frames and hybrid residual rods",
        "category": "Scores & field",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L6206-L6357",
        "inputs": "Schema-validated field, analyzed frames, playback position, confidence, mode",
        "outputs": "Interpolated spectral peaks, MIDI body masks and residual excitation rods",
        "path": "Interpolate up to eight slots only if continuous log-frequency proximity. Hybrid filters out peaks near harmonic orders and bounds residual body count. Normalize energy before wet mix.",
        "equivalent": "Studio spectral analyzer/mask works on live band data, with no import of recorded frame resources/hybrid rods.",
        "missing": [
          "spectral-dsp",
          "collections",
          "resource",
          "transport"
        ],
        "evidence": "Direct acousticValidate/Import/Bodies",
        "limits": "Asset analysis/worker and graphical timeline need separate verification.",
        "interface": "Retain loading and advanced field detail",
        "implementation": "Retain specialized spectral import/render service",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "space-geometry",
        "name": "Listener geometry, walls and pickup pattern",
        "category": "Spatial",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7033-L7062",
        "inputs": "Listener position/yaw, source xyz, mic/head pattern, walls",
        "outputs": "Head-relative positions, gains, delays, occlusion",
        "path": "Rotate offsets by yaw, norm xyz, use image-source reflection coordinates. Distance gain is min(1.35,(0.50+reference)/(0.50+d)), reflection delay max(path,direct)/343. Firewall changes attenuation.",
        "equivalent": "Studio Pan and Delay accept independent scalars with no shared spatial scene/vector types.",
        "missing": [
          "typed-math",
          "collections",
          "logic",
          "spatial-dsp",
          "routing"
        ],
        "evidence": "Direct acousticGeometry",
        "limits": "Figure-eight gain is signed; generic nonnegative gain path would be wrong.",
        "interface": "Retain graphical listener position; optional presets",
        "implementation": "Create geometry function service before reusable spatial renderer",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Bounded nearest-rod graph and isolated resonator lab demonstrate smaller problems.",
          "file": "feedback.html",
          "missing": "Existing listener network and acoustic contribution comparison."
        }
      },
      {
        "id": "cabin-route",
        "name": "Original, driver-seat and comfort listening paths",
        "category": "Spatial",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7200-L7283",
        "inputs": "Original & processed source, source family, layout, output and engine pressure",
        "outputs": "Mixed destination; RMS tap",
        "path": "Branch into original or driver path with HRTF/equalpower, stereo bed, early taps and compressor. Comfort applies extra trim/dynamics, supporting layers follow engine RMS pressure.",
        "equivalent": "Studio supports Dry/processed mix, Delay, compressor and Stereo panner. It lacks multi-scene route ownership and signed point-path/DSP semantics.",
        "missing": [
          "spatial-dsp",
          "routing",
          "ownership"
        ],
        "evidence": "Direct cabinPath/CabinUpdate",
        "limits": "Spectrum tap may follow mixed signal, still not evidence of the exact same speaker transfer or phase.",
        "interface": "Optional listening mode and mix",
        "implementation": "Retain spatial DSP behind a route preset",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "spatial-output",
        "name": "Global spatial output and legacy buses",
        "category": "Spatial",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7327-L7357",
        "inputs": "Mix source family, width, pan, output mode and immersion",
        "outputs": "Source channel stages, room balance and master route",
        "path": "spatialRoute chooses native route and alternate cabin path, registering monitor independently. spatialUpdate applies per-source width/pan/distance only in actual route context.",
        "equivalent": "Mixer and panner graphs work on Studio taps but do not replace original source route network or binding switches.",
        "missing": [
          "routing",
          "ownership",
          "spatial-dsp"
        ],
        "evidence": "Direct spatialRoute, outputInit and spatialUpdate",
        "limits": "Patch isolated path and output selection are distinct from per-source gain. Treat HRTF as browser-defined.",
        "interface": "Optional monitoring and per-constituent map",
        "implementation": "Unify route contract and retain device master",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "dispatcher",
        "name": "Segmented radio speech and RPM warnings",
        "category": "Road & rail",
        "class": "C",
        "confidence": "Medium",
        "source": "scientific-rebuild/fast-vehicle-poc/variable-terrain/apex-radio.js#L25-L81",
        "inputs": "Warning logic, RPM events, clip bank, channel settings and manual actions",
        "outputs": "Tokenized speech clips; cancel/priority behavior; route trim",
        "path": "play(words,label,priority) arbitrates current/pending playback, queues exact clip sequence via cached async decode and stops with token change.",
        "equivalent": "Studio Sample one-shots can reproduce clips separately, without interruption or multi-clip protocol.",
        "missing": [
          "events",
          "transport",
          "resource",
          "state"
        ],
        "evidence": "Source trace play, tick and updateChannel",
        "limits": "Real radio assets and sequence PCM untested.",
        "interface": "Optional group controls",
        "implementation": "Keep clip speech primitive and expose togglable cue list",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "master",
        "name": "Master volume",
        "category": "Mix",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3774-L3798",
        "inputs": "Manual vol or WIRE target, AudioContext time",
        "outputs": "Global MASTER.gain",
        "path": "WIRE confirmation writes 0.65×effective volume at 25 ms time constant. Studio Patch output Gain lives further upstream and affects its own branch.",
        "equivalent": "A Gain node can alter patch level or feed a host vol control via WIRE. Neither is equivalent to an independent replacement of master.",
        "missing": [
          "ownership",
          "routing"
        ],
        "evidence": "Direct read/writes, native output wiring",
        "limits": "Master mix is infrastructure. Treat level exposure as a convenience separate from replacement.",
        "interface": "Retain on Main",
        "implementation": "Preserve master owner service",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "studio-voice",
        "name": "Manual trigger to generated resonator",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/studio.js#L121-L177",
        "inputs": "Manual event, resonator settings, event amplitude",
        "outputs": "Generated modal sound and event metadata",
        "path": "Create manual event→resonator.trigger→Patch output. Event is deduplicated by destination/note and uses latched strike params. Valid output reachability required.",
        "equivalent": "Native graph is the functionality.",
        "missing": [],
        "evidence": "Source and factory demo model",
        "limits": "Only the standalone Studio mechanism is class A. Host V7 or Cathedral resonance and timers are different.",
        "interface": "Replace with factory graph preset",
        "implementation": "Reuse existing nodes and event model",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "studio-gain-staging",
        "name": "Constant branch attenuation as two stages",
        "category": "Graph",
        "class": "B",
        "confidence": "High",
        "source": "stage-06/audio.js#L229-L274",
        "inputs": "Prepared input, constant gains and unity connections",
        "outputs": "Scaled audio branch",
        "path": "Studio compiles branch level and mute with its routing. For fixed gains in [0,1], two successive Gain nodes give a product equal to a single Gain node after settling, even when no cable gain is used.",
        "equivalent": "Existing series Gain nodes. Equivalence is numerical in steady state, conditional on unchanged input and no other outputs.",
        "missing": [],
        "evidence": "Source reasoning via linear gain multiplication",
        "limits": "Transient smoothing and fan-out tap location change. Class B covers steady-state attenuation only.",
        "interface": "Move to branch inspector",
        "implementation": "Reuse existing Gain node or audio cable level",
        "projectable": false,
        "authorability": "Existing editor for bounded equivalent named in record",
        "before": "B",
        "phaseIV": null
      },
      {
        "id": "studio-event-conditioning",
        "name": "MIDI filtering and sparse note interpretation",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-06/music.js#L44-L62",
        "inputs": "Shared MIDI/recording/phrase event; track, channel, confidence, interval range",
        "outputs": "Interpreted one-shot event payload",
        "path": "Musical input filters source/channel/note/confidence, transforms via Direct/Sparse accents/Folded bass; successful events update last toll time.",
        "equivalent": "Native Musical input linked to sample or body events. Uses existing shared event source service.",
        "missing": [],
        "evidence": "Source and native model ports",
        "limits": "Raw user MIDI import and transport remain services. Standalone direct event predicate beyond node's modes is unavailable.",
        "interface": "Move to node inspector",
        "implementation": "Reuse existing event node",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "studio-routing",
        "name": "Parallel filtered engine listening",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/model.js#L44-L56",
        "inputs": "Engine tap, branch settings, listen mode",
        "outputs": "Patch output Audio",
        "path": "Tap → multiple gain/filter branches → Mixer/Output; accepts fan-out and many inputs. User can toggle output selection.",
        "equivalent": "Native Parallel Engine Processing example; rebuild with existing graph.",
        "missing": [],
        "evidence": "Source, model and fixture",
        "limits": "Listen mode affects return path. Engine DSP and backend still required as allowed source primitive.",
        "interface": "Factory graph preset",
        "implementation": "Reusable processing, retain host tap/exclusive-listen service",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "studio-bodies",
        "name": "Recorded body and excitation allocation",
        "category": "Graph",
        "class": "E",
        "confidence": "High",
        "source": "stage-06/mechanisms.js#L108-L244",
        "inputs": "Recording, event and vehicle snapshot, spectral profile and constituent state",
        "outputs": "Sustained and struck layer gains, filtered responses",
        "path": "A body node resynthesizes/filters configured sample resource, reads physical drive and combines direct, mechanical and sympathetic sound.",
        "equivalent": "Existing body encapsulates implementation. General graph cannot recreate its internals from common gain and resonance nodes.",
        "missing": [
          "spectral-dsp",
          "musical-dsp",
          "resource",
          "collections"
        ],
        "evidence": "Direct physical/body implementation",
        "limits": "Body represents the reusable specialized primitive category. Available node is not the same as expressible internal algorithm.",
        "interface": "Expose group controls; inspector details",
        "implementation": "Retain a specialized node with documented inputs",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "studio-constituents",
        "name": "Family and constituent trims, mute and solo",
        "category": "Mix",
        "class": "C",
        "confidence": "High",
        "source": "stage-06/mechanisms.js#L136-L159",
        "inputs": "Body id, family gain, member gain/mute and sibling solo flags",
        "outputs": "Smoothed mix gain or blocked voices",
        "path": "Apply group gain × member gain unless node or member muted, or a same-family solo excludes this member.",
        "equivalent": "Individual audio gain stages and branch solo exist in Studio. Per-family scopes global across instances and shadowing need an owned policy.",
        "missing": [
          "typed-math",
          "logic",
          "collections",
          "ownership"
        ],
        "evidence": "Direct mechanisms body update and quality inspector UI",
        "limits": "Moving family trim into a node instance changes provenance/scope.",
        "interface": "Optional family and per-instance group macros",
        "implementation": "Document and disentangle global and graph parameters",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "legacy-v61",
        "name": "Dedicated quality Bell/Bayan layers and shadowing",
        "category": "Mix",
        "class": "C",
        "confidence": "High",
        "source": "stage-06/quality.js#L241-L305",
        "inputs": "MIDI events, local layer banks, studio audible mode and bank owners",
        "outputs": "Layer sample or Studio voice; layer monitor",
        "path": "quality.shadowed disables dedicated monitoring if an unmuted Studio Sample uses the same bank or selected listen mode owns it; solo can override. Strike and release handled separately.",
        "equivalent": "Studio sample group reproduces selected cases. Must account for both event subscriptions and tails.",
        "missing": [
          "events",
          "resource",
          "routing",
          "ownership"
        ],
        "evidence": "Direct shadowed, audible, sync and strike",
        "limits": "Similar names are insufficient evidence of redundant pathways. Explicit duplicate-note test required.",
        "interface": "Advanced compatibility area",
        "implementation": "Retain temporarily; migrate after shadowing and release parity",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "quantity-convert",
        "name": "Compatible quantity conversion and MagnitudeIn",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/quantities.js#L1",
        "inputs": "Verified typed source, compatible unit/magnitude reference",
        "outputs": "Scaled physical value or explicit scalar magnitude",
        "path": "Authored unit bindings are prepared from shared registry and scale compatible representations. MagnitudeIn unwraps explicit reference unit for separate mapping.",
        "equivalent": "Available in WIRE19 and Studio; legacy edges keep existing semantics.",
        "missing": [],
        "evidence": "Previous Stage 07 adapter and magnitude regression artifacts",
        "limits": "Intentional semantic remapping still needs explicit map. Coverage only for registered pairs.",
        "interface": "Move to inspector",
        "implementation": "Retain shared registry and explicit adapter contract",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "typed-derivative",
        "name": "Signed sampled throttle/RPM derivative",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/index.html#L3708-L3739",
        "inputs": "Verified sampled throttle or RPM; elapsed frame time; mode",
        "outputs": "Signed derivative in selected compatible unit; timing status",
        "path": "WIRE19 sends raw elapsed for rate nodes. Typed path resets on engine mode discontinuity and delegates guarded derivative to shared quantity registry.",
        "equivalent": "Rate of Change (typed) then optional MagnitudeIn to Studio. Native test verifies bridge snapshot.",
        "missing": [],
        "evidence": "typed-rate-browser.test.cjs and TYPED-RATE.md",
        "limits": "Frame-domain sample misses shorter or phase-misaligned gestures. Does not output an event.",
        "interface": "Move to node inspector",
        "implementation": "Reuse existing typed primitive",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": {
          "after": "A",
          "boundary": "Prior throttle/RPM retained. Added verified vehicle-speed derivative profile.",
          "file": "temporal.md",
          "missing": "Continuous force, steering, brake/clutch analog sampling and higher derivative domains."
        }
      },
      {
        "id": "wire-destination",
        "name": "WIRE19 scalar application and legacy envelope",
        "category": "Graph",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3691-L3804",
        "inputs": "Manual value, finite compatible link; legacy terms; attack/release",
        "outputs": "Effective clamped destination and active/receiving flags",
        "path": "One input supplies a replacement scalar when present. Legacy combiner starts from manual value, combines terms then smooths its envelope. Quantity scale is applied independently where authored.",
        "equivalent": "Existing authored routes and imported compatibility are supported. A generic authored modulation sum cannot model ownership and lifecycle identically.",
        "missing": [
          "ownership"
        ],
        "evidence": "Direct wireEvaluateNode and wireEvaluate",
        "limits": "Legacy envelope does not mean all cables add. Limits differ base/effective and final DSP consumer.",
        "interface": "Move to selection inspector",
        "implementation": "Preserve legacy bridge semantics, add explicit writer model",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Registry, Finder and explicit delayed publication experiment.",
          "file": "bridge.html",
          "missing": "Production reverse publication with complete target ownership policy."
        }
      },
      {
        "id": "graph-preset",
        "name": "Graph validation, serialization and migration",
        "category": "Infrastructure",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/model.js#L100-L153",
        "inputs": "Node/edge IDs, params, budgets, groups, stock scope",
        "outputs": "Compiled ordered topology or validation error",
        "path": "Validate first, make nodes, classify ports, reject duplicate edges and resource budget excess, prepare typed bindings then compile DAG. Saved groups/positions do not carry live DSP state.",
        "equivalent": "Graph describes configuration and relies on compiler.",
        "missing": [],
        "evidence": "Direct compile and Studio write; WIRE prepare separate",
        "limits": "Bound limit 48 nodes/120 cables for Studio; reject cross-domain cycles and writes before installing.",
        "interface": "Retain patch save/open",
        "implementation": "Core execution and persistence infrastructure",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "host-preset",
        "name": "Host preset restore and history",
        "category": "Infrastructure",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L7512-L7598",
        "inputs": "Manual values, graph snapshots, listener state, settings, legacy JSON",
        "outputs": "Validated applied session settings; undo snapshots",
        "path": "Translate known presets, prepare graph payloads, defer drive/ratio writes, redispatch DOM handlers, restore graph and analysis. Debounced history commits after 280 ms.",
        "equivalent": "No graph node stores host settings or recovers transactional graph state.",
        "missing": [],
        "evidence": "Direct presetSnapshot, presetTranslate, presetApply and histCommit",
        "limits": "Binary recordings and existing oscillator/sample history are not recalled. DOM handler ordering can overwrite a value from a macro.",
        "interface": "Retain session command",
        "implementation": "Keep versioned snapshot and test recovery invariants",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "sound-library",
        "name": "Sound-library assignment and readiness",
        "category": "Infrastructure",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/sound-library.js#L1",
        "inputs": "Folder/file selection, manifests, asset roles and engine state",
        "outputs": "Validated assignments, readiness, reason codes",
        "path": "Validate backend/source state, identify supported role candidates, decode under role constraints and gate start on actual readiness. Optional groups can fail independently.",
        "equivalent": "Asset references in Studio patches require this or another loader. No graph processes permission/pickers/manifest recovery.",
        "missing": [],
        "evidence": "Source and sound-library.test.cjs",
        "limits": "Full mounted hardware fixture set unverified. Source side effects differ across decoders.",
        "interface": "Retain Sound Library",
        "implementation": "Core assets and resource manager",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "spectral-monitor",
        "name": "Shared spectrum waterfall and RPM order map",
        "category": "Analysis",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L7628-L7647",
        "inputs": "Selectable audio tap, FFT/smoothing, telemetry, regional settings",
        "outputs": "Analyzer frames and spectrum rendering",
        "path": "Attach audio inspection; capture into history with measured centers; map order to order×renderedRPM/60 per frame; optionally choose shorter FFT from crossover. UI draws at its own rate.",
        "equivalent": "Analyzer→Spectral tilt/imprint computes control profile, not display history or synchronized telemetry.",
        "missing": [],
        "evidence": "Source specAttach, specCapture, r2Bin/r2Render",
        "limits": "Inspection recording and decorative paint are separable. Similar displays don't share identical source or time references.",
        "interface": "Retain analysis workspace; optional compact monitor",
        "implementation": "Observation infrastructure separate from computation graph",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "audio-capture",
        "name": "Retrospective worklet ZIP capture",
        "category": "Analysis",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L8382-L8486",
        "inputs": "Selected existing buses; timestamped settings and telemetry",
        "outputs": "Rolling PCM stems and archived context",
        "path": "AudioWorklet writes bounded multi-tap PCM. Trim UI data independently to time span. Export WAVs and telemetry/settings archive on demand.",
        "equivalent": "Graph taps can identify inputs but can't schedule device capture or persist buffers.",
        "missing": [],
        "evidence": "Direct retroProcessorSource, retroSave and retroReceive",
        "limits": "Private recording handling and record consent are host concerns. No capture is created by classifier.",
        "interface": "Retain dedicated capture command",
        "implementation": "Core analyzer and persistence service",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "analysis-calculus",
        "name": "Analysis calculus and cursor telemetry",
        "category": "Analysis",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L9127-L9174",
        "inputs": "Historical arrays, timestamps, gaps, derivative/integral options",
        "outputs": "Mapped series and displayed statistics",
        "path": "Operate on bounded captured arrays and explicit irregular x coordinates. Reject/skip boundaries as defined by derivative/integrate policy.",
        "equivalent": "Typed frame derivative is online control and has different interpolation/gaps; an analysis pass needs series inputs and integration.",
        "missing": [
          "collections",
          "typed-math",
          "observability"
        ],
        "evidence": "Direct calcDerivative, calcIntegrate and calcMap",
        "limits": "No direct equivalence between displayed historical derivative and rate signal output.",
        "interface": "Advanced analysis configuration",
        "implementation": "Reuse bounded off-audio-thread series operators",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "diagnostic-ab",
        "name": "Acoustic A/A/B signal audit",
        "category": "Analysis",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L8745-L8915",
        "inputs": "Tap selections, settings, normalized audio metrics and drive conditions",
        "outputs": "Measured differences and run validity",
        "path": "Attach per tap, aggregate RMS and spectral metrics, evaluate A/A drift and telemetry conditions before comparing B. Runs by diagnostics scheduler with separate release.",
        "equivalent": "Studio signal inspector can display instantaneous values and scope, but lacks matched multi-tap runs/ledger.",
        "missing": [],
        "evidence": "Direct ainFrame/ainCompare/ainTick",
        "limits": "A/B integration depends on repeatable inputs and runtime monitoring state. No rank from visual differences alone.",
        "interface": "Retain audit utility",
        "implementation": "Observation and experiment infrastructure",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "legacy-backend-toggle",
        "name": "Legacy V9 updater reachability",
        "category": "Compatibility",
        "class": "U",
        "confidence": "Medium",
        "source": "stage-07/index.html#L6150-L6173",
        "inputs": "Legacy score and rendering nodes",
        "outputs": "Historical V9 view/readouts",
        "path": "Legacy updater is defined. Main tick calls eb10Update rather than eb9Update. Need inspect every direct/indirect invocation and background path before deciding removal.",
        "equivalent": "No equivalent needed if unreachable under all supported modes. Avoid concluding based on one RAF path.",
        "missing": [],
        "evidence": "Static anomaly; verify targeted browser/parser",
        "limits": "Retirement candidate remains unapproved. Fields are shared by V10 and may still be active.",
        "interface": "Requires user decision",
        "implementation": "Audit readers individually before migration",
        "projectable": false,
        "authorability": "Requires further investigation",
        "before": "U",
        "phaseIV": null
      },
      {
        "id": "duplicate-library-launch",
        "name": "Multiple Sound Library entry points",
        "category": "Compatibility",
        "class": "G",
        "confidence": "High",
        "source": "stage-07/index.html#L6886-L6898",
        "inputs": "Work panel launch, startup overlay",
        "outputs": "Same Library open function or fallback selection",
        "path": "Existing buttons dispatch shared conditional loader. Locations cover different user tasks.",
        "equivalent": "A graph need not own navigation. Multi-entry command can be centralized with aliases.",
        "missing": [],
        "evidence": "Direct common handler plus installSoundLibrary; prior independent UI probe",
        "limits": "Retire nothing until launch coverage observed under no library, stopped and running conditions.",
        "interface": "Consolidate command, retain contextual entry points",
        "implementation": "Consolidate implementation, retain aliases",
        "projectable": false,
        "authorability": "Candidate for consolidation after verification",
        "before": "G",
        "phaseIV": null
      }
    ],
    "controls": [
      {
        "id": "param-engine",
        "behavior": "pedal-demand",
        "kind": "adjustment"
      },
      {
        "id": "param-vol",
        "behavior": "master",
        "kind": "adjustment"
      },
      {
        "id": "param-cabinMix",
        "behavior": "cabin-route",
        "kind": "adjustment"
      },
      {
        "id": "param-v15Backend",
        "behavior": "legacy-backend-toggle",
        "kind": "adjustment"
      },
      {
        "id": "param-v15State",
        "behavior": "engine-r4",
        "kind": "adjustment"
      },
      {
        "id": "param-v15Blips",
        "behavior": "transient-blip",
        "kind": "adjustment"
      },
      {
        "id": "param-coastOn",
        "behavior": "road-blend",
        "kind": "adjustment"
      },
      {
        "id": "param-coastLevel",
        "behavior": "road-blend",
        "kind": "adjustment"
      },
      {
        "id": "param-ebEnabled",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-ebLevel",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-rbOn",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbLevel",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-v12Couple",
        "behavior": "bayan-coupling",
        "kind": "adjustment"
      },
      {
        "id": "param-v12Coupling",
        "behavior": "bayan-coupling",
        "kind": "adjustment"
      },
      {
        "id": "param-rbBright",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbInertia",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Mix",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-spImmersion",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-ebRatio",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-ebMode",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-ebFold",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-ebDetune",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-ebPressure",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-unifiedFill",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-limiterStrength",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9On",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Track",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Seek",
        "behavior": "score-transport",
        "kind": "adjustment"
      },
      {
        "id": "param-specOn",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-rpmMapAxis",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specSource",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specMode",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specFFT",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specRefresh",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specSeconds",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specRegion",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specBlack",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specWhite",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specGamma",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specShadow",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specMid",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specHigh",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specTilt",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specSmooth",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specPalette",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specCustom",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specMin",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-specMax",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2cycles",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-extendedRev",
        "behavior": "engine-banks",
        "kind": "adjustment"
      },
      {
        "id": "param-carPreset",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-hpPower",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-mass",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-finalDrive",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-engineInertia",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-tractionAssist",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-assist",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-autoLaunch",
        "behavior": "clutch-solver",
        "kind": "adjustment"
      },
      {
        "id": "param-human",
        "behavior": "gearbox-shift",
        "kind": "adjustment"
      },
      {
        "id": "param-syncEase",
        "behavior": "gearbox-shift",
        "kind": "adjustment"
      },
      {
        "id": "param-gearProfile",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio0",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio1",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio2",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio3",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio4",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio5",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-ratio6",
        "behavior": "powertrain",
        "kind": "adjustment"
      },
      {
        "id": "param-knobLevel",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-labourOn",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-labourAmount",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-labourDrive",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-labourThreshold",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-labourBass",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-boomHz",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-boomGain",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-boomQ",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-rough",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-labourAttack",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-labourRelease",
        "behavior": "load-lug",
        "kind": "adjustment"
      },
      {
        "id": "param-phaseOn",
        "behavior": "environment",
        "kind": "adjustment"
      },
      {
        "id": "param-envPreset",
        "behavior": "environment",
        "kind": "adjustment"
      },
      {
        "id": "param-envDistance",
        "behavior": "environment",
        "kind": "adjustment"
      },
      {
        "id": "param-envPan",
        "behavior": "environment",
        "kind": "adjustment"
      },
      {
        "id": "param-envAmount",
        "behavior": "environment",
        "kind": "adjustment"
      },
      {
        "id": "param-fxBypass",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-bass",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-mid",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-treble",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-hp",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-lp",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-wet",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-decay",
        "behavior": "engine-fx",
        "kind": "adjustment"
      },
      {
        "id": "param-afMode",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afProfile",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afMin",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afMax",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afMusic",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afConfidence",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afDetune",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afSpectrum",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afInharmonic",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afVoices",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afOriginal",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afProgress",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afDistance",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afRPM",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-afStationary",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Sync",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Over",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Decay",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Spatial",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Scale",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Room",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Material",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Excite",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Ahead",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Behind",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10Elastic",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-eb10WetSolo",
        "behavior": "cathedral",
        "kind": "adjustment"
      },
      {
        "id": "param-ebCyl",
        "behavior": "bayan-left",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Tol",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Boost",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Transpose",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Speed",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Loop",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-eb9Melody",
        "behavior": "midi-imprint",
        "kind": "adjustment"
      },
      {
        "id": "param-rbImprint",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbResonance",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbTol",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbMidi",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbField",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-rbShift",
        "behavior": "bayan-right",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3On",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Depth",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Throttle",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Donor",
        "behavior": "bayan-spectral-eq",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Bass",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Limit",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Smooth",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb3Trim",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4On",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Preset",
        "behavior": "bayan-harmonic-resynthesis",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Mix",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Morph",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Residual",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Beat",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4BeatHz",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Tilt",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Body",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Partials",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Response",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Trim",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4RefPitch",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Donor",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Interp",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Throttle",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb4Protect",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb5On",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb5Offset",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb5Flatten",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb5Overlap",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb5Length",
        "behavior": "bayan-texture",
        "kind": "adjustment"
      },
      {
        "id": "param-eb5Spread",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2On",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Preset",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Level",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Registers",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Converge",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Spread",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Cadence",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Resolve",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceOn0",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceRatio0",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceGain0",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb6VoiceCents0",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceOn1",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceRatio1",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceGain1",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb6VoiceCents1",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceOn2",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceRatio2",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceGain2",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb6VoiceCents2",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceOn3",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceRatio3",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2VoiceGain3",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb6VoiceCents3",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb6Exact",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Room",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb2Wet",
        "behavior": "bayan-legacy",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7On",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Solo",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Engine",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Primary",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Legacy",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Room",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Harmony",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Scale",
        "behavior": "maqam-root",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Play",
        "behavior": "maqam-score",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7RootMode",
        "behavior": "maqam-root",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Timbre",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Tonic",
        "behavior": "maqam-root",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Ratio",
        "behavior": "maqam-root",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Register",
        "behavior": "maqam-root",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Glide",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Tempo",
        "behavior": "maqam-score",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Spread",
        "behavior": "maqam-score",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Vibrato",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7VibRate",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Drone",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Morph",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb8Pattern",
        "behavior": "drone-pattern",
        "kind": "adjustment"
      },
      {
        "id": "param-eb8Speed",
        "behavior": "drone-pattern",
        "kind": "adjustment"
      },
      {
        "id": "param-eb8Depth",
        "behavior": "drone-pattern",
        "kind": "adjustment"
      },
      {
        "id": "param-eb8Solo",
        "behavior": "drone-pattern",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Sync",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Expression",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Degrees",
        "behavior": "maqam-root",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7VoiceOn0",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Cents0",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Gain0",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7VoiceOn1",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Cents1",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Gain1",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7VoiceOn2",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Cents2",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Gain2",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7VoiceOn3",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Cents3",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Gain3",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7VoiceOn4",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Cents4",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Gain4",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-eb7Inspect",
        "behavior": "maqam-voice",
        "kind": "adjustment"
      },
      {
        "id": "param-spOutput",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDepth",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDiffuse",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spReflections",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spWidth_engine",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spPan_engine",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDist_engine",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spWidth_road",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spPan_road",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDist_road",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spWidth_bayan",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spPan_bayan",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDist_bayan",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spWidth_coupling",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spPan_coupling",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDist_coupling",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spWidth_mechanics",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spPan_mechanics",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDist_mechanics",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spWidth_legacy",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spPan_legacy",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-spDist_legacy",
        "behavior": "spatial-output",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Enable",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Calibrate",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Choreo",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Master",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16HumType",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16HissType",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_hum",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_hum",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_acc",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_acc",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_dec",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_dec",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_steady",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_steady",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_roll",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_roll",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_hiss",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_hiss",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16On_events",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Gain_events",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16StopDelay",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16TailHold",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16StopHiss",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Settle",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Relay",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16PitchSource",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Order",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Fade",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Hyst",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Mix_steady",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Mix_tonal",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Mix_roll",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Mix_rollHarm",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Mix_rollMetro",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16RollRef",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16BrakeHiss",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Regulate",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Backlash",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Recharge",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Cooldown",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16PreviewFile",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-gearOverrun",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-gearSource",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-gearMetroGain",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-gearMechanism",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-gearSyncGain",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-gearFall",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-gearLug",
        "behavior": "shift-sounds",
        "kind": "adjustment"
      },
      {
        "id": "param-r2fps",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2axis",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2omin",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2omax",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2harm",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2wrap",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2cut",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2dual",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-r2cross",
        "behavior": "spectral-monitor",
        "kind": "adjustment"
      },
      {
        "id": "param-keyIn",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-keyOut",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-keyDb",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-keyFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqKeyInFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqKeyCurve",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-crankIn",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-crankOut",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-crankDb",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-catchMs",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqCrankGap",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqCrankInFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqCrankOutFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqCrankCurve",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-idleFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqIdleCurve",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqIdleDb",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqIdleHandoff",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqBayanDelay",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqBayanFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqBayanCurve",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqFieldDelay",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqFieldFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqFieldCurve",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-r16HumLead",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16DoorGap",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16HumRun",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16Door",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHumDb",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHumFade",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHumRelease",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqDoorDb",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqDoorIn",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqDoorOut",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqDoorFadeIn",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqDoorFadeOut",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqRailCurve",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-r16StartDelay",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-r16StartHiss",
        "behavior": "rail-traction",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHissDb",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHissIn",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHissOut",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHissFadeIn",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-seqHissFadeOut",
        "behavior": "engine-startup",
        "kind": "adjustment"
      },
      {
        "id": "param-auditSearch",
        "behavior": "quantity-convert",
        "kind": "adjustment"
      },
      {
        "id": "param-auditFilter",
        "behavior": "quantity-convert",
        "kind": "adjustment"
      },
      {
        "id": "param-auditControl",
        "behavior": "quantity-convert",
        "kind": "adjustment"
      },
      {
        "id": "param-auditGroup",
        "behavior": "quantity-convert",
        "kind": "adjustment"
      },
      {
        "id": "param-auditDuration",
        "behavior": "quantity-convert",
        "kind": "adjustment"
      },
      {
        "id": "param-auditLive",
        "behavior": "quantity-convert",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticEnabled",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticReceiver",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticPattern",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticTarget",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticOrbit",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_x",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_z",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_height",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_yaw",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_engineX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_engineY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_engineZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_mechanicsX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_mechanicsY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_mechanicsZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_radioX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_radioY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_radioZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_bayanX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_bayanY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_bayanZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_roadX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_roadY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_roadZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_couplingX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_couplingY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_couplingZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_fieldX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_fieldY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_fieldZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_humX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_humY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_humZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_accX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_accY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_accZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_decX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_decY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_decZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_steadyX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_steadyY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_steadyZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_rollX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_rollY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_rollZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_hissX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_hissY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_hissZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_eventsX",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_eventsY",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-acousticCoord_rail_eventsZ",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-specCalcX",
        "behavior": "analysis-calculus",
        "kind": "adjustment"
      },
      {
        "id": "param-specCalcY",
        "behavior": "analysis-calculus",
        "kind": "adjustment"
      },
      {
        "id": "param-specCalcMetric",
        "behavior": "analysis-calculus",
        "kind": "adjustment"
      },
      {
        "id": "param-specCalcSpan",
        "behavior": "analysis-calculus",
        "kind": "adjustment"
      },
      {
        "id": "param-specCalcMax",
        "behavior": "analysis-calculus",
        "kind": "adjustment"
      },
      {
        "id": "param-specCalcAggregate",
        "behavior": "analysis-calculus",
        "kind": "adjustment"
      },
      {
        "id": "param-radEnabled",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radClean",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radProfile",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radGate",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radGap",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radPhrase",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radJitter",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radSpeed",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radVol",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radHP",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radLP",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radDrive",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radNoise",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radRoom",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radHorn",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radClick",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radHum",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radWow",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radFaultRate",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radFaultDepth",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radFaultTime",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radCabinTrim",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radThreshold",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-radNumber",
        "behavior": "dispatcher",
        "kind": "adjustment"
      },
      {
        "id": "param-studioDemos",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-studioBankName",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-acListen",
        "behavior": "space-geometry",
        "kind": "adjustment"
      },
      {
        "id": "param-wire19Kind",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-wireMapNext",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-wireMergeKind",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-wireControlGroup",
        "behavior": "wire-destination",
        "kind": "adjustment"
      },
      {
        "id": "param-wireMixerSearch",
        "behavior": "wire-destination",
        "kind": "adjustment"
      },
      {
        "id": "param-wireMixerChoice",
        "behavior": "wire-destination",
        "kind": "adjustment"
      },
      {
        "id": "param-wireRecipe",
        "behavior": "wire-destination",
        "kind": "adjustment"
      },
      {
        "id": "param-wire19Source",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-wire19Target",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-wireQuickSearch",
        "behavior": "graph-preset",
        "kind": "adjustment"
      },
      {
        "id": "param-wireQuickResults",
        "behavior": "graph-preset",
        "kind": "adjustment"
      }
    ]
  },
  "result": {
    "before": {
      "eligible": 38,
      "optimum": [
        {
          "budget": 5,
          "families": [
            "typed-math",
            "collections",
            "ownership",
            "routing",
            "spatial-dsp"
          ],
          "newFamilies": [
            "typed-math",
            "collections",
            "ownership",
            "routing",
            "spatial-dsp"
          ],
          "cost": 5,
          "count": 5,
          "covered": [
            "environment",
            "cabin-route",
            "spatial-output",
            "master",
            "wire-destination"
          ],
          "feasible": 295,
          "optimalSets": 1
        },
        {
          "budget": 8,
          "families": [
            "typed-math",
            "state",
            "events",
            "ownership",
            "routing",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "state",
            "events",
            "ownership",
            "routing",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "cost": 8,
          "count": 10,
          "covered": [
            "engine-startup",
            "shutdown",
            "rail-choreo",
            "score-transport",
            "cabin-route",
            "spatial-output",
            "dispatcher",
            "master",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 1900,
          "optimalSets": 2
        },
        {
          "budget": 10,
          "families": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "ownership",
            "routing",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "ownership",
            "routing",
            "resource",
            "transport"
          ],
          "cost": 10,
          "count": 15,
          "covered": [
            "engine-banks",
            "engine-startup",
            "shutdown",
            "environment",
            "rail-roll",
            "rail-choreo",
            "bayan-coupling",
            "maqam-score",
            "drone-pattern",
            "score-transport",
            "dispatcher",
            "master",
            "studio-constituents",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 4957,
          "optimalSets": 1
        },
        {
          "budget": 12,
          "families": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "resource",
            "transport"
          ],
          "cost": 12,
          "count": 23,
          "covered": [
            "pedal-demand",
            "pedal-smoothing",
            "gearbox-shift",
            "assist",
            "engine-banks",
            "engine-limiter",
            "engine-startup",
            "shutdown",
            "load-lug",
            "environment",
            "road-blend",
            "rail-traction",
            "rail-roll",
            "rail-choreo",
            "bayan-coupling",
            "maqam-score",
            "drone-pattern",
            "score-transport",
            "dispatcher",
            "master",
            "studio-constituents",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 10125,
          "optimalSets": 1
        },
        {
          "budget": 15,
          "families": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "tuning",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "musical-dsp",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "tuning",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "musical-dsp",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "cost": 15,
          "count": 32,
          "covered": [
            "pedal-demand",
            "pedal-smoothing",
            "gearbox-shift",
            "assist",
            "engine-banks",
            "engine-limiter",
            "engine-startup",
            "shutdown",
            "load-lug",
            "environment",
            "road-blend",
            "rail-traction",
            "rail-roll",
            "rail-choreo",
            "bayan-left",
            "bayan-extend",
            "bayan-legacy",
            "bayan-right",
            "bayan-coupling",
            "maqam-root",
            "maqam-score",
            "maqam-voice",
            "drone-pattern",
            "score-transport",
            "space-geometry",
            "cabin-route",
            "spatial-output",
            "dispatcher",
            "master",
            "studio-constituents",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 18365,
          "optimalSets": 2
        }
      ],
      "counts": [
        {
          "id": "typed-math",
          "direct": 23,
          "transitive": 33,
          "immediate": 0,
          "bundled": 0,
          "controls": 358,
          "subsystemCount": 9,
          "dependencyCentrality": 9
        },
        {
          "id": "comparisons",
          "direct": 0,
          "transitive": 15,
          "immediate": 0,
          "bundled": 0,
          "controls": 147,
          "subsystemCount": 7,
          "dependencyCentrality": 2
        },
        {
          "id": "logic",
          "direct": 13,
          "transitive": 15,
          "immediate": 0,
          "bundled": 0,
          "controls": 147,
          "subsystemCount": 7,
          "dependencyCentrality": 1
        },
        {
          "id": "state",
          "direct": 17,
          "transitive": 24,
          "immediate": 0,
          "bundled": 0,
          "controls": 262,
          "subsystemCount": 5,
          "dependencyCentrality": 4
        },
        {
          "id": "events",
          "direct": 9,
          "transitive": 13,
          "immediate": 0,
          "bundled": 0,
          "controls": 122,
          "subsystemCount": 7,
          "dependencyCentrality": 3
        },
        {
          "id": "gesture",
          "direct": 2,
          "transitive": 2,
          "immediate": 0,
          "bundled": 0,
          "controls": 9,
          "subsystemCount": 2,
          "dependencyCentrality": 0
        },
        {
          "id": "collections",
          "direct": 18,
          "transitive": 18,
          "immediate": 0,
          "bundled": 0,
          "controls": 246,
          "subsystemCount": 9,
          "dependencyCentrality": 1
        },
        {
          "id": "tuning",
          "direct": 6,
          "transitive": 6,
          "immediate": 0,
          "bundled": 0,
          "controls": 112,
          "subsystemCount": 2,
          "dependencyCentrality": 0
        },
        {
          "id": "acceleration",
          "direct": 1,
          "transitive": 10,
          "immediate": 0,
          "bundled": 0,
          "controls": 86,
          "subsystemCount": 3,
          "dependencyCentrality": 1
        },
        {
          "id": "ownership",
          "direct": 23,
          "transitive": 30,
          "immediate": 1,
          "bundled": 1,
          "controls": 281,
          "subsystemCount": 10,
          "dependencyCentrality": 8
        },
        {
          "id": "routing",
          "direct": 16,
          "transitive": 18,
          "immediate": 0,
          "bundled": 2,
          "controls": 248,
          "subsystemCount": 7,
          "dependencyCentrality": 5
        },
        {
          "id": "feedback",
          "direct": 0,
          "transitive": 0,
          "immediate": 0,
          "bundled": 2,
          "controls": 0,
          "subsystemCount": 0,
          "dependencyCentrality": 0
        },
        {
          "id": "simulation",
          "direct": 10,
          "transitive": 10,
          "immediate": 0,
          "bundled": 1,
          "controls": 86,
          "subsystemCount": 3,
          "dependencyCentrality": 0
        },
        {
          "id": "musical-dsp",
          "direct": 2,
          "transitive": 2,
          "immediate": 0,
          "bundled": 2,
          "controls": 41,
          "subsystemCount": 2,
          "dependencyCentrality": 0
        },
        {
          "id": "spectral-dsp",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 2,
          "controls": 8,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "spatial-dsp",
          "direct": 3,
          "transitive": 3,
          "immediate": 0,
          "bundled": 4,
          "controls": 76,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "resource",
          "direct": 14,
          "transitive": 21,
          "immediate": 0,
          "bundled": 0,
          "controls": 256,
          "subsystemCount": 7,
          "dependencyCentrality": 4
        },
        {
          "id": "engine-dsp",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 2,
          "controls": 0,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "config",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 0,
          "controls": 15,
          "subsystemCount": 1,
          "dependencyCentrality": 1
        },
        {
          "id": "transport",
          "direct": 8,
          "transitive": 8,
          "immediate": 0,
          "bundled": 1,
          "controls": 78,
          "subsystemCount": 4,
          "dependencyCentrality": 0
        },
        {
          "id": "observability",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 1,
          "controls": 6,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "authoring",
          "direct": 0,
          "transitive": 0,
          "immediate": 0,
          "bundled": 1,
          "controls": 0,
          "subsystemCount": 0,
          "dependencyCentrality": 0
        }
      ]
    },
    "after": {
      "eligible": 38,
      "optimum": [
        {
          "budget": 5,
          "families": [
            "typed-math",
            "collections",
            "ownership",
            "routing",
            "spatial-dsp"
          ],
          "newFamilies": [
            "typed-math",
            "collections",
            "ownership",
            "routing",
            "spatial-dsp"
          ],
          "cost": 5,
          "count": 5,
          "covered": [
            "environment",
            "cabin-route",
            "spatial-output",
            "master",
            "wire-destination"
          ],
          "feasible": 295,
          "optimalSets": 1
        },
        {
          "budget": 8,
          "families": [
            "typed-math",
            "state",
            "events",
            "ownership",
            "routing",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "state",
            "events",
            "ownership",
            "routing",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "cost": 8,
          "count": 10,
          "covered": [
            "engine-startup",
            "shutdown",
            "rail-choreo",
            "score-transport",
            "cabin-route",
            "spatial-output",
            "dispatcher",
            "master",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 1900,
          "optimalSets": 2
        },
        {
          "budget": 10,
          "families": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "ownership",
            "routing",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "ownership",
            "routing",
            "resource",
            "transport"
          ],
          "cost": 10,
          "count": 15,
          "covered": [
            "engine-banks",
            "engine-startup",
            "shutdown",
            "environment",
            "rail-roll",
            "rail-choreo",
            "bayan-coupling",
            "maqam-score",
            "drone-pattern",
            "score-transport",
            "dispatcher",
            "master",
            "studio-constituents",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 4957,
          "optimalSets": 1
        },
        {
          "budget": 12,
          "families": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "resource",
            "transport"
          ],
          "cost": 12,
          "count": 23,
          "covered": [
            "pedal-demand",
            "pedal-smoothing",
            "gearbox-shift",
            "assist",
            "engine-banks",
            "engine-limiter",
            "engine-startup",
            "shutdown",
            "load-lug",
            "environment",
            "road-blend",
            "rail-traction",
            "rail-roll",
            "rail-choreo",
            "bayan-coupling",
            "maqam-score",
            "drone-pattern",
            "score-transport",
            "dispatcher",
            "master",
            "studio-constituents",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 10125,
          "optimalSets": 1
        },
        {
          "budget": 15,
          "families": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "tuning",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "musical-dsp",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "newFamilies": [
            "typed-math",
            "comparisons",
            "logic",
            "state",
            "events",
            "collections",
            "tuning",
            "acceleration",
            "ownership",
            "routing",
            "simulation",
            "musical-dsp",
            "spatial-dsp",
            "resource",
            "transport"
          ],
          "cost": 15,
          "count": 32,
          "covered": [
            "pedal-demand",
            "pedal-smoothing",
            "gearbox-shift",
            "assist",
            "engine-banks",
            "engine-limiter",
            "engine-startup",
            "shutdown",
            "load-lug",
            "environment",
            "road-blend",
            "rail-traction",
            "rail-roll",
            "rail-choreo",
            "bayan-left",
            "bayan-extend",
            "bayan-legacy",
            "bayan-right",
            "bayan-coupling",
            "maqam-root",
            "maqam-score",
            "maqam-voice",
            "drone-pattern",
            "score-transport",
            "space-geometry",
            "cabin-route",
            "spatial-output",
            "dispatcher",
            "master",
            "studio-constituents",
            "legacy-v61",
            "wire-destination"
          ],
          "feasible": 18365,
          "optimalSets": 2
        }
      ],
      "counts": [
        {
          "id": "typed-math",
          "direct": 23,
          "transitive": 33,
          "immediate": 0,
          "bundled": 0,
          "controls": 358,
          "subsystemCount": 9,
          "dependencyCentrality": 9
        },
        {
          "id": "comparisons",
          "direct": 0,
          "transitive": 15,
          "immediate": 0,
          "bundled": 0,
          "controls": 147,
          "subsystemCount": 7,
          "dependencyCentrality": 2
        },
        {
          "id": "logic",
          "direct": 13,
          "transitive": 15,
          "immediate": 0,
          "bundled": 0,
          "controls": 147,
          "subsystemCount": 7,
          "dependencyCentrality": 1
        },
        {
          "id": "state",
          "direct": 17,
          "transitive": 24,
          "immediate": 0,
          "bundled": 0,
          "controls": 262,
          "subsystemCount": 5,
          "dependencyCentrality": 4
        },
        {
          "id": "events",
          "direct": 9,
          "transitive": 13,
          "immediate": 0,
          "bundled": 0,
          "controls": 122,
          "subsystemCount": 7,
          "dependencyCentrality": 3
        },
        {
          "id": "gesture",
          "direct": 2,
          "transitive": 2,
          "immediate": 0,
          "bundled": 0,
          "controls": 9,
          "subsystemCount": 2,
          "dependencyCentrality": 0
        },
        {
          "id": "collections",
          "direct": 18,
          "transitive": 18,
          "immediate": 0,
          "bundled": 0,
          "controls": 246,
          "subsystemCount": 9,
          "dependencyCentrality": 1
        },
        {
          "id": "tuning",
          "direct": 6,
          "transitive": 6,
          "immediate": 0,
          "bundled": 0,
          "controls": 112,
          "subsystemCount": 2,
          "dependencyCentrality": 0
        },
        {
          "id": "acceleration",
          "direct": 1,
          "transitive": 10,
          "immediate": 0,
          "bundled": 0,
          "controls": 86,
          "subsystemCount": 3,
          "dependencyCentrality": 1
        },
        {
          "id": "ownership",
          "direct": 23,
          "transitive": 30,
          "immediate": 1,
          "bundled": 1,
          "controls": 281,
          "subsystemCount": 10,
          "dependencyCentrality": 8
        },
        {
          "id": "routing",
          "direct": 16,
          "transitive": 18,
          "immediate": 0,
          "bundled": 2,
          "controls": 248,
          "subsystemCount": 7,
          "dependencyCentrality": 5
        },
        {
          "id": "feedback",
          "direct": 0,
          "transitive": 0,
          "immediate": 0,
          "bundled": 2,
          "controls": 0,
          "subsystemCount": 0,
          "dependencyCentrality": 0
        },
        {
          "id": "simulation",
          "direct": 10,
          "transitive": 10,
          "immediate": 0,
          "bundled": 1,
          "controls": 86,
          "subsystemCount": 3,
          "dependencyCentrality": 0
        },
        {
          "id": "musical-dsp",
          "direct": 2,
          "transitive": 2,
          "immediate": 0,
          "bundled": 2,
          "controls": 41,
          "subsystemCount": 2,
          "dependencyCentrality": 0
        },
        {
          "id": "spectral-dsp",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 2,
          "controls": 8,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "spatial-dsp",
          "direct": 3,
          "transitive": 3,
          "immediate": 0,
          "bundled": 4,
          "controls": 76,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "resource",
          "direct": 14,
          "transitive": 21,
          "immediate": 0,
          "bundled": 0,
          "controls": 256,
          "subsystemCount": 7,
          "dependencyCentrality": 4
        },
        {
          "id": "engine-dsp",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 2,
          "controls": 0,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "config",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 0,
          "controls": 15,
          "subsystemCount": 1,
          "dependencyCentrality": 1
        },
        {
          "id": "transport",
          "direct": 8,
          "transitive": 8,
          "immediate": 0,
          "bundled": 1,
          "controls": 78,
          "subsystemCount": 4,
          "dependencyCentrality": 0
        },
        {
          "id": "observability",
          "direct": 1,
          "transitive": 1,
          "immediate": 0,
          "bundled": 1,
          "controls": 6,
          "subsystemCount": 1,
          "dependencyCentrality": 0
        },
        {
          "id": "authoring",
          "direct": 0,
          "transitive": 0,
          "immediate": 0,
          "bundled": 1,
          "controls": 0,
          "subsystemCount": 0,
          "dependencyCentrality": 0
        }
      ]
    },
    "wholeFamiliesCompleted": [],
    "evidenceRecords": 11,
    "notes": "Whole-family prerequisites retained when the larger contract remains partial. A scoped example is counted in evidence, not as a full legacy retirement.",
    "rows": [
      {
        "id": "pedal-demand",
        "name": "Raw throttle demand arbitration",
        "category": "Vehicle",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L2061",
        "inputs": "Held keyboard; selected 25/55/100% level; pointer position and held state",
        "outputs": "Unsmoothed pedal demand in ratio",
        "path": "Take maximum of held pointer position and selected keyboard demand, using zero for an inactive input. Input handlers precede the simulation frame.",
        "equivalent": "Sum and range shaping exist. Neither raw held-source stream is available as an independent typed port, and Sum is not Maximum.",
        "missing": [
          "typed-math",
          "simulation"
        ],
        "evidence": "Direct formula and handlers",
        "limits": "Cockpit keyboard and pointer capture remain host responsibilities even with a reusable selector.",
        "interface": "Retain on Main",
        "implementation": "Retain host input; expose read-only demand streams",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "D",
          "boundary": "Native input changes are journalled before frame sampling.",
          "file": "temporal.md",
          "missing": "Separate raw source ownership and a full replacement of host arbitration."
        }
      },
      {
        "id": "pedal-smoothing",
        "name": "Throttle rise, release and shift suppression",
        "category": "Vehicle",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L2069",
        "inputs": "Raw pedal; stop pending; assist; shift phase and engage time",
        "outputs": "Applied throttle ratio for vehicle integration",
        "path": "During assist target is zero before selection and is multiplied by the clamped engagement fraction afterward. Integrate one-pole target with 45 ms attack and 25 ms release using dt capped at 50 ms.",
        "equivalent": "WIRE Smooth matches the one-pole arithmetic for nonnegative signals. Missing an exposed raw pedal, shift context, and safe write phase before physics.",
        "missing": [
          "simulation",
          "logic",
          "ownership"
        ],
        "evidence": "Direct formula and frame order",
        "limits": "Studio throttle is telemetry sampled after integration. Refeeding it double-filters and changes pedal timing.",
        "interface": "Retain on Main",
        "implementation": "Expose telemetry; preserve established simulation path",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "powertrain",
        "name": "Torque curve, power and vehicle configuration",
        "category": "Vehicle",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1750-L1808",
        "inputs": "Rated hp, RPM, mass, final drive, inertia, validated gear ratio drafts",
        "outputs": "Engine torque capacity and simulation constants",
        "path": "Clamped piecewise table interpolates 15 configured RPM anchors. Scale by hp × 745.699872 / (6500 × 2π/60 × 0.84). Draft commits require neutral, nearly stopped, and idle/off state.",
        "equivalent": "User curve can approximate the table. Decouple curve math from transactional simulation writes.",
        "missing": [
          "collections",
          "typed-math",
          "ownership",
          "simulation",
          "config"
        ],
        "evidence": "Direct fullTorque and configuration checks",
        "limits": "Studio smoothing/interpolation changes arithmetic if used with smooth interpolation. Array-like indexing is needed for arbitrary tables.",
        "interface": "Advanced configuration",
        "implementation": "Retain configuration transaction and use declarative table resource",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "gearbox-shift",
        "name": "Gear selection and synchronizer",
        "category": "Vehicle",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L1948-L2018",
        "inputs": "Gear request, shaft RPM, speed, assistance, clutch, guard, humanization",
        "outputs": "Actual selected gear; shaft speed; engagement event",
        "path": "Reject reverse while moving and reject unsafe target RPM; open, neutral and engage stages advance with bounded synchronization. An accepted gear change can call rbShift and studio.engaged.",
        "equivalent": "Gear event is observable after acceptance. Its existence does not recreate the state machine.",
        "missing": [
          "state",
          "logic",
          "events",
          "simulation",
          "ownership"
        ],
        "evidence": "Direct requestGear and stepVehicle",
        "limits": "Humanization uses non-seeded random draws in the running host. Matching replay requires stubbing RNG or replaying draws.",
        "interface": "Retain on Main",
        "implementation": "Reusable transition policy after state and transaction support",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": null
      },
      {
        "id": "clutch-solver",
        "name": "Clutch impulse and heat",
        "category": "Vehicle",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L1983-L1989",
        "inputs": "Engine angular velocity; road speed; signed ratio; disengagement; capacity; dt",
        "outputs": "New velocities, heat, slip and torque",
        "path": "J = clamp((ω − vk)/(1/I + k²/M), ±capacity × (1−disengaged)^1.6 × dt); engine loses J/I, vehicle gains Jk/M. Main dt subdivides to at most ~5 ms.",
        "equivalent": "Clutch release event and torque telemetry observe outcomes. A control-rate algebra graph lacks coupled integration and bounded impulse ownership.",
        "missing": [
          "simulation"
        ],
        "evidence": "Direct clutchStep and tick",
        "limits": "Energy and timestep invariants need an integrator primitive.",
        "interface": "Retain pedal on Main; model details advanced",
        "implementation": "Retain reusable simulation primitive",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "drag-brake",
        "name": "Rolling resistance, braking and acceleration",
        "category": "Vehicle",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2007-L2051",
        "inputs": "Vehicle speed; brake state; throttle; clutch impulse",
        "outputs": "Signed speed; acceleration; heat; stall state",
        "path": "Reduce speed magnitude by (0.12 + 0.00038 v² + brake × 6.5) × dt before applying clutch impulse; track change in speed per step; stall below 460 RPM after 0.12 s under engagement.",
        "equivalent": "Speed and brake can drive acoustic responses only; changing ratios in WIRE19 would not recreate this integration.",
        "missing": [
          "simulation",
          "state"
        ],
        "evidence": "Direct stepVehicle",
        "limits": "The 6.5 coefficient is a deceleration in m/s². ABS or wheel-slip fidelity is outside the model.",
        "interface": "Retain brake on Main",
        "implementation": "Keep in simulator",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "assist",
        "name": "Launch, traction and anti-stall logic",
        "category": "Vehicle",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L2017-L2051",
        "inputs": "Launch enable, throttle, RPM, speed, engaged gear and clutch",
        "outputs": "Target clutch and drive torque limit",
        "path": "Launch uses creep and bog guards; traction cap is M × 9.81 × 0.90 × wheelRadius / abs(ratio). Stall handler stops blips and loop voices and resets gear and mode.",
        "equivalent": "Map and Smooth shells can express one subcurve.",
        "missing": [
          "typed-math",
          "logic",
          "state",
          "simulation",
          "ownership"
        ],
        "evidence": "Direct calculations",
        "limits": "Replacement requires substep timing and one authoritative simulation writer.",
        "interface": "Advanced configuration",
        "implementation": "Retain compatibility while exposing policies separately",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": null
      },
      {
        "id": "engine-decode",
        "name": "Engine crop, loop preparation and RPM anchors",
        "category": "Engine",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L1483-L1517",
        "inputs": "Recording, embedded timed anchor definitions, quick-loop mode",
        "outputs": "Aligned sampled loop buffers",
        "path": "Construct windows around marked anchor times, using loop-specific phase and seam handling. Extended sources use frequency and duration checks before bank insertion.",
        "equivalent": "Studio sample bank can launch prepared loop files.",
        "missing": [
          "resource",
          "engine-dsp"
        ],
        "evidence": "Direct makeLoop, decodeShifted and decode",
        "limits": "A file importer cannot create identical source loops or phase data merely by assigning root notes.",
        "interface": "Consolidate under library",
        "implementation": "Retain preparation primitive and export inspectable metadata",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "engine-banks",
        "name": "Extended RPM bank weighting",
        "category": "Engine",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L1594-L1604",
        "inputs": "RPM, available base/1.5×/2×/2.5× banks",
        "outputs": "Conservative partition of bank weights",
        "path": "Iterate available banks in order. Emit remainder × (1−smoothstep(window)); carry remainder × smoothstep to next. Transfer windows are fixed per outgoing bank.",
        "equivalent": "Curve mapper can approximate a fixed window for all-present banks. Missing bank changes order and residual allocation.",
        "missing": [
          "collections",
          "typed-math",
          "logic",
          "resource"
        ],
        "evidence": "Direct sourceWeights recurrence",
        "limits": "Projection concerns weight outputs only. Coupling these to the original audio renderer is separate.",
        "interface": "Expose optional high-bank status",
        "implementation": "Reconstruct control policy with bounded fold",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": null
      },
      {
        "id": "engine-loop",
        "name": "Recorded drive, coast and rapid anchor mixing",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1672-L1719",
        "inputs": "RPM cap; throttle; readiness; coasting level; bank weights",
        "outputs": "Anchor amplitudes and play rates; phase messages or loop audio",
        "path": "Select bracketing anchors and weight linearly. Rapid slice is ≤0.35 of drive prior to limiter suppression. Coast is scaled by 1−0.17×road amount. Legacy rates are clamped; sources fade and retire.",
        "equivalent": "Engine taps present already-rendered audio. Studio has playback, blend and mixer without control-rate persistent retargeting to arbitrary anchor collections.",
        "missing": [
          "collections",
          "typed-math",
          "state",
          "resource",
          "routing",
          "engine-dsp"
        ],
        "evidence": "Direct selectPair and mix",
        "limits": "Tapping rendered engine preserves legacy anchor behavior internally.",
        "interface": "Retain engine status; advanced bank explorer",
        "implementation": "Retain renderer with inspectable selection inputs",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "engine-phase",
        "name": "Cycle-aligned AudioWorklet playback",
        "category": "Engine",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L1547-L1586",
        "inputs": "Prepared cycle tables, mixes, RPM, limiter",
        "outputs": "Rendered phase engine signal; cycle diagnostics",
        "path": "Host initializes worklet or fallback renderer, synchronizes aligned cycle profiles, then streams mix and cut messages to backend.",
        "equivalent": "Engine source taps expose rendered output. Generic Studio sample player retains its own buffer phase only.",
        "missing": [
          "engine-dsp"
        ],
        "evidence": "Source trace setupPhase and syncPhaseBanks",
        "limits": "Need cycle-boundary PCM and phase test before offering parity.",
        "interface": "Advanced configuration",
        "implementation": "Retain specialized engine DSP",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "engine-r4",
        "name": "Embedded DG R4 engine renderer",
        "category": "Engine",
        "class": "E",
        "confidence": "Medium",
        "source": "stage-07/index.html#L7705-L7741",
        "inputs": "Validated carrier pack, RPM control, host mode and backend",
        "outputs": "DG engine audio and diagnostic status",
        "path": "Host v15Link resolves embedded interface and v15Using checks readiness, backend and failure state. v15Tick transfers control state to iframe; embedded renderer source is in srcdoc.",
        "equivalent": "Graph can tap final host paths; no R4 node recreates internals.",
        "missing": [
          "engine-dsp",
          "resource"
        ],
        "evidence": "Host and embedded-source boundary",
        "limits": "Acceptance with a complete carrier pack and all embedded experiment controls unverified here.",
        "interface": "Advanced configuration",
        "implementation": "Encapsulate backend as specialized primitive",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "engine-limiter",
        "name": "Limiter excitation envelope",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6994",
        "inputs": "RPM; powered limit; throttle; limiter strength",
        "outputs": "Scalar cut for phase renderer",
        "path": "0.85 × strength × smoothstep(limit−160, limit−18, RPM) × smoothstep(0.15,0.8,throttle). Separate from torque taper in stepVehicle.",
        "equivalent": "Multiply and finite curve segments can match pieces. No general graph destination for the phase backend cut signal.",
        "missing": [
          "typed-math",
          "simulation",
          "ownership"
        ],
        "evidence": "Direct limiterAmount; sampled by mix",
        "limits": "Control envelope and underlying limiter cycle events are separate.",
        "interface": "Optional exposed parameter",
        "implementation": "Reconstruct envelope once backend has independent owned inlet",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "transient-blip",
        "name": "Recorded low-RPM throttle blip",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1424-L1458",
        "inputs": "Raw source; throttle demand crossing ≥0.55; RPM 700–<2000; start/stop mode; 75 ms cooldown",
        "outputs": "Native-rate one-shot; temporary loop ducking",
        "path": "Input handler calls triggerBlip at demand crossing 0.55 unless DG R4 blocks it. Select nearest recorded blip by log-RPM distance. Scale gain from 0.65 to 1; attack 18 ms; release ≤75 ms. Loop bus ducks to 1−0.82×strength and recovers by one-shot completion.",
        "equivalent": "Typed derivative and manual event→sample cover primitives. Trigger conditions, actual clip region selection and coordinated loop duck remain host-owned.",
        "missing": [
          "gesture",
          "events",
          "collections",
          "routing",
          "ownership",
          "resource"
        ],
        "evidence": "Direct triggerBlip and stopBlip",
        "limits": "A Rate of Change node alone cannot replace triggering; a post-engine tap already includes legacy traces.",
        "interface": "Optional group parameters",
        "implementation": "Separate gesture, clip selector and coordinated side-chain",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Timestamped input, graph and playback path verified with generated fixture. Original recording absent.",
          "file": "blip.html",
          "missing": "Historical bank waveform, crossfades and recording comparison remain."
        }
      },
      {
        "id": "engine-startup",
        "name": "Audio-clock startup/ignition timeline",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L8496-L8627",
        "inputs": "Ignition, prepared key/crank/idle clips, rail prelude, editable fades",
        "outputs": "AudioContext-timed shots, delayed layer gains, engine state transition",
        "path": "seqPlan places key, catch, Bayan and field entries. seqShot schedules clip and envelope. seqCatch changes runtime mode and gates. Cancellation uses generation and envelope holding.",
        "equivalent": "Sample trigger and envelope controls reproduce individual shots, not time origin and transition transaction.",
        "missing": [
          "transport",
          "events",
          "state",
          "routing",
          "ownership"
        ],
        "evidence": "Direct seqPlan, seqShot, seqCancel and seqCatch",
        "limits": "Wall-clock scheduled events would not reproduce audio-clock progress.",
        "interface": "Retain Start/Stop on Main; timeline as optional group",
        "implementation": "Retain scheduler infrastructure, express cue plan as data",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "shutdown",
        "name": "Engine stop and tail",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1724-L1736",
        "inputs": "Stop, RPM, audio context, shutdown recording",
        "outputs": "Fade loop, play clip, mode transition",
        "path": "Set stopPending above idle; begin shutdown waits for near idle, fades loop, plays tail and changes mode asynchronously.",
        "equivalent": "Native one-shot voice can play same prepared file. Stop handshake and mode restoration absent.",
        "missing": [
          "events",
          "state",
          "ownership",
          "transport"
        ],
        "evidence": "Direct stopEngine, beginShutdown and tick",
        "limits": "Do not bypass safety by routing a sample directly to mode write.",
        "interface": "Retain on Main",
        "implementation": "Retain transport transition, make clip preset replaceable",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "load-lug",
        "name": "Low-RPM labour and roughness",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1867-L1926",
        "inputs": "Gear, clutch, torque, throttle, RPM, threshold and manual drive",
        "outputs": "Conditional labour; dry/wet, bass, boom and pulse targets",
        "path": "load = clamp(Tclutch/Tmax) × clamp(throttle/0.5) when engaged. labour = load × clamp((threshold−RPM)/(threshold−930))^1.15. Apply separate attack/release then Drive arbitration.",
        "equivalent": "Typed scalar/mapping and Studio filters can shape a branch. Existing Drive inlet bypasses the internal target only when patched; downstream DSP and gates remain native.",
        "missing": [
          "typed-math",
          "logic",
          "simulation",
          "ownership",
          "routing"
        ],
        "evidence": "Direct functions plus WIRE readings active flag",
        "limits": "Available engine load stock is smoothed, unlike raw labourTarget load. No PCM claim from a lookalike filter graph.",
        "interface": "Optional exposed group parameters",
        "implementation": "Expose raw load terms and preserve reusable effects",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "engine-fx",
        "name": "Legacy engine filter and room insert",
        "category": "Engine",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1810-L1866",
        "inputs": "FX input, bypass, HP/LP, three EQ gains, IR decay and wet",
        "outputs": "Engine FX into environmental path or dry bypass",
        "path": "Direct pass selects EQ cascade then split into filtered dry and convolved wet. Seed 74291 LCG drives stereo impulse envelope (1−t)^3. LP cuts at sampleRate×0.48.",
        "equivalent": "Studio gain, filters, reverb and Crossfade approximate arrangement. No exact shelf/peaking parameters, seed-compatible IR path or insertion ownership.",
        "missing": [
          "routing",
          "spectral-dsp",
          "resource"
        ],
        "evidence": "Direct Web Audio setup and applyFX",
        "limits": "Existing post-FX tap contains effects rather than reconstructing them.",
        "interface": "Replace with exposed group after parity",
        "implementation": "Reuse Web Audio nodes and expose exact fixed IR and EQ primitives",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "environment",
        "name": "Environment presets and distance response",
        "category": "Space",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L1826-L1846",
        "inputs": "Environment preset, distance in m, reflection amount, pan",
        "outputs": "Low-pass, low shelf, distance gain, 3 delayed branches",
        "path": "cut = max(1200, presetCut/(1+0.045(d−1))); gain = d^−0.85. Three image taps have preset delay and gain; direct gain reduced by 0.30 times summed tap gains.",
        "equivalent": "Studio supports delays, panner, filters, blend. Needs reusable table description, typed distance arithmetic and true host dry path replacement.",
        "missing": [
          "typed-math",
          "collections",
          "routing",
          "ownership"
        ],
        "evidence": "Direct environmentParams and effects setup",
        "limits": "Current Studio room differs from explicitly panned named delay taps. No HRTF equivalence implied.",
        "interface": "Factory graph preset; optional position",
        "implementation": "Extract response table and delay-tap processor",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "road-blend",
        "name": "Coasting and rolling blend",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6825-L6851",
        "inputs": "Road speed, throttle, signed normalized torque, engagement, signed acceleration, brake, shifting",
        "outputs": "Coasting blend and loop gain; engine coast reduction",
        "path": "Speed smoothstep × clamped weighted sum of closed throttle, drivetrain backload, braking and acceleration. Attack 0.38 s; moving release 0.48 s; stationary release 0.16 s. Playback stays 1×.",
        "equivalent": "Throttle and speed maps plus Studio sample can approximate. Adaptive smoothing and signed acceleration/torque context not expressible with current independently accessible stock.",
        "missing": [
          "typed-math",
          "logic",
          "state",
          "acceleration",
          "simulation",
          "routing",
          "ownership"
        ],
        "evidence": "Direct coastTarget, coastUpdate, mix",
        "limits": "Prepared coasting source is normalized and randomly offset. Need gain tap and seeded alignment for PCM.",
        "interface": "Optional exposed level; factory preset after verification",
        "implementation": "Extract blend control and native-rate source",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Timing, table and arithmetic primitives available. Original blend pipeline remains in service.",
          "file": "ARCHITECTURE.md",
          "missing": "Full brake/clutch/speed context, recording policy and output insertion."
        }
      },
      {
        "id": "rail-traction",
        "name": "Rail traction, overrun and anchor selection",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7886-L7898",
        "inputs": "Engine/shaft RPM, signed load, speed, active mode, hysteresis",
        "outputs": "Selected frequency anchor, overlap gain, playback rate",
        "path": "Use smoothstep at 1,000–1,900 RPM. Traction/overrun are opposite signed windows at 0.06–0.68 load. Retain prior anchor within best distance plus 2×hyst.",
        "equivalent": "Studio loop and scalar maps only approximate; nearest with history not provided to arbitrary prepared anchor sets.",
        "missing": [
          "typed-math",
          "collections",
          "state",
          "simulation",
          "resource",
          "routing"
        ],
        "evidence": "Direct r16Choose/r16Weights and r16Tick",
        "limits": "Separate pitch interpolation, gear-context muting and voice reuse in r16Tick. Generic Studio notes are triggered instead of continuously selected by frequency.",
        "interface": "Optional master; factory group later",
        "implementation": "Extract signed weighting and selection policy, retain playback primitive",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "rail-roll",
        "name": "Rail velocity loops and layered trims",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7997-L8034",
        "inputs": "Vehicle speed, roll reference, layer gains, sample availability",
        "outputs": "Three running road-velocity layers",
        "path": "Pace = clamp(speed / reference,0,4.5); weights normalized by max(1,hypot(layerGains)); individual persistent loops are updated and retired by slots.",
        "equivalent": "Studio nodes can mix loaded loops, with no matching normalization, continuous slot lifecycle or full live gain ownership.",
        "missing": [
          "typed-math",
          "collections",
          "state",
          "resource"
        ],
        "evidence": "Direct r16Tick and r16Loop",
        "limits": "Rail deep stems routed through optional split-listener mode, which complicates replacement.",
        "interface": "Expose group parameters",
        "implementation": "Extract static branch definitions and normalization",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "rail-choreo",
        "name": "Hum, relay, door and pneumatic choreography",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7897-L7944",
        "inputs": "Engine mode, prelude/shutdown, cancel token, enabled asset options",
        "outputs": "Audio-clock shots, hum/tail and cancellation",
        "path": "Tokenized waits and sequences coordinate clips. r16Tick distinguishes planned shutdown from a stall, and issues a delayed relay if enabled.",
        "equivalent": "Studio gear/clutch events and Sample can play unrelated replacements. No generalized timeline and transport cancellation routing.",
        "missing": [
          "transport",
          "events",
          "state",
          "routing",
          "ownership"
        ],
        "evidence": "Direct scheduling functions, sequence and tick",
        "limits": "Startup choreo partly integrated into seqStart; preserve token ownership across both paths.",
        "interface": "Consolidate startup controls; optional layer macros",
        "implementation": "Declarative cue plan on native scheduler",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "shift-sounds",
        "name": "Shift and driveline acoustic accents",
        "category": "Road & rail",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L9029-L9121",
        "inputs": "Shifting, fall/recovery, gear change, clutch and torque",
        "outputs": "Accent clips and filter/gain moments",
        "path": "gearShot and gearAccent select/rate/filter material; gearAcousticTick gates and schedules through shift state, controls body and overrun gain.",
        "equivalent": "Studio gear→sample can substitute one accent, but omits timed multi-branch behavior and continuous gear fall.",
        "missing": [
          "events",
          "transport",
          "gesture",
          "simulation",
          "routing"
        ],
        "evidence": "Direct gear acoustic implementation",
        "limits": "A continuously gated coating is not the same as an engagement one-shot.",
        "interface": "Factory graph preset with optional accents",
        "implementation": "Expose typed shift phases and split routing",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-left",
        "name": "Left-hand recorded foundation",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L2546-L2580",
        "inputs": "RPM, cylinder count, ratio, fold, mode, detune, pressure, left bank, V7 shared root",
        "outputs": "Chosen loop; continuous retune; foundation gain",
        "path": "Compute firing frequency RPM×cylinders/120, octave-fold to [196,392), optionally keep MIDI latch until >0.62 semitones, detune in cents, then allow shared-root replacement. Retain prior anchor within +35 cents.",
        "equivalent": "Studio sample can pick an event-time nearest root. Missing latching, anchor epsilon and retargeting under continuous pitch.",
        "missing": [
          "typed-math",
          "collections",
          "state",
          "tuning",
          "resource",
          "routing",
          "ownership"
        ],
        "evidence": "Direct foundationUpdate",
        "limits": "Rate outside 0.45–2.2 silences this layer; extension clamps instead. Keep separate semantics.",
        "interface": "Expose group pitch and level",
        "implementation": "Retain prepared recording primitive; extract pitch/selection policy",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-extend",
        "name": "Unified right-hand extension of primary Bayan",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6966-L6993",
        "inputs": "Target pitch, left-bank distances, right bank, unifiedFill and Primary level",
        "outputs": "Continuously retuned extension & duplicate metric",
        "path": "Nearest right sample is retained within 18 cents. Compute blend from min distances to original and octave-folded target and frequency. Clamp rate to 0.45–2.2. Right independent layer uses result for suppression.",
        "equivalent": "Nearest-sample assignment on events is inadequate. Explicit collection evaluation and dependency output needed.",
        "missing": [
          "collections",
          "typed-math",
          "tuning",
          "state",
          "resource",
          "ownership"
        ],
        "evidence": "Direct extensionGain/extensionUpdate and rbUpdate",
        "limits": "Independent RB voice and UNI can share assets but neither owns the other's gain.",
        "interface": "Optional exposed extension level",
        "implementation": "Extract policy while retaining oscillator/loop resource primitive",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-legacy",
        "name": "Bayan V2/V6 harmony and register layers",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L2638-L2679",
        "inputs": "Left bank, root, four voice ratios, register, spread, manual gains, cadence through shift",
        "outputs": "Four loop voice targets and room send",
        "path": "Hold root on cadence during shift/clutch; slew in log-frequency, except octave jump. Normalize raw branch amplitudes by max(1,sum). Exact tuning can suppress spread.",
        "equivalent": "Fixed four-voice Studio mixer demonstrates topology only. Need root policy, playback retargeting and optional timing gates.",
        "missing": [
          "typed-math",
          "logic",
          "state",
          "collections",
          "tuning",
          "resource"
        ],
        "evidence": "Direct eb2Update; ratio writes eb6Sync at 3120",
        "limits": "Room-only path exists without harmony. Root override is conditional on V7 activity.",
        "interface": "Factory graph preset and group macros",
        "implementation": "Retain legacy path until continuous voice controls match",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-right",
        "name": "Right-hand reeds pressure, register and allocation",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6754-L6820",
        "inputs": "Banks, firing rate, throttle, smoothed load, gears, score notes, old voices, UNI",
        "outputs": "Chosen <13 layers, voice gain plus imprint and sympathetic return",
        "path": "Match harmonics 1–16 by Gaussian cents distance weighted 1/√k. Mix score influence, normalize, rank with +0.045 existing voice priority, choose top 12 above 0.025 and retain a 24-voice cap.",
        "equivalent": "Recorded acoustic body supports event playback and some physical expression. No bounded ranking and migration of a live persistent bank.",
        "missing": [
          "collections",
          "typed-math",
          "tuning",
          "state",
          "resource",
          "musical-dsp"
        ],
        "evidence": "Direct rbMatch, rbRegister and rbUpdate",
        "limits": "Random offsets and residual filters preclude deriving waveform parity from pitch selection.",
        "interface": "Separate optional amplitude, trim and pressure inspectors",
        "implementation": "Extract ranking/coefficients. Reuse filtered sample and bus primitives",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "bayan-coupling",
        "name": "Right reed coupling mode and macro",
        "category": "Bayan",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L6886-L6907",
        "inputs": "Coupling intensity and route mode; direct imprint and resonance base controls",
        "outputs": "Two branch gains requested by macro",
        "path": "Mode writes one full target, both half targets, or zeros. Each physical branch consumes its own normalized gain so direct control can later differ.",
        "equivalent": "Two graph maps with selection and gain could compute values. Current WIRE macro wiring change does not own DOM writes by label.",
        "missing": [
          "logic",
          "typed-math",
          "ownership"
        ],
        "evidence": "Direct coupling handler and rbV branch consumers",
        "limits": "v12Coupling is a WIRE19 source and the legacy macro reads its DOM value. Preset restore reapplies separately saved resonance and imprint values after redispatch.",
        "interface": "Expose group mode and intensity; retain independent trims",
        "implementation": "Consolidate only the documented two-write macro",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Runtime parameter metadata and native scheduling preserved.",
          "file": "ownership-audit.md",
          "missing": "Complete authorable multi-parameter macro ownership."
        }
      },
      {
        "id": "bayan-spectral-eq",
        "name": "Bayan V3 donor harmonic EQ",
        "category": "Bayan",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2686-L2797",
        "inputs": "Selected engine/reed anchors, firing rate, depth, body protect, throttle gate",
        "outputs": "Band corrections on engine FX insert",
        "path": "Offline FFT profiles estimate relative power per harmonic band; control loop updates bounded filter corrections on engine source.",
        "equivalent": "Studio spectral band mask/imprint works at different bands and scheduling; multimode filter is insufficient to recreate donor analysis.",
        "missing": [
          "spectral-dsp",
          "routing"
        ],
        "evidence": "Direct eb3Profile, eb3Correct and eb3Update",
        "limits": "Mere similar-spectrum comparison does not validate energy grouping, poles or phase.",
        "interface": "Advanced preset",
        "implementation": "Retain as specialized spectral profile primitive",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "bayan-harmonic-resynthesis",
        "name": "Bayan V4 partial replacement/morph",
        "category": "Bayan",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2853-L2988",
        "inputs": "Extracted engine and donor partial arrays, mode, blend, tilt, firing frequency",
        "outputs": "Periodic resynth carrier mixed with engine insert",
        "path": "Normalize partial power and target distribution, then apply resynthesis/retune and mix. Methods use distinct target shapes.",
        "equivalent": "Studio spectral imprint receives band energy profile sidechain only; cannot provide arbitrary partial distribution.",
        "missing": [
          "spectral-dsp",
          "musical-dsp",
          "routing"
        ],
        "evidence": "Direct profile, target, worklet setup and update",
        "limits": "Recorded and synthesized partials cannot be interchanged on name alone.",
        "interface": "Advanced factory preset",
        "implementation": "Keep reusable partial-analysis and synthesis processors",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "bayan-texture",
        "name": "Extended nonstationary held texture",
        "category": "Bayan",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L2997-L3108",
        "inputs": "Reed samples, seed, percentile/envelope variation, preparation settings",
        "outputs": "Long texture buffer selected as current loop",
        "path": "Offline seeded texture synthesis and correlation choose aligned segments/levels; bank replacement on configuration change.",
        "equivalent": "A loaded Studio loop can play its baked result only.",
        "missing": [
          "spectral-dsp",
          "resource"
        ],
        "evidence": "Direct eb5Texture/eb5Build and rightTexturePCM at 6914",
        "limits": "No claim that repeated looping recreates the generated texture.",
        "interface": "Advanced configuration",
        "implementation": "Offline reusable preparation operator",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "maqam-root",
        "name": "V7 pitch tables and root selection",
        "category": "Tuning",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3182-L3192",
        "inputs": "Editable degree table, fixed tonic, RPM, cylinders, ratio, register, root mode",
        "outputs": "Root Hz used by harmonic voices and optional shared root",
        "path": "Use fixed tonic, raw firing ratio, or nearest pitch in cents across three neighboring octaves. Multiply by 2^register. Tie selects first candidate (lower pitch in sorted table).",
        "equivalent": "Typed arithmetic and fixed per-patch lookup can emulate fragments. No editable arbitrary scale array, mode switch or generic quantization available.",
        "missing": [
          "collections",
          "tuning",
          "typed-math",
          "logic"
        ],
        "evidence": "Direct formulas; see isolated Maqam experiment",
        "limits": "Projection covers the numeric root, before smoothing, readers and audio.",
        "interface": "Replace panel with factory group and promoted tonic",
        "implementation": "Reconstruct numeric kernel after collection and unit operations",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "C",
          "boundary": "Native editable table, bounded nearest search and tuned outputs in an enterable group.",
          "file": "collections.html",
          "missing": "Remaining original scale/voice semantics and source-library equivalence."
        }
      },
      {
        "id": "maqam-score",
        "name": "V7 degree sequencing and ensemble offsets",
        "category": "Tuning",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L3193-L3199",
        "inputs": "Scale, phrase, chord, clock − epoch, tempo, spread and RPM",
        "outputs": "Voice cents or inactive sentinel",
        "path": "Chord reads indexed cents. RPM uses floor(clamp((rpm−930)/5570,0,0.999999)×count). Scale path ascends/descends; phrase and ensemble use modulo elapsed step count.",
        "equivalent": "Studio phrase editor can emit MIDI note events but cannot read the degree table, assign fractional cents or preserve the elapsed-phase policy.",
        "missing": [
          "collections",
          "typed-math",
          "logic",
          "state",
          "transport"
        ],
        "evidence": "Direct eb7Notes; see isolated Maqam experiment",
        "limits": "Tempo changes reindex elapsed clock immediately in legacy.",
        "interface": "Factory graph preset with mode and tempo",
        "implementation": "Extract deterministic sequence cursor and table resource",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "D",
          "boundary": "Map, index and typed lookup form reusable components.",
          "file": "collections.html",
          "missing": "Score transport, phrase/ensemble timing and event scheduling."
        }
      },
      {
        "id": "maqam-voice",
        "name": "V7 tuning voice rendering and global harmony bus",
        "category": "Tuning",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3245-L3273",
        "inputs": "Root, notes, drone patterns, voice gains, timbre, available profiles, throttle",
        "outputs": "Up to seven voice targets, gain/slew and sample/additive route",
        "path": "Pitch = root×2^((cents+ornament)/1200). Normalize by max(1,summed main gains + drone budget). Fallback chooses modeled/periodic layers when appropriate sample unavailable.",
        "equivalent": "Current resonator/sample voices cover audible alternatives only. Specific additive wave, retuned persistent voices and shared-root write destination unavailable.",
        "missing": [
          "tuning",
          "collections",
          "typed-math",
          "state",
          "musical-dsp",
          "resource",
          "ownership"
        ],
        "evidence": "Direct eb7Update and eb7Sample",
        "limits": "Oscillator phase, sample selection and WIRE19 mix order not implied by target accuracy.",
        "interface": "Expose voice and timbre macros",
        "implementation": "Reusable voice primitive with compatible policy",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "New numerical pitch group routes to an existing sample voice.",
          "file": "collections.html",
          "missing": "Independent sustained legacy bank scheduling, ensemble normalization and matching PCM."
        }
      },
      {
        "id": "drone-pattern",
        "name": "V8 drone and Tanpura-inspired patterns",
        "category": "Tuning",
        "class": "D",
        "confidence": "High",
        "source": "stage-07/index.html#L3287-L3339",
        "inputs": "Scale, RPM, pattern, depth, speed, audio clock",
        "outputs": "Three cents/amplitude pairs and audition snapshot",
        "path": "Each mode selects interval table and deterministic gain envelope (pulse or cosine swell). Evolve uses integer hash on clock segments. Audition temporarily replaces mode/solo controls, then Restore writes saved values.",
        "equivalent": "LFO/mapping can approximate one sway. Collection/index operations, deterministic clock, seeded indexed hash and multi-field audition transaction needed.",
        "missing": [
          "collections",
          "typed-math",
          "logic",
          "state",
          "transport",
          "ownership"
        ],
        "evidence": "Direct eb8Pattern/eb8Frame",
        "limits": "Constrained user scales and patterns are computational models, not verified reproductions of musical traditions.",
        "interface": "Factory presets; preview via explicit action",
        "implementation": "Compose patterns from data and bounded envelopes",
        "projectable": true,
        "authorability": "Isolated extension or additional programming required",
        "before": "D",
        "phaseIV": {
          "after": "D",
          "boundary": "Tables support degree lookup. Phase III reference still covers deterministic comparison.",
          "file": "collections.html",
          "missing": "Clock/phrase-state wiring and integer operations for V8 pattern generation."
        }
      },
      {
        "id": "score-transport",
        "name": "Host MIDI and acoustic-field transport",
        "category": "Scores & field",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L5985-L6100",
        "inputs": "SMF bytes; note, track and channel; transport and tempo",
        "outputs": "Parsed score, active events and playback position",
        "path": "Parse event/time data, index selected tracks, reconstruct active set on seek and advance with audio scheduling. Playback lifecycle gates field renderer separately from score motion.",
        "equivalent": "Studio Musical input receives shared score and can filter note events. It does not parse SMF independently or own host score timeline.",
        "missing": [
          "transport",
          "events",
          "resource"
        ],
        "evidence": "Direct eb9Parse/eb9Seek/eb9At and eb10Update",
        "limits": "Host parser and selected source still run under Studio import.",
        "interface": "Retain shared transport and loader",
        "implementation": "Retain parser and clock service; expose event feed",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "midi-imprint",
        "name": "Legacy score-target harmonic imprint",
        "category": "Scores & field",
        "class": "U",
        "confidence": "Medium",
        "source": "stage-07/index.html#L6054-L6138",
        "inputs": "Score notes, firing rate, overlap, harmonics, decay and wet mix",
        "outputs": "Target filter bank and wet carrier in legacy implementation",
        "path": "Velocity sqrt; select highest notes plus lowest; generate 1–4 harmonics; Gaussian align to engine orders 1–48; normalize before alignment. eb9Render cycles finite bandpass slots.",
        "equivalent": "Spectral imprint model differs from tuned engine-excited filter bank.",
        "missing": [
          "collections",
          "tuning",
          "spectral-dsp",
          "transport",
          "ownership"
        ],
        "evidence": "Direct formulas; active route status unresolved in V10 executable",
        "limits": "Historical names survive. eb10Update runs each frame, while complete live reachability of V9 renderer needs call graph and targeted browser evidence.",
        "interface": "Requires user decision after reachability verification",
        "implementation": "Retain temporarily for compatibility",
        "projectable": false,
        "authorability": "Requires further investigation",
        "before": "U",
        "phaseIV": null
      },
      {
        "id": "cathedral",
        "name": "Cathedral Field resonating bodies",
        "category": "Scores & field",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L6421-L6683",
        "inputs": "Score/field, playback position, speed, engine acoustic input, layers, room and material",
        "outputs": "Moving pitched rods with filtered excitation/spatial tail",
        "path": "Derive active bodies from note/time windows; use position and material partials, engine excitation and audio-clock filter modulation. Tail behavior continues after transport reaches end.",
        "equivalent": "Studio body, spectral tools, panner and reverb compose related instruments with different control law and route.",
        "missing": [
          "collections",
          "spectral-dsp",
          "spatial-dsp",
          "musical-dsp",
          "routing",
          "transport"
        ],
        "evidence": "Direct eb10Frame/Render/Update",
        "limits": "Voice matching, occlusion, excitation and tail semantics require controlled PCM before omission.",
        "interface": "Expose field macros and retain dedicated spatial editor",
        "implementation": "Retain specialized processor, expose body allocator interfaces",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "acoustic-field",
        "name": "Imported spectral frames and hybrid residual rods",
        "category": "Scores & field",
        "class": "E",
        "confidence": "High",
        "source": "stage-07/index.html#L6206-L6357",
        "inputs": "Schema-validated field, analyzed frames, playback position, confidence, mode",
        "outputs": "Interpolated spectral peaks, MIDI body masks and residual excitation rods",
        "path": "Interpolate up to eight slots only if continuous log-frequency proximity. Hybrid filters out peaks near harmonic orders and bounds residual body count. Normalize energy before wet mix.",
        "equivalent": "Studio spectral analyzer/mask works on live band data, with no import of recorded frame resources/hybrid rods.",
        "missing": [
          "spectral-dsp",
          "collections",
          "resource",
          "transport"
        ],
        "evidence": "Direct acousticValidate/Import/Bodies",
        "limits": "Asset analysis/worker and graphical timeline need separate verification.",
        "interface": "Retain loading and advanced field detail",
        "implementation": "Retain specialized spectral import/render service",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "space-geometry",
        "name": "Listener geometry, walls and pickup pattern",
        "category": "Spatial",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7033-L7062",
        "inputs": "Listener position/yaw, source xyz, mic/head pattern, walls",
        "outputs": "Head-relative positions, gains, delays, occlusion",
        "path": "Rotate offsets by yaw, norm xyz, use image-source reflection coordinates. Distance gain is min(1.35,(0.50+reference)/(0.50+d)), reflection delay max(path,direct)/343. Firewall changes attenuation.",
        "equivalent": "Studio Pan and Delay accept independent scalars with no shared spatial scene/vector types.",
        "missing": [
          "typed-math",
          "collections",
          "logic",
          "spatial-dsp",
          "routing"
        ],
        "evidence": "Direct acousticGeometry",
        "limits": "Figure-eight gain is signed; generic nonnegative gain path would be wrong.",
        "interface": "Retain graphical listener position; optional presets",
        "implementation": "Create geometry function service before reusable spatial renderer",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Bounded nearest-rod graph and isolated resonator lab demonstrate smaller problems.",
          "file": "feedback.html",
          "missing": "Existing listener network and acoustic contribution comparison."
        }
      },
      {
        "id": "cabin-route",
        "name": "Original, driver-seat and comfort listening paths",
        "category": "Spatial",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7200-L7283",
        "inputs": "Original & processed source, source family, layout, output and engine pressure",
        "outputs": "Mixed destination; RMS tap",
        "path": "Branch into original or driver path with HRTF/equalpower, stereo bed, early taps and compressor. Comfort applies extra trim/dynamics, supporting layers follow engine RMS pressure.",
        "equivalent": "Studio supports Dry/processed mix, Delay, compressor and Stereo panner. It lacks multi-scene route ownership and signed point-path/DSP semantics.",
        "missing": [
          "spatial-dsp",
          "routing",
          "ownership"
        ],
        "evidence": "Direct cabinPath/CabinUpdate",
        "limits": "Spectrum tap may follow mixed signal, still not evidence of the exact same speaker transfer or phase.",
        "interface": "Optional listening mode and mix",
        "implementation": "Retain spatial DSP behind a route preset",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "spatial-output",
        "name": "Global spatial output and legacy buses",
        "category": "Spatial",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L7327-L7357",
        "inputs": "Mix source family, width, pan, output mode and immersion",
        "outputs": "Source channel stages, room balance and master route",
        "path": "spatialRoute chooses native route and alternate cabin path, registering monitor independently. spatialUpdate applies per-source width/pan/distance only in actual route context.",
        "equivalent": "Mixer and panner graphs work on Studio taps but do not replace original source route network or binding switches.",
        "missing": [
          "routing",
          "ownership",
          "spatial-dsp"
        ],
        "evidence": "Direct spatialRoute, outputInit and spatialUpdate",
        "limits": "Patch isolated path and output selection are distinct from per-source gain. Treat HRTF as browser-defined.",
        "interface": "Optional monitoring and per-constituent map",
        "implementation": "Unify route contract and retain device master",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "dispatcher",
        "name": "Segmented radio speech and RPM warnings",
        "category": "Road & rail",
        "class": "C",
        "confidence": "Medium",
        "source": "scientific-rebuild/fast-vehicle-poc/variable-terrain/apex-radio.js#L25-L81",
        "inputs": "Warning logic, RPM events, clip bank, channel settings and manual actions",
        "outputs": "Tokenized speech clips; cancel/priority behavior; route trim",
        "path": "play(words,label,priority) arbitrates current/pending playback, queues exact clip sequence via cached async decode and stops with token change.",
        "equivalent": "Studio Sample one-shots can reproduce clips separately, without interruption or multi-clip protocol.",
        "missing": [
          "events",
          "transport",
          "resource",
          "state"
        ],
        "evidence": "Source trace play, tick and updateChannel",
        "limits": "Real radio assets and sequence PCM untested.",
        "interface": "Optional group controls",
        "implementation": "Keep clip speech primitive and expose togglable cue list",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "master",
        "name": "Master volume",
        "category": "Mix",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3774-L3798",
        "inputs": "Manual vol or WIRE target, AudioContext time",
        "outputs": "Global MASTER.gain",
        "path": "WIRE confirmation writes 0.65×effective volume at 25 ms time constant. Studio Patch output Gain lives further upstream and affects its own branch.",
        "equivalent": "A Gain node can alter patch level or feed a host vol control via WIRE. Neither is equivalent to an independent replacement of master.",
        "missing": [
          "ownership",
          "routing"
        ],
        "evidence": "Direct read/writes, native output wiring",
        "limits": "Master mix is infrastructure. Treat level exposure as a convenience separate from replacement.",
        "interface": "Retain on Main",
        "implementation": "Preserve master owner service",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "studio-voice",
        "name": "Manual trigger to generated resonator",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/studio.js#L121-L177",
        "inputs": "Manual event, resonator settings, event amplitude",
        "outputs": "Generated modal sound and event metadata",
        "path": "Create manual event→resonator.trigger→Patch output. Event is deduplicated by destination/note and uses latched strike params. Valid output reachability required.",
        "equivalent": "Native graph is the functionality.",
        "missing": [],
        "evidence": "Source and factory demo model",
        "limits": "Only the standalone Studio mechanism is class A. Host V7 or Cathedral resonance and timers are different.",
        "interface": "Replace with factory graph preset",
        "implementation": "Reuse existing nodes and event model",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "studio-gain-staging",
        "name": "Constant branch attenuation as two stages",
        "category": "Graph",
        "class": "B",
        "confidence": "High",
        "source": "stage-06/audio.js#L229-L274",
        "inputs": "Prepared input, constant gains and unity connections",
        "outputs": "Scaled audio branch",
        "path": "Studio compiles branch level and mute with its routing. For fixed gains in [0,1], two successive Gain nodes give a product equal to a single Gain node after settling, even when no cable gain is used.",
        "equivalent": "Existing series Gain nodes. Equivalence is numerical in steady state, conditional on unchanged input and no other outputs.",
        "missing": [],
        "evidence": "Source reasoning via linear gain multiplication",
        "limits": "Transient smoothing and fan-out tap location change. Class B covers steady-state attenuation only.",
        "interface": "Move to branch inspector",
        "implementation": "Reuse existing Gain node or audio cable level",
        "projectable": false,
        "authorability": "Existing editor for bounded equivalent named in record",
        "before": "B",
        "phaseIV": null
      },
      {
        "id": "studio-event-conditioning",
        "name": "MIDI filtering and sparse note interpretation",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-06/music.js#L44-L62",
        "inputs": "Shared MIDI/recording/phrase event; track, channel, confidence, interval range",
        "outputs": "Interpreted one-shot event payload",
        "path": "Musical input filters source/channel/note/confidence, transforms via Direct/Sparse accents/Folded bass; successful events update last toll time.",
        "equivalent": "Native Musical input linked to sample or body events. Uses existing shared event source service.",
        "missing": [],
        "evidence": "Source and native model ports",
        "limits": "Raw user MIDI import and transport remain services. Standalone direct event predicate beyond node's modes is unavailable.",
        "interface": "Move to node inspector",
        "implementation": "Reuse existing event node",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "studio-routing",
        "name": "Parallel filtered engine listening",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/model.js#L44-L56",
        "inputs": "Engine tap, branch settings, listen mode",
        "outputs": "Patch output Audio",
        "path": "Tap → multiple gain/filter branches → Mixer/Output; accepts fan-out and many inputs. User can toggle output selection.",
        "equivalent": "Native Parallel Engine Processing example; rebuild with existing graph.",
        "missing": [],
        "evidence": "Source, model and fixture",
        "limits": "Listen mode affects return path. Engine DSP and backend still required as allowed source primitive.",
        "interface": "Factory graph preset",
        "implementation": "Reusable processing, retain host tap/exclusive-listen service",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "studio-bodies",
        "name": "Recorded body and excitation allocation",
        "category": "Graph",
        "class": "E",
        "confidence": "High",
        "source": "stage-06/mechanisms.js#L108-L244",
        "inputs": "Recording, event and vehicle snapshot, spectral profile and constituent state",
        "outputs": "Sustained and struck layer gains, filtered responses",
        "path": "A body node resynthesizes/filters configured sample resource, reads physical drive and combines direct, mechanical and sympathetic sound.",
        "equivalent": "Existing body encapsulates implementation. General graph cannot recreate its internals from common gain and resonance nodes.",
        "missing": [
          "spectral-dsp",
          "musical-dsp",
          "resource",
          "collections"
        ],
        "evidence": "Direct physical/body implementation",
        "limits": "Body represents the reusable specialized primitive category. Available node is not the same as expressible internal algorithm.",
        "interface": "Expose group controls; inspector details",
        "implementation": "Retain a specialized node with documented inputs",
        "projectable": false,
        "authorability": "Specialized implementation/processor required; a related node may exist",
        "before": "E",
        "phaseIV": null
      },
      {
        "id": "studio-constituents",
        "name": "Family and constituent trims, mute and solo",
        "category": "Mix",
        "class": "C",
        "confidence": "High",
        "source": "stage-06/mechanisms.js#L136-L159",
        "inputs": "Body id, family gain, member gain/mute and sibling solo flags",
        "outputs": "Smoothed mix gain or blocked voices",
        "path": "Apply group gain × member gain unless node or member muted, or a same-family solo excludes this member.",
        "equivalent": "Individual audio gain stages and branch solo exist in Studio. Per-family scopes global across instances and shadowing need an owned policy.",
        "missing": [
          "typed-math",
          "logic",
          "collections",
          "ownership"
        ],
        "evidence": "Direct mechanisms body update and quality inspector UI",
        "limits": "Moving family trim into a node instance changes provenance/scope.",
        "interface": "Optional family and per-instance group macros",
        "implementation": "Document and disentangle global and graph parameters",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "legacy-v61",
        "name": "Dedicated quality Bell/Bayan layers and shadowing",
        "category": "Mix",
        "class": "C",
        "confidence": "High",
        "source": "stage-06/quality.js#L241-L305",
        "inputs": "MIDI events, local layer banks, studio audible mode and bank owners",
        "outputs": "Layer sample or Studio voice; layer monitor",
        "path": "quality.shadowed disables dedicated monitoring if an unmuted Studio Sample uses the same bank or selected listen mode owns it; solo can override. Strike and release handled separately.",
        "equivalent": "Studio sample group reproduces selected cases. Must account for both event subscriptions and tails.",
        "missing": [
          "events",
          "resource",
          "routing",
          "ownership"
        ],
        "evidence": "Direct shadowed, audible, sync and strike",
        "limits": "Similar names are insufficient evidence of redundant pathways. Explicit duplicate-note test required.",
        "interface": "Advanced compatibility area",
        "implementation": "Retain temporarily; migrate after shadowing and release parity",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "quantity-convert",
        "name": "Compatible quantity conversion and MagnitudeIn",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/quantities.js#L1",
        "inputs": "Verified typed source, compatible unit/magnitude reference",
        "outputs": "Scaled physical value or explicit scalar magnitude",
        "path": "Authored unit bindings are prepared from shared registry and scale compatible representations. MagnitudeIn unwraps explicit reference unit for separate mapping.",
        "equivalent": "Available in WIRE19 and Studio; legacy edges keep existing semantics.",
        "missing": [],
        "evidence": "Previous Stage 07 adapter and magnitude regression artifacts",
        "limits": "Intentional semantic remapping still needs explicit map. Coverage only for registered pairs.",
        "interface": "Move to inspector",
        "implementation": "Retain shared registry and explicit adapter contract",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": null
      },
      {
        "id": "typed-derivative",
        "name": "Signed sampled throttle/RPM derivative",
        "category": "Graph",
        "class": "A",
        "confidence": "High",
        "source": "stage-07/index.html#L3708-L3739",
        "inputs": "Verified sampled throttle or RPM; elapsed frame time; mode",
        "outputs": "Signed derivative in selected compatible unit; timing status",
        "path": "WIRE19 sends raw elapsed for rate nodes. Typed path resets on engine mode discontinuity and delegates guarded derivative to shared quantity registry.",
        "equivalent": "Rate of Change (typed) then optional MagnitudeIn to Studio. Native test verifies bridge snapshot.",
        "missing": [],
        "evidence": "typed-rate-browser.test.cjs and TYPED-RATE.md",
        "limits": "Frame-domain sample misses shorter or phase-misaligned gestures. Does not output an event.",
        "interface": "Move to node inspector",
        "implementation": "Reuse existing typed primitive",
        "projectable": false,
        "authorability": "Existing editor; native graph with existing sources",
        "before": "A",
        "phaseIV": {
          "after": "A",
          "boundary": "Prior throttle/RPM retained. Added verified vehicle-speed derivative profile.",
          "file": "temporal.md",
          "missing": "Continuous force, steering, brake/clutch analog sampling and higher derivative domains."
        }
      },
      {
        "id": "wire-destination",
        "name": "WIRE19 scalar application and legacy envelope",
        "category": "Graph",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L3691-L3804",
        "inputs": "Manual value, finite compatible link; legacy terms; attack/release",
        "outputs": "Effective clamped destination and active/receiving flags",
        "path": "One input supplies a replacement scalar when present. Legacy combiner starts from manual value, combines terms then smooths its envelope. Quantity scale is applied independently where authored.",
        "equivalent": "Existing authored routes and imported compatibility are supported. A generic authored modulation sum cannot model ownership and lifecycle identically.",
        "missing": [
          "ownership"
        ],
        "evidence": "Direct wireEvaluateNode and wireEvaluate",
        "limits": "Legacy envelope does not mean all cables add. Limits differ base/effective and final DSP consumer.",
        "interface": "Move to selection inspector",
        "implementation": "Preserve legacy bridge semantics, add explicit writer model",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": {
          "after": "C",
          "boundary": "Registry, Finder and explicit delayed publication experiment.",
          "file": "bridge.html",
          "missing": "Production reverse publication with complete target ownership policy."
        }
      },
      {
        "id": "graph-preset",
        "name": "Graph validation, serialization and migration",
        "category": "Infrastructure",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/model.js#L100-L153",
        "inputs": "Node/edge IDs, params, budgets, groups, stock scope",
        "outputs": "Compiled ordered topology or validation error",
        "path": "Validate first, make nodes, classify ports, reject duplicate edges and resource budget excess, prepare typed bindings then compile DAG. Saved groups/positions do not carry live DSP state.",
        "equivalent": "Graph describes configuration and relies on compiler.",
        "missing": [],
        "evidence": "Direct compile and Studio write; WIRE prepare separate",
        "limits": "Bound limit 48 nodes/120 cables for Studio; reject cross-domain cycles and writes before installing.",
        "interface": "Retain patch save/open",
        "implementation": "Core execution and persistence infrastructure",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "host-preset",
        "name": "Host preset restore and history",
        "category": "Infrastructure",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L7512-L7598",
        "inputs": "Manual values, graph snapshots, listener state, settings, legacy JSON",
        "outputs": "Validated applied session settings; undo snapshots",
        "path": "Translate known presets, prepare graph payloads, defer drive/ratio writes, redispatch DOM handlers, restore graph and analysis. Debounced history commits after 280 ms.",
        "equivalent": "No graph node stores host settings or recovers transactional graph state.",
        "missing": [],
        "evidence": "Direct presetSnapshot, presetTranslate, presetApply and histCommit",
        "limits": "Binary recordings and existing oscillator/sample history are not recalled. DOM handler ordering can overwrite a value from a macro.",
        "interface": "Retain session command",
        "implementation": "Keep versioned snapshot and test recovery invariants",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "sound-library",
        "name": "Sound-library assignment and readiness",
        "category": "Infrastructure",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/sound-library.js#L1",
        "inputs": "Folder/file selection, manifests, asset roles and engine state",
        "outputs": "Validated assignments, readiness, reason codes",
        "path": "Validate backend/source state, identify supported role candidates, decode under role constraints and gate start on actual readiness. Optional groups can fail independently.",
        "equivalent": "Asset references in Studio patches require this or another loader. No graph processes permission/pickers/manifest recovery.",
        "missing": [],
        "evidence": "Source and sound-library.test.cjs",
        "limits": "Full mounted hardware fixture set unverified. Source side effects differ across decoders.",
        "interface": "Retain Sound Library",
        "implementation": "Core assets and resource manager",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "spectral-monitor",
        "name": "Shared spectrum waterfall and RPM order map",
        "category": "Analysis",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L7628-L7647",
        "inputs": "Selectable audio tap, FFT/smoothing, telemetry, regional settings",
        "outputs": "Analyzer frames and spectrum rendering",
        "path": "Attach audio inspection; capture into history with measured centers; map order to order×renderedRPM/60 per frame; optionally choose shorter FFT from crossover. UI draws at its own rate.",
        "equivalent": "Analyzer→Spectral tilt/imprint computes control profile, not display history or synchronized telemetry.",
        "missing": [],
        "evidence": "Source specAttach, specCapture, r2Bin/r2Render",
        "limits": "Inspection recording and decorative paint are separable. Similar displays don't share identical source or time references.",
        "interface": "Retain analysis workspace; optional compact monitor",
        "implementation": "Observation infrastructure separate from computation graph",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "audio-capture",
        "name": "Retrospective worklet ZIP capture",
        "category": "Analysis",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L8382-L8486",
        "inputs": "Selected existing buses; timestamped settings and telemetry",
        "outputs": "Rolling PCM stems and archived context",
        "path": "AudioWorklet writes bounded multi-tap PCM. Trim UI data independently to time span. Export WAVs and telemetry/settings archive on demand.",
        "equivalent": "Graph taps can identify inputs but can't schedule device capture or persist buffers.",
        "missing": [],
        "evidence": "Direct retroProcessorSource, retroSave and retroReceive",
        "limits": "Private recording handling and record consent are host concerns. No capture is created by classifier.",
        "interface": "Retain dedicated capture command",
        "implementation": "Core analyzer and persistence service",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "analysis-calculus",
        "name": "Analysis calculus and cursor telemetry",
        "category": "Analysis",
        "class": "C",
        "confidence": "High",
        "source": "stage-07/index.html#L9127-L9174",
        "inputs": "Historical arrays, timestamps, gaps, derivative/integral options",
        "outputs": "Mapped series and displayed statistics",
        "path": "Operate on bounded captured arrays and explicit irregular x coordinates. Reject/skip boundaries as defined by derivative/integrate policy.",
        "equivalent": "Typed frame derivative is online control and has different interpolation/gaps; an analysis pass needs series inputs and integration.",
        "missing": [
          "collections",
          "typed-math",
          "observability"
        ],
        "evidence": "Direct calcDerivative, calcIntegrate and calcMap",
        "limits": "No direct equivalence between displayed historical derivative and rate signal output.",
        "interface": "Advanced analysis configuration",
        "implementation": "Reuse bounded off-audio-thread series operators",
        "projectable": true,
        "authorability": "Existing editor can reproduce parts; complete graph needs additions",
        "before": "C",
        "phaseIV": null
      },
      {
        "id": "diagnostic-ab",
        "name": "Acoustic A/A/B signal audit",
        "category": "Analysis",
        "class": "F",
        "confidence": "High",
        "source": "stage-07/index.html#L8745-L8915",
        "inputs": "Tap selections, settings, normalized audio metrics and drive conditions",
        "outputs": "Measured differences and run validity",
        "path": "Attach per tap, aggregate RMS and spectral metrics, evaluate A/A drift and telemetry conditions before comparing B. Runs by diagnostics scheduler with separate release.",
        "equivalent": "Studio signal inspector can display instantaneous values and scope, but lacks matched multi-tap runs/ledger.",
        "missing": [],
        "evidence": "Direct ainFrame/ainCompare/ainTick",
        "limits": "A/B integration depends on repeatable inputs and runtime monitoring state. No rank from visual differences alone.",
        "interface": "Retain audit utility",
        "implementation": "Observation and experiment infrastructure",
        "projectable": false,
        "authorability": "Host service or execution substrate",
        "before": "F",
        "phaseIV": null
      },
      {
        "id": "legacy-backend-toggle",
        "name": "Legacy V9 updater reachability",
        "category": "Compatibility",
        "class": "U",
        "confidence": "Medium",
        "source": "stage-07/index.html#L6150-L6173",
        "inputs": "Legacy score and rendering nodes",
        "outputs": "Historical V9 view/readouts",
        "path": "Legacy updater is defined. Main tick calls eb10Update rather than eb9Update. Need inspect every direct/indirect invocation and background path before deciding removal.",
        "equivalent": "No equivalent needed if unreachable under all supported modes. Avoid concluding based on one RAF path.",
        "missing": [],
        "evidence": "Static anomaly; verify targeted browser/parser",
        "limits": "Retirement candidate remains unapproved. Fields are shared by V10 and may still be active.",
        "interface": "Requires user decision",
        "implementation": "Audit readers individually before migration",
        "projectable": false,
        "authorability": "Requires further investigation",
        "before": "U",
        "phaseIV": null
      },
      {
        "id": "duplicate-library-launch",
        "name": "Multiple Sound Library entry points",
        "category": "Compatibility",
        "class": "G",
        "confidence": "High",
        "source": "stage-07/index.html#L6886-L6898",
        "inputs": "Work panel launch, startup overlay",
        "outputs": "Same Library open function or fallback selection",
        "path": "Existing buttons dispatch shared conditional loader. Locations cover different user tasks.",
        "equivalent": "A graph need not own navigation. Multi-entry command can be centralized with aliases.",
        "missing": [],
        "evidence": "Direct common handler plus installSoundLibrary; prior independent UI probe",
        "limits": "Retire nothing until launch coverage observed under no library, stopped and running conditions.",
        "interface": "Consolidate command, retain contextual entry points",
        "implementation": "Consolidate implementation, retain aliases",
        "projectable": false,
        "authorability": "Candidate for consolidation after verification",
        "before": "G",
        "phaseIV": null
      }
    ]
  }
};
