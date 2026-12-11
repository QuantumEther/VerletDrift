# APEX Composition Laboratory

The laboratory records reproducible experiments on APEX ElectroBayan's audio and composition behavior. Each stage pairs an engineering decision with the code, inputs and evidence needed to review it independently.

| Stage | Experiments | Evidence and outcome |
| --- | --- | --- |
| [Stage I](stage-01/README.md) | E00 fixture and live z1 startup verification. E01 observation of shared-cycle AudioWorklet RPM delivery. | The fixture passed G1. The 200 ms analytical stall exposed a held target and an acoustic consequence. The paired observer cost reached the stop condition. [Decision memorandum](stage-01/decision.md) · [Synchronized plots](stage-01/overview.png) · [File inventory](INVENTORY.tsv) |
| [Stage II](stage-02/README.md) | E03 interactive event-based acoustic composition. | Editable event, modulation, sample and resonator patches in the isolated z1 cockpit. [Launch Stage II](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-02/) |
| [Stage III](stage-03/README.md) | Unified control, event and audio patching. | One z1 canvas with obstacle-aware routing, sustained modulation, audio processing and local sample banks. [Launch Patch Studio](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-03/) |
| [Stage IV](stage-04/README.md) | Acoustic Construction Studio. | Play and process verified engine taps, author nested instruments and audition individual branches. [Launch Stage IV](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-04/) |
| [Stage V](stage-05/README.md) | Instrument Studio, measured cable motion and connection editing. | Play six editable instruments, inspect live direction and activity, and replace single-input cables atomically. [Launch Stage V](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-05/) |
| [Stage VI.3](stage-06/README.md) | Unified Bayan, rail and bell mechanisms with recording-derived modes and configurable feed-forward coupling. | Play six editable mechanism scenes, inspect resonant coupling and benchmark configurable polyphony on your hardware. [Launch Stage VI.3](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-06/) |
| [Stage VII](stage-07/README.md) | Shared quantity metadata and an advisory cable inspector across the two graph runtimes. | Inspect current values, compatibility and candidate routes. [Launch Stage VII](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) |

The Stage I viewer shows synchronized traces and plays the two captured audio taps. Open `stage-01/index.html` from a checkout or use the published viewer.

## Adding stages

Use this parent directory on `feature/electrobayan-v15-dg-r4`. Give each later experiment stage its own numbered directory such as `stage-02/`. Record the pinned production reference, fixture provenance, scope, acceptance criteria, results and decision in that stage's README and evidence. Keep measurements and recordings individually accessible and publish only material suitable for a public repository.
