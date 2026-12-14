# Stage 08 · authoring

In **Node Editor**, use **Add node**. Select a result, then **Node help** for its current default socket contract. Add **Throttle** and **Multimode filter**. Connect Throttle to Cutoff. Enter **0 → 1** and **200 → 8000** in the mapping sheet. **Apply mapping** creates an editable Map Range and two cables. Use a triggered voice through the filter to Patch output. Select the filter and press **Explain** to walk the live graph back to the throttle.

Dragging an output into empty canvas space opens ranked choices. Drag from a free input to work backwards. **Shift+Enter** on a focused socket opens the same suggestions. Occupied inputs keep their reconnect gesture. Selecting **Map Range** in the Throttle menu preconfigures Throttle opening in ratio units with endpoints 0 and 1. Choose **Filter cutoff · Hz** for the filter. Review the output endpoints before applying. The ratio shown as 100% on the canvas is 1 in this dialog.

## Why the two Throttles failed

The vehicle Throttle reads actual engine opening. The instrument-local Throttle reads that same opening in its instrument snapshot. Both are ratios, distinct from the raw demand. Only the vehicle endpoint can supply a global operation. Studio accepts host inputs, while the global evaluator has no reverse read of instrument values. The original typed Map Range also defaulted to **Proportion**. Its verified quantity requirement correctly distinguishes a generic proportion from **Throttle opening**.

The regression covers eight original pairings. Four already connected directly. Global Throttle fed the two classic maps and numeric instrument map. Local Throttle fed the numeric instrument map. Stage 08 offers an explicit plan for the other four. A pristine typed map can adopt the observed input role. For the three local-to-global cases, confirmation uses the corresponding vehicle signal, with input inference on the typed map. The local node stays available. Dragging from the instrument signal to create fresh math keeps the operation local. Event Map Range remains a numeric interpolator read at the consumer's clock, with generic endpoints and no independent trigger.

## Execution and migration

The authoring adapter operates on two native draft records. A node has a stable runtime ID, an operation and settings. A port has an endpoint ID, optional input key, signal class, quantity, representation, range and clock where registered. A proposed edge has a source, target, port and explicit binding when required. Graph traversal joins the routes without copying evaluated state. Existing quantity declarations, graph compilers, limits, group scope and history remain authoritative. A contextual operation prepares both graphs before committing. Browser undo and redo check the full two-cable insertion.

Global operations, controls and sampled temporal state remain in WIRE19. Instrument math, audio, voices, collections and groups remain in Studio. Both use the shared Foundation kernels. Save the project for global nodes and their dependencies. The catalog distinguishes instrument-local variants and classic numeric operations. Existing presets keep their native format. No implicit reverse publication, inferred artistic range, Boolean-to-trigger conversion or collection coercion is installed. Suggested candidates use declared socket contracts. The final graph compiler can still refuse a cycle, occupied input, group boundary or capacity violation.

The host adapter checks narrow source anchors at mount. Extract these hooks into an explicit host API before retiring Classic. Move graph overview, bulk-connect, move-cable and Classic mapper entry points onto the same plan contract after proving their differing overwrite and edit semantics. Extend group interfaces to encode ownership before moving host clocks inside instruments. A one-time migration of graph records would otherwise lose clock and trigger distinctions.

## Recorded blip

[Import the adaptive detector](adaptive-blip.json) in the Stage 08 recorded-blip editor. Select **fast** and edit its threshold weights. The example evaluates **5 + 70 × clamp(RPM / 10000) − 6 × clutch engagement** in demand ratios per second. Engagement runs from 0 to 1. Both weights default to zero in historical graphs. Nonzero weights require a derivative input. The Stage 08 browser storage key is separate. Use the Stage 08 editor to retain the two added fields.

The native detector keeps its timestamped input, derivative travel-window rule, pulse order, nearest logarithmic RPM match, R4 exclusion, audio clock and one-shot dispatch. The weights use Foundation Map Range, Multiply, Add and Subtract kernels on event snapshots. A deterministic rise of 0.6 in 40 ms exceeds the modified threshold at 900 RPM, falls below it at 1800 RPM and exceeds it again with full engagement at 1800 RPM. This checks the threshold decision only.

The blip editor remains specialized. Hysteresis, rising edge, cooldown and derivative state already use the shared temporal machinery. Threshold, Boolean logic and range tests can use Foundation once a timestamped subgraph can preserve the exclusive upper RPM bound and missing-input semantics. Nearest sample lookup requires recorded-bank identity, log-distance and tie order. One-shot playback needs the original scheduler and ducking contract. A general event-domain adapter should first reproduce the captured sequence and compare request timestamps and PCM. The coefficient relationship is editable, while arbitrary Foundation rewiring inside that detector remains open.

## Evidence and limits

[Chromium test](editor.test.cjs) · [Measured results](editor-results.json)

Serve the repository root on port 4512 or set APEX_ORIGIN, install Playwright and run `node editor.test.cjs`. CHROMIUM optionally selects the executable. The test mounts the production host in a clean frame. It checks pointer drags in both directions, native add commands, socket clicks, explicit consent, quantity bindings, graph tracing, compilation, history, capacity errors and controlled detector decisions. Source-direction tests read actual route records. Socket metadata and family guidance are generated. Dedicated examples and detailed formulas remain incomplete for specialized voices, templates and advanced controls. Explain follows live wiring, mute state, exposed group parameters, sample settings and dependencies. Active voice and sample names appear when the host supplies them. A voice record alone cannot establish audibility.
