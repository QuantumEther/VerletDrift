# Stage 09 M4.2.1 · Connection and editor reliability

The opt-in entry stays at [m42/index.html](m42/index.html). The starting SHA was `734f9b4276e0835928556980ac19613bb8cf1118`. The baseline prototype HTML blob was `ba378b5191a2a08d4f8b227e7d21cfcccd2cc6de`. The normal M4.1 HTML regenerates byte for byte.

## Changes you can try

- In **Six-node Bayan**, drag Pitch constant to the canvas or click a Folded or Unfolded socket. The menu lists candidates that compile in the current patch. One Undo reverses creation, the cable and any inserted mapping together. Cancelling leaves the patch alone. An incompatible edit never installs its candidate graph.
- A Map Range only emits declared numeric types. To drive a sampler Strike input from a pedal, feed **Rate of change → Threshold → Strike**. A Gate comes from a Boolean producer. A bank socket needs the sample-bank reference.
- **Duplicate with connections** shares the incoming controllers and copies the internal processing and voice state independently. **Duplicate independently** uses the local defaults. Export retains its portable-instrument behavior. Open **Two Bayans · shared controllers** for an editable example.
- The Bank inspector reads the same resolution as playback. It reports the active collection, profile, anchor count and local or cable origin. The playback row separates requested pitch, selected anchor, playback target and rate limitation. Group publishing shows the member ID alongside its title.
- **Arrange** measures displayed cards and leaves the selected card at editable zoom. **Fit** still shows the whole graph. **Edit at 100%** and Find node return to the sockets.
- Use `python3 launch.py` from the extracted folder on macOS or Linux. It serves the adjacent player over loopback. The app identifies worklet-module errors separately from recording errors. The V16 builder accepts either an extracted library or the archive. Keep the personal player and saved personal patches local.

## Reproduce the QA

From Stage 09 in a full checkout, run `python3 build.py --prototype` and `python3 m42/qa421.py --out ./qa-results` using Chromium and Python Playwright. The runner writes a Markdown report, summary JSON and compatibility matrix. `--extended` also runs the prior editor suite, the cycle check and the sustained worklet test. Use `APEX_ENTRY` to select a prepared private copy. For a baseline matrix, set it to an archived M4.2 HTML and pass `--baseline`. The matrix includes explicit Map variants and counts invalid singleton fixtures independently. Menu validation and execution use the same candidate builder.

### Evidence and limits

- Before, the tested RPM drag changed 23 nodes and 27 cables to 24 and 28 using two history entries. Undo left the new node detached. A rejected cents edit added another node and cleared history state. After, the visible drag uses one entry, and 150 deliberate rejections preserve graph, name, history, Redo and rack objects. The capacity test permits room for a requested node but rejects a two-node proposal without installing it. Rejection tests cover invalid imported signal types.
- Before, Map Range compiled as Audio, Gate, Roots and Trigger. After, the compiler rejects those paths. The explicit-event test counts two actual sampler starts across rearmed threshold crossings and none from holding the signal high. Automatic numerical conversions independently pass endpoint and midpoint checks.
- Old menu fixture counts were 486 direct, 112 adapted and 873 rejected among offered pairs. New fixtures across all declared outputs and inputs yield 483 direct, 118 adapted, 599 requiring explicit mapping, 1,099 incompatible and one invalid singleton fixture. The app enables only compiled direct and adapted candidates. These are fixture counts and do not estimate user failure rates.
- The core Chromium suite also checks physical drag, keyboard Undo, duplicate routing while running, group layouts and overview recovery. Tests cover four desktop viewport sizes across the six-node, factory, two-instrument and third-register examples. Some historical corrupt-project recovery, cancellation permutations, live Start/Stop timing permutations and near-capacity layouts are not exhaustively replayed.
- The existing editor suite passed production pitch/weight checks, modular construction, saved copies, independent voices, published outputs, legacy import and driving. The supplied 154 and 41 reference cases are rerun from outside Git.
- The private sustained run rendered 123.00 s in 124.64 s across 25 edits at 98.69% coverage. It counted no absent, repeated or silent blocks and no independent sample-counter errors or clipping. It sampled up to two active and three retiring reeds. The unchanged strict timestamp assertion failed with 512 frames of absolute timestamp error. Physical listening and speaker continuity are unverified. The worklet timestamp and independent counter give different evidence. Keep both in the host-isolation investigation.

### Observations for M4.3

The output-port registry still has a specific declaration for Octave fold. The numeric capability policy now constrains inference, but broader signal descriptors and runtime values still come from several places. Explicit group outputs can publish control and resource sockets with one member binding per socket. Absolute slip could become a unit-preserving arithmetic operator after the contracts are unified. Legacy coupling still retains its implicit bank reference for old imports. Coherent engine phase, prepared textures, anchor choice and voice retirement belong to specialist DSP. Checked integration anchors keep this change isolated. Promote the necessary build hooks to shared interfaces before extending this overlay substantially.
