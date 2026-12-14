'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..'),route='/research/apex-composition-lab/stage-07/',
  publication='/research/apex-composition-lab/stage-07-phase-iv/bridge-core.js';
const ready='histCommit();apexSessionSetup();apexWelcome();';
const quantity='function wireQuantity(id,key,nodes=WIRE19.nodes){';
function exact(source,needle,insert){
  assert.equal(source.split(needle).length,2,'Expected one harness anchor');
  return source.replace(needle,()=>needle+insert);
}
const server=http.createServer((request,response)=>{
  try{
    const pathname=new URL(request.url,'http://localhost').pathname;
    const filename=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!filename.startsWith(path.join(root,'research')+path.sep))return response.writeHead(404).end();
    const content=fs.readFileSync(filename);
    response.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(filename)]||'application/octet-stream');
    if(pathname!==route)return response.end(content);
    const source=exact(exact(content.toString(),quantity,`
      if(id==='phaseIVStudioPublish')return ApexQuantities.port({unit:'ratio',quantity:'Amplitude gain'});
    `),ready,`
      window.bridgeNative={WIRE19,studio,wireSignals,wirePrepareGraph,wireApply,wireEvaluate,wireManual,
        wireQuantity,wireRead,masterSchedule,ensureAudio,context:()=>AC,getGain:()=>MASTER?.gain.value};
    `);
    response.end(source);
  }catch(error){response.writeHead(404).end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    await page.waitForFunction(()=>window.bridgeNative?.studio);
    await page.addScriptTag({url:'http://127.0.0.1:'+server.address().port+publication});
    const results=await page.evaluate(async()=>{
      const h=window.bridgeNative,q=ApexQuantities,registry=window.ApexStudioModel;
      await h.ensureAudio();
      if(h.context()?.state==='suspended')await h.context().resume();
      h.context();
      const demo=window.ApexPublicationLab.createDemo(),contract=demo.contract;
      const channel=window.ApexPublicationLab.createChannel(contract);
      let reading;
      h.wireSignals.set('phaseIVStudioPublish',{unit:'ratio',name:'Studio publication, previous tick',read:()=>reading});
      h.WIRE19.controls.get('vol').input.value='.80';
      const binding=q.author(h.wireQuantity('phaseIVStudioPublish'),h.wireQuantity('vol','in'));
      const candidate={version:3,nodes:[],links:[{source:'phaseIVStudioPublish',target:'vol',port:'in',binding}]};
      h.wireApply(h.wirePrepareGraph(candidate));
      const gain={unit:'ratio',quantity:'Amplitude gain'},percent={unit:'percent',quantity:'Amplitude gain'};
      const times=registry.make('e3-feedback','foundation',{operation:{op:'multiply',ports:{a:gain},
        defaults:{b:.25}}});
      const plus=registry.make('e3-publish','foundation',{operation:{op:'add',ports:{a:gain},
        defaults:{b:.30},output:percent}});
      const a={source:'vol',target:times.id,port:'a',binding:q.author(h.wireQuantity('vol'),q.studioPort(registry,times,'a'))};
      const b={source:times.id,target:plus.id,port:'a',binding:q.author(q.studioPort(registry,times),q.studioPort(registry,plus,'a'))};
      const patch={...registry.empty(),name:'Delayed typed publication proof',nodes:[times,plus],links:[a,b]};
      h.studio.restore(h.studio.prepare(patch));
      const saved=JSON.parse(JSON.stringify(h.studio.data()));
      h.studio.restore(h.studio.prepare(saved));
      let time=0,lastTick=0;
      const trace=[];
      const steps=[16,16,27,8,42,16,0,33,19,16];
      for(const [ordinal,dtMs] of steps.entries()){
        time+=dtMs;channel.begin(++lastTick,time);
        const previous=channel.read();
        reading=previous?.value;
        h.wireEvaluate(dtMs/1000);
        const published=h.studio.readFoundation(plus.id)?.value,effective=h.wireRead('vol');
        const publish=ordinal!==5;
        let rejected=null;
        if(ordinal===4){
          try{channel.publish('wire19:competing-source',77);}
          catch(error){rejected=error.message;}
        }
        const ref=demo.step({dtMs,publish,conflict:ordinal===4});
        if(publish)channel.publish(contract.writer,published);
        if(channel.read()!==previous)throw Error('Staged value leaked into the same evaluation');
        trace.push({tick:lastTick,time,publicationTick:previous?.tick??null,effective,published,
          scheduled:h.masterSchedule.target,publish,rejected,ref});
        channel.commit();
      }
      const diagnostics=channel.diagnostics(),context=h.context().state;
      let destinationConflict=null;
      try{h.wirePrepareGraph({...candidate,links:[...candidate.links,{source:'throttle',target:'vol',port:'in'}]});}
      catch(error){destinationConflict=error.message;}
      h.wireSignals.delete('phaseIVStudioPublish');
      h.wireApply(h.wirePrepareGraph({version:3,nodes:[],links:[]}));
      h.wireEvaluate(.016);
      return {trace,diagnostics,destinationConflict,manualAfterDisconnect:h.wireRead('vol'),
        scheduledAfterDisconnect:h.masterSchedule.target,context,nativeStudioVersion:saved.version};
    });
    assert.deepEqual(errors,[]);
    assert.equal(results.trace.length,10);
    for(const row of results.trace){
      assert(Math.abs(row.effective-row.ref.effective)<1e-12,JSON.stringify(row));
      assert(Math.abs(row.published-row.ref.studioPercent)<1e-10,JSON.stringify(row));
      assert(Math.abs(row.scheduled-row.ref.scheduledTarget)<1e-12,JSON.stringify(row));
      assert.equal(row.publicationTick,row.ref.sourceTick);
    }
    assert.equal(results.trace[6].effective,.8);
    assert.match(results.trace[4].rejected,/Writer conflict/);
    assert.match(results.destinationConflict,/already has a cable/);
    assert.equal(results.manualAfterDisconnect,.8);
    assert.equal(results.scheduledAfterDisconnect,.52);
    assert.equal(results.diagnostics.missing,1);
    const data={browser:browser.version(),scope:'Research-only loopback response adds an explicit typed source. Native Studio compilation and WIRE19 evaluation, including Master scheduling, run unchanged.',...results};
    fs.writeFileSync(path.join(__dirname,'bridge-results.json'),JSON.stringify(data,null,2)+'\n');
    console.log('PASS native Studio → delayed typed publication → WIRE19 Master, 10 control evaluations');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
