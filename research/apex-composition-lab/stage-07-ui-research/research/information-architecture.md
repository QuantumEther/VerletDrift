# One session, several views

The system's primary object is the **running session**. It owns references to assets, the host preset and vehicle, the current composition, listener and score. Every surface should be able to answer “What am I driving?”, “What can I hear?” and “What will this control change?”

| Access | Objects and actions | Keep in context |
|---|---|---|
| Session | Sound Library, recovery, engine backend, decoded and active roles, preset import/export, patch choice, score and recording sources, start guards | Per-role readiness, previous generation, selected composition, whether changes need a stop |
| Drive | RPM, current and pending gear, selectors, key throttle, analog pedal and held inputs, engine power | Primary Bayan, master, listening status, waterfall, input focus |
| Balance | Source trims, right bank, extension, V7 buses, constituent levels, Studio outputs, monitor route, cabin profile | Listener target and coordinates, enable state, base and effective gain, audition and solo indicators |
| Instruments | Browse Gallery, inspect requirements, preview, activate or edit a draft, performance macros and score playback | Current selection, audible patch, preset, required banks, activation and cancellation |
| Patch | Node catalog, graph, groups, cables, shared parameter picker, spectral processing, graph overview | Owner, type, value, units, adapter, mute, clamp and live or latched timing, selected tap |
| Observe | Waterfall, pinned history, synchronized telemetry, RPM map, spectral calculus, routing diagnostics, monitor isolation | Capture source and age, live or held state, window, band, refresh, cursor, selection, return to drive |
| Capture | Record a chosen tap, save past 15 s, export context and sequence | Armed state, tap, elapsed time, buffer coverage and disk/export outcome |
| Configure | Vehicle draft/ratios, launch assistance, startup sequence, R4, Rail, coast, radio, shift mechanics, Cathedral, recording analysis, resource limits and benchmarks | Applied settings, pending edits, migration warnings, enable and readiness, CPU/voice budget |

These are access responsibilities. They can be implemented with different layouts. The prototype scenarios sample each major journey. Specialist tools remain mapped in the [feature register](feature-inventory.csv) for later migration, including actions excluded from the interactive slice.

## Session transitions and recovery

- **Asset** — select → recognize → decode → ready → bind to a consumer. Record selection and active generation separately. Failure reports the role, reason, previous generation if still valid and retry. A preset can refer to an unavailable role without creating its recording. Start readiness is derived from required roles, startup guards and loading state.
- **Composition** — browse → inspect a candidate → audition or cancel → activate deliberately. Navigation preserves the draft. Cancel restores the prior monitor path. Activation writes one history entry after validation. If switching live voices cannot preserve tails, surface that consequence before committing.
- **Observation** — choose tap → capture → pin for inspection → return live. Distinguish a display crop from an acquisition change. Preserve source, time and handoff context when moving from a cable to a plot. Recordings, score transport and monitor history have separate lifetimes.
- **Edit** — select owner → adjust base → inspect effective value → commit or revert. A supported Cockpit target can be revealed inside the WIRE19 editor by stable ID. A Studio parameter is scoped to its instance. Validate routes using the owning graph, including legacy exceptions and cycle checks. Provide a reason when direction, unit or ownership blocks connection.

## Navigation alternatives

A gives each task a stable address, with shared driving feedback. B keeps the driver's sightline fixed and changes the adjacent tool. C starts from a time and acoustic result, then lets the operator inspect layers of the cause or recall a balance. Each represents one session. Adding a new instrument should register its bank roles, graph, exposed fields, macros, monitor taps and audition policy with that session. It should inherit the same disclosures, focus and history behavior as existing instruments.
