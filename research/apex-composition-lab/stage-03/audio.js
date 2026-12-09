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
    constructor(context,mixer){
      this.context=context;
      this.processors=new Map();
      this.active=new Set();
      this.banks=new Map();
      this.sounds=new Map();
      this.edges=new Map();
      this.meter=context.createAnalyser();
      this.meter.fftSize=512;
      this.wave=new Float32Array(512);
      this.bus=context.createGain();
      this.bus.gain.value=.85;
      this.bus.connect(this.meter).connect(mixer);
      this.last=new WeakMap();
    }

    async loadBank(name,files){
      if(this.loading)throw Error('Wait for the current bank to finish loading');
      if(this.disposed)throw Error('Audio is closed');
      const chosen=[...files].filter(f=>/\.(wav|aiff?|flac|mp3|ogg|m4a|aac|opus)$/i.test(f.name));
      if(!chosen.length||chosen.length>48||chosen.some(f=>f.size>8*1024*1024)||
        chosen.reduce((s,f)=>s+f.size,0)>48*1024*1024)throw Error('Choose 1–48 audio files, up to 8 MiB each and 48 MiB total');
      if(this.banks.size>=4&&!this.banks.has(name))throw Error('The four bank slots are in use');
      let total=[...this.banks.values()].flat().reduce((s,e)=>s+e.buffer.length*e.buffer.numberOfChannels*4,0);
      this.loading=true;
      try{
        const entries=[];
        for(const file of chosen){
          const buffer=await this.context.decodeAudioData(await file.arrayBuffer());
          if(this.disposed)throw Error('Audio is closed');
          total+=buffer.length*buffer.numberOfChannels*4;
          if(buffer.duration>20||buffer.numberOfChannels>2||total>64*1024*1024)throw Error('Bank exceeds the decoded memory limit or contains audio longer than 20 seconds');
          entries.push({file:file.name,root:rootNote(file),buffer});
        }
        this.banks.set(name,entries);
        return entries;
      }finally{this.loading=false;}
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

    processor(node) {
      const {context:c}=this;
      if(node.kind==='lowpass'||node.kind==='highpass'){
        const filter=c.createBiquadFilter();
        filter.type=node.kind;filter.Q.value=.48;return filter;
      }
      if(node.kind==='panner')return c.createStereoPanner();
      return c.createGain();
    }

    reconcile(graph){
      // Preserve unchanged AudioNodes and their connections. Remove obsolete edges
      // before adding any replacement so there is never a transient feedback path.
      const wanted=new Map(graph.links.filter(l=>l.type==='audio'&&!l.muted&&
        !(graph.nodes.get(l.source).muted&&['lowpass','highpass','panner'].includes(graph.nodes.get(l.source).kind))).map(l=>[l.id,l]));
      for(const [id,pair] of this.edges){
        if(!wanted.has(id)||graph.nodes.get(pair.source)?.kind!==pair.sourceKind||
          graph.nodes.get(pair.target)?.kind!==pair.targetKind){
          pair.out.disconnect(pair.input);this.edges.delete(id);
        }
      }
      for(const [id,entry] of this.processors){
        if(graph.nodes.get(id)?.kind!==entry.kind){
          entry.node.disconnect();this.processors.delete(id);
          for(const v of [...this.active])if(v.id===id)this.stopVoice(v);
        }
      }
      for(const node of graph.nodes.values()){
        if(!['Audio','Voices'].includes(types[node.kind].group)||this.processors.has(node.id))continue;
        const audio=this.processor(node);
        if(node.kind==='output')audio.connect(this.bus);
        if(audio instanceof GainNode)audio.gain.value=node.muted?0:types[node.kind].event?node.params.amplitude:node.params.gain;
        this.processors.set(node.id,{kind:node.kind,node:audio});
      }
      for(const [id,edge] of wanted){
        if(this.edges.has(id))continue;
        const a=this.processors.get(edge.source),b=this.processors.get(edge.target);
        a.node.connect(b.node);
        this.edges.set(id,{...edge,out:a.node,input:b.node,sourceKind:a.kind,targetKind:b.kind});
      }
    }

    smooth(param,value,tau=.035){
      if(!param||!Number.isFinite(value)||Math.abs((this.last.get(param)??Infinity)-value)<.0001)return;
      this.last.set(param,value);
      param.setTargetAtTime(value,this.context.currentTime,tau);
    }

    update(graph,read){
      for(const [id,entry] of this.processors){
        const {node,kind}=entry,n=graph.nodes.get(id);
        if(node instanceof GainNode)this.smooth(node.gain,n.muted?0:read(n,types[kind].event?'amplitude':'gain'));
        if(node.frequency)this.smooth(node.frequency,Math.min(read(n,'cutoff'),this.context.sampleRate*.46));
        if(node.pan)this.smooth(node.pan,read(n,'pan'));
      }
      for(const v of this.active){
        const bend=read(graph.nodes.get(v.id),'bend')*100;
        for(const part of v.parts)this.smooth(part.source.detune,bend);
      }
    }

    strike(node,p,velocity,note){
      if(node.muted)return 'Voice muted';
      if(!p.intensity)return 'Excitation is zero';
      if(this.active.size>=12)return 'Voice limit reached (12)';
      const ctx=this.context, start=ctx.currentTime+.004;
      const out=this.processors.get(node.id)?.node;
      if(!out)return 'Voice output unavailable';
      const following=p.note==='follow'&&Number.isFinite(note);
      const spread=following?note-60:0;
      const strength=p.intensity*clamp(velocity,0,1);
      const voice={id:node.id,parts:new Set()};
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
        const candidates=p.sound==='local'?this.banks.get(p.bank):null;
        if(p.sound==='local'&&!candidates?.length)return 'Missing sample bank: '+p.bank;
        const wanted=following?note:60;
        const sample=candidates?.reduce((a,b)=>Math.abs(a.root-wanted)<=Math.abs(b.root-wanted)?a:b);
        const source=ctx.createBufferSource();
        source.buffer=sample?.buffer??this.builtin(p.sound);
        const native=sample&& !following?0:sample?wanted-sample.root:spread;
        source.playbackRate.value=ratio(clamp(p.pitch+native,-48,48));
        if(sample)report.body=sample.file+' · root '+sample.root;
        // A following live pitch cable may change natural duration. The source
        // still ends by itself at the buffer boundary, without a phase reset.
        add(source,.10*strength,p.decay,p.bend===0?source.buffer.duration/source.playbackRate.value:Infinity);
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
      this.disposed=true;this.silence();
      for(const entry of this.processors.values())entry.node.disconnect();
      this.bus.disconnect();this.meter.disconnect();
      this.edges.clear();this.processors.clear();this.banks.clear();this.sounds.clear();
    }
    peak(){
      this.meter.getFloatTimeDomainData(this.wave);
      return this.wave.reduce((maximum,x)=>Math.max(maximum,Math.abs(x)),0);
    }
  }
  window.ApexStudioAudio=Audio;
})();
