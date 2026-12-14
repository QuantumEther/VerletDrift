/* APEX's opt-in one-shot graph. The existing host owns decoded buffers and mixing. */
((root)=>{
 'use strict';
 const validNumber=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
 const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
 const limit=64;
 const signalTypes={demand:'ratio',rpm:'rpm',load:'ratio',clutch:'ratio',gear:'number',running:'flag',shifting:'flag',stopping:'flag'};
 const definitions={
  input:{label:'Input signal',ports:{},out:options=>signalTypes[options.signal]},
  derivative:{label:'Rate of change',ports:{value:'ratio'},out:'rate'},
  threshold:{label:'Threshold',ports:{value:['ratio','rate','rpm','number']},out:'flag'},
  range:{label:'Within range',ports:{value:['ratio','rpm','number']},out:'flag'},
  hysteresis:{label:'Hysteresis',ports:{value:'ratio'},out:'flag'},
  rising:{label:'Rising edge',ports:{value:'flag'},out:'flag'},
  and:{label:'All inputs',ports:{a:'flag',b:'flag'},out:'flag'},
  not:{label:'Not',ports:{value:'flag'},out:'flag'},
  cooldown:{label:'Cooldown',ports:{value:'flag'},out:'flag'},
  nearest:{label:'Nearest recording',ports:{value:'rpm'},out:'recording'},
  play:{label:'Recorded one-shot',ports:{trigger:'flag',source:'recording',demand:'ratio'},out:null}
 };
 const config={
  input:{signal:['demand','rpm','load','clutch','gear','running','shifting','stopping']},
  derivative:{interval:[5,250,40],sensitivity:[0,4,1]},
  threshold:{threshold:[-1000,10000,5]},range:{low:[-1000,10000,700],high:[0,12000,2000]},
  hysteresis:{low:[0,1,.35],high:[0,1,.55]},cooldown:{seconds:[0,5,.075]},
  nearest:{selection:['nearest','0','1','2']},
  play:{gain:[0,1,1],pitch:[-12,12,0],blend:[0,1,1]}
 };
 function fields(kind,params={}){
  const out={};
  for(const [key,domain] of Object.entries(config[kind]??{})){
   const numeric=typeof domain[0]==='number';
   const v=params[key]??domain[numeric?2:0];
   if(numeric?!validNumber(v,domain[0],domain[1]):!domain.includes(v))throw Error('Invalid '+kind+' '+key);
   out[key]=v;
  }
  if((kind==='hysteresis'||kind==='range')&&out.low>=out.high)throw Error('Low must be below high');
  return out;
 }
 function factory(){
  const n=(id,kind,values,links)=>({id,kind,params:fields(kind,values),links});
  return {version:1,name:'Recorded throttle blip',nodes:[
   n('pedal','input',{signal:'demand'},{}),n('rpm','input',{signal:'rpm'},{}),
   n('slope','derivative',{}, {value:'pedal'}),
   n('fast','threshold',{}, {value:'slope'}),
   n('held','hysteresis',{}, {value:'pedal'}),
   n('open','rising',{}, {value:'held'}),
   n('gesture','and',{}, {a:'fast',b:'open'}),
   n('rpm-range','range',{}, {value:'rpm'}),
   n('gate','and',{}, {a:'gesture',b:'rpm-range'}),
   n('rearm','cooldown',{}, {value:'gate'}),
   n('clip','nearest',{}, {value:'rpm'}),
   n('output','play',{}, {trigger:'rearm',source:'clip',demand:'pedal'})
  ]};
 }
 function createMachine(temporal,raw){
  if(!temporal?.create)throw Error('Temporal operations are unavailable');
  return temporal.create({version:1,unit:'ratio',quantity:'Throttle opening',...raw});
 }
 function compile(graph,temporal=root.ApexTemporal){
  if(!graph||graph.version!==1||typeof graph.name!=='string'||graph.name.length>80||!Array.isArray(graph.nodes)||graph.nodes.length>limit)throw Error('Invalid version-1 graph or node limit exceeded');
  const byId=new Map(),order=[],seen=new Set(),visiting=new Set();
  for(const row of graph.nodes){
   if(!row||typeof row.id!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(row.id)||byId.has(row.id)||!Object.hasOwn(definitions,row.kind))throw Error('Invalid or duplicate node');
   if(row.params!==undefined&&(!row.params||typeof row.params!=='object'||Array.isArray(row.params)))throw Error('Invalid operation settings');
   if(row.links!==undefined&&(!row.links||typeof row.links!=='object'||Array.isArray(row.links)))throw Error('Invalid input links');
   const spec=definitions[row.kind],params=fields(row.kind,row.params);
   const out=typeof spec.out==='function'?spec.out(params):spec.out;
   const links={};
   for(const key of Object.keys(spec.ports))if(Object.hasOwn(row.links??{},key)){
    if(typeof row.links[key]!=='string')throw Error('Invalid source for '+row.id+'.'+key);
    links[key]=row.links[key];
   }
   byId.set(row.id,{id:row.id,kind:row.kind,params,links,out,machine:null});
  }
  if([...byId.values()].filter(n=>n.kind==='play').length>1)throw Error('One playback destination per graph');
  function visit(node){
   if(visiting.has(node.id))throw Error('Dependency cycle · '+node.id);
   if(seen.has(node.id))return;
   visiting.add(node.id);
   for(const [port,id] of Object.entries(node.links)){
    const upstream=byId.get(id);
    if(!upstream||![definitions[node.kind].ports[port]].flat().includes(upstream.out))throw Error('Incompatible or missing connection · '+node.id+'.'+port);
    visit(upstream);
   }
   visiting.delete(node.id);seen.add(node.id);order.push(node);
  }
  byId.forEach(visit);
  for(const node of order){
   if(node.kind==='hysteresis'||node.kind==='cooldown'||node.kind==='rising')node.machine=createMachine(temporal,{op:node.kind,...node.params});
   if(node.kind==='derivative')node.machine=createMachine(temporal,{op:'rate',gapMs:250});
  }
  const data={version:1,name:graph.name,nodes:[...byId.values()].map(({id,kind,params,links})=>({id,kind,params,links}))};
  const values=new Map();
  let last,latest={};
  function reset(){values.clear();last=undefined;latest={};for(const node of order){node.machine?.reset();node.previous=undefined;}}
  function step(event,bank,emit=()=>{}){
   const {value,timeMs,state={}}=event;
   if(!validNumber(value,0,1)||!Number.isFinite(timeMs)||last&&timeMs<last.timeMs)return latest;
   let sample,threshold=false,derivative;
   for(const n of order){
    const p=n.params,get=key=>values.get(n.links[key]);
    let v;
    switch(n.kind){
     case 'input': v=p.signal==='demand'?value:state[p.signal];break;
     case 'derivative': {
      const a=get('value');
      if(Number.isFinite(a)){
       // For a discrete edge after idle, the duration of the device's travel is unknown.
       // Use the configured observation window for that edge rather than dividing by idle time.
       const elapsed=last?Math.max(.1,Math.min(p.interval,timeMs-last.timeMs)):0;
       if(last&&Number.isFinite(n.previous)){
        n.machine.reset();
        n.machine.step(n.previous,timeMs-elapsed);
        const rate=n.machine.step(a,timeMs);
        if(Number.isFinite(rate))v=rate*p.sensitivity;
       }
       n.previous=a;
      }else{n.machine.reset();n.previous=undefined;}
      derivative=v;
      break;
     }
     case 'threshold': v=Number.isFinite(get('value'))&&get('value')>=p.threshold;break;
     case 'range': v=Number.isFinite(get('value'))&&get('value')>=p.low&&get('value')<p.high;break;
     case 'hysteresis': v=n.machine.step(get('value'),timeMs);threshold=v;break;
     case 'rising': case 'cooldown': v=n.machine.step(get('value')===true,timeMs);break;
     case 'and': v=get('a')===true&&get('b')===true;break;
     case 'not': v=typeof get('value')==='boolean'?!get('value'):false;break;
     case 'nearest': {
      const rpm=get('value');
      if(p.selection!=='nearest')v=bank[Number(p.selection)];
      else if(Number.isFinite(rpm)&&rpm>0)v=bank.reduce((best,row)=>
       !best||Math.abs(Math.log(rpm/row.rpm))<Math.abs(Math.log(rpm/best.rpm))?row:best,undefined);
      break;
     }
     case 'play': {
      if(get('trigger')===true){
       const demand=get('demand');
       sample=get('source');
       const gain=p.gain*(Number.isFinite(demand)?.65+.35*clip((demand-.55)/.45,0,1):.65);
       emit({sample,gain,pitch:p.pitch,blend:p.blend,event});
      }
      break;
     }
    }
    values.set(n.id,v);
   }
   last=event;
   latest={derivative,threshold,sample:sample?.label};
   return latest;
  }
  return {data,step,reset,get:id=>values.get(id)};
 }
 const fixtureDefs=[{rpm:960,duration:.400,label:'Generated idle slice'},{rpm:1290,duration:.510,label:'Generated low-mid slice'},{rpm:1750,duration:.440,label:'Generated upper slice'}];
 function fixture(context){
  return fixtureDefs.map(({rpm,duration,label})=>{
   const sr=context.sampleRate,buffer=context.createBuffer(1,Math.round(duration*sr),sr);
   const samples=buffer.getChannelData(0);
   let phase=0;
   for(let i=0;i<samples.length;i++){
    const t=i/sr,r=t/duration;
    phase+=2*Math.PI*(rpm/30+95*Math.sin(Math.PI*r)**2)/sr;
    const fade=Math.min(1,t/.006,(duration-t)/.006);
    samples[i]=fade*(.19*Math.sin(phase)+.08*Math.sin(2*phase)+.04*Math.sin(3*phase))*Math.exp(-2*r);
   }
   return {rpm,label,buffer,generated:true};
  });
 }
 function createPlayer(getAudio,observe=()=>{}){
  let voice,probe,probeData,serial=0;
  function stop(duck=true,seconds=.025){
   const a=getAudio();if(!a?.context||!voice)return;
   const {context,loop}=a,now=context.currentTime,v=voice;
   voice=null;
   const automation=v.g.gain;
   if(typeof automation.cancelAndHoldAtTime==='function')automation.cancelAndHoldAtTime(now);
   else{const value=automation.value;automation.cancelScheduledValues(now);automation.setValueAtTime(value,now);}
   automation.linearRampToValueAtTime(0,now+seconds);
   try{v.source.stop(now+seconds);}catch{}
   if(duck&&loop){loop.gain.cancelScheduledValues(now);loop.gain.setTargetAtTime(1,now,seconds/3);}
   probe=null;
  }
  function play(request,inspect=false){
   const a=getAudio();
   if(!request.sample)return {why:'No recording selected or loaded'};
   if(!a?.context||!a?.destination||a.context.state!=='running')return {why:'Audio is suspended or unavailable'};
   const {context,destination,loop}=a,now=context.currentTime,id=++serial;
   stop(false);
   const {sample,gain,pitch,blend}=request;
   const rate=2**(pitch/12);
   const source=context.createBufferSource(),g=context.createGain();
   source.buffer=sample.buffer;source.playbackRate.value=rate;
   source.connect(g);g.connect(destination);
   const end=now+sample.buffer.duration/rate,attack=Math.min(.018,(end-now)/3),release=Math.min(.075,(end-now)*.25);
   g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(gain,now+attack);
   g.gain.setValueAtTime(gain,end-release);g.gain.linearRampToValueAtTime(0,end);
   if(loop){
    const duck=1-.82*gain*blend;
    loop.gain.cancelScheduledValues(now);loop.gain.setTargetAtTime(duck,now,.009);
    loop.gain.setTargetAtTime(1,end-release,.022);
   }
   let meter;
   if(inspect&&typeof context.createAnalyser==='function'){
    meter=context.createAnalyser();meter.fftSize=256;g.connect(meter);
    probe=meter;probeData??=new Float32Array(256);
   }
   voice={source,g,id};
   source.onended=()=>{
    source.disconnect();g.disconnect();meter?.disconnect();
    if(probe===meter)probe=null;
    if(voice?.id===id)voice=null;
    observe({id,endedAt:context.currentTime});
   };
   source.start(now);
   return {id,time:now,end,selected:sample.label,rate};
  }
  function sample(){
   if(!probe||!voice)return null;
   probe.getFloatTimeDomainData(probeData);
   let peak=0;
   for(const v of probeData)peak=Math.max(peak,Math.abs(v));
   return peak>1e-5?{id:voice.id,peak,time:getAudio().context.currentTime}:null;
  }
  return {play,stop,sample,active:()=>Boolean(voice)};
 }
 root.ApexBlip={definitions,config,factory,compile,fixture,createPlayer};
})(globalThis);
