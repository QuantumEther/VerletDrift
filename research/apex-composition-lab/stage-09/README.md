# APEX 09 · M4.0 ElectroBayan

[Open M4.4 Smart Cable Groups](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-09/m42/) or read the [instrument guide](MILESTONE-4.4.md) and [cable routing guide](MILESTONE-4.3.1.md).

[Open M4.5](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-09/m42/) and read the [M4.5 guide](MILESTONE-4.5.md).

Open **index.html** for the generated demonstration or **APEX-Private.html** for a prepared personal drive. Start at low volume. Click **Start engine** once. When Running appears, hold **A**, press **1**, apply **W**, release **A** and shift with **2** above 24 km/h.

[Local setup and driving guide](LOCAL-PLAYER.md) · [M4.0 implementation and measurements](MILESTONE-4.0.md)

The private player uses the VW D/G renderer and both V16 registers. GitHub and Pages contain generated media only. Use the S buttons in the sound strip to isolate each hand. Change sound opens bank selection, controls and undoable drive restore. Double-click ElectroBayan to see the complete coupling. **Open → Examples → Open road · M3.2** restores the earlier two-node starting point for the workflows below.

## Control a Bayan you already have

1. From a clean launch, open **Library → Add sample bank**, or choose **Load included demo bank**. Click **Audition** to hear a sample. **Create Bayan with this bank** assigns the selected bank and opens playable pads in one undoable edit.
2. In the instrument Inspector, set **Instance name** to **Bass Bayan**. Start the engine and add another instrument if you want a comparison. To assign a bank to an existing sampler, select its named target in Library and click **Use in**. The preference checkbox applies to future instruments only.
3. While the Bayan sounds, open **Build → Control existing**. Select **Bass Bayan · Level**, choose **Throttle**, and click **Connect to existing**. The map defaults to a multiplier of 0.25–1. The existing Level slider remains your trim. Cutoff accepts a cable too. Its local value returns when you disconnect.
4. Select the Map Range. Check its incoming value, units, endpoints and saturation. Select a named cable under **Destinations** to inspect or disconnect it. **Fit to source** updates the input bounds. Edited or older saved bounds stay in place when you reconnect. Signed rate maps show what rest produces. Choose press only, release only or magnitude as needed.
5. Save the project. In a new session open it and use **Library → Add sample bank** to relink your recordings. A moved folder works if its recording contents match. Mix shows which sources are muted, missing, stopped or waiting. To add a separate sound from a recipe, choose **Build → Add new branch**.

## Try two manuals

Choose **Open → Examples → Two manuals** or use the JSON file in the ZIP. The file uses the current edition’s built-in reeds and a generated demo engine. Press **C** to play the two Bayans together. Start engine and shift as described below to hear Moving reeds. In Mix, click the instrument name to focus it. Use S to hear the processed exit. Turn the Right hand cutoff up from its deliberately dark setting. **Return to mix** brings back the complete patch.

For the original engine in the private edition, start from the opening patch. The separate **My instruments** files in the personal ZIP refer to local banks. In Library enable **Large collections**, load the master and add the two extra extracted folders separately. Then use **Instruments → Load instrument** for each desired file. Keep this ZIP local. A finite recording can end even in sustain mode if a safe loop is unavailable. Try the low instrument’s first pad for a prepared sustain.

## Compose without losing your place

* Click **Instruments → Bayan** twice. Each has a separate numbered name. Select a card, edit **Instance name** and press Enter. Pin Level on both. **Save instrument** takes a snapshot. Renaming a live copy leaves the original definition alone.
* Play shows only manual tunings that reach an audible type of voice on a path to Output. Use the destination menu to switch. To share a tuning select the second instrument and choose the first under **Pad routing**. Undo separates them. **No pad route** means you need to connect Maqam to a voice’s Pitch and that voice to Output.
* **Mix → S** taps the complete instrument before external mixers and shared effects. Lower master first. For a raw comparison, **Edit inside → Audition raw** on a sampler. Choose a processor and **Monitor node** to hear just that stage. S on Recorded engine is the direct reference. M mutes a source. Library Audition is a separate short excerpt.
* **Fit** switches to an overview when the complete graph would be hard to read. Focus any card with a click or use Find node. Drag the empty canvas to pan, scroll to zoom and use Fit again to jump elsewhere. For RPM oscillator, the initial Inspector edits Map Range. The instrument button above the controls jumps to the oscillator.
* Select the instrument card and scroll to **Remove instrument**. Its pins and exclusive automatic support disappear. Shared controls and adjusted mixers stay. Choose **Keep as independent node** on an automatic component before removal to retain it as a draft. Undo and Redo operate on the entire edit. **Ungroup** instead keeps the members. Manually disconnecting an input can leave an intentionally detached branch.

## Drive and build

