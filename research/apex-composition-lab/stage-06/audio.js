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
  const KEY=/^(?:.*?[_ -])?([A-Ga-g])([#bs]?)(-?\d+)(?:[_ .-]|$)/;
  function rootNote(file){
    const m=KEY.exec(file.name);
    if(!m)return 60;
    const base={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1].toUpperCase()];
    return clamp(12*(Number(m[3])+1)+base+(['#','s'].includes(m[2])?1:m[2]==='b'?-1:0),0,127);
  }
  class Audio {
    constructor(context,mixer,host,sharedBank){
      this.context=context;
      this.host=host;this.sharedBank=sharedBank;
      this.mode='original';this.solo=null;this.mixer=mixer;
      this.preview=context.createGain();this.preview.gain.value=.5;this.preview.connect(mixer);
      this.processors=new Map();
      this.active=new Set();this.bodyVoices=0;this.bodyCounts={bodySample:0,transient:0,bodyTail:0,bodyModal:0,motor:0};
      this.budget=window.ApexPerformance.budget;
      this.retiring=new Set();
      this.stats={stolen:0,rejected:0,partial:0,incompatible:0,mechanicalDeferred:0,reasons:{},releasing:()=>[...this.active].filter(v=>v.releasing||v.releaseAt<=context.currentTime).length+this.retiring.size};
      this.spectral=new window.ApexBandProfiles(context);
      this.banks=new Map();
      this.generatedBanks=new Map();
      this.sounds=new Map();
      this.edges=new Map();
      this.meter=context.createAnalyser();
      this.meter.fftSize=512;
      this.wave=new Float32Array(512);
      this.bus=context.createGain();
      this.bus.gain.value=.85;
      const protector=context.createDynamicsCompressor();
      protector.threshold.value=-10;protector.knee.value=8;protector.ratio.value=8;
      protector.attack.value=.003;protector.release.value=.13;
      this.bus.connect(protector).connect(this.meter).connect(mixer);this.protector=protector;
      this.last=new WeakMap();
      if(!sharedBank)this.banks.set('Workshop',[60,69].map(root=>{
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
      if(this.sharedBank)return this.sharedBank.bank(name);
      if(this.banks.has(name))return this.banks.get(name);
      if(this.graph?.data.banks.some(saved=>saved.name===name))return undefined;
      if(name==='Atelier reeds'||name==='Original Bayan'){
        const original=this.banks.get('Original Bayan')??this.host.originalBank?.();
        if(original?.length)return original;
      }
      return this.fallbackBank(name);
    }
    fallbackBank(name){
      if(this.sharedBank)return this.sharedBank.fallbackBank(name);
      if(name==='Workshop')return this.banks.get(name);
      if(!this.generatedBanks.has(name)&&window.ApexShowcase?.builtInBanks.includes(name))
        this.generatedBanks.set(name,window.ApexShowcase.factoryBank(this.context,name));
      return this.generatedBanks.get(name);
    }
    isRecording(sample){return sample?.origin==='local'||sample?.origin==='original';}

    async loadBank(name,files,progress=()=>{}){
      if(name==='Workshop')throw Error('Use a different name for a local bank');
      if(this.loading)throw Error('Wait for the current bank to finish loading');
      if(this.disposed)throw Error('Audio is closed');
      const chosen=[...files].filter(f=>/\.(wav|aiff?|flac|mp3|ogg|m4a|aac|opus)$/i.test(f.name));
      if(!chosen.length||chosen.length>48||chosen.some(f=>f.size>32*1024*1024)||
        chosen.reduce((s,f)=>s+f.size,0)>384*1024*1024)throw Error('Choose 1–48 audio files, up to 32 MiB each and 384 MiB total');
      if(this.banks.size>=13&&!this.banks.has(name))throw Error('The twelve bank slots are in use');
      const incoming=new Set(chosen.map(f=>f.name));
      if(incoming.size!==chosen.length)throw Error('Each sample in a bank needs a distinct file name');
      const retained=(this.banks.get(name)??[]).filter(s=>!incoming.has(s.file));
      if(retained.length+chosen.length>48)throw Error('A bank holds up to 48 samples');
      let total=[...this.banks].filter(([k])=>k!==name).flatMap(([,v])=>v).concat(retained).reduce((s,e)=>s+e.buffer.length*e.buffer.numberOfChannels*4,0);
      this.loading=true;
      try{
        const entries=retained.slice(),roots=new Map();
        const json=[...files].find(f=>/manifest.*\.json$/i.test(f.name)&&f.size<=1024*1024);
        if(json){
          const manifest=JSON.parse(await json.text());
          const rows=Array.isArray(manifest)?manifest:manifest.samples??manifest.entries??manifest.files??[];
          if(Array.isArray(rows))for(const row of rows){
            const file=row?.file??row?.filename??row?.path;
            const note=Number(row?.midi_note??row?.midiNote??row?.midi??row?.rootNote);
            if(typeof file==='string'&&Number.isInteger(note)&&note>=0&&note<=127)roots.set(file.split(/[\/]/).at(-1),note);
          }
        }
        const preparation=[];
        for(const file of chosen){
          progress(entries.length-retained.length+1,chosen.length);
          const buffer=await this.context.decodeAudioData(await file.arrayBuffer());
          if(this.disposed)throw Error('Audio is closed');
          total+=buffer.length*buffer.numberOfChannels*4;
          if(buffer.duration>60||buffer.numberOfChannels>2||total>this.budget.decodedMiB*1024*1024)throw Error('Bank exceeds the decoded memory limit or contains audio longer than 60 seconds (configured PCM budget)');
          if(this.host.fft&&Object.values(window.ApexBodies.bodies).some(body=>body.includes(name))){
            if(preparation.length===window.ApexModalAnalysis.concurrency){await Promise.all(preparation);preparation.length=0;}
            preparation.push(window.ApexModalAnalysis.prepare(buffer,this.host.fft));
            window.ApexQuality.calibration(buffer);
          }
          entries.push({file:file.name,verifiedRoot:roots.has(file.name)||KEY.test(file.name),root:roots.get(file.name)??rootNote(file),buffer,origin:'local'});
        }
        await Promise.all(preparation);
        if(this.disposed)throw Error('Audio is closed');
        this.banks.set(name,entries);
        this.generatedBanks.delete(name);
        return entries;
      }finally{this.loading=false;}
    }

    auditionSample(sample){
      this.stopPreview();
      const src=this.context.createBufferSource(),level=this.context.createGain();level.gain.value=window.ApexQuality.calibration(sample.buffer).gain*.75;
      src.buffer=sample.buffer;src.connect(level).connect(this.preview);this.previewSource={src,level};
      src.onended=()=>{if(this.previewSource?.src===src)this.stopPreview();};
      src.start();src.stop(this.context.currentTime+Math.min(8,src.buffer.duration));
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
        case 'cathedralRoom':{
          fx=c.createConvolver();this.cathedralIR??=this.host.cathedralIR();fx.buffer=this.cathedralIR;break;
        }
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
      }else if(kind==='body')entry.body=new window.ApexBodies.Body(this,entry,n);
      else if(kind==='analyzer')this.spectral.analyzer(input,entry);
      else if(kind==='imprint')this.spectral.imprint(input,output,entry);
      else input.connect(output);
      if(kind==='output'){input.gain.value=0;output.connect(this.bus);}
      return entry;
    }
    removeProcessor(entry){
      entry.body?.dispose();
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
          const meta=b.entries.find(x=>x.file===item.file);if(meta){item.root=meta.root;if(meta.verifiedRoot)item.verifiedRoot=true;}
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
        if((!['Audio','Voices','Engine taps'].includes(types[n.kind].group)&&!['analyzer','imprint'].includes(n.kind))||this.processors.has(n.id))continue;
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
        if(!n.bypass&&flags&&['delay','verb','cathedralRoom','body'].includes(n.kind))flags=2;
        cache.set(id,flags);return flags;
      };
      return new Map([...graph.nodes.values()].filter(n=>n.kind==='output').map(n=>[n.id,mask(n.id)]));
    }
    listen(mode,editing=false){
      this.mode=mode;
      this.host.listen(this.solo||mode==='patch'?0:1);
      this.host.music?.solo(Boolean(this.solo||this.cockpitSolo));
      this.smooth(this.bus.gain,this.solo||mode==='dry'||this.musicMuted||this.cockpitSolo?0:.9,.015);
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
      this.spectral.update(graph,this.processors,read,this.smooth.bind(this));
      for(const [id,entry] of this.processors){
        const {node,kind}=entry,n=graph.nodes.get(id);
        entry.body?.update(n,read);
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

    strike(node,p,velocity,note,gateTime,eventId,cause){
      if(node.muted)return 'Voice muted';
      if(node.kind==='body')return this.processors.get(node.id).body.strike(velocity,note,cause,gateTime,eventId);
      if(!p.intensity)return 'Excitation is zero';

      const ctx=this.context, start=ctx.currentTime+.004;
      const out=this.processors.get(node.id)?.input;
      if(!out)return 'Voice output unavailable';
      const following=p.note==='follow'&&Number.isFinite(note);
      const spread=following?note-60:0;
      const strength=p.intensity*clamp(velocity,0,1);
      const voice={id:node.id,note,eventId,pool:node.kind==='resonator'?'resonator':p.play==='natural'?'tail':'sample',tail:p.play==='natural',sequenced:Number.isFinite(gateTime),started:start,parts:new Set()};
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
          if(!voice.parts.size){this.active.delete(voice);this.retiring.delete(voice);}
        };
        source.start(start);source.stop(start+length);
      };
      if(node.kind==='sample'){
        const manifest=this.graph?.data.banks.find(b=>b.name===p.bank);
        const entries=p.useFallback?this.fallbackBank(p.bank):this.bank(p.bank);
        const candidates=p.sound==='local'?entries?.filter(s=>p.useFallback||!manifest||manifest.entries.some(e=>e.file===s.file)):null;
        if(p.sound==='local'&&!candidates?.length)return 'Missing sample bank: '+p.bank;
        const wanted=following?note:60;
        const exact=p.sampleFile&&candidates?.find(s=>s.file===p.sampleFile);
        if(p.sampleFile&&candidates&&!exact)return 'Missing sample: '+p.sampleFile;
        const sample=exact||candidates?.reduce((a,b)=>Math.abs(a.root-wanted)<=Math.abs(b.root-wanted)?a:b);
        const source=ctx.createBufferSource();
        source.buffer=sample?.buffer??this.builtin(p.sound);
        const native=sample&& !following?0:sample?wanted-sample.root:spread;
        source.playbackRate.value=ratio(clamp(p.pitch+(p.tuning==='native'?0:clamp(native,-p.transpose,p.transpose)),-48,48));
        const held=p.play==='hold';
        source.loop=held&&p.loop==='on';
        const sampleLevel=window.ApexQuality.calibration(source.buffer).gain*(.35+.65*strength)*.83;
        if(!sampleLevel)return 'Silent sample: '+(sample?.file??p.sound);
        if(!this.allocate(voice,p))return 'Voice budget · strike skipped';
        if(sample){
          const recording=this.isRecording(sample);
          report.body=(recording?'Recording · ':'Generated fallback · ')+sample.file+(p.tuning==='native'?' · native pitch':' · MIDI root '+sample.root);
          voice.sample={file:sample.file,bank:p.bank,root:sample.root,recording};
        }
        // A following live pitch cable may change natural duration. The source
        // still ends by itself at the buffer boundary, without a phase reset.
        if(held){
          const env=ctx.createGain(),g=env.gain;
          g.setValueAtTime(0,start);g.linearRampToValueAtTime(sampleLevel,start+p.attack);
          source.detune.value=p.bend*100;source.connect(env).connect(out);
          const part={source,envelope:env};voice.parts.add(part);voice.release=p.release;
          source.onended=()=>{source.disconnect();env.disconnect();voice.parts.delete(part);this.active.delete(voice);this.retiring.delete(voice);};
          source.start(start);
          if(Number.isFinite(gateTime)){
            const off=start+clamp(gateTime,.012,30);voice.releaseAt=off;g.setTargetAtTime(.00001,off,p.release/5);source.stop(off+p.release);
          }else source.stop(start+60);
        }else if(voice.tail){
          const envelope=ctx.createGain(),g=envelope.gain;
          g.setValueAtTime(0,start);g.linearRampToValueAtTime(sampleLevel,start+Math.min(.015,p.attack));
          source.detune.value=p.bend*100;source.connect(envelope).connect(out);
          const part={source,envelope};voice.parts.add(part);
          source.onended=()=>{source.disconnect();envelope.disconnect();voice.parts.delete(part);this.active.delete(voice);this.retiring.delete(voice);};
          source.start(start);
          if((p.tailScale??1)<1){
            const length=source.buffer.duration/source.playbackRate.value*(.2+.8*p.tailScale);
            g.setTargetAtTime(0,start+length*.38,Math.max(.05,length*.14));
            source.stop(start+length);
          }
        }else add(source,sampleLevel,p.decay,p.bend===0?source.buffer.duration/source.playbackRate.value:Infinity);
      }else{
        if(!this.allocate(voice,p))return 'Voice budget · strike skipped';
        const [fundamental,harmonics,levels,rings]=profiles[p.sound];
        harmonics.forEach((harmonic,i)=>{
          const hz=fundamental*harmonic*ratio(clamp(p.pitch+spread,-48,48));
          if(hz>=ctx.sampleRate*.45)return;
          const part=ctx.createOscillator();
          part.frequency.value=hz;
          add(part,.48*strength*levels[i]*(i<3?1:.6+.4*strength),p.decay*rings[i]);
        });
      }
      if(!voice.parts.size)return 'No playable voice at this pitch';
      this.active.add(voice);
      return report;
    }

    reject(reason,partial=false){
      this.stats.reasons[reason]=(this.stats.reasons[reason]??0)+1;
      this.stats[partial?'partial':'rejected']++;
    }
    allocate(voice,p){
      let byNode=0,byPool=0,ownVictim,poolVictim;
      const now=this.context.currentTime;
      const rank=v=>v.releasing||v.releaseAt<=now?0:1;
      const older=(a,b)=>!b||rank(a)<rank(b)||rank(a)===rank(b)&&a.started<b.started;
      for(const active of this.active){
        if(active.pool!==voice.pool)continue;
        byPool++;
        if(older(active,poolVictim))poolVictim=active;
        if(active.id!==voice.id)continue;
        byNode++;
        if(older(active,ownVictim))ownVictim=active;
      }
      const local=byNode>=Math.floor(p.voices??this.budget.resonator);
      if(!local&&byPool<this.budget[voice.pool])return true;
      const victim=local?ownVictim:poolVictim;
      if(voice.tail||!victim||this.retiring.size>=8){
        this.reject(voice.pool+(local?' node cap':' shared cap'));return false;
      }
      this.active.delete(victim);this.retiring.add(victim);this.stats.stolen++;this.fadeVoice(victim,.025);
      return true;
    }
    performanceSnapshot(){
      const general={sample:0,tail:0,resonator:0};
      let modal=0,persistent=0,releasing=this.stats.releasing();
      for(const v of this.active){general[v.pool]++;if(v.pool==='resonator')modal+=v.parts.size;}
      for(const p of this.processors.values())if(p.body){
        persistent+=p.body.modes.size;modal+=p.body.counts.bodyModal;
        for(const v of p.body.sources)if(v.releasing)releasing++;
      }
      const buffers=new Set([...this.banks.values(),...this.generatedBanks.values()].flatMap(bank=>bank.map(s=>s.buffer)));
      for(const p of this.processors.values())if(p.body){
        for(const sample of p.body.bank??[])buffers.add(sample.buffer);
        for(const v of p.body.sources)if(v.src.buffer)buffers.add(v.src.buffer);
      }
      let bytes=0;for(const b of buffers)bytes+=b.length*b.numberOfChannels*4;
      return {general,body:this.bodyCounts,modal,persistent,releasing,bytes};
    }
    fadeVoice(v,seconds){
      const now=this.context.currentTime;
      for(const {source,envelope} of v.parts){
        const g=envelope.gain;
        g.cancelAndHoldAtTime(now);g.setTargetAtTime(.00001,now,seconds/5);source.stop(now+seconds);
      }
      v.releasing=true;
    }
    releaseShared(id){
      for(const entry of this.processors.values())entry.body?.release(id);
      for(const v of this.active)if(v.release&&!v.releasing&&v.eventId!==undefined&&(id===undefined||v.eventId===id))
        this.fadeVoice(v,v.release);
    }
    release(note,sequencedOnly=false){
      for(const entry of this.processors.values())for(const v of entry.body?.sources??[])
        if(v.note!==undefined&&(!sequencedOnly||v.sequenced)&&(note===undefined||note===v.note))entry.body.end(v,.24);
      for(const v of this.active)if(v.release&&!v.releasing&&(!sequencedOnly||v.sequenced)&&(note===undefined||note===v.note))
        this.fadeVoice(v,v.release);
    }
    stopVoice(voice){
      for(const {source,envelope} of voice.parts){
        source.onended=null;
        try{source.stop();}catch{}
        source.disconnect();envelope.disconnect();
      }
      this.active.delete(voice);this.retiring.delete(voice);
    }
    silence(){for(const entry of this.processors.values())entry.body?.silence();for(const v of [...this.active,...this.retiring])this.stopVoice(v);}
    dispose(){
      this.disposed=true;this.silence();this.stopPreview();
      this.unwatch();this.finishFade();this.host.listen(1);this.preview.disconnect();
      for(const entry of this.processors.values())this.removeProcessor(entry);
      for(const edge of this.edges.values())edge.branch.disconnect();
      this.bus.disconnect();this.protector.disconnect();this.meter.disconnect();
      this.edges.clear();this.spectral.profiles.clear();this.processors.clear();this.banks.clear();this.generatedBanks.clear();this.sounds.clear();
    }
    levels(){
      this.meter.getFloatTimeDomainData(this.wave);
      let peak=0,power=0;
      for(const value of this.wave){peak=Math.max(peak,Math.abs(value));power+=value*value;}
      return {peak,rms:Math.sqrt(power/this.wave.length)};
    }
    peak(){return this.levels().peak;}

  }
  window.ApexStudioAudio=Audio;
})();
