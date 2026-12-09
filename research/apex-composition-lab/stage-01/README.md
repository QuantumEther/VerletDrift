# APEX Composition Laboratory · Stage I

Open **index.html** in a desktop browser from this stage directory in a checkout. The viewer, PCM and plots work from disk. Select **Inspect reversal** in the 200 ms analytical capture. Change the recording to quiet analytical OBS, then quiet vehicle OBS. Choose pre-FX or final output for listening. Each time coordinate is relative to that recording's first captured PCM frame. Orange shading marks the measured stall. Click a plot to seek the audio. Source code and Python are only needed to repeat the acquisition or analysis. [Decision memorandum](decision.md)

If your browser blocks local file URLs, run the following in this stage directory and open **http://127.0.0.1:3000/index.html**. The managed Chromium here blocks file URLs by policy. The six recording choices, both WAV taps, zoom, trace selection and seeking were verified over loopback.

```bash
python3 -m http.server 3000 --bind 127.0.0.1
```

## Reproduce the experiment

Use a separate checkout of QuantumEther/VerletDrift with the local branch named `feature/electrobayan-v15-dg-r4` at `01b6bd620c78da735ec48677fe248c6ba5d5f83a`. The acquisition runner requires that exact branch and commit. The harness reads the checkout. Keep the output folder separate. The following commands assume Bash, Git, Node 24, Chromium, Python 3.12, NumPy, SciPy and Matplotlib. The recorded environment used Node 24.22.3, Playwright 1.58.2, Chromium 156.0.8078.79, NumPy 2.3.5, SciPy 1.17.0 and Matplotlib 3.10.8. Browser and decoder versions can change the prepared PCM. Preserve each environment's evidence separately.

Starting in this stage directory, create a new run folder beside it. The command copies the harness and its recipe. Existing evidence remains available for comparison.

```bash
export APEX_REPO=/absolute/path/to/VerletDrift
mkdir ../apex-stage-I-repeat
cp *.cjs *.py *.sh *.js *.html corpus.json ../apex-stage-I-repeat/
cd ../apex-stage-I-repeat
mkdir -p fixture runs diagnostics
chmod +x *.sh
# If needed, install the checkout's locked Node dependencies in that checkout
npm ci --prefix "$APEX_REPO"
# If your Chromium executable is elsewhere, set CHROMIUM_BIN to its absolute path
python3 fixture.py
./regress.sh > diagnostics/status.txt
for i in 1 2 3; do node run.cjs "g1-$i" REF vehicle 0 || break; done
python3 g1.py
node run.cjs coverage REF vehicle 0
```

G1 requires separate successful runs, stable bank and settings digests, and nonempty pre-FX and final PCM. The runner rejects an existing run ID. To reproduce E01 from a passing local G1, use the following commands. The fault runner checks the paired comparisons after each condition and exits nonzero on a stop.

```bash
for kind in vehicle analytical; do
  node run.cjs "quiet-$kind-ref" REF "$kind" 0 || break
  node run.cjs "quiet-$kind-obs" OBS "$kind" 0 || break
done
./faults.sh > faults.log 2>&1
# Analysis and packaging of the data already acquired also work after a stop
python3 analyze.py
python3 plot.py
node identity.cjs
```

The shipped experiment stopped after the analytical 200 ms pair. `plot.py` renders its three-panel comparison from those available takes. A reproduction that stops sooner can still use `analyze.py` and the run selector. The captured G1 baseline predates the addition of short clock-calibration windows for E01. The distributed acquisition harness includes those windows. The browser selects an ephemeral IPv4 loopback port and serves only verified source files. Unavailable assets return 404. Each trial closes its browser and server. The lab can be removed as an independent directory.

## Evidence and units

The fixture and recordings are generated laboratory signals. The published runs include the scored repeats, import coverage and both reference and observed timing trials. Early harness pilots and the duplicate ZIP were kept out of the public stage. [Complete file inventory](../INVENTORY.tsv)

