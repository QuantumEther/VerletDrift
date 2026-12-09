(() => {
  'use strict';
  const {fields,types,ports,make,empty,compile,migrate,link,edgeID,demos,clamp}=window.ApexStudioModel;
  const element=(tag,text,properties={})=>Object.assign(document.createElement(tag),properties,text===undefined?{}:{textContent:text});
  const button=(text,action,id)=>element('button',text,{type:'button',onclick:action,...(id?{id}:{})});
  const choices=()=>element('select');
  const option=(select,value,text)=>select.add(new Option(text,value));
  const labeled=(label,control)=>{
    const node=element('label',label+' ');node.append(control);return node;
  };
  const fileInput=accept=>element('input',undefined,{type:'file',accept,hidden:true});
  const score=[[0,60,.86],[.36,67,.72],[.72,72,.85],[1.08,76,.68],[1.44,74,.74],[1.8,67,.64],[2.18,60,.8],[2.18,72,.61]]
    .map(([start,n,vel])=>({start,n,vel}));
  let eventCount=0;

  function install(host) {
    let graph=compile(empty(),host.stockExists),audio=null,opening=null,disposed=false;
    let gearEvent=null,redArmed=false,clutchArmed=false,lastAudio=-Infinity,lastUI=-Infinity;
    let phrase=score,timer=0,starting=false,noteCounter=0;
    const activity=new Map(),lastVoice=new Map();
    const panel=host.panel, ui={};
    const announce=message=>{ui.status.textContent=message;};
    const handle=action=>async e=>{try{await action(e);}catch(error){announce(error.message);}};
    function numeric(source,snap){
      const n=graph.nodes.get(source);
      if(!n)return host.stockValue(source);
      if(n.muted)return undefined;
      if(n.kind!=='map')return snap[n.kind];
      const p=n.params,edge=graph.modulation.get(n.id+':value');
      const v=edge&&!edge.muted?numeric(edge.source,snap):undefined;
      return host.map({fromLow:p.min,fromHigh:p.max,toLow:p.low,toHigh:p.high},Number.isFinite(v)?v:p.min);
    }
    function param(n,key,snap){
      const edge=graph.modulation.get(n.id+':'+key);
      const value=edge&&!edge.muted?numeric(edge.source,snap):undefined,f=fields[key];
      return Number.isFinite(value)?clamp(value,f.min,f.max):n.params[key];
    }
    function updateAudio(){
      const state=host.snapshot();
      audio?.update(graph,(n,key)=>param(n,key,state));
    }
    function replace(prepared){
      const previous=graph;
      graph=prepared;
      for(const id of lastVoice.keys())if(!graph.nodes.has(id)||previous.nodes.get(id)?.kind!==graph.nodes.get(id).kind)lastVoice.delete(id);
      audio?.reconcile(graph);
      updateAudio();
      if(ui.name)ui.name.textContent=graph.data.name;
    }
    function write(data){
      const prepared=compile(data,host.stockExists);
      host.history();replace(prepared);host.render();host.history();
    }
    function mutate(change){
      const next=structuredClone(graph.data);change(next);write(next);
    }
    function resetActivity(){activity.clear();lastVoice.clear();}
    async function enable(){
      if(disposed)throw Error('Audio engine is closed');
      if(!opening)opening=host.audio().then(({context,mixer})=>{
        if(disposed)throw Error('Audio engine is closed');
        audio??=new window.ApexStudioAudio(context,mixer);
        audio.reconcile(graph);updateAudio();
        ui.audio.textContent='Audio enabled';
        return audio;
      }).finally(()=>{opening=null;});
      return opening;
    }
    function reachesOutput(id){
      for(let cursor=id;cursor;cursor=graph.audioOutputs.get(cursor)){
        const node=graph.nodes.get(cursor);
        if(node?.muted)return false;
        if(node?.kind==='output')return true;
        const edge=graph.links.find(l=>l.source===cursor&&l.type==='audio');
        if(!edge||edge.muted)return false;
      }
      return false;
    }
    function strike(node,payload,source){
      const snap=host.snapshot();
      const p={...node.params};
      for(const key of types[node.kind].numeric)p[key]=param(node,key,snap);
      const result=!audio||audio.context.state!=='running'?'Enable audio to hear this event':
        node.muted?'Voice muted':
        !reachesOutput(node.id)?'Connect Audio out to an active Event audio output':
        audio.strike(node,p,payload.velocity??1,payload.note);
      const label=source?' / '+source:'';
      const note=payload.note!==undefined?' · MIDI '+payload.note:payload.gear?' · gear '+payload.gear:'';
      const message=typeof result==='string'?result:result.body+' · excitation '+p.intensity.toFixed(2)+' · pitch '+p.pitch.toFixed(1)+' st · attack '+p.attack.toFixed(3)+' s · decay '+p.decay.toFixed(2)+' s';
      const entry=(label?source:'Audition')+note+' → '+types[node.kind].label+' · '+message;
      lastVoice.set(node.id,entry);
      announce(entry);
      ui.status.dataset.event=String(++eventCount);
      return typeof result!=='string';
    }
    function emit(kind,payload={},origin){
      const seen=new Set(),now=performance.now();
      for(const route of graph.routes.get(kind)??[]){
        if(route.muted||(origin&&route.source!==origin)||graph.nodes.get(route.source).muted)continue;
        activity.set(route.id,now+260);
        if(seen.has(route.target))continue;
        seen.add(route.target);
        strike(graph.nodes.get(route.target),payload,types[kind].label);
      }
      if(!seen.size&&origin)announce('Connect the event output to a Trigger input');
    }
    function halt(){
      clearTimeout(timer);timer=0;
      ui.phrase.textContent='Play MIDI phrase';
    }
    function play(){
      halt();let index=0;
      const start=performance.now();
      ui.phrase.textContent='Stop MIDI phrase';
      const tick=()=>{
        const time=(performance.now()-start)/1000;
        let budget=16;
        while(budget--&&index<phrase.length&&phrase[index].start<=time+.001){
          const n=phrase[index++];
          emit('midi',{note:n.n,velocity:n.vel});
        }
        if(index===phrase.length){halt();return;}
        timer=setTimeout(tick,Math.max(4,(phrase[index].start-time)*1000));
      };
      tick();
    }

    function field(n,key){
      const p=n.params, spec=fields[key];
      const enumValues=types[n.kind].enums?.[key];
      let input,label;
      if(spec){
        label=spec.label;
        if((types[n.kind].numeric??[]).includes(key))label+=' · '+(spec.live?'Live':'At strike');
        input=element('input',undefined,{type:'number',min:spec.min,max:spec.max,step:'any',value:p[key]});
      }else if(enumValues){
        label=key==='sound'?'Instrument':'MIDI pitch';
        input=choices();
        for(const [value,text] of Object.entries(enumValues))option(input,value,text);
        input.value=p[key];
      }else{
        label='Local bank name';input=element('input',undefined,{value:p[key],maxlength:64});
      }
      input.onchange=handle(()=>{
        const value=spec?input.valueAsNumber:input.value.trim();
        try{mutate(data=>{data.nodes.find(x=>x.id===n.id).params[key]=value;});}
        catch(error){input.value=graph.nodes.get(n.id).params[key];throw error;}
      });
      return labeled(label,input);
    }

    function inspect(id,route,container){
      if(route&&graph.links.some(e=>e.id===route.id)){
        container.append(element('p',label(route.source)+' → '+label(route.target)+' · '+route.type),
          button('Remove cable',()=>mutate(data=>{data.links=data.links.filter(r=>edgeID(r)!==route.id);})),
          button(route.muted?'Unmute cable':'Mute cable',()=>mutate(data=>{
            data.links.find(r=>edgeID(r)===route.id).muted=!route.muted;
          })));
        return true;
      }
      const n=graph.nodes.get(id);
      if(!n){
        if(!id&&!route&&graph.links.length){
          const rows=element('div',undefined,{className:'studio-route-list'});
          for(const edge of graph.links){
            const action=button(label(edge.source)+' → '+label(edge.target),()=>host.inspectCable(edge));
            action.title=edge.type+' · '+edge.port;
            action.dataset.studioType=edge.type;
            rows.append(action);
          }
          container.append(rows);
          return !host.hasStockRoutes();
        }
        return false;
      }
      const fields=element('div',undefined,{className:'studio-fields'});
      for(const key of Object.keys(n.params))fields.append(field(n,key));
      const paragraph=element('p',lastVoice.get(id)??(types[n.kind].event?'No trigger received yet. Audition from the node or connect an event.':types[n.kind].group));
      paragraph.dataset.studioLast=id;
      container.append(paragraph,fields);
      return true;
    }

    const label=id=>graph.nodes.has(id)?types[graph.nodes.get(id).kind].label:host.stockLabel(id);
    function action(n) {
      if(n.kind==='manual')return button('Fire event',handle(async()=>{await enable();emit('manual',{},n.id);}));
      if(n.kind==='midi')return button('Play note',handle(async()=>{await enable();const pitches=[60,64,67,72];emit('midi',{note:pitches[noteCounter++%4],velocity:.85},n.id);}));
      if(types[n.kind].event)return button('Audition',handle(async()=>{
        await enable();
        const current=graph.nodes.get(n.id);
        if(current)strike(current,{note:60},null);
      }));
      return null;
    }

    function cardValue(id){
      const n=graph.nodes.get(id),t=types[n.kind];
      if(t.out==='control'){
        const value=numeric(id,host.snapshot());
        return Number.isFinite(value)?value.toLocaleString('en',{maximumFractionDigits:2})+(t.unit?' '+t.unit:''):'Muted';
      }
      if(t.event){
        if(n.muted)return 'Muted';
        if(n.kind==='sample'&&n.params.sound==='local'&&!audio?.banks.has(n.params.bank))return 'Missing bank · '+n.params.bank;
        if(!reachesOutput(id))return 'Audio output disconnected';
        const voices=audio?[...audio.active].filter(v=>v.id===id).length:0;
        return voices?voices+' sounding':lastVoice.has(id)?'Ready · last event in Inspector':'Ready · waiting for event';
      }
      return n.muted?'Muted':t.out==='event'?'Event source':n.kind==='output'?'To APEX master':'Audio stream';
    }

    function socketValue(id,key){
      const n=graph.nodes.get(id),edge=graph.modulation.get(id+':'+key);
      if(!edge||edge.muted)return '';
      const snapshot=host.snapshot(), value=key==='value'?numeric(edge.source,snapshot):param(n,key,snapshot);
      return Number.isFinite(value)?value.toLocaleString('en',{maximumFractionDigits:2}):'—';
    }

    function paint(){
      if(!panel.open)return;
      const snap=host.snapshot(),now=performance.now();
      ui.live.textContent=Math.round(snap.rpm)+' RPM · '+(snap.gear||'N')+' · '+(audio?.active.size??0)+' voices';
      ui.meter.value=audio?.peak()??0;
      ui.drive.textContent=starting?'Loading fixture…':snap.mode==='off'?'Start fixture engine':'Stop engine';
      ui.extra.checked=snap.extended;
      ui.assist.checked=snap.assist;
      const current=panel.querySelector('[data-studio-last]');
      if(current&&lastVoice.has(current.dataset.studioLast))current.textContent=lastVoice.get(current.dataset.studioLast);
      for(const line of panel.querySelectorAll('[data-studio-event]')){
        const hot=(activity.get(line.dataset.studioEvent)??0)>now;
        line.classList.toggle('studio-triggered',hot);
      }
      for(const [id,until] of activity)if(until<now)activity.delete(id);
    }

    function startTools(){
      const tools=element('section',undefined,{className:'studio-tools'});
      const row=()=>{const line=element('div',undefined,{className:'studio-toolbar'});tools.append(line);return line;};
      const top=row();
      ui.name=element('strong',graph.data.name,{id:'studioPatchName'});
      const demoList=choices();demoList.id='studioDemos';
      demos.forEach((d,i)=>option(demoList,i,d.patch.name));
      ui.guide=element('p',demos[0].tip,{id:'studioGuide'});
      demoList.onchange=()=>{ui.guide.textContent='Selected: '+demos[demoList.value].patch.name+'. Press Load demo to replace the acoustic graph.';};
      const loadDemo=button('Load demo',handle(()=>{
        halt();resetActivity();write(demos[demoList.value].patch);
        ui.guide.textContent=demos[demoList.value].tip;
        announce('Loaded '+graph.data.name);
        host.fit();
      }),'studioLoadDemo');
      const save=button('Export composition',()=>{
        const url=URL.createObjectURL(new Blob([JSON.stringify(host.preset(),null,2)+'\n'],{type:'application/json'}));
        element('a',undefined,{download:'apex-composition.json',href:url}).click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      },'studioExport');
      const file=fileInput('.json');file.id='studioImportFile';
      file.onchange=handle(async()=>{
        const chosen=file.files[0];file.value='';
        if(!chosen)return;
        if(chosen.size>1024*1024)throw Error('Composition exceeds 1 MiB');
        const data=JSON.parse(await chosen.text());
        if(data.schema_version===1)host.importPreset(data,chosen.name);
        else write(data.version===1?migrate(data):data);
        halt();resetActivity();announce('Loaded '+graph.data.name);
        host.fit();
      });
      top.append(ui.name,labeled('Demo',demoList),loadDemo,save,button('Import patch',()=>file.click()),file,
        button('Clear acoustic graph',handle(()=>{write(empty());halt();})));
      const playRow=row();
      ui.audio=button('Enable audio',handle(async()=>{await enable();announce('Audio ready. Audition a voice or send an event.');}),'studioAudio');
      ui.drive=button('Start fixture engine',handle(async()=>{
        if(starting)return;
        if(host.snapshot().mode!=='off'){host.stop();return;}
        starting=true;ui.drive.disabled=true;
        try{await enable();await host.drive();}
        finally{starting=false;ui.drive.disabled=false;}
      }),'studioDrive');
      const throttle=button('Hold throttle',null,'e4Throttle'),clutch=button('Hold clutch',null,'e4Clutch');
      ui.extra=element('input',undefined,{type:'checkbox',onchange:()=>host.extended(ui.extra.checked)});
      ui.assist=element('input',undefined,{type:'checkbox',onchange:()=>host.assist(ui.assist.checked)});
      ui.live=element('output','0 RPM · N · 0 voices',{id:'studioLive'});
      ui.meter=element('meter',undefined,{id:'studioMeter',min:0,max:.3,value:0,title:'Peak from Event audio outputs'});
      playRow.append(ui.audio,ui.drive,button('N',()=>host.gear(0),'studioNeutral'),
        button('Gear +',()=>host.shift(1),'studioGear'),throttle,clutch,labeled('Extended rev',ui.extra),labeled('Assisted clutch',ui.assist),ui.live,ui.meter,
        button('Stop tails',()=>{halt();audio?.silence();announce('Acoustic voices cleared');},'studioSilence'));
      const assets=row();
      ui.phrase=button('Play MIDI phrase',handle(async()=>{if(timer){halt();return;}await enable();if(!timer)play();}),'studioPhrase');
      const midi=fileInput('.mid,.midi,.rmi,.kar');midi.id='studioMIDI';
      midi.onchange=handle(async()=>{
        const input=midi.files[0];midi.value='';
        if(!input)return;
        if(input.size>1024*1024)throw Error('MIDI file exceeds 1 MiB');
        const {notes}=host.parseMIDI(await input.arrayBuffer());
        if(notes.length>4096)throw Error('MIDI file exceeds 4,096 notes');
        halt();phrase=notes.map(n=>({...n,vel:n.vel/127}));announce(input.name+' · '+notes.length+' notes ready');
      });
      const dim=element('input',undefined,{type:'checkbox',checked:true,onchange:()=>{panel.dataset.dim=String(dim.checked);}});
      panel.dataset.dim='true';
      assets.append(ui.phrase,button('Load MIDI',()=>midi.click()),midi,library(), labeled('Dim unrelated cables',dim),
        button('Auto layout',()=>mutate(data=>{data.positions={};})));
      const guide=element('details',undefined,{className:'studio-guide'});
      guide.append(element('summary','How to patch'),
        element('p','Audition a voice first. Use Add to find z1 controls, math and acoustic nodes. Click or drag from an output to a compatible input. Select a cable to remove it. Middle-drag to pan and Alt-drag a node title to move it. Use Fit, Zoom and the Patch shortcuts menu to navigate.'),
        element('p','Control cables are dotted with round sockets. Event cables are dashed with diamond sockets. Audio cables are solid with square sockets. Excitation, attack, decay and strike pitch latch at the event. Amplitude, bend, filter and pan remain live.'));
      ui.status=element('p','Enable audio or audition a node to begin.',{id:'studioStatus'});ui.status.setAttribute('role','status');
      tools.append(ui.guide,ui.status,guide);
      panel.querySelector('header').after(tools);
      host.bindHeld('e4Throttle',host.throttle);
      host.bindHeld('e4Clutch',host.clutch);
    }

    function library(){
      const box=element('details',undefined,{className:'studio-library'});
      const name=element('input',undefined,{id:'studioBankName',value:'Local',maxLength:64, size:10});
      const files=fileInput('audio/*');files.multiple=true;files.id='studioBankFiles';
      const folder=fileInput('audio/*');folder.setAttribute('webkitdirectory','');folder.multiple=true;
      const entries=element('div',undefined,{className:'studio-bank-list'});
      const bankList=element('select');
      function show(){
        entries.replaceChildren();
        const bank=audio?.banks.get(bankList.value);
        if(!bank)return;
        for(const s of bank){
          const root=element('input',undefined,{type:'number',min:0,max:127,step:1,value:s.root,
            onchange:()=>{s.root=Number.isInteger(root.valueAsNumber)?clamp(root.valueAsNumber,0,127):s.root;root.value=s.root;}});
          entries.append(labeled(s.file+' · MIDI root',root));
        }
      }
      bankList.onchange=show;
      const load=handle(async e=>{
        const list=[...e.target.files];e.target.value='';
        if(!list.length)return;
        const id=name.value.trim();
        if(!id)throw Error('Enter a bank name');
        const engine=await enable();
        announce('Decoding '+id+' locally…');
        const bank=await engine.loadBank(id,list);
        bankList.replaceChildren();for(const key of engine.banks.keys())option(bankList,key,key);
        bankList.value=id;show();announce(id+' · '+bank.length+' samples available');
      });
      files.onchange=folder.onchange=load;
      box.append(element('summary','Sample banks'),
        labeled('Bank name',name),button('Choose files',()=>files.click()),button('Choose folder',()=>folder.click()),files,folder,
        labeled('Bank',bankList),button('Unload bank',()=>{
          if(!audio?.banks.delete(bankList.value))return;
          bankList.selectedOptions[0]?.remove();show();announce('Bank unloaded. Existing tails can finish.');
        }),entries,element('small','Names such as C4.wav assign a MIDI root. Root corrections and recordings stay in this browser session.'));
      return box;
    }

    startTools();
    replace(compile(demos[0].patch,host.stockExists));
    return {
      data:()=>graph.data,
      prepare:(data,exists=host.stockExists)=>compile(data??empty(),exists),
      restore:replace,
      trim(nextStock){
        const exists=id=>host.stockExists(id,nextStock);
        if(!graph.data.links.some(l=>!graph.nodes.has(l.source)&&!exists(l.source)))return;
        const data={...graph.data,links:graph.data.links.filter(l=>graph.nodes.has(l.source)||exists(l.source))};
        replace(compile(data,exists));
      },
      nodes:()=>graph.nodes,links:()=>graph.links,
      ports:id=>graph.nodes.has(id)?ports(graph.nodes.get(id).kind):null,
      position:id=>graph.data.positions[id]??[0,0],
      collapsed:id=>graph.data.collapsed.includes(id),
      label:id=>graph.nodes.has(id)?types[graph.nodes.get(id).kind].label:null,
      output:id=>graph.nodes.has(id)?types[graph.nodes.get(id).kind].out:'control',
      isCustom:(a,b)=>graph.nodes.has(a)||graph.nodes.has(b),
      catalog:()=>Object.entries(types).map(([id,t])=>({id,label:t.label,type:t.group})),
      add(kind){
        let i=1;
        while(graph.nodes.has('e3-'+kind+i))i++;
        const id='e3-'+kind+i;
        mutate(data=>data.nodes.push(make(id,kind)));
        return id;
      },
      portError(source,target,port){
        if(!source)return 'Choose an output first';
        try{compile({...graph.data,links:[...graph.data.links,link(source,target,port)]},host.stockExists);return '';}
        catch(error){return error.message;}
      },
      insertable(id){return ['gain','mixer','lowpass','highpass','panner','map'].includes(graph.nodes.get(id)?.kind);},
      insert(id,route){
        const n=graph.nodes.get(id);
        if(!n||!route.type||!this.insertable(id))return false;
        const type=n.kind==='map'?'control':'audio',port=n.kind==='map'?'value':'audio';
        if(route.type!==type||id===route.source||id===route.target||
          graph.links.some(e=>e.target===id&&e.port===port||e.source===id&&e.type===type)){
          announce('Insert an unused processor of the same signal type');return true;
        }
        try{
          mutate(data=>{
            data.links=data.links.filter(e=>edgeID(e)!==route.id);
            data.links.push(link(route.source,id,port),{...link(id,route.target,route.port),muted:route.muted});
          });
          announce('Inserted '+types[n.kind].label);
        }catch(error){announce(error.message);}
        return true;
      },
      cut(ids){
        if(!graph.links.some(r=>ids.has(r.id)))return false;
        mutate(data=>{data.links=data.links.filter(e=>!ids.has(edgeID(e)));});
        return true;
      },
      connect(source,target,port){
        const existing=graph.links.find(e=>e.source===source&&e.target===target&&e.port===port);
        if(existing)return existing;
        const error=this.portError(source,target,port);
        if(error)throw Error(error);
        mutate(data=>data.links.push(link(source,target,port)));
        return graph.links.at(-1);
      },
      edit(action,ids,route){
        const selected=new Set(ids);
        const picked=graph.links.find(r=>r.id===route);
        const nodes=graph.data.nodes.filter(n=>selected.has(n.id));
        if(!picked&&!nodes.length)return false;
        mutate(data=>{
          if(action==='delete'){
            data.nodes=data.nodes.filter(n=>!selected.has(n.id));
            data.links=data.links.filter(l=>edgeID(l)!==route&&!selected.has(l.source)&&!selected.has(l.target));
            for(const id of selected)delete data.positions[id];
          }else if(action==='mute'){
            if(picked)data.links.find(r=>edgeID(r)===route).muted=!picked.muted;
            else for(const n of data.nodes.filter(n=>selected.has(n.id)))n.muted=!n.muted;
          }else if(action==='duplicate'){
            const copies=new Map();
            for(const n of nodes){
              let i=1;
              while(data.nodes.some(x=>x.id==='e3-'+n.kind+i))i++;
              const id='e3-'+n.kind+i;
              copies.set(n.id,id);
              data.nodes.push({...n,id});
            }
            data.links.push(...data.links.filter(r=>copies.has(r.target)&&copies.has(r.source))
              .map(r=>({...r,source:copies.get(r.source),target:copies.get(r.target)})));
          }
        });
        return true;
      },
      move(id,x,y){mutate(data=>{data.positions[id]=[clamp(x,-2000,2000),clamp(y,-2000,2000)];});},
      collapse(id){mutate(data=>{data.collapsed=data.collapsed.includes(id)?data.collapsed.filter(k=>k!==id):[...data.collapsed,id];});},
      inspect,cardValue,socketValue,action,paint,
      engaged(gear){gearEvent={gear};},
      frame(ts){
        const state=host.snapshot();
        if(state.running){
          if(gearEvent)emit('gear',gearEvent);
          if(state.rpm<state.redline-120)redArmed=true;
          if(redArmed&&state.rpm>=state.redline){redArmed=false;emit('redline');}
          if(state.clutch<.22)clutchArmed=true;
          if(clutchArmed&&state.clutch>=.70){clutchArmed=false;emit('clutch');}
        }else{redArmed=false;clutchArmed=false;}
        gearEvent=null;
        if(audio&&ts-lastAudio>=32){lastAudio=ts;updateAudio();}
        if(ts-lastUI>=85){lastUI=ts;paint();}
      },
      dispose(persisted){
        halt();audio?.silence();
        if(!persisted){disposed=true;audio?.dispose();audio=null;}
      }
    };
  }
  window.ApexStudio={install};
})();
