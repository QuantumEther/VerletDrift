# APEX VI.3 · Acoustic mechanisms and performance

[Open Stage VI](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-06/)

## Performance and hardware testing

Open **Performance** in the Studio. Balanced is the initial budget. Conservative and Extended are starting points for tuning. Individual limits and the decoded PCM budget persist in this browser. The existing per-node voice controls for sample nodes also apply. Increases allow more audio work and memory use, so use the benchmark and a familiar score to find a setting for your output device.

The Performance panel shows separate pool occupancy, releasing sources, independent and persistent modes, decoded PCM referenced by the Studio, worker activity, frame p95, and p95 for the graph’s timed audio-control pass. Rejected events count blocked intents, partial events count requests that started some sources, and deferred mechanical starts have a separate counter. Genuine harmonic incompatibility has its own diagnostic. The PCM estimate counts unique buffers visible to the Studio and excludes browser internals and unreferenced production buffers.

**Open hardware benchmark** starts an isolated, muted test. Choose a workload, a device-supported sample rate and one source count or the 96–2,048 sweep. Run foreground on the same output device for each comparison. Export JSON from both machines. For a real patch, compare the same imported score and banks in **Night procession**, then vary one budget or enable **Experimental persistent musical modes** and replay from the start at matched master level. Phase and envelope can differ when repeated notes reuse a persistent mode. The independent renderer remains the default.

[VI.3 computational audit and measurements](PERFORMANCE.md)

## Play the ecosystem

Open **Acoustic mechanisms** in the cockpit, choose **Resonant Ecosystem**, then **Play mechanism instrument**. The Bayan plays the imported score or the supplied progression. Its audio cable excites the bell. Open the bell section and watch its level while the direct and modal note-start counters stay at zero. In Patch Studio, solo the cable from the bell into the Cathedral reflections to hear the responding body alone. Mute the cable into the bell and let the existing resonance die away. Use **Gallery → Play** to try another interpretation of the same score.

| Editable instrument | Listening gesture |
| --- | --- |
| [ElectroBayan Titan · Three manuals](instruments/triad.json) | Hold a low chord and change engine load. Solo the TITAN pedal, then the left and right hands, and listen to how the registers overlap. |
| [Metropolitan Colossus](instruments/metro.json) | Start the fixture, engage a gear, accelerate and lift. Hum follows speed and load, traction follows positive acceleration and torque, and overrun follows deceleration and a closed throttle. |
| [Titan Cathedral · Resonant towers](instruments/towers.json) | Let a chord ring. Compare the bell’s response to note information and to actual reed audio by muting their separate input cables. |
| [Mechanical Leviathan · Traction hull](instruments/hull.json) | Hold throttle and isolate the engine-to-metal cable. Follow the separate hum-to-left-hand path as the motor gains speed. |
| [Requiem of Machines · Night procession](instruments/procession.json) | Import a MIDI piece, then isolate reeds, rail and bells in turn. The folded pedal, pneumatic accents and selective ringing each articulate the score differently. |
| [Resonant Ecosystem](instruments/transfer.json) | Listen for sympathetic transfer with all event cables to the bell removed. Change the bell recording to change which frequencies get through. |

### Recordings and controls

Expand **Unified Bayan**, **Rail Mechanism** or **TITAN Church Bells** in Acoustic library. A mechanism section controls intensity, mechanical coupling, direct musical response, harmonic tolerance, decay, brightness and stereo position. These controls travel with the exported composition. Each body has local audition, a peak meter, RMS, its current resource or last played take, and session monitor trim, mute and within-mechanism solo. These meters observe each body before its patch output mix. Open the computational group to edit its individual body settings and cables. The add-node catalog can insert a complete mechanism into another patch.

