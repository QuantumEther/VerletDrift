(() => {
  'use strict';
  const bands=[63,125,250,500,1000,2000,4000,8000];
  const bounds=[30,90,180,355,710,1420,2840,5680,11360];
  class BandProfiles {
    constructor(context){this.context=context;this.last=-Infinity;this.profiles=new Map();}
    analyzer(input,entry){
      const analyser=this.context.createAnalyser();
      analyser.fftSize=4096;analyser.smoothingTimeConstant=.75;
      input.connect(analyser);entry.analyzer=analyser;entry.bins=new Float32Array(analyser.frequencyBinCount);
      entry.parts.push(analyser);
    }
    imprint(input,output,entry){
      entry.filters=bands.map(hz=>{
        const filter=this.context.createBiquadFilter();
        filter.type='peaking';filter.frequency.value=hz;filter.Q.value=1.2;
        entry.parts.push(filter);return filter;
      });
      let tail=input;
      for(const filter of entry.filters){tail.connect(filter);tail=filter;}
      tail.connect(output);
    }
    update(graph,processors,read,smooth){
      const at=this.context.currentTime;
      if(at-this.last<.08)return;
      this.last=at;this.profiles.clear();
      const upstream=new Map(graph.links.filter(e=>e.type==='spectrum'&&!e.muted).map(e=>[e.target,e.source]));
      for(const [id,p] of processors){
        if(!p.analyzer||graph.nodes.get(id).muted||!graph.links.some(e=>e.target===id&&e.type==='audio'&&!e.muted))continue;
        p.analyzer.getFloatFrequencyData(p.bins);
        const step=this.context.sampleRate/p.analyzer.fftSize;
        const energies=bands.map((_,i)=>{
          const lo=Math.ceil(bounds[i]/step),hi=Math.min(p.bins.length,Math.ceil(bounds[i+1]/step));
          let sum=0;
          for(let k=lo;k<hi;k++)sum+=10**(p.bins[k]/10);
          return sum/Math.max(1,hi-lo);
        });
        if(Math.max(...energies)<1e-12)continue;
        this.profiles.set(id,{kind:'octave-band-power',units:'dB relative to strongest band',at,bands,
          db:energies.map(v=>Math.max(-36,10*Math.log10(v/Math.max(...energies))))});
      }
      const resolve=id=>{
        if(this.profiles.has(id))return this.profiles.get(id);
        const n=graph.nodes.get(id);
        if(n?.kind!=='mask'||n.muted)return;
        const base=resolve(upstream.get(id));if(!base)return;
        const tilt=read(n,'tilt');
        const profile={...base,db:base.db.map((db,i)=>Math.max(-36,Math.min(6,db+tilt*(i-3.5)*4)))};
        this.profiles.set(id,profile);return profile;
      };
      for(const id of graph.nodes.keys())resolve(id);
      for(const [id,p] of processors){
        if(!p.filters)continue;
        const n=graph.nodes.get(id),profile=resolve(upstream.get(id)),mix=n.bypass?0:read(n,'mix');
        for(const [i,f] of p.filters.entries())smooth(f.gain,(profile?Math.max(-14,Math.min(5,profile.db[i]+7)):0)*mix,.07);
      }
    }
  }
  window.ApexBandProfiles=BandProfiles;
})();
