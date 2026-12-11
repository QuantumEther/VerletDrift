# Stage 07 · Typed Rate of Change v1

Open **Patch Studio → Add node**, search **Typed Rate of Change**, and insert the WIRE19 node. Select its input profile in the inspector. Connect **Throttle** or **Engine RPM** to match. The inspector shows the signed output, semantic quantity, physical dimension, and last timed sample interval. The prior **Rate of Change** node still has its original modes, slew, and saved-patch behavior.

- [Throttle and RPM with Studio fan-out](typed-rate-example.json) uses one throttle rate for two MagnitudeIn branches, adds a separate percent-input derivative, and exposes RPM rate. The Studio Event Map shows the converted signed throttle value.
- [RPM in Studio](typed-rate-rpm-example.json) sends RPM/s across the bridge and extracts revolutions/s² at the Studio MagnitudeIn node.
- [Derivative inspector](typed-rate-inspector.png) and [Studio bridge inspector](typed-rate-bridge.png) show the same falling-throttle fixture.

Download a JSON and select **Patch & assets → Import patch**. Start the fixture engine, then hold and release **Hold throttle**. Select the derivative node or a cable to observe the change. These compositions exercise the stock engine and visualize the derivative. They contain no acoustic excitation route or asset references for the derivative.

## Quantity contract

The node persists a versioned profile and stores no numerical history in the patch. The output is the signed backward difference `(q_now − q_previous) / elapsed_seconds` in the input representation per second. The shared quantity registry subtracts one from the time exponent and checks the registered representation and scale. Version 1 checks that the inlet has an exact or convertible binding to the profile's semantic quantity. It rejects ambiguous, untyped, or unrelated input quantities.

| Profile | Verified inlet | Output | Physical dimension |
| --- | --- | --- | --- |
| Throttle ratio | Throttle opening in ratio | Throttle opening rate in ratio/s | T⁻¹ |
| Throttle percent | Throttle opening in percent | Throttle opening rate in percentage points/s | T⁻¹ |
| RPM | Rotational speed in RPM | Rotational acceleration in RPM/s | T⁻² |

Throttle opening rate shares a dimension with frequency and has its own semantic identity. A ratio/s converts to 100 percentage points/s. RPM/s converts to krpm/s or rev/s² using the existing rules. MagnitudeIn extracts a signed number in the chosen reference unit. Version 1 does not add vehicle speed, duration, or other input profiles. The same dimensional operation gives L T⁻² for speed and dimension 1 for duration. A future duration profile would still need its own duration-rate identity and s/s representation.

## Sampling and state

| Domain | Observed implementation |
| --- | --- |
| Raw pedal input | Keyboard and pointer handlers update held state and demand when events arrive. Key repeats update held state, pointer moves can be coalesced by the browser, and focus loss clears demand. The host does not queue timed pedal samples for the patch evaluator. |
| Vehicle simulation | The animation frame reads the latest demand once and smooths opening with 45 ms attack and 25 ms release. The simulation caps frame integration at 50 ms and substeps vehicle physics at no more than 5 ms of simulated time. WIRE19 sees the final per-frame RPM and smoothed opening. |
| WIRE19 | The host evaluates the graph once after simulation per animation frame when the graph is active. The derivative uses the uncapped animation timestamp difference. The first host frame's fallback interval only primes the derivative. |
| Studio | Studio runs its event pass after WIRE19 on the same animation frame. Live audio control targets refresh on the first available frame at least 32 ms after the last update, then follow existing audio smoothing. Event-latched parameters read at dispatch. PCM still runs on the audio clock. |
| WIRE19 → Studio | The bridge reads WIRE19's cached scalar and uses the same registered port descriptor to validate and compile a conversion. A live parameter can skip intermediate WIRE19 samples because of Studio's existing 32 ms control refresh. Reading the bridge repeatedly does not advance derivative state. |

The first valid timed sample emits zero. Missing or nonfinite input, or a muted node or inlet, clears history and leaves the output inactive. A finite interval of zero or less, or a nonfinite interval, retains the last valid sample and output when the inlet is present. A gap strictly greater than 250 ms rebases to zero. An engine run-mode transition rebases because the host's RPM and throttle signals are gated by engine mode. An out-of-range arithmetic result leaves the output inactive and rebases the next difference on the current finite input. There is no internal smoothing, clipping, or unsigned mode.

