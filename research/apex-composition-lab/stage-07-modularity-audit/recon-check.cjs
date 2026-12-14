'use strict';

/* Stage 07 browser and offline audio trials. Run from a full reference checkout. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const graphs = require('./recon-graphs.cjs');
const app = '/research/apex-composition-lab/stage-07/';
const root = path.resolve(process.env.APEX_ROOT || path.resolve(__dirname, '../../..'));
const output = path.join(__dirname, 'recon');
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const api = fs.readFileSync(path.join(__dirname,'recon-harness.js'),'utf8');

const server = http.createServer((req,res)=>{
  const route = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file = path.resolve(root, '.'+route+(route.endsWith('/')?'index.html':''));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type', {'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(file)] || 'application/octet-stream');
  const content = fs.readFileSync(file);
  if (route === app && req.url.includes('audit=1')) {
    const html=content.toString();
    assert(html.includes(anchor), 'Expected reference startup anchor');
    return res.end(html.replace(anchor, anchor+String.fromCharCode(10)+api+String.fromCharCode(10)));
  }
  res.end(content);
});

function readPCM(floats) {
  return Buffer.from(new Float32Array(floats).buffer);
}

function wav(floats, rate) {
  const bytes = readPCM(floats);
  const header = Buffer.alloc(44);
  header.write('RIFF',0);
  header.writeUInt32LE(36 + bytes.length,4);
  header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);
  header.writeUInt16LE(3,20); // IEEE float32, preserves measured samples.
  header.writeUInt16LE(1,22);
  header.writeUInt32LE(rate,24);
  header.writeUInt32LE(rate*4,28);
  header.writeUInt16LE(4,32);
  header.writeUInt16LE(32,34);
  header.write('data',36);
  header.writeUInt32LE(bytes.length,40);
  return Buffer.concat([header,bytes]);
}

async function main() {
  fs.mkdirSync(output,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try {
    const url = 'http://127.0.0.1:'+server.address().port+app;
    const page = await browser.newPage({viewport:{width:1500,height:900}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url+'?audit=1');
    const data = await page.evaluate(async graphs=>window.runRecon(graphs), graphs);
    data.chromium = browser.version();
    for (const [key, trial] of Object.entries(data.trials)) {
      const {preset} = trial;
      const presetPath = path.join(output,key+'-preset.json');
      fs.writeFileSync(presetPath,JSON.stringify(preset,null,2)+'\n');
      delete trial.preset;
      trial.preset = 'recon/'+key+'-preset.json';
      if (trial.pcm) {
        const pcm = trial.pcm;
        fs.writeFileSync(path.join(output,key+'-reference.wav'),wav(pcm.reference,pcm.rate));
        trial.audioA = 'recon/'+key+'-reference.wav';
        trial.audioB = pcm.metrics.peak === 0 ? trial.audioA : 'recon/'+key+'-graph.wav';
        if (pcm.metrics.peak !== 0) fs.writeFileSync(path.join(output,key+'-graph.wav'),wav(pcm.graph,pcm.rate));
        trial.pcm = { fixture: pcm.fixture, rate: pcm.rate, duration: pcm.reference.length/pcm.rate, ...pcm.metrics,
          sharedFile: trial.audioA===trial.audioB };
      }
    }
    // Uninstrumented page validates native import, editor catalog and round-trip export.
    const live = await browser.newPage({viewport:{width:1500,height:900}, acceptDownloads:true});
    live.on('pageerror',e=>errors.push(e.message));
    await live.goto(url);
    await live.locator('#studioWelcome').click();
    await live.getByRole('button',{name:'Patch Studio',exact:true}).click();
    for (const [key, trial] of Object.entries(data.trials)) {
      await live.locator('#studioImportFile').setInputFiles(path.join(__dirname,trial.preset));
      await live.locator('#studioPatchName').filter({hasText:trial.name}).waitFor({state:'attached',timeout:5000});
      await live.evaluate(()=>{
        const click=HTMLAnchorElement.prototype.click;
        window.exportedTrial = new Promise(resolve=>{
          HTMLAnchorElement.prototype.click = function(){
            if(this.download==='apex-composition.json'){
              HTMLAnchorElement.prototype.click=click;
              resolve(fetch(this.href).then(r=>r.json()));
            }else click.call(this);
          };
        });
      });
      await live.evaluate(()=>document.querySelector('#studioExport').click());
      const exported = await live.evaluate(()=>Promise.race([window.exportedTrial,
        new Promise((_,reject)=>setTimeout(()=>reject(Error('Export did not supply an APEX preset')),2500))]));
      const expected = JSON.parse(fs.readFileSync(path.join(output,key+'-preset.json'),'utf8'));
      assert.deepEqual(exported.wireGraph, expected.wireGraph);
      assert.deepEqual(exported.studioPatch, expected.studioPatch);
      trial.productionImportExport = true;
    }
    await live.evaluate(()=>document.querySelector('#wireToolbarAdd').click());
    await live.evaluate(()=>{const search=document.querySelector('#wireQuickSearch');search.value='Multiply';search.dispatchEvent(new Event('input'));});
    const catalog = await live.locator('#wireQuickResults option').allTextContents();
    assert(catalog.some(n=>n.trim()==='Multiply'));
    data.catalogExample = catalog;
    data.pageErrors = errors;
    assert.deepEqual(errors, []);
    for (const key of ['labour','limiter','banks']) assert(data.trials[key].maxError <= 1e-12,key);
    for (const key of ['labour','limiter','banks']) assert(data.trials[key].pcm.peak <= 1e-6,key+' PCM');
    assert(data.trials.coasting.supplement.bareMaxError <= 1e-12);
    assert(data.trials.coasting.maxError > .05);
    assert(data.gaps.eventPortRejected && data.gaps.typedSpeedRejected);
    fs.writeFileSync(path.join(__dirname,'recon-results.json'),JSON.stringify(data,null,2)+'\n');
    fs.writeFileSync(path.join(__dirname,'recon-results.js'),'window.auditRecon='+JSON.stringify(data)+';\n');
    for (const [key,t] of Object.entries(data.trials)) console.log(key,t.maxError,t.pcm?.peak,t.productionImportExport);
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
