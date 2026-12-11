# Stage 07 · Phase 4 graph overview

[Open Stage 07](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) · [Milestone 3 reference](https://github.com/QuantumEther/VerletDrift/tree/3cd3e5b9a2a578e69546cdbca041ac4191c406a7/research/apex-composition-lab/stage-07)

Open **Patch Studio → Graph overview** to search WIRE19 and Studio cables together. Filter by runtime, signal class, or **WIRE19 → Studio bridges**. Choose a destination under **Trace upstream to** to see the upstream branches, including fan-out and nested groups. Select a result to open the original cable inspector.

The route list is a read-only projection assembled when opened from the current graph stores. Each endpoint is namespaced by its owner. Route records retain their native id, target socket, runtime, signal class, muted state and saved adapter. Group paths come from Studio's current group memberships. The view uses the existing inspector when a result is selected, with a group breadcrumb where applicable. The upstream trace is structural and includes muted edges. It does not follow DSP internals or infer whether a given branch is currently sounding.

This phase exercises a shared view before deciding whether a new authoring or persistence format would be worthwhile. The existing preset formats, scalar scheduler, event dispatch and Web Audio graph remain in use. The overview runs no telemetry polling and does not add graph work to the audio or control loop. It intentionally lists authored nodes and connected host endpoints, rather than every available cockpit control.

## Trial and verification

The browser fixture contains a WIRE19 duration conversion, one cross-runtime bridge into a nested Studio group, and separate event and audio paths. The overview showed all five cables, isolated the bridge by domain, traced the single upstream note-trigger path to a sample, and opened the cross-runtime route in the right group. The full graph snapshot matched before and after search, tracing, revealing and dismissing the view. The fixture tests route discovery and inspection. The separate [authoring trial](AUTHORING-TRIAL.md) compares the optional connection panel with the existing canvas.

Run from Stage 07:

```sh
node build.mjs --check
node graph-overview.test.cjs
node authoring-trial.test.cjs
node inspector.test.cjs
node regressions.cjs
```
