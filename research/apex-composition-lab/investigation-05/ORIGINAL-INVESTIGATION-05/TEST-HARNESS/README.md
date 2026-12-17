# Reproduce Investigation 05

Use the Git repository at 3b7a7abeda45cc0736f001659c142f5f2c1eae36. Serve a git archive of research/apex-composition-lab over HTTP. The default origin in common.mjs points to the pinned m42 application on port 3905. Set APEX_URL for a different loopback server and CHROMIUM for a different installed Chromium. Baseline Chromium was 156.0.8078.79 on Debian 13. The existing environment's lockfile installed Playwright under /workspace/.verlet-linux. On another host install Playwright as a separate test dependency and use PLAYWRIGHT_MODULE to point to its index.mjs.

Run from the package root. The scripts write named evidence into EVIDENCE and some write project fixtures into EXAMPLE-PROJECTS. Copy the package first to preserve the original measurements. A run produces new screenshots and timings.

1. Run blackbox.mjs for visible first-use screens.
2. Run graph.mjs for catalog, candidate transactions, mathematical probes and compiler timing.
3. Run state.mjs with a wall-clock timeout, e.g. timeout 35s node TEST-HARNESS/state.mjs. Its dense acyclic fixture is intentionally capped at nine repeated fan-in stages.
4. Run construction.mjs and extended.mjs to author and save projects through visible controls, and runtime.mjs to reopen the extended project and exercise playback.
5. Run groups.mjs for two clean sessions and verify.mjs for two controlled import variants.

No harness changes deployed code. Construction and navigation use the normal controls, including keyboard activation for sockets and local file selection for imports. Read-only browser evaluations inspect model and meter state. graph.mjs and state.mjs also call private implementation functions with synthetic graphs in disposable pages. These are white-box tests. They do not measure drag/drop, Web Audio block latency or human usability. Avoid running multiple Chromium benchmarks simultaneously if comparing timing across hosts.

Additional investigations:

- math.mjs runs precise reference vectors. compat-ui.mjs verifies representative direct, adapted, explicit-map and invalid UI connections.
- history.mjs exercises actual controller replacement and routing locks.
- rebuild.mjs makes the default signal flow from empty. rebuild-reopen.mjs measures the saved graph with the engine running.
- advanced.mjs adds shared expression, speed-dependent interval and stereo control to the already authored three-register project.
- audio.mjs reads existing node and master analyser buffers and estimates correlation lag. bypass.mjs verifies missing-pitch takeover, silence and restoration.
- synthetic.py generates the two WAVs. resources.mjs imports, assigns, saves, opens in a fresh context and relinks them.
- routing.mjs exercises the production solver in isolation. profile.mjs makes a one-response copy with timestamps separating state reconciliation from remaining install time.
- findings.py and report.py regenerate the structured register and standalone report after evidence generation.
