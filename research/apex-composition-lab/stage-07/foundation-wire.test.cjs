'use strict';
const assert = require('node:assert/strict');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../../..');
const base = '/research/apex-composition-lab/stage-07/';
const examplePath = path.resolve(__dirname, '../stage-07-phase-iii/examples');
const entry = 'histCommit();apexSessionSetup();apexWelcome();';
const hook = `
window.foundationTest={wirePrepareGraph,wireQuantity,wireChange,wireRead,wireEvaluate,wireExportGraph,wireApply,
 wireOpen,wireSignals,WIRE19,presetSnapshot,presetApply,histMove};
`;
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const filename = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!filename.startsWith(root + path.sep)) return response.writeHead(404).end();
  try {
    const content = readFileSync(filename);
    response.setHeader('Content-Type', types[path.extname(filename)] || 'application/octet-stream');
    if ((url.pathname === base || url.pathname === base + 'index.html') && url.searchParams.has('probe')) {
      const html = content.toString();
      assert(html.includes(entry), 'Missing browser fixture hook');
      return response.end(html.replace(entry, entry + hook));
    }
    response.end(content);
  } catch {
    response.writeHead(404).end();
  }
});

async function main() {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']
  });
  const url = 'http://127.0.0.1:' + server.address().port + base;
  const errors = [];
  try {
    const fixtureScope = {};
    vm.runInNewContext(readFileSync(path.join(examplePath,'foundation-graphs.js'),'utf8'),fixtureScope);
    const examples = fixtureScope.ApexFoundationExamples;
    assert.deepEqual(Object.keys(examples),['rpmGain','conditional','cents']);
    const fixtures = Object.fromEntries(Object.entries(examples).map(([key, example])=>[key, {
      ...example, expected: example.samples.map(example.expected)
    }]));
    const page = await browser.newPage({ viewport:{width:1500,height:960} });
    page.on('pageerror', error=>errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.goto(url + '?probe');
    await page.waitForFunction(()=>window.foundationTest);
    const outcomes = await page.evaluate(fixtures=>{
      const h = window.foundationTest;
      const initial = h.presetSnapshot();
      const rpm = h.wireSignals.get('rpmRaw'), throttle = h.wireSignals.get('throttle');
      const savedReads = [rpm.read, throttle.read];
      const results = {};
      for (const [key, fixture] of Object.entries(fixtures)) {
        const graph = fixture.graph;
        const draft = h.wirePrepareGraph({ ...graph, links: [] });
        const links = graph.links.map(link=>({
          ...link, binding:ApexQuantities.author(h.wireQuantity(link.source,undefined,draft.nodes),h.wireQuantity(link.target,link.port,draft.nodes))
        }));
        const prepared = h.wirePrepareGraph({...graph,links});
        h.wireApply(prepared);
        const samples = fixture.samples.map((sample,index)=>{
          rpm.read = ()=>sample.rpm;
          throttle.read = ()=>sample.throttle??0;
          h.wireEvaluate(.016);
          const result = h.wireRead(fixture.output);
          const effectiveMaster = links.some(link=>link.target==='vol')?h.wireRead('vol'):null;
          return {...sample,expected:fixture.expected[index],result,effectiveMaster};
        });
        const preset = {...h.presetSnapshot(),name:fixture.name};
        h.presetApply(preset);
        results[key] = {samples, output:fixture.output,preset,restored:h.wireExportGraph(), links:links.length};
      }
      [rpm.read, throttle.read] = savedReads;

      const malformed = [
        { id:'node-invalid-flag',kind:'foundation',operation:{op:'constant',constant:{unit:'bool',value:1}} },
        { id:'node-invalid-version',kind:'foundation',operation:{version:2,op:'constant'} }
      ].map(node=>{
        try { h.wirePrepareGraph({version:3,nodes:[node],links:[]}); return 'accepted'; }
        catch (error) { return error.message; }
      });
      const boolean={id:'node-boolean',kind:'foundation',operation:{op:'constant',constant:{unit:'bool',value:true}}};
      const boolToMaster=(()=>{
        try {
          h.wirePrepareGraph({version:3,nodes:[boolean],links:[{source:boolean.id,target:'vol',port:'in',binding:{version:1,kind:'raw'}}]});
          return 'accepted';
        } catch(error) { return error.message; }
      })();
      const invalid={id:'node-invalid-divide',kind:'foundation',operation:{op:'divide',defaults:{a:1,b:0}}};
      const invalidPrepared=h.wirePrepareGraph({version:3,nodes:[invalid],links:[]});
      h.wireApply(invalidPrepared);
      h.wireEvaluate(.016);
      const invalidOutput = {
        released: !h.WIRE19.values.has(invalid.id),
        diagnostic:h.WIRE19.nodes.get(invalid.id).foundationError
      };
      h.presetApply(initial);
      return {results, malformed, boolToMaster, invalidOutput};
    },fixtures);

    assert.equal(Object.keys(outcomes.results).length,3);
    for (const item of Object.values(outcomes.results)) {
      assert.deepEqual(item.restored,item.preset.wireGraph,'preset round trip');
      for (const sample of item.samples) {
        assert.ok(Math.abs(sample.result-sample.expected)<1e-12,JSON.stringify(sample));
        if (sample.effectiveMaster!==null) assert.equal(sample.effectiveMaster,sample.result);
      }
    }
    assert.ok(outcomes.malformed.every(result=>result!=='accepted'));
    assert.notEqual(outcomes.boolToMaster,'accepted');
    assert.equal(outcomes.invalidOutput.released,true);
    assert.ok(outcomes.invalidOutput.diagnostic);

    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    const add = async (key, label) => {
      await page.locator('#wireToolbarAdd').click();
      await page.locator('#wireQuickSearch').fill(label);
      await page.locator('#wireQuickResults').selectOption('WIRE19 operators:'+key);
      await page.locator('#wireQuickInsert').click();
      return page.evaluate(()=>[...foundationTest.WIRE19.nodes.values()].at(-1).id);
    };
    const a=await add('constant','constant');
    const b=await add('gt','greater');
    const inspector=page.locator('#wire19List');
    await inspector.getByRole('button',{name:'Apply operation'}).waitFor();
    const board = page.locator('#wireCanvasBoard');
    await board.locator(`[data-endpoint="${a}"][data-jack="out"]`).click();
    await board.locator(`[data-endpoint="${b}"][data-jack="in"][data-port="a"]`).click();
    const edited = await page.evaluate(()=>{
      const h=foundationTest;
      return { graph:h.wireExportGraph(),live:h.wireRead([...h.WIRE19.nodes.values()].at(-1).id) };
    });
    assert.deepEqual(edited.graph.links.map(({source,target,port})=>({source,target,port})),[{source:a,target:b,port:'a'}]);
    assert.equal(edited.live,false);

    // Edit a live predicate, save, restore, and verify that the Boolean graph still reads correctly.
    await page.evaluate(id=>foundationTest.WIRE19.panel.canvas.choose(id),b);
    const label = await page.evaluate(()=>ApexOperations.operations.gt.inputs.find(({key})=>key==='b').label);
    await inspector.getByRole('spinbutton',{name:label+' default',exact:true}).fill('-1');
    await inspector.getByRole('button',{name:'Apply operation'}).click();
    assert.equal(await page.evaluate(id=>foundationTest.wireRead(id),b),true);
    const saved = await page.evaluate(()=>foundationTest.presetSnapshot());
    await page.reload();
    await page.waitForFunction(()=>window.foundationTest);
    await page.evaluate(preset=>foundationTest.presetApply(preset),saved);
    assert.equal(await page.evaluate(id=>foundationTest.wireRead(id),b),true);

    // Reconnect the predicate to Select through visible sockets in the complete B graph.
    const conditionalPreset = structuredClone(outcomes.results.conditional.preset);
    conditionalPreset.wireGraph.links=conditionalPreset.wireGraph.links.filter(edge=>edge.port!=='condition');
    await page.evaluate(()=>{
      const h=foundationTest;
      h.wireSignals.get('rpmRaw').read=()=>4800;
      h.wireSignals.get('throttle').read=()=>.8;
    });
    await page.locator('#presetFile').setInputFiles({
      name:'conditional-browser-fixture.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify(conditionalPreset))
    });
    await page.locator('#historyStatus').filter({ hasText:/Loaded conditional-browser-fixture\.json/ }).waitFor({state:'attached'});
    assert.equal(await page.evaluate(()=>foundationTest.wireRead('vol')),.3);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await board.locator('[data-endpoint="node-example-both"][data-jack="out"]').click();
    await board.locator('[data-endpoint="node-example-gain-select"][data-jack="in"][data-port="condition"]').click();
    assert.equal(await page.evaluate(()=>foundationTest.wireRead('vol')),.8);
    assert.deepEqual(errors,[]);

    for (const [key,result] of Object.entries(outcomes.results)) {
      mkdirSync(examplePath,{recursive:true});
      writeFileSync(path.join(examplePath,key+'-preset.json'),JSON.stringify(result.preset,null,2)+'\n');
      delete result.preset;
    }
    writeFileSync(path.join(examplePath,'wire-results.json'),JSON.stringify({
      browser:browser.version(),...outcomes,editor:{add:true,connect:true,edit:true,reload:true,fileImport:true,conditionalBranch:true,errors}
    },null,2)+'\n');
    console.log('PASS native examples A/B/E, quantity bindings, invalid domains, live editor and reload');
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch(error=>{ console.error(error); server.close(); process.exitCode=1; });
