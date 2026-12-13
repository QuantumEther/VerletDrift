# APEX Stage 07 · design audit

## Baseline and method

GitHub Pages identified **bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c** on **feature/apex-stage07-sound-library** as the latest built deployment and that branch's head during the study. It contains the unified [Sound Library implementation](https://github.com/QuantumEther/VerletDrift/tree/bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c/research/apex-composition-lab/stage-07). The earlier development branch pointed at 30f9742, which contains the typed derivative (03d2b60) and a design record but predates this loader. We used an isolated checkout of the Pages commit, including the inherited Stage 06 modules. “Current” refers to that local build. Testing did not depend on CDN availability or personal recordings.

Five independent inspections combined browser interaction and source tracing. The director compared those findings with the operator questionnaire, then established common design requirements and commissioned three separate designs. We distinguish reported habits from inferred frequency in the [inventory](feature-inventory.csv). A click path measures access and visibility. It cannot establish learnability, preference or sonic quality. Captures used desktop Chromium at 100%, a generated 97 Hz WAV matching the expected base length, and a deliberately absent optional coasting file. The proposed designs use a separate shared model. Their images compare tasks and available space, not signal magnitude.

## Decisions supported by the evidence

1. **Keep the drive and its consequence together.** Even the tallest tested screen misses the waterfall. The first 221 px at 1280 go to the header alone. Preserve the gauge silhouette and fixed-width numerals. Give slower setup tasks the space now spent on always-visible secondary actions. The operator's simultaneous driving needs override the earlier count of five. [Measured geometry and seven current journeys](workflow-analysis.md)
2. **Make inspection safe.** Opening the acoustic map can switch Original to Driver. Loading from Gallery happens on either action. During a listening comparison, both can invalidate the comparison before a deliberate edit. Make inspection side-effect free. Distinguish highlighted, edited, active and monitored identities. [Reproductions and legacy ownership](redundancy-and-legacy-review.md)
3. **Carry forward Sound Library's role-based recovery.** Keep one master-folder scan with per-role replacement. The 92.107 s base, trims and busy state determine readiness. A missing optional layer, retained old buffer and new decode failure can coexist. A new selection cannot by itself claim “playing”. Keep preset import, patch activation and ignition distinct even if one page hosts them. Explicitly identify a generated fixture. [Inventory notes](inventory-notes.md)
4. **Separate observation from editing.** The Cockpit and Studio have independent input scopes even though parts of their state are shared. The live modal gear leak and conflicting Studio key bindings require a shared focus policy. The inspector must identify the owning stage of a gain and the effective level. Retain the graph overview as an alternate endpoint picker. [State and rendering evidence](technical-considerations.md)
5. **Use one visible instrument surface per signal.** The running host continued to draw all three canvases under Gallery and Studio. A visual scheduler should know about panel occlusion as well as document visibility. Preserve event sampling, capture and audio scheduling while measuring the effect. The audible interruptions remain unexplained.

## Where the investigations pulled in different directions

The operator values both a large gauge and an expansive graph. Screen measurements rule out simply keeping the full-size dial alongside every tool at 1280. We require simultaneous feedback during driving and allow the authoring view to reclaim space. We tested fixed navigation with a narrow instrument rail, an integrated Cockpit tool area, and a history-first examination surface. The alternatives have different costs for moving attention between parameters and evidence.

Adjustable transparency could support a momentary peek. It would also layer changing spectra and text behind cables, keep the back surface painting, and leave the modal hit-test boundary intact. A floating inspector can be moved clear on large displays, but needs a keyboard docking command and saved bounds. We prioritized opaque coordinated views with a real selection model. A future study could compare a temporary noninteractive peek against the dock on hardware.

“Keep capture when collapsed” and “reduce continuous work” apply to different operations. All three simulations retain a bounded rolling history, skip painting a hidden canvas and can hold a snapshot. Production currently stops acquisition on freeze and can reset on changing source or FFT. Switching taps over a pinned event is a proposal that would require additional synchronized data, resource limits and a clear statement about what was actually recorded.

## Further reading

[Visual audit](visual-audit.md) · [Proposed organization](information-architecture.md) · [Interaction conventions](../design-system/interaction-rules.md) · [Working component samples](../design-system/component-library.html)
