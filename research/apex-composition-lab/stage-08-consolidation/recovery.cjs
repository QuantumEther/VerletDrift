const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.APEX_ROOT || 'http://127.0.0.1:4510/research/apex-composition-lab/';

async function test() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-gpu', '--disable-webgl']
  });
  const result = { errors: [], browser: browser.version() };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (e) => {
      result.errors.push(e.message);
      console.error(e.stack);
    });
    const editor = page.frameLocator('#engine');
    const view = (pageId) => page.locator('nav [data-page="' + pageId + '"]').click();
    await page.goto(base + 'stage-08/?instrument=filter');
    await editor.locator('#wireToolbarAdd').click();
    await editor.locator('#wireQuickSearch').fill('Throttle');
    assert.equal(await editor.locator('#wireQuickResults').inputValue(), 'Control:throttle');
    await editor.locator('#a8NodeHelp').click();
    await editor.getByText('Find a related example', { exact: true }).click();
    await page.locator('.inst-detail h1').getByText('Throttle-controlled filter').waitFor();
    await view('mixer');
    await page.locator('#paths button').filter({ hasText: 'Pin to Cockpit' }).first().click();
    await view('cockpit');
    const field = page.locator('#macros [data-instrument] input').first();
    const oldValue = await field.inputValue();
    await field.press(+oldValue > 0 ? 'ArrowLeft' : 'ArrowRight');
    result.pinnedValue = await field.inputValue();
    assert.notEqual(result.pinnedValue, oldValue);
    await page.click('#undo');
    await field.blur();
    await page.waitForFunction(
      (value) => document.querySelector('#macros [data-instrument] input')?.value === value,
      oldValue
    );
    result.undo = true;
    await page.click('#finder');
    await editor.locator('#apexFinderQuery').press('Escape');
    await page.locator('#cockpit:visible').waitFor();
    result.finderCancelled = true;
    await page.click('#open');
    await page
      .locator('.inst-dialog input[type=file]')
      .setInputFiles(path.join(__dirname, 'instruments/bank-v4.json'));
    await page.getByRole('button', { name: 'Open file', exact: true }).click();
    await view('library');
    const bank = page.locator('#samples');
    assert.match(await bank.innerText(), /Missing first.wav, second.wav/);
    const buffer = fs.readFileSync(
      path.join(__dirname, '../stage-07-phase-iv/blip-generated-comparison.wav')
    );
    for (const file of ['first.wav', 'second.wav']) {
      const picker = page.waitForEvent('filechooser');
      await bank.getByText('Reconnect files').click();
      await (await picker).setFiles({ name: file, mimeType: 'audio/wav', buffer });
      await page.waitForFunction(
        (file) =>
          stage08.studio
            .motionAudio()
            ?.banks.get('Foley')
            ?.some((item) => item.file === file),
        file
      );
      await page.waitForFunction(
        (file) => !document.querySelector('#samples').textContent.includes(file),
        file
      );
      result[file] = await bank.innerText();
    }
    assert.match(result['first.wav'], /Missing second.wav/);
    assert.doesNotMatch(result['second.wav'], /Missing/);
    result.roots = await page.evaluate(() =>
      stage08.studio
        .motionAudio()
        .banks.get('Foley')
        .map((x) => [x.file, x.root])
    );
    assert.deepEqual(result.roots, [
      ['first.wav', 60],
      ['second.wav', 72]
    ]);
    await view('cockpit');
    await page.click('#hear');
    await page.waitForFunction(() =>
      [...stage08.studio.motionAudio().active].some((v) => v.sample?.file === 'second.wav')
    );
    result.triggered = 'second.wav';
    await page.waitForTimeout(450);
    await page.goto(base + 'stage-08/');
    await page.locator('#restore').click();
    await page.waitForFunction(() => stage08.studio.data().name === 'Missing second strike');
    await view('library');
    await page.waitForFunction(() =>
      document.querySelector('#samples').textContent.includes('Missing first.wav, second.wav')
    );
    result.restart = 'Metadata recovered, original files need reconnection';
    assert.deepEqual(result.errors, []);
    fs.writeFileSync(path.join(__dirname, 'recovery.json'), JSON.stringify(result, null, 2) + '\n');
  } finally {
    console.log(result);
    await browser.close();
  }
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
