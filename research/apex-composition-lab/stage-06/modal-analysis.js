(() => {
  'use strict';
  const {analyze,size}=window.ApexModalCore;
  const url=new URL('modal-worker.js?v=6.3',document.currentScript.src);
  const cache=new WeakMap();
  const stats={completed:0,busy:0,cpuMs:0};
  const slots=[];
  const concurrency=Math.min(3,Math.max(1,(navigator.hardwareConcurrency||2)-1));
  function windows(buffer){
    const result=[];
    for(let ch=0;ch<buffer.numberOfChannels;ch++){
      const pcm=buffer.getChannelData(ch);
      for(const t of [.055,.18,.45]){
        const start=Math.min(Math.round(t*buffer.sampleRate),Math.max(0,pcm.length-size));
        result.push(pcm.subarray(start,start+size));
      }
    }
    return result;
  }
  function get(buffer,fft){
    if(!cache.has(buffer))cache.set(buffer,analyze(windows(buffer),buffer.sampleRate,fft));
    return cache.get(buffer);
  }
  function prepare(buffer,fft){
    if(cache.has(buffer))return Promise.resolve(cache.get(buffer));
    let slot=slots.find(s=>!s.busy);
    if(!slot&&slots.length<concurrency){
      try{slot={worker:new Worker(url)};slots.push(slot);}catch{}
    }
    if(!slot)return Promise.resolve(get(buffer,fft));
    const slices=windows(buffer).map(p=>p.slice());
    slot.busy=true;stats.busy++;
    return new Promise(resolve=>{
      const finish=(result,ms)=>{
        clearTimeout(timeout);
        slot.worker.onmessage=slot.worker.onerror=null;
        slot.busy=false;stats.busy--;
        if(result){cache.set(buffer,result);stats.completed++;stats.cpuMs+=ms;}
        else {slot.worker.terminate();slots.splice(slots.indexOf(slot),1);}
        resolve(get(buffer,fft));
      };
      const timeout=setTimeout(()=>finish(),4000);
      slot.worker.onmessage=e=>finish(e.data.modes,e.data.ms);
      slot.worker.onerror=e=>{e.preventDefault();finish();};
      try{slot.worker.postMessage({windows:slices,rate:buffer.sampleRate},slices.map(p=>p.buffer));}catch{finish();}
    });
  }
  window.ApexModalAnalysis={get,prepare,concurrency,stats};
})();
