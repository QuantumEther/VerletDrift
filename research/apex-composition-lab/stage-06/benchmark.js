(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const probeURL=new URL('benchmark-probe.js?v=6.3',document.currentScript.src);
  const round=n=>Math.round(n*1000)/1000;
  let running=false,stop=false,context=null,results=[];
  function setup(ctx,destination,kind,count,seconds){
    const rate=ctx.sampleRate,frames=Math.round(rate*.3);
    const buffers=[1,2].map(channels=>{
      const b=ctx.createBuffer(channels,frames,rate);
      for(let ch=0;ch<channels;ch++){
        const data=b.getChannelData(ch);
        for(let i=0;i<frames;i++)data[i]=.4*Math.sin(2*Math.PI*i*(66+ch*3)/frames);
      }
      return b;
    });
    const start=ctx.currentTime+.12,level=ctx.createGain(),nodes=[],analysers=[];
    level.gain.value=.6/Math.sqrt(count);level.connect(destination);nodes.push(level);
    let sources=0;
    for(let i=0;i<count;i++){
      const type=kind==='mixed'?['stereo','persistent','spatial','filter','sustain'][i%5]:kind;
      if(type==='persistent'&&i%4!==0&&kind!=='mixed')continue;
      const oscillator=type==='modal'||type==='persistent';
      const src=oscillator?ctx.createOscillator():ctx.createBufferSource();
      if(oscillator)src.frequency.value=110+(i*29)%1400;
      else {src.buffer=buffers[type==='mono'?0:1];src.loop=true;src.playbackRate.value=.78+(i%53)/100;}
      let tail=src;nodes.push(src);sources++;
      if(['modal','persistent','sustain'].includes(type)){
        const gain=ctx.createGain();gain.gain.value=.006;tail.connect(gain);tail=gain;nodes.push(gain);
        const interval=type==='persistent'?.23:1.1;
        for(let t=(i%17)*.007;t<seconds;t+=interval){
          const at=start+t;
          gain.gain.setTargetAtTime(.5,at,.015);
          gain.gain.setTargetAtTime(.006,at+.07,.12);
        }
      }
      if(type==='filter'){
        const f=ctx.createBiquadFilter();f.frequency.value=500+i%3500;tail.connect(f);tail=f;nodes.push(f);
      }
      if(type==='spatial'){
        const p=ctx.createStereoPanner();p.pan.value=(i%23-11)/11;tail.connect(p);tail=p;nodes.push(p);
      }
      if(type==='spectral'){
        const a=ctx.createAnalyser();a.fftSize=2048;tail.connect(a);tail=a;nodes.push(a);analysers.push(a);
      }
      tail.connect(level);
      src.start(start);src.stop(start+seconds+.25);
    }
    return {nodes,analysers,sources};
  }
  async function step(ctx,kind,count,seconds){
    const probe=new AudioWorkletNode(ctx,'apex-benchmark-probe');
    let render;
    probe.port.onmessage=e=>{render={...e.data,wall:performance.now()};};
    probe.connect(ctx.destination);
    const init=performance.now(),fixture=setup(ctx,probe,kind,count,seconds+1),setupMs=performance.now()-init;
    const initial=performance.now(),frame=[],reads=[],fft=new Float32Array(1024);
    let previous=initial,lastRead=initial,first,last;
    try{
      while(!stop&&performance.now()-initial<(seconds+.7)*1000){
        const ts=await new Promise(resolve=>{
          const timer=setTimeout(()=>{cancelAnimationFrame(frameId);resolve(performance.now());},300);
          const frameId=requestAnimationFrame(time=>{clearTimeout(timer);resolve(time);});
        });
        if(document.hidden)throw Error('Benchmark paused because the tab went into the background. Rerun in the foreground.');
        if(ts-initial>450){frame.push(ts-previous);if(render){first??=render;last=render;}}
        previous=ts;
        if(ts-lastRead>=100&&fixture.analysers.length){
          lastRead=ts;const before=performance.now();
          for(const a of fixture.analysers)a.getFloatFrequencyData(fft);
          reads.push(performance.now()-before);
        }
      }
    }finally{
      for(const n of fixture.nodes){if(typeof n.stop==='function')try{n.stop();}catch{}n.disconnect();}
      probe.port.close();probe.disconnect();
    }
    if(stop)return;
    const offline=new OfflineAudioContext(2,ctx.sampleRate,ctx.sampleRate);
    setup(offline,offline.destination,kind,count,1);
    const before=performance.now();await offline.startRendering();const offlineMs=performance.now()-before;
    const percentile=list=>list.length?round(list.sort((a,b)=>a-b)[Math.floor(.95*(list.length-1))]):null;
    const wallSeconds=(last?.wall-first?.wall)/1000;
    return {workload:kind,requestedSources:count,actualSourceNodes:fixture.sources,sampleRate:ctx.sampleRate,setupMs:round(setupMs),
      foregroundFrameP95Ms:percentile(frame),spectralReadbackP95Ms:percentile(reads),renderedToWallRatio:wallSeconds>0?round((last.frames-first.frames)/ctx.sampleRate/wallSeconds):null,
      internallySilentBlocks:first&&last?last.silent-first.silent:null,observedBlocks:first&&last?last.blocks-first.blocks:null,offlineRealtimeFactor:round(1000/offlineMs)};
  }
  document.querySelector('form').onsubmit=async e=>{
    e.preventDefault();if(running)return;
    running=true;stop=false;results=[];$('run').disabled=true;$('stop').disabled=false;$('save').disabled=true;$('results').textContent='';
    $('status').textContent='Opening audio device…';
    try{
      const rate=Number($('rate').value),kind=$('workload').value,seconds=$('seconds').valueAsNumber;
      context=new AudioContext(rate?{sampleRate:rate}:{});
      await context.resume();await context.audioWorklet.addModule(probeURL);
      $('status').textContent='Starting at '+context.sampleRate+' Hz.';
      for(const count of $('sources').value==='sweep'?[96,128,256,512,1024,2048]:[Number($('sources').value)]){
        if(stop)break;
        $('status').textContent='Running '+count+' '+kind+' sources…';
        const result=await step(context,kind,count,seconds);
        if(result)results.push(result);
        $('results').textContent=JSON.stringify(results,null,2);
      }
      $('status').textContent=stop?'Stopped.':'Finished.';
    }catch(error){$('status').textContent=error.message;}
    finally{await context?.close().catch(()=>{});context=null;running=false;$('run').disabled=false;$('stop').disabled=true;$('save').disabled=!results.length;}
  };
  $('stop').onclick=()=>{stop=true;};
  $('save').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({at:new Date().toISOString(),browser:navigator.userAgent,logicalProcessors:navigator.hardwareConcurrency,crossOriginIsolated,
      webGPU:Boolean(navigator.gpu),results},null,2)],{type:'application/json'}));
    const anchor=document.createElement('a');anchor.href=url;anchor.download='apex-benchmark.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
})();
