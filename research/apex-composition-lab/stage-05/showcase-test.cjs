const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

const fixture=path.join(__dirname,'../stage-01/fixture/base.wav');
const scriptFiles=['model.js','instruments.js','audio.js'];
const server=http.createServer((request,response)=>{
  if(request.url==='/fixture.wav'){
    response.setHeader('Content-Type','audio/wav');
    fs.createReadStream(fixture).pipe(response);
  }else if(scriptFiles.includes(request.url.slice(1))){
    response.setHeader('Content-Type','text/javascript');
    fs.createReadStream(path.join(__dirname,request.url.slice(1))).pipe(response);
  }else{
    response.setHeader('Content-Type','text/html');
    response.end('<!doctype html><title>APEX instrument rendering</title>');
  }
});

async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try{
    const page=await browser.newPage();
    await page.goto('http://127.0.0.1:'+server.address().port);
    for(const script of scriptFiles)await page.addScriptTag({url:'/'+script});
    const result=await page.evaluate(async()=>{
      const {ApexShowcase,ApexStudioModel:model,ApexStudioAudio:Audio}=window;
      const rate=44100, seconds=8;
      const file=await (await fetch('/fixture.wav')).arrayBuffer();
      const fileContext=new OfflineAudioContext(1,1,rate);
      const fixture=await fileContext.decodeAudioData(file);
      async function render(instrument,alternate=false){
        const {controls,patch,phrase}=instrument,ctx=new OfflineAudioContext(2,rate*seconds,rate);
        const sends=ctx.createGain();sends.connect(ctx.destination);
        const engine=ctx.createBufferSource();
        const signal=ctx.createBuffer(1,rate*3.8,rate);
        signal.copyToChannel(fixture.getChannelData(0).slice(5*rate,8.8*rate),0);
        engine.buffer=signal;
        const audio=new Audio(ctx,sends,{
          taps:()=>({recorded:engine,pre:engine,post:engine}),
          listen:()=>{}
        });
        const composition=structuredClone(patch);
        if(alternate){
          const macro=controls.find(control=>control.key==='amplitude'||control.key==='gain'||control.key==='release');
          if(macro)composition.nodes.find(node=>node.id===macro.id).params[macro.key]=macro.min;
        }
        const graph=model.compile(composition,()=>false);
        const snap={rpm:930,throttle:0,torque:25,speed:0,load:.2};
        function control(id){
          const n=graph.nodes.get(id);
          if(n.kind==='curve'){
            const edge=graph.modulation.get(n.id+':value');
            const input=edge&&!edge.muted?control(edge.source):n.params.min;
            return model.curve(n.params,input);
          }
          return snap[n.kind];
        }
        function value(node,key){
          const edge=graph.modulation.get(node.id+':'+key);
          return edge&&!edge.muted?control(edge.source):node.params[key];
        }
        const failures=[],timeline=new Map();
        const action=(time,fn)=>{
          if(!timeline.has(time))timeline.set(time,[]);
          timeline.get(time).push(fn);
        };
        function fire(kind,note,vel,duration){
          for(const {target} of graph.routes.get(kind)??[]){
            const n=graph.nodes.get(target),params={...n.params};
            for(const k of model.types[n.kind].numeric)params[k]=value(n,k);
            const output=audio.strike(n,params,vel,note,duration);
            if(typeof output==='string')failures.push(output);
          }
        }
        audio.reconcile(graph);audio.listen('patch');audio.update(graph,value);
        engine.start(.08);engine.stop(3.7);
        action(.16,()=>fire('manual',undefined,.91));
        action(.44,()=>fire('gear',undefined,.74));
        action(.97,()=>{Object.assign(snap,{rpm:2700,throttle:.44,torque:105,load:.55});audio.update(graph,value);});
        action(1.66,()=>fire('clutch',undefined,.74));
        action(1.82,()=>{Object.assign(snap,{rpm:5180,throttle:.81,torque:165,load:.79});audio.update(graph,value);});
        action(2.35,()=>fire('redline',undefined,.81));
        action(2.86,()=>{Object.assign(snap,{rpm:1300,throttle:.07,torque:32,load:.2});audio.update(graph,value);});
        for(const {start,end,n,vel} of phrase??[]){
          action(start,()=>fire('midi',n,vel,end-start));
        }
        for(const [t,steps] of timeline)void ctx.suspend(t).then(()=>{steps.forEach(run=>run());return ctx.resume();});
        const buffer=await ctx.startRendering();
        const stereo=[buffer.getChannelData(0),buffer.getChannelData(1)];
        let peak=0,sum=0,bass=0,wide=0,late=0,difference=0,frames=0;
        for(let i=0;i<buffer.length;i++){
          const l=stereo[0][i],r=stereo[1][i],mono=.5*(l+r);
          peak=Math.max(peak,Math.abs(l),Math.abs(r));sum+=(l*l+r*r)/2;
          bass+=.028*(mono-bass);wide+=bass*bass;difference+=(l-r)**2;
          if(i>rate*3.55&&i<rate*6){late+=mono*mono;frames++;}
        }
        audio.dispose();
        return {peak,rms:Math.sqrt(sum/buffer.length),tail:Math.sqrt(late/frames),
          lowBand:Math.sqrt(wide/buffer.length),stereoDifference:Math.sqrt(difference/buffer.length),failures};
      }
      const instruments=[];
      for(const instrument of ApexShowcase.instruments){
        const primary=await render(instrument);
        const adjusted=await render(instrument,true);
        instruments.push({name:instrument.name,...primary,macroRms:adjusted.rms,macroDifference:Math.abs(primary.rms-adjusted.rms)});
      }
      return instruments;
    });
    console.table(result.map(({name,peak,rms,tail,stereoDifference,macroDifference,failures})=>
      ({name,peak:peak.toFixed(4),rms:rms.toFixed(4),tail:tail.toFixed(5),
        stereoDifference:stereoDifference.toFixed(4),macroDifference:macroDifference.toFixed(5),failures:failures.join(', ')})));
    for(const record of result){
      assert(record.peak>.002&&record.peak<.85,record.name+' headroom');
      assert(record.rms>.0005,record.name+' RMS');
      assert(record.macroDifference>.00004,record.name+' macro signal change');
      assert.deepEqual(record.failures,[],record.name+' voice budget');
    }
    const titan=result[0],requiem=result[4];
    assert(titan.tail>.00008&&requiem.tail>.00008,'Persistent metal and room return');
    console.log('PASS six real Web Audio renders with public engine PCM, playable fallback banks, bounded peaks and measured macro changes.');
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;server.close();});
