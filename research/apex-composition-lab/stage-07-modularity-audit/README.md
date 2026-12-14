# APEX Stage 07 modular architecture and legacy audit

Open [index.html](index.html) for the interactive report. Start in **Coverage** to see what additional node families could unlock. Open **Laboratory** to inspect native WIRE19 trials and the isolated Maqam experiment. **Decisions** keeps your personal recommendations and notes in this browser. Export JSON or CSV before moving to another browser or device.

Extract the complete ZIP for local review. If your browser blocks local HTML, run `python3 -m http.server 3972 --bind 127.0.0.1` from the extracted folder and open http://127.0.0.1:3972/. The app uses classic local scripts and bundled measurements, reference screenshots and generated WAV fixtures. Source links need a network connection. Regenerating baseline probes requires a full checkout of QuantumEther/VerletDrift.

## Executive summary

APEX already supports independent composition of some control and audio relationships. WIRE19 can reconstruct normalized scalar shaping around exposed destinations. Studio can construct instruments using existing audio, event and spectral processors. The current boundary prevents a single empty graph from rebuilding most of the host. Pedal arbitration, transport, recording readiness, sustained voice allocation, sample-phase rendering and physics are host services. Fixed mappings within those services can become reusable graph logic as typed inputs and outputs become available.

The Maqam study is the strongest decomposition result. V6 and V7 encode different musical behaviour. The experimental composition separates tables, pitch conversion, selection, gain normalization and state. Controlled testing reached exact agreement at instrument control outputs and deterministic sine PCM for the sampled cases. This supports moving pitch rules into data and composition after persistence and authoring work. V2 sample register selection, real voice scheduling, Phase Field and downstream spatial audio have separate dependencies.

The key compatibility issue is ownership. A base slider can differ from a live WIRE19 value and the final AudioParam. One observed case using Master volume only as a graph source left its audible gain one edit behind. A separate case restored custom Maqam text while resetting the active scale to a factory value. Mappings can move to graphs safely only when read, write, restore and target application use the same contract.

### Evidence and scope

- The census contains 1,052 records, 33 more than Proposal D. Of those additions, 25 are newly indexed mounted IDs and eight are implicit behaviours. A mounted control can be hidden or inactive. Family traces and per-control verification are reported separately.
- The 64-row behaviour inventory assigns A/B/C/D/E/F/G/U independently of interface placement. Most entries are partial, require additional generic capabilities or retain specialized DSP. A source equivalence and a numeric or controlled PCM comparison have different confidence.
- The placement recommendations identify 128 records for potential exposed group parameters and 41 optional Main controls. These are candidates from the inventory, with no implication that 169 distinct current panels can be removed. Default recommendations retain transport, active parameter state, instrument identity, graph essentials and acoustic monitoring. Optional promotion can reduce permanent controls without changing the underlying function. Removal requires a verified migrated factory graph and a restoration path.
- Tests use generated signals, deterministic timing where practical, and explicitly bypassed feature calculations. Hardware scheduling, private recording stacks, historical preset permutations and several conditional surfaces remain unverified. The census is not proof of exhaustiveness.
- There is no measured percentage of production lines, panels, CPU or historical presets that can be retired. The coverage simulator counts combinations against its own stated denominator.

## Repository baseline

| Item | Verified baseline |
|---|---|
| Repository | QuantumEther/VerletDrift |
| Published reference branch | `feature/apex-stage07-sound-library` at `1006137db33cfe8f8b694c0972a69c9e77cccd0a` before this audit |
| Stage 07 application source | `bffbe3e62a6d84659c66e8edb4e24cf2c9a79e9c` |
| Development branch also inspected | `feature/electrobayan-v15-dg-r4` at `30f9742d4d722618562243569cb4027b21a12a96` |
| Runtime entry | `research/apex-composition-lab/stage-07/index.html` |
| Previous investigations | Stage 07 milestones 1–3, Phase 4, typed derivative and Sound Library, UI research and Proposal D |

The deployed source and Proposal D use the same Stage 07 tree, Git tree `e2c41a3cf5b3ac4fe85e61f43715faf1d6f51b49`. The earlier development branch contains the typed Rate of Change implementation. The inspected diff from it contains six later Sound Library files and documentation changes, including readiness, loading and regression checks. The research is based on the deployed tree.

## Read or reproduce

- [Control inventory and browser probe](controls.md), [CSV](controls.csv), [JSON](controls.json).
- [Behaviour reconstruction inventory](behaviors.md), [CSV](behaviors.csv), [JSON](behaviors.json).
- [Existing operators and missing node proposals](nodes.md), [CSV](nodes.csv), [parameter sockets](node-targets.csv).
- [Parameter ownership and conflicts](conflicts.md), [CSV](conflicts.csv).
- [Maqam case study](maqam.md), [interactive lab](maqam.html), [measurements](maqam-results.json).
- [Native graph reconstruction trials](recon.md), [interactive lab](recon.html).
- [Verification summary](verification.md).
- [Coverage projection](coverage.json), [capability specifications](capabilities.csv), [roadmap](architecture.md).

For the research UI test, serve the repository root at http://127.0.0.1:3972/. From the audit directory use Node.js with Playwright 1.58.2 and set `CHROMIUM_PATH` when needed. Run `node audit-check.cjs`. Override `AUDIT_URL` to check a different serving path. The individual studies document their own tests and the provenance of generated source and fixtures. Run `node compile-coverage.cjs` after modifying the behaviour or capability definitions.
