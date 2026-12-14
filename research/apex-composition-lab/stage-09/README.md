# APEX 09 · M3 Cockpit

Open **index.html** in a current desktop browser. In a release ZIP extract the folder and open the uniquely named M3 HTML at its root. Start at a low volume. The public player opens in neutral with a generated recording passing straight to Output. A private player may carry personal audio. Keep it local.

## Drive and build

1. **Start engine** and wait for Running. Hold **A** to disengage the clutch, press **1**, apply **W** or drag the throttle up, then release **A**. Press **2** once moving above 24 km/h. Shifting cold at idle can stall the real simulation. **S** brakes, **N** selects neutral and **R** selects reverse. Set the slider for hands-free driving. Keyboard pedals release on key-up and when entering dialogs. A window blur releases all pedals.
2. **Instruments → RPM oscillator** adds a branch. In the Inspector change Map Range **High** from 740 to 370 Hz, press Enter and click its pin. **Instruments → Moving reeds** adds a speed-controlled stereo branch. **Mix** exposes actual source levels, mute and solo. Solo Recorded engine at level 1 for an unfiltered reference. Return to mix restores the routing.
3. **Instruments → Bayan** opens Play. Try pad 03 and change **Maqam → Tuning** from Rast to Hijaz. Z X C V B H J K L address the visible degrees. Choose the active tuning in Play when several are available. **Play scale** ends only its own preview. **Stop notes** silences musical sources. **Stop engine** stops the vehicle. **Stop all** or Esc stops both. Shift+Esc also stops both inside a dialog.
4. Double-click the Bayan to edit its sampler or low-pass filter. Pin Amplitude to keep it on the Cockpit. **Cockpit**, immediately beside APEX, returns to the parent patch. The instrument keeps playing. Use the chevron to collapse the patch, scroll to zoom, drag empty space to pan and use Fit to see the entire composition. Insertions focus the new branch when fitting every card would make it hard to edit.
5. **Build** adds a relationship. **Add node** adds individual parts. Drag between sockets or click them in sequence. Select a cable to inspect or disconnect. A measured input offers **Test this input** and **Return to Live**. Test drives that input only. For manual patches from earlier versions, look for Test on the source card.
6. Select a sound node and Shift-click connected nodes, then **Create instrument**. Pick a name, icon and exposed parameters. The parent displays the boundary sockets. **Save instrument** downloads an independent definition and places a copy in Instruments for this project. **Instruments → Load instrument** imports a saved copy. Vehicle inputs, Recorded engine and Output stay outside. Use one audible exit when saving. An upstream tuning and pads are copied with a reusable voice.
7. **Open → Examples** contains the historical patches, including filtered Live drive. Choose Add where available. Opening as a new project or choosing Empty patch requires confirmation. **Save → Download project** stores the complete graph, templates, controls and mixer. Use **Open → Open project** to restore stopped. Select the appropriate folders in Library, then start deliberately.

## Recordings

- While stopped, **Library → Load master folder** reads an extracted library. Expand **Engine recordings** and choose **Use** to assign a validated WAV. The stock player expects the original 92.107 s take within 0.25 s. A file with the right length can still be a different recording. Reopening checks SHA-256. Missing audio leaves the engine silent and driving available.
- Use **Add sample bank** for each additional instrument folder, including its note table. Banks accumulate. Tick **Large collections** before combining several large folders. That permits 384 MiB of sample buffers instead of the normal 256 MiB. Higher device rates or extra files can still exceed the limit. Check Import details after each scan.
- Choose **Use for new Bayan and Maqam instruments** or select an existing sampler or Bayan and **Choose bank**. For low registers try a C0 or C1 tonic. Notes and mapping lets you check the anchor and edit roots for this instance. Use One shot for finite strikes. Only suitable material receives prepared sustains. **Audition** previews a short excerpt without starting the vehicle.
- One session can combine several original folders without altering them. One rescan of a moved master relinks its contents. Select independent roots again in a fresh session. Projects store names, relative paths and fingerprints. Old embedded clips remain embedded. Treat these JSON files and **Download private inventory** as private. No upload or background directory access is required.

## Try the included composition

In the ZIP, open **examples/Second-gear.json**, then **Library → Load master folder → Example Library**. The project reopens with the engine muted, a 370 Hz upper mapping and a Hijaz Bayan. Use Mix to unmute the engine. **examples/Bayan-Instrument.json** is reusable. The repository equivalents are the generated WAV in Stage 01 and the five WAVs in [demo-bank](demo-bank). Select each folder separately if using the checkout.

If local files are blocked, run this from the extracted directory or this source directory.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the loopback directory](http://127.0.0.1:3000/) and choose the M3 HTML if necessary. Substitute `py -3` on Windows. Use Ctrl+C to stop the server. Keep the server bound to loopback.

[Architecture, measured results, limitations and repeatable tests](MILESTONE-3.md) · [Earlier sound library design](SOUND-LIBRARY.md) · [Earlier migration](MIGRATION.md)
