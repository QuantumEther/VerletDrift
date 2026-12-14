"""Generate readable source notes used by the executable node registry probe."""
import json
notes = {}
def wire(key, op, state='Stateless', line=3708, limits=None, restrictions=None):
    scope = 'Legacy derivative or typed derivative uses actual frame elapsed' if key in ('rate','typedRate') else 'WIRE19 evaluation in host animation frame and zero-step edits'
    notes['wire-'+key]=[op,state,scope,f'stage-07/index.html:{line}, 3434–3548, 3775–3804',limits,restrictions]
wire('subtract','A−B. Each disconnected operand uses its manual fallback.','Stateless',limits='A and B manual fallbacks in [−1,1]; result may leave that range. Ratio sockets.')
wire('multiply','A×B. Each disconnected operand uses its manual fallback.','Stateless',limits='A and B manual fallbacks in [−1,1]. Ratio sockets.')
wire('multiplyAdd','A×B+C. Each disconnected operand uses its manual fallback.','Stateless',limits='Manual fallbacks in [−1,1]; result may leave that range. Ratio sockets.')
wire('sum','Sum finite incoming values, with no contributions giving zero. Links are traversed in saved order.','Stateless',limits='Ratio input and output. Fan-in shares total cable budget. Other reductions exist only within migrated legacy offsets.')
wire('divide','A/B, with zero denominator producing zero. Both configured manual fallbacks use the selected unit. Output is a ratio.','Stateless',limits='Identical selectable computational unit on the two inputs. No general dimensional quotient; large finite outputs can exceed ratio display range.')
wire('constant','Output configured Number with an optional declared quantity for ratio/percent.','Stateless',3472,'Limited by selected unit range. Initial configuration exports unit and value.')
wire('units','Out = low + clamp(input or 0,0,1)×(high−low).','Stateless',limits='Ratio input, selected output units. Missing input returns low; not semantic conversion.')
wire('map','Out = toLow + clamp((input−fromLow)/(fromHigh−fromLow),0,1)×(toHigh−toLow). No output if input is absent.','Stateless',3705,'Ordered unequal input endpoints. Output endpoints can be reversed. Input and output declarations independent. Same-unit mapping does not imply dimensional inference.')
wire('magnitude','Extract a signed number after semantic unit conversion to the selected reference. No finite input means no output.','Stateless',3719,'Reference must be a verified quantity unit with a known linear scale. Number output. Unit choice does not reconnect incompatible links.')
wire('typedRate','Signed backward difference (current−previous)/seconds. Profiles for throttle ratio, throttle percent, and RPM.','Sample mode, previous value and elapsed time. Missing/nonfinite, mode or upstream changes re-prime; >250 ms gap re-primes; zero-duration edit retains the last sample.',3719,'Operator version 1. Verified binding is mandatory. Ratio/s, percentage points/s or RPM/s. No clamp or rectification. Scope is filtered telemetry.')
wire('rate','Backward difference, optional absolute value, with exponential slew. Absent input clears history.','Retains sample and filter state. First sample and frame gap >250 ms reset to zero. Zero step does not consume a new sample.',3729,'Selected physical input unit. Slew 0–2000 ms. Legacy label for ratio derivative says pp/s and displays ×100 although numeric stream is ratio/s.')
wire('shape','Direct, clipped affine, power curve, dead zone, inclusive window or hysteretic threshold on the normalized input. Optional 1−x, depth multiplication, exponential slew. Direct starts from unclipped value.','Threshold gate and output. Missing input clears output and gate.',3677,'Low/high [0,1], curve [.25,4], hysteresis [0,.5], depth [−1,1], slew [0,1000] ms. Output remains a scalar level.')
wire('smooth','Out = previous + (target−previous)(1−exp(−dt/tau)). Tau is attack if target magnitude is larger than prior, release otherwise.','Persistent prior output initialized to zero. Missing input decays toward zero.',3752,'Attack/release 0–2000 ms. Ratio sockets. dt capped at .05 s by host frame.')
wire('legacy','Adds the destination manual value to the slewed reduction of incoming terms. Reduction can be sum, strongest absolute, average, minimum, maximum or product.','Migrated offset with persistent envelope. Attack selected by signed goal>prior, unlike Smooth.',3616,'Attack/release 0–2000 ms. Legacy offsets do not establish ordinary additive port semantics.')
def signal(k, op):
    notes['stock-'+k]=[op,'Snapshot of host state','Read during WIRE19 frame; direct telemetry reads are recomputed on Studio bridge request','stage-07/index.html:3358–3368, 9188–9190','See host telemetry limits and operation','Output only. Control scalar. Throttle uses smoothed/assisted telemetry.']
