'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const repository = path.resolve(__dirname, '../../..');
const stagePath = '/research/apex-composition-lab/stage-07/';
const entry = path.join(repository, stagePath, 'index.html');
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const probe = `
window.conflictProbe = {
  WIRE19, STATE, studio, wireFrame, wireManual, wireRead, ensureAudio,
  wirePrepareGraph, wireApply, wireEvaluate, presetSnapshot, presetApply, presetTranslate, eb7Mode,
  audioState: () => ({ master: MASTER?.gain.value, studioReturn: studioReturn?.gain.value, now: AC?.currentTime, context: AC?.state, scheduledMaster: window.lastMasterTarget }),
  watchMaster: () => {
    const observed = MASTER.gain;
    const setTarget = observed.setTargetAtTime.bind(observed);
    observed.setTargetAtTime = (value, start, tau) => {
      window.lastMasterTarget = value;
      return setTarget(value, start, tau);
    };
  }
};`;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wav': 'audio/wav' };
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const filename = path.join(repository, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
  if (!filename.startsWith(repository + path.sep) || !fs.existsSync(filename)) {
    return response.writeHead(404).end();
  }

  response.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
  const content = fs.readFileSync(filename);
  if (filename === entry) {
    assert.equal(content.toString().split(anchor).length, 2);
    return response.end(content.toString().replace(anchor, anchor + probe));
  }
  response.end(content);
});

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-gpu', '--disable-webgl', '--autoplay-policy=no-user-gesture-required']
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port + stagePath);
    await page.locator('#exploreApex').click();
    await page.evaluate(() => {
      const h = conflictProbe;
      const range = id => document.getElementById(id);
      window.setBase = (id, value, event = 'input') => {
        range(id).value = String(value);
        range(id).dispatchEvent(new Event(event, { bubbles: true }));
      };
      window.constant = (suffix, value, unit = 'ratio') => ({
        id: 'node-' + suffix, kind: 'constant', unit, value
      });
      window.wireGraph = (nodes = [], links = []) => {
        h.wireApply(h.wirePrepareGraph({ version: 2, nodes, links }));
      };
      window.values = id => ({
        base: h.wireManual(id),
        effective: h.wireRead(id),
        ...h.WIRE19.readings.get(id)
      });
    });
    await page.evaluate(() => {
      const h = conflictProbe;
      h.ensureAudio().catch(error => { window.audioInitializationError = error.message; });
      h.watchMaster();
    });

    // First compare a volume edit without routes and the same edit as a source.
    const measureMaster = async () => {
      await page.waitForTimeout(350);
      return page.evaluate(() => ({ ...values('vol'), ...conflictProbe.audioState() }));
    };

    await page.evaluate(() => setBase('vol', .8));
    const standalone = await measureMaster();
    await page.evaluate(() => wireGraph([], [{ source: 'vol', target: 'ebLevel' }]));
    await page.evaluate(() => setBase('vol', .4));
    const asSource = await measureMaster();
    await page.evaluate(() => setBase('vol', .3));
    const asSourceSecond = await measureMaster();
    await page.evaluate(() => wireGraph([constant('level', .65)], [{ source: 'node-level', target: 'vol' }]));
    const asTarget = await measureMaster();
    await page.evaluate(() => setBase('vol', .45));
    const changedFallback = await measureMaster();
    await page.evaluate(() => wireGraph([constant('level', .65)], [{ source: 'node-level', target: 'vol', muted: true }]));
    const muted = await measureMaster();

    const traces = await page.evaluate(() => {
      const h = conflictProbe;
      const patch = h.presetSnapshot();
      const ids = ['v12Coupling', 'rbResonance', 'rbImprint'];
      const coupling = () => Object.fromEntries(ids.map(id => [id, values(id)]));

      wireGraph([constant('level', .65)], [{ source: 'node-level', target: 'vol' }]);
      const saved = h.presetSnapshot();
      saved.settings.vol = '0.75';
      h.presetApply(structuredClone(saved));
      const restored = values('vol');
      wireGraph();
      const restoredBase = values('vol');

      const initial = coupling();
      setBase('v12Couple', 'both', 'change');
      setBase('v12Coupling', .8);
      const macro = coupling();
      wireGraph([constant('resonance', .7)], [{ source: 'node-resonance', target: 'rbResonance' }]);
      setBase('v12Coupling', .6);
      const macroWithCable = coupling();
      setBase('rbResonance', .12);
      setBase('rbImprint', .18);
      const savedCoupling = h.presetSnapshot();
      setBase('v12Coupling', .9);
      h.presetApply(structuredClone(savedCoupling));
      const restoredCoupling = coupling();
      wireGraph();
      const removedCable = coupling();
      setBase('v12Coupling', .5);
      const editedAgain = coupling();
      h.presetApply(patch);

      const reject = fn => { try { fn(); } catch (error) { return error.message; } return null; };
      const multiple = reject(() => wireGraph([constant('a', .1), constant('b', .2)], [
        { source: 'node-a', target: 'vol' }, { source: 'node-b', target: 'vol' }
      ]));
      const sourceOnlyWrite = reject(() => wireGraph([constant('a', .1)], [
        { source: 'node-a', target: 'v12Coupling' }
      ]));
      const downstreamFromTarget = [{ source: 'node-master', target: 'vol' }, { source: 'vol', target: 'ebLevel' }];
      wireGraph([{ id: 'node-master', kind: 'multiplyAdd', a: 0.5, b: 1, c: 0.6 }], downstreamFromTarget);
      const saturated = { master: values('vol'), primary: values('ebLevel') };

      const { empty, make, link } = ApexStudioModel;
      const studioPatch = {
        ...empty(), name: 'Conflict probe',
        nodes: [make('e3-testgain', 'gain', { gain: .3 }), make('e3-othergain', 'gain')],
        links: [{ ...link('vol', 'e3-testgain', 'gain'), level: 0 }]
      };
      h.studio.restore(h.studio.prepare(studioPatch));
      const edge = h.studio.links()[0];
      const bridge = { serializedCableLevel: edge.level, ...h.studio.signalMotion(edge) };
      const studioMultiple = reject(() => h.studio.prepare({
        ...studioPatch, links: [...studioPatch.links, link('ebLevel', 'e3-testgain', 'gain')]
      }));
      const reverse = reject(() => wireGraph([], [{ source: 'e3-testgain', target: 'vol' }]));

      wireGraph();
      const bridgeFallback = h.studio.signalMotion(h.studio.links()[0]).applied;
      h.presetApply(patch);

      const registry = [...h.WIRE19.controls.entries()].map(([id, control]) => ({
        id, name: control.name, acceptedStockInput: control.target, unit: control.unit,
        min: control.limits.low, max: control.limits.high, step: control.limits.step,
        base: h.wireManual(id), effective: h.wireRead(id),
        persistedBase: Object.hasOwn(patch.settings, id),
        persistedAnalysis: Object.hasOwn(patch.analysis, id)
      }));
      return {
        preset: { restored, restoredBase },
        coupling: { initial, macro, macroWithCable, restoredCoupling, removedCable, editedAgain },
        rejection: { multiple, sourceOnlyWrite, studioMultiple, reverse },
        saturated, bridge, bridgeFallback, registry
      };
    });

    const musical = await page.evaluate(() => {
      const h = conflictProbe;
      const installed = h.presetSnapshot();
      const read = () => ({
        activeScale: h.eb7Mode()[0], activeDegrees: h.eb7Mode()[2],
        displayedDegrees: document.querySelector('#eb7Degrees').value
      });

      document.querySelector('#eb7Degrees').value = '0,117,471,690';
      document.querySelector('#eb7Apply').click();
      const beforeSave = read();
      const saved = h.presetSnapshot();
      document.querySelector('#eb7Scale').dispatchEvent(new Event('change'));
      h.presetApply(saved);
      const afterRestore = read();
      h.presetApply(installed);

      const cents = document.querySelector('#eb6VoiceCents0');
      const ratio = document.querySelector('#eb2VoiceRatio0');
      const effectiveCents = () => 1200 * Math.log2(Number(ratio.value));
      cents.value = '173.64';
      cents.dispatchEvent(new Event('change', { bubbles: true }));
      const v6Saved = h.presetSnapshot();
      const beforeV6 = effectiveCents();
      // The custom ratio <option> exists only after a manual cents edit. Drop it
      // to reproduce the preset import against an unedited choice list.
      const custom = ratio.options[ratio.selectedIndex];
      assertCustom(custom);
      function assertCustom(option) {
        if (option.dataset.eb6 !== 'custom') throw Error('Expected custom ratio option');
      }
      custom.remove();
      h.presetApply(h.presetTranslate(v6Saved).p);
      const afterV6 = { inputCents: Number(cents.value), effectiveCents: effectiveCents() };
      h.presetApply(installed);

      return {
        beforeSave,
        persistedDegrees: saved.settings.eb7Degrees,
        afterRestore,
        customV6: { beforeCents: beforeV6, restoredInputCents: afterV6.inputCents, restoredEffectiveCents: afterV6.effectiveCents }
      };
    });

    const near = (actual, expected, tolerance = 1e-10) => {
      assert(Math.abs(actual - expected) <= tolerance, `Expected ${expected}, got ${actual}`);
    };
    near(standalone.scheduledMaster, .8 * .65);
    near(asSource.effective, .4);
    near(asSourceSecond.effective, .3);
    near(asSource.scheduledMaster, .8 * .65);
    near(asSourceSecond.scheduledMaster, .4 * .65);
    near(asTarget.scheduledMaster, .65 * .65);
    near(changedFallback.effective, .65);
    near(muted.scheduledMaster, .45 * .65);
    near(traces.preset.restored.base, .75);
    near(traces.preset.restored.effective, .65);
    near(traces.preset.restoredBase.effective, .75);
    near(traces.coupling.macroWithCable.rbResonance.base, .3);
    near(traces.coupling.macroWithCable.rbResonance.effective, .7);
    near(traces.coupling.restoredCoupling.rbResonance.base, .12);
    near(traces.coupling.restoredCoupling.rbImprint.base, .18);
    near(traces.coupling.removedCable.rbResonance.effective, .12);
    near(traces.coupling.editedAgain.rbResonance.base, .25);
    near(traces.saturated.master.raw, 1.1);
    near(traces.saturated.primary.effective, 1);
    assert.equal(traces.bridge.serializedCableLevel, 0);
    near(traces.bridge.applied, 1);
    near(traces.bridgeFallback, .45);
    assert(Object.values(traces.rejection).every(Boolean));
    assert.equal(musical.beforeSave.activeScale, 'custom');
    assert.equal(musical.persistedDegrees, '0,117,471,690');
    assert.equal(musical.afterRestore.activeScale, 'rast');
    assert.equal(musical.afterRestore.displayedDegrees, musical.persistedDegrees);
    near(musical.customV6.beforeCents, 173.64);
    near(musical.customV6.restoredInputCents, 173.64);
    assert(Math.abs(musical.customV6.restoredEffectiveCents - 173.64) > 1);
    assert.deepEqual(errors, []);

    const { registry, ...observed } = traces;
    fs.writeFileSync(path.join(__dirname, 'conflict-registration.json'), JSON.stringify(registry, null, 2) + '\n');
    const result = {
      chromium: browser.version(), viewport: '1440 × 960', errors,
      master: { standalone, asSource, asSourceSecond, asTarget, changedFallback, muted },
      ...observed, musical
    };
    fs.writeFileSync(path.join(__dirname, 'conflict-probe-results.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
