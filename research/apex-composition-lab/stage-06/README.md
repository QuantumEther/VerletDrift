# APEX · Spectral & Musical Studio

[Open Stage VI](https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-06/)

Choose **Open Acoustic Studio → Hear this patch** for *The Last Sanctuary*. Its choir and low Bayan follow the notes, while the bells respond only to selected accents. For your own song, choose **Load MIDI score → Play score**. The cockpit's existing MIDI loader and the Studio loader both open the same transport.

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

Both uploaded ZIP files exceeded the workspace's 32 MiB attachment transfer cap. The supplied recordings were unavailable for inspection or playback verification. The deployed laboratory contains only generated surrogates. Extract the WAVs on your device and choose **Patch & assets → Sample banks → Choose folder**.

- For bells, use **TITAN Church Bells** as the bank name to replace the surrogate, or create independent NATIVE and TITAN banks and choose one through the Bell bank macro. Set **Exact filename** on the sample node to select one design. The flagship uses **Native pitch** and **Natural one-shot**. Its measured reference partials are not treated as verified roots.
- For bass, use **Bayan Titan** as the bank name. The loader accepts filename spellings such as `03_Cs0.wav` and reads explicit MIDI roots from a JSON manifest with a `samples`, `files` or `entries` array of filename/root records. The exact supplied manifest schema is unverified. Check the bank's roots after loading and edit them where needed. The full C0–B♭1 set can be loaded locally. The patch uses note release with looping off.
- Each local bank holds up to 48 files, 32 MiB per file and 60 seconds per mono/stereo sample. A 320 MiB shared decoded budget applies across the four local banks. This is sized for both described collections at a typical 48 kHz browser context. The loader decodes eagerly with progress, keeps one shared copy of each entry, and reports budget errors. Composition JSON stores bank names, filenames and roots. WAV payloads remain local. ZIP extraction, lazy decoding, cache eviction and perceptual bell pitch estimation are deferred.

## Spectral construction

Gold cables carry an eight-band, octave-spaced power profile with frequency centers in Hz and a timestamp in AudioContext seconds. The values are relative dB, using a 4096-point browser analyzer. **Band energy analyzer → Spectral tilt → Spectral imprint** is an editable chain. Inspect a gold cable to see the profile. The imprint applies smoothed, limited peaking-filter gains to a separate time-domain carrier. It preserves the carrier's playback and uses its natural filter phase response. It does not reconstruct the donor signal or claim complex-frame phase preservation. The gold cable reports actual profile updates. Incompatible cable types are rejected by the compiler.

Chromatic harmonic analysis, onset-only and chord graph nodes, generalized complex-frame editing, partial resynthesis, spectral cross-synthesis and new private-bank analysis are deferred. Stock ElectroBayan and Cathedral DSP stay in the existing host. Stage VI reuses the stock score parser and acoustic analysis worker and adds a separate typed band-profile path. The Stage I timing gate stays deferred.

![Live band energy and the spectral imprint graph](spectral-studio.png)

## Verification and build

From this directory with Playwright installed and Chromium available:

```sh
node build.mjs --check
node test.cjs
```

The Chromium regression first imported a format-1 file with two note tracks, a tempo track, sustain and nine simultaneous notes into Stage V. The Cathedral score advanced while the graph remained at zero voices. In Stage VI the same file reached 28 concurrent voices, including three organ ranks and the lowest-note bass. The test checked pause/resume, seek, explicit note-offs, clearing held voices and letting a natural bell tail continue after stop. It also analyzed a controlled two-pitch WAV, received graph events from that recording and decoded a 21-second stereo bank fixture with its manifest root. The live spectral scene produced a measured studio-bus peak near 0.039 full scale and moved the imprint filter gains in response to engine audio.

Set `APEX_SCREENSHOTS=1` to regenerate the screenshots. The test serves the repository under the GitHub Pages project prefix. Stage VI builds from the digest-pinned Stage V host at `d97539c4ef4401b12fdbdb22bee3d49a7e4248d8`.
