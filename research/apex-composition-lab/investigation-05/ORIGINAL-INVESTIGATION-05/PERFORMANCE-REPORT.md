# Performance and scaling

Environment is Chromium 156 headless on Debian 13. Raw samples are in EVIDENCE/graph.json and state.json. Timings are local elapsed wall time and reflect the browser's timer resolution and load. No desktop or audio hardware latency claim is made.

| DAG shape | Nodes / links | Operation | Observed time |
| --- | ---: | --- | ---: |
| Series | 10 / 9 | Compile, 60 samples | p50 approximately 0 ms at this resolution |
| Series | 25 / 24 | Compile, 60 samples | p50 0.1 ms |
| Series | 50 / 49 | Compile, 60 samples | p50 0.1 ms |
| Series | 96 / 95 | Compile, 60 samples | p50 0.2 ms |
| Series | 97 / 96 | Compile | Rejected at graph-size limit |
| Duplicate shared ancestry, 6 stages | 9 / 14 | Install, four samples | 14–38 ms |
| Duplicate shared ancestry, 8 stages | 11 / 18 | Install, four samples | 61–132 ms |
| Duplicate shared ancestry, 9 stages | 12 / 20 | Install, four samples | 252–450 ms |

Series fixtures consist of disconnected-from-master Gain nodes. The installation fixture is a valid reconvergent cents-control DAG followed by a Transpose and a stateful Note tracking node. It times installGraph after compilation, including state preservation and rendering with playback off. The signature routine recursively serializes the ancestry separately per incoming edge and serializes the returned string in its parent. Shared paths duplicate work and escaping compounds growth. This is a separate bottleneck from topological compilation. An initial higher-depth batch was terminated while waiting and yields no completed measurement. Do not extrapolate precise latency from it.

A routing/frame/CPU/heap sweep under interactive audio, multiple groups and long-duration use remains open. Address graph installation cost before increasing the hard cap. Compare independent and reconvergent DAGs with equal node counts and track compile, state reconciliation, rendering and routing separately.

## Independent profiling and isolated routing

An instrumented response added timestamps around the temporal state loop without modifying the checkout. Two clean browser sessions, six installs each at nine layers, returned p50 install times of 233.0 ms and 225.7 ms. The state reconciliation subsection accounted for p50 220.7 ms and 212.0 ms respectively. Worst observed install was 539.8 ms. Full samples are in EVIDENCE/profile.json.

The independent solver test exercised 212 routes across 10-, 25-, 50-, 80- and 96-card layouts. No output endpoints deviated by more than 0.05 geometry units, and no sampled route intersected a card other than its own endpoints. A waypoint inside a newly placed obstacle became suspended. Per-route median elapsed time ranged from 0.4 to 1.5 ms, and the maximum was 5.1 ms in that synthetic sweep. It excludes DOM measurement, SVG update, interactive motion and audio load. EVIDENCE/routing.json preserves the families and samples.
