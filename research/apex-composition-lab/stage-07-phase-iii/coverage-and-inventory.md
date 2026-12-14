# Control evidence, capability coverage and Maqam arithmetic

## Individual control evidence

Chromium 156 at 44.1 kHz verified **35** independent changes at their direct target or scheduled target. All 35 reproduced that target after restoring the tested setting through the native preset application path. Of these, **32** also responded to an active WIRE19 destination override. The fixture captured separate base values, effective values, scheduled targets and time constants where available. The impulse decay target is a buffer length. Bellows inertia and shift pressure are calculated state. A scheduled value establishes a Web Audio schedule call, with the instantaneous smoothed value and final acoustic output outside the measurement.

The original ledger contains 1,052 rows, 459 of them adjustments. Nineteen adjustments had a high-confidence source or runtime trace. Thirty-one of the 35 tested here move into that category for the first time, bringing the distinct combined evidence to **50 of 459**. All 35 acquired a measured target trace. The remaining 409 adjustments still lack high-confidence individual evidence in these two ledgers.

| Group | Verified controls | Fixture and limits |
|---|---:|---|
| Engine FX and environment | 11 | Native filters, wet/dry gains, generated room buffer and preset-controlled attenuation. The probe sees scheduled values even if a user subsequently selects a bypass path. |
| V7 mix and tuning | 12 | Native oscillator and gain nodes. Fixed tonic, stopped engine fallback, chord playback, controlled reed blend and known voice inputs. Tests sample the available root, play and timbre combinations. |
| Road texture | 1 | Generated three-second WAV through the production coasting loader at a fixed blend of 0.5. This isolates the level binding from the state-dependent blend detector. |
| Road spatial matrix | 6 | Native road HRTF branch with a generated recording, fan-out and diffuse path. Other listening mix modes remain outside the fixture. |
| Right-hand Bayan | 5 | A generated reed fixture installed in the bank and the production resonance, imprint, gain and pressure targets. Forced RPM, throttle and shift pulse. Original recordings and actual driving integration remain unverified in this probe. |

The restored document contains the tested setting and the scaffold preset's graph and host metadata. It exercises the native host restore path without replaying hundreds of unrelated controls in every trial. Full preset and custom tuning tests are reported separately by the runtime integrity workstream. Preset interactions with simultaneous macros, Studio writer overrides, real assets, long-run scheduling and unplugging a live device require more focused tests.

At a displayed environment distance of 5, the requested target was 0.254610, and a graph override of 8 requested 0.170755 without changing the base. At a base V7 tonic of 275 Hz, the test voice at +350 cents requested 336.614724 Hz.

[Per-binding JSON](parameter-audit-results.json) · [Per-binding CSV](parameter-audit-results.csv) · [Complete inventory with Phase III evidence attached](updated-inventory.json)

## Capability model

The exact search reproduces **15 of 38** for ten capability families. One optimum exists among 4,957 feasible prerequisite-closed bundles of size up to ten. A separate brute-force check of all 646,646 size-ten subsets reproduced the maximum. The bundle contains Typed math, Comparisons, Boolean logic, State and memory, Events, Collections, Parameter ownership, Routing, Resource access and Transport.

| Capability | Direct rows | Transitive rows |
|---|---:|---:|
| Quantity-aware mathematics | 23 | 33 |
| Parameter ownership | 23 | 30 |
| State and memory | 17 | 24 |
| Resource access | 14 | 21 |
| Collections | 18 | 18 |
| Routing | 16 | 18 |
| Comparisons | 0 | 15 |
| Boolean logic | 13 | 15 |
| Events | 9 | 13 |

The [live explorer](coverage.html) counts a behaviour only if at least one documented strategy has every prerequisite. The original ledger has a single strategy per eligible behaviour. The solver supports alternatives if a future ledger supplies them. An immediate gain adds a family only. A bundled gain adds it and every unpaid dependency. Families are charged once. Effort and complexity points are relative estimates. Runtime estimates describe expected load characteristics. The adjustment column counts links from the 459-row adjustment subset, with overlap between families. Dependency centrality counts downstream families. Coverage and reusability are separate metrics.

The arithmetic, comparison and Boolean foundations increase the parts that can be authored. A deliberately optimistic scenario grants all three families in full, which unlocks zero new complete behaviour rows on their own. Ten additional choices in that scenario raise the theoretical upper bound to 27. This measures what shared prerequisites could enable. Actual host targets, state and structured-resource boundaries still determine migration.

[Metrics CSV](coverage-metrics.csv) · [Search evidence JSON](coverage-results.json)

## Maqam operation compatibility

The actual V7 experimental JSON has **39** operation identifiers including its structural group, or **38** without it. V6 has **23** including the group. The support classifications apply to independent operation semantics within the indicated domain.

| Graph | Native scalar semantics | Partial or fixed-arity equivalent | Isolated collection operations | Unsupported |
|---|---:|---:|---:|---:|
| V7 | 21 | 6 | 9 | 3 |
| V6 | 16 | 4 | 3 | 0 |

Maqam XOR is 32-bit arithmetic. Foundation XOR is Boolean. Equal in the research graph also handles control names and enum values. The experimental IF can lazily choose arrays or structured note output. Production Select chooses a scalar or Boolean value with eager branches. Numeric modulo differs when negative dividends or denominators are involved.

The new [importable Maqam monitor preset](examples/maqam-pitch-preset.json) runs through production WIRE19. It maps RPM to Hz using the host cylinder and ratio constant, applies a 10 Hz floor, selects engine or fixed root, applies an octave multiplier and multiplies by an editable cents-derived ratio. Import the preset, open Patch Studio and select the WIRE19 node named node-maqam-pitch. Adjust the cents constant, register exponent or Boolean selection in the inspector. The pitch node is a numerical monitor without an oscillator route.

Three settings combinations and nine RPM values per combination produced **zero maximum Hz error** against the stock V7 root and pitch functions. The preset round-tripped natively. Quantized root selection, editable scales, candidate search, voice bundles, deterministic hash arithmetic and sample scheduling remain outside this composition.

[Operation matrix JSON](maqam-operations.json) · [Operation matrix CSV](maqam-operations.csv) · [Native pitch measurements](maqam-native-results.json)

## Reproduce

Run these commands in the research directory within the repository, with Chromium and Node with Playwright available. Set NODE_PATH for a separate Playwright installation and CHROMIUM_PATH when needed. The scripts use the adjacent Stage 07 and audit files. The interactive coverage page can run with a local server from an extracted package without the baseline checkout.

    node compile-phase3-coverage.cjs
    node coverage-browser.test.cjs
    node parameter-audit.cjs
    node maqam-operations.cjs
    node maqam-native.cjs
