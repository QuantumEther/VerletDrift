# APEX Investigation 05

**Engineering verdict:** M4.4 is usable for small, inspectable musical patches. It needs more reliable signal diagnostics and predictable edit latency before it can serve as the foundation for substantially larger Stage VI.3 instruments.

I built and played one-, two-, and three-register generated instruments from an empty patch. The editor supported independent tuning and gain, RPM and road-speed controllers, throttle expression on a fixed pitch, and a 23-node reconstruction of the default signal flow. The renderer produced periods consistent with requested 220 Hz and 329.63 Hz pitches in two recorded analyser branches. SmartCG-1 kept group internals and parent context visible while preserving graph data.

| Investigation | Evidence |
| --- | --- |
| Socket compatibility | 1,845 port pairs. 300 direct, 118 adapted, 1,426 rejected and one invalid two-singleton fixture at the candidate/compiler level |
| Transactions | 800 seeded candidate edits. 380 accepted, 420 rejected, 332 replacements and zero observed invariant violations. A browser rewire verified rejection rollback, undo and redo |
| Control math | 80 reference vectors passed. All four malformed parameter probes were rejected |
| Scaling | A 12-node reconvergent graph took 252–450 ms to install. Timing inserted into a disposable copy independently localized most cost to retaining temporal state |
| Runtime and resources | Headless buffer measurements, vehicle-driven playback, and synthetic bank import, missing-state and relink tests |

**First milestone:** Bound state-reconciliation latency, make Map Bypass consistent with the displayed fallback policy, and make trace and Library diagnostics show the controlling dependencies and missing assets. Harden group publication metadata before adding nested or reusable instrument instances.

The main limits of the evidence are physical audio behavior, private assets, MIDI and historical DSP parity, long-session stability, and all combinations of group and routing edits. GitHub Pages was inaccessible from Cloud, so deployment parity remains unverified. The baseline was the isolated local build of `feature/apex-stage09-cockpit-m3-2` at `3b7a7ab`.
