# Parameter ownership, competing writes and hidden gates

Reference implementation [bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c](https://github.com/QuantumEther/VerletDrift/tree/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07). The [interaction dataset](conflicts.csv) lists significant ownership paths, their writers and consumers, update order, recovery and evidence. The [stock registration census](conflict-registration.json) enumerates every WIRE19-registered control in the tested host session. Of 193 entries, 181 accept a stock input and 12 are source-only. The preset includes 184 as host settings and eight as analysis fields. This establishes the possible stock override surface of the loaded build. It does not establish that every registered input changes its intended DSP consumer under all conditions.

## Three distinct values

For stock destinations, `wireEvaluate` topologically evaluates sources, then sets `values[id] = clamp(live ?? manual, lo, hi)`. A verified edge can scale the source before clamping. `wireManual` still reads the native input. The consumer must ask `wireRead` to observe the effective value. Some consumers apply another transform or gate. The older offset model preserves the manual base by computing the offset in a dedicated legacy node. It combines terms by a selected rule, applies attack/release and adds the base. Plain stock cables replace the base. Every scalar destination socket has one cable unless the node declares a multi-input port. A muted connection still occupies that socket.

Studio has separate graph-local manual and effective values. A Gallery macro gesture can temporarily preview the base. A finite connected scalar replaces it, after optional scale and field limit. An audio cable's branch gain is independent of this rule. The `level` field can be saved at zero on a control or event cable and still deliver its value or event. Only mute disables delivery. An audio parameter in turn has an effective numeric target and an actual time-varying DSP value. Those values differ during fades, quantization, latching, gate transitions and stale writes.

```text
Preset / knob / macro → stored base ─────────────┐
WIRE19 function + cable adapter → valid driver ──┤ replacement when present
                                                 └→ effective numeric target
                                                      ├→ host gate and AudioParam
                                                      └→ Studio bridge → local parameter or event
                                                                             └→ scheduled/latched consumer
```

Studio sees current stock signals directly or reads the WIRE19 cache when the corresponding value is available, then falls back to the native control. A Studio output cannot drive a WIRE19 input. The host frame integrates drivetrain substeps and may schedule engine mix work before WIRE19. It evaluates WIRE19 before Studio and calls most legacy subsystem updates after both. Studio scans events every host frame. Its periodic audio updates are separated by at least 32 ms, and some fields are latched at a strike. Timing differences survive identical-looking cables. Sources and consumers should be associated with their own clocks and sample semantics.

## Measurements and reproduction

The [Chromium probe](conflicts-probe.cjs) serves the exact reference checkout over loopback and appends narrowly scoped test accessors to the HTML response in memory. No deployed files are altered. The [raw results](conflict-probe-results.json) record separate manual, candidate, effective and AudioParam values. Use Playwright in the reference repository, set `CHROMIUM_PATH` if needed and run from the audit directory:

```sh
node conflicts-probe.cjs
```

### Master when used as a modulation source

The probe first edited Master with no outgoing cable. A base of 0.8 reached a gain of 0.52, including the host multiplier of 0.65. It then added `vol → ebLevel`, with no incoming route to Master.

| Test | Manual base | WIRE19 effective | Expected gain | Observed Master gain target |
|---|---:|---:|---:|---:|
| Standalone manual edit | 0.80 | 0.80 | 0.5200 | 0.5200 |
| First edit, Master only a source | 0.40 | 0.40 | 0.2600 | 0.5200 |
| Second edit, Master only a source | 0.30 | 0.30 | 0.1950 | 0.2600 |
| Override Master at 0.65 | 0.30 | 0.65 | 0.4225 | 0.4225 |
| Edit hidden fallback | 0.45 | 0.65 | 0.4225 | 0.4225 |
| Mute override | 0.45 | 0.45 | 0.2925 | 0.2925 |

The native input listener reads the cache before the later registration listener reevaluates the graph. The group refresh detects only changes to receiving destinations. A source-only control can therefore schedule the preceding value while the graph reports the current one. The running-context trace also observed the lag directly in the settled Master GainNode. The other grouped handlers for FX and environment are candidates for equivalent tests. Measure each consumer before assigning the same defect. Fixing the ordering in production would change current behavior and needs its own migration and tests.

### Coupling macro, saved settings and WIRE19

```text
Coupling mode + amount ─┬→ rbResonance base ─→ optional WIRE override ─→ pressure × .65
                        └→ rbImprint base   ─→ optional WIRE override ─→ pressure × .48
                     Preset restores individually saved bases after macro handlers.
```

Combined mode with amount 0.8 writes 0.4 to each manual base. With an incoming Resonance driver at 0.7, changing the macro to 0.6 changes its base to 0.3 and leaves its effective value at 0.7. Saving explicit constituent values of 0.12 and 0.18, changing the macro and restoring the preset yields those same two bases. Removing the driver immediately reveals 0.12 again. A later 0.5 macro call replaces both bases with 0.25. A drive on Resonance does not drive the overarching coupling macro. The macro's slider is deliberately source-only. Directly editing one constituent does not back-compute a valid macro mode or combined amount.

### Cable arbitration and restoration

In the probe, a Multiply Add output of 1.1 at Master clamps to 1. Downstream Primary Bayan gain reads 1 through that stock control as source. A historical unbound bridge from Master to a Studio gain with cable level 0 still reads 1. Removing the stock override restores the stored Master value, visible in Studio. Both validators rejected competing scalar drivers. The stock validator rejected a Studio writer and a target connection to the source-only Coupling slider. Probe measurements are scalar traces and executed Web Audio gain changes. They do not establish spectral, PCM or perceptual equivalence.

## Where musical pitch escapes ordinary ownership

The V6 mode selector writes precomputed ratios and voice gates into V2 controls. The optional exact-modal flag suppresses spread only while a known modal preset is selected. Editing one voice's cents sets the preset to Custom, even if the edited number is effectively unchanged. V7 is another mechanism. It has its own tonic and play mode, and a shared-root switch can substitute the active V7 root for foundation, V2 and unified extension roots. Voice intervals still operate downstream. Since those three paths may update before the V7 updater in a frame, a newest-root transition is not necessarily seen by both generations at the same instant. A Studio pitch cable on a new sample player has no authority over these private legacy roots.

The Chromium preset probe applied the custom V7 degrees `0,117,471,690`, saved the preset and restored it after resetting the selector. The text field restored correctly. The active scale instead came back as Rast (0, 200, 350, 500, 700, 900, 1050 cents). This is an observed persistence defect. The selector replay clears `EB7.custom`, and restoring the string never invokes **Apply Custom Scale**. For migration preserve the effective table and ensure selecting a factory scale, editing draft text, applying a custom table and restoring a preset each have explicit semantics.

The cockpit score transport and Studio MIDI interpretation can operate from the same musical source. Studio deduplicates a target and note within an individual emit call. Separate dispatches can produce separate strikes. An event cable with level zero does not suppress its event. Studio's native-pitch sample mode still has a selected sample, a pitch parameter and later live bend. Native-pitch treatment concerns the note-to-root transposition contribution. These are distinct controls and event layers.

The V6 custom interval uses another representation. A cents edit installs a dynamic ratio option that must exist for the restored selector value to validate. The probe saved a 173.64-cent custom interval, removed its dynamic option to reproduce an unedited choice list, then ran preset translation and restore. The field displayed 173.64 cents, while the voice's interval calculation used −1,200 cents from the available preset ratio. This tests the reported reader rather than acoustic output. A successful future restore must restore the effective ratio as well as the visible cents field. See the [musical persistence trace](conflict-probe-results.json).

Other gates worth exposing in an inspector include load-derived lugging, startup envelopes, V7 solo, geometry bypass, alternative engine backend gating and the unified extension's right-hand duplicate mask. For instance, a disconnected `labourDrive` route restores `max(manual, automatic)`. It does not restore a universally neutral value. Conversely, an active zero-valued route overrides that automatic trigger before downstream enables and envelope processing.

## Proposal for a coherent contract

Keep one canonical identity per owned quantity and distinguish semantic aliases from different gain or pitch stages. Represent the base, candidate modulator, transformation, effective target, consumer-specific gate and latched/audio state as separate observations. A control's edit should write its base once, then reevaluate explicit dependency paths, then schedule the resolved audio target. Define ordinary replacement semantics as the compatibility default. Any additive, multiplicative or conditional writer would need an explicit typed combiner, deterministic order and a declared fallback. Legacy macros remain transactions over constituent bases until migrated and regression tested.

Keep foundational runtime state, assets and transport external to compositions. Give each shared value a single publisher with explicit rate and lifetime, and make the WIRE19-to-Studio adapter read-only. Permit only one active route per scalar port unless a compositing node exposes a deliberate multi-input contract. Group and Main controls may expose selected bases without claiming that an override is absent. Show active provenance and consumer gating next to effective values. For migration replay old settings, graph writes and event times independently, include release tails and record what happens after mute, disconnection, source loss and preset restore. Do not unify two differently timed parameters merely because they share a UI name.

## Scope

The census includes stock registrations in the sample-free browser session. Embedded R4 controls, dynamic local asset UI, external MIDI resources, browser or device permissions, and all possible preset data were not enumerated as stock targets. The interaction dataset contains cross-checked high-risk groups. Its source-traced rows do not constitute completed audiovisual equivalence tests. There was no hardware measurement or patch migration.
