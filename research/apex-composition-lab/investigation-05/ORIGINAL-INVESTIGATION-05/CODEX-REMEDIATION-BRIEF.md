# Engineering handoff

Baseline is Stage 09 M4.4 at 3b7a7abeda45cc0736f001659c142f5f2c1eae36. Implement and measure each of the following as a separate task.

1. Bound state reconciliation cost. Begin with INV05-001 and TEST-HARNESS/profile.mjs. Preserve state when the effective upstream inputs are equivalent and reset only when they materially change. Benchmark shared ancestry, chain and wide fan-out under stopped and running audio.
2. Resolve bypass semantics. Begin with the saved three-register project and TEST-HARNESS/bypass.mjs. Check each receiver class against disconnect, bypass, unavailable upstream input and explicit local override. Ensure sampler and oscillator explanations agree with their intended behavior.
3. Move resource and allocator validation to the project boundary. Test digest match, missing resources on clean reopen, replacement, cancellation and scoped references. Regenerate or validate group serial counters and check that old projects can publish and save.
4. Make audio, control and resources visible in the group trace. Preserve the current focused audio route as a scope. Add regression tests for pitch, gain, bank and cross-scope navigation plus a live no-rebuild assertion.
5. Design contracts for timestamped events, parameter modulation and instance-local state. Use the existing successful authored patches as compatibility fixtures before moving to historical polyphony, spectral or modal DSP.

Specific observed versus expected behavior, affected code and reproduction evidence are listed in DEFECT-REGISTER.json. No remediation is implemented here.
