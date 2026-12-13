# Which level am I changing?

Proposal D separates session controls, instrument drafts and monitoring. The controls demonstrate ownership. The only rendered audio is a study tone. No mix, spectral or spatial DSP fidelity can be inferred from that tone.

## Follow one reed

1. Open **Mixer → Right-hand reed amplitude**. This reveals the right body of ElectroBayan Titan · Three manuals in Gallery. Change Amplitude, then open **Edit in Studio**. Both use the same draft key, `triad/e3-bayan1-right/amplitude`. The body also has its own mechanical, direct and sympathetic response parameters.
2. Open **Mixer → Unified Bayan**. The first eight values belong to the named draft family. Intensity scales the family. Right-hand monitor trim, mute and solo belong to the shared monitor for that constituent. Solo is scoped within the mechanism in Stage 07. These are independent of node amplitude and of the group sum shown under Gallery → Macros.
3. Return to **Output & levels**. Primary Bayan level, independent right-hand resonance and the legacy tonic bus are three different parameters. The independent bus uses pressure × right-hand level × 0.9. Its imprint and sympathetic paths have independent gains. The coupling algorithm writes two values, splitting the amount equally in Combined. Changing one of the resulting sliders overrides just that branch until the next macro write.
4. The Cathedral musical imprint, Studio late reflection node and legacy room return also have distinct owners. Moving a listener changes geometry. Selecting Original bypasses that geometry in the baseline. A normalized cockpit plane is mapped to the receiver ranges in Mixer, with coordinates rounded to centimetres for display.
5. The final master is the session control. Studio patch output belongs to the graph and can be upstream of different listening configurations. The signal-path illustrations omit routing switches, dynamics and individual sends.

Source anchors in Stage 07 include [the independent bank and coupling](../stage-07/index.html#L6802), [the receiver](../stage-07/index.html#L7085), [patch selection](../stage-07/studio.js#L343), and the imported Stage 06 [body processing](../stage-06/mechanisms.js#L136), [constituents](../stage-06/ecosystem.js#L16), [macro writes](../stage-06/workspace.js#L170) and [monitor controls](../stage-06/quality.js#L145). Stage 06 files are dependencies here. The downloadable study includes extracted metadata instead of the full baseline.

## Session and editing contract

| Surface | Authoritative value in D | Scope |
|---|---|---|
| Cockpit and Mixer | master and bayan in percent, mix enum, x/y percentages | Session. Adapter presents native ratios and metres. |
| Mixer | Original element IDs in params | Manual value only. Baseline presets, analysis, algorithms and interlocks do not run. |
| Gallery and Studio | Graph ID / node ID / field | Draft. Activation selects the instrument identity. Audition uses its tone until stopped or activated. Browsing leaves both unchanged. |
| Mechanism | Graph ID / mechanism / family / field | Per draft. Uses Three manuals as a labeled example when editing a non-factory graph. |
| Constituent | monitor / member / field | Across drafts for the same body. |
| VI.1 auditions | bells or bass with field suffix | Separate legacy layer fixtures. Production has independent players, shadowing and solo rules. |
| User samples | Library fixture readiness by bank | A missing bank still allows tone-only preview and activation, explicitly marked. Loading a manual does not imply a Studio bank is present. |

The default workflow separates browsing, auditioning, editing and activating. This changes interaction relative to baseline actions that immediately write a graph. Unsaved parameter drafts survive view switches. Discard in Gallery removes the selected graph's parameter overrides including shared Studio edits. Undo can restore them. A session reload discards drafts. A production design would require a separately persisted, versioned draft and active revision, confirmation of dependency readiness, atomic application at an audio-safe boundary and a migration policy for renamed keys. The study has no such transaction or production preset writer.

## Scale and extension

The Gallery uses 15 shipped showcase definitions. C and E add 90 explicitly labeled variants with long titles and independent keys to test collection navigation. E adds **Resonant Glass · Bowed Array** with 32 controls, a fixture bank, suggested modulation inputs and diagnostic outputs. Variants reuse factory structures. Their dedicated graphs are unavailable. For a real addition register the graph and macro descriptors in the showcase, register its bank with the library and publish its diagnostic taps to the existing analysis selector. New DSP and diagnostic calculations would still need validation. Reuse the macro field renderer and add a new Mixer section only for a genuinely distinct owner. The study's glass object and future bank row are the two fixture-specific declarations, with E selecting the instrument on entry.

Mixer has 22 sections including 402 extracted input/select instances, 17 legacy layer controls and 69 family/monitor instances. These are instances, not additional unique features. Search by visible label, section or control ID. Empty rail file options are disabled. Long geometry lists, multi-body inspectors and startup orchestration still require local scrolling. Detailed baseline menus and transport actions listed as visual in the matrix remain documentation only. Mixer values do not model effective cable values. Most select changes do not cascade. The coupling macro is a deliberate exception. Some range readouts use native ratios and IDs where the baseline uses decorated units. The future diagnostic readouts and modulation routes remain conceptual.

To refresh the extracted metadata, set APEX_URL to the served Stage 07 directory and run `node extract-gallery.cjs` and `node extract-studio.cjs` with Playwright and Chromium available. Review names and default values against the pinned source before accepting changes. Chromium interaction checks covered all factory macro views, all mixer sections, a 106-item E collection, 32 glass controls, the right-hand amplitude shortcut and draft discard, and a coupling split of 0.65 into 0.325 per path. These checks do not verify acoustic output.