Graph recompilation retains history only when the node and all upstream graph configuration and routes match. Changes to the profile, upstream config, cable mute, or connection invalidate it. An immediate graph refresh has zero elapsed time and cannot consume a timed sample. Undo, redo, and preset restoration have fresh history. Downstream fan-out consumes a single cached result from the topological pass.

## Gesture measurements

The [reproducible phase sweep](typed-rate.test.cjs) applies unit rectangular presses and triangular opening/lift gestures lasting 20, 50, 100, 200 and 500 ms at 30, 60 and 120 Hz, with 100 phases per case. It models the host throttle filter and the Studio live-target refresh with regular frame intervals. [Full measurements](typed-rate-measurements.json) give detection counts and minimum, median and maximum signed peaks. The Studio results measure sampled targets before DSP smoothing. A gesture counted as observed if demand was sampled and WIRE19 produced both signs. No acoustic threshold was applied.

| Gesture | WIRE19 at 60 Hz, median rise / fall | Studio live target model at 60 Hz, median rise / fall |
| --- | ---: | ---: |
| 20 ms held press | +18.57 / −9.04 ratio/s | +18.57 / −4.64 ratio/s |
| 50 ms held press | +18.57 / −19.58 ratio/s | +18.57 / −10.05 ratio/s |
| 100 ms triangular | +12.28 / −11.55 ratio/s | +11.96 / −10.03 ratio/s |
| 500 ms triangular | +3.98 / −4.00 ratio/s | +3.98 / −4.00 ratio/s |

At 30 Hz the 20 ms gesture was observed in 60 of 100 phases for each shape. At 60 and 120 Hz all tested gestures were observed under regular frame spacing. Actual frame jitter, background throttling and input-device behavior can lower coverage. A missed pulse is a sampling limit. An observed sample yields the average change over that interval, with its peak affected by the existing throttle filter and the timing of the Studio read.

## Verification

- The Chromium [operator test](typed-rate-browser.test.cjs) covers the catalog, validator, both signs across the bridge, signed fan-out, state invalidation, recompile retention, history, and exact preset round trips. It imports both downloadable compositions through the normal UI. Its controlled samples measured ±10 ratio/s, ±1,000 pp/s through Studio, and +3,333.33/−6,000 RPM/s. Numerical assertions use an absolute tolerance of 10⁻⁹.
- During a live headless Chromium fixture drive, the moving samples had actual frame intervals from 16.6 to 66.7 ms and signed throttle peaks of +15.70/−19.67 ratio/s. On every moving sample the derivative's recorded interval matched the animation timestamps and Studio's extracted value matched the WIRE19 value times 100. This is one browser fixture run on cloud hardware.
- All three Stage 06 browser suites passed on the preserved Stage 06 baseline and through the Stage 07 regression runner. The Stage 07 registry, adapter, connection, MagnitudeIn, inspector, Graph overview, and authoring trial suites passed. Historical scalar traces, saved settings, and controlled event records matched exactly in the inspector comparison. The 48 kHz controlled stereo PCM matched byte for byte, SHA-256 `8011451cd4a0a3e1a9d4e134c02739696600272be3cb7dcd99a2343bfce246e3`. The existing unit adapter audio test measured a maximum sample delta of zero.
- The timing sweep and controlled fixture do not establish behavior on physical pedals, MIDI hardware, or private recordings. No audio algorithm or scheduler was changed.

## Next milestone proposal

Add an opt-in gesture detector that reads the signed WIRE19 output at Studio's per-frame event pass. Use separate positive onset and negative release thresholds, hysteresis, elapsed-time minimum dwell and cooldown. Define a blip as a short opening and subsequent lift inside a configurable window, gated by engine running and an appropriate RPM or drivetrain context. Put a bounded intensity and the observed duration and signed peaks in the resulting event payload. Let acoustic nodes choose how to use the event. Test ordinary throttle lifts, steady throttle, missed pulses and dropped frames before driving a sound. If the shortest intended gestures still disappear, investigate timestamped raw pedal samples as a separate input path.

Phase 4 remains available at `7948fbf1ebf0b4e486bbbdbe9412a362d2e72588`. This milestone is based on `e08e384d3865ef0747c37f0feebc10479dc9570e`. It keeps both existing runtimes and leaves Stage 06 as the independent reference.
