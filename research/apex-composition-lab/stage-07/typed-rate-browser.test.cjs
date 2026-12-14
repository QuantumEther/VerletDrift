'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const stage='research/apex-composition-lab/stage-07/';
const anchor='histCommit();apexSessionSetup();apexWelcome();';
const api=`
let testControlsFrameTime=false;
const requestRealFrame=window.requestAnimationFrame.bind(window);
window.requestAnimationFrame=callback=>callback===tick
 ?requestRealFrame(time=>{if(!testControlsFrameTime)callback(time);})
 :requestRealFrame(callback);
window.testHost={WIRE19,studio,wireStockScope,wirePrepareGraph,wireApply,wireEvaluate,
 wireSignals,wireReadouts,studioRoutes,wireExportGraph,wireChange,wireQuantity,presetSnapshot,presetApply,histMove,
 throttleDemand,
 beginTestFrames(){testControlsFrameTime=true;},
 advanceTestFrames(gaps){for(const gap of gaps)tick(lastFrame+gap);}
};`;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  const content=fs.readFileSync(file);
  res.end(file===path.join(root,stage,'index.html')?content.toString().replace(anchor,anchor+api):content);
});
const close=(a,b,tolerance=1e-9)=>assert(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
async function run(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1500,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+stage);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.locator('#wireToolbarAdd').click();
    await page.locator('#wireQuickSearch').fill('Typed Rate');
    await page.locator('#wireQuickResults').selectOption({label:'Typed Rate of Change'});
    await page.locator('#wireQuickInsert').click();
    const data=await page.evaluate(()=>{
      const h=testHost,w=h.WIRE19,q=ApexQuantities,{empty,make,link}=ApexStudioModel;
      const rate=[...w.nodes.values()].find(n=>n.kind==='typedRate').id;
      const canvas=w.panel.canvas;
      canvas.link('throttle',rate,'in');
      const graph=h.wireExportGraph();
      graph.nodes.push({id:'node-rpm',kind:'typedRate',profile:'rpm'},
        {id:'node-pp',kind:'typedRate',profile:'throttle-percent'},
        {id:'node-rpm-magnitude',kind:'magnitude',referenceUnit:'krpm/s'},
        {id:'node-throttle-magnitude',kind:'magnitude',referenceUnit:'pp/s'});
      function edge(source,target,from,to){
        graph.links.push({source,target,port:'in',binding:q.author(from,to)});
      }
      edge('rpmRaw','node-rpm',h.wireQuantity('rpmRaw'),q.derivativePort('rpm','in'));
      edge('throttle','node-pp',h.wireQuantity('throttle'),q.derivativePort('throttle-percent','in'));
      edge('node-rpm','node-rpm-magnitude',q.derivativePort('rpm'),q.stockPort('', 'in',graph.nodes.at(-2)));
      edge(rate,'node-throttle-magnitude',q.derivativePort('throttle-ratio'),q.stockPort('','in',graph.nodes.at(-1)));
      if(!h.wireChange(graph))throw Error(w.panel.status.textContent);
      const mag=make('e3-magnitude','magnitude',{referenceUnit:'pp/s'});
      const map=make('e3-signed','map',{min:-1000,max:1000,low:-1,high:1});
      const patch={...empty(),name:'Signed throttle and RPM rates',nodes:[mag,map],links:[
        {...link(rate,mag.id,'value'),binding:q.author(h.wireQuantity(rate),q.studioPort(ApexStudioModel,mag,'value'))},
        {...link(mag.id,map.id,'value'),binding:q.author(q.studioPort(ApexStudioModel,mag),q.studioPort(ApexStudioModel,map,'value'))}
      ]};
      h.studio.restore(h.studio.prepare(patch));
      const example=h.presetSnapshot();
      let throttle=.2,rpm=1100;
      h.wireSignals.get('throttle').read=()=>throttle;
      h.wireSignals.get('rpmRaw').read=()=>rpm;
      const prepare=(edit,retain=true)=>{
        const draft=h.wireExportGraph();
        edit?.(draft);
        h.wireApply(h.wirePrepareGraph(draft),retain);
      };
      function sample(value,rev,elapsed){
        throttle=value;rpm=rev;h.wireEvaluate(Math.min(.05,elapsed),elapsed);
        return [rate,'node-rpm','node-pp','node-rpm-magnitude','node-throttle-magnitude'].map(id=>w.values.get(id));
      }
      const bridge=()=>h.studio.signalMotion(h.studio.links().find(l=>l.target===map.id)).raw;
      const inlet=draft=>draft.links.find(l=>l.target===rate);
      prepare(null,false);
      const startup=w.values.get(rate),first=sample(.2,1100,.013);
      const rise=sample(.5,1200,.03),bridgeRise=bridge();
      prepare();
      const timeBefore=w.nodes.get(rate).sampleElapsed;
      const fall=sample(.3,1080,.02),bridgeFall=bridge();
      sample(.4,1100,0);
      const afterZero=sample(.3,1080,.017);
      const afterGap=sample(.8,1800,.28);
      const afterMissing=sample(NaN,1801,.01),afterResume=sample(.1,1802,.01);
      prepare(d=>{inlet(d).muted=true;});
      const cableMuted=sample(.2,1804,.02)[0];
      prepare(d=>{delete inlet(d).muted;});
      const cableResumed=sample(.5,1820,.02)[0];
      prepare(d=>{d.nodes.find(n=>n.id===rate).muted=true;});
      const nodeMuted=sample(.9,1825,.015)[0];
      prepare(d=>{delete d.nodes.find(n=>n.id===rate).muted;});
      const nodeResumed=sample(.1,1820,.015)[0];
      const detached=h.wireExportGraph();
      prepare(d=>{d.links=d.links.filter(l=>l.target!==rate);});
      const disconnected=sample(.9,1830,.01)[0];
      h.wireApply(h.wirePrepareGraph(detached));
      const reconnected=sample(.2,1835,.01)[0];
      const candidate=h.wireExportGraph();
      const edit=candidate.nodes.find(n=>n.id==='node-pp');
      edit.profile='throttle-ratio';
      candidate.links.find(l=>l.target===edit.id).binding=q.author(h.wireQuantity('throttle'),q.derivativePort(edit.profile,'in'));
      if(!h.wireChange(candidate))throw Error(w.panel.status.textContent);
      const changed=sample(.3,1800,.02)[2];
      h.histMove(-1);
      const undone=sample(.7,1800,.02)[2];
      h.histMove(1);
      const redone=sample(.4,1800,.02)[2];
      h.presetApply(example);
      const roundTrip=JSON.stringify(h.presetSnapshot())===JSON.stringify(example);
      const restored=sample(.9,2400,.02);
      function rejection(edit){
        const d=structuredClone(example.wireGraph);edit(d);
        try{h.wirePrepareGraph(d);return null;}catch(e){return e.message;}
      }
      const rejected={
        raw:rejection(d=>{delete inlet(d).binding;}),
        unverified:rejection(d=>{inlet(d).source='rpm';}),
        version:rejection(d=>{d.nodes.find(n=>n.id===rate).operatorVersion=2;})
      };
      window.rateBridgeInspector=()=>canvas.inspectCable(h.studioRoutes().find(l=>l.target===mag.id));
      const metadata=[h.wireQuantity(rate),h.wireQuantity('node-pp'),h.wireQuantity('node-rpm')];
      // Keep rendering normally while holding the last real sample during the screenshot.
      const request=window.requestAnimationFrame;
      window.requestAnimationFrame=cb=>cb.name==='tick'?0:request(cb);
      window.rateScreenshot=()=>{sample(.7,2200,.02);h.wireReadouts();};
      canvas.inspectNode(rate);
      return {startup,first,rise,bridgeRise,timeBefore,fall,bridgeFall,afterZero,afterGap,afterMissing,afterResume,
        cableMuted,cableResumed,nodeMuted,nodeResumed,disconnected,reconnected,changed,undone,redone,roundTrip,restored,rejected,metadata,example};
    });
    assert.equal(data.startup,undefined);
    assert.deepEqual(data.first,[0,0,0,0,0]);
    function vector(actual,expected){actual.forEach((x,i)=>close(x,expected[i]));}
    vector(data.rise,[10,100/.03,1000,.1/.03,1000]);
    vector(data.fall,[-10,-6000,-1000,-6,-1000]);
    close(data.bridgeRise,1000);close(data.bridgeFall,-1000);close(data.timeBefore,.03);
    assert(data.afterZero.every(x=>x===0)&&data.afterGap.every(x=>x===0));
    for(const key of ['cableMuted','nodeMuted','disconnected'])assert.equal(data[key],undefined);
    for(const key of ['cableResumed','nodeResumed','reconnected','changed','undone','redone'])assert.equal(data[key],0,key);
    assert.equal(data.afterMissing[0],undefined);assert.equal(data.afterResume[0],0);
    assert(data.roundTrip);assert.deepEqual(data.restored,[0,0,0,0,0]);
    assert.match(data.rejected.raw,/verified quantity binding/);
    assert.match(data.rejected.unverified,/verified input/);
    assert.match(data.rejected.version,/Unsupported/);
    assert.deepEqual(data.metadata.map(p=>[p.unit,p.dimension,p.quantity]),[
      ['ratio/s','T^-1','Throttle opening rate'],['pp/s','T^-1','Throttle opening rate'],
      ['rpm/s','T^-2','Rotational acceleration']
    ]);
    await page.getByLabel('Derivative input').waitFor();
    await page.evaluate(()=>rateScreenshot());
    await page.getByText(/Sampling · 20.0 ms · Output · -10 ratio\/s/).waitFor();
    assert.deepEqual(errors,[]);
    if(process.env.APEX_RATE_ARTIFACTS){
      fs.writeFileSync(path.join(__dirname,'typed-rate-example.json'),JSON.stringify(data.example,null,2)+'\n');
      await page.screenshot({path:path.join(__dirname,'typed-rate-inspector.png')});
      await page.evaluate(()=>rateBridgeInspector());
      await page.screenshot({path:path.join(__dirname,'typed-rate-bridge.png')});
      const rpm=structuredClone(data.example);
      rpm.wireGraph.nodes=rpm.wireGraph.nodes.filter(n=>n.id==='node-rpm');
      rpm.wireGraph.links=rpm.wireGraph.links.filter(l=>l.target==='node-rpm');
      rpm.studioPatch.name='Signed RPM rate in Studio';
      rpm.studioPatch.nodes.find(n=>n.id==='e3-magnitude').params.referenceUnit='rev/s²';
      Object.assign(rpm.studioPatch.links.find(l=>l.target==='e3-magnitude'),{source:'node-rpm',
        binding:{version:1,kind:'unit',from:'rpm/s',to:'rev/s²',quantity:'Rotational acceleration'}});
      fs.writeFileSync(path.join(__dirname,'typed-rate-rpm-example.json'),JSON.stringify(rpm,null,2)+'\n');
    }
    await page.close();
    const live=await browser.newPage({viewport:{width:1500,height:900}});
    live.on('pageerror',e=>errors.push(e.stack));
    await live.goto('http://127.0.0.1:'+server.address().port+'/'+stage);
    await live.locator('#studioWelcome').click();
    await live.getByRole('button',{name:'Patch Studio',exact:true}).click();
    for(const [file,name] of [['typed-rate-rpm-example.json','Signed RPM rate in Studio'],
      ['typed-rate-example.json','Signed throttle and RPM rates']]){
      await live.locator('#studioImportFile').setInputFiles(path.join(__dirname,file));
      await live.locator('#studioPatchName').filter({hasText:name}).waitFor();
    }
    await live.locator('#studioDrive').click();
    await live.waitForFunction(()=>Number(document.querySelector('#studioLive').textContent.replaceAll(',','').match(/^(\d+) RPM/)?.[1])>500);
    const realClock=process.env.APEX_RATE_REALTIME==='1';
    await live.evaluate(useRealClock=>{
      const {WIRE19:w,studio}=testHost;
      if(!useRealClock)testHost.beginTestFrames();
      const pass=studio.frame;
      const edge=studio.links().find(l=>l.target==='e3-magnitude');
      window.liveSamples=[];
      studio.frame=function(ts){
        const node=w.nodes.get(edge.source);
        liveSamples.push({ts,elapsed:node.sampleElapsed,raw:w.values.get(edge.source),
          demand:testHost.throttleDemand(),opening:w.values.get('throttle'),status:node.sampleStatus,
          applied:studio.signalMotion(studio.links().find(l=>l.target==='e3-signed')).raw});
        return pass.call(this,ts);
      };
    },realClock);
    await live.locator('#e4Throttle').hover();
    if(!realClock)await live.evaluate(()=>testHost.advanceTestFrames([16.7,16.7]));
    await live.mouse.down();
    try{
      if(realClock)await live.waitForFunction(()=>liveSamples.some(s=>s.raw>1));
      else await live.evaluate(()=>testHost.advanceTestFrames([16.7,12,29,130]));
    }finally{await live.mouse.up();}
    if(realClock){
      try{await live.waitForFunction(()=>liveSamples.some(s=>s.raw< -1));}
      catch(error){
        // Preserve the actual failure and the measured time intervals for a later comparison.
        const trace=await live.evaluate(()=>liveSamples);
        console.error(JSON.stringify({realtimeReleaseMiss:true,samples:trace},null,2));
        throw error;
      }
    }else await live.evaluate(()=>testHost.advanceTestFrames([25,230,0,280,14,17]));
    const samples=await live.evaluate(()=>liveSamples);
    if(!realClock){
      assert(samples.some(row=>row.status==='Rebased after frame gap'));
      assert(samples.some(row=>row.demand===1));
      assert.equal(samples.at(-1).demand,0);
      for(let i=1;i<samples.length;i++){
        const current=samples[i],previous=samples[i-1],gap=(current.ts-previous.ts)/1000;
        const dt=Math.min(.05,gap),tau=current.demand>previous.opening?.045:.025;
        const expectedOpening=current.demand+(previous.opening-current.demand)*Math.exp(-dt/tau);
        close(current.opening,expectedOpening,1e-9);
        if(gap===0){
          close(current.raw,previous.raw);
          close(current.elapsed,previous.elapsed);
          continue;
        }
        close(current.raw,gap>.25?0:(expectedOpening-previous.opening)/gap);
        close(current.elapsed,gap);
        close(current.applied,current.raw*100);
      }
    }
    const moving=samples.map((s,i)=>({...s,gap:(s.ts-samples[i-1]?.ts)/1000})).filter(s=>s.gap>0&&Math.abs(s.raw)>1);
    assert(moving.some(s=>s.raw>1)&&moving.some(s=>s.raw< -1));
    for(const s of moving){close(s.applied,s.raw*100);close(s.elapsed,s.gap);}
    assert.deepEqual(errors,[]);
    data.live={clock:realClock?'Chromium RAF':'Controlled host RAF',frames:samples.length,moving:moving.length,
      minFrameMs:Math.min(...moving.map(s=>s.elapsed))*1000,maxFrameMs:Math.max(...moving.map(s=>s.elapsed))*1000,
      positive:Math.max(...moving.map(s=>s.raw)),negative:Math.min(...moving.map(s=>s.raw))};
    delete data.example;
    console.log(JSON.stringify(data,null,2));
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
