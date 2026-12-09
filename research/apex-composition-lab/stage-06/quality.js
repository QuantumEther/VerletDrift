(() => {
  'use strict';
  const {make,empty,link,compile}=window.ApexStudioModel;
  const names={bells:'TITAN Church Bells',bass:'Bayan Titan',original:'Original Bayan'};
  const trims=new WeakMap();
  function calibration(buffer){
    if(trims.has(buffer))return trims.get(buffer);
    const stride=Math.max(1,Math.floor(buffer.sampleRate/12000)),window=Math.ceil(buffer.sampleRate*.1/stride);
    let peak=0,rms=0;
    for(let c=0;c<buffer.numberOfChannels;c++){
      const data=buffer.getChannelData(c);
      for(const s of data)peak=Math.max(peak,Math.abs(s));
      for(let i=0;i<data.length;){
        let squares=0,count=0;
        for(;i<data.length&&count<window;i+=stride,count++){
          const s=data[i];squares+=s*s;
        }
        if(count)rms=Math.max(rms,Math.sqrt(squares/count));
      }
    }
    const result={peak,rms,gain:rms<.00005?0:Math.min(3,.19/rms,.48/peak)};
    trims.set(buffer,result);return result;
  }
  function variant(file){
    if(/^native[\s_.-]|[\s_.-]native(?:[\s_.-]|$)/i.test(file))return 'native';
    if(/^titan[\s_.-]|[\s_.-]titan(?:[\s_.-]|$)/i.test(file))return 'titan';
  }

  function install({host,panel,enable,loadBank,element,button,fileInput,labeled,graph,audio}){
    const layers={
      bells:{label:names.bells,volume:.71,response:.72,density:2.4,decay:1,resonance:.7,variant:'all',lastTime:-Infinity},
      bass:{label:'Bayan Titan C0–B♭1',volume:.72,reinforce:.85,harmony:0,register:12,presence:.55}
    };
    let solo=null,kit=null,painted=0;
    const box=element('dialog',undefined,{id:'v61-library',ariaLabel:'Acoustic library and layers'});
    const mini=element('section',undefined,{id:'v61-cockpit-layers',ariaLabel:'Cockpit acoustic layers'});
    const dismiss=button('Close acoustic library',()=>box.close());
    const heading=element('header');
    heading.append(element('h3','Acoustic library'),dismiss);
    const status=element('p','Load a folder or multiple samples. Recordings are decoded locally.',{id:'v61-status',role:'status'});
    const source=element('p','Load a score to drive the two layers.',{id:'v61-source'});
    function error(action){return async e=>{try{await action(e);}catch(err){status.textContent=err.message;}};}
    function action(name,fn){return button(name,error(fn));}
    const layerFields=element('div',undefined,{className:'v61-layers'});
    const bankName=(kind)=>kind==='bass'?names.bass:kind==='original'?names.original:layers[kind]?.label;
    const scoreFile=fileInput('.mid,.midi,.wav,.mp3,.flac,.ogg,.m4a,.apexfield');
    scoreFile.onchange=error(async()=>{
      const f=scoreFile.files[0];scoreFile.value='';if(!f)return;
      status.textContent='Reading '+f.name+'…';
      if(/\.(mid|midi|rmi|kar)$/i.test(f.name))await host.music.loadMIDI(f);
      else await host.music.loadAudio(f);
      status.textContent=host.music.snapshot().name===f.name?f.name+' ready':host.music.snapshot().status||'Score could not be loaded';
    });
    box.append(heading,status,action('Load MIDI or audio score',()=>scoreFile.click()),scoreFile,
      action('Play score',async()=>{await enable();host.music.play();}),action('Pause score',()=>host.music.pause()),
      action('Stop score',()=>host.music.stop()),source,layerFields);

    function upload(parent,title,name){
      const files=fileInput('audio/*,.json'),folder=fileInput('');
      files.multiple=true;folder.multiple=true;folder.setAttribute('webkitdirectory','');
      files.dataset.bank=typeof name==='string'?name:'custom';
      folder.dataset.bank=files.dataset.bank;
      const load=error(async e=>{
        const list=[...e.target.files];e.target.value='';if(!list.length)return;
        const id=typeof name==='function'?name():name;
        await loadBank(id,list,message=>{status.textContent=message;});
        for(const [kind,l] of Object.entries(layers))if(bankName(kind)===id){l.on.checked=true;l.last='Ready for the next matching note';}
        refresh();
      });
      files.onchange=folder.onchange=load;
      const row=element('div',undefined,{className:'v61-actions'});
      row.append(action('Load '+title+' folder',()=>folder.click()),action('Choose files',()=>files.click()),folder,files);parent.append(row);
    }
    function range(layer,key,label,min,max,step){
      const input=element('input',undefined,{type:'range',min,max,step,value:layer[key],className:'v-native-range'});
      const value=element('output',String(layer[key]));
      input.oninput=()=>{layer[key]=input.valueAsNumber;value.value=input.value;sync();};
      const row=labeled(label,input);row.append(value);return row;
    }
    function options(items,current,change){
      const select=element('select');
      for(const [v,title] of items)select.add(new Option(title,v));
      select.value=current;select.onchange=()=>change(select.value);return select;
    }
    for(const [kind,l] of Object.entries(layers)){
      const card=element('article',undefined,{className:'v61-layer',id:'v61-'+kind});
      l.on=element('input',undefined,{type:'checkbox',onchange:async()=>{if(l.on.checked)await enable().catch(e=>{status.textContent=e.message;l.on.checked=false;});sync();}});
      l.take=element('select',undefined,{ariaLabel:l.label+' sample'});
      l.synthetic=element('input',undefined,{type:'checkbox',onchange:()=>refresh()});
      l.solo=action('Solo',()=>{audio()?.stopPreview();solo=solo===kind?null:kind;sync();});
      l.meter=element('meter',undefined,{min:-60,max:0,value:-60,ariaLabel:l.label+' RMS'});
      l.level=element('output','−∞ dBFS');
      l.info=element('p','Generated audition available');
      l.played=element('p','No note played yet');
      l.active=element('p','Idle',{className:'v61-playing'});
      card.append(element('h4',l.label),labeled('Enable layer',l.on),
        range(l,'volume','Volume',0,1,.01),l.meter,l.level,l.solo,l.info,l.active,l.played);
      upload(card,l.label,bankName(kind));
      if(kind==='bells'){
        card.append(
          labeled('Recording version',options([['all','Either version'],['native','NATIVE'],['titan','TITAN']],l.variant,v=>{l.variant=v;refresh();})),
          range(l,'response','Musical responsiveness',0,1,.01),range(l,'density','Seconds between tolls',.2,12,.1),
          range(l,'decay','Tail retention',0,1,.01),range(l,'resonance','Resonance',0,1,.01));
      }else{
        card.append(range(l,'reinforce','Bass reinforcement',0,1,.01),range(l,'harmony','Complementary fifth',0,1,.01),
          labeled('Musical register',options([[12,'C0–B0'],[24,'C1–B1']],12,v=>{l.register=Number(v);})),
          range(l,'presence','Harmonic presence',0,1,.01));
      }
      card.append(labeled('Compare generated fallback',l.synthetic),l.take,action('Audition sample',async()=>{
        const engine=await enable(),sample=available(kind).find(s=>s.file===l.take.value);
        if(!sample)throw Error('No recording matches the selected version');
        engine.auditionSample(sample);
        l.played.textContent='Last played · Audition · '+sample.file+' · '+(engine.isRecording(sample)?'local recording':'generated fallback');
      }));
      layerFields.append(card);
      const lamp=element('output','Off');
      mini.append(action(l.label,()=>show(card)),lamp);
      l.lamp=lamp;
    }
    const other=element('details',undefined,{className:'v61-other'});
    other.append(element('summary','Original Bayan and other acoustic collections'));
    upload(other,'Original Bayan pitched samples',names.original);
    other.append(action('Load original Bayan long take',()=>host.legacyLibrary('foundation')),
      action('Load recovered Bayan instrument folder',()=>host.legacyLibrary('right')),
      action('Open existing Unified Library',()=>host.legacyLibrary('unified')));
    const originalInfo=element('p','Original Bayan pitched samples also supply compatible Atelier patches.');
    other.append(originalInfo);
    const custom=element('input',undefined,{type:'text',value:'Local',maxLength:64,ariaLabel:'Custom sample bank name'});
    other.append(labeled('Other bank name',custom));
    upload(other,'custom bank',()=>custom.value.trim());
    box.append(other);
    document.body.append(box);
    host.libraryMount.prepend(mini);
    function show(card){
      if(!box.open)box.show();
      card?.scrollIntoView({block:'nearest'});
      (card??box).querySelector('button')?.focus({preventScroll:true});
    }
    const opener=button('Acoustic library',()=>show());
    opener.className='v61-jump';
    host.libraryEntry.before(opener);

    function available(kind){
      const l=layers[kind],shared=audio(),name=bankName(kind);
      if(!shared)return [];
      const bank=(l.synthetic.checked?shared.fallbackBank(name):shared.bank(name))??[];
      if(kind!=='bells'||l.variant==='all'||l.synthetic.checked)return bank;
      return bank.filter(s=>variant(s.file)===l.variant);
    }
    function refresh(){
      for(const [kind,l] of Object.entries(layers)){
        const engine=audio();
        const local=engine?.banks.get(bankName(kind));
        const bank=engine?available(kind):[];
        const selected=l.take.value;l.take.replaceChildren();
        for(const s of bank)l.take.add(new Option(s.file+(kind==='bells'?' · native pitch':' · MIDI '+s.root),s.file));
        if(bank.some(s=>s.file===selected))l.take.value=selected;
        l.info.textContent=local?
          local.length+' local recordings decoded · '+bank.length+' eligible · '+(l.synthetic.checked?'fallback comparison':'real bank assigned'):
          'Generated fallback · load your '+l.label+' recordings';
        if(l.last){l.played.textContent='Last played · '+l.last;l.last=null;}
      }
      sync();
    }
    function attach(engine,mixer){
      if(kit)return;
      kit={};
      for(const [kind,l] of Object.entries(layers)){
        const dedicated=engine.context.createGain();dedicated.gain.value=0;dedicated.connect(mixer);
        const player=new window.ApexStudioAudio(engine.context,dedicated,{taps:()=>({}),listen:()=>{}},engine);
        const voice=make('e3-'+kind,'sample',{sound:'local',bank:bankName(kind),play:kind==='bells'?'natural':'hold',
          tuning:kind==='bells'?'native':'nearest',note:'follow',attack:kind==='bells'?.004:.07,
          release:.34,voices:kind==='bells'?5:8,amplitude:1});
        const filter=make('e3-tone','filter',{mode:'lowpass',cutoff:3300});
        const out=make('e3-return','output',{gain:.8});
        const patch=compile({...empty(),nodes:[voice,filter,out],links:[link(voice.id,filter.id,'audio'),link(filter.id,out.id,'audio')]},()=>false);
        player.reconcile(patch);
        kit[kind]={dedicated,player,voice,filter};
      }
      refresh();
    }
    function shadowed(kind){
      if(!panel.open)return false;
      const engine=audio();
      if(!engine)return false;
      return engine.mode==='patch'||engine.mode==='dry'||engine.solo||
        [...graph().nodes.values()].some(n=>!n.muted&&n.kind==='sample'&&n.params.bank===bankName(kind));
    }
    function audible(kind){
      return layers[kind].on.checked&&(solo?solo===kind:!shadowed(kind));
    }
    function sync(reapply=false){
      if(!kit)return;
      const engine=audio(),isolated=Boolean(solo);
      if(engine&&(engine.cockpitSolo!==isolated||reapply)){
        host.cockpitSolo(isolated);engine.cockpitSolo=isolated;engine.listen(engine.mode);
      }
      const drive=host.snapshot();
      for(const [kind,l] of Object.entries(layers)){
        const {player,dedicated,filter}=kit[kind];
        player.smooth(dedicated.gain,audible(kind)?l.volume:0,.022);
        filter.params.cutoff=kind==='bells'?760+l.resonance*8500:120+l.presence*850+Math.min(280,Math.max(0,drive.rpm-900)*.05);
        filter.params.q=kind==='bells'?.52+l.resonance*1.5:.64;
        player.update(player.graph,(n,k)=>n.params[k]);
        l.solo.textContent=solo===kind?'End solo':'Solo';
        l.solo.setAttribute('aria-pressed',String(solo===kind));
      }
    }
    function strike(kind,event,pitch){
      const l=layers[kind];
      if(!kit||!audible(kind))return false;
      const bank=available(kind),{player,voice}=kit[kind];
      if(!bank.length){l.last='No decoded take matches the selected recording version';return false;}
      const params={...voice.params};
      if(kind==='bells'){
        params.sampleFile=bank.find(s=>s.file===l.take.value)?.file??bank[0].file;
        params.tailScale=l.decay;params.useFallback=l.synthetic.checked;
      }else params.useFallback=l.synthetic.checked;
      const result=player.strike(voice,params,event.velocity,pitch,undefined,event.id);
      l.last=typeof result==='string'?result:result.body;
      return typeof result!=='string';
    }
    function note(e){
      if(!kit||e.confidence<.70)return;
      const bells=layers.bells,bass=layers.bass;
      if(!e.resumed&&e.lowest&&e.velocity>=.95-bells.response*.58&&e.position-bells.lastTime>=bells.density){
        if(strike('bells',e,e.note))bells.lastTime=e.position;
      }
      if(e.lowest){
        const root=bass.register+e.note%12;
        if(bass.reinforce>0)strike('bass',{...e,velocity:e.velocity*bass.reinforce},root);
        if(bass.harmony>0)strike('bass',{...e,velocity:e.velocity*bass.harmony*.65},bass.register+(e.note+7)%12);
      }
    }
    function paint(ts){
      if(document.hidden||ts-painted<140)return;painted=ts;
      const transport=host.music.snapshot();
      source.textContent=transport.score?(transport.name??'Score')+' · '+transport.pos.toFixed(1)+' / '+transport.score.duration.toFixed(1)+' s · '+(transport.playing?'Playing':'Ready'):'Load a score to drive the two layers.';
      if(other.open&&audio()){
        const bank=audio().bank(names.original);
        originalInfo.textContent=bank?.length?bank.length+' Original Bayan notes available to compatible patches':
          'Original Bayan pitched samples also supply compatible Atelier patches.';
      }
      for(const [kind,l] of Object.entries(layers)){
        const state=l.on.checked?(audio()?.banks.has(bankName(kind))?'Local bank':'Generated'):'Off';
        if(l.lamp.textContent!==state)l.lamp.value=state;
      }
      if(!kit)return;
      sync();
      for(const [kind,l] of Object.entries(layers)){
        const p=kit[kind].player,{rms,peak}=p.levels(),gain=kit[kind].dedicated.gain.value;
        const db=value=>20*Math.log10(Math.max(1e-8,value*gain));
        l.meter.value=Math.max(-60,db(rms));
        l.level.value=l.on.checked&&!audible(kind)&&shadowed(kind)?'Studio owns monitoring':gain<.003?'Muted':rms<.0001?'Silent':db(rms).toFixed(1)+' dBFS RMS · '+db(peak).toFixed(1)+' peak';
        const playing=[...p.active].flatMap(v=>v.sample?[v.sample.file]:[]);
        const state=gain>=.003&&playing.length?'Sounding · '+[...new Set(playing)].join(' / '):'Idle';
        if(l.active.textContent!==state)l.active.textContent=state;
        l.level.title=l.on.checked&&shadowed(kind)&&!solo?'Studio audition owns monitoring':'After cockpit layer volume';
        if(l.last){l.played.textContent='Last played · '+l.last;l.last=null;}
      }
    }
    panel.addEventListener('apex-listen-change',sync);panel.addEventListener('close',sync);
    return {attach,refresh,note,paint,sync,endSolo(){if(solo){solo=null;sync();}},owns:name=>Object.keys(layers).some(k=>bankName(k)===name&&audible(k)),open(){panel.close();show();},release:id=>Object.values(kit??{}).forEach(({player})=>player.releaseShared(id)),
      reset(){layers.bells.lastTime=-Infinity;for(const {player} of Object.values(kit??{}))player.releaseShared();},
      dispose(persisted){for(const {player,dedicated} of Object.values(kit??{})){if(persisted)player.silence();else{player.dispose();dedicated.disconnect();}}}};
  }
  window.ApexQuality={install,calibration,names};
})();
