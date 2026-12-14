'use strict';
const assert=require('node:assert/strict');
const {writeFileSync}=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const entry='histCommit();apexSessionSetup();apexWelcome();';
const url=process.env.APEX_TEMPORAL_URL||'http://127.0.0.1:3994/research/apex-composition-lab/stage-07/';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',failure=>errors.push(failure.message));
    await page.addInitScript(()=>{
      window.apexOffFrame=0;
      window.requestAnimationFrame=()=>++window.apexOffFrame;
      window.cancelAnimationFrame=()=>{};
    });
    await page.route(url,async route=>{
      const response=await route.fetch();
      const html=await response.text();
      assert(html.includes(entry));
      const hook='window.apexTemporalTest={wireQuantity,wirePrepareGraph,wireApply,wireEvaluate,wireExportGraph,wireRead,presetSnapshot,studio,WIRE19};';
      await route.fulfill({response,body:html.replace(entry,entry+hook)});
    });
    await page.goto(url);
    await page.waitForFunction(()=>window.apexTemporalTest?.studio);
    await page.locator('#exploreApex').click();
    const read=await page.evaluate(()=>{
      const journal=window.apexInputEvents;
      const first=journal.subscribe(),second=journal.subscribe();
      const captureCount=window.apexOffFrame;
      const input=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
      input('keydown','KeyW');
      input('keyup','KeyW');
      input('keydown','KeyA');
      input('keyup','KeyA');
      input('keydown','KeyS');
      input('keyup','KeyS');
      return {first:journal.read(first),second:journal.read(second),alreadyRead:journal.read(first),
        animationCallbacks:window.apexOffFrame-captureCount};
    });
    assert.deepEqual(read.first,read.second);
    assert.deepEqual(read.alreadyRead,{events:[],lost:0});
    assert.equal(read.animationCallbacks,0);
    assert.deepEqual(read.first.events.map(e=>[e.type,e.value,e.direction]),[
      ['throttle',1,1],['throttle',0,-1],['clutch',1,1],['clutch',0,-1],['brake',1,1],['brake',0,-1]
    ]);
    assert(read.first.events.every((e,i)=>e.sequence===i+1&&Number.isFinite(e.state.rpm)));
    assert(read.first.events.every((e,i)=>i===0||e.timeMs>=read.first.events[i-1].timeMs));

    await page.evaluate(()=>document.querySelector('#wire19Open').click());
    await page.locator('#wireToolbarAdd').click();
    await page.locator('#wireQuickSearch').fill('Previous Value');
    await page.locator('#wireQuickResults').selectOption('WIRE19 temporal:previous');
    await page.locator('#wireQuickInsert').click();
    assert.equal(await page.evaluate(()=>[...apexTemporalTest.WIRE19.nodes.values()].at(-1).temporal.op),'previous');
    const result=await page.evaluate(()=>{
      const h=window.apexTemporalTest;
      const nodes=[
        {id:'node-hysteresis',kind:'temporal',temporal:{op:'hysteresis',unit:'ratio',quantity:'Throttle demand'}},
        {id:'node-rising',kind:'temporal',temporal:{op:'rising'}},
        {id:'node-delay',kind:'temporal',temporal:{op:'delay',seconds:.05}},
        {id:'node-count',kind:'temporal',temporal:{op:'counter'}}
      ];
      const graph={version:3,nodes,links:[]};
      const descriptors=h.wirePrepareGraph(graph).nodes;
      const link=(source,target)=>({source,target,port:'in',binding:ApexQuantities.author(
        h.wireQuantity(source,undefined,descriptors),h.wireQuantity(target,'in',descriptors))});
      graph.links.push(link('rawThrottle','node-hysteresis'),link('node-hysteresis','node-rising'),
        link('node-rising','node-delay'),link('node-delay','node-count'));
      h.wireApply(h.wirePrepareGraph(graph));
      const receiver=apexTemporalEvents.subscribe();
      const peer=apexTemporalEvents.subscribe();
      const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',bubbles:true}));
      h.wireEvaluate(.01,.01,100);
      key('keydown');
      h.wireEvaluate(.01,.01,110);
      h.wireEvaluate(.01,.01,120);
      const before=h.wireExportGraph();
      h.wireApply(h.wirePrepareGraph(JSON.parse(JSON.stringify(before))));
      const pending=h.WIRE19.nodes.get('node-delay').temporalMachine.diagnostics().pending;
      const preset={...h.presetSnapshot(),name:'Temporal pulse, delay and count'};
      h.wireEvaluate(.04,.04,160);
      const afterCommit=h.wireRead('node-count');
      h.wireEvaluate(0,0,160);
      const afterDuplicateRefresh=h.wireRead('node-count');
      key('keyup');
      h.wireEvaluate(.01,.01,170);
      h.wireApply(h.wirePrepareGraph(before),false);
      const afterRestore=h.wireRead('node-count');
      return {pending,afterCommit,afterDuplicateRefresh,afterRestore,receiver:apexTemporalEvents.read(receiver),
        peer:apexTemporalEvents.read(peer),version:h.wireExportGraph().version,preset};
    });
    assert.equal(result.pending,1);
    assert.equal(result.afterCommit,1);
    assert.equal(result.afterDuplicateRefresh,1);
    assert.equal(result.afterRestore,0);
    assert.deepEqual(result.receiver,result.peer);
    assert.deepEqual(result.receiver.events.map(e=>e.type),['rising','delay']);
    assert.equal(result.receiver.events[1].dueMs,160);
    assert.equal(result.version,3);
    assert.deepEqual(errors,[]);
    const report={browser:browser.version(),rawWithoutFrame:read.first.events.map(e=>({type:e.type,value:e.value,direction:e.direction,sequence:e.sequence})),
      twoIndependentReaders:true,graph:{...result,receiver:result.receiver.events.map(e=>({type:e.type,dueMs:e.dueMs,source:e.source})),peer:undefined,preset:undefined},
      graphicalCreate:true,errors};
    writeFileSync(path.join(__dirname,'../stage-07-phase-iv/temporal-example-preset.json'),JSON.stringify(result.preset,null,2)+'\n');
    writeFileSync(path.join(__dirname,'../stage-07-phase-iv/temporal-browser-results.json'),JSON.stringify(report,null,2)+'\n');
    console.log('Native temporal editor, six raw transitions before RAF, fan-out, delayed pulse, recompile and clean restore passed.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