1. **Start engine** and wait for Running. Hold **A** to disengage the clutch, press **1**, apply **W** or drag the throttle up, then release **A**. Press **2** once moving above 24 km/h. Shifting cold at idle can stall the real simulation. **S** brakes, **N** selects neutral and **R** selects reverse. Set the slider for hands-free driving. Keyboard pedals release on key-up and when entering dialogs. A window blur releases all pedals.
2. **Instruments → RPM oscillator** adds a branch. In the Inspector change Map Range **High** from 740 to 370 Hz, press Enter and click its pin. **Instruments → Moving reeds** adds a speed-controlled stereo branch. **Mix** exposes actual source levels, mute and solo. Solo Recorded engine at level 1 for an unfiltered reference. Return to mix restores the routing.
3. **Instruments → Bayan** opens Play. Try pad 03 and change **Maqam → Tuning** from Rast to Hijaz. Z X C V B H J K L address the visible degrees. Choose the active tuning in Play when several are available. **Play scale** ends only its own preview. **Stop notes** silences musical sources. **Stop engine** stops the vehicle. **Stop all** or Esc stops both. Shift+Esc also stops both inside a dialog.
4. Double-click the Bayan to edit its sampler or low-pass filter. Pin Amplitude to keep it on the Cockpit. **Cockpit**, immediately beside APEX, returns to the parent patch. The instrument keeps playing. Use the chevron to collapse the patch, scroll to zoom, drag empty space to pan and use Fit to see the entire composition. Insertions focus the new branch when fitting every card would make it hard to edit.
5. **Build → Control existing** adds a relationship to a sampler Level or low-pass Cutoff. **Add new branch** creates a separate sound. **Add node** adds individual parts. Drag between sockets or click them in sequence. Select a cable to inspect or disconnect. A measured input offers **Test this input** and **Return to Live**. Test drives that input only. For manual patches from earlier versions, look for Test on the source card.
6. Select a sound node and Shift-click connected nodes, then **Create instrument**. Pick a name, icon and exposed parameters. The parent displays the boundary sockets. **Save instrument** downloads an independent definition and places a copy in Instruments for this project. **Instruments → Load instrument** imports a saved copy. Vehicle inputs, Recorded engine and Output stay outside. Use one audible exit when saving. An upstream tuning and pads are copied with a reusable voice.
7. **Open → Examples** contains the historical patches, including filtered Live drive. Choose Add where available. Opening as a new project or choosing Empty patch requires confirmation. **Save → Download project** stores the complete graph, templates, controls and mixer. Use **Open → Open project** to restore stopped. Select the appropriate folders in Library, then start deliberately.

## Recordings

- While stopped, **Library → Load master folder** reads an extracted library. In **Engine recordings**, choose **Use** to assign a validated WAV. The stock player expects the original 92.107 s take within 0.25 s. A file with the right length can still be a different recording. Reopening checks SHA-256. Missing audio leaves the engine silent and driving available.
- Use **Add sample bank** for each additional instrument folder, including its note table. Banks accumulate. Tick **Large collections** before combining several large folders. That permits 384 MiB of sample buffers instead of the normal 256 MiB. Higher device rates or extra files can still exceed the limit. Check Import details after each scan.
- Choose **Use for new Bayan and Maqam instruments** or select an existing sampler or Bayan and **Choose bank**. For low registers try a C0 or C1 tonic. Notes and mapping lets you check the anchor and edit roots for this instance. Use One shot for finite strikes. Only suitable material receives prepared sustains. **Audition** previews a short excerpt without starting the vehicle.
- One session can combine several original folders without altering them. One rescan of a moved master relinks its contents. Select independent roots again in a fresh session. Projects store names, relative paths and fingerprints. Old embedded clips remain embedded. Treat these JSON files and **Download private inventory** as private. No upload or background directory access is required.

## Try the included composition

Choose **Open → Examples → Second gear**, then **Library → Load included demo bank**. Its saved engine file matches the embedded demo by SHA-256 and plays from that copy. The included folder in the ZIP can also be imported. The project reopens with the engine muted, a 370 Hz upper mapping and a Hijaz Bayan. Use Mix to unmute the engine. **examples/Bayan-Instrument.json** is reusable. The repository equivalents are the generated WAV in Stage 01 and the five WAVs in [demo-bank](demo-bank). Select each folder separately if using the checkout.

If local files are blocked, run this from the extracted directory or this source directory.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the loopback directory](http://127.0.0.1:3000/) and choose the player HTML if necessary. Substitute `py -3` on Windows. Use Ctrl+C to stop the server. Keep the server bound to loopback.

[M3.2 verification](MILESTONE-3.2.md) · [M3.1 verification](MILESTONE-3.1.md) · [Instrument architecture](INSTRUMENTS.md) · [M4 proposal](M4-ELECTROBAYAN.md) · [M3 reference](MILESTONE-3.md) · [Earlier sound library design](SOUND-LIBRARY.md) · [Earlier migration](MIGRATION.md)

## M4.1 musical relationships

Choose the ElectroBayan in the Cockpit, then **Control existing → Road speed**. Add an independent road voice, replace the pitch source or add a cents offset to the existing RPM drive. See the editable examples, [M4.1 report](MILESTONE-4.1.md) and [private player instructions](LOCAL-PLAYER.md).
