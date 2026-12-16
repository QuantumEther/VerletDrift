// Installed inside the production closure. The native tick owns measured values.
const port09 = frameElement.audio;
let pumping = true,
  ignition = 0;
const reading09 = () => ({ ...window.ApexApplication.session.snapshot(), time: STATE.time, ignition });
function publishVehicle(next) {
  pumping = STATE.mode !== 'off' || starting || !!SEQ.active;
  port09.telemetry(reading09(), v15Using() ? 'D/G R4' : phaseBackend);
  if (pumping) requestAnimationFrame(next);
}
function release09() {
  keys.clear();
  pointerHeld = clutchHeld = clutchKeys = brakeHeld = brakeKeys = false;
  pointerId = null;
  mouseThrottle = 0;
  throttleState();
  captureApexPedals();
}
port09.host = Object.freeze({
  async load(file, fixture) {
    if (STATE.mode !== 'off') throw Error('Stop before changing the engine recording.');
    // decode checks duration before publishing the replacement buffer.
    await decode(await file.arrayBuffer());
    blipOrigin = fixture ? 'Generated engine fixture' : 'Local engine recording';
    return { duration: raw.duration, rate: fs, loops: Object.values(banks).flat().length };
  },
  async configure(split, dg, extended, extras) {
    await ensureAudio();
    route09(split);
    port09.wired = false;
    port09.enabled = dg;
    port09.loop = LOOP_BUS;
    port09.report = window.APEX_V15.telemetry;
    port09.master = MASTER;
    $('extendedRev').checked = extended;
    // A direct M3.2 project must never inherit a prior VW's high loops
    // or shifter after switching to its own recording.
    if (!extras && port09.prepared) {
      shiftedReady.clear();
      knobBuffers = [];
      for (const spec of SHIFTED_SOURCES)
        for (const suffix of ['Drive', 'Rapid', 'Coast']) delete banks[spec.prefix + suffix];
      syncPhaseBanks();
      port09.prepared = false;
    }
    if (extras && !port09.prepared) {
      for (const spec of SHIFTED_SOURCES) {
        try {
          await decodeShifted(extras(spec.factor), spec);
        } catch (e) {
          throw Error(spec.factor + '× engine · ' + e.message);
        }
      }
      await decodeKnob(extras('shift'));
      port09.prepared = true;
    }
    if (!dg) port09.dg?.park(true);
    V15.using = dg;
    V15_LEGACY_GATE.gain.cancelScheduledValues(AC.currentTime);
    V15_LEGACY_GATE.gain.value = dg ? 0 : 1;
  },
  resetRoute() {
    if (AC) route09(false);
  },
  cabin(input, output) {
    const gate = AC.createGain();
    gate.gain.value = split09 ? 0 : 1;
    if (split09) SEQ.gates.bayan.connect(gate.gain);
    spatialRoute(input, gate, 'bayan');
    gate.connect(output);
    return () => {
      try {
        SEQ.gates.bayan.disconnect(gate.gain);
      } catch {}
      spatialRemove(input);
      gate.disconnect();
    };
  },
  async start(render) {
    ignition++;
    port09.rendering = render;
    if (render) await startEngine();
    else {
      // The exact same post-ignition state transition, clock and physical integrator.
      // No audio-file dependency, no synthetic replacement for missing media.
      await ensureAudio();
      running();
    }
    if (!['running', 'cranking'].includes(STATE.mode))
      throw Error('Startup canceled. Check the engine recording.');
    if (!pumping) {
      pumping = true;
      lastFrame = 0;
      requestAnimationFrame(tick);
    }
    return reading09();
  },
  stop() {
    port09.dg?.park(true);
    port09.dg?.reset();
    release09();
    seqCancel();
    stopEvent();
    stopBlip();
    if (AC) fadeLoops(0.02);
    stopPending = false;
    shift = null;
    clutch = stallTime = 0;
    Object.assign(STATE, {
      mode: 'off',
      gear: 0,
      speed: 0,
      rpm: 0,
      throttle: 0,
      shifting: false,
      limiter: false,
      overrun: false
    });
    port09.telemetry(reading09(), v15Using() ? 'D/G R4' : phaseBackend);
  },
  pedal(key, value) {
    if (key === 'throttle') {
      pointerHeld = value > 0;
      mouseThrottle = clamp(value, 0, 1);
      throttleState();
    } else {
      if (key === 'brake') brakeHeld = !!value;
      if (key === 'clutch') clutchHeld = !!value;
      captureApexPedals();
    }
  },
  gear: requestGear,
  release: release09
});

// Open the two existing buses at their real boundaries. The driving graph
// owns the only return to MASTER. Older projects keep their post-host feed.
let split09 = false,
  envelope09;
function route09(split) {
  if (split09 === split) return;
  split09 = split;
  const engine = EB7.b.Engine;
  engine.disconnect(split ? MASTER : port09.feed);
  engine.connect(split ? port09.feed : MASTER);
  if (split) {
    SEQ.gates.bayan.disconnect(MASTER);
    envelope09 = AC.createConstantSource();
    envelope09.connect(SEQ.gates.bayan);
    envelope09.start();
  } else {
    envelope09.stop();
    envelope09.disconnect();
    SEQ.gates.bayan.connect(MASTER);
  }
}
