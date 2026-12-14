'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { chromium } = require('playwright');
const url = process.env.APEX_URL || 'http://127.0.0.1:4511/research/apex-composition-lab/stage-07/';
const seconds = Number(process.env.APEX_CONTINUITY_SECONDS || '600');
if (!Number.isFinite(seconds) || seconds < 12 || seconds > 600)
  throw Error('Choose a wall-clock test length of 12–600 seconds');
const moduleSource = `
class ContinuityProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.total = 0;
    this.reset();
    this.previous = null;
    this.lastFrame = null;
  }
  reset() {
    this.count = 0;
    this.squares = 0;
    this.peak = 0;
    this.clipped = 0;
    this.silent = 0;
    this.silentRun = 0;
    this.maxSilent = 0;
    this.gap = 0;
    this.jump = 0;
  }
  process(inputs) {
    const pcm = inputs[0]?.[0],
      size = pcm?.length ?? 128;
    if (this.lastFrame !== null) this.gap += Math.abs(currentFrame - this.lastFrame);
    this.lastFrame = currentFrame + size;
    let blockPeak = 0;
    for (let index = 0; index < size; index++) {
      const value = pcm?.[index] ?? 0;
      this.squares += value * value;
      blockPeak = Math.max(blockPeak, Math.abs(value));
      if (Math.abs(value) >= 0.999) this.clipped++;
      if (this.previous !== null) this.jump = Math.max(this.jump, Math.abs(value - this.previous));
      this.previous = value;
    }
    if (blockPeak < 1e-5) {
      this.silent += size;
      this.silentRun += size;
      this.maxSilent = Math.max(this.maxSilent, this.silentRun);
    } else this.silentRun = 0;
    this.peak = Math.max(this.peak, blockPeak);
    this.count += size;
    this.total += size;
    if (this.count >= sampleRate) {
      this.port.postMessage({
        time: currentTime,
        frames: this.count,
        peak: this.peak,
        clipped: this.clipped,
        rms: Math.sqrt(this.squares / this.count),
        silenceFrames: this.silent,
        longestSilentFrames: this.maxSilent,
        gapFrames: this.gap,
        maxStep: this.jump
      });
      const carried = this.silentRun;
      this.reset();
      this.silentRun = carried;
    }
    return true;
  }
}
registerProcessor('continuity-phase5', ContinuityProcessor);
`;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--disable-gpu', '--disable-webgl', '--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.stack));
    const digests = {};
    page.on('response', async (response) => {
      const pathname = new URL(response.url()).pathname;
      if (
        !pathname.includes('/stage-07/') ||
        !(/\.(html|js)$/.test(pathname) || pathname.endsWith('/'))
      )
        return;
      try {
        digests[pathname] = crypto
          .createHash('sha256')
          .update(await response.body())
          .digest('hex');
      } catch {}
    });
    await page.route(url, async (route) => {
      const response = await route.fetch();
      const content = await response.text();
      const entry = 'histCommit();apexSessionSetup();apexWelcome();';
      assert(content.includes(entry));
      await route.fulfill({
        response,
        body: content.replace(
          entry,
          entry +
            'window.continuityHost={STATE,studio,wireRead,histMove,histCommit,requestGear,demand:v=>{pointerHeld=v>0;mouseThrottle=v;throttleState();},audio:()=>({AC,MASTER,output:SPEC.nodes.get("final")??MASTER})};'
        )
      });
    });
    await page.goto(url);
    await page.waitForFunction(() => window.continuityHost?.studio);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button', { name: 'Patch Studio', exact: true }).click();
    await page.locator('#studioDrive').click();
    await page.waitForFunction(
      () => window.continuityHost.STATE.mode === 'running',
      {},
      { timeout: 20000 }
    );
    await page.waitForTimeout(1800);
    await page.evaluate(() => {
      const h = continuityHost,
        s = h.studio,
        m = ApexStudioModel;
      const nodes = [
        m.make('e3-hand', 'manual'),
        m.make('e3-bell', 'resonator', { decay: 10, intensity: 0.24 }),
        m.make('e3-level', 'gain', { gain: 0.55 }),
        m.make('e3-out', 'output')
      ];
      const links = ['trigger', 'audio', 'audio'].map((port, i) =>
        m.link(nodes[i].id, nodes[i + 1].id, port)
      );
      h.patch = { ...m.empty(), name: 'Continuity bell', nodes, links };
      s.restore(s.prepare(structuredClone(h.patch)));
      h.histCommit();
      document.querySelector('#acHear').click();
      const monitor = document.querySelector('#specOn');
      if (!monitor.checked) monitor.click();
    });
    await page.waitForFunction(() => continuityHost.studio.motionAudio()?.active.size > 0);
    const sampleRate = await page.evaluate(async (source) => {
      const h = window.continuityHost;
      const { AC, output } = h.audio();
      const blob = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      try {
        await AC.audioWorklet.addModule(blob);
      } finally {
        URL.revokeObjectURL(blob);
      }
      const tap = new AudioWorkletNode(AC, 'continuity-phase5', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1]
      });
      const silence = AC.createGain();
      silence.gain.value = 0;
      output.connect(tap);
      tap.connect(silence).connect(AC.destination);
      const test = (window.continuityMeasurement = {
        blocks: [],
        tap,
        silence,
        frames: [],
        auditions: [],
        losses: []
      });
      let previous = performance.now();
      function frame() {
        const now = performance.now();
        test.frames.push(now - previous);
        previous = now;
        const active = h.studio.motionAudio().active;
        if (test.voice && !active.has(test.voice)) {
          const life = AC.currentTime - test.voice.started;
          if (life < 4) test.losses.push(life);
          test.voice = null;
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
      tap.port.onmessage = (e) =>
        window.continuityMeasurement.blocks.push({ ...e.data, received: performance.now() });
      return AC.sampleRate;
    }, moduleSource);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const timeline = [];
    const start = performance.now();
    const views = [
      'cockpit',
      'studio',
      'mixer',
      'analysis',
      'gallery',
      'library',
      'cockpit',
      'studio',
      'analysis',
      'mixer',
      'studio',
      'library'
    ];
    let failure = null;
    for (let i = 0; performance.now() - start < seconds * 1000; i++) {
      const phase = i % views.length;
      const sample = await page.evaluate(
        async ({ requested, phase, i }) => {
          const h = continuityHost,
            s = h.studio,
            t = continuityMeasurement;
          const api = ApexApplication;
          const began = performance.now();
          const modal = () => document.querySelector('dialog:modal')?.id ?? null;
          const previous = modal();
          if (previous === 'soundLibrary') document.querySelector('#soundClose').click();
          const result = api.navigation.open(requested);
          const frame = () => new Promise((r) => requestAnimationFrame(r));
          await frame();
          const actual = api.navigation.current();
          const target = {
            cockpit: '#powerBtn',
            studio: '#wireCanvasBoard',
            analysis: '.ac-nav [data-view=lab]',
            mixer: '#ebPanel',
            gallery: '.ac-nav [data-view=gallery]',
            library: '#soundFolder'
          }[requested];
          const ready = !!document.querySelector(target)?.getClientRects().length;
          const row = {
            requested,
            actual,
            result,
            ready,
            modal: modal(),
            previous,
            recovery: previous === 'soundLibrary' ? 'soundClose' : null
          };
          if (
            !ready ||
            !result.ok ||
            actual !== requested ||
            row.modal !== (requested === 'library' ? 'soundLibrary' : null)
          )
            return { ...row, error: 'Navigation' };
          const { AC } = h.audio();
          const voices = s.motionAudio().active;
          if (phase === 0) h.demand(0);
          if (phase === 1 || phase === 7 || phase === 10) {
            if (phase === 1) {
              s.restore(s.prepare(structuredClone(h.patch)));
              h.histCommit();
              const added = s.add('foundation');
              h.histCommit();
              const counts = [s.nodes().size];
              h.histMove(-1);
              counts.push(s.nodes().size);
              h.histMove(1);
              counts.push(s.nodes().size);
              row.edit = { added, counts };
              if (counts.join() !== '5,4,5' || !s.nodes().has(added))
                return { ...row, error: 'Edit history' };
            }
            const gain = phase === 7 ? 0.32 : 0.64;
            s.draftLiveField('e3-level', 'gain').apply(gain);
            row.gain = s.nodes().get('e3-level').params.gain;
            if (row.gain !== gain) return { ...row, error: 'Gain' };
            const old = new Set(voices);
            document.querySelector('#acHear').click();
            await frame();
            t.voice = [...voices].find((v) => !old.has(v) && v.id === 'e3-bell');
            row.strike = t.voice?.started ?? null;
            t.auditions.push(row.strike);
          }
          if (phase === 2) {
            h.demand(0.26);
            h.requestGear(1);
          }
          if (phase === 3) h.demand(0.38);
          if (phase === 4) h.demand(0.5);
          if (phase === 5) {
            h.requestGear(0);
            h.demand(0);
          }
          if (phase === 6) {
            const before = performance.now();
            h.demand(0.76);
            await new Promise((resolve) => setTimeout(resolve, 160));
            row.blip = { ms: performance.now() - before, peakObserved: h.STATE.throttle };
            h.demand(0);
          }
          if (phase === 9 || phase === 0) {
            const vol = document.querySelector('#vol');
            vol.value = phase === 9 ? '.55' : '.68';
            vol.dispatchEvent(new Event('input', { bubbles: true }));
          }
          await frame();
          const { rpm, throttle, gear, mode, speed } = h.STATE;
          return {
            ...row,
            index: i,
            elapsedMs: performance.now() - began,
            time: AC.currentTime,
            context: AC.state,
            rpm,
            throttle,
            gear,
            mode,
            speed,
            master: h.wireRead('vol'),
            voices: voices.size,
            graph: { nodes: s.nodes().size, links: s.links().length, name: s.data().name },
            spectrumFrames: api.monitoring.getState().frames
          };
        },
        { requested: views[phase], phase, i }
      );
      const { metrics } = await cdp.send('Performance.getMetrics');
      const metric = (name) => metrics.find((x) => x.name === name)?.value;
      timeline.push({
        ...sample,
        wallMs: performance.now() - start,
        heap: metric('JSHeapUsedSize'),
        taskSeconds: metric('TaskDuration')
      });
      if (sample.error) {
        failure = sample;
        break;
      }
      if (seconds < 60 || i % 12 === 0)
        console.log(
          i,
          sample.actual,
          Math.round(sample.rpm),
          sample.gear,
          sample.voices,
          sample.master,
          sample.strike,
          sample.edit
        );
      await page.waitForTimeout(
        Math.min(
          seconds < 60 ? 750 : 2350,
          Math.max(0, seconds * 1000 - (performance.now() - start))
        )
      );
    }
    const wallSeconds = (performance.now() - start) / 1000;
    const { blocks, frames, auditions, losses } = await page.evaluate(() => {
      const { blocks, frames, auditions, losses, tap, silence } = continuityMeasurement;
      continuityHost.audio().output.disconnect(tap);
      tap.disconnect();
      silence.disconnect();
      return { blocks, frames, auditions, losses };
    });
    const stats = (values) => {
      const a = values.filter(Number.isFinite).sort((a, b) => a - b);
      const q = (p) => a[Math.floor((a.length - 1) * p)];
      return {
        count: a.length,
        min: a[0],
        median: q(0.5),
        p95: q(0.95),
        p99: q(0.99),
        max: a.at(-1)
      };
    };
    const sum = (field) => blocks.reduce((n, b) => n + b[field], 0);
    const range = (field) => stats(timeline.map((row) => row[field]));
    const audioSeconds = sum('frames') / sampleRate;
    const summary = {
      browser: browser.version(),
      seconds,
      wallSeconds,
      sampleRate,
      audioSeconds,
      coverage: audioSeconds / wallSeconds,
      navigations: timeline.length,
      distinctViews: new Set(timeline.map((r) => r.actual)).size,
      closed: timeline.filter((r) => r.recovery).length,
      edits: timeline.filter((r) => r.edit).length,
      engineStops: timeline.filter((r) => r.mode !== 'running' || r.context !== 'running').length,
      rpm: range('rpm'),
      gear: range('gear'),
      master: range('master'),
      voices: range('voices'),
      speed: range('speed'),
      throttle: range('throttle'),
      graphNodes: stats(timeline.map((r) => r.graph?.nodes)),
      spectrum: range('spectrumFrames'),
      heap: range('heap'),
      heapDelta: timeline.at(-1).heap - timeline[0].heap,
      taskSeconds: timeline.at(-1).taskSeconds - timeline[0].taskSeconds,
      frameMs: stats(frames),
      reportIntervalMs: stats(blocks.slice(1).map((r, i) => r.received - blocks[i].received)),
      gapFrames: sum('gapFrames'),
      clips: sum('clipped'),
      peak: stats(blocks.map((b) => b.peak)),
      maxSilentMs: (1000 * Math.max(0, ...blocks.map((b) => b.longestSilentFrames))) / sampleRate,
      strikes: auditions.length,
      missed: auditions.filter((x) => x === null).length,
      losses,
      blips: timeline.filter((r) => r.blip).length,
      missedBlips: timeline.filter((r) => r.blip && r.blip.peakObserved < 0.3).length,
      failure,
      errors
    };
    const v = summary;
    const checks = {
      navigation: !failure && v.distinctViews === 6 && v.closed > 0 && v.spectrum.max > 0,
      edits: v.edits > 0,
      audio:
        v.coverage >= 0.9 && !v.gapFrames && !v.clips && v.maxSilentMs <= 120 && !v.engineStops,
      drive:
        v.rpm.max - v.rpm.min > 100 &&
        v.gear.max > 0 &&
        v.master.max > v.master.min &&
        v.blips > 0 &&
        !v.missedBlips,
      music: v.voices.max > v.voices.min && v.strikes > 0 && !v.missed && !losses.length,
      errors: !errors.length
    };
    console.log(summary, checks);
    fs.writeFileSync(
      process.env.APEX_CONTINUITY_OUTPUT || 'results.json',
      JSON.stringify({ summary, checks, timeline, blocks, digests }, null, 2) + '\n'
    );
    assert(Object.values(checks).every(Boolean));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
