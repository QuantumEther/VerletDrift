// Installed once by DevTools at the final initialization line, before audio starts.
// Both conditions use the same acquisition and fixture controls. No patched REF response.
module.exports = function bridge() {
  const copy = obj => JSON.parse(JSON.stringify(obj));
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clock = () => {
    const lo = performance.now(), audio = AC.currentTime, hi = performance.now();
    return [lo, audio, hi];
  };
  return {
    configure() {
      for (const [id, v] of Object.entries({engine:'0.25', eb5Offset:false, human:0, v15Backend:'legacy'})) {
        const e = $(id);
        if (!e) continue;
        if (e.tagName==='SELECT' && !Array.from(e.options).some(o=>o.value===v)) continue;
        if (e.type==='checkbox') e.checked=v; else e.value=v;
        e.dispatchEvent(new Event('input',{bubbles:true}));
        e.dispatchEvent(new Event('change',{bubbles:true}));
      }
    },
    state() { return {vehicle:copy(STATE), context:AC?.state, sequencer:seqTelemetry(),
      backend:phaseBackend, phaseEnabled:!!phaseEnabled(), node:phaseNode?.constructor.name, count:phaseCount,
      gate:V15_LEGACY_GATE?.gain.value, independent:active.size, r4:!!v15Using(), liveRPM:r2actualRPM,
      rate:AC?.sampleRate, quantum:AC?.renderQuantumSize??null, phaseWasOn, status:$('phaseStatus').textContent,
      selected:$('v15Backend').value, slots:[...RETRO.attached.keys()], omitted:RETRO.omitted, seqShots:SEQ.shots.size,
      startupLog:RETRO.events.filter(x=>x.scope==='startup'||x.event==='catch'), load:[...V17.results]}; },
    async calibrate(){
      const end=performance.now()+235, pairs=[];
      do {pairs.push(clock());await wait(2);}while(performance.now()<end);
      return pairs;
    },
    audioTime:()=>AC.currentTime,
    settings:()=>presetSnapshot(),
    async anchors() {
      const list=Object.values(banks).flat(), reference=banks.drive.find(a=>a.rpm===3800)||list[0];
      const ref=cycleShape(reference.buf.getChannelData(0),reference.nCycles);
      return Promise.all(list.map(async a=>{
        const pcm=a.buf.getChannelData(0);
        const digest=await crypto.subtle.digest('SHA-256',pcm);
        return {id:a.phaseId,rpm:a.rpm,cycles:a.nCycles,rate:a.buf.sampleRate,frames:pcm.length,
          offset:alignCycle(ref,cycleShape(pcm,a.nCycles)).offset,
          sha256:Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')};
      }));
    },
    async play(spec) {
      const {stratum, stall, recipe}=spec, inputs=[], frames=[], clocks=[], targets=[], faults=[];
      const bracket = () => clocks.push(clock());
      const initial=copy(STATE), start=performance.now(), begin=AC.currentTime, end=start+recipe.duration_ms;
      let resolution=Infinity, prev=performance.now();
      for(let i=0;i<2000;i++){const n=performance.now();if(n>prev) resolution=Math.min(resolution,n-prev);prev=n;}
      bracket();
      let raf;
      function frame(ts) {
        frames.push([ts,performance.now(),AC.currentTime,STATE.time,STATE.rpm,STATE.gear,STATE.throttle]);
        bracket(); if(performance.now()<end) raf=requestAnimationFrame(frame);
      }
      raf=requestAnimationFrame(frame);
      const timers=[];
      const schedule=(ms,fn)=>timers.push(setTimeout(fn,Math.max(0,start+ms-performance.now())));
      if(stall) schedule(recipe.fault_at_ms,()=>{
        const a=performance.now();while(performance.now()-a<stall){}
        faults.push([a,performance.now()]);
      });
      if(stratum==='vehicle') {
        for(const [ms,kind,code] of recipe.vehicle) schedule(ms,()=>{
          const dispatch=performance.now(), simBefore=STATE.time;
          window.dispatchEvent(new KeyboardEvent('key'+kind,{code,bubbles:true,cancelable:true}));
          inputs.push({code,kind,intended:start+ms,dispatch,returned:performance.now(),simBefore,
            simAfter:STATE.time,keys:[...keys],clutchKeys,gear:STATE.gear,shiftTo:shift?.to??null,message:shiftMessage});
        });
      } else {
        // One stock mix message per analytical callback, no replay of missed samples.
        let deadline=0;
        const sample=()=>{
          const h=performance.now(),ms=h-start;
          const rpm=930+970*Math.max(0,Math.min(1,(ms-650)/800,(2250-ms)/800));
          targets.push([h,rpm,deadline]);phaseSend({type:'mix',rpm,cut:0,weights:[['coast:0',1]]});
          deadline=30*(Math.floor(ms/30)+1);
          if(deadline<recipe.duration_ms) schedule(deadline,sample);
        };
        sample();
      }
      await wait(Math.max(0,end-performance.now())); cancelAnimationFrame(raf);
      // Late input tasks are kept; allow remaining scheduled events to run.
      await wait(5); bracket();
      const finish=AC.currentTime, final=copy(STATE);
      if(stratum==='analytical') phaseSend({type:'mix',rpm:930,weights:[]});
      return {start,begin,finish,initial,final,inputs,frames,clocks,resolution,targets,faults,rate:AC.sampleRate};
    },
    async capture(first,end) {
      // The stock RETRO ring snapshot protocol and WAV encoder. Limit export to the
      // two scored slots; this executes only after the measured interval.
      const keys=['engine_pre_fx','final'], slots=keys.map(k=>RETRO.slots.get(k));
      if(keys.some(k=>!RETRO.attached.has(k)))throw Error('Missing required RETRO tap: '+[...RETRO.attached.keys()]);
      const id=-12345, port=RETRO.node.port, sr=AC.sampleRate;
      const data=await new Promise((resolve,reject)=>{
        const fail=setTimeout(()=>{port.removeEventListener('message',handler);reject(Error('RETRO snapshot timeout'));},5000);
        function handler(e){if(e.data.id!==id)return;clearTimeout(fail);port.removeEventListener('message',handler);resolve(e.data);}
        port.addEventListener('message',handler);port.postMessage({type:'snapshot',id,end,slots});
      });
      if(first===null) first=Math.max(data.start,...data.tracks.map(t=>t.firstFrame??Infinity));
      if(data.start>first||data.end<end)throw Error('Capture interval missing '+JSON.stringify([first,end,data.start,data.end]));
      const tracks={};
      for(const [i,k] of keys.entries()) {
        const tr=data.tracks.find(x=>x.slot===slots[i]);
        if(tr.firstFrame===null||tr.firstFrame>first)throw Error('Late tap '+k);
        const x=tr.data.subarray((first-data.start)*2,(end-data.start)*2);
        const bytes=new Uint8Array(await retroFloatWav(x,sr).arrayBuffer());
        let binary='';for(let j=0;j<bytes.length;j+=16384)binary+=String.fromCharCode(...bytes.subarray(j,j+16384));
        tracks[k]={firstFrame:tr.firstFrame,slot:slots[i],wav:btoa(binary)};
      }
      return {start:first,end,ringStart:data.start,ringEnd:data.end,tracks,routes:RETRO.routes,omitted:RETRO.omitted,
        events:RETRO.events,telemetry:RETRO.telemetry};
    },
    async close(){await AC.close();clearInterval(RETRO.timer);return {audio:AC.state,seqTimer:!!SEQ.timer,shots:SEQ.shots.size};}
  };
};
