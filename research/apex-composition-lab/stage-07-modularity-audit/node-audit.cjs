// Run from the audit folder next to the preserved Stage 07 source.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const repo = path.resolve(__dirname, '../../..');
const route = '/research/apex-composition-lab/stage-07/';
const entry = 'histCommit();apexSessionSetup();apexWelcome();';
const hook = 'window.nodeAuditHost={WIRE19,wireSignals,wireUnit,wireQuantity,wireKinds,wirePorts,wireNodeConfig,wirePrepareGraph,wireApply,wireEvaluate,wireExportGraph,wireMapValue,studio,presetSnapshot,presetApply};';
const root = path.join(repo, route);
const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const filename = path.resolve(repo, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
  if (!filename.startsWith(repo + path.sep) || !fs.existsSync(filename)) return response.writeHead(404).end();
  const content = fs.readFileSync(filename);
  response.setHeader('content-type', ({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(filename)] || 'application/octet-stream');
  if (filename !== path.join(root, 'index.html')) return response.end(content);
  assert(content.includes(entry), 'Missing audit hook');
  response.end(content.toString().replace(entry, entry + hook));
});

const csv = rows => {
  const keys = Object.keys(rows[0]);
  const quote = value => '"'+(typeof value==='string'?value:JSON.stringify(value??null)).replaceAll('"','""')+'"';
  return keys.join(',')+'\n'+rows.map(row=>keys.map(key=>quote(row[key])).join(',')).join('\n')+'\n';
};
const store = (name, rows) => {
  fs.writeFileSync(path.join(__dirname,name+'.json'), JSON.stringify(rows,null,2)+'\n');
  fs.writeFileSync(path.join(__dirname,name+'.csv'), csv(rows));
};
const notes = JSON.parse(fs.readFileSync(path.join(__dirname,'node-notes.json')));

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
  try {
    const page = await browser.newPage({viewport:{width:1500,height:900}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    await page.waitForFunction(()=>window.nodeAuditHost?.WIRE19.controls.size>=193);
    const run = await page.evaluate(() => {
      const h = nodeAuditHost, model = ApexStudioModel, q = ApexQuantities;
      const outputs = className => className ? [{key:'out', signalClass:className}] : [];
      const samplePorts = (ports,get) => ports.map(p=>({...p,metadata:get(p.key)}));
      const targets = [...h.WIRE19.controls].map(([id,c])=>({
        id,name:c.name,input:c.target,output:true,unit:c.unit,min:c.limits.low,max:c.limits.high,
        step:c.limits.step,initial:c.input.valueAsNumber,metadata:h.wireQuantity(id),
        rule:c.target?'single driver replaces manual, clamped to limits if registered for evaluation':'manual slider may be read downstream'
      }));
      const wire = [...h.wireKinds].map(([key,t])=>{
        const id='node-audit-'+key;
        const config = h.wireNodeConfig({id,kind:key,...(key==='legacy'?{control:'ebLevel'}:{})});
        const bank = new Map([[id,config]]);
        const get = port=>h.wireQuantity(id,port,bank);
        return {id:'wire-'+key,key,runtime:'WIRE19',name:t.name,group:'Operator',
          inputs:samplePorts(h.wirePorts(id,bank),get),outputs:[{...outputs('control')[0],metadata:get()}],defaults:config};
      });
      const signals = [...h.wireSignals].map(([key,t])=>({id:'stock-'+key,key,runtime:'WIRE19',name:t.name,group:'Telemetry source',inputs:[],
        outputs:[{...outputs('control')[0],metadata:h.wireQuantity(key)}],defaults:{}}));
      const studio = Object.entries(model.types).map(([key,t])=>{
        const config=model.make('e3-audit-'+key,key);
        return {id:'studio-'+key,key,runtime:'Studio',name:t.label,group:t.group,
          inputs:samplePorts(model.ports(key),port=>q.studioPort(model,config,port)),
          outputs:outputs(t.out).map(p=>({...p,metadata:q.studioPort(model,config)})),defaults:config.params,
          fields:Object.fromEntries([...new Set([...(t.numeric??[]),...(t.settings??[])])].filter(k=>model.fields[k]).map(k=>[k,model.fields[k]])),
          enums:t.enums??{}};
      });
      const templates=h.studio.catalog().filter(t=>!Object.hasOwn(model.types,t.id));
      const persisted=new Set(Object.keys(h.presetSnapshot().settings));
      for(const t of targets)t.presetField=persisted.has(t.id);
      return {wire,signals,studio,targets,templates};
    });
    const rows=[...run.wire,...run.signals,...run.studio].map(row=>{
      const note=notes[row.id];
      assert(note, 'Missing source notes for '+row.id);
      const isWire=row.runtime==='WIRE19',isLegacy=row.key==='legacy',isSignal=row.group==='Telemetry source';
      const types=[...new Set([...row.inputs.map(p=>p.metadata.dataType),...row.outputs.map(p=>p.metadata.dataType)])];
      const units=[...new Set([...row.inputs.map(p=>p.metadata.unit),...row.outputs.map(p=>p.metadata.unit)].filter(Boolean))];
      return {...row, dataType:types.join(', '), units:units.join(', ')||'Unverified or inapplicable',
        operation:note[0],state:note[1],
        execution:note[2],evidence:note[3],
        precision:types.map(type=>({'float64':'JS Number (binary64)','sample stream':'Web Audio sample stream and browser AudioParam/DSP precision','event payload':'JS timestamp and payload values','band-energy profile':'FFT bins as Float32, reductions as JS Number'})[type]||type).join('; '),
        limits:note[4]||(row.fields?'Per-field limits in extracted metadata. Graph ≤48 nodes, ≤120 links.':'Graph ≤160 custom nodes, ≤240 links.'),
        restrictions:note[5]||(isWire?'Directed acyclic graph. Check units and socket cardinality. Muted link drops contribution.':'Typed signal class, directed acyclic graph. Single control or spectrum inlet driver. Audio/event ports may accept many.'),
        serialization:isSignal?'Built-in source ID referenced by cable; values are transient.':isWire
          ?'wireGraph v1–3 input. Export v2 or v3. Configuration serialized, temporal state transient.'
          :'Studio composition v3–5 input. Export v4 or v5. Settings and references persist. Runtime state and decoded audio do not.',
        authoring:isLegacy?'Loaded by legacy migration or explicitly serialized. Absent from normal Add catalog.':isSignal?'Existing stock source in chooser.':'Add Node picker and socket editor. Validation required for connection.',
        confidence:'Source-traced and runtime schema observed. Numerical, DSP and all parameter-state tests vary by node. See node test results.'
      };
    });
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.locator('#wireToolbarAdd').click();
    await page.locator('#wireQuickSearch').fill('Multiply Add');
    await page.locator('#wireQuickResults').selectOption({label:'Multiply Add'});
    await page.locator('#wireQuickInsert').click();
    const checks = await page.evaluate(()=>{
      const h=nodeAuditHost, q=ApexQuantities, m=ApexStudioModel, w=h.WIRE19;
      const selected=[...w.nodes.values()].find(node=>node.kind==='multiplyAdd');
      if(!selected)throw Error('Editor failed to create Multiply Add');
      const compile=(nodes,links)=>h.wireApply(h.wirePrepareGraph({version:3,nodes,links}),false);
      const wire=(source,target,port='in',binding)=>({source,target,port,...(binding?{binding}:{})});
      const constant=(id,value,unit)=>({id:'node-'+id,kind:'constant',value,...(unit?{unit}:{})});
      const evaluate=(id,dt=.016)=>{h.wireEvaluate(dt);return w.values.get(id)??null};
      const rejected=fn=>{try{fn();return false;}catch{return true;}};
      const stock=Object.assign(id=>w.nodes.has(id)||w.controls.has(id)||h.wireSignals.has(id),{quantity:id=>h.wireQuantity(id)});
      const blank=m.empty();
      const manual=m.make('e3-studio-trigger','manual');
      const bell=m.make('e3-studio-bell','resonator');
      const map=m.make('e3-studio-map','map',{min:0,max:1,low:.22,high:1});
      const studioCompile=(nodes,links)=>h.studio.restore(m.compile({...blank,nodes,links},stock));
      const motion=(source,target,port)=>h.studio.signalMotion(h.studio.links().find(l=>l.source===source&&l.target===target&&l.port===port));
      const nodeList=[constant('a',.6),constant('b',.5),constant('c',-.1),
        selected,{id:'node-empty-map',kind:'map'},{id:'node-empty-units',kind:'units',low:.25,high:.84},
        {id:'node-divide',kind:'divide',unit:'ratio',a:.6,b:0},{id:'node-late-map',kind:'map'}];
      compile(nodeList,[wire('node-a',selected.id,'a'),wire('node-b',selected.id,'b'),wire('node-c',selected.id,'c')]);
      const multiplyAdd=evaluate(selected.id), divideZero=evaluate('node-divide'),emptyMap=evaluate('node-empty-map'), emptyUnits=evaluate('node-empty-units');
      const directPreset=h.wireExportGraph();
      h.wireApply(h.wirePrepareGraph(JSON.parse(JSON.stringify(directPreset))),false);
      const multiplyAddRoundTrip=evaluate(selected.id);
      const wrongWiring=rejected(()=>h.wirePrepareGraph({version:3,nodes:nodeList,links:[wire('node-a',selected.id,'a'),wire('node-b',selected.id,'a')]}));
      const feedback=rejected(()=>h.wirePrepareGraph({version:3,nodes:nodeList,links:[wire(selected.id,'node-empty-map'),wire('node-empty-map',selected.id,'a')]}));
      const semantic=h.wireQuantity('rpm');
      const sameNumberDifferentMeaning=rejected(()=>q.author(semantic,h.wireQuantity('throttle')));
      studioCompile([manual,bell,map],[
        {...m.link(manual.id,bell.id,'trigger'),level:.1},
        {...m.link(map.id,bell.id,'intensity'),level:.25}
      ]);
      const studioMap=motion(map.id,bell.id,'intensity');
      const ignoredLevel=studioMap.raw===studioMap.applied;
      const unsupportedReturn=rejected(()=>m.compile({...blank,nodes:[map],links:[m.link(map.id,'ebLevel','in')]},stock));
      const curve=m.make('e3-curve','curve',{points:[[0,0],[1,1]],interpolation:'linear',outside:'extend'});
      const curveBeyond=m.curve(curve.params,1.4);
      const makeRef=(id,kind,props)=>({id:'node-'+id,kind,...props});
      const millis=constant('ms',250,'ms');
      const mapped=makeRef('duration','map',{unit:'s',inputUnit:'s',fromLow:0,fromHigh:1,toLow:0,toHigh:1});
      const versioned=q.author(q.port({unit:'ms'}),q.port({unit:'s'}));
      compile([millis,mapped],[wire(millis.id,mapped.id,'in',versioned)]);
      const converted=evaluate(mapped.id);
      const delay=m.make('e3-delay','delay');
      studioCompile([delay],[{...m.link(millis.id,delay.id,'time'),binding:q.author(h.wireQuantity(millis.id),q.studioPort(m,delay,'time'))}]);
      const bridged=motion(millis.id,delay.id,'time');
      return {multiplyAdd,multiplyAddRoundTrip,divideZero,emptyMap,emptyUnits,wrongWiring,feedback,sameNumberDifferentMeaning,studioMap,ignoredLevel,unsupportedReturn,curveBeyond,converted,bridged};
    });
    const within=(n,expected)=>assert(Math.abs(n-expected)<1e-12,String(n)+' differs from '+expected);
    within(checks.multiplyAdd,.2);
    within(checks.multiplyAddRoundTrip,.2);
    assert.equal(checks.divideZero,0);
    assert.equal(checks.emptyMap,null);
    assert.equal(checks.emptyUnits,.25);
    assert(checks.wrongWiring && checks.feedback && checks.sameNumberDifferentMeaning);
    within(checks.studioMap.raw,.22);
    assert(checks.ignoredLevel && checks.unsupportedReturn);
    within(checks.curveBeyond,1.4);
    within(checks.converted,.25);
    within(checks.bridged.value,.25);
    within(checks.bridged.applied,.25);
    assert.deepEqual(errors,[]);
    const performanceSamples = await page.evaluate(() => {
      const { WIRE19, wirePrepareGraph, wireEvaluate } = nodeAuditHost;
      const ft = 1/60;
      return [0,48,160].map(count => {
        const nodes=[],links=[];
        for(let i=0;i<count;i++){
          const id='node-cost-'+i;
          nodes.push({id,kind:'multiplyAdd',a:.25,b:1,c:.0025});
          if(i)links.push({source:nodes[i-1].id,target:id,port:'a'});
        }
        const target=nodes.at(-1)?.id;
        if(target)links.push({source:target,target:'ebLevel',port:'in'});
        const draft={version:3,nodes,links};
        // Install the normal compiler output without editor repaint or audio.
        Object.assign(WIRE19,wirePrepareGraph(draft));
        for(let i=0;i<150;i++) wireEvaluate(ft);
        const samples=Array.from({length:15}, () => {
          const start=performance.now();
          for(let i=0;i<400;i++) wireEvaluate(ft);
          return (performance.now()-start)/400;
        }).sort((a,b)=>a-b);
        return {nodes:count,links:links.length,medianMs:samples[7],p95Ms:samples[14],
          samples, lastValue:target?WIRE19.values.get(target):null};
      });
    });
    store('nodes', rows);
    store('node-targets',run.targets);
    store('node-templates',run.templates);
    fs.writeFileSync('nodes.js','window.auditNodes='+JSON.stringify(rows)+';\n');
    const result={chromium:browser.version(),nodeRows:rows.length,stockTargets:run.targets.filter(t=>t.input).length,stockParameterSources:run.targets.length,
      studioFactoryTemplates:run.templates.length,assertions:checks,performanceSamples};
    fs.writeFileSync('node-probe-results.json',JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result,null,2));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);server.close();process.exitCode=1});
