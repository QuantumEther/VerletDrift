# Independent challenge to Proposal D

**Verdict — suitable for an operator trial. Production adoption remains premature.** I reviewed the integrated application independently of its designers. I tested in headless Chromium at 1280 × 800, inspected the coverage CSV, compared the local Stage 07 reference in the browser, and read the host, Sound Library, typed-rate example and proposal scripts. This is a targeted adversarial sample. There was no listening panel or device test.

## Findings returned to the team

| Reproduction in the first integrated build | Risk and retest |
|---|---|
| In neutral, press Q. | D engaged reverse. Stage 07 index.html line 1979 limits relative changes to 0–6. Retest held neutral. Reverse remains separately selectable. |
| Start with engine running and sound off. Audition in Gallery and end preview. | The host remained audible by state. Retest returned to Sound off with engine still running. I checked the state, not speaker output. |
| Find rbResonance from Cockpit. Search for right-hand reed amplitude. | The first opened a Mixer section without the input. The second returned no result. Retest mounted the resonance input at 0.65 and returned the body amplitude among search results. The manual level and body amplitude must remain distinct. |
| In E, adjust a Glass macro. Return to Cockpit, then Studio. | Both offered an unrelated editable stress graph. Retest showed the unavailable graph state and an explicit choice of example in both places. |
| In D, select Metropolitan Colossus with both required sources missing. | Activation still succeeds. The revised interface now warns adjacent to activation that only the study tone can play. This is an identity trial, with no evidence of a usable instrument. |

I challenged the Reset zoom row because D lacks that button. Inspection showed Focus restores 100% and also centers selection. I withdrew the missing-operation claim. The changed centering still matters when comparing distant groups.

## What the inventory cannot establish

* At review time the 1,019 rows had distinct IDs and destinations. That checks bookkeeping. Simulated status spans very different things, from a live feedback loop in Cockpit to a stored draft value. A destination may describe an intended location rather than an existing widget. For example, the stage-07/index.html line 7075 map and target system is richer than D’s listener pad and numeric Mixer controls.
* In the reference, with Sound Library open, Digit2 changed the background gear. D’s Help dialog held neutral. D parks driving shortcuts outside Cockpit and omits the original graph editing keymap. Advanced authoring such as Shift-W Node Wrangler still requires the reference. Operators who adjust a patch during a sustained gesture lose that gesture on navigation.
* Stage 07 starts with Primary Bayan 0.35, right manual 0.5 and eb7Primary 1 in my browser. Its coupling handler at line 6902 left imprint at 0 despite the markup default of 0.4. D's Mixer also showed 0. Keep distinct parameter owners and test restored presets, including subsequent macro writes, before sharing production controls.
* In Fit, Requiem’s 45 nodes and 47 cables rendered at 28% with a first node about 57 × 21 pixels. The synthetic 48/120 fixture reached 36% with a first node about 72 × 20 pixels. Topology changes readability more than count alone suggests. Focus and search are practically mandatory. Inspector scrolling, nested paths and cable picking remain risks. The minimap cannot demonstrate authoring efficiency or routing under live edits.
* The typed-rate fixture preserves the explicit bridge. Values for this example come from a snapshot. Do not extrapolate its conversion display to arbitrary bindings, time derivatives or audible results. Likewise a simulation of file recovery cannot establish decoder behavior. I found no justification for merging the runtimes or retiring the original inspectors.
* D replaces full controls on many navigations. Search, focus and automation under long edit sessions need profiling. The one-canvas strategy is plausible, but undetected audio dropouts and memory pressure remain open. No continuity claim follows from a working visual prototype.

**Next trial.** Have an operator locate a right reed, distinguish the three gain stages, inspect a driven cable in Requiem, recover a missing bank, and return to the same patch without coaching. Record mistaken edits, unintended audio transitions, scrolling and lost selection. Repeat with the reference before deciding whether the workspace boundary is worth losing simultaneous drive and detailed editing.
