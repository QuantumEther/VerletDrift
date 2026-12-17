# Audio and resource evidence

Measurements capture actual analyser buffer samples from Web Audio at 44.1 kHz. Five oscillator runs yielded about 220.0 Hz by interpolated zero crossings. Its master RMS was 0.217–0.219. After Stop all and 540 ms, the master analyser measured RMS 0. The two-register renders yielded strong normalized autocorrelation at lags of 200 and 134 samples respectively, about 220.5 and 329.1 Hz on the integer lag grid. Those periods agree with the requested 220 and 329.63 Hz to within the lag estimator's resolution. This covers steady-state generated playback and does not establish exact pitch at loop transitions or across different hardware.

When Map went to Bypass in a live reed branch with a normal 220 Hz target, the branch reached a peak below 0.00001 with missing effective pitch. Going back to Process restored positive signal and 220 Hz. That result uses measured buffer amplitudes and evaluator readings together.

In the independently authored 23-node reconstruction, a clean reopen and drive generated measurable output in both register branches and the master. At the first moving sample, both registers targeted about 215 Hz with peaks about 0.035 and 0.0076. The 10- and 29-anchor banks were distinct. Idle/transient readings should be interpreted with the harmonic, gate and anchor behavior in mind.

The two synthetic WAVs are local files in EXAMPLE-PROJECTS/qa-bank. Both decoded and acquired pitched metadata. One had usable sustain for the Reed sampler. Binding one sampler left the second assigned to the generated collection. Both shared the same anchor array after selecting the imported digest. The exported project reopened without WAV data, its inspectors correctly showed “Missing bank,” and reimporting the exact folder restored both anchor references. The Library badge was inconsistent in the missing case.

Evidence files: EVIDENCE/audio.json, bypass.json, rebuild-reopen.json and resources.json. No conclusion is made about clipping under combined load, device playback, perceived tone, or private sample bank fidelity.
