(() => {
  'use strict';
  const {fields,types,make,link,empty,clamp}=window.ApexStudioModel;
  const bodies={
    titan:['Unified Bayan','Bayan Titan','TITAN · deep reeds',36],
    left:['Unified Bayan','Left-hand Bayan','Left-hand reeds',48],
    right:['Unified Bayan','Right-hand Bayan','Right-hand reeds',65],
    hum:['Rail Mechanism','Rail recordings','Electrical hum',43],
    traction:['Rail Mechanism','Rail recordings','Traction acceleration',51],
    overrun:['Rail Mechanism','Rail recordings','Traction overrun',49],
    rolling:['Rail Mechanism','Rail recordings','Rolling structure',41],
    metal:['Rail Mechanism','Rail recordings','Metallic chatter and impacts',72],
    suspension:['Rail Mechanism','Rail recordings','Bogie and suspension impacts',38],
    friction:['Rail Mechanism','Rail recordings','Rail squeal',77],
    grind:['Rail Mechanism','Rail recordings','Gear grinding',51],
    ringing:['Rail Mechanism','Rail recordings','Metallic rail ringing',74],
    bogie:['Rail Mechanism','Rail recordings','Mechanical acceleration',44],
    air:['Rail Mechanism','Rail recordings','Pneumatic release',79],
    bells:['TITAN Church Bells','TITAN Church Bells','Bell body',60]
  };
  const modes=['mechanical','direct','sympathy'];
  for(const [key,label,val] of [['strikeLevel','Manual strike',.85],['response','Drive response exponent',1],['mechanical','Mechanical coupling',.52],['direct','Direct note playback',.45],
    ['sympathy','Sympathetic coupling',.65],['bandwidth','Harmonic tolerance · cents',45],['damping','Modal decay · s',2.4]]){
    fields[key]={label,value:val,min:key==='response'?.25:key==='damping'?.1:key==='bandwidth'?5:0,max:key==='response'?3:key==='damping'?10:key==='bandwidth'?150:1,step:key==='bandwidth'?1:.01,live:true};
  }
  types.cathedralRoom={label:'Cathedral Field · late reflections',group:'Audio',out:'audio',audio:true};
  types.body={label:'Recorded acoustic body',group:'Voices',out:'audio',audio:true,event:true,
    numeric:['amplitude','strikeLevel','response','mechanical','direct','sympathy','cutoff','intensity','bandwidth','damping','pan'],
    enums:{tuning:{native:'Native body / pitched reeds',mapped:'Follow verified sample root'},body:Object.fromEntries(Object.entries(bodies).map(([id,v])=>[id,v[2]]))},params:{cutoff:6800,sampleFile:''}};
  function railRole(name){
    if(/electrical[_ -]hum/i.test(name))return 'hum';
    if(/deceleration|overrun/i.test(name))return 'overrun';
    if(/(?:bogie|mechanical).*accel|accel.*(?:bogie|mechanical)/i.test(name))return 'bogie';
    if(/acceleration|accelerating/i.test(name))return 'traction';
    if(/rolling|steady_tonal/i.test(name))return 'rolling';
    if(/hiss|pneumatic/i.test(name))return 'air';
    if(/suspension|bogie_joint/i.test(name))return 'suspension';
    if(/squeak|squeal/i.test(name))return 'friction';
    if(/grind/i.test(name))return 'grind';
    if(/ringing|rail[_ -]ring/i.test(name))return 'ringing';
    if(/impact|clunk|chatter|click|rattle|ringing/i.test(name))return 'metal';
  }
  const shared=Object.fromEntries([...new Set(Object.values(bodies).map(b=>b[0]))].map(name=>[name,
    {gain:1,mechanical:1,direct:1,sympathy:1,pan:0,brightness:1,harmony:1,ring:1}]));
  const apiDefaults={...shared['Unified Bayan']};
  const members=Object.fromEntries(Object.keys(bodies).map(id=>[id,{gain:1,mute:false,solo:false}]));
  function profile(buffer,fft){return window.ApexModalAnalysis.get(buffer,fft);}
  function fallback(engine,id){
    const ctx=engine.context,key='body-'+id;
    if(engine.generatedBanks.has(key))return engine.generatedBanks.get(key);
    const root=bodies[id][3],hz=440*2**((root-69)/12),rate=ctx.sampleRate;
    const buf=ctx.createBuffer(1,Math.round(rate*1.5),rate),pcm=buf.getChannelData(0);
    let phase=0,seed=89,noise=0;
    for(let i=0;i<pcm.length;i++){
      const t=i/rate;
      phase+=2*Math.PI*hz/rate*(id==='traction'?1+.5*t:id==='overrun'?1.6-.42*t:1);
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;const rnd=seed/2147483648-1;
      noise=.8*noise+.2*rnd;
      const value=id==='grind'?(noise+.4*Math.sin(phase*2.13))*(.4+.6*Math.cos(23*t)**4):
        id==='ringing'?Math.exp(-1.4*t)*(Math.sin(phase)+.55*Math.sin(phase*2.43)):
        id==='bogie'?Math.sin(phase+noise*2)*(.3+.7*Math.sin(t*25)**4):
        id==='suspension'?Math.exp(-5*t)*(Math.sin(phase)+noise):id==='friction'?.45*Math.sin(phase+3*Math.sin(phase*1.03))+noise:id==='air'?noise*Math.exp(-2*t):id==='metal'?Math.exp(-2*t)*(Math.sin(phase)+.6*Math.sin(2.71*phase)):
        id==='rolling'?(.6*noise+.4*Math.sin(phase))*(.2+.8*Math.cos(18*t)**8):
        Math.sin(phase)+.42*Math.sin(phase*(id==='hum'?3:2))+.19*Math.sin(phase*5);
      pcm[i]=value*.18*Math.min(1,t/.025,(1.5-t)/.03);
    }
    const result=[{root,buffer:buf,file:bodies[id][2]+' · generated study'}];
    engine.generatedBanks.set(key,result);return result;
  }
  function resources(engine,id){
    const [,name]=bodies[id],local=engine.banks.get(name);
    const assigned=engine.banks.get(bodies[id][2]);
    if(assigned?.length)return assigned;
    const bank=name==='Rail recordings'?local?.filter(s=>(s.role||railRole(s.file))===id):local;
    if(bank?.length)return bank;
    const prepared=engine.host.bodyBank?.(id);
    if(prepared?.length)return prepared;
    if(id==='left'&&engine.banks.has('Original Bayan'))return engine.banks.get('Original Bayan');
    return (id==='bells'||id==='titan'?engine.bank(name):null)??fallback(engine,id);
  }
  const sustained=new WeakMap();
  function sustainBuffer(context,sample,id){
    const b=sample.buffer;
    if(sample.loop||/_(?:loop|order_stabilized)\.wav$/i.test(sample.file)||!['local','original'].includes(sample.origin))return b;
    if(!['titan','left','right','hum'].includes(id)||b.duration<1.7)return null;
    if(sustained.has(b))return sustained.get(b);
    const rate=b.sampleRate,start=Math.floor(rate*.45),length=Math.floor(rate*.96),fade=Math.floor(rate*.12);
    const pcm=b.getChannelData(0),levels=[];
    for(let w=0;w<6;w++){
      let energy=0;const a=start+Math.floor(w*length/6),z=start+Math.floor((w+1)*length/6);
      for(let i=a;i<z;i+=8)energy+=pcm[i]*pcm[i];
      levels.push(energy);
    }
    let loop=null;
    if(Math.max(...levels)>.001&&Math.min(...levels)>.63*Math.max(...levels)){
      loop=context.createBuffer(b.numberOfChannels,length,rate);
      for(let ch=0;ch<b.numberOfChannels;ch++){
        const data=b.getChannelData(ch),out=loop.getChannelData(ch);
        out.set(data.subarray(start,start+length));
        for(let i=0;i<fade;i++){
          const mix=.5-.5*Math.cos(Math.PI*i/fade);
          out[i]=data[start+length+i]*(1-mix)+out[i]*mix;
        }
      }
    }
    sustained.set(b,loop);return loop;
  }
  function physical(id,s,acc){
    if(!s?.running)return 0;
    const rpm=clamp((s.rpm-600)/5200,0,1),speed=clamp(s.speed/90,0,1),load=clamp(s.load,0,1);
    switch(id){
      case 'titan':return (.3+.7*load)*(1-.77*rpm);
      case 'left':return (.24+.76*load)*(.42+.58*Math.sin(Math.PI*rpm));
      case 'right':return (.18+.82*rpm)*(.4+.6*load);
      case 'bogie':return clamp(acc/9,0,1)*Math.sqrt(speed);
      case 'friction':return clamp(-acc/12,0,1)*Math.sqrt(speed);
      case 'hum':return .18+.50*speed+.22*load;
      case 'traction':return clamp(acc/6+.30*load+.16*clamp(s.torque/300,0,1),0,1)*Math.min(1,s.speed/4);
      case 'overrun':return clamp(-acc/5+speed*(1-s.throttle)*.45,0,1);
      case 'rolling':return Math.sqrt(speed);
      default:return 0;
    }
  }
  class Body {
    constructor(engine,entry,n){
      const c=engine.context;this.engine=engine;this.entry=entry;this.sources=new Set();this.counts={bodySample:0,transient:0,bodyTail:0,bodyModal:0,motor:0};this.modes=new Map();this.matchCache=new Map();this.id=n.id;
      this.mix=c.createGain();this.tone=c.createBiquadFilter();this.pan=c.createStereoPanner();this.meter=c.createAnalyser();this.meter.fftSize=256;
      this.wave=new Float32Array(256);this.mix.connect(this.tone).connect(this.pan).connect(this.meter).connect(entry.node);
      this.filters=Array.from({length:5},()=>{
        const filter=c.createBiquadFilter(),volume=c.createGain();filter.type='bandpass';volume.gain.value=0;
        entry.input.connect(filter).connect(volume).connect(this.mix);return {filter,volume};
      });
      this.next=0;this.hits={direct:0,modal:0};this.lastPlayed='';this.lastNote='';this.p=n.params;this.blocked=false;
    }
    update(n,read){
      const engine=this.engine,c=engine.context,t=c.currentTime,id=n.params.body,group=engine.graph?.data.mechanisms?.[bodies[id][0]]??apiDefaults,member=members[id];
      const p=this.p=Object.fromEntries(types.body.numeric.map(k=>[k,read(n,k)]));p.body=id;p.tuning=n.params.tuning;
      p.bandwidth*=.4+.6*group.harmony;p.damping*=.2+.8*group.ring;
      const muted=n.muted||member.mute||Object.entries(members).some(([key,m])=>bodies[key][0]===bodies[id][0]&&m.solo)&&!member.solo;
      this.blocked=Boolean(muted||!group.gain||!member.gain);
      engine.smooth(this.mix.gain,muted?0:group.gain*member.gain);
      engine.smooth(this.pan.pan,clamp(p.pan+group.pan,-1,1));engine.smooth(this.tone.frequency,clamp(p.cutoff*group.brightness,40,16000));
      for(const [hz,mode] of this.modes)if(mode.until<=t)this.removeMode(hz,mode);
      if(t<this.next&&this.role===id&&this.matchFile===n.params.sampleFile)return;
      this.next=t+.12;this.role=id;
      const bank=resources(engine,id),sample=n.params.sampleFile?bank.find(s=>s.file===n.params.sampleFile):bank[0];
      if(!sample){this.sample=null;this.partials=[];this.silence();for(const f of this.filters)engine.smooth(f.volume.gain,0);this.lastNote='Missing recording · '+n.params.sampleFile;return;}
      if(this.matchBank!==bank||this.matchWidth!==p.bandwidth||this.matchFile!==n.params.sampleFile||bank.some((entry,i)=>entry.root!==this.matchRoots[i])){
        // Rail selections are filtered views. Compare their buffer identities before invalidating.
        if(this.matchWidth!==p.bandwidth||this.matchFile!==n.params.sampleFile||bank.length!==this.matchBank?.length||
          bank.some((entry,i)=>entry.buffer!==this.matchBank[i].buffer||entry.root!==this.matchRoots[i]))this.matchCache.clear();
        this.matchBank=bank;this.matchRoots=bank.map(entry=>entry.root);this.matchWidth=p.bandwidth;this.matchFile=n.params.sampleFile;
      }
      this.sample=sample;this.bank=bank;
      this.partials=profile(sample.buffer,engine.host.fft);
      for(const [i,{filter,volume}] of this.filters.entries()){
        const mode=this.partials[i];
        if(mode){engine.smooth(filter.frequency,mode.hz);engine.smooth(filter.Q,clamp(Math.PI*mode.hz*p.damping/6.91,2,600));}
        engine.smooth(volume.gain,mode?mode.weight*p.sympathy*group.sympathy*3:0);
      }
      const s=engine.host.snapshot(),dt=Math.max(.04,t-(this.time??t)),acc=(s.speed-(this.speed??s.speed))/dt;
      this.speed=s.speed;this.time=t;
      const power=physical(id,s,acc)**p.response*p.mechanical*group.mechanical;
      if(power>.008&&!muted){
        // Only known prepared loops and generated studies sustain indefinitely.
        const rank=sound=>{
          if(id==='traction'||id==='overrun'){
            const order=/(\d+)Hz/i.exec(sound.file);
            if(order)return Math.abs(125+150*clamp(s.speed/90,0,1)-Number(order[1]));
          }
          return Math.abs(sound.root-(bodies[id][3]+12*clamp((s.rpm-900)/4500,0,1)));
        };
        const source=n.params.sampleFile?sample:bank.reduce((a,b)=>rank(a)<=rank(b)?a:b);
        const loop=sustainBuffer(c,source,id);
        if((!this.motor||this.motor.sample.buffer!==source.buffer)&&(loop||this.lastOneShot!==source.buffer)){
          const replacing=this.motor;
          if(t>=(this.motorRetry??0)){
            this.motorRetry=t+1;
            const v=this.play(source,.01,1,Infinity,Boolean(loop),.1,0,loop,'motor');
            if(v){this.motor=v;this.motorRetry=0;if(replacing)this.end(replacing,.09);if(!loop)this.lastOneShot=source.buffer;}
            else this.engine.stats.mechanicalDeferred++;
          }
        }
        if(this.motor)engine.smooth(this.motor.env.gain,power*.46*window.ApexQuality.calibration(this.motor.sample.buffer).gain,.08);
      }else{this.lastOneShot=null;if(this.motor){this.end(this.motor,.09);this.motor=null;}}
    }
    end(v,seconds){
      v.releasing=true;
      const t=this.engine.context.currentTime;v.env.gain.cancelAndHoldAtTime(t);v.env.gain.setTargetAtTime(.00001,t,seconds/4);
      try{v.src.stop(t+seconds);}catch{}
    }
    play(sample,gain,rate,duration,loop=false,attack=.012,frequency=0,loopBuffer=null,pool='bodySample'){
      const engine=this.engine,c=engine.context,t=c.currentTime;
      if(gain<.00005)return;
      if(this.counts[pool]>=engine.budget.bodyNode||engine.bodyCounts[pool]>=engine.budget[pool])return;
      const src=frequency?c.createOscillator():c.createBufferSource(),env=c.createGain();
      if(frequency)src.frequency.value=frequency;else{src.buffer=loopBuffer??sample.buffer;src.playbackRate.value=rate;src.loop=loop;}
      env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain,t+attack);
      if(Number.isFinite(duration))env.gain.exponentialRampToValueAtTime(.00001,t+attack+duration);
      src.connect(env).connect(this.mix);
      const v={sample,src,env};this.sources.add(v);engine.bodyVoices++;this.counts[pool]++;engine.bodyCounts[pool]++;
      src.onended=()=>{if(this.motor===v)this.motor=null;this.sources.delete(v);engine.bodyVoices--;this.counts[pool]--;engine.bodyCounts[pool]--;src.disconnect();env.disconnect();};
      src.start(t);if(Number.isFinite(duration))src.stop(t+attack+duration+.01);return v;
    }
    strike(velocity,note,kind,duration,eventId){
      const p=this.p,id=p.body;if(this.blocked)return 'Body muted';if(!this.sample)return this.lastNote||'Body is preparing';
      const g=this.engine.graph?.data.mechanisms?.[bodies[id][0]]??apiDefaults,musical=Number.isFinite(note),hz=440*2**(((note??60)-69)/12);
      const bank=this.bank,locked=this.engine.graph.nodes.get(this.id)?.params.sampleFile;
      const fixed=id==='bells'||bodies[id][0]==='Rail Mechanism';
      if(kind==='resume'&&fixed)return 'No restrike on resume';
      const musicalModes=musical&&kind!=='manual'&&kind!=='resume'&&p.sympathy*g.sympathy>0;
      let match=musical&&Number.isInteger(note)?this.matchCache.get(note):null;
      if(!match){
        const matchMode=f=>{
          const h=Math.round(f/hz);
          return h>=1&&h<=12?Math.exp(-.5*(1200*Math.log2(f/(hz*h))/p.bandwidth)**2)/Math.sqrt(h):0;
        };
        const compatibility=s=>profile(s.buffer,this.engine.host.fft).reduce((sum,m)=>sum+m.weight*matchMode(m.hz),0);
        const sample=locked?this.sample:id==='bells'&&musical?bank.reduce((a,b)=>compatibility(a)>=compatibility(b)?a:b):fixed||!musical?this.sample:bank.reduce((a,b)=>Math.abs(a.root-note)<=Math.abs(b.root-note)?a:b);
        const matched=musical?profile(sample.buffer,this.engine.host.fft).map(m=>({hz:m.hz,strength:m.weight*matchMode(m.hz)}))
          .filter(m=>m.strength>.018).sort((a,b)=>b.strength-a.strength).slice(0,id==='bells'?4:2):[];
        match={sample,matched};
        if(musical&&Number.isInteger(note))this.matchCache.set(note,match);
      }
      const {sample,matched}=match;
      const failures=new Set();
      let count=0;
      const direct=kind==='manual'?p.strikeLevel:musical?p.direct*g.direct:p.mechanical*g.mechanical;
      if(direct>.001){
        const natural=!musical||(fixed&&!(p.tuning==='mapped'&&sample.verifiedRoot)),rate=natural?1:2**(clamp(note-sample.root,-12,12)/12);
        const gain=velocity*p.intensity*direct*window.ApexQuality.calibration(sample.buffer).gain;
        const pool=id==='bells'?'bodyTail':natural?'transient':'bodySample';
        const voice=this.play(sample,gain,rate,Infinity,false,.012,0,null,pool);
        if(!voice&&gain>=.00005)failures.add(pool);
        if(voice){count++;this.hits.direct++;if(!natural){voice.note=note;voice.sequenced=Number.isFinite(duration);voice.eventId=eventId;if(duration)this.endAt(voice,duration);}}
      }
      if(musicalModes){
        for(const m of matched){
          const gain=.32*velocity*p.intensity*m.strength*p.sympathy*g.sympathy;
          if(gain<.00005)continue;
          const played=this.engine.budget.persistent?this.excite(m.hz,gain,p.damping):
            this.play(sample,gain,1,p.damping,false,.045,m.hz,null,'bodyModal');
          if(played){count++;this.hits.modal++;}else failures.add('bodyModal');
        }
      }
      if(failures.size)this.engine.reject([...failures].join(' + '),Boolean(count));
      else if(!count&&musicalModes&&!matched.length)this.engine.stats.incompatible++;
      this.lastNote=(musical?'MIDI '+note:kind||'Mechanical')+' · '+sample.file+' · '+count+' activations';
      if(count)this.lastPlayed=this.lastNote;
      return count?{body:this.lastNote+(failures.size?' · some sources capped':'')}:failures.size?'Voice budget · '+[...failures].join(', '):musicalModes&&!matched.length?'No compatible excitation':'Excitation disabled or below threshold';
    }
    excite(hz,gain,decay){
      const engine=this.engine,c=engine.context,t=c.currentTime;
      let mode=this.modes.get(hz);
      if(!mode){
        if(this.modes.size>=engine.budget.bodyNode||engine.bodyCounts.bodyModal>=engine.budget.bodyModal)return false;
        const src=c.createOscillator(),env=c.createGain();
        src.frequency.value=hz;env.gain.value=0;src.connect(env).connect(this.mix);src.start(t);
        mode={src,env,start:t,from:0,peak:0,until:t,decay};
        this.modes.set(hz,mode);engine.bodyCounts.bodyModal++;
      }
      const age=t-mode.start;
      const previous=age<.045?mode.from+(mode.peak-mode.from)*age/.045:
        mode.peak*Math.pow(.00001/Math.max(mode.peak,.00001),(age-.045)/mode.decay);
      const peak=Math.min(.55,(age<.045?Math.max(previous,mode.peak):previous)+gain);
      mode.env.gain.cancelAndHoldAtTime(t);
      mode.env.gain.linearRampToValueAtTime(peak,t+.045);
      mode.env.gain.exponentialRampToValueAtTime(.00001,t+.045+decay);
      mode.env.gain.linearRampToValueAtTime(0,t+.05+decay);
      Object.assign(mode,{start:t,from:previous,peak,decay,until:t+.05+decay});
      mode.src.onended=()=>this.removeMode(hz,mode,false);
      mode.src.stop(mode.until);
      return true;
    }
    removeMode(hz,mode,stop=true){
      if(this.modes.get(hz)!==mode)return;
      mode.src.onended=null;if(stop)mode.src.stop();mode.src.disconnect();mode.env.disconnect();this.modes.delete(hz);this.engine.bodyCounts.bodyModal--;
    }
    endAt(v,duration){const t=this.engine.context.currentTime+Math.max(.035,duration);v.env.gain.setTargetAtTime(.00001,t,.055);v.src.stop(t+.32);}
    release(id){for(const v of this.sources)if(v.eventId!==undefined&&(id===undefined||id===v.eventId)){this.end(v,.24);delete v.eventId;}}
    silence(){for(const v of this.sources){v.src.onended();v.src.onended=null;try{v.src.stop();}catch{}}this.motor=null;for(const [hz,mode] of this.modes)this.removeMode(hz,mode);}
    dispose(){this.silence();for(const {filter,volume} of this.filters){filter.disconnect();volume.disconnect();}for(const part of [this.mix,this.tone,this.pan,this.meter])part.disconnect();}
  }
  window.ApexBodies={apiDefaults,Body,bodies,shared,members,resources,railRole,modes,profile};
})();
