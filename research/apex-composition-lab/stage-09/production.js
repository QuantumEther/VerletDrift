// Installed inside the production closure. The native tick owns measured values.
const port09 = frameElement.audio;
let pumping = true,
  ignition = 0;
const reading09 = () => ({ ...window.ApexApplication.session.snapshot(), time: STATE.time, ignition });
function publishVehicle(next) {
  pumping = STATE.mode !== 'off' || starting || !!SEQ.active;
  port09.telemetry(reading09(), phaseBackend);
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
    port09.telemetry(reading09(), phaseBackend);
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
