# APEX 09 · Milestone 2 verification

The starting revision was `84dd3f99eb127de9233660498dd54046cebc395c`, verified as the tip of `feature/apex-stage09-live-drive`. The new work uses `feature/apex-stage09-sound-library`. Previous stage and Milestone 1 builds remain available from their original branches. See the [operator guide](SOUND-LIBRARY.md) for what each role can play, supported file formats and relinking.

## Browser checks

Chromium 156 on Linux, headless, autoplay requiring a gesture. Tests used button, file chooser, cable, key and fader interactions. Probes read buffer selection, downstream branch levels and final audio. Screens and timing data apply to this machine and browser.

- The Milestone 1 baseline passed 37 workbench, 11 extra, 7 drive and 4 transfer checks. They passed again on Milestone 2. The single-clip regression exercises the new file-reference import, then loads an embedded v2 fixture to verify old audio still plays. Version 1 migration, stopped restore, startup cancellation, two restarts, saved v3 graph recovery, actual throttle and gear state, bad-file handling, and relinking also passed.
- Nine Stage 07 suites passed, including original library import, quantities, operations, temporal primitives, typed rate, collections, Foundation Studio, connections and runtime integrity.
- A wrapped master folder loaded five stereo chromatic notes and a generated engine fixture through the production loader. An invalid optional path was reported while the independent bank succeeded. Nested right-hand notes loaded from both original loops and purified fixtures. A missing right-hand note was isolated. The generated 502.87 s MP3 produced all ten left-hand groups through the production windowing code. Audition and actual graph playback were checked independently.
- Checked empty input, active cancellation, malformed audio, silent audio, path refusal, same-name fallback protection, and an unnamed sample with a strong periodicity estimate that stayed unassigned. No failed import replaced a working bank. The directory chooser supports nested selection while the individual chooser accepts multiple loose recordings.
- Opened a v3 patch in a fresh browser context with the bank missing. Reimported identical recordings under new filenames and recovered the original cable layout and calibrated 83 Hz root. A small v3 patch used references and mapping fields without PCM.
- Two simultaneous sampler nodes used different banks through separate Mix inputs. A bank change left the other voice and mixer in place. Small crossings around the note boundary held the existing voice. Explicit velocity switched layers, rapid triggers rotated equivalent variations and the four-voice bound held. Stop and audition cancellation returned measured output to silence.

## Acoustic evidence

| Demo source | Target | Measured | Third / fundamental | Fifth / fundamental |
| --- | ---: | ---: | ---: | ---: |
| C2 flute | 65.406 Hz | 65.448 Hz | 0.126 | 0.033 |
| E2 reed | 80.061 Hz | 80.016 Hz | 0.586 | 0.036 |
| C3 bright | 130.813 Hz | 130.771 Hz | 0.217 | 0.689 |

The E2 take was transposed fractionally. The spectrum changes match the distinct generated timbres. The same engine fixture through matched Stage 07 and Stage 09 monitoring differed by −0.075 dB at 930 RPM and −0.123 dB at 6,500 RPM with matching dominant frequency bins. The inherited 1.5 dB and 6 Hz thresholds passed.

A sustained run of the private build took 136.70 s, including starts and the verified switch from Live drive to Bayan drive and back. The two active windows captured 123.002 s at 44.1 kHz, with 33 confirmed edits. Both branches were active in all 123 one-second observations. The maximum peak was 0.0622. There were zero sample-clock gaps, zero samples at or above 0.999 absolute and no blocks of unexpected silence below 1e-5 peak. Stops and the transition are outside the continuous windows.

## Layout and loading

The original and migrated layouts fit at 1280×800, 1440×900 and 1920×1080 with no page overflow. The three Library actions fit in the dialog while the editor retains the same dimensions, selection and zoom after closing. The median / approximate p95 drag-to-animation callback timings from 32 moves were 1.1 / 4.8 ms in Milestone 1, 0.4 / 4.3 ms after migration and 1.7 / 3.0 ms while driving. These timings exclude the physical display. Paired screenshots are in the personal package.

The five-note bank plus generated engine validated in 1.17 s. The bank retains 4.22 MiB of decoded and prepared buffers. The 500-short-take fixture loaded in 2.47 s, retaining 21.16 MiB. The workbench stayed at five graph nodes and the Library still offered three main import actions. Browser callback intervals during this automated import were 83 ms at p95 with a 200 ms maximum. This shows some visible contention during the scan. Status updates and cancellation remain available. Measurements exclude browser decoding scratch, engine allocations and other tabs.

## Limits of this evidence

The personal build includes the original C1 recordings supplied with the Stage 09 prototype. The historical long left take, extracted historical right-hand bank and personal engine take were unavailable. Generated and repository fixtures exercised their file formats and audio paths. Measurements do not establish acoustic equivalence for those private sources, codec support across browsers, or physical speaker performance. Manifest roles listed as playback pending were recognized without enabling their historical sound systems.

The headless test runner cannot dismiss a native directory prompt directly. It validates real directory selection and uses an empty multiple-file selection and the visible Cancel import action to test the two cancellation states. The managed browser uses the tested loopback fallback for packaged playback.
