'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');

const base = process.env.APEX_ROOT || 'http://127.0.0.1:4516/research/apex-composition-lab/';
const sample = require('../../stage-07-phase-iv/examples/maqam-custom.json');

function maqam(size, paired = false, shared = false, nested = false) {
  const patch = structuredClone(sample);
  patch.nodes[0].params.collection.values = Array.from({length:size}, (_,i) => i * 1200 / size);
  if (paired) {
    const second = JSON.parse(JSON.stringify(patch).replaceAll('e3-', 'e3-pair-')
      .replaceAll('e3-pair-output','e3-output').replaceAll('grp-maqam','grp-second'));
    second.nodes.find(n => n.id === 'e3-pair-fixed-tonic').params.operation.constant.value = 330;
    patch.groups.push(...second.groups);
    if (shared) {
      const strike = 'e3-pair-strike';
      second.nodes = second.nodes.filter(n => n.id !== strike);
      second.links.find(e => e.source === strike).source = 'e3-strike';
      second.groups[0].members = second.groups[0].members.filter(id => id !== strike);
      second.groups[0].inputs.push({id:'e3-pair-voice',port:'trigger'});
      patch.groups[0].outputs.push('e3-strike');
    }
    patch.nodes.push(...second.nodes.filter(n => n.id !== 'e3-output'));
    patch.links.push(...second.links);
  }
  if (nested) {
    patch.groups.push({id:'grp-duet',name:'Two tunings',description:'Shared trigger',
      members:['grp-maqam','grp-second'],inputs:[],outputs:['e3-voice','e3-pair-voice'],parameters:[]});
  }
  return patch;
}

function filters(chains, depth) {
  const nodes = [sample.nodes.find(n => n.id === 'e3-strike'),sample.nodes.at(-1)];
  const links = [];
  for(let i=0;i<chains;i++) {
    let source = 'e3-sample-'+i;
    nodes.push({...sample.nodes.at(-2),id:source});
    links.push({source:'e3-strike',target:source,port:'trigger'});
    for(let j=0;j<depth;j++){
      const target = 'e3-filter-'+i+'-'+j;
      nodes.push({id:target,kind:'filter',params:{cutoff:1000+200*j},muted:false});
      links.push({source,target,port:'audio'});
      source = target;
    }
    links.push({source,target:'e3-output',port:'audio'});
  }
  return {...sample,positions:{},nodes,links,groups:[]};
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const url = base+'stage-07/';
    await page.route(url, async route => {
      const response = await route.fetch();
      const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
      const html = await response.text();
      assert.ok(html.includes(anchor));
      await route.fulfill({response,body:html.replace(anchor,anchor+'window.probe={studio,WIRE19};')});
    });
    await page.goto(url);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    const rejected = await page.evaluate(patch => {
      try { probe.studio.prepare(patch); return 'accepted'; } catch(e) {return e.message;}
    },maqam(8,true));
    assert.match(rejected,/limit/);
    const results = [];
    const inspector = await page.context().newCDPSession(page);
    const memory = async () => {
      await inspector.send('HeapProfiler.collectGarbage');
      const {usedSize} = await inspector.send('Runtime.getHeapUsage');
      const {nodes} = await inspector.send('Memory.getDOMCounters');
      return {retainedJsBytes:usedSize,domNodes:nodes};
    };
    const reference = await memory();
    for (const [name,patch] of Object.entries({
      'short':maqam(4), 'medium':maqam(32), 'long':maqam(128),
      'shared-trigger':maqam(8,true,true), 'nested':maqam(8,true,true,true),
      'filters':filters(4,3), 'dense-filters':filters(5,8)
    })) {
      const sample = await page.evaluate(async ({name,patch})=>{
        const {studio,WIRE19} = probe;
        const now = () => performance.now();
        const serialBytes = new TextEncoder().encode(JSON.stringify(patch)).length;
        const medianMs = (n,task) => {
          const list = [];
          for (let i=0; i<n; i++) {
            const start = now();
            task();
            list.push(now()-start);
          }
          return list.sort((a,b)=>a-b)[Math.floor(n/2)];
        };
        let prepared;
        const compileMs = medianMs(7,()=>{prepared=studio.prepare(patch);});
        const start = now();
        studio.restore(prepared);
        WIRE19.panel.canvas.refresh();
        const restoreRefreshMs = now()-start;
        const renderMs = medianMs(3,()=>{
          WIRE19.panel.canvas.refresh();
          document.getElementById('wireCanvasBoard').getBoundingClientRect();
        });
        const visibleCards = document.querySelectorAll('#wireCanvasBoard .wire-canvas-card:not([hidden])').length;
        const selects = patch.nodes.filter(n=>n.id.endsWith('degree-select')).map(n=>n.id);
        const reads = selects.length ? studio.compareControlReads(selects,25) : null;
        const tableLengths = patch.nodes.filter(n=>n.kind==='editableTable').map(n=>n.params.collection.values.length);
        const strike = studio.nodes().get('e3-strike');
        await studio.action(strike).onclick();
        const audio = studio.motionAudio();
        // A long analyser window also catches a short attack between UI polls.
        const tap = audio.context.createAnalyser();
        tap.fftSize = 32768;
        const pcm = new Float32Array(tap.fftSize);
        let busPeak = 0;
        audio.bus.connect(tap);
        const voices = audio.active.size;
        const snapshots = [];
        for(let i=0;i<8;i++) {
          await new Promise(r=>setTimeout(r,20));
          snapshots.push(audio.peak());
          tap.getFloatTimeDomainData(pcm);
          for (const value of pcm) busPeak = Math.max(busPeak, Math.abs(value));
        }
        audio.bus.disconnect(tap);
        const monitorMs = medianMs(9,()=>studio.paint());
        return {name,nodes:patch.nodes.length,links:patch.links.length,groups:patch.groups.length,
          processors:patch.nodes.filter(n=>ApexStudioModel.types[n.kind].audio).length,
          visibleCards,serialBytes,tableLengths,compileMs,restoreRefreshMs,renderMs,monitorMs,reads,
          voices,busPeak,processorEntries:audio.processors.size,peak:Math.max(...snapshots),audioState:audio.context.state};
      }, {name,patch});
      await page.locator('#studioSilence').click();
      await page.waitForTimeout(240);
      sample.memoryAfterStop = await memory();
      results.push(sample);
      console.log(name,sample.visibleCards,sample.voices,sample.peak);
    }
    assert.deepEqual(errors,[]);
    for (const row of results) {
      assert.ok(row.visibleCards > 0 && row.nodes <= 48);
      assert.equal(row.audioState,'running');
      assert.ok(row.voices >= 1);
      if (row.reads) assert.deepEqual(row.reads.baseline.values,row.reads.prepared.values);
    }
    fs.writeFileSync(__dirname+'/'+(process.env.APEX_SCALE_OUTPUT || 'scale.json'),JSON.stringify({browser:browser.version(),rejected49:rejected,
      stage:'Shared Studio model and audio in Stage 07, unmodified limits',reference,results,errors},null,2)+'\n');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