signal('rpmRaw','Engine RPM while running, otherwise zero.')
signal('rpm','clamp(rpmRaw/10000,0,1).')
signal('engineLoad','Conditional host engineDriveLoad(rpm, throttle, clutchTorque, gear, clutch) while running.')
signal('speedPhysical','Absolute signed longitudinal speed in m/s.')
signal('speed','clamp(abs(speedMS)×3.6/200,0,1), computational ratio.')
signal('throttle','Slewed simulation throttle while running, otherwise zero. Frame target may be suppressed by shift assist.')
signal('clutch','When running in gear, 1−clutch, else 0. Clutch here measures engagement, not raw pedal position.')
signal('upshift','Number(running and shift.old>0 and shift.to>shift.old). Boolean-like scalar, not an event.')
frame='Host frame; musical note dispatch also runs through scheduling and manual buttons'
read='On demand at dispatch or periodic Studio audio update (>=32 ms frame gate); diagnostics may read separately'
audio='Continuous Web Audio processing; parameters are read at Studio audio update and smoothed'
audition='At event dispatch, Web Audio source start at currentTime + 4 ms for sample and resonator'
def studio(key,op,state,clock,src,limits=None,restrictions=None):
    notes['studio-'+key]=[op,state,clock,src,limits,restrictions]
def event(key,op,state,src='stage-07/studio.js:682–698',lim='Dispatch once for the qualifying transition, subject to runtime deduplication and active routes.'):
    studio(key,op,state,frame,src,lim,'Events only. Fan-out to trigger sockets. Deduplicate same voice/note per dispatch.')
event('gear','Emit on host gear engagement with gear payload. Studio consumes one pending gear event on the next running frame.','Single pending slot cleared each frame.')
event('redline','Arm below redline−120 RPM, emit on next sample at or above redline. State running required.','Hysteretic arm resets when engine stops.')
event('clutch','Arm when engagement is below .22, emit after crossing .70.','Hysteretic arm resets when engine stops.')
event('manual','Inspector Fire event emits for this Manual node after audio enable.','No operator state outside timestamp and counters.','stage-07/studio.js:286–296, 156–177')
event('midi','Interpret host score, shared estimated notes, patch phrase or manual notes with source/track/channel/note filters. Modes include direct, sparse accent and folded bass.','Score progression, note and release IDs, last accepted toll timestamp per node.', 'stage-07/studio.js:151–196; stage-06/music.js','Local phrase dispatch budget 16 per timeout; shared scheduling has separate bounds. Note range 0–127 and velocity 0–1.')
for key,op in dict(torque='Host engineNetTorque (N·m). Sampling snapshots are distinct from wheel torque and clutch torque.',rpm='Host running RPM, otherwise zero.',throttle='Host smoothed and assisted throttle ratio while running, otherwise zero.',load='Host calculated engine load ratio while running, otherwise zero.',speed='Absolute vehicle speed converted from m/s to km/h.').items():
    studio(key,op,'Host snapshot',read,'stage-07/index.html:9221–9225; stage-07/studio.js:42–56')
studio('map','Affine clamped host wireMapValue using input min/max and output low/high. A disconnected or nonfinite input evaluates the low endpoint.','Stateless',read,'stage-07/model.js:24, 115; stage-07/studio.js:42–56; stage-07/index.html:3705')
studio('curve','Normalize; locate adjoining knots; interpolate linearly or by t²(3−2t) within a segment; scale to output range. Extend option extrapolates linearly beyond knots. Missing input uses min.','Stateless on control read',read,'stage-07/model.js:228–237; stage-07/studio.js:42–56','2 to 16 knots, x strictly increasing across [0,1], normalized y in [0,1], unequal input endpoints.')
studio('lfo','.5−.5 cos(2π·audioCurrentTime·frequency). No audio context yields zero.','Audio clock phase only; changing frequency can jump phase.',read,'stage-07/studio.js:49; stage-07/model.js:48','Frequency .02–12 Hz.')
studio('magnitude','Read connected verified scalar with the scale from its edge binding. Return the signed number in the explicit reference unit.','Stateless; inactive or nonfinite input yields undefined.',read,'stage-07/model.js:70, 145–148; stage-07/studio.js:45–48; stage-07/quantities.js:153–165','MagnitudeIn references must name a verified semantic quantity with a known linear scale.')
studio('resonator','Fixed bell, plate and glass sets of partial ratios, weights and decay rates. Strike pitch = 2^((transpose + note offset)/12), bounded. Velocity and intensity scale excitation.','Oscillator parts per voice, per-part envelope and cleanup. Separate voice budget.',audition,'stage-06/audio.js:4–10, 354–449, 454–475','Filter out partials at ≥45% sample rate. Per-node/global caps and oldest releasing voice stealing. Trigger plus explicit route to patch output required.')
studio('sample','Nearest sample root or exact file. Optional native pitch. Once/hold/natural envelope, optional hold loop, release and level calibration.','Decoded bank and voice accounting, stable source tails until ended.',audition,'stage-06/audio.js:354–449, 454–475','Transpose range constrained, valid audio ≤60 s per decoded item; graph metadata max 12 banks ×48 entries. Graph persists file/root references, never decoded PCM.')
studio('body','Recorded or generated body. Physical motion, direct pitched play and sympathetic modes have independent coupling. Combines role-dependent host context, calibrated sample bodies and modal resonances.','Decoded resource selection, modal and sample voice lifetimes, per-family and constituent gain/mute/solo, drive state.',audio+' and musical events','stage-06/mechanisms.js:20–43, 63–113, 130–287; stage-06/ecosystem.js','Voice, analyzed modal and memory budgets; prepared or fallback body resources.')
for key, tap in dict(recorded='LOOP_BUS (host recorded engine loop mix)',pre='FX_INPUT (host pre-FX bus)',post='EB7.b.Engine (host engine bus)').items():
    studio(key,'Read '+tap+' through a Web Audio connection. Does not implement engine synthesis.','Dependent on host engine state and source routing.',audio,'stage-07/index.html:9192; stage-06/audio.js:152–157, 274–301')
