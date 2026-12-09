(() => {
  'use strict';
  const {types,fields,clamp}=window.ApexStudioModel;
  // Stage II modal body ratios, relative amplitudes and decay weights.
  const profiles={
    bell:[196,[.5,1,1.195,1.498,2.002,2.515,2.99],[.23,.31,.18,.10,.085,.059,.025],[1,.83,.67,.5,.34,.2,.14]],
    plate:[280,[1,1.42,1.89,2.48,3.72],[.28,.26,.22,.14,.08],[1,.78,.45,.30,.19]],
    glass:[349.23,[1,2.32,3.27,4.54],[.57,.24,.12,.07],[1,.64,.36,.18]]
  };
  const ratio=st=>2**(st/12);
  const KEY=/^(?:.*?[_ -])?([A-Ga-g])([#b]?)(-?\d+)(?:[_ .-]|$)/;
  function rootNote(file){
    const m=KEY.exec(file.name);
    if(!m)return 60;
    const base={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1].toUpperCase()];
    return clamp(12*(Number(m[3])+1)+base+(m[2]==='#'?1:m[2]==='b'?-1:0),0,127);
  }
  class Audio {
    constructor(context,mixer,host){
      this.context=context;
      this.host=host;
      this.mode='original';this.solo=null;this.mixer=mixer;
      this.preview=context.createGain();this.preview.gain.value=.5;this.preview.connect(mixer);
      this.processors=new Map();
      this.active=new Set();
      this.banks=new Map();
      this.generatedBanks=new Map();
      this.sounds=new Map();
      this.edges=new Map();
      this.meter=context.createAnalyser();
      this.meter.fftSize=512;
      this.wave=new Float32Array(512);
      this.bus=context.createGain();
      this.bus.gain.value=.85;
      this.bus.connect(this.meter).connect(mixer);
      this.last=new WeakMap();
      this.banks.set('Workshop',[60,69].map(root=>{
        const hz=440*2**((root-69)/12),rate=context.sampleRate;
        const buffer=context.createBuffer(1,Math.round(rate*1.7),rate),pcm=buffer.getChannelData(0);
        for(let i=0;i<pcm.length;i++){
          const t=i/rate,phase=2*Math.PI*hz*t,attack=Math.min(1,t/.004);
          pcm[i]=attack*(.68*Math.exp(-3.4*t)*Math.sin(phase)+.19*Math.exp(-8*t)*Math.sin(phase*(root===60?2:2.71))+.09*Math.exp(-14*t)*Math.sin(phase*4.11));
        }
        return {file:root===60?'Felt C4':'Bronze A4',root,buffer};
      }));
      this.previewSource=null;
    }

    bank(name){
      if(this.banks.has(name))return this.banks.get(name);
      if(this.graph?.data.banks.some(saved=>saved.name===name))return undefined;
      if(!this.generatedBanks.has(name)&&window.ApexShowcase?.builtInBanks.includes(name)){
        this.generatedBanks.set(name,window.ApexShowcase.factoryBank(this.context,name));
      }
      return this.generatedBanks.get(name);
    }

    async loadBank(name,files){
      if(name==='Workshop')throw Error('Use a different name for a local bank');
      if(this.loading)throw Error('Wait for the current bank to finish loading');
      if(this.disposed)throw Error('Audio is closed');
      const chosen=[...files].filter(f=>/\.(wav|aiff?|flac|mp3|ogg|m4a|aac|opus)$/i.test(f.name));
      if(!chosen.length||chosen.length>48||chosen.some(f=>f.size>8*1024*1024)||
        chosen.reduce((s,f)=>s+f.size,0)>48*1024*1024)throw Error('Choose 1–48 audio files, up to 8 MiB each and 48 MiB total');
      if(this.banks.size>=5&&!this.banks.has(name))throw Error('The four bank slots are in use');
      const incoming=new Set(chosen.map(f=>f.name));
      if(incoming.size!==chosen.length)throw Error('Each sample in a bank needs a distinct file name');
      const retained=(this.banks.get(name)??[]).filter(s=>!incoming.has(s.file));
      if(retained.length+chosen.length>48)throw Error('A bank holds up to 48 samples');
      let total=[...this.banks].filter(([k])=>k!==name).flatMap(([,v])=>v).concat(retained).reduce((s,e)=>s+e.buffer.length*e.buffer.numberOfChannels*4,0);
      this.loading=true;
      try{
        const entries=retained.slice();
        for(const file of chosen){
          const buffer=await this.context.decodeAudioData(await file.arrayBuffer());
          if(this.disposed)throw Error('Audio is closed');
          total+=buffer.length*buffer.numberOfChannels*4;
          if(buffer.duration>20||buffer.numberOfChannels>2||total>64*1024*1024)throw Error('Bank exceeds the decoded memory limit or contains audio longer than 20 seconds');
          entries.push({file:file.name,root:rootNote(file),buffer});
        }
        this.banks.set(name,entries);
        this.generatedBanks.delete(name);
        return entries;
      }finally{this.loading=false;}
    }

    auditionSample(sample){
      this.stopPreview();
      const src=this.context.createBufferSource(),level=this.context.createGain();level.gain.value=.2;
      src.buffer=sample.buffer;src.connect(level).connect(this.preview);this.previewSource={src,level};
      src.onended=()=>{if(this.previewSource?.src===src)this.stopPreview();};
      src.start();src.stop(this.context.currentTime+Math.min(3,src.buffer.duration));
    }
    stopPreview(){
      if(!this.previewSource)return;
      const {src,level}=this.previewSource;src.onended=null;try{src.stop();}catch{}
      src.disconnect();level.disconnect();this.previewSource=null;
    }
    builtin(sound) {
      if(this.sounds.has(sound))return this.sounds.get(sound);
      const rate=this.context.sampleRate, length=Math.round(rate*(sound==='air'?.33:.65));
      const buffer=this.context.createBuffer(1,length,rate);
      const pcm=buffer.getChannelData(0);
      let seed=1941;
      for(let i=0;i<length;i++){
        const t=i/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2**31-1;
        pcm[i]=sound==='air'?noise*.64*Math.exp(-t*26):
          .65*Math.sin(2*Math.PI*(138*t+3*(1-Math.exp(-t*34))))*Math.exp(-t*15)+.21*noise*Math.exp(-t*125);
      }
      this.sounds.set(sound,buffer);
      return buffer;
    }

    processor(n){
      const c=this.context,input=c.createGain(),output=c.createGain();
      const kind=n.kind,entry={kind,input,node:output,parts:[input,output]};
      const tap=this.host.taps()[kind];
      if(tap){tap.connect(input);entry.tap=tap;}
      let fx;
      switch(kind){
        case 'lowpass':case 'highpass':case 'filter':
          fx=c.createBiquadFilter();fx.type=n.params.mode??kind;fx.Q.value=.48;break;
        case 'panner':fx=c.createStereoPanner();break;
        case 'delay':fx=c.createDelay(1.5);break;
        case 'dynamics':fx=c.createDynamicsCompressor();fx.ratio.value=4;break;
        case 'saturate':fx=c.createWaveShaper();break;
        case 'verb':{
          fx=c.createConvolver();
          if(!this.impulse){
            const len=Math.round(c.sampleRate*1.65),buffer=c.createBuffer(2,len,c.sampleRate);
            let seed=321;
            for(let channel=0;channel<2;channel++){
              const pcm=buffer.getChannelData(channel);
              for(let i=0;i<len;i++){
                seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                if(i>c.sampleRate*.018)pcm[i]=(seed/2**31-1)*Math.exp(-7*i/len);
              }
            }
            this.impulse=buffer;
          }
          fx.buffer=this.impulse;break;
        }
        case 'blend':entry.second=c.createGain();entry.second.connect(output);entry.parts.push(entry.second);break;
      }
      if(fx){
        entry.fx=fx;entry.wet=c.createGain();entry.dry=c.createGain();
        input.connect(fx).connect(entry.wet).connect(output);input.connect(entry.dry).connect(output);
        entry.dry.gain.value=0;entry.parts.push(fx,entry.wet,entry.dry);
      }else input.connect(output);
      if(kind==='output'){input.gain.value=0;output.connect(this.bus);}
      return entry;
    }
    removeProcessor(entry){
      if(entry.tap)entry.tap.disconnect(entry.input);
      for(const part of entry.parts)part.disconnect();
    }
    disconnectEdge(edge){
      edge.out.disconnect(edge.branch);
      edge.branch.disconnect();
    }
    finishFade(){
      if(!this.fading)return;
      const {edge,timer}=this.fading;
      clearTimeout(timer);this.disconnectEdge(edge);this.fading=null;
    }
    fadeOut(edge){
      const now=this.context.currentTime,gain=edge.branch.gain;
      const current=gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current,now);
      gain.linearRampToValueAtTime(0,now+.014);
      this.fading={edge,timer:setTimeout(()=>this.finishFade(),25)};
    }
    sameSafeTopology(graph,edge){
      const seen=new Set(),search=[edge.target];
      while(search.length){
        const id=search.pop();
        if(id===edge.source)return false;
        if(seen.has(id))continue;
        seen.add(id);
        search.push(...(graph.audioOutputs.get(id)??[]));
      }
      // The temporary old branch must not bypass the dry-output gate.
      const fadingPaths=this.classifyOutputs({...graph,links:[...graph.links,edge]});
      return [...fadingPaths].every(([id,mask])=>mask===this.paths.get(id));
    }
    reconcile(graph){
      this.finishFade();
      this.graph=graph;this.paths=this.classifyOutputs(graph);
      for(const n of graph.nodes.values()){
        if(n.kind==='sample'&&n.params.sound==='local')this.bank(n.params.bank);
      }
      // Close an existing return before connecting a newly introduced dry path.
      this.listen(this.mode,true);
      for(const b of graph.data.banks){
        for(const item of this.banks.get(b.name)??[]){
          const meta=b.entries.find(x=>x.file===item.file);if(meta)item.root=meta.root;
        }
      }
      const wanted=new Map(graph.links.filter(e=>e.type==='audio').map(e=>[e.id,e]));
      const retainedKind=edge=>graph.nodes.get(edge.source)?.kind===edge.sourceKind&&graph.nodes.get(edge.target)?.kind===edge.targetKind;
      const removed=[...this.edges.values()].filter(edge=>!wanted.has(edge.id)||!retainedKind(edge));
      for(const edge of removed){
        if(this.watch?.id===edge.id)this.unwatch();
        this.edges.delete(edge.id);
        if(removed.length===1&&retainedKind(edge)&&this.sameSafeTopology(graph,edge))this.fadeOut(edge);
        else this.disconnectEdge(edge);
      }
      for(const [id,entry] of this.processors){
        if(graph.nodes.get(id)?.kind===entry.kind)continue;
        for(const v of [...this.active])if(v.id===id)this.stopVoice(v);
        this.removeProcessor(entry);this.processors.delete(id);
      }
      for(const n of graph.nodes.values()){
        if(!['Audio','Voices','Engine taps'].includes(types[n.kind].group)||this.processors.has(n.id))continue;
        this.processors.set(n.id,this.processor(n));
      }
      for(const [id,e] of wanted){
        if(!this.edges.has(id)){
          const a=this.processors.get(e.source),b=this.processors.get(e.target),branch=this.context.createGain();branch.gain.value=0;
          a.node.connect(branch).connect(e.port==='wet'?b.second:b.input);
          this.edges.set(id,{...e,out:a.node,branch,sourceKind:a.kind,targetKind:b.kind});
        }
        const branch=this.edges.get(id).branch;
        this.smooth(branch.gain,e.muted?0:e.level,.012);
      }
      this.listen(this.mode,true);
    }
    classifyOutputs(graph){
      // Structural provenance includes muted cables: unmuting or gain smoothing
      // must never give an engine copy a momentary route to the original mix.
      const cache=new Map();
      const mask=id=>{
        if(cache.has(id))return cache.get(id);
        const n=graph.nodes.get(id);
        let flags=types[n.kind].group==='Engine taps'?1:0;
        for(const e of graph.links)if(e.target===id&&e.type==='audio')flags|=mask(e.source);
        if(!n.bypass&&flags&&['delay','verb'].includes(n.kind))flags=2;
        cache.set(id,flags);return flags;
      };
      return new Map([...graph.nodes.values()].filter(n=>n.kind==='output').map(n=>[n.id,mask(n.id)]));
    }
    listen(mode,editing=false){
      this.mode=mode;
      this.host.listen(this.solo||mode==='patch'?0:1);
      this.smooth(this.bus.gain,this.solo||mode==='dry'?0:.85,.015);
      if(mode==='parallel')for(const [id,p] of this.processors){
        if(p.dry&&!this.graph.nodes.get(id)?.bypass)this.zero(p.dry.gain);
      }
      for(const [id,flags] of this.paths??[]){
        const p=this.processors.get(id);if(!p)continue;
        const on=!flags||mode==='patch'||mode==='parallel'&&flags===2;
        if(!on&&editing)this.zero(p.input.gain);
        else this.smooth(p.input.gain,on?1:0,.015);
      }
    }
    zero(param){
      param.cancelScheduledValues(this.context.currentTime);
      param.setValueAtTime(0,this.context.currentTime);this.last.set(param,0);
    }
    unwatch(){
      if(!this.watch)return;
      const {branch,analyser}=this.watch;
      branch.disconnect(analyser);analyser.disconnect();this.watch=null;this.solo=null;this.listen(this.mode);
    }
    observe(id,solo=false){
      this.unwatch();const branch=this.edges.get(id)?.branch;
      if(!branch)return;
      const analyser=this.context.createAnalyser();
      analyser.fftSize=1024;branch.connect(analyser);
      this.watch={id,branch,analyser,wave:new Float32Array(1024),spectrum:new Uint8Array(512)};
      if(solo){analyser.connect(this.preview);this.solo=id;this.listen(this.mode);}
    }
    smooth(param,value,tau=.035){
      if(!param||!Number.isFinite(value)||Math.abs((this.last.get(param)??Infinity)-value)<.0001)return;
      this.last.set(param,value);
      param.setTargetAtTime(value,this.context.currentTime,tau);
    }

    update(graph,read){
      for(const [id,entry] of this.processors){
        const {node,kind}=entry,n=graph.nodes.get(id);
        const p=entry.fx;
        const level=types[kind].event?read(n,'amplitude'):['gain','mixer','output'].includes(kind)?read(n,'gain'):1;
        this.smooth(node.gain,n.muted?0:level);
        if(kind==='blend'){
          const mix=read(n,'mix');this.smooth(entry.input.gain,1-mix);this.smooth(entry.second.gain,mix);
        }
        if(!p)continue;
        this.smooth(entry.wet.gain,n.bypass?0:1);this.smooth(entry.dry.gain,n.bypass?1:0);
        if(p.frequency){p.type=n.params.mode??kind;this.smooth(p.frequency,Math.min(read(n,'cutoff'),this.context.sampleRate*.46));this.smooth(p.Q,kind==='filter'?read(n,'q'):.48);}
        if(p.pan)this.smooth(p.pan,read(n,'pan'));
        if(p.delayTime)this.smooth(p.delayTime,read(n,'time'));
        if(p.threshold)this.smooth(p.threshold,read(n,'threshold'));
        if(kind==='saturate'){
          const d=Math.round(read(n,'drive')*8)/8;
          if(d!==entry.drive){entry.drive=d;p.curve=Float32Array.from({length:513},(_,i)=>Math.tanh(d*(i/256-1))/Math.tanh(d));}
        }
      }
      for(const v of this.active){
        const bend=read(graph.nodes.get(v.id),'bend')*100;
        for(const part of v.parts)this.smooth(part.source.detune,bend);
      }
    }

    strike(node,p,velocity,note,gateTime){
      if(node.muted)return 'Voice muted';
      if(!p.intensity)return 'Excitation is zero';
      if(this.active.size>=12)return 'Voice limit reached (12)';
      const ctx=this.context, start=ctx.currentTime+.004;
      const out=this.processors.get(node.id)?.input;
      if(!out)return 'Voice output unavailable';
      const following=p.note==='follow'&&Number.isFinite(note);
      const spread=following?note-60:0;
      const strength=p.intensity*clamp(velocity,0,1);
      const voice={id:node.id,note,sequenced:Number.isFinite(gateTime),started:start,parts:new Set()};
      const report={body:p.sound};
      const add=(source,level,release,natural=Infinity)=>{
        const length=Math.min(p.attack+release,natural);
        if(length<.002)return;
        const rise=Math.min(p.attack,length*.5),envelope=ctx.createGain();
        const gain=envelope.gain;
        gain.setValueAtTime(0,start);
        gain.linearRampToValueAtTime(Math.max(.00012,level),start+rise);
        gain.exponentialRampToValueAtTime(.0001,start+length-.001);
        gain.linearRampToValueAtTime(0,start+length);
        source.detune.value=p.bend*100;
        source.connect(envelope).connect(out);
        const part={source,envelope};
        voice.parts.add(part);
        source.onended=()=>{
          source.disconnect();envelope.disconnect();voice.parts.delete(part);
          if(!voice.parts.size)this.active.delete(voice);
        };
        source.start(start);source.stop(start+length);
      };
      if(node.kind==='sample'){
        const manifest=this.graph?.data.banks.find(b=>b.name===p.bank);
        const candidates=p.sound==='local'?this.bank(p.bank)?.filter(s=>!manifest||manifest.entries.some(e=>e.file===s.file)):null;
        if(p.sound==='local'&&!candidates?.length)return 'Missing sample bank: '+p.bank;
        const wanted=following?note:60;
        const sample=candidates?.reduce((a,b)=>Math.abs(a.root-wanted)<=Math.abs(b.root-wanted)?a:b);
        const source=ctx.createBufferSource();
        source.buffer=sample?.buffer??this.builtin(p.sound);
        const native=sample&& !following?0:sample?wanted-sample.root:spread;
        source.playbackRate.value=ratio(clamp(p.pitch+(p.tuning==='native'?0:clamp(native,-p.transpose,p.transpose)),-48,48));
        const held=p.play==='hold';
        source.loop=held&&p.loop==='on';
        if(sample)report.body=sample.file+' · root '+sample.root;
        // A following live pitch cable may change natural duration. The source
        // still ends by itself at the buffer boundary, without a phase reset.
        if(held){
          const env=ctx.createGain(),g=env.gain;
          g.setValueAtTime(0,start);g.linearRampToValueAtTime(.1*strength,start+p.attack);
          source.detune.value=p.bend*100;source.connect(env).connect(out);
          const part={source,envelope:env};voice.parts.add(part);voice.release=p.release;
          source.onended=()=>{source.disconnect();env.disconnect();voice.parts.delete(part);this.active.delete(voice);};
          source.start(start);
          if(Number.isFinite(gateTime)){
            const off=start+clamp(gateTime,.012,30);g.cancelAndHoldAtTime(off);g.setTargetAtTime(.00001,off,p.release/5);source.stop(off+p.release);
          }else source.stop(start+30);
        }else add(source,.10*strength,p.decay,p.bend===0?source.buffer.duration/source.playbackRate.value:Infinity);
      }else{
        const [fundamental,harmonics,levels,rings]=profiles[p.sound];
        harmonics.forEach((harmonic,i)=>{
          const hz=fundamental*harmonic*ratio(clamp(p.pitch+spread,-48,48));
          if(hz>=ctx.sampleRate*.45)return;
          const part=ctx.createOscillator();
          part.frequency.value=hz;
          add(part,.21*strength*levels[i]*(i<3?1:.6+.4*strength),p.decay*rings[i]);
        });
      }
      if(!voice.parts.size)return 'No playable voice at this pitch';
      this.active.add(voice);
      return report;
    }

    release(note,sequencedOnly=false){
      const now=this.context.currentTime;
      for(const v of this.active)if(v.release&&(!sequencedOnly||v.sequenced)&&(note===undefined||note===v.note)){
        for(const {source,envelope} of v.parts){
          const g=envelope.gain;g.cancelAndHoldAtTime(now);g.setTargetAtTime(.00001,now,v.release/5);source.stop(now+v.release);
        }
        v.release=0;
      }
    }
    stopVoice(voice){
      for(const {source,envelope} of voice.parts){
        source.onended=null;
        try{source.stop();}catch{}
        source.disconnect();envelope.disconnect();
      }
      this.active.delete(voice);
    }
    silence(){for(const v of this.active)this.stopVoice(v);}
    dispose(){
      this.disposed=true;this.silence();this.stopPreview();
      this.unwatch();this.finishFade();this.host.listen(1);this.preview.disconnect();
      for(const entry of this.processors.values())this.removeProcessor(entry);
      for(const edge of this.edges.values())edge.branch.disconnect();
      this.bus.disconnect();this.meter.disconnect();
      this.edges.clear();this.processors.clear();this.banks.clear();this.generatedBanks.clear();this.sounds.clear();
    }
    peak(){
      this.meter.getFloatTimeDomainData(this.wave);
      return this.wave.reduce((maximum,x)=>Math.max(maximum,Math.abs(x)),0);
    }
  }
  window.ApexStudioAudio=Audio;
})();
