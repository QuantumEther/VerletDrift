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
  const presetBanks=['Workshop',...(window.ApexShowcase?.builtInBanks??[])];
  const hasGeneratedBank=name=>presetBanks.includes(name);
  let eventCount=0;

  function install(host) {
    let graph=compile(empty(),host.stockExists),audio=null,opening=null,disposed=false;
    let gearEvent=null,redArmed=false,clutchArmed=false,lastAudio=-Infinity,lastUI=-Infinity;
    let phrase=score,timer=0,starting=false,noteCounter=0;
    const lastVoice=new Map();
    const panel=host.panel, ui={};let desk,macroPreview=null,quality;const events=new Map(),lastToll=new Map();
    const announce=message=>{ui.status.textContent=message;};
    const handle=action=>async e=>{try{await action(e);}catch(error){announce(error.message);}};
    let applicationPreview=null;
    const manual=(n,key)=>{
      const preview=applicationPreview??macroPreview;
      return preview?.id===n.id&&preview.key===key?preview.value:n.params[key];
    };
    function previewMacro(id,key,value){
      macroPreview=Number.isFinite(value)?{id,key,value}:null;
      updateAudio();
    }
    function edgeValue(edge,snap){
      const value=edge&&!edge.muted?numeric(edge.source,snap):undefined;
      return edge?.scale===undefined?value:window.ApexQuantities.apply(value,edge.scale);
    }
    function authorLink(source,target,port,referenceUnit){
      const origin=graph.nodes.get(source);
      const from=origin?window.ApexQuantities.studioPort(window.ApexStudioModel,origin):host.stockExists.quantity(source);
      const to=window.ApexQuantities.studioPort(window.ApexStudioModel,graph.nodes.get(target),port);
      const binding=window.ApexQuantities.author(from,to,referenceUnit);
      return {...link(source,target,port),...(binding?{binding}:{})};
    }
    function foundationValue(node,snap){
      const values={};
      for(const key of Object.keys(node.foundation.inputs)){
        const edge=graph.modulation.get(node.id+':'+key);
        if(edge&&!edge.muted)values[key]=edgeValue(edge,snap);
      }
      return node.foundation.run(values);
    }
    function collectionValue(node,snap){
      const values=node.collectionScratch,plan=node.collectionPlan,cache=node.collectionCache;
      if(cache.snapshot===snap)return cache.result;
      for(const key of plan.keys){
        const edge=graph.modulation.get(node.id+':'+key);
        if(edge&&!edge.muted)values[key]=edgeValue(edge,snap);
        else delete values[key];
      }
      const result=plan.run(values);
      cache.snapshot=snap;cache.result=result;
      return result;
    }
    const pureControls=new Set(['rpm','torque','load','throttle','speed','foundation','map','curve','magnitude','editableTable','collection','collectionValue']);
    let preparedEnabled=false,capturePerformance=false,activeControlPass=null;
    const controlMemo=new Map();
    function prepareControlReads(candidate){
      const safe=new Map(),sources=new Map();
      for(const edge of candidate.links){
        if(edge.muted||!['control','collection'].includes(edge.type))continue;
        if(!sources.has(edge.target))sources.set(edge.target,[]);
        sources.get(edge.target).push(edge.source);
      }
      function pure(id){
        if(safe.has(id))return safe.get(id);
        const node=candidate.nodes.get(id);
        if(!node||!pureControls.has(node.kind)){safe.set(id,false);return false;}
        const result=(sources.get(id)??[]).every(pure);
        safe.set(id,result);
        return result;
      }
      for(const id of candidate.nodes.keys())pure(id);
      return safe;
    }
    let pureReads=prepareControlReads(graph);
    const controlStats={passes:0,reads:0,hits:0,totalMs:0,maxMs:0,prepareMs:0};
    const controlCost=new Map();
    function controlPass(usePlan,profile,run){
      if(activeControlPass||(!usePlan&&!profile))return run();
      activeControlPass={usePlan,profile};
      const start=profile?performance.now():0;
      try{return run();}
      finally{
        if(profile){
          const elapsed=performance.now()-start;
          controlStats.passes++;
          controlStats.totalMs+=elapsed;
          controlStats.maxMs=Math.max(controlStats.maxMs,elapsed);
        }
        activeControlPass=null;
        controlMemo.clear();
      }
    }
    function numeric(source,snap){
      const pass=activeControlPass;
      if(!pass)return numericUncached(source,snap);
      if(pass.profile)controlStats.reads++;
      const cache=pass.usePlan&&pureReads.get(source);
      if(cache&&controlMemo.has(source)){
        if(pass.profile)controlStats.hits++;
        return controlMemo.get(source);
      }
      // Aggregate optional profiler costs; recursive reads make parent timings inclusive.
      const start=pass.profile?performance.now():0;
      const value=numericUncached(source,snap);
      if(cache)controlMemo.set(source,value);
      if(pass.profile&&graph.nodes.has(source)){
        let row=controlCost.get(source);
        if(!row){row={id:source,calls:0,inclusiveMs:0};controlCost.set(source,row);}
        row.calls++;
        row.inclusiveMs+=performance.now()-start;
      }
      return value;
    }
    function numericUncached(source,snap){
      const n=graph.nodes.get(source);
      if(!n)return host.stockValue(source);
      if(n.muted)return undefined;
      if(window.ApexCollections.isKind(n.kind))return collectionValue(n,snap);
      if(n.kind==='foundation')return foundationValue(n,snap).value;
      if(n.kind==='magnitude'){
        const value=edgeValue(graph.modulation.get(n.id+':value'),snap);
        return Number.isFinite(value)?value:undefined;
      }
      if(n.kind==='lfo')return .5-.5*Math.cos(2*Math.PI*(audio?.context.currentTime??0)*manual(n,'frequency'));
      if(!['map','curve'].includes(n.kind))return snap[n.kind];
      const p=macroPreview?.id===n.id?{...n.params,[macroPreview.key]:macroPreview.value}:n.params;
      const edge=graph.modulation.get(n.id+':value');
      const v=edgeValue(edge,snap);
      if(n.kind==='curve')return window.ApexStudioModel.curve(p,Number.isFinite(v)?v:p.min);
      return host.map({fromLow:p.min,fromHigh:p.max,toLow:p.low,toHigh:p.high},Number.isFinite(v)?v:p.min);
    }
    function param(n,key,snap){
      const edge=graph.modulation.get(n.id+':'+key);
      const value=edgeValue(edge,snap),f=fields[key];
      return Number.isFinite(value)?clamp(value,f.min,f.max):manual(n,key);
    }
    function updateAudio(){
      const state=host.snapshot();
      if(audio)controlPass(preparedEnabled,capturePerformance,()=>audio.update(graph,(n,key)=>param(n,key,state)));
    }
    function replace(prepared){
      const previous=graph;
      const start=capturePerformance?performance.now():0;
      const nextPure=prepareControlReads(prepared);
      if(capturePerformance)controlStats.prepareMs=performance.now()-start;
      pureReads=nextPure;
      for(const id of controlCost.keys())if(!prepared.nodes.has(id))controlCost.delete(id);
      graph=prepared;quality?.sync();lastToll.clear();macroPreview=applicationPreview=null;phrase=graph.data.score??score;desk?.changed();
      for(const id of events.keys())if(!graph.links.some(l=>l.id===id))events.delete(id);
      for(const id of lastVoice.keys())if(!graph.nodes.has(id)||previous.nodes.get(id)?.kind!==graph.nodes.get(id).kind)lastVoice.delete(id);
      audio?.reconcile(graph);
      updateAudio();
      if(ui.name)ui.name.textContent=graph.data.name;ui.refreshBanks?.();ui.syncWorkspace?.();
    }
    function write(data){
      const saved=structuredClone(data);saved.banks??=[];
      if(audio)for(const n of saved.nodes??[]){
        const keys=n.kind==='body'?[window.ApexBodies.bodies[n.params.body][1],window.ApexBodies.bodies[n.params.body][2],...(n.params.body==='left'?['Original Bayan']:[])]:
          n.kind==='sample'&&n.params.sound==='local'?[n.params.bank]:[];
        for(const name of keys){
          const entries=audio.banks.get(name);
          if(name!=='Workshop'&&entries&&!saved.banks.some(b=>b.name===name))
            saved.banks.push({name,entries:entries.map(({file,root,verifiedRoot})=>({file,root,...(verifiedRoot?{verifiedRoot:true}:{})}))});
        }
      }
      const prepared=compile(saved,host.stockExists);
      if(graph.data.name!==prepared.data.name)audio?.silence();
      host.history();replace(prepared);host.render();host.history();
    }
    function mutate(change){
      const next=structuredClone(graph.data);change(next);write(next);
    }
    function connectionDraft(source,target,port,moveId,referenceUnit){
      const destination=graph.nodes.get(target);
      const socket=destination&&ports(destination).find(p=>p.key===port);
      if(!socket)throw Error('Choose a compatible input');
      const old=moveId&&graph.data.links.find(l=>edgeID(l)===moveId);
      if(moveId&&!old)throw Error('The cable is no longer available');
      const id=edgeID({source,target,port});
      const same=graph.links.find(edge=>edge.id===id);
      if(same&&moveId&&id!==moveId)throw Error('Cable is already connected');
      if(same&&referenceUnit===undefined)return {same};
      const remaining=graph.data.links.filter(l=>edgeID(l)!==moveId&&(socket.many||l.target!==target||l.port!==port));
      const cable={...authorLink(source,target,port,referenceUnit??old?.binding?.referenceUnit),...(old?{muted:old.muted,level:old.level}:{})};
      return {id,data:{...graph.data,links:[...remaining,cable]}};
    }
    function resetActivity(){events.clear();lastVoice.clear();}
    async function enable(){
      if(disposed)throw Error('Audio engine is closed');
      if(!opening)opening=host.audio().then(({context,mixer})=>{
        if(disposed)throw Error('Audio engine is closed');
        audio??=new window.ApexStudioAudio(context,mixer,host);
        quality.attach(audio,mixer);
        audio.reconcile(graph);audio.listen(desk?.mode()??'original');updateAudio();
        ui.audio.textContent='Audio enabled';
        return audio;
      }).finally(()=>{opening=null;});
      return opening;
    }
    function reachesOutput(id){
      const seen=new Set();
      function walk(id){
        if(seen.has(id)||graph.nodes.get(id)?.muted)return false;
        seen.add(id);
        return graph.nodes.get(id)?.kind==='output'||graph.links.some(e=>e.source===id&&e.type==='audio'&&!e.muted&&e.level>0&&walk(e.target));
      }
      return walk(id);
    }
    function strike(node,payload,source){
      const snap=host.snapshot();
      const p={...node.params};
      if(node.kind==='sample'&&p.sound==='local'&&ui.generated?.checked&&hasGeneratedBank(p.bank)){
        p.useFallback=true;p.sampleFile='';
      }
      if(!panel.open&&node.kind==='sample'&&quality?.owns(p.bank))return false;
      for(const key of types[node.kind].numeric)p[key]=param(node,key,snap);
      const result=!audio||audio.context.state!=='running'?'Enable audio to hear this event':
        node.muted?'Voice muted':
        !reachesOutput(node.id)?'Connect Audio out to an active Patch output':
        audio.strike(node,p,payload.velocity??1,payload.note,payload.duration,payload.id,payload.resumed?'resume':source===types.manual.label||!source?'manual':source);
      const label=source?' / '+source:'';
      const note=payload.note!==undefined?' · MIDI '+payload.note:payload.gear?' · gear '+payload.gear:'';
      const message=typeof result==='string'?result:node.kind==='body'?result.body:result.body+' · excitation '+p.intensity.toFixed(2)+' · pitch '+p.pitch.toFixed(1)+' st · attack '+p.attack.toFixed(3)+' s · decay '+p.decay.toFixed(2)+' s';
      const entry='Last event · '+(label?source:'Audition')+note+' → '+types[node.kind].label+' · '+message;
      lastVoice.set(node.id,entry);
      announce(entry);
      ui.status.dataset.event=String(++eventCount);
      return typeof result!=='string';
    }
    const shared=new window.ApexMusic.ScoreEvents(
      event=>{emit('midi',event);quality?.note(event);},
      id=>{audio?.releaseShared(id);quality?.release(id);},
      ()=>{audio?.releaseShared();audio?.stopPreview();quality?.reset();lastToll.clear();}
    );
    function emit(kind,payload={},origin){
      const seen=new Set(),interpretations=new Map(),now=performance.now();
      for(const route of graph.routes.get(kind)??[]){
        if(route.muted||(origin&&route.source!==origin)||graph.nodes.get(route.source).muted)continue;
        const source=graph.nodes.get(route.source);
        if(!interpretations.has(source.id))interpretations.set(source.id,kind==='midi'?window.ApexMusic.interpret(source,payload,lastToll.get(source.id)??-Infinity):payload);
        const transformed=interpretations.get(source.id);
        if(!transformed)continue;
        const target=graph.nodes.get(route.target);
        if(transformed.resumed&&(target.kind!=='body'&&(target.kind!=='sample'||target.params.play!=='hold')))continue;
        const dispatched={id:route.id,kind,count:(events.get(route.id)?.count??0)+1,payload:transformed,time:now,accepted:false};
        const identity=route.target+':'+(transformed.note??'');
        if(!seen.has(identity)){
          seen.add(identity);
          dispatched.accepted=strike(target,transformed,types[kind].label);
          if(dispatched.accepted&&transformed.stamp!==undefined)lastToll.set(source.id,transformed.stamp);
        }
        events.set(route.id,dispatched);
        panel.dispatchEvent(new CustomEvent('apex-signal-event',{detail:dispatched}));
      }
      if(!seen.size&&origin)announce('Connect the event output to a Trigger input');
    }
    function halt(release=true){
      if(release)audio?.release(undefined,true);
      clearTimeout(timer);timer=0;
      ui.phrase.textContent='Play MIDI phrase';
    }
    function play(){
      halt();lastToll.clear();let index=0;
      const start=performance.now();
      ui.phrase.textContent='Stop MIDI phrase';
      const tick=()=>{
        const time=(performance.now()-start)/1000;
        let budget=16;
        while(budget--&&index<phrase.length&&phrase[index].start<=time+.001){
          const current=index,n=phrase[index++];
          emit('midi',{lowest:window.ApexMusic.lowest(phrase,current),source:'phrase',position:n.start,note:n.n,velocity:n.vel,duration:Number.isFinite(n.end)?n.end-n.start:.32});
        }
        if(index===phrase.length){halt(false);return;}
        timer=setTimeout(tick,Math.max(4,(phrase[index].start-time)*1000));
      };
      tick();
    }

    function field(n,key){
      const p=n.params, spec=fields[key];
      const enumValues=types[n.kind].enums?.[key];
      const choicesBank=key==='sampleFile'&&audio?(n.kind==='body'?window.ApexBodies.resources(audio,p.body):audio.bank(p.bank)):null;
      let input,label;
      if(spec){
        label=spec.label;
        if((types[n.kind].numeric??[]).includes(key))label+=' · '+(spec.live?'Live':'At strike');
        input=element('input',undefined,{type:'number',min:spec.min,max:spec.max,step:'any',value:p[key]});
      }else if(enumValues){
        label=({referenceUnit:'Reference unit',source:'Input source',interpretation:'Musical role',sound:'Instrument',note:'MIDI pitch',mode:'Filter mode',play:'Playback',loop:'Looping',tuning:'Tuning',interpolation:'Interpolation',outside:'Outside range'})[key]??key;
        input=choices();
        for(const [value,text] of Object.entries(enumValues))option(input,value,text);
        input.value=p[key];
      }else if(key==='sampleFile'&&choicesBank?.length){
        label='Sample design';input=choices();
        option(input,'',n.kind==='body'?'Automatic · register or modal match':'Nearest assigned root');
        for(const sample of choicesBank)option(input,sample.file,sample.file);
        if(p.sampleFile&&![...input.options].some(o=>o.value===p.sampleFile))option(input,p.sampleFile,p.sampleFile+' · missing');
        input.value=p.sampleFile;
      }else{
        label=key==='sampleFile'?'Exact filename · blank selects nearest note':'Local bank name';input=element('input',undefined,{value:p[key],maxLength:key==='sampleFile'?255:64});
      }
      input.onchange=handle(()=>{
        const value=spec?input.valueAsNumber:input.value.trim();
        try{mutate(data=>{
          const edited=data.nodes.find(x=>x.id===n.id);
          edited.params[key]=value;
          if(n.kind==='magnitude'&&key==='referenceUnit'){
            const inlet=data.links.find(edge=>edge.target===n.id&&edge.port==='value');
            if(inlet){
              const source=graph.nodes.get(inlet.source),model=window.ApexStudioModel;
              const from=source?window.ApexQuantities.studioPort(model,source):host.stockExists.quantity(inlet.source);
              inlet.binding=window.ApexQuantities.author(from,window.ApexQuantities.studioPort(model,edited,'value'));
            }
          }
        });}
        catch(error){input.value=graph.nodes.get(n.id).params[key];throw error;}
      });
      return labeled(label,input);
    }

    function inspect(id,route,container){
      if(desk?.inspect(id,route,container))return true;
      if(route&&graph.links.some(e=>e.id===route.id)){
        const heading=element('p',label(route.source)+' → '+label(route.target)+' · '+route.type,{className:'v-cable-label'});
        const edits=element('div',undefined,{className:'wire-route-actions v-cable-actions'});
        edits.append(button('Remove cable',()=>mutate(data=>{data.links=data.links.filter(r=>edgeID(r)!==route.id);})),
          button(route.muted?'Unmute cable':'Mute cable',()=>mutate(data=>{
            data.links.find(r=>edgeID(r)===route.id).muted=!route.muted;
          })));
        container.prepend(heading,edits);
        return true;
      }
      const n=graph.nodes.get(id);
      if(!n){
        if(!id&&!route&&graph.links.length){
          const rows=element('div',undefined,{className:'studio-route-list'});
          for(const edge of desk.visibleCables(graph.links)){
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
      if(window.ApexCollections.isKind(n.kind)){
        const live=element('output',cardValue(id),{className:'studio-last'});
        live.dataset.collectionStudioValue=id;
        container.append(live);
        window.ApexCollectionEditor.render(container,n,configuration=>{
          mutate(data=>{
            const next=data.nodes.find(entry=>entry.id===n.id);
            next.params.collection=configuration;
            for(const cable of data.links.filter(row=>row.target===n.id||row.source===n.id)){
              const target=data.nodes.find(entry=>entry.id===cable.target);
              const origin=data.nodes.find(entry=>entry.id===cable.source);
              if(cable.target===n.id&&!ports(next).some(p=>p.key===cable.port))
                throw Error('Disconnect '+cable.port+' before selecting an operation without that input.');
              const describe=window.ApexQuantities.studioPort,model=window.ApexStudioModel;
              const from=origin?describe(model,origin):host.stockExists.quantity(cable.source);
              const to=describe(model,target,cable.port);
              cable.binding=window.ApexQuantities.author(from,to,cable.binding?.referenceUnit);
            }
          });
        });
        return true;
      }
      if(n.kind==='foundation'){
        const live=element('output',cardValue(id),{className:'studio-last'});
        live.dataset.foundationStudioValue=id;
        container.append(live);
        window.ApexFoundationEditor.render(container,n.foundation,operation=>{
          mutate(data=>{
            const next=data.nodes.find(entry=>entry.id===n.id);
            next.params.operation=operation;
            for(const cable of data.links.filter(row=>row.target===n.id||row.source===n.id)){
              const target=data.nodes.find(entry=>entry.id===cable.target);
              const origin=data.nodes.find(entry=>entry.id===cable.source);
              if(cable.target===n.id&&!ports(next).some(p=>p.key===cable.port))
                throw Error('Disconnect '+cable.port+' before switching to an operation without that input');
              const describe=window.ApexQuantities.studioPort,model=window.ApexStudioModel;
              const from=origin?describe(model,origin):host.stockExists.quantity(cable.source);
              const to=describe(model,target,cable.port);
              cable.binding=window.ApexQuantities.author(from,to,cable.binding?.referenceUnit);
            }
          });
        });
        return true;
      }
      const controls=element('div',undefined,{className:'studio-fields'});
      const more=element('details',undefined,{className:'v-param-fold'}),advanced=element('div',undefined,{className:'studio-fields'});
      const primary={resonator:['sound','intensity','decay','pitch'],sample:['sound','bank','pitch','play','sampleFile'],curve:['min','max','low','high'],filter:['mode','cutoff','q']};
      for(const key of Object.keys(n.params))if(key!=='points'){
        (primary[n.kind]&&!primary[n.kind].includes(key)?advanced:controls).append(field(n,key));
      }
      const title=element('input',undefined,{value:n.title??'',placeholder:types[n.kind].label,maxLength:64,onchange:handle(e=>mutate(d=>{
        const node=d.nodes.find(x=>x.id===id),text=e.target.value.trim();if(text)node.title=text;else delete node.title;
      }))});
      advanced.append(labeled('Node name',title));
      more.append(element('summary','Advanced parameters'),advanced);
      const paragraph=element('p',lastVoice.get(id)??(types[n.kind].event?'No trigger received yet. Audition from the node or connect an event.':types[n.kind].group));
      paragraph.dataset.studioLast=id;
      container.append(paragraph,controls,more);
      return true;
    }

    const label=id=>graph.data.groups.find(g=>g.id===id)?.name??(graph.nodes.has(id)?graph.nodes.get(id).title??types[graph.nodes.get(id).kind].label:host.stockLabel(id));
    function action(n) {
      if(n.kind==='manual')return button('Fire event',handle(async()=>{await enable();emit('manual',{},n.id);}));
      if(n.kind==='midi')return button('Play note',handle(async()=>{await enable();const pitches=[60,64,67,72];emit('midi',{source:'manual',note:pitches[noteCounter++%4],velocity:.85},n.id);}));
      if(types[n.kind].event)return button('Audition',handle(async()=>{
        await enable();
        const current=graph.nodes.get(n.id);
        if(current)strike(current,{note:60},null);
      }));
      return null;
    }

    function cardValue(id){
      const n=graph.nodes.get(id),t=types[n.kind];
      if(window.ApexCollections.isKind(n.kind)){
        if(n.muted)return 'Muted';
        const result=numeric(id,host.snapshot()),plan=n.collectionPlan;
        const text=plan.error||(result?.array?
          result.length+' elements · '+plan.output.unit+(result.length?' · '+result.array.slice(0,4).join(', ')+(result.length>4?' …':''):''):
          result===undefined?'No current value':result+' '+plan.output.unit);
        return text+(plan.steps?' · '+plan.steps+' bounded steps':'');
      }
      if(t.out==='spectrum')return audio?.spectral.profiles.has(id)?'8 measured bands':'Waiting for profile';
      if(n.kind==='foundation'){
        if(n.muted)return 'Muted';
        const result=foundationValue(n,host.snapshot());
        const unit=n.foundation.output.unit;
        return result.error??(typeof result.value==='boolean'?String(result.value):
          Number.isFinite(result.value)?result.value.toLocaleString('en',{maximumSignificantDigits:8})+' '+unit:'Waiting for input');
      }
      if(t.out==='control'){
        const value=numeric(id,host.snapshot());
        return Number.isFinite(value)?value.toLocaleString('en',{maximumFractionDigits:2})+(t.unit?' '+t.unit:''):n.kind==='magnitude'&&!n.muted?'Waiting for verified input':'Muted';
      }
      if(n.kind==='midi')return types.midi.enums.source[n.params.source]+' · '+types.midi.enums.interpretation[n.params.interpretation];
      if(t.event){
        if(n.muted)return 'Muted';
        if(n.kind==='sample'&&n.params.sound==='local'&&!audio?.banks.has(n.params.bank)&&(!hasGeneratedBank(n.params.bank)||graph.data.banks.some(b=>b.name===n.params.bank)))return 'Missing bank · '+n.params.bank;
        if(!reachesOutput(id))return 'Audio output disconnected';
        const voices=audio?[...audio.active].filter(v=>v.id===id).length:0;
        return voices?voices+' sounding':lastVoice.has(id)?'Ready · last event in Inspector':'Ready · waiting for event';
      }
      return n.muted?'Muted':t.out==='event'?'Event source':n.kind==='output'?'To listening bus':'Audio stream';
    }

    function socketValue(id,key){
      const n=graph.nodes.get(id),edge=graph.modulation.get(id+':'+key);
      if(!edge||edge.muted)return '';
      const snapshot=host.snapshot();
      if(window.ApexCollections.isKind(n.kind)){
        const value=edgeValue(edge,snapshot);
        return value?.array?value.length+' elements':value===undefined?'Invalid input':String(value);
      }
      if(n.kind==='foundation'){
        const value=edgeValue(edge,snapshot);
        return value===undefined?'Invalid input':String(value);
      }
      const value=key==='value'?edgeValue(edge,snapshot):param(n,key,snapshot);
      return Number.isFinite(value)?value.toLocaleString('en',{maximumFractionDigits:2}):'—';
    }

    function paint(){
      if(!panel.open||document.hidden)return;
      desk?.tick();ui.paintMusic?.();
      const snap=host.snapshot();
      ui.live.textContent=Math.round(snap.rpm)+' RPM · '+(snap.gear||'N')+' · '+((audio?.active.size??0)+(audio?.bodyVoices??0))+' voices · '+(audio?.stats.releasing()??0)+' releasing · '+(audio?.stats.stolen??0)+' stolen · '+(audio?.stats.rejected??0)+' rejected';
      ui.meter.value=audio?.peak()??0;
      ui.drive.textContent=starting?'Loading fixture…':snap.mode==='off'?'Start fixture engine':'Stop engine';
      ui.extra.checked=snap.extended;
      ui.assist.checked=snap.assist;
      const collection=panel.querySelector('[data-collection-studio-value]');
      if(collection&&graph.nodes.has(collection.dataset.collectionStudioValue)){
        const text=cardValue(collection.dataset.collectionStudioValue);
        if(collection.textContent!==text)collection.textContent=text;
      }
      const value=panel.querySelector('[data-foundation-studio-value]');
      if(value&&graph.nodes.has(value.dataset.foundationStudioValue)){
        const text=cardValue(value.dataset.foundationStudioValue);
        if(value.textContent!==text)value.textContent=text;
      }
      const current=panel.querySelector('[data-studio-last]');
      if(current&&lastVoice.has(current.dataset.studioLast))current.textContent=lastVoice.get(current.dataset.studioLast);

    }

    function startTools(){
      const tools=element('section',undefined,{className:'studio-tools'});
      const row=()=>{const line=element('div',undefined,{className:'studio-toolbar'});tools.append(line);return line;};
      const top=row();
      const trial=element('details',undefined,{id:'phase4Prepared'});
      const memo=element('input',undefined,{type:'checkbox',onchange:()=>{preparedEnabled=memo.checked;}});
      const profile=element('input',undefined,{type:'checkbox',onchange:()=>{capturePerformance=trial.open&&profile.checked;}});
      const result=element('pre','No measurements yet',{id:'phase4PreparedResult'});
      const reset=button('Reset measurements',()=>{
        for(const key of Object.keys(controlStats))controlStats[key]=0;
        controlCost.clear();
        result.textContent='No measurements yet';
      });
      const refresh=button('Read sampled totals',()=>{
        const rows=[...controlCost.values()].sort((a,b)=>b.inclusiveMs-a.inclusiveMs).slice(0,5);
        result.textContent=JSON.stringify({domain:'Studio control · synchronous pass',pureSources:[...pureReads.values()].filter(Boolean).length,
          ...controlStats,inputJournal:window.apexInputEvents?.diagnostics?.(),slowestInclusive:rows},null,2);
      });
      trial.ontoggle=()=>{capturePerformance=trial.open&&profile.checked;};
      trial.append(element('summary','Prepared reads trial'),labeled('Reuse pure reads within an audio-control pass',memo),
        labeled('Profile control passes',profile),refresh,reset,result);
      tools.append(trial);
      ui.name=element('strong',graph.data.name,{id:'studioPatchName'});
      const demoList=choices();demoList.id='studioDemos';
      for(const [title,indices] of [['Construction instruments',[5,8,9,10,11,6,7]],['Stage III instruments',[0,1,2,3,4]]]){
        const section=element('optgroup',undefined,{label:title});demoList.append(section);
        for(const i of indices)section.append(new Option(demos[i].patch.name,i));
      }
      ui.guide=element('p',window.ApexShowcase?.instruments[0]?.tip??demos[5].tip,{id:'studioGuide'});
      demoList.value=5;demoList.onchange=()=>{ui.guide.textContent='Selected: '+demos[demoList.value].patch.name+'. Press Load demo to replace the acoustic graph.';};
      const loadDemo=button('Load demo',handle(()=>{
        halt();resetActivity();desk?.home();write(demos[demoList.value].patch);
        ui.guide.textContent=demos[demoList.value].tip;
        announce('Loaded '+graph.data.name+desk.missing());
        host.fit();
      }),'studioLoadDemo');
      const hear=button('Hear this patch',handle(async()=>{
        await enable();
        const instrument=window.ApexShowcase?.instruments.find(d=>d.patch.name===graph.data.name);
        const hasEngine=[...graph.nodes.values()].some(n=>types[n.kind].group==='Engine taps');
        if(instrument||hasEngine)await desk.setMode(instrument?.mode??'patch');
        if(hasEngine&&host.snapshot().mode==='off'&&!starting){
          starting=true;ui.drive.disabled=true;
          try{await host.drive();}finally{starting=false;ui.drive.disabled=false;}
        }
        if(graph.routes.has('manual'))emit('manual');
        if(graph.routes.has('midi')){
          if(host.music.snapshot().score)host.music.play();else play();
        }
        if(!graph.routes.has('manual')&&!graph.routes.has('midi')&&!hasEngine){
          const voice=[...graph.nodes.values()].find(n=>types[n.kind].event);
          if(voice)strike(voice,{note:60},null);
        }
      }),'acHear');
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
        desk?.home();
        if(data.schema_version===1)host.importPreset(data,chosen.name);
        else write(data.version===1?migrate(data):data);
        halt();resetActivity();announce('Loaded '+graph.data.name+desk.missing());
        host.fit();
      });
      top.append(ui.name,hear,labeled('Demo',demoList),loadDemo,save,button('Import patch',()=>file.click()),file,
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
        halt();mutate(d=>{d.score=notes.map(({n,start,end,vel})=>({n,start,end,vel:vel/127}));});announce(input.name+' · '+notes.length+' notes ready');
      });
      const dim=element('input',undefined,{type:'checkbox',checked:true,onchange:()=>{panel.dataset.dim=String(dim.checked);}});
      panel.dataset.dim='true';
      assets.append(ui.phrase,button('Load MIDI',()=>midi.click()),midi,library(), labeled('Dim unrelated cables',dim),
        button('Auto layout',()=>mutate(data=>{data.positions={};})));
      const guide=element('details',undefined,{className:'studio-guide'});
      guide.append(element('summary','How to patch'),
        element('p','Audition a voice first. Use Add to find z1 controls, math and acoustic nodes. Click or drag from an output to a compatible input. Select a cable to disconnect it or move its ends. An occupied single input replaces its cable only after validation. Delete during a pending gesture cancels. Middle-drag to pan and Alt-drag a node title to move it. Use Fit, Zoom and the Patch shortcuts menu to navigate.'),
        element('p','Control cables are dotted with round sockets. Event cables are dashed with diamond sockets. Audio cables are solid with square sockets. Excitation, attack, decay and strike pitch latch at the event. Amplitude, bend, filter and pan remain live.'));
      ui.status=element('p','Enable audio or audition a node to begin.',{id:'studioStatus'});ui.status.setAttribute('role','status');
      tools.append(ui.guide,ui.status,guide);
      panel.querySelector('header').after(tools);
      const transport=element('section',undefined,{className:'v6-transport',ariaLabel:'Shared musical transport'});
      const midiFile=fileInput('.mid,.midi,.rmi,.kar');midiFile.id='sharedMIDI';
      const recordingFile=fileInput('.wav,.mp3,.m4a,.flac,.ogg,.apexfield');recordingFile.id='sharedRecording';
      midiFile.onchange=handle(async()=>{const file=midiFile.files[0];midiFile.value='';if(file)await host.music.loadMIDI(file);});
      recordingFile.onchange=handle(async()=>{const file=recordingFile.files[0];recordingFile.value='';if(file)await host.music.loadAudio(file);});
      const position=element('input',undefined,{type:'range',className:'v-native-range',min:0,max:1,step:.01,value:0,ariaLabel:'Shared score position'});
      position.onchange=()=>host.music.seek(position.valueAsNumber);
      const reading=element('output','No shared score',{id:'v6Score'});
      const playScore=button('Play score',handle(async()=>{await enable();host.music.play();}),'sharedPlay');
      const pause=button('Pause',()=>host.music.pause(),'sharedPause');
      const stop=button('Stop',()=>host.music.stop(),'sharedStop');
      const original=element('input',undefined,{type:'checkbox',onchange:e=>host.music.original(e.target.checked?1:0)});
      const field=element('input',undefined,{type:'checkbox',onchange:e=>host.music.cathedral(e.target.checked)});
      const synth=element('input',undefined,{type:'checkbox',checked:true,onchange:handle(async e=>{
        const engine=await enable();engine.musicMuted=!e.target.checked;engine.listen(engine.mode);
      })});
      transport.append(button('Load MIDI score',()=>midiFile.click()),midiFile,button('Analyze recording',()=>recordingFile.click()),recordingFile,
        playScore,pause,stop,position,reading,labeled('Original recording',original),labeled('Patch instruments',synth),labeled('Cathedral Field',field));
      ui.generated=element('input',undefined,{type:'checkbox'});
      transport.append(labeled('Compare generated samples',ui.generated),button('Acoustic library',()=>quality?.open()));
      tools.append(transport);
      ui.paintMusic=()=>{
        const {score,name,playing,pos,rate,status}=host.music.snapshot(),levels=host.music.levels();
        const beat=window.ApexMusic.beat(score,pos);
        const musicalTime=beat?' · Beat '+beat.quarter.toFixed(1)+' · '+Math.round(beat.bpm)+' BPM':'';
        const caption=score?(name??'Score')+' · '+pos.toFixed(1)+' / '+score.duration.toFixed(1)+' s · '+rate.toFixed(2)+'×'+musicalTime+(playing?' · Playing':' · Ready'):(status||'No shared score');
        if(reading.textContent!==caption)reading.textContent=caption;
        playScore.disabled=!score||playing;pause.disabled=!playing;stop.disabled=!score;position.disabled=!score;
        if(document.activeElement!==position){position.max=score?.duration??1;position.value=pos;}
        original.disabled=!levels.hasRecording;original.checked=levels.original>0;field.checked=levels.cathedral;
      };

      host.bindHeld('e4Throttle',host.throttle);
      host.bindHeld('e4Clutch',host.clutch);
    }

    async function loadLocalBank(id,list,report=announce){
      if(id==='Workshop')throw Error('Use a different name for a local bank');
      if(!id||id.length>64)throw Error('Enter a bank name');
      const prior=graph.data.banks.find(b=>b.name===id);
      if(!prior&&graph.data.banks.length>=12)throw Error('Forget a saved bank to free a metadata slot');
      const fileNames=new Set([...(prior?.entries.map(s=>s.file)??[]),...list.filter(f=>/\.(wav|aiff?|flac|mp3|ogg|m4a|aac|opus)$/i.test(f.name)).map(f=>f.name)]);
      if(fileNames.size>48)throw Error('A bank supports 48 distinct sample names');
      const engine=await enable();
      report('Decoding '+id+' locally…');
      const bank=await engine.loadBank(id,list,(i,n)=>report('Decoding '+id+' · '+i+' / '+n));
      for(const item of bank){const match=prior?.entries.find(e=>e.file===item.file);if(match){item.root=match.root;if(match.verifiedRoot)item.verifiedRoot=true;}}
      mutate(d=>{const entries=bank.map(({file,root,verifiedRoot})=>({file,root,...(verifiedRoot?{verifiedRoot:true}:{})}));
        for(const old of prior?.entries??[])if(!entries.some(e=>e.file===old.file))entries.push(old);
        d.banks=[...d.banks.filter(b=>b.name!==id),{name:id,entries}];});
      ui.refreshBanks?.();quality?.refresh();
      report(id+' · '+bank.length+' decoded recordings ready');
    }

    function library(){
      const box=element('details',undefined,{className:'studio-library'});
      const name=element('input',undefined,{id:'studioBankName',value:'Local',maxLength:64, size:10});
      const files=fileInput('audio/*,.json');files.multiple=true;files.id='studioBankFiles';
      const folder=fileInput('audio/*,.json');folder.setAttribute('webkitdirectory','');folder.multiple=true;
      const entries=element('div',undefined,{className:'studio-bank-list'});
      const bankList=element('select');for(const k of presetBanks)option(bankList,k,k);
      const isGenerated=name=>hasGeneratedBank(name)&&!graph.data.banks.some(b=>b.name===name);
      function show(){
        entries.replaceChildren();
        const bank=audio?.bank(bankList.value);
        const saved=graph.data.banks.find(b=>b.name===bankList.value);
        const missingFiles=saved?.entries.filter(e=>!bank?.some(s=>s.file===e.file))??[];
        if(missingFiles.length)entries.append(element('small','Relink '+missingFiles.map(e=>e.file).join(', ')+' under bank '+bankList.value));
        if(!bank)return;
          entries.append(element('small',bank.some(s=>audio.isRecording(s))?'Local recordings assigned':'Generated fallback bank'));
      const decoded=bank.reduce((n,s)=>n+s.buffer.length*s.buffer.numberOfChannels*4,0)/(1024*1024);
        entries.append(element('small',bank.length+' samples · '+decoded.toFixed(1)+' MiB decoded'));
        const present=new Set(bank.map(s=>s.root)),missing=[];
        for(let i=Math.min(...present);i<=Math.max(...present);i++)if(!present.has(i))missing.push(i);
        entries.append(element('small',missing.length?'Nearest root covers unmapped MIDI notes '+missing.join(', '):'No gaps between assigned roots'));
        for(const s of bank){
          const root=element('input',undefined,{type:'number',min:0,max:127,step:1,value:s.root,disabled:isGenerated(bankList.value),
            onchange:()=>{s.verifiedRoot=true;s.root=Number.isInteger(root.valueAsNumber)?clamp(root.valueAsNumber,0,127):s.root;root.value=s.root;mutate(d=>{const e=d.banks.find(b=>b.name===bankList.value)?.entries.find(e=>e.file===s.file);if(e){e.root=s.root;e.verifiedRoot=true;}});}});
          entries.append(labeled(s.file+' · MIDI root',root),button('Audition '+s.file,handle(async()=>{await enable();audio.auditionSample(s);})));
        }
      }
      ui.refreshBanks=()=>{
        const selected=bankList.value,keys=new Set([...presetBanks,...graph.data.banks.map(b=>b.name),...(audio?.banks.keys()??[])]);
        bankList.replaceChildren();for(const k of keys)option(bankList,k,k);
        bankList.value=keys.has(selected)?selected:'Workshop';if(box.open)show();
      };
      bankList.onchange=()=>{if(bankList.value!=='Workshop')name.value=bankList.value;show();};box.ontoggle=()=>{if(box.open)enable().then(show).catch(e=>announce(e.message));};
      const load=handle(async e=>{
        const list=[...e.target.files];e.target.value='';
        if(!list.length)return;
        const id=name.value.trim();await loadLocalBank(id,list);
        bankList.value=id;show();
      });
      files.onchange=folder.onchange=load;
      box.append(element('summary','Sample banks'),
        labeled('Bank name',name),button('Choose files',()=>files.click()),button('Choose folder',()=>folder.click()),files,folder,
        labeled('Bank',bankList),button('Unload bank',()=>{
          if(isGenerated(bankList.value)){announce('This is a generated audition bank');return;}
          if(!audio?.banks.delete(bankList.value))return;
          ui.refreshBanks();announce('Bank unloaded. Existing tails can finish.');
        }),button('Forget bank',handle(()=>{
          const id=bankList.value;if(isGenerated(id))throw Error('This is a generated audition bank');
          audio?.banks.delete(id);mutate(d=>{d.banks=d.banks.filter(b=>b.name!==id);});
          announce('Forgot '+id+' in this composition. Original files remain on your device.');
        })),entries,element('small','Names such as C4.wav assign a MIDI root. Exports remember file names and root notes. Reopen the files locally to recover a bank.'));
      return box;
    }

    startTools();
    desk=window.AcousticDesk.install({host,panel,ui,enable,mutate,graph:()=>graph,audio:()=>audio,numeric:id=>numeric(id,host.snapshot()),
      param:(n,key)=>param(n,key,host.snapshot()),events,field,label,announce,button,element,handle,labeled,write,action});
    const workspace=window.ApexWorkspace.install({host,panel,ui,desk,graph:()=>graph,mutate,previewMacro,element,button,handle,labeled,
      load(instrument){halt();resetActivity();desk.home();write(instrument.patch);ui.guide.textContent=instrument.tip;host.fit();}});
    ui.syncWorkspace=workspace.changed;
    quality=window.ApexQuality.install({host,panel,enable,loadBank:loadLocalBank,element,button,fileInput,labeled,graph:()=>graph,audio:()=>audio,mutate,activate:async item=>{halt();resetActivity();desk.home();write(item.patch);await enable();await desk.setMode(item.mode);if(host.music.snapshot().score)host.music.play();else play();}});
    const perf=window.ApexPerformance.install({panel,element,button,labeled,audio:()=>audio});
    replace(compile(window.ApexShowcase?.instruments[0]?.patch??demos[5].patch,host.stockExists));
    return {
      draftFields(){
        return [...graph.nodes.values()].flatMap(n=>(types[n.kind].numeric??[])
          .filter(key=>fields[key]?.live&&!n.muted&&!graph.modulation.get(n.id+':'+key))
          .map(key=>({id:n.id,key,name:label(n.id)+' · '+fields[key].label,
            base:n.params[key],min:fields[key].min,max:fields[key].max})));
      },
      draftLiveField(id,key){
        const original=graph,target=graph.nodes.get(id),previous=applicationPreview;
        if(!target||target.muted||!fields[key]?.live||!types[target.kind].numeric?.includes(key)||
          graph.modulation.get(id+':'+key))throw Error('Choose an unmodulated live field');
        function validate(value){
          if(original!==graph)throw Error('The patch changed. Start a new draft.');
          if(!Number.isFinite(value)||value<fields[key].min||value>fields[key].max)
            throw Error('Use a value within the field range');
        }
        function discard(){
          if(original===graph){applicationPreview=previous;updateAudio();}
        }
        return {
          audition(value){
            validate(value);
            if(audio?.context.state!=='running')throw Error('Activate audio in Studio before auditioning this field');
            applicationPreview={id,key,value};
            updateAudio();
          },
          apply(value){
            validate(value);
            discard();
            mutate(data=>{data.nodes.find(n=>n.id===id).params[key]=value;});
          },
          discard
        };
      },
      motionAudio:()=>audio,
      compareControlReads(ids,repeats=100){
        const length=Math.min(120,ids.length);
        const iterations=Math.max(1,Math.min(500,Math.trunc(repeats)));
        if(!Number.isFinite(iterations))throw Error('Choose a finite repetition count');
        const state=host.snapshot();
        const passesPerBatch=4;
        const measure=(planned)=>{
          const times=[],values=[];
          for(let step=0;step<iterations;step++){
            const start=performance.now();
            for(let pass=0;pass<passesPerBatch;pass++)controlPass(planned,false,()=>{
              for(let index=0;index<length;index++)values[index]=numeric(ids[index],state);
            });
            times.push((performance.now()-start)*1000/passesPerBatch);
          }
          times.sort((a,b)=>a-b);
          const p=q=>times[Math.min(times.length-1,Math.floor(times.length*q))];
          return {values,median:p(.5),p95:p(.95),p99:p(.99),max:times.at(-1)};
        };
        return {evaluations:iterations*passesPerBatch,passesPerBatch,reads:length,baseline:measure(false),prepared:measure(true)};
      },
      readCollection:id=>{
        const node=graph.nodes.get(id);
        if(!node?.collectionPlan)return null;
        const value=numeric(id,host.snapshot()),plan=node.collectionPlan;
        return {value:value?.array?value.array.slice(0,value.length):value,error:node.muted?'Muted':plan.error,steps:plan.steps};
      },
      readFoundation:id=>graph.nodes.get(id)?.kind==='foundation'?foundationValue(graph.nodes.get(id),host.snapshot()):null,
      signalMotion(route){
        const target=graph.nodes.get(route.target);
        if(!target||route.type!=='control')return null;
        const source=graph.nodes.get(route.source),state=host.snapshot(),value=numeric(route.source,state);
        if(window.ApexCollections.isKind(target.kind)){
          const descriptor=target.collectionPlan.inputs[route.port],adapted=edgeValue(route,state);
          return {raw:value,value:adapted,applied:adapted,lo:-1,hi:1,muted:route.muted||source?.muted,
            format:v=>String(v)+' '+descriptor.displayUnit};
        }
        if(target.kind==='foundation'){
          const adapted=edgeValue(route,state),descriptor=target.foundation.inputs[route.port];
          const effective=foundationValue(target,state);
          return {raw:value,value:adapted,applied:effective.value,lo:-1,hi:1,muted:source?.muted,
            format:v=>String(v)+' '+(descriptor.displayUnit??descriptor.unit)};
        }
        const spec=fields[route.port],isMap=route.port==='value',unit=
          isMap?(target.kind==='magnitude'?target.params.referenceUnit:types[source?.kind]?.unit??(source?'':host.stockUnit(route.source))):
          ({pitch:'st',bend:'st',cutoff:'Hz',drive:'×',time:'s',attack:'s',decay:'s',pan:'ratio',gain:'ratio',
            amplitude:'ratio',intensity:'ratio',mix:'ratio',threshold:'dB',q:'Q'})[route.port];
        const endpoints=isMap&&target.kind!=='magnitude'?[target.params.min,target.params.max]:[spec?.min??-1,spec?.max??1];
        const applied=!isMap&&Number.isFinite(value)?param(target,route.port,state):undefined;
        return {raw:value,value:route.scale===undefined?value:window.ApexQuantities.apply(value,route.scale),lo:Math.min(...endpoints),hi:Math.max(...endpoints),applied,muted:source?.muted,
          format:v=>v.toLocaleString('en',{maximumFractionDigits:3})+(unit?' '+unit:'')};
      },
      data:()=>graph.data,open:()=>{quality?.endSolo();host.native();host.fit();quality?.sync();},group:id=>desk.group(id),location:()=>desk.location(),
      revealGroup:id=>{if(desk.location()!==id)desk.enter(id);},
      revealComponent:id=>desk.reveal(id),
      groupControls:()=>desk.controls(),
      frames:()=>graph.data.frames??[],
      arrangeCableInspector(box){
        const moves=box.querySelector('.stage5-cable-ends');
        if(!moves)return;
        const actions=box.querySelector('.v-cable-actions');
        if(actions)actions.after(moves);else box.prepend(moves);
      },
      minimap:(...args)=>desk.mapDraw(...args),project:args=>desk.project(args),points:r=>graph.data.links.find(l=>edgeID(l)===r.id)?.points,
      waypoint(r,p){if(graph.links.some(l=>l.id===r.id))mutate(d=>{(d.links.find(l=>edgeID(l)===r.id).points??=[]).push(p);});},
      prepare:(data,exists=host.stockExists)=>compile(data??empty(),exists),
      restore:replace,
      trim(nextStock){
        const exists=host.stockScope(nextStock);
        const lost=graph.data.links.some(l=>!graph.nodes.has(l.source)&&!exists(l.source));
        if(!lost&&!graph.links.some(l=>l.binding&&!graph.nodes.has(l.source)))return;
        const data={...graph.data,links:graph.data.links.filter(l=>graph.nodes.has(l.source)||exists(l.source))};
        const prepared=compile(data,exists);
        if(lost)replace(prepared);
      },
      nodes:()=>graph.nodes,links:()=>graph.links,
      ports:id=>graph.nodes.has(id)?ports(graph.nodes.get(id)):null,
      position:id=>graph.data.positions[id]??[0,0],
      collapsed:id=>graph.data.collapsed.includes(id),
      label:id=>{
        const node=graph.nodes.get(id);
        return desk.group(id)?.name??node?.title??(node?.kind==='foundation'?
          window.ApexOperations.operations[node.foundation.config.op].label+' · Studio':types[node?.kind]?.label??null);
      },
      output:id=>graph.nodes.has(id)?types[graph.nodes.get(id).kind].out:'control',
      isCustom:(a,b)=>graph.nodes.has(a)||graph.nodes.has(b),
      catalog:()=>Object.entries(types).map(([id,t])=>({id,label:t.label,type:'Studio '+t.group})).concat(window.ApexBodies.catalog),
      add(kind){
        if(window.ApexBodies.catalog.some(row=>row.id===kind)){
          let result;mutate(data=>{result=window.ApexBodies.insert(data,kind,desk.location());});return result;
        }
        let i=1;
        while(graph.nodes.has('e3-'+kind+i))i++;
        const id='e3-'+kind+i;
        mutate(data=>{data.nodes.push(make(id,kind));data.groups.find(g=>g.id===desk.location())?.members.push(id);});
        return id;
      },
      portError(source,target,port,moveId){
        if(!source)return 'Choose an output first';
        try{
          const draft=connectionDraft(source,target,port,moveId);
          if(draft.data)compile(draft.data,host.stockExists);
          return '';
        }catch(error){return error.message;}
      },
      insertable(id){return ['gain','mixer','lowpass','highpass','panner','map'].includes(graph.nodes.get(id)?.kind);},
      insert(id,route){
        const n=graph.nodes.get(id);
        if(!n||!route.type||!this.insertable(id))return false;
        if(route.scale!==undefined){announce('Remove the adapter before inserting a processor on this cable');return true;}
        const type=n.kind==='map'?'control':'audio',port=n.kind==='map'?'value':'audio';
        if(route.type!==type||id===route.source||id===route.target||
          graph.links.some(e=>e.target===id&&e.port===port||e.source===id&&e.type===type)){
          announce('Insert an unused processor of the same signal type');return true;
        }
        try{
          mutate(data=>{
            data.links=data.links.filter(e=>edgeID(e)!==route.id);
            data.links.push(authorLink(route.source,id,port),{...authorLink(id,route.target,route.port),muted:route.muted});
          });
          announce('Inserted '+types[n.kind].label);
        }catch(error){announce(error.message);}
        return true;
      },
      prepareCut(ids){
        if(!graph.links.some(r=>ids.has(r.id)))return null;
        return compile({...graph.data,links:graph.data.links.filter(l=>!ids.has(edgeID(l)))},host.stockExists);
      },
      cut(ids){
        const next=this.prepareCut(ids);
        if(!next)return false;
        host.history();replace(next);host.render();host.history();
        return true;
      },
      connect(source,target,port,moveId,referenceUnit){
        const {data,id,same}=connectionDraft(source,target,port,moveId,referenceUnit);
        if(same)return same;
        write(data);
        return graph.links.find(l=>l.id===id);
      },
      edit(action,ids,route){
        if(route){
          const picked=graph.links.find(r=>r.id===route);
          if(!picked)return false;
          if(action==='delete')return this.cut(new Set([route]));
          if(action==='mute')mutate(data=>{data.links.find(r=>edgeID(r)===route).muted=!picked.muted;});
          return true;
        }
        const selected=new Set(ids);
        if(desk.edit(action,ids,null))return true;
        const nodes=graph.data.nodes.filter(n=>selected.has(n.id));
        if(!nodes.length)return false;
        mutate(data=>{
          if(action==='delete'){
            data.nodes=data.nodes.filter(n=>!selected.has(n.id));
            data.links=data.links.filter(l=>!selected.has(l.source)&&!selected.has(l.target));
            for(const id of selected)delete data.positions[id];
          }else if(action==='mute'){
            for(const n of data.nodes.filter(n=>selected.has(n.id)))n.muted=!n.muted;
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
        const musical=host.music.snapshot();
        if(musical.playing&&!audio&&!opening)enable().catch(e=>announce(e.message));
        if(audio)shared.update(musical);
        gearEvent=null;
        if(audio&&ts-lastAudio>=32){lastAudio=ts;const start=perf.observed()?performance.now():0;host.volume();updateAudio();if(start)perf.update(performance.now()-start);}
        perf.frame(ts);
        if(ts-lastUI>=85){lastUI=ts;paint();quality?.paint(ts);}
      },
      resume(){audio?.listen(desk.mode());},
      dispose(persisted){
        halt();desk.suspend();quality?.dispose(persisted);audio?.listen('original');audio?.silence();
        if(!persisted){disposed=true;audio?.dispose();audio=null;}
      }
    };
  }
  window.ApexStudio={install};
})();