def processor(k,op,state='Native Web Audio processor state where applicable.',src='stage-06/audio.js:152–195, 326–350',limits=None):
    studio(k,op,state,audio,src,limits)
processor('gain','Sum audio input branches and scale by gain.','AudioParam smoothed with time constant 35 ms. Updates under .0001 ignored.')
processor('mixer','Sum audio input branches and scale by gain; same underlying multiply as Gain.','Same underlying Web Audio gain, distinct node label and authoring intent.')
processor('output','Sum routed branches, apply output gain and feed Studio protector, meter and listening return. Mode gate controls dry/parallel/patch topology. No output socket.',
    src='stage-06/audio.js:19–43, 190–194, 274–301')
processor('blend','A×(1−mix)+B×mix; linear amplitude crossfade, not equal power. Multiple branches per side.')
processor('lowpass','Native low-pass biquad, legacy fixed Q=.48 and smoothed cutoff ≤.46×sampleRate.')
processor('highpass','Native high-pass biquad, fixed Q=.48 and smoothed cutoff ≤.46×sampleRate.')
processor('filter','Native multimode biquad (low/high/bandpass/notch), cutoff ≤.46×sampleRate and adjustable Q.')
processor('panner','Native StereoPanner, pan in [−1,1].')
processor('delay','Wet-only native delay (max 1.5 s) with internal bypass branch. Graph prohibits even an explicit delayed cycle.')
processor('verb','Convolution using deterministic stereo 1.65 s decaying noise impulse; wet-only with isolated bypass. Does not replicate Cathedral IR.')
processor('cathedralRoom','Wet convolution using the host Cathedral IR and normal dry bypass. Return is narrower than legacy musical Cathedral generator.')
processor('dynamics','Native compressor ratio 4, adjustable threshold; remaining settings browser defaults. Separate protector at Patch output.')
processor('saturate','513-point normalized tanh drive shape, drive quantized to .125 before rebuilding table.')
studio('analyzer','FFT 4096, 0.75 analyser smoothing. Average linear powers across eight octave bands, report dB relative to strongest, floor −36 dB. No PCM output.','Profile cache rebuilt per eligible update. Very low signal produces no profile.', 'Audio input natively; profile refreshed via Studio audio update and >=80 ms audio clock gate','stage-06/spectral.js:1–48','Analyzer and imprint combined count ≤8 per patch.')
studio('mask','Tilt each band: clamp(db+tilt×(index−3.5)×4,−36,6).','Reads an upstream profile; no output if missing.','Profile refresh with analyzer','stage-06/spectral.js:40–50')
studio('imprint','Cascade eight peaking filters Q=1.2; band gain clamp(db+7,−14,5)×mix. Missing profile or bypass gives zero gains. No resynthesis.',
    'Biquad filter state and smoothed gains.',
    'PCM at audio sample rate; profile modulation >=80 ms audio clock gate','stage-06/spectral.js:13–23, 50–57','Analyzer and imprint combined count ≤8 per patch.')
with open('node-notes.json','w') as stream:
    json.dump(notes,stream,ensure_ascii=False,indent=2)
    stream.write('\n')
