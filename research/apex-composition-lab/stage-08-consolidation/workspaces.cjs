// Run from the repository root with a static server listening on APEX_ROOT.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.APEX_ROOT || 'http://127.0.0.1:4510/research/apex-composition-lab/';
const directory = process.env.RESULTS_DIR || __dirname;
const results = { errors: [], failed: [], screens: [], workspaces: [] };
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-gpu', '--disable-webgl']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(35000);
    page.on('pageerror', (e) => {
      results.errors.push(e.message);
      console.error(e.stack);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) results.failed.push(new URL(r.url()).pathname);
    });
    const view = async (id) => {
      await page.click('nav [data-page="' + id + '"]');
      await page.waitForFunction((id) => document.body.dataset.workspace === id, id);
      results.workspaces.push(id);
    };
    const shot = async (name) => {
      await page.screenshot({ path: path.join(directory, name + '.jpg'), quality: 87 });
      results.screens.push(name);
    };
    await page.goto(base + 'stage-08/?instrument=filter');
    await page.waitForFunction(() => window.stage08?.studio.data().name === 'Throttle-controlled filter');
    await page.waitForTimeout(500);
    await shot('editor');
    const active = await page.evaluate(() => {
      const { win, native } = stage08;
      win.stage8Canvas.ui.canvas.inspectNode('e3-sweep');
      native('wireZoomReset').click();
      return win.stage8Canvas.ui.scope.id;
    });
    await view('cockpit');
    for (const [width, height] of [
      [2560, 1440],
      [1920, 1080],
      [1440, 960],
      [1280, 800]
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(120);
      const layout = await page.evaluate(() => {
        const c = document.querySelector('#cockpit');
        return [c.scrollHeight - c.clientHeight, c.scrollWidth - c.clientWidth];
      });
      (results.overflow ??= []).push({ width, height, layout });
      assert.deepEqual(layout, [0, 0]);
    }
    await page.click('#power');
    await page.waitForFunction(() => stage08.api.session.snapshot().running);
    await page.click('#hear');
    await page.waitForFunction(() => stage08.studio.motionAudio()?.active.size > 0);
    await page.keyboard.down('w');
    await page.waitForFunction(() => stage08.api.session.snapshot().rpm > 1800);
    await page.waitForTimeout(180);
    results.drive = await page.evaluate(() => stage08.api.session.snapshot());
    await shot('cockpit');
    await page.keyboard.up('w');
    await page.waitForFunction(() => stage08.api.session.snapshot().rawThrottle === 0);
    await view('analysis');
    await page.waitForFunction(() => document.querySelector('#sample').textContent.includes('Hz/bin'));
    await page.click('#frequency');
    await page.click('#hold');
    await page.click('#compare');
    await page.selectOption('#trace', 'Spectral history');
    await page.waitForTimeout(300);
    await shot('analysis');
    results.analysis = await page.locator('#sample').innerText();
    assert.match(results.analysis, /Frozen/);
    await page.click('#hold');
    await page.click('#pause');
    await page.waitForFunction(() => document.querySelector('#sample').textContent.includes('Paused'));
    await page.click('#pause');
    await page.selectOption('#signal', 'studio');
    await page.waitForFunction(() => document.querySelector('#sample').textContent.includes('Live'));
    await view('library');
    results.resources = await page.locator('#resources tr').count();
    assert.ok(results.resources >= 11);
    await view('editor');
    assert.equal(await page.evaluate(() => stage08.win.stage8Canvas.ui.scope.id), active);
    results.selectionRestored = true;
    await view('mixer');
    await page.locator('#mix-vol').press('ArrowLeft');
    await page.waitForFunction(() => stage08.api.session.snapshot().master.base === 0.69);
    await page.waitForTimeout(500);
    await page.click('#undo');
    await page.waitForFunction(() => stage08.api.session.snapshot().master.base === 0.7);
    results.masterUndo = true;
    await page.fill('#match', 'Primary Bayan level');
    await page.locator('#matches button').filter({ hasText: 'Pin to Cockpit' }).first().click();
    await view('cockpit');
    await page.waitForSelector('#macros [data-control]');
    await view('instruments');
    await page.waitForSelector('.inst-results');
    await shot('instruments');
    await view('classic');
    await view('cockpit');
    assert.equal(await page.evaluate(() => stage08.studio.data().name), 'Throttle-controlled filter');
    await page.click('#power');
    assert.deepEqual(results.errors, []);
    assert.deepEqual(
      results.failed.filter((p) => !p.endsWith('.wav') && !p.endsWith('.mp3')),
      []
    );
    results.completed = true;
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(directory, 'workspaces.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(results);
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
