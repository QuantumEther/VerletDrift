// Installed inside the production closure. The native tick owns measured values.
const port09 = frameElement.audio;
let pumping = true;
function publishVehicle(next) {
  pumping = STATE.mode !== 'off' || starting || !!SEQ.active;
  port09.telemetry(window.ApexApplication.session.snapshot(), phaseBackend);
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
  async start() {
    if (!raw) throw Error('Choose a 92.107 s engine recording.');
    await startEngine();
    if (!['running', 'cranking'].includes(STATE.mode))
      throw Error('Startup canceled. Check the engine recording.');
    if (!pumping) {
      pumping = true;
      lastFrame = 0;
      requestAnimationFrame(tick);
    }
    return window.ApexApplication.session.snapshot();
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
    port09.telemetry(window.ApexApplication.session.snapshot(), phaseBackend);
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
