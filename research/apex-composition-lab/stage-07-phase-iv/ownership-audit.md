# Phase IV individual ownership audit

The Phase III inventory identified 459 adjustable parameters and 50 individual high-confidence investigations. Phase IV added nine previously unverified Labour adjustments, bringing the current coverage to **59 of 459**, or **12.85%**. The other 400 retain their prior classification. This update leaves the original evidence intact. Apply the [inventory delta](ownership-inventory-delta.json) by stable record ID to the [Phase III inventory](../stage-07-phase-iii/updated-inventory.json).

## Method and result

A temporary browser-only test hook calls the native `updateLabour` consumer against a controlled driving snapshot. It uses an actual Chromium AudioContext at 44,100 Hz and captures the last `setTargetAtTime` command per physical AudioParam. RPM is fixed at 1,700 in second gear with throttle 0.75 and an effective load of 0.64. The test holds the extra gear lug term at zero. The 50 ms control interval and the initial envelope state are fixed for the comparison. The release scenario starts with an envelope above its target.

The independent calculation derives the clamped low-RPM window, exponent of 1.15, intensity, asymmetric exponential envelope and consumer-specific gain or filter mapping. In all nine cases the manual edit changed the observed scheduled target, the preset restored the same base and target, and an active WIRE19 cable replaced the effective value while preserving the base. The AudioParam targets matched the formulas within an absolute tolerance of 1e-9. The probe also verifies 25 ms AudioParam smoothing and finite instantaneous readbacks.

| Control | Observed native consumer |
|---|---|
| Labour intensity | Envelope multiplier followed by low shelf gain |
| Low-RPM threshold | RPM window followed by low shelf gain |
| Boost | Low shelf gain |
| Boom frequency | Peaking-filter frequency |
| Boom gain | Peaking-filter gain |
| Resonance Q | Peaking-filter Q |
| Pulse roughness | Control oscillator depth scheduled as gain |
| Attack | Rising envelope followed by low shelf gain |
| Release | Falling envelope followed by low shelf gain |

These are controlled target traces. They do not establish perceived output, sample-library readiness or vehicle response across a drive. The original graph rules, oscillator phase and hardware clocks were not replaced. Preset and macro interactions outside this tested owner set retain their earlier evidence. The unresolved R4 controls need direct resource-specific observation.

[Full observations](ownership-audit-results.json) · [Inventory delta](ownership-inventory-delta.json)

```sh
NODE_PATH=/path/to/node_modules node ownership-audit.cjs
```