- **Bayan.** Load TITAN pitched samples, the original left-hand long take through the prepared loader, and the recovered right-hand folder. Separate pitched left and right banks also work. The graph reuses the stock prepared buffers and each loaded bank across instances. Its body nodes add their own graph-controlled performance. The original production Bayan engine is still available. Mechanical sustain uses prepared loops, explicitly named loop material, or a short crossfaded segment from a sufficiently level reed or hum recording. Direct audition always plays the original buffer.
- **Rail.** The stock R16 registry identifies primary/clean/alternate hum, ET2M 125/175/225/275 Hz acceleration and deceleration orders, bogie rolling impulses, steadier tonal loops, door and gear impacts, suspension/joint candidates and pneumatic releases. Already prepared rail buffers are available automatically. Load extracted metro folders successively into **Rail recordings**. Named squeal, grinding, ringing and mechanical acceleration recordings also have dedicated bodies. Unknown filenames are listed for assignment through the intended body’s file chooser. A filename or existing registry label is provenance, not an independent acoustic identification of the three private collections.
- **Bells.** Each local take is an individual option in the body inspector. Automatic musical selection compares note harmonics with peaks measured from the actual takes. Choose an exact filename to keep a particular bell or variant on a branch. Duplicate a body to excite several specified bells simultaneously. Native pitch is the default. The optional mapped mode requires a filename note, a MIDI root in the manifest or an explicitly assigned root. Reference-partial frequencies carry no root-note assignment.
- **Missing resources.** Recording and generated fallback status are visible per constituent. The generated material supports immediate audition. Reopen local files to restore their PCM after a browser reload. The laboratory publishes code and patch definitions only for these mechanisms.

### Excitation and signal flow

A body’s event input distinguishes manual strikes, mechanical events and musical notes. A musical note can start a recording and independently excite compatible measured modes. The latter scales a short modal attack by note velocity, harmonic distance and mode weight. The acoustic input instead passes incoming PCM through a weighted bank of tuned bandpass filters. It works with engine, reed or rail audio even with the transport stopped. Feedback cables are rejected by the existing graph validator. The Cathedral late-reflections processor reuses the production impulse generator on an isolated return. The complete native Cathedral field remains accessible through its original controls.

The modal model sums spectra across channels and three short Hann windows, retaining up to five local peaks. Bandwidth controls musical compatibility and damping controls ring time. This is a compact approximation with user-set damping. The complete strike recording supplies direct playback and is never used as a measured impulse response. The studio caps body sources at 12 per constituent instance and 96 across its mechanism graph. Transport note-off releases pitched held samples while sympathetic tails decay independently.

### Local acceptance check

1. Open a mechanism scene, choose your extracted banks, and audition an identifiable file in each constituent. Confirm **Recorded**, its filename and the expected spectral peaks. An unrecognized rail filename can be assigned explicitly.
2. Import a familiar MIDI file or analyze a recording. In **Night procession**, compare the three mechanisms at the same master level. Check file names, direct/modal starts and individual RMS while the music plays. Compare again with mechanical coupling at zero, then restore it and drive the same passage.
3. In **Resonant Ecosystem**, isolate the bell output. Compare two sustained pitches and then mute the Bayan-to-bell cable. Watch the meter decay. Choose a different bell filename and repeat.
4. Export the composition, reopen it and relink the private files locally. Audition the same sections again.

Chromium verification uses controlled WAV files and an imported multi-track MIDI score. It checks automatic TITAN, left, right and rail resource selection, compatible and off-frequency excitation through a real audio cable, ringing after the source stops, imported recorded-audio note events, a rolling-engine rail voice and cleanup on patch replacement. A 293.66 Hz fixture yielded measured modes near 294, 587 and 881 Hz. Across the controlled bell input cable the matched tone measured 0.066 RMS, the off-frequency tone 0.00011 RMS, and the matched tail 0.055 RMS at 160 ms after cutoff. The imported procession reached 0.074 peak-window RMS and 0.224 peak at the master return, with zero clipped samples in the measured windows. These figures describe test fixtures. User listening with the actual private collections remains outstanding. Both supplied ZIPs exceeded the cloud transfer limit, and the three original metro collections were unavailable here.

## VI.1 playback and compatibility

Open **Acoustic library** in the cockpit, or select either layer in the Instrument character panel. Choose the labeled folder or multi-file loader for **TITAN Church Bells**, **Bayan Titan C0–B♭1**, or **Original Bayan**. Select the extracted folder with its manifest. The library shows loading progress, decoded and eligible sample counts, filenames, MIDI roots, the last recording played and separate level meters. You can audition a file, select NATIVE or TITAN, solo a layer, or switch an individual layer to its generated comparison voice. The private recordings stay on the device.

The cockpit layers listen to the same score as the Studio. Bell controls set responsiveness, spacing, tail retention and resonance. Bayan controls set low-register reinforcement, fifth support and harmonic presence. The cockpit and Gallery use the same decoded banks. Opening Studio clears cockpit solo and an isolated Studio audition owns monitoring. Closing Studio returns to the normal cockpit mix. Enabled cockpit layers take over new matching notes when the Studio is closed. Existing natural tails can finish.

