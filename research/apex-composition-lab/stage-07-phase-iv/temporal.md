# Temporal execution and timestamped signals

Sixteen typed temporal operations are available through the WIRE19 Add catalog. These use ordinary graph connection validation, edit history, export and preset import. Existing Phase III Rate of Change, musical event dispatch and audio scheduling retain their contracts.

## Try an editable graph

Import [the temporal preset](temporal-example-preset.json) using the normal Stage 07 preset command. Raw throttle demand connects to Hysteresis, Rising Edge, Event Delay and Counter. Open WIRE19, inspect Counter, then press and release W. The delayed pulse reaches the counter on the first available control evaluation at or after its due time. Choose a temporal node to see its quantity, live output, sampling interval and clock. Event Delay also displays queue depth and dropped requests.

The preset reads the latest raw demand on each control frame. A press and release between frames can be absent from that sampled graph. The independent recorder retains both input transitions. The recorded-blip instrument uses that event mechanism.

## Clocks and order

| Domain | Time and ordering | Consumers and limits |
|---|---|---|
| Input callback | Monotonic page elapsed milliseconds from the capture callback. Device time included where available. | Captures raw keyboard/pointer-combined throttle demand and binary clutch/brake demand before the legacy throttle trigger. Input snapshots include the latest completed simulation state. |
| Simulation | Existing per-frame step clipped to 50 ms, subdivided into steps no larger than 5 ms. | Smoothed throttle, gearbox, brake, clutch, vehicle state and physics. |
| WIRE19 | Existing evaluation after simulation. Temporal nodes use the actual frame timestamp. A zero-duration evaluation from an edit does not advance state. | Typed scalar and Boolean transfer, previous values, queued pulses and effects. Temporal pulses also reach a bounded journal. |
| Studio | Existing read bridge and a 32 ms guard for live audio-control target updates. Existing event/score paths have independent schedules. | Selected scalar values cross the bridge. The new journal uses an explicit cursor or observer. Periodic Boolean snapshots lack event multiplicity. |
| Transport | Existing musical transport and AudioContext schedules. | Audio-clock note and voice commands. |
| Audio | AudioContext seconds and audio-thread blocks. | A playback consumer must explicitly map page time to the running audio clock. The input journal remains live during audio suspension. A recorded event alone cannot establish playback. |
| Monitoring | Existing selected inspector refresh and view schedules. | Sampling information updates when displayed. Rendering does not affect journal order. |

The Studio 32 ms guard limits repeated target updates. Production input capture is independent of that guard. The Chromium probe withheld every animation callback, then captured six real DOM transitions and observed them through two independent readers.

## Journal contracts

`window.apexInputEvents` provides raw inputs and `window.apexTemporalEvents` provides temporal-node pulses. Each retains at most 512 immutable events, with independent sequence domains. `subscribe({replay:false})` starts after the newest event and `replay:true` begins at the earliest retained event. `read(cursor,max)` returns `{events,lost}` and advances only that cursor. Overflow reports loss to stalled readers. An explicit reset also reports a discontinuity through that mechanism. An observer can retain its own data with a separately justified bound.

An event carries a global sequence, source, source sequence, capture time, type, typed value, direction and selected state. Equal page timestamps preserve publication order. Late timestamps and reentrant publications are rejected and counted. `on(listener)` is a synchronous observer with an explicit unsubscribe and 24-listener bound. Observer exceptions are isolated and counted. Use the cursor interface for deferred work.

Delay can deliver more than one pulse in a frame. The journal preserves each pulse and its due time. The Boolean output is true for the delivery evaluation. Consume the journal to preserve event multiplicity. Loading a preset gives each node new transient state, including its source sequence. The page journal sequence remains distinct. Graph reconnect and preset loading do not replay old input events.

## Operation semantics

| Operation | Evaluation rule |
|---|---|
| Previous Value | Return the preceding sample or initial value, then consume current input. |
| Memory / Register | Return stored value, then write the valid input when Write is true. |
| Sample and Hold | Capture and return a valid input when Capture is true. |
| Rising Edge, Trigger, Reset Pulse | Pulse on false to true. First valid sample primes the history. Reset Pulse can drive another machine's Reset port. |
| Falling Edge | Pulse on true to false after a valid previous value. |
| Change Detection | Pulse on a nonzero change at least as large as the absolute tolerance in configured units. |
| Hysteresis | Open at or above the upper bound. Close at or below the lower bound or upon missing input. |
| Cooldown | Accept a true pulse after the interval expires. Place edge detection before it to prevent requests from sustained true values. |
| Counter | Count true pulse evaluations from a nonnegative integer, saturating at the safe integer limit. |
| Timer | Report seconds since the first true sample. False resets the timer. |
| Integrator | Trapezoid over actual elapsed time. Pause across missing samples or a configured gap. Verified unit pairs include acceleration to velocity. |
| Event Gate | Pass true pulse requests while Enable is true. |
| Event Delay | Queue up to 64 times per instance. On overflow drop the new request and count it. |
| Rate of Change · timed | Signed difference per second. First, repeated-time, missing and rebased samples produce no rate. |

State belongs to the machine instance. Mute and an asserted Reset clear it. A disconnected input is missing and does not produce a new pulse. Recompile preserves a machine only when its stable ID and full upstream node and route configurations match. Preset loading and rebinding reinitialize the affected machine. Animation pauses leave pending delayed requests available on the next evaluation. A derivative rebases after gaps. Runtime state and queued events are transient.

The timed derivative defines supported unit pairs including speed to acceleration, RPM to rotational acceleration and configured ratio demand to ratio per second. Brake and clutch currently expose binary demand and the latest available host state. Fine pedal travel, steering, force and unsampled positions remain outside this contract. Phase III's derivative still samples its original filtered signal. Filtering remains explicit, through the existing ratio Smooth operator where applicable.

## Verification

Run `node temporal.test.cjs` from Stage 07 for ordering, independent cursors and machines, clock gaps, duplicate and invalid timestamps, reset, gating, hold, hysteresis, dimensions, delayed delivery and overflow. Run `node temporal-browser.test.cjs` with Playwright and Chromium for native editor creation and graph execution. It expects the candidate checkout at port 3994, or accepts its full Stage 07 URL through `APEX_TEMPORAL_URL`. The test covers deferred delivery, multiple consumers, live changes, unchanged recompilation and clean restore. [Chromium result](temporal-browser-results.json)
