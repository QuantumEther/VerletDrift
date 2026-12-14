'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const inventory = require('../stage-07-modularity-audit/controls.json');
const root = process.env.APEX_REPO || path.resolve(__dirname, '../../..');
const stage = '/research/apex-composition-lab/stage-07/';
const entry = path.join(root, stage, 'index.html');
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.wav':'audio/wav'};
const probe = `
window.parameterProbe = {
  WIRE19, STATE, COAST, EB7, RB, SP, ensureAudio, eb7Init, eb7Update, coastUpdate, coastLoad, rbInit, rbUpdate, spatialUpdate,
  wireEvaluate, wireRead, wireManual, wirePrepareGraph, wireApply, wireQuantity, wireUnit,
  presetSnapshot, presetApply, presetTranslate, environmentParams,
  audio: () => ({FX,ENV_FX,AC}),
};
`;
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const filename = path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
  if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename)) return response.writeHead(404).end();
  response.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
  const content = fs.readFileSync(filename);
  if (filename === entry) {
    assert.equal(content.toString().split(anchor).length, 2);
    return response.end(content.toString().replace(anchor,anchor + probe));
  }
  response.end(content);
});

async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960}});
    const pageErrors = [];
    page.on('pageerror',error => pageErrors.push(error.message));
    await page.addInitScript(() => {
      const applied = new WeakMap();
      const original = AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime = function(value, start, tau) {
        const answer = original.call(this,value,start,tau);
        if (arguments.length >= 3) applied.set(this,{value,start,tau});
        return answer;
      };
      window.parameterTargets = applied;
    });
    page.on('console',message=>{if(message.text().startsWith('APEX probe'))console.log(message.text());});
    await page.goto('http://127.0.0.1:' + server.address().port + stage);
    await page.locator('#exploreApex').click();
    await page.evaluate(async () => {
      const h = window.parameterProbe;
      await h.ensureAudio();
      const {sampleRate} = h.audio().AC;
      const samples = sampleRate * 3;
      const wav = new ArrayBuffer(44 + samples*2);
      const v = new DataView(wav);
      const text = (index, value) => [...value].forEach((letter,j) => v.setUint8(index+j, letter.charCodeAt(0)));
      text(0,'RIFF');v.setUint32(4,wav.byteLength-8,true);text(8,'WAVE');text(12,'fmt ');
      v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true);
      v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
      text(36,'data');v.setUint32(40,samples*2,true);
      for(let n=0;n<samples;n++) v.setInt16(44+2*n,Math.round(6000*Math.sin(2*Math.PI*193*n/sampleRate)),true);
      await h.coastLoad(new File([wav],'coasting-loop.wav',{type:'audio/wav'}));
    });
    const results = await page.evaluate(() => {
      const h = window.parameterProbe;
      const get = id => document.getElementById(id);
      const {FX,ENV_FX,AC} = h.audio();
      const last = param => window.parameterTargets.get(param);
      const update = (id, value, event = 'input') => {
        const input = get(id);
        input.value = String(value);
        input.dispatchEvent(new Event(event,{bubbles:true}));
        h.wireEvaluate(0);
      };
      const forceMaqam = () => {h.EB7.last=0;h.eb7Update(20);};
      const observedParam = param => {
        const scheduled = last(param);
        return scheduled ? {value:scheduled.value,schedule:scheduled} : {value:param.value};
      };
      const coastRead = () => {
        h.COAST.blend = .5;
        // The bounded probe fixes blend and dt to isolate the final knob → gain binding.
        h.coastUpdate(0);
        return observedParam(h.COAST.g.gain);
      };
      const live = () => {
        forceMaqam();
        return h.EB7.v[1];
      };
      console.log('APEX probe audio ready');
      function rightRead(param) {
        h.RB.pressure=.15;
        h.RB.pulse=.5;
        h.RB.last=0;
        h.rbUpdate(50);
        return param ? {...observedParam(param),pressure:h.RB.pressure} : {value:h.RB.pressure};
      }
      function spatialRead(param) {
        h.SP.last=0;h.spatialUpdate(50);
        return observedParam(param);
      }

      const road = [...h.SP.routes.values()].find(route => route.key === 'road');
      h.eb7Init();
      h.rbInit();
      h.RB.bank.set(55,{m:55,f:193,b:h.COAST.buffer,scale:1,a:[1,0,0,0,0,0]});
      const eqRows = [['bass',4],['mid',-5],['treble',6]].map(([id,base]) => ({
        id,base,driven:base+1,consumer:'applyFX → FX.'+id+'.gain',indirect:'Engine FX processed route, bypass leaves the target prepared',
        measure:() => observedParam(FX[id].gain),predict:value=>value
      }));
      const v7Buses = [['Engine',.62],['Primary',.63],['Legacy',.69],['Room',.51],['Harmony',.52]].map(([id,base]) => ({
        id:'eb7'+id,base,driven:base-.2,setup:'v7',consumer:'eb7Mixer → EB7.b.'+id+'.gain',
        indirect:'V7 cross-bus mix. V7 enable and solo decide use',
        measure:() => {forceMaqam();return observedParam(h.EB7.b[id].gain)},predict:value=>value
      }));
      const cases = [...eqRows,
        {id:'hp',base:300,driven:240,consumer:'applyFX → FX.hp.frequency',indirect:'High-pass corner in processed engine chain',measure:()=>observedParam(FX.hp.frequency),predict:value=>value},
        {id:'lp',base:2600,driven:3500,consumer:'applyFX → FX.lp.frequency',indirect:'Low-pass in processed chain, limited by 0.48 × sample rate',measure:()=>observedParam(FX.lp.frequency),predict:value=>Math.min(AC.sampleRate*.48,value)},
        {id:'wet',base:.35,driven:.4,consumer:'applyFX → FX.wet.gain and FX.dry.gain',indirect:'Complementary engine convolver blend',
          measure:()=>({...observedParam(FX.wet.gain),other:observedParam(FX.dry.gain).value}),predict:value=>value,predictOther:value=>1-value},
        {id:'decay',base:1.1,event:'change',consumer:'makeRoom → FX.conv.buffer',indirect:'Length of generated deterministic engine impulse response',
          measure:()=>({value:FX.conv.buffer.length}),predict:value=>Math.round(value*AC.sampleRate)},
        {id:'envPreset',base:'cabin',consumer:'applyEnvironment → ENV_FX.low.frequency',indirect:'Preset also requests a shelf gain and reflection delay tap set',measure:()=>observedParam(ENV_FX.low.frequency),predict:value=>h.environmentParams(value,1,1,0).cut},
        {id:'envDistance',base:5,driven:8,setup:'environment',consumer:'applyEnvironment → ENV_FX.distance.gain',indirect:'Shared direct and reflection injection level',
          measure:()=>observedParam(ENV_FX.distance.gain),predict:value=>value**-.85},
        {id:'envPan',base:-.55,driven:.35,setup:'environment',consumer:'applyEnvironment → ENV_FX.pan.pan',indirect:'Direct engine path; reflection taps retain their own pan',
          measure:()=>observedParam(ENV_FX.pan.pan),predict:value=>value},
        {id:'envAmount',base:.5,driven:.65,setup:'environment',consumer:'applyEnvironment → ENV_FX.taps[0].g.gain',indirect:'All reflection gains and direct signal trim use environment amount',
          measure:()=>({...observedParam(ENV_FX.taps[0].g.gain),other:observedParam(ENV_FX.direct.gain).value}),predict:value=>.16*value,predictOther:value=>1-(.16+.12+.08)*value*.30},
        ...v7Buses,
        {id:'eb7Tonic',base:275,driven:310,setup:'v7',consumer:'eb7RootTarget → EB7.root and voice-2 oscillator target',
          indirect:'Shared tonic is available separately in V7-sync mode',measure:()=>({...observedParam(live().osc[0].frequency),other:h.EB7.root}),predict:value=>value*2**(350/1200),predictOther:value=>value},
        {id:'eb7Register',base:1,driven:-1,setup:'v7',consumer:'eb7RootTarget → EB7.root and voice-2 oscillator target',
          indirect:'Octave transposition applies to whole V7 root',measure:()=>({...observedParam(live().osc[0].frequency),other:h.EB7.root}),predict:value=>220*2**(value+350/1200),predictOther:value=>220*2**value},
        {id:'eb7Ratio',base:5.5,driven:3.5,setup:'v7-engine',consumer:'eb7RootTarget → EB7.root and voice-2 oscillator target',
          indirect:'Engine-root mode uses the 930 rpm stopped fallback and selected cylinder count',measure:()=>({...observedParam(live().osc[0].frequency),other:h.EB7.root}),
          predict:value=>Math.max(10,930*4*value/120)*2**(350/1200),predictOther:value=>Math.max(10,930*4*value/120)},
        {id:'eb7Cents1',base:137.25,setup:'v7',consumer:'eb7Update → EB7.v[1].osc[0].frequency',indirect:'Cents offsets multiply the fixed V7 root and preserve fractional pitch values',
          measure:()=>observedParam(live().osc[0].frequency),predict:value=>220*2**(value/1200)},
        {id:'eb7Glide',base:135,driven:190,setup:'v7',consumer:'eb7Update → EB7.v[1].osc[0].frequency scheduling τ',indirect:'Same portamento τ applies to synth oscillators, sample playback uses τ when compatible',
          measure:()=>{const scheduled=last(live().osc[0].frequency);return {value:scheduled.tau,schedule:scheduled}},predict:value=>Math.max(.005,value/3000)},
        {id:'eb7Gain1',base:.55,driven:.8,setup:'v7',consumer:'eb7Update → EB7.v[1].out.gain',indirect:'Per-voice gain shares denominator with other active voices and the drone',
          measure:()=>observedParam(live().out.gain),predict:value=>value/(3+value+.32)*.85},
        {id:'eb7Morph',base:.52,driven:.35,setup:'v7-blend',consumer:'eb7Update → EB7.v[1].g[1..2].gain',indirect:'Complementary additive blend. Sine or sampled voices bypass this blend',
          measure:()=>({...observedParam(live().g[1].gain),other:observedParam(live().g[2].gain).value}),predict:value=>value,predictOther:value=>1-value},
        {id:'coastLevel',base:.45,driven:.58,consumer:'coastUpdate → COAST.g.gain',indirect:'Blend × calibrated recording gain reaches the road spatial bus, bypassing engine FX',
          measure:coastRead,predict:value=>.5*value*h.COAST.scale},
        {id:'spImmersion',base:.7,driven:.45,setup:'space',consumer:'spatialUpdate → road wet.gain',indirect:'Spatial matrix depends on width and output mode',
          measure:()=>spatialRead(road.wet.gain),predict:value=>.92*h.wireRead('spWidth_road')*value},
        {id:'spWidth_road',base:.8,driven:.34,setup:'space',consumer:'spatialUpdate → road wet.gain',indirect:'Also sets leg pan and direct gain',
          measure:()=>spatialRead(road.wet.gain),predict:value=>.92*h.wireRead('spImmersion')*value},
        {id:'spPan_road',base:-.4,driven:.3,setup:'space',consumer:'spatialUpdate → road PannerNode.positionX',indirect:'Projects angle onto depth-scaled distance; also offsets reflection pan',
          measure:()=>spatialRead(road.p.positionX),predict:value=>Math.sin(value*Math.PI*.45)*(1+2*h.wireRead('spDepth')*h.wireRead('spDist_road'))},
        {id:'spDist_road',base:.75,driven:.35,setup:'space',consumer:'spatialUpdate → road PannerNode.positionZ',indirect:'Depth multiplies per-road distance before HRTF calculation',
          measure:()=>spatialRead(road.p.positionZ),predict:value=>-(1+2*h.wireRead('spDepth')*value)},
        {id:'spDiffuse',base:.75,driven:.45,setup:'space',consumer:'spatialUpdate → road PannerNode direct branch gain',indirect:'Diffuse level also changes the reflection path',
          measure:()=>spatialRead(road.pg.gain),predict:value=>(1-value)*.75},
        {id:'spReflections',base:.65,driven:.4,setup:'space',consumer:'spatialUpdate → road diffuse branch gain',indirect:'Also scales late reflection legs',
          measure:()=>spatialRead(road.diff.gain),predict:value=>(.20+.70*h.wireRead('spDiffuse'))*(.65+.35*value)},
        ...[['rbLevel',.9,h.RB.bus.gain],['rbImprint',.48,h.RB.imprint.gain],['rbResonance',.65,h.RB.res.gain]]
          .map(([id,factor,param])=>({id,base:.41,driven:.6,setup:'right',consumer:'rbUpdate → right-hand '+id.slice(2)+' gain',
          indirect:'Voice rank and filtered path are separate gates; test keeps a synthetic reed loaded',measure:()=>rightRead(param),
          predict:value=>h.RB.pressure*factor*value})),
        {id:'rbInertia',base:.72,driven:.32,setup:'right',consumer:'rbUpdate → RB.pressure',indirect:'Attack pressure controls right-hand levels',
          measure:()=>rightRead(),predict:value=>.15+(.29+.12*.5*Math.exp(-.05/.16)*h.wireRead('rbShift')-.15)*(1-Math.exp(-.05/(.025+value*.32)))},
        {id:'rbShift',base:.5,driven:.7,setup:'right',consumer:'rbUpdate → RB.pressure under a prepared shift pulse',indirect:'Gear-change pulse contributes pressure before voice and resonance gains',
          measure:()=>rightRead(),predict:value=>.15+(.29+.12*.5*Math.exp(-.05/.16)*value-.15)*(1-Math.exp(-.05/(.025+h.wireRead('rbInertia')*.32)))}
      ];

      const rows = [];
      for (const spec of cases) {
        console.log('APEX probe '+spec.id);
        if (spec.setup === 'environment') update('envPreset','cabin');
        if (spec.setup === 'space') update('spOutput','headphones','change');
        if (spec.setup === 'right') {
          Object.assign(h.STATE,{mode:'running',rpm:1500,throttle:.5,gear:0});
          get('rbOn').checked=true;
          get('eb10WetSolo').checked=false;
        }
        if (spec.setup?.startsWith('v7')) {
          for (const [id,value] of [['eb7Play','chord'],['eb7Timbre',spec.setup==='v7-blend'?'reed':'sine'],
            ['eb7RootMode',spec.setup==='v7-engine'?'track':'fixed'],['ebCyl','4'],['eb7Register','0'],['eb7Tonic','220'],
            ['eb7Cents1','350'],['eb8Pattern','steady']]) update(id,value,'change');
          get('eb7On').checked = true;
          get('eb7Solo').checked = false;
          get('eb8Solo').checked = false;
          get('eb7Expression').checked = false;
          forceMaqam();
        }
        const element = get(spec.id);
        const base = () => element.type === 'range' || element.type === 'number' ? Number(element.value) : element.value;
        const snapshot = () => ({base:base(),effective:h.WIRE19.controls.has(spec.id)?h.wireRead(spec.id):base(),applied:spec.measure()});
        const original = snapshot();
        update(spec.id,spec.base,spec.event);
        const modified = snapshot();
        const expected=spec.predict(modified.effective),expectedOther=spec.predictOther?.(modified.effective);
        const preset = structuredClone(h.presetSnapshot());
        update(spec.id,original.base,spec.event);
        h.presetApply({...preset,settings:{[spec.id]:preset.settings[spec.id]}});
        // No second input event. The restore path should apply its own side effects.
        const restored = snapshot();
        const control = h.WIRE19.controls.get(spec.id);
        const unit = h.wireUnit(spec.id);
        const quantity = h.wireQuantity(spec.id,'in');
        let graph = null, graphExpected=null, graphExpectedOther;
        if (spec.driven !== undefined && control?.target) {
          const constant = {id:'node-probe-constant',kind:'constant',unit,value:spec.driven};
          h.wireApply(h.wirePrepareGraph({version:3,nodes:[constant],links:[{source:constant.id,target:spec.id}]}));
          graph = snapshot();
          graphExpected=spec.predict(graph.effective);graphExpectedOther=spec.predictOther?.(graph.effective);
          h.wireApply(h.wirePrepareGraph({version:3,nodes:[],links:[]}));
        }
        rows.push({id:spec.id,original,modified,restored,graph,unit,quantity,control:control?{target:control.target,unit:control.unit}:null,
          consumer:spec.consumer,indirect:spec.indirect,persistedField:preset.settings[spec.id],
          expected,expectedOther,graphExpected,graphExpectedOther});
        update(spec.id,original.base,spec.event);
      }
      return {rows,sampleRate:AC.sampleRate};
    });
    assert.deepEqual(pageErrors,[]);
    const near = (x,y) => typeof x === 'number' && typeof y === 'number' && Math.abs(x-y) < 1e-8;
    const byKey = new Map(inventory.filter(row => row.kind === 'adjustment').map(row => [row.key,row]));
    const merged = results.rows.map(row => {
      const originalRow = byKey.get(row.id);
      const mainApplied = near(row.modified.applied.value,row.expected);
      const mainOther = row.expectedOther === undefined || near(row.modified.applied.other,row.expectedOther);
      const changed = !near(row.original.applied.value,row.modified.applied.value) || !near(row.original.applied.other,row.modified.applied.other) &&
        row.modified.applied.other !== undefined;
      const restored = row.restored.base === row.modified.base && near(row.restored.applied.value,row.expected) &&
        (row.expectedOther === undefined || near(row.restored.applied.other,row.expectedOther));
      const graph = row.graph === null ? 'Unverified route' : (
        near(row.graph.applied.value,row.graphExpected) &&
        (row.graphExpectedOther === undefined || near(row.graph.applied.other,row.graphExpectedOther)) &&
        row.graph.base === row.modified.base && row.graph.effective !== row.modified.effective ? 'Verified' : 'Discrepancy');
      return {...row,inventoryId:originalRow?.id || '',name:originalRow?.name || row.id,behavior:originalRow?.behavior,
        previousConfidence:originalRow?.confidence || 'Unmapped',
        previousEquivalent:originalRow?.equivalent, remaining:originalRow?.limitations,
        tests:{changed,mainApplied:mainApplied&&mainOther,restored,graph},
        confidence:changed&&mainApplied&&mainOther?'High (controlled binding and scheduled target)':'Unverified discrepancy'};
    });
    const map = new Map(merged.map(row => [row.inventoryId,row]));
    const adjusted = inventory.map(row => {
      const runtime = map.get(row.id);
      return runtime ? {...row,phase3:runtime} : row;
    });
    const passed = merged.filter(row => row.confidence.startsWith('High'));
    const newlyVerified = passed.filter(row=>!row.previousConfidence.startsWith('High (observed'));
    const summary = {inventory:inventory.length,adjustments:inventory.filter(row=>row.kind==='adjustment').length,
      tested:merged.length,appliedVerified:passed.length,additionalTargetTraces:newlyVerified.length,
      newHighConfidence:passed.filter(row=>!row.previousConfidence.startsWith('High')).length,
      restoreVerified:merged.filter(row=>row.tests.restored).length, graphVerified:merged.filter(row=>row.tests.graph==='Verified').length,
      unresolved:merged.filter(row=>!row.tests.restored||!row.tests.mainApplied||!row.tests.changed||row.tests.graph==='Discrepancy')
        .map(row=>({id:row.id,...row.tests})),chromium:browser.version(),sampleRate:results.sampleRate};
    const json = value => JSON.stringify(value,null,2) + '\n';
    fs.writeFileSync(path.join(__dirname,'parameter-audit-results.json'),json({summary,rows:merged}));
    fs.writeFileSync(path.join(__dirname,'updated-inventory.json'),json(adjusted));
    const header = ['inventoryId','name','unit','original','modified','restored','graph','consumer','indirect','persistedField','previousEquivalent','remaining','tests','confidence'];
    const cell = value => '"' + (value===null||value===undefined?'':typeof value==='object'?JSON.stringify(value):String(value)).replaceAll('"','""')+'"';
    fs.writeFileSync(path.join(__dirname,'parameter-audit-results.csv'),header.join(',')+'\n'+merged.map(row=>header.map(key=>cell(row[key])).join(',')).join('\n')+'\n');
    console.log(json(summary));
  } finally {await browser.close();server.close();}
}
main().catch(error => {console.error(error);server.close();process.exitCode=1;});