Loading a labeled sample collection automatically gives compatible Gallery presets their recorded voices. The **Original Bayan** pitched bank also supplies Atelier. Existing original long-take and recovered-folder loaders are available in the same panel and their prepared notes can supply Atelier. Other local banks can still be named and patched directly. Use **Compare generated samples** in Studio for a comparison on the next strike.

Choose *The Last Sanctuary* in the Gallery and press **Play**. Its choir and low Bayan follow the notes, while the bells respond only to selected accents. For your own song, choose **Load MIDI score → Play score**. The cockpit's existing MIDI loader and the Studio loader both open the same transport.

| Flagship | What to try |
| --- | --- |
| [TITAN Cathedral · The Last Sanctuary](instruments/sanctuary.json) | Listen for sparse bell attacks over the folded bass and glass choir. Start the engine and use Gear + for another strike. Previous bells ring through later notes. |
| [ElectroBayan Titan · Imperial Foundations](instruments/foundations.json) | Play the original minor progression, then switch to your own MIDI file. Turn down Pedal depth to hear the three independent organ ranks above it. |
| [Spectral Alchemy · Furnace Choir](instruments/alchemy.json) | Start the fixture through Hear this patch, strike the choir with the score and hold throttle. Select the gold cable for the measured profile, then turn Imprint down to hear the carrier without its profile-driven filtering. |

The Stage V gallery instruments are also available. The three new flagship files contain ordinary editable nodes and groups. The published reed, organ and bell audition assets are generated in memory.

![The Last Sanctuary in Perform view](sanctuary-performance.png)

## Shared transport and musical roles

The Cathedral and graph now use one parsed MIDI or acoustic-field score and one transport position. Stage VI advances that position in the absence of the engine. Cathedral's excitation remains tied to the running engine. Studio supports playback, pause/resume, stop and seeking. For PPQ MIDI it displays quarter-note position and current tempo. SMPTE files show elapsed time. The existing MIDI parser handles tempo events, track/channel identifiers, note duration and sustain pedal before dispatch. Stage V had a separate phrase timer for graph playback. The displayed limit message was a historical strike result, while the voice count was live.

A **Musical input** selects imported MIDI, analyzed recording, patch phrase, manual notes, or all sources. Its inspector filters by track, channel, note range and estimated confidence. **Sparse accents** adds a velocity threshold and minimum interval. **Folded bass** picks the lowest onset in a short chord window and folds its transposed pitch class into C0–B0. The interval can add a complementary pitch class such as the fifth below. Pause and seek release shared held voices. Resume reconstructs held notes crossing the cursor without replaying their original bell strikes. One-shot bells continue to their natural end.

**Analyze recording** uses the existing worker and imports a WAV, MP3 or compatible acoustic field. Its detected notes carry an estimated confidence. The **Original recording**, **Patch instruments** and **Cathedral Field** switches let you isolate or layer the monitored sources. The original recording monitor uses the existing analysis decode. Polyphonic transcription remains approximate. Set a higher confidence threshold for fewer uncertain triggers, or use a verified MIDI score for exact pitches. The existing acoustic-field view provides the richer recording analysis.

The studio shows current active and releasing voices, separate from cumulative steals/rejections and the last trigger. The allocator uses a per-node limit, a 48-voice shared limit and a 14-tail budget. A full tail allocation skips the new toll. For other voices, allocation prefers a releasing voice, then an older tail, and uses a short fade when reclaiming a slot. Independent organ ranks share decoded buffers.

## Relink the private banks

Both uploaded ZIP files exceeded the workspace's 32 MiB attachment transfer cap. The supplied recordings were unavailable for inspection or playback verification. The deployed laboratory contains only generated surrogates. Extract the WAVs on your device and use the labeled folder loaders in **Acoustic library**.

