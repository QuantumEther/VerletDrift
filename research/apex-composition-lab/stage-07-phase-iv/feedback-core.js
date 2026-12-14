((root)=>{
  'use strict';
  const limits=Object.freeze({modes:12,edges:48,duration:8,delaySeconds:.25,impulses:16,rateMin:8000,rateMax:96000});
  function bounded(value,min,max,label) {
    if(!Number.isFinite(value)||value<min||value>max)throw Error(label+' must be between '+min+' and '+max);
    return value;
  }
  const defaultGraph=()=>{
    const modes=[
      {id:'A',frequency:220,decay:.46,distance:.05},
      {id:'B',frequency:223,decay:.51,distance:.40},
      {id:'C',frequency:216,decay:.66,distance:.65}
    ];
    const edges=[['A','B'],['B','C'],['C','A'],['B','A'],['C','B'],['A','C']]
      .map(([from,to])=>({from,to,delayMs:19,weight:1}));
    return {version:1,sampleRate:48000,duration:4,couplingRate:28,modes,edges,
      impulses:[{at:0,target:'A',level:.58}]};
  };
  function findPath(adjacency,start,goal,seen=new Set()){
    if(start===goal)return [start];
    if(seen.has(start))return null;
    seen.add(start);
    for(const next of adjacency.get(start)??[]){
      const path=findPath(adjacency,next,goal,seen);
      if(path)return [start,...path];
    }
    return null;
  }
  function prepare(graph){
    if(graph?.version!==1)throw Error('Expected delayed resonator schema 1');
    const fs=bounded(graph.sampleRate,limits.rateMin,limits.rateMax,'Sample rate');
    if(!Number.isInteger(fs))throw Error('Sample rate must be an integer');
    const duration=bounded(graph.duration,.05,limits.duration,'Duration');
    const couplingRate=bounded(graph.couplingRate,0,80,'Coupling rate');
    const modeRows=graph.modes,edgeRows=graph.edges,impulseRows=graph.impulses;
    if(!Array.isArray(modeRows)||modeRows.length<1||modeRows.length>limits.modes)throw Error('Invalid number of modes');
    if(!Array.isArray(edgeRows)||edgeRows.length>limits.edges)throw Error('Invalid number of edges');
    if(!Array.isArray(impulseRows)||impulseRows.length>limits.impulses)throw Error('More than '+limits.impulses+' impulses would exceed the render budget');
    const modes=new Map(),edges=[],paths=new Map(),instant=new Map();
    for(const mode of modeRows){
      const id=mode?.id;
      if(typeof id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,15}$/.test(id)||modes.has(id))throw Error('Invalid or duplicate resonator identifier');
      const frequency=bounded(mode.frequency,15,fs*.45,id+' frequency');
      const decay=bounded(mode.decay,.015,5,id+' decay'),distance=bounded(mode.distance??0,0,20,id+' distance');
      const theta=2*Math.PI*frequency/fs;
      modes.set(id,{id,index:modes.size,frequency,decay,distance,r:Math.exp(-1/(decay*fs)),cos:Math.cos(theta),sin:Math.sin(theta),incoming:[]});
    }
    const pairs=new Set();
    for(const edge of edgeRows){
      if(!modes.has(edge?.from)||!modes.has(edge?.to))throw Error('Unknown coupling endpoint');
      const {from,to}=edge;
      const key=from+'→'+to;
      if(pairs.has(key))throw Error('Duplicate coupling edge '+key);
      pairs.add(key);
      const ms=bounded(edge.delayMs,0,limits.delaySeconds*1000,key+' delay');
      // Positive delays round to a whole sample. Even a fractional one stays causal.
      const delay=ms===0?0:Math.max(1,Math.round(ms*fs/1000));
      const weight=bounded(edge.weight,0,1,key+' coefficient weight');
      if(weight===0)continue;
      const output={from,to,delay,weight};
      edges.push(output);
      paths.set(from,[...(paths.get(from)??[]),to]);
      if(delay===0)instant.set(from,[...(instant.get(from)??[]),to]);
      modes.get(to).incoming.push(output);
    }
    const seen=new Set(),order=[];
    function visit(id,trail){
      if(trail.includes(id))throw Error('Algebraic loop '+[...trail.slice(trail.indexOf(id)),id].join(' → ')+' has no delayed edge');
      if(seen.has(id))return;
      for(const next of instant.get(id)??[])visit(next,[...trail,id]);
      seen.add(id);
      order.unshift(modes.get(id));
    }
    for(const id of modes.keys())visit(id,[]);
    const witnesses=edges.filter(edge=>edge.delay>0).map(edge=>({
      edge:edge.from+' → '+edge.to,delaySamples:edge.delay,returnPath:findPath(paths,edge.to,edge.from)
    })).filter(edge=>edge.returnPath!==null);
    const length=Math.ceil(duration*fs);
    const impulses=impulseRows.map((impulse,ordinal)=>{
      if(!modes.has(impulse?.target))throw Error('Unknown excitation target');
      const at=bounded(impulse.at,0,duration-1/fs,'Impulse time');
      const level=bounded(impulse.level,0,1,'Impulse level');
      return {frame:Math.round(at*fs),target:modes.get(impulse.target).index,level,ordinal};
    }).sort((a,b)=>a.frame-b.frame||a.ordinal-b.ordinal);
    // Each coefficient is nonnegative. The sum of self and all incoming gains is r < 1.
    const fraction=-Math.expm1(-couplingRate/fs);
    for(const mode of modes.values()){
      const total=mode.incoming.reduce((sum,edge)=>sum+edge.weight,0);
      mode.keep=total?mode.r*(1-fraction):mode.r;
      for(const edge of mode.incoming){
        edge.index=modes.get(edge.from).index;
        edge.gain=mode.r*fraction*edge.weight/total;
      }
    }
    return {order,modes:[...modes.values()],sampleRate:fs,duration,length,impulses,witnesses,
      ringLength:1+Math.max(0,...edges.map(edge=>edge.delay)),
      bound:impulses.reduce((sum,impulse)=>sum+impulse.level,0),
      maxRowGain:Math.max(...order.map(mode=>mode.keep+mode.incoming.reduce((sum,edge)=>sum+edge.gain,0)))};
  }
  function render(graph){
    const p=prepare(graph),{length,sampleRate,modes,ringLength,order,impulses}=p,m=modes.length;
    const re=Array.from({length:m},()=>new Float64Array(ringLength));
    const im=Array.from({length:m},()=>new Float64Array(ringLength));
    const a=new Float64Array(m),b=new Float64Array(m),excitation=new Float64Array(m);
    const pcm=new Float32Array(length),peakByMode=new Float64Array(m);
    const bucket=Math.max(1,Math.ceil(length/720));
    const waveform=[],energy=[],history=[];
    const bucketEnergy=new Float64Array(m);
    let pointer=0,firstEvent=0,peak=0,squares=0,bucketMin=0,bucketMax=0,bucketCount=0;
    for(let frame=0;frame<length;frame++){
      excitation.fill(0);
      while(firstEvent<impulses.length&&impulses[firstEvent].frame===frame){
        const trigger=impulses[firstEvent++];
        excitation[trigger.target]+=trigger.level;
      }
      let mixed=0;
      for(const mode of order){
        const i=mode.index;
        let x=a[i]*mode.keep+excitation[i],y=b[i]*mode.keep;
        for(const edge of mode.incoming){
          if(edge.delay===0){
            x+=edge.gain*a[edge.index];
            y+=edge.gain*b[edge.index];
          }else{
            const slot=(pointer-edge.delay+ringLength)%ringLength;
            x+=edge.gain*re[edge.index][slot];
            y+=edge.gain*im[edge.index][slot];
          }
        }
        a[i]=mode.cos*x-mode.sin*y;
        b[i]=mode.sin*x+mode.cos*y;
        re[i][pointer]=a[i];im[i][pointer]=b[i];
        const e=a[i]*a[i]+b[i]*b[i];
        peakByMode[i]=Math.max(peakByMode[i],Math.sqrt(e));
        bucketEnergy[i]+=e;
        mixed+=a[i]/(1+mode.distance*mode.distance);
      }
      pointer=(pointer+1)%ringLength;
      // Protect playback at the output only. Modal history uses the raw state.
      const sample=.24*Math.tanh(mixed*.8);
      pcm[frame]=sample;
      peak=Math.max(peak,Math.abs(sample));squares+=sample*sample;
      bucketMin=Math.min(bucketMin,sample);bucketMax=Math.max(bucketMax,sample);bucketCount++;
      if(bucketCount===bucket||frame===length-1){
        waveform.push([bucketMin,bucketMax]);
        const mean=Array.from(bucketEnergy,sum=>sum/bucketCount);
        history.push(mean);
        energy.push(mean.reduce((sum,value)=>sum+value,0));
        bucketEnergy.fill(0);bucketMin=0;bucketMax=0;bucketCount=0;
      }
    }
    return {pcm,sampleRate,duration:p.duration,modes:modes.map(mode=>mode.id),waveform,energy,history,
      rms:Math.sqrt(squares/length),peak,peakByMode:[...peakByMode],bound:p.bound,maxRowGain:p.maxRowGain,
      witnesses:p.witnesses,ringBytes:16*m*ringLength,renderedEvents:impulses.length};
  }
  function spectrum(pcm,fs){
    const n=8192,N=Math.min(n,pcm.length);
    const from=Math.min(Math.floor(.012*fs),Math.max(0,pcm.length-N));
    const re=new Float64Array(n),im=new Float64Array(n);
    let sumWindow=0;
    for(let index=0,reverse=0;index<n;index++){
      const window=index<N&&N>1?.5-.5*Math.cos(2*Math.PI*index/(N-1)):0;
      re[reverse]=(pcm[from+index]??0)*window;
      sumWindow+=window;
      let mask=n>>1;
      while(mask&&(reverse&mask)){reverse^=mask;mask>>=1;}
      reverse^=mask;
    }
    for(let step=2;step<=n;step*=2){
      for(let offset=0;offset<step/2;offset++){
        const theta=-2*Math.PI*offset/step,c=Math.cos(theta),s=Math.sin(theta);
        for(let i=offset;i<n;i+=step){
          const j=i+step/2,u=re[j]*c-im[j]*s,v=re[j]*s+im[j]*c;
          re[j]=re[i]-u;im[j]=im[i]-v;re[i]+=u;im[i]+=v;
        }
      }
    }
    const limit=Math.min(n/2,Math.floor(2200*n/fs)+1);
    return Array.from({length:limit},(_,i)=>({hz:i*fs/n,db:Math.max(-96,20*Math.log10(Math.max(1e-12,2*Math.hypot(re[i],im[i])/sumWindow)))}));
  }

  const api=Object.freeze({defaultGraph,limits,prepare,render,spectrum});
  root.ApexFeedbackLab=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
