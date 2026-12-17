# Stage 09 M4.5

## Build a road-controlled ElectroBayan

1. Open the factory drive. Choose **Instruments → Modular ElectroBayan · driving**. Select each instrument in the Cockpit and change its **Instance name**.
2. Select the second instrument. Choose **Build → Control existing**. Choose its published **Transpose** input and **Road speed**. Leave **Insert editable Map Range** checked and use 0 to 700 cents. Pitch stays connected to Firing frequency.
3. Choose **Expand inline → Inputs**. Click **Expression** to see Pressure curve and the register gain branches. To change only this instrument's Level, choose **Edit inside** and change Local B on the Multiply ratios node wired to the published Level input.
4. Choose **Outputs → Mix** to trace the audio. The dependency button includes upstream control and bank inputs. Save and reopen through **Open → Project**. In the public player use **Library → Load master folder** to restore your local recordings.

The factory mixer, cabin, register weighting and tuning use the previous settings. Audition at low volume.

## Implementation and verification

Temporal-state comparison interns exact descriptors in topological order. Each descriptor holds canonical parameters, mute, node identity and ordered socket links with compact parent identities. Old and new revisions use one intern table. An unchanged descriptor lets the operator reuse its previous state. Bypass in a map signals a receiver to use its local policy when its source is available. Unavailable pitch keeps a downstream pitch chain silent.

Run from the Stage 09 directory in a checkout with Chromium and Python Playwright.

```sh
python3 build.py --prototype --out m42/index.html
M45_EVIDENCE=/path/to/extracted-handoff python3 m42/test_m45.py /tmp/m45-results
python3 m42/test_construction45.py /tmp/m45-construction
```

The generated project and private recording packages are built separately. The known AudioWorklet timestamp assertions remain enabled. Browser measurements describe the internal signal, control responsiveness and worklet behavior.

## Evidence and limits

On the same Chromium instance type, the supplied 14-node reconvergent fixture measured approximately 4,031 ms p95 on M4.4 and 12.6 ms p95 on M4.5. The old run was intentionally capped at three measured edits. The new run used 23 and spent 0.2 ms p95 on comparison and 12.1 ms p95 in rendering. The other two supplied reconvergent fixtures measured 24.1 and 8.1 ms p95 total. They performed zero route searches in the unrelated-edit probe. Full project replacement and larger graphs have different costs and are reported separately.

The visible workflow was exercised from the factory patch through save, clean-session reload, one master-folder relink and recorded playback. At 3,000 RPM and 10% throttle, controlled targets were 400.00, 489.62 and 599.32 Hz at 0, 100 and 200 km/h before folding. The unmodulated pitch stayed at 400 Hz. Expression measured approximately 0.48033. These are control targets.

The socket rule matrix retained 300 direct connections, 118 automatic adapters, 472 requiring explicit conversion and 955 incompatible rules. Two Motor nodes remain invalid at setup for one pair. All 52 graphs in the supplied fixture inventory compiled. Graph, port, resource, timing and browser evidence have separate assertions. See the [findings ledger](m42/m45-findings.csv) for disposition and remaining limits.