- For bells, use **TITAN Church Bells** as the bank name to replace the surrogate, and choose NATIVE or TITAN in the cockpit. Set **Sample design** on the patch node to select a particular take. The flagship uses **Native pitch** and **Natural one-shot**. Its measured reference partials are not treated as verified roots.
- For bass, use **Bayan Titan** as the bank name. The loader accepts filename spellings such as `03_Cs0.wav` and reads explicit MIDI roots from a JSON manifest with a `samples`, `files` or `entries` array of filename/root records. The exact supplied manifest schema is unverified. Check the bank's roots after loading and edit them where needed. The full C0–B♭1 set can be loaded locally. The patch uses note release with looping off.
- Each local bank holds up to 48 files, 32 MiB per file and 60 seconds per mono/stereo sample. A 320 MiB shared decoded budget applies across up to twelve local banks. This is sized for both described collections at a typical 48 kHz browser context. The loader decodes eagerly with progress, keeps one shared copy of each entry, and reports budget errors. Composition JSON stores bank names, filenames and roots. WAV payloads remain local. ZIP extraction, lazy decoding, cache eviction and perceptual bell pitch estimation are deferred.

## Spectral construction

Gold cables carry an eight-band, octave-spaced power profile with frequency centers in Hz and a timestamp in AudioContext seconds. The values are relative dB, using a 4096-point browser analyzer. **Band energy analyzer → Spectral tilt → Spectral imprint** is an editable chain. Inspect a gold cable to see the profile. The imprint applies smoothed, limited peaking-filter gains to a separate time-domain carrier. It preserves the carrier's playback and uses its natural filter phase response. It does not reconstruct the donor signal or claim complex-frame phase preservation. The gold cable reports actual profile updates. Incompatible cable types are rejected by the compiler.

Chromatic harmonic analysis, onset-only and chord graph nodes, generalized complex-frame editing, partial resynthesis, spectral cross-synthesis and new private-bank analysis are deferred. Stock ElectroBayan and Cathedral DSP stay in the existing host. Stage VI reuses the stock score parser and acoustic analysis worker and adds a separate typed band-profile path. The Stage I timing gate stays deferred.

![Live band energy and the spectral imprint graph](spectral-studio.png)

## Verification and build

From this directory with Playwright installed and Chromium available:

```sh
node build.mjs --check
node test.cjs
node quality-test.cjs
```

The Chromium regression first imported a format-1 file with two note tracks, a tempo track, sustain and nine simultaneous notes into Stage V. The Cathedral score advanced while the graph remained at zero voices. In Stage VI the same file reached 28 concurrent voices, including three organ ranks and the lowest-note bass. The test checked pause/resume, seek, explicit note-offs, clearing held voices and letting a natural bell tail continue after stop. It also analyzed a controlled two-pitch WAV, received graph events from that recording and decoded a 21-second stereo bank fixture with its manifest root. The live spectral scene produced a measured studio-bus peak near 0.039 full scale and moved the imprint filter gains in response to engine audio.

VI.1 reproduced the quiet MIDI return with the same nine-note polyphonic score and the same master setting. Before the change, every sample envelope applied a fixed 0.1 gain before velocity, layer, mixer, output and master trims. In VI.1 the envelope uses measured active-window RMS and a peak-bounded gain for the particular buffer. The studio buses also have compression for headroom when simultaneous ranks sum. The paired test measures the return after the master-volume gain.

| Listening-return case | Highest observed window RMS | Peak | Clipped samples |
| --- | ---: | ---: | ---: |
| Stage VI Imperial Foundations | 0.0057 | 0.017 | 0 |
| Stage VI.1 Imperial Foundations | 0.094 | 0.305 | 0 |
| Combined cockpit bell and bass fixtures | 0.058 | 0.167 | 0 |

The matched organ result was about 24 dB higher in peak-window RMS. In the sampled combined-cockpit window, RMS ranged from about 0.046 to 0.058 with a bell peak near 291 Hz and a bass peak near 32 Hz in the isolated spectra. The individual bell and bass returns measured 0.081 and 0.061 peak-window RMS respectively after their output sliders. These are short Chromium measurements using controlled material. They do not establish signal quality for the private recordings or every possible score and layer setting.

The cockpit workflow test loaded a 20.3-second bell fixture and a 14-second bass fixture, auditioned both, confirmed their filenames and roots at live voice allocation, isolated the bell with Solo, switched to a generated fallback and checked automatic Gallery pickup. It also loaded a local Original Bayan fixture and verified its availability to Atelier. The original two ZIPs were still over the workspace transfer limit in VI.1.

![Cockpit library with test recordings assigned](cockpit-library.png)

Set `APEX_SCREENSHOTS=1` to regenerate the screenshots. The test serves the repository under the GitHub Pages project prefix. Stage VI builds from the digest-pinned Stage V host at `d97539c4ef4401b12fdbdb22bee3d49a7e4248d8`.
