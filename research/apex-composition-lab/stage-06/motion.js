(() => {
  'use strict';
  const SVG='http://www.w3.org/2000/svg';
  const LEVEL_PERIOD=85;
  const METER_LIMIT=6;
  const FLOW_LIMIT=24;
  const EVENT_DURATION=420;
  const shapes={
    control:'M -4 -3 L 2 0 -4 3',
    event:'M -4 -4 L 2 0 -4 4 M 0 -4 L 6 0 0 4',
    spectrum:'M -6 -4 L 1 0 -6 4 M -2 -4 L 5 0 -2 4',
    audio:'M -5 -3.5 L 0 -3.5 4 0 0 3.5 -5 3.5 -1 0 Z'
  };
  const create=(tag,attributes={},ns=null)=>{
    const el=ns?document.createElementNS(ns,tag):document.createElement(tag);
    for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
    return el;
  };
  const show=(el,value)=>{el.style.display=value?'':'none';};
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const stamp=(el,key,value)=>{if(el.dataset[key]!==value)el.dataset[key]=value;};
  const db=value=>value>0?Math.max(-100,20*Math.log10(value)):-100;
  const formatDb=value=>value<=-100?'−∞ dBFS':value.toFixed(1)+' dBFS';
  const eventLabels={manual:'Manual trigger',gear:'Gear engagement',midi:'MIDI onset',clutch:'Clutch release',redline:'Redline crossing'};
  const defaults={animation:true,control:true,event:true,audio:true,spectrum:true,intensity:.65,reduced:'system'};
  const presetKey='APEX-stage-vi-flow';
  function preferences(){
    try{
      const raw=JSON.parse(localStorage.getItem(presetKey));
      return Object.fromEntries(Object.entries(defaults).map(([key,value])=>[
        key,typeof raw?.[key]===typeof value?raw[key]:value
      ]));
    }catch{return {...defaults};}
  }

  class BranchMeters {
    slots=[];
    readings=new Map();
    constructor(){this.buffers=[new Float32Array(512),new Float32Array(512)];}
    make(context){
      // Measure both channels. Summing stereo to mono would miss an
      // equal-energy, opposite-polarity stereo branch.
      const input=context.createGain(),split=context.createChannelSplitter(2);
      input.channelCount=2;input.channelCountMode='explicit';
      input.connect(split);
      const analysers=[context.createAnalyser(),context.createAnalyser()];
      analysers.forEach((a,i)=>{a.fftSize=512;split.connect(a,i);});
      const slot={id:null,context,input,split,analysers,branch:null};this.slots.push(slot);
      return slot;
    }
    detach(slot){
      if(!slot.branch)return;
      try{slot.branch.disconnect(slot.input);}catch(error){if(error.name!=='InvalidAccessError')throw error;}
      this.readings.delete(slot.id);slot.id=null;slot.branch=null;
    }
    clear(){
      for(const slot of this.slots){this.detach(slot);slot.input.disconnect();slot.split.disconnect();}
      this.slots.length=0;this.readings.clear();
    }
    measure(audio,ids){
      if(!audio||audio.context.state!=='running'){this.clear();return this.readings;}
      if(this.slots.some(slot=>slot.context!==audio.context))this.clear();
      const wanted=new Map(ids.map(id=>[id,audio.edges.get(id)?.branch]).filter(([,branch])=>branch));
      for(const slot of this.slots)if(slot.branch&&wanted.get(slot.id)!==slot.branch)this.detach(slot);
      for(const [id,branch] of wanted){
        let slot=this.slots.find(s=>s.id===id);
        if(!slot){
          slot=this.slots.find(s=>!s.branch)??this.make(audio.context);
          slot.id=id;slot.branch=branch;branch.connect(slot.input);
          // Give newly connected analysers one render block before reading.
          continue;
        }
        let energy=0,peak=0;
        slot.analysers.forEach((analyser,i)=>{
          const samples=this.buffers[i];analyser.getFloatTimeDomainData(samples);
          for(const v of samples){energy+=v*v;peak=Math.max(peak,Math.abs(v));}
        });
        const rms=Math.sqrt(energy/(this.buffers[0].length*2));
        const previous=this.readings.get(id);
        const transient=previous?Math.max(0,rms-previous.rms):0;
        this.readings.set(id,{rms,peak,transient,gain:branch.gain.value});
      }
      return this.readings;
    }
  }

  class Flow {
    records=new Map();
    meter=new BranchMeters();
    events=[];
    packets=[];
    accepting=new Map();
    highlighted=new Set();
    prefs=preferences();
    media=matchMedia('(prefers-reduced-motion: reduce)');
    frame=0;
    timer=0;
    lastFrame=0;
    constructor({board,overlay,panel,read,audio,selected}){
      Object.assign(this,{board,overlay,panel,read,audio,selected});
      this.layer=create('g',{class:'apex-flow','aria-hidden':'true'},SVG);
      overlay.append(this.layer);
      panel.addEventListener('close',()=>this.stop());
      panel.addEventListener('apex-signal-event',event=>this.dispatched(event.detail));
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();else if(this.panel.open)this.start();});
      window.addEventListener('pageshow',()=>{if(this.panel.open)this.start();});
      window.addEventListener('pagehide',()=>this.stop());
      this.media.addEventListener('change',()=>this.refresh());
    }
    visibleGraph(){return this.panel.open&&!document.hidden&&!['gallery','performance'].includes(this.panel.dataset.view);}
    enabled(type){
      return this.prefs.animation&&this.prefs[type]&&this.prefs.intensity>0&&
        (this.prefs.reduced==='full'||this.prefs.reduced==='system'&&!this.media.matches);
    }
    configure(){
      const box=create('details',{class:'apex-motion-settings'}),summary=create('summary');
      summary.textContent='Cable motion';box.append(summary);
      const body=create('div',{class:'apex-motion-options'});box.append(body);
      const save=()=>{
        try{localStorage.setItem(presetKey,JSON.stringify(this.prefs));}catch{}
        this.refresh();
      };
      const label=(title,input)=>{const row=create('label');row.append(input,document.createTextNode(title));body.append(row);};
      for(const [key,name] of [['animation','Animate cables'],['control','Control'],['event','Event'],['audio','Audio'],['spectrum','Spectral profiles']]){
        const input=create('input',{type:'checkbox'});input.checked=this.prefs[key];
        input.onchange=()=>{this.prefs[key]=input.checked;save();};label(name,input);
      }
      const intensity=create('input',{type:'range',min:0,max:1,step:.05,'aria-label':'Motion intensity'});
      intensity.value=clamp(this.prefs.intensity,0,1);
      intensity.oninput=()=>{this.prefs.intensity=Number(intensity.value);save();};
      label('Intensity',intensity);
      const reduce=create('select',{'aria-label':'Motion preference'});
      for(const [value,text] of [['system','System motion preference'],['reduce','Reduced motion'],['full','Full motion']])reduce.add(new Option(text,value));
      reduce.value=this.prefs.reduced;
      reduce.onchange=()=>{this.prefs.reduced=reduce.value;save();};body.append(reduce);
      const legend=create('small');legend.textContent='Arrowheads show direction. Dotted control: hollow pulse for negative values. Dashed events: one pulse per dispatch. Solid audio: measured after branch gain. ◇ marks an inspection tap.';
      body.append(legend);
      const tools=this.panel.querySelector('.v-more .ac-bench')??this.panel.querySelector('.studio-tools .studio-toolbar:last-of-type')
        ??this.panel.querySelector('.studio-tools')??this.panel.querySelector('header');
      tools?.append(box);this.configured=true;
    }
    start(){
      if(this.timer||!this.visibleGraph())return;
      if(!this.configured)this.configure();
      this.timer=window.setInterval(()=>this.sample(),LEVEL_PERIOD);
      this.sample();
    }
    stop(){
      clearInterval(this.timer);cancelAnimationFrame(this.frame);
      this.timer=this.frame=0;this.lastFrame=0;
      this.events=[];this.accepting.clear();this.clearAccepted();
      for(const r of this.records.values())show(r.flow,false);
      for(const packet of this.packets)if(packet)show(packet,false);
      this.meter.clear();
    }
    refresh(){
      if(!this.visibleGraph())return;
      this.sample();
      this.request();
    }
    begin(){for(const r of this.records.values())r.found=false;}
    geometry({route,line,focused,target,d}){
      let r=this.records.get(route.id);
      if(!r){
        const group=create('g',{'data-motion-edge':route.id},SVG);
        const arrows=create('g',{class:'apex-flow-arrows'},SVG);
        const flow=create('circle',{class:'apex-flow-signal',r:2},SVG);
        const observe=create('path',{class:'apex-flow-observe',d:'M 0 -5 L 5 0 0 5 -5 0 Z'},SVG);
        for(const el of [flow,observe])show(el,false);
        group.append(arrows,flow,observe);this.layer.append(group);
        r={group,arrows,flow,observe,type:route.type??'control',bounds:null,d:null,visible:false};
        this.records.set(route.id,r);stamp(group,'type',r.type);
      }
      r.found=true;r.route=route;r.focused=focused;r.target=target;
      if(r.d!==d){
        const length=line.getTotalLength(),bounds=line.getBBox();
        r.d=d;r.length=length;r.bounds={x:bounds.x,y:bounds.y,w:bounds.width,h:bounds.height};
        r.line=line;r.points=null;
        const arrows=(length>340?[.37,.78]:[.59]).map(f=>{
          const arrow=create('path',{d:shapes[r.type]},SVG);
          this.anchor(arrow,line,length,Math.max(0,Math.min(length-9,length*f)));
          return arrow;
        });
        r.arrows.replaceChildren(...arrows);this.anchor(r.observe,line,length,length*.34);
      }
      return r;
    }
    end(){
      for(const [id,r] of this.records)if(!r.found){r.group.remove();this.records.delete(id);}
      this.refreshVisibility();
      this.start();
    }
    anchor(el,path,length,distance){
      const p=path.getPointAtLength(distance),a=path.getPointAtLength(Math.max(0,distance-2)),b=path.getPointAtLength(Math.min(length,distance+2));
      el.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')');
    }
    refreshVisibility(){
      const viewport=this.board.parentElement.getBoundingClientRect(),board=this.board.getBoundingClientRect();
      const zoom=Number(this.board.style.zoom)||1;
      const left=(Math.max(viewport.left,0)-board.left)/zoom,top=(Math.max(viewport.top,0)-board.top)/zoom;
      const right=(Math.min(viewport.right,innerWidth)-board.left)/zoom,bottom=(Math.min(viewport.bottom,innerHeight)-board.top)/zoom;
      for(const r of this.records.values()){
        const box=r.bounds;
        r.visible=Boolean(box&&box.x+box.w>=left-8&&box.y+box.h>=top-8&&box.x<=right+8&&box.y<=bottom+8);
      }
    }
    status(r,readings){
      if(r.route.muted||r.type==='audio'&&r.route.level===0)return {state:'muted',strength:0};
      if(r.type==='control'){
        const read=this.read(r.route);
        if(!Number.isFinite(read?.value))return {state:read?.muted?'muted':'unavailable',strength:0,read};
        const {value,lo,hi}=read,limit=Math.max(value<0?Math.abs(lo):Math.abs(hi),.00001);
        const outside=value<lo||value>hi||read.limited;
        const state=outside?'outside':Math.abs(value)<1e-7?'zero':value<0?'negative':'positive';
        return {state,sign:Math.sign(value),strength:state==='zero'?0:Math.sqrt(clamp(Math.abs(value)/limit,0,1)),read};
      }
      if(r.type==='spectrum'){
        const profile=this.audio()?.spectral.profiles.get(r.route.source);
        return {state:profile?'profile':'unmeasured',strength:profile&&profile.at!==r.profileTime?0.65:0,profile};
      }
      if(r.type==='audio'){
        const read=readings.get(r.route.id);
        if(!read)return {state:'unmeasured',strength:0};
        const state=read.peak>1?'over':read.rms<.000015?'silent':'live';
        return {state,read,strength:state==='silent'?0:clamp((db(read.rms)+66)/60+Math.min(.26,read.transient),.1,1)};
      }
      return {state:'ready',strength:0};
    }
    sample(){
      if(!this.visibleGraph()){this.stop();return;}
      this.refreshVisibility();
      const active=this.selected(),observed=this.audio()?.watch?.id,visible=[...this.records.values()].filter(r=>r.visible);
      const priority=(a,b)=>Number(b.route.id===active)-Number(a.route.id===active)||
        Number(b.route.id===observed)-Number(a.route.id===observed)||Number(b.focused)-Number(a.focused)||
        Number(/(?:^e3-out$|output)/i.test(b.route.target))-Number(/(?:^e3-out$|output)/i.test(a.route.target));
      const ordered=visible.sort(priority);
      const candidates=ordered.filter(r=>r.type==='audio'&&!r.route.muted&&r.route.level!==0);
      const candidatesToMeasure=candidates.filter(r=>this.enabled('audio')||r.route.id===active||r.route.id===observed);
      const measured=this.meter.measure(this.audio(),candidatesToMeasure.slice(0,METER_LIMIT).map(r=>r.route.id));
      const anyFocused=Boolean(active||visible.some(r=>r.focused));
      const animate=new Set(ordered.filter(r=>r.type!=='event'&&this.enabled(r.type)).slice(0,FLOW_LIMIT));
      for(const [id,r] of this.records){
        const signal=this.status(r,measured),dim=!r.focused&&(this.panel.dataset.dim==='true'||this.board.dataset.focusMode==='true')&&anyFocused;
        if(r.type==='spectrum')r.profileTime=signal.profile?.at;
        r.signal=signal;r.animate=animate.has(r)&&signal.strength>0&&!dim;
        stamp(r.group,'signalState',signal.state);stamp(r.group,'sign',String(signal.sign??0));
        stamp(r.group,'dim',String(dim));stamp(r.group,'focused',String(Boolean(r.focused)));
        const intensity=(.26+signal.strength*.74).toFixed(2);
        if(r.group.style.getPropertyValue('--signal-level')!==intensity)r.group.style.setProperty('--signal-level',intensity);
        if(!r.animate)show(r.flow,false);
        show(r.observe,id===observed);
      }
      this.readInspector();
      if(this.events.length||this.accepting.size||[...animate].some(r=>r.animate))this.request();
    }
    readInspector(){
      const row=this.panel.querySelector('[data-motion-inspector]');
      if(!row)return;
      const signal=this.records.get(row.dataset.motionInspector)?.signal;
      if(!signal){row.textContent='Signal activity unavailable in this graph view';return;}
      const state=signal.state,reading=signal.read;
      let text;
      if(state==='muted')text='Muted branch';
      else if(this.records.get(row.dataset.motionInspector).type==='spectrum')text=state==='profile'?'Live octave-band profile':'Band profile unavailable · waiting for audio';
      else if(state==='unmeasured')text='Audio level unmeasured · select a visible cable while audio is running';
      else if(state==='unavailable')text='Control value unavailable';
      else if(this.records.get(row.dataset.motionInspector).type==='audio'&&reading){
        text='Branch RMS '+formatDb(db(reading.rms))+' · peak '+formatDb(db(reading.peak))+
          ' · gain '+reading.gain.toFixed(2)+(state==='over'?' · above 0 dBFS':'');
      }else if(reading){
        const applied=reading.applied!==undefined&&reading.applied!==reading.value?' · applied '+reading.format(reading.applied):'';
        text=reading.format(reading.value)+' · '+(state==='outside'?'out of expected range':state)+applied;
      }else{
        const last=this.records.get(row.dataset.motionInspector).lastDispatch;
        if(last){
          const payload=last.payload;
          const detail=Number.isFinite(payload.note)?' · MIDI '+payload.note:Number.isFinite(payload.gear)?' · gear '+payload.gear:'';
          text=(eventLabels[last.kind]??'Event')+detail+' · '+(last.accepted?'voice accepted':'dispatched')+' · '+last.count+' sent';
        }else text='Event ready · pulse shows dispatch, rim marks acceptance';
      }
      if(row.textContent!==text)row.textContent=text;
    }
    dispatched(detail){
      if(!this.visibleGraph())return;
      const r=this.records.get(detail.id);
      if(!r)return;
      r.lastDispatch=detail;
      if(this.enabled('event')){
        this.events.push(detail);
        if(this.events.length>16)this.events.shift();
      }
      if(detail.accepted&&r.target){
        this.accepting.set(r.target,detail.time+270);
        r.target.classList.add('apex-event-accepted');this.highlighted.add(r.target);
      }
      this.request();
    }
    clearAccepted(){
      for(const node of this.highlighted)node.classList.remove('apex-event-accepted');
      this.highlighted.clear();
    }
    request(){
      if(!this.frame)this.frame=requestAnimationFrame(now=>this.render(now));
    }
    render(now){
      this.frame=0;
      if(!this.visibleGraph()){this.stop();return;}
      if(now-this.lastFrame<6.5){this.request();return;}
      this.lastFrame=now;
      let loop=false;
      for(const [node,end] of this.accepting){
        if(now>=end){node.classList.remove('apex-event-accepted');this.accepting.delete(node);this.highlighted.delete(node);}
        else loop=true;
      }
      this.events=this.events.filter(e=>now-e.time<EVENT_DURATION);
      const perCable=new Map();
      for(let i=0;i<Math.max(this.events.length,this.packets.length);i++){
        const event=this.events[i],r=event&&this.records.get(event.id);
        let packet=this.packets[i];
        if(!r?.visible||!this.enabled('event')){if(packet)show(packet,false);continue;}
        if(!packet){
          packet=create('path',{class:'apex-flow-event',d:'M -6 -3 L 4 0 -6 3 -3 0 Z'},SVG);
          this.packets[i]=packet;this.layer.append(packet);
        }
        const p=clamp((now-event.time)/EVENT_DURATION,0,1),position=this.point(r,p);
        const velocity=clamp(event.payload.velocity??(event.kind==='gear'?.9:.74),.25,1);
        const ordinal=perCable.get(event.id)??0;perCable.set(event.id,ordinal+1);
        const offset=ordinal===0?0:Math.ceil(ordinal/2)*2*(ordinal%2===1?1:-1);
        packet.setAttribute('transform','translate('+position.x+' '+position.y+') rotate('+position.angle+') translate(0 '+offset+') scale('+(1+velocity*.5)+')');
        stamp(packet,'motionPacket',event.id);
        packet.style.opacity=String((.36+velocity*.59)*Math.min(1,(1-p)*6)*(r.group.dataset.dim==='true'?.58:1));
        show(packet,true);loop=true;
      }
      for(const r of this.records.values()){
        if(r.animate){
          const pace=(28+this.prefs.intensity*48)*(r.type==='audio'?1.35:1),x=this.point(r,(now*pace/1000%Math.max(r.length,1))/Math.max(r.length,1));
          r.flow.setAttribute('cx',x.x);r.flow.setAttribute('cy',x.y);
          r.flow.setAttribute('r',(1.6+this.prefs.intensity*r.signal.strength*(r.type==='audio'?3.1:1.7)).toFixed(2));
          show(r.flow,true);loop=true;
        }
      }
      if(loop)this.request();
    }
    point(r,fraction){
      if(!r.points){
        const steps=clamp(Math.ceil(r.length/11),4,320);
        r.points=Array.from({length:steps+1},(_,i)=>r.line.getPointAtLength(r.length*i/steps));
      }
      const index=(r.points.length-1)*fraction,i=Math.min(r.points.length-2,Math.floor(index)),f=index-i;
      const a=r.points[i],b=r.points[i+1];
      return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,angle:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};
    }
  }
  window.ApexFlow=Flow;
})();
