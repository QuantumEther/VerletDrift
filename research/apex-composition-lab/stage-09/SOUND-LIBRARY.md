# APEX 09 · Sound Library

## Start here

Open **index.html** or **APEX-Stage09.html** in a current desktop browser. Press **Play scale** for the opening Rast instrument. The private edition includes the two supplied C1 recordings. The public edition uses generated reeds. Both can load your local recordings.

If direct file opening is restricted, open Terminal in the extracted ZIP folder and run:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the local player](http://127.0.0.1:3000/) for the public copy or [the personal player](http://127.0.0.1:3000/APEX-Stage09.html) for the private copy. Stop the local server with Control-C. The folder chooser and browser audio codecs determine which files can be opened. Keep ZIPs and patch files with private data on your computer.

## Load, play and save

1. **Library → Load master folder** opens a directory picker. Extract your archive first, then select **APEX_Sound_Library** or its enclosing folder. Review the counts and open **Import details** if a resource is missing or problematic. The original engine WAV must be validated with transport stopped.
2. **Library → Add sample bank** opens a directory picker for a Bayan or chromatic bank. **More import options → Choose individual files** works for loose notes. Nested manifests need the directory picker so the browser can supply the paths.
3. Choose a bank and press **Audition**. **Notes and mapping** lets you select a specific recording to hear. The preview is short and follows Master. Close the Library or press **Stop audition** to end it.
4. Press **Use in Bayan** to assign the bank to the current sampler. Choose **Use bank and fit tonic** if offered and you want to shift the current Maqam tonic by an octave for better coverage. Toggle **Use for new Maqam and drive instruments** to pick this bank in new instruments. New instruments can adapt their default tonic to the bank. Saved patches keep their explicit assignments.
5. Under **Engine recordings**, press **Use** beside the validated take. Then choose **Instruments → Live drive → Start engine**. Hold **W** to increase RPM. Select the Bayan node to see the sounding file, requested pitch, corrected root, playback ratio and active voices. **Engine**, **Bayan** and **Both** monitor the respective branches.
6. In the sampler Inspector, **Choose bank** opens the same Library. Under **Notes and mapping**, use **Set root** to correct one sample for the selected sampler. **Clear override** restores the bank's original reading. Under the sampler's **Advanced** panel you can change the playback mode, maximum shift in cents and sample velocity. **Load one sample** opens a single-file picker for a clip from 25 ms to 30 s. It creates a separate recording reference for that sampler.
7. **Save → Download Stage 09 patch** writes the graph and mappings. **Open** expects a JSON patch. On reopening in a new tab or session, use **Library → Load master folder** or select the same sample bank to relink it. Renamed files with identical bytes relink when their bank membership is the same. Update explicit historical manifest paths if you move the files within the folder.

## Try the included demo bank

Use **Library → Add sample bank** and select **demo-bank**. The five WAVs contain independently synthesized stereo timbres. They are safe to share.

| Sample | Intended role |
| --- | --- |
| C0 low | 16.35 Hz bass fixture |
| Bb1 bass | 58.27 Hz low note, verifies flat notation |
| C2 flute | 65.41 Hz, the default Rast tonic |
| E2 reed | 82.41 Hz, a distinct reed spectrum for the Rast third |
| C3 bright | 130.81 Hz, the octave with stronger upper partials |

Use the bank in Rast and play pads **A**, **D** and **K**. The Inspector should show C2 flute, E2 reed and C3 bright. The Rast third uses fractional tuning, so E2 plays near 80.06 Hz at a ratio near 0.9715. Apply the bank to Live drive and increase RPM to hear the source change. Audition C0 with headphones or speakers that can reproduce low bass. The meter remains useful even where hardware cannot reproduce the fundamental.

## Supported sources

| Asset | Result |
| --- | --- |
| `library.json` schema version 1 | Reads engine, left, right and recognized optional roles from manifest-relative paths. Duplicate fallback names and missing explicit files are reported. |
| Original engine WAV | Validates and plays through the production loader. Accepts the historical filenames or an explicitly selected engine take. The generated engine remains an explicit alternative. |
| Long left-hand Bayan `source.mp3` | Validates approximately 502.87 s and prepares the ten production tonal groups. Playable alone or as a graph branch. |
| Right-hand Bayan `instrument.json` | Validates MIDI roots, selected loops and purified sources. Uses the production sustain texture. Exposes both the prepared mono sustain and original loop. Missing components identify the affected note. |
| Chromatic folders, loose audio and single recordings | Shares decoded buffers across instances. Preserves source channels. Filename examples include `Bb1.wav`, `C#2.wav`, and `C2_v96_rr2.wav`. |
| Extended RPM ×1.5, ×2 and ×2.5, shift, coasting, MIDI, DG R4 and Rail R2 | Recognized · playback pending. Their historical systems remain available in the previous stages. |

Stage 09 stores file identities, path hints and mapping settings locally in your saved JSON. Version 3 bank patches contain no bank PCM. Existing embedded v1 and v2 single clips continue to reopen. The original Maqam and throttle-filter template exchange remains available with its previous scope.

## Implementation and limits

Stage 08's Library delegates to the original Stage 07 session. Stage 09 follows `v17Partition` and `libPlan` conventions while decoupling independent instrument imports from engine availability. Folder order is irrelevant to identity. An explicit reference resolves only against the manifest-relative path. Multiple master manifests in one selection are a conflict. Browser directory selection supplies relative paths. For identical content, path hints can change. A different file with the same name does not satisfy a saved reference.

The build extracts `EB_DEFS`, `ebMakeLoop` and the `rightTexturePCM` portion of `rightTextureBuffer` from the preserved Stage 07 source. The pure right-hand texture and pitch analysis run in a worker. Left group preparation uses the production mono overlap and normalization. Right sustain uses the purified source, falling back to the original loop where the source has fewer than eight periods. Graph voices adopt the nearest-anchor and gain handover behavior of the production foundation and extension without starting the historical orchestration. Use two sampler nodes and Mix to combine hands. Each sampler keeps its own voice state.

For ordinary WAVs, RIFF unity-note metadata takes precedence over filenames. Filenames use C1 = 32.703 Hz. A bounded periodicity estimate can refine a filename within 55 cents. Unnamed files require confirming or entering a root even when the estimate is strong. The estimate can follow a bass reed harmonic. Confirmation is deliberate. Neither silence nor a mismatched estimate silently defaults to 220 Hz.

Nearest selection uses pitch distance in cents, lower root for a tie, an 18-cent retention window for most banks and 35 cents for the left hand. Transposition is limited by the sampler setting. The nominal note helps select the source, and the requested frequency divided by the measured or overridden root sets playback rate. Among variants of the same note, named velocity layers use nearest velocity. Triggered hits rotate through equivalent `rr`, `take` or `var` variants. There is no velocity hardware input in this milestone. Each sampler bounds overlapping voices to four, crossfades during note changes and steals the oldest retiring voice first.

Prepared ordinary sustain uses a multichannel phase-checked splice within the recording. If a clip cannot hold a stable seam, it plays once. Select **One shot** for intentional transients. Triggers always play the original take or selected loop once. No automatic gain normalization is applied to ordinary recordings. The master and existing output processing remain downstream. Library audition is independent of the graph and is silenced on close, blur, Stop or route replacement.

Imports run sequentially with progress. Browser decoding can finish its current call before cancellation takes effect. Completed independent banks remain available. Existing working banks survive failed scans. Limits are 10,000 selected entries, 512 ordinary files per bank, 128 historical right notes and 256 MiB of retained sample buffers. Ordinary clips are capped at 30 s. The historical left take has a separate duration and file limit. Transient browser decoder memory, the engine and Web Audio's own buffers are outside the retained-bank estimate. Browser permission is required again after a reload; nothing is uploaded. Re-select a folder with the same complete usable bank to relink a saved patch. Imports do not replace assigned banks when bytes differ.

## Development

Source and tests live beside the standalone app. Run `python3 build.py` from this directory in a full checkout. To make a private player, provide `--recordings /path/to/original-prototype` with `--out` outside Git. The build verifies linkage anchors and uses the original Stage 07 DSP source. Run `python3 demo_bank.py` to recreate the shareable demonstration recordings.

Use Python Playwright, NumPy, Chromium and FFmpeg for the tests. Run `bank_test.py` and `bank_controls_test.py` for library workflows. Existing regression commands are in the [workbench guide](README.md). Set `APEX_SUSTAIN_BANK` to the absolute demo-bank path before running `sustain.py` to exercise imported voices. Test capture logs belong outside Git.

## Stage 09 M4.0 update

The [local builder](private_drive.py) and [drive guide](LOCAL-PLAYER.md) supersede the earlier playback limitations for prepared driving editions. The general folder picker still does not install a D/G backend. The builder verifies the base recording against both D/G source IDs, the master roles, coherent and stationary grids and complete right note coverage. It embeds only required driving takes and a compact playback description. It omits unrelated references, hybrid variants, editor assets, scores and rail recordings. The renderer uses the historical cycle grid and resamples during decode at the device rate. Extended and shifter takes pass the host checks on initialization. The extended phase banks do not layer over D/G.

Regeneration with the same recordings and manifests retains identity across folder moves. The private resources sit outside the optional Library import budget. The long take and sustained textures can require significant temporary decoder memory. The builder rejects existing destinations, Git worktrees and writes inside the source tree. A project export contains personal identifiers and is not a public distribution.
