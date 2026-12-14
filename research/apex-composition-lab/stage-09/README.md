# APEX 09 · Live drive and Sound Library

[Milestone 2 Sound Library operator guide](SOUND-LIBRARY.md)

Open **index.html** in a current desktop browser. This public build uses generated C1 reeds and the generated Stage I engine recording. Personal samples are excluded. The private download opens as **APEX-Stage09.html** and includes the two supplied C1 recordings. Start at a low volume.

If local files are blocked, run the following in the extracted folder or this source directory on macOS, Linux or Windows with Python 3 installed.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the local player](http://127.0.0.1:3000/) or [the private file](http://127.0.0.1:3000/APEX-Stage09.html). On Windows substitute `py -3` for `python3`. Use Control-C to close the loopback server. This requires no executable script permissions or network service. The browser needs Web Audio, gzip DecompressionStream and a secure context for file fingerprints. Localhost provides this even when a client blocks direct file navigation.

## Try it

1. **Play scale** starts Rast. A–K play individual degrees. Choose Hijaz or edit the cents in the inspector. Click Bayan to change the recording, read its root or load a local sample.
2. **Instruments → Live drive → Start engine** plays the original startup sequence. Wait for Running. Hold W and watch RPM select notes. The slider requests pedal position. Opening follows with the vehicle's normal lag. A disengages the clutch, S brakes, N selects neutral and 1–6 shift. Gear also offers reverse. Release keys or move focus away to lift. These keys take priority over pads in a vehicle patch.
3. Switch between **Engine**, **Bayan** and **Both**. On the top Map Range, lower High from 7,000 to 600 Hz and rev again. Select its short cable into Cutoff, disconnect it and listen with the local cutoff of 2,200 Hz. Reconnect by dragging Map Range's right socket to Cutoff. For a more obvious pitch change, select Bayan, set throttle to full with the slider and change High on the lower Map Range from 7 to 2. Undo and Redo stop transport, as in the original. Press Start engine to replay. Use the Mix card to balance the two branches. **Stop** ends both.
4. Choose **Recorded engine** while stopped to supply the original 92.107 second WAV. Duration and format are checked. The loader cannot authenticate the original recording. Unsupported lengths leave the working asset in place.
5. **Save → Download Stage 09 patch** writes JSON. Check your browser downloads. **Open** restores stopped. A local engine file travels as a name and SHA-256 reference. Relink it on a fresh machine. Choose the demo explicitly to change sources. New samples and banks are referenced by content identity. Earlier embedded local samples remain readable. See the Sound Library guide for relinking. Built-in reeds resolve in the receiving build. Keep the matching player with the patch.
6. **Bayan drive** retains the free faders and timed phrase. **Build → Start empty** starts another graph. Add Oscillator, drag Audio into space and choose Output. Add Engine RPM, then click its output and Pitch. Edit the inserted Map Range. Adding Recorded engine binds the whole patch's vehicle inputs to real telemetry and stops the previous transport.

## Build and verification

Run `python3 build.py` here in a full checkout. This creates the standalone public index.html with standard Python tools. To make a personal player from an extracted original, provide both `--recordings /path/to/APEX-Stage09` and `--out /private/folder/APEX-Stage09.html` outside the repository. Never commit that result. The public builder reads neither personal PCM nor test captures.

For tests use Python Playwright, NumPy and Chromium. Set CHROME to the executable if needed. The default tests serve index.html on loopback with a fresh Chromium profile and gesture-required autoplay. APEX_ENTRY can point to another standalone file. Use STAGE08_DIR for the full repository root. Set APEX_ORIGINAL to the unmodified prototype HTML. Screenshots, logs and measurements should stay outside the checkout.

```sh
export STAGE08_DIR="$(git rev-parse --show-toplevel)"
python3 tests.py
python3 extra.py
python3 drive_test.py
python3 transfer.py
python3 live_test.py
python3 bank_test.py
python3 bank_controls_test.py
python3 pitch_test.py
python3 reference.py
python3 migration_test.py
APEX_SCREEN_DIR=/tmp/apex-screens python3 visual.py
python3 sustain.py
```

[Migration ledger and results](MIGRATION.md)
