# Stage 07 · Phase 4 authoring trial

[Open Stage 07](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-07/) · [Graph overview guide](PHASE-4.md)

Open **Patch Studio → Graph overview → Connect ports**. Choose an output and an input, review the result, and select **Connect**. The panel identifies compatible unit adapters and warns when a single-input socket already has a cable. It keeps the overview open for batches of connections. Choose a cable in the overview to inspect it in the native editor.

The panel calls the existing WIRE19 or Studio validator and commits through that runtime's regular editor transaction. Intentional remapping stays in the canvas, where its range decisions are visible. Studio outputs still cannot drive WIRE19 inputs directly. The overview uses the existing preset formats and undo history.

## Comparison

The browser trial builds the same three patches through both interfaces. It starts each run with the needed nodes in place. Each path was repeated four times, with the order alternating. Native actions are two keyboard socket activations per cable. Overview actions include opening Graph overview and Connect ports, selecting two ports and pressing Connect per cable, then closing the overview. Elapsed times include browser automation and layout. They are fixture timings rather than a human usability study.

| Fixture | Native actions | Overview actions | Native median | Overview median |
| --- | ---: | ---: | ---: | ---: |
| Duration conversion | 2 | 6 | 340 ms | 1052 ms |
| Magnitude fan-out | 6 | 12 | 867 ms | 1712 ms |
| Hybrid control, event and audio | 8 | 15 | 1096 ms | 2146 ms |

The existing canvas performed better on these small, prepared patches. The overview still offers a searchable, group-aware route list and can connect by port name without locating both sockets on the canvas. The trial provides no evidence to justify replacing native authoring or switching the default preset format.

The comparison asserted equality of complete serialized WIRE19 and Studio graph payloads, including adapter metadata. It checked a duration of 0.25 seconds, a two-way fan-out of approximately 0.3 per branch, and an accepted trigger in the hybrid audio graph. It also tested invalid-socket rejection, duplicate detection, preview of replacing an occupied input, and a matching undo and redo. Automated playback checks use controlled fixtures rather than the original private banks.

[Machine-readable results](authoring-trial-results.json)

Run from Stage 07:

```sh
node build.mjs --check
node graph-overview.test.cjs
node authoring-trial.test.cjs
node inspector.test.cjs
node regressions.cjs
```
