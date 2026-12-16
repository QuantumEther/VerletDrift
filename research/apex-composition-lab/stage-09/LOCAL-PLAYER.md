# Play the driving instrument

**Already have the private ZIP?** Extract it to a new folder. Open **APEX-Private.html** in a current desktop browser and press **Start engine** once. Start with low device volume. Preparation takes several seconds. Wait for Running. If direct opening is restricted, run the launcher below.

**Have the public ZIP and the master library?** Extract the player ZIP outside any Git checkout, separately from the sound library. The supplied index.html has generated sounds. The following step makes your own self-contained private copy. Keep the player, projects and comparison files private.

## One-time preparation on macOS or Linux

Open Terminal in the extracted player folder. Use Python 3.10 or newer with its standard library including zlib. No pip packages are needed. Check that you have a few hundred MB of free disk space and a desktop Chromium browser with Web Audio, AudioWorklet, worker, MP3 and WAV support.

```sh
python3 --version
python3 -c 'import zlib, http.server, zipfile'
python3 private_drive.py "/path/to/your/master.zip"
```

You can drag the archive into Terminal after typing `python3 private_drive.py ` to insert its path. An extracted master folder works in place of the ZIP. Point at the parent containing the ElectroBayan and full D/G folders. The builder reads the manifests and audio directly. It never extracts or writes into your library. Missing or incompatible components stop the build. Replace a damaged file from your own original and repeat in a fresh output folder. To refresh later, keep the previous player and build into a new folder with `--out "/path/to/new-folder/APEX-Private.html"`. Copy launch.py beside it.

## Launch locally

```sh
python3 launch.py
```

Use the printed address if the browser does not open. Only the player is served at a randomly assigned local port. Keep Terminal open and use Ctrl+C to quit. The launcher prefers APEX-Private.html and otherwise serves index.html. Repeat only the launch command after moving the folder. No browser directory permission or online account is required. Closing the tab discards unsaved graph edits. Download the project before closing.

## Hear the difference

- The private engine label should say **VW · base.wav** and **R4 D** at idle. The two V16 labels should show 10 and 57. Generated demo or V14 identifies a different source.
- At idle listen to each hand with its **S** button. Return to mix in the footer. Raise the throttle slowly. At 2,940 RPM the Foundation folds down to 196 Hz while the Extension passes through 392 Hz.
- Hold **A**, press **1**, apply **W**, release **A** and shift with **2** once moving above 24 km/h. Lift to hear overrun. **S** on the keyboard brakes. **Esc** stops all.
- Choose **Change sound → Edit pitch, pressure & fill**. Move Harmonic ratio from 4 to 3. Pin a slider or click a cable and disconnect it. Undo to compare. Choose **Cockpit** to return to the main graph.
- Import additional folders via Library. Assign compatible prepared sustains under Change sound. External folder references must be relinked on a new session. Only the prepared driving collection travels inside the player.
- **Change sound → Restore original drive** stops the car and replaces the graph. Undo recovers the previous graph. **Open → Examples → Open road · M3.2** opens the earlier direct project.

The personal edition supplied to the owner also has the original two manual C1 presets. Building from the public ZIP and master alone keeps generated manual C1 sounds. Those pads are independent of the driven hands. Neither player starts a MIDI file.

## M4.1 road-speed relationships

While driving, click the ElectroBayan name and choose **Control existing → Road speed**. Add a second Bayan for an independent pitch line, or add a pitch offset to keep one coupled pair following both inputs. Open **What controls this sound?** to see live targets and jump to the editable cables. Use **Open → Examples** to try both arrangements with the current edition's recordings. See [M4.1 results](MILESTONE-4.1.md).