| File | What it contains |
|---|---|
| `identity.json`, `observer.diff` | Local Git identity, source/renderer hashes, helper and harness provenance, exact response edits. |
| `corpus.json`, `fixture.py`, `fixture-id.json`, `fixture/base.wav` | Generation recipe, RPM knots, deterministic input and replay, gate settings. |
| `g1.json`, `runs/g1-*/lifecycle*.wav` | Three reference baselines plus startup-through-shutdown stereo float PCM, with the ring-frame interval in lifecycle.json. |
| `runs/*/manifest.json`, `settings.json`, `prepared.json` | Actual backend and gate, before/active/after state, sources, capture environment, cleanup, graph, settings and per-anchor identities. |
| `runs/*/replay.json` | Initial/final simulation state, intended input, dispatch and return, accepted key/gear state, rAF samples, fault intervals and clock brackets. Each bracket is [host before ms, context seconds, host after ms]. Each common frame is [rAF ms, host ms, audio s, simulation s, RPM, gear, throttle]. Analytical targets store [actual host ms, RPM, nominal deadline ms]. |
| `runs/*/capture.json` and WAVs | Stock RETRO ring metadata, slots, events, rate in manifest, absolute start and exclusive end, SHA-256, stereo IEEE float32 PCM. Mono taps are speaker-upmixed. The taps overlap. |
| `runs/*/observation.json` | Bounded raw OBS acquisition. Renderer frames and host time units are described below. |
| `runs/*/blocks.csv` | Every observed render quantum, first use, receipt, sequence, source and send timestamps, smoothed RPM, unwrapped phase and age bounds. An empty age indicates unavailable calibration. |
| `comparison.json` | Per-condition statistics, clock fits and bounds, levels and spectra, first-use frames, overwritten IDs, paired checks and losses. `series.js` contains offline plot data. |
| `diagnostics/`, `runs/coverage/` | Original diagnostic stdout/stderr and a live loader/recovery run. |

### OBS row dictionary

- Producer rows contain snapshot ID, completion host ms, rAF timestamp ms, simulation seconds, unclamped and accepted frame seconds, substeps, physical RPM, eligibility (0/1), throttle and net engine torque. Capture is at the stock post-step mix decision for running frames.
- Send rows contain mix ID, originating physical snapshot ID (zero for the analytical stratum), entry host ms, target RPM, cut, weight count, simulation seconds, physical RPM, prepared bank size and immediately-before-post host ms. Matching weight rows give anchor IDs and weights. Each run has one fixed bank generation.
- Receipt rows contain sequence, currentFrame, currentTime seconds and received target RPM. These timestamps are render-quantum labels.
- Block rows contain first frame, frame count, current sequence, target RPM, initial smoothed RPM, initial unwrapped cycles, context seconds, active voice count, final smoothed RPM, final unwrapped cycles, first output sample and last output sample. Sequence zero denotes the pre-observation boundary. The stereo pre-FX capture independently verifies the output samples.
- The observer reserves 2,048 producer rows, 1,024 sends, 1,024 receipts and 4,096 render blocks. The render buffer alone holds almost 12 seconds at this device rate. A single bounded result message and an arm acknowledgment cross the port in addition to existing stock traffic. Full rows are exported after acquisition. The target sequence rides on the pre-existing mix message. Stock real-time telemetry remains enabled in both modes.
- Window spectra use channel one, a 120 ms Hann window, 25 ms hop and four-times zero-padding. `bandsDb` stores 20–60, 60–120, 120–500 and 500–4000 Hz power bands. Levels, peak, sample-step and absolute onset accompany the spectra. Positive-going cycle frequency is separately calculated from interpolated zero crossings for the single-anchor analytical signal.

The retained raw data can be reanalyzed without opening the instrument or changing its code. No public URL or sound library account is required to inspect the supplied recordings.
