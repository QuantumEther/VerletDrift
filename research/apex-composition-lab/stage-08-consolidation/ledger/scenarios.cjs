'use strict';
module.exports = function scenarios() {
  const h=window.probe, get=id=>document.getElementById(id);
  const near=(a,b)=>Math.abs(a-b)<1e-8;
  const ctx=h.audio(),rows=[],geometryDiscrepancies=[];
  const set=(el,value)=>{
    if(el.disabled) throw Error('Disabled input '+el.id);
    if(el.type==='checkbox') el.checked=value;
    else el.value=String(value);
    if(!el.checkValidity()) throw Error('Rejected input '+el.outerHTML+' '+value+' '+el.validationMessage);
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
    h.wireEvaluate(0);
  };
  const write=(id,value)=>set(get(id),value);
  const read=id=>{
    const el=get(id);
    if(el.type==='checkbox') return el.checked;
    if(el.tagName==='SELECT') return el.value;
    return el.valueAsNumber;
  };
  const clear=()=>h.wireApply(h.wirePrepareGraph({version:3,nodes:[],links:[]}));
  clear();
  function test({id,value,scenario,consumer,observe,predict,edit=v=>write(id,v),drive}) {
    const row={id,scenario,consumer};
    rows.push(row);
    const isTarget=!!h.WIRE19.controls.get(id)?.target;
    const take=()=>{
      const base=read(id), effective=isTarget?h.wireRead(id):base;
      const expected=predict(effective);
      const {value:applied,tau}=observe();
      return {base,effective,applied,tau,expected,match:near(applied,expected)};
    };
    try {
      row.original=take();
      edit(value);
      row.edited=take();
      const preset=JSON.parse(JSON.stringify(h.presetSnapshot()));
      row.saved=preset.settings[id];
      edit(row.original.base);
      row.reset=take();
      // Replay the selected field through the real schema and preserve graph, tuning and vehicle.
      preset.settings={[id]:row.saved};
      h.presetApply(preset);
      row.reloaded=take();
      row.isTarget=isTarget;
      if(isTarget) {
        const unit=h.wireUnit(id), node={id:'node-audit',kind:'constant',unit,value:drive??row.original.base};
        h.wireApply(h.wirePrepareGraph({version:3,nodes:[node],links:[{source:node.id,target:id}]}));
        h.wireEvaluate(0);
        row.graph=take();
        clear();
      }
      row.checks={
        changed:row.edited.base!==row.original.base&&!near(row.edited.applied,row.original.applied),
        reset:row.reset.base===row.original.base&&near(row.reset.applied,row.original.applied),
        persisted:row.saved!==undefined&&row.reloaded.base===row.edited.base&&near(row.reloaded.applied,row.edited.applied),
        manual:[row.original,row.edited,row.reset,row.reloaded].every(s=>s.base===s.effective&&s.match),
        modulation:!isTarget||(row.graph.base===row.edited.base&&row.graph.effective!==row.graph.base&&
          near(row.graph.effective,drive??row.original.base)&&row.graph.match&&!near(row.graph.applied,row.edited.applied))
      };
      row.pass=Object.values(row.checks).every(Boolean);
    } catch(error) {
      row.reason=error.message;
      row.pass=false;
    } finally {
      if(isTarget) clear();
      if(row.original) edit(row.original.base);
    }
  }

  const input=ctx.createGain(),sink=ctx.createGain();
  write('cabinMix','driver');
  get('acousticOpen').click();
  get('acousticDriver').click();
  const axes=[...document.querySelectorAll('#acousticControls input[type=range][aria-label]')];
  for(const key of [...Array.from(get('acousticTarget').options,o=>o.value)]) {
    const isListener=key==='listener', source=isListener?'engine':key;
    write('acousticTarget',key);
    const route=h.cabinPath(ctx,input,input,sink,source,'driver');
    const position=['x','z','height','yaw'];
    for(const [i,axis] of position.entries()) {
      if(i===3&&!isListener) continue;
      const id='acousticCoord_'+(isListener?axis:key+['X','Z','Y'][i]);
      const param=[route.panner.positionX,route.panner.positionZ,route.panner.positionY,route.panner.positionX][i];
      const expected=v=>{
        if(!isListener) return v;
        const s=h.scene();
        if(i===3) return s.engineX*Math.cos(v*Math.PI/180)+s.engineZ*Math.sin(v*Math.PI/180);
        return s['engine'+['X','Z','Y'][i]]-v;
      };
      const slider=axes[i];
      const raw=read(id), visible=slider.valueAsNumber;
      if(!near(raw,visible)) {
        geometryDiscrepancies.push({id,raw,visible,applied:h.scene()[id.slice('acousticCoord_'.length)]});
        set(slider,visible);
      }
      const trial=[.65,-.43,.38,60][i];
      test({id,value:read(id)===trial?0:trial,scenario:'Editor geometry, driver, silent input',
        consumer:'cabinPath '+source+' panner.position'+['X','Z','Y','X'][i],
        edit:v=>set(axes[i],v),predict:expected,
        observe:()=>{route.apply(h.cabinMode(),0,false,'speakers');return command(param)}});
    }
    route.dispose();
  }
  write('acousticTarget','listener');
  const route=h.cabinPath(ctx,input,input,sink,'engine','driver');
  test({id:'cabinMix',value:'original',scenario:'Engine cabin route',consumer:'cabinPath original.gain',
    predict:v=>Number(v==='original'),observe:()=>{route.apply(h.cabinMode(),0,false,'speakers');return command(route.original.gain)}});
  test({id:'acousticEnabled',value:false,scenario:'Engine cabin route',consumer:'cabinPath directDelay.delayTime',
    predict:v=>v?Math.hypot(h.scene().engineX,h.scene().engineY,h.scene().engineZ)/343:0,
    observe:()=>{route.apply(h.cabinMode(),0,false,'speakers');return command(route.directDelay.delayTime)}});
  route.dispose();
  get('acousticEditor').close();

  // Spatial routes take effect in the original mix. Construct inactive buses with the real routing service.
  write('cabinMix','original');
  write('spOutput','headphones');
  write('spImmersion',.72);
  write('spDepth',.65);
  for(const key of ['engine','bayan','legacy','coupling','mechanics']) {
    const source=ctx.createGain();
    h.spatialRoute(source,sink,key);
    const bus=h.SP.routes.get(source);
    const width='spWidth_'+key,pan='spPan_'+key,dist='spDist_'+key;
    write(width,.6);write(pan,0);write(dist,.4);
    const check=(id,value,param,name,predict)=>test({id,value,predict,scenario:'Original mix, headphones, inactive '+key+' bus',
      consumer:'spatialUpdate '+key+' '+name,
      observe:()=>{h.spatialUpdate(h.SP.last+100);return command(param)}});
    check(width,.27,bus.wet.gain,'wet.gain',v=>.70*.72*v);
    check(pan,.55,bus.p.positionX,'p.positionX',v=>Math.sin(v*Math.PI*.45)*(1+2*.65*.4));
    check(dist,.78,bus.p.positionZ,'p.positionZ',v=>-(1+2*.65*v));
    if(key==='engine') {
      check('spDepth',.32,bus.p.positionZ,'p.positionZ',v=>-(1+2*.4*v));
      check('spOutput','mono',bus.wet.gain,'wet.gain',v=>v==='mono'?0:.70*.72*.6);
    }
  }
  test({id:'fxBypass',value:true,scenario:'Engine effects, idle context',consumer:'applyFX processed.gain',
    predict:v=>Number(!v),observe:()=>{h.applyFX();return command(h.fx().processed.gain)}});

  for(const [id,value] of Object.entries({eb7RootMode:'fixed',eb7Tonic:220,eb7Register:0,
    eb7Play:'chord',eb7Timbre:'sine',eb8Pattern:'steady',eb7Drone:.32})) write(id,value);
  get('eb7On').checked=true;
  get('eb8Solo').checked=false;
  get('eb7Expression').checked=false;
  h.eb7Init();
  for(let i=0;i<5;i++) {
    get('eb7VoiceOn'+i).checked=true;
    write('eb7Gain'+i,1);
  }
  function music(id,value,index,component,predict) {
    test({id,value,predict,scenario:'Maqam chord, fixed 220 Hz, steady drone',
      consumer:'eb7Update voice '+index+' '+component,
      observe:()=>{
        h.eb7Update(h.EB7.last+50);
        const voice=h.EB7.v[index];
        return command(component==='frequency'?voice.osc[0].frequency:voice.out.gain);
      }});
  }
  for(let i=0;i<5;i++) {
    const drone=i===4;
    const level=v=>drone?.85*v*.32/(4+v*.32):.85*v/(3.32+v);
    if(i!==1){
      music('eb7Cents'+i,137.25,i,'frequency',v=>220*2**(v/1200));
      music('eb7Gain'+i,.53,i,'gain',level);
    }
    music('eb7VoiceOn'+i,false,i,'gain',v=>level(Number(v)));
  }
  music('eb7Drone',.63,4,'gain',v=>.85*v/(4+v));
  music('eb8Solo',true,0,'gain',v=>v?0:.85/4.32);
  music('eb8Pattern','octaves',4,'gain',v=>.85*.32*(v==='octaves'?.46:1)/4.32);
  get('eb7On').checked=false;
  h.eb7Update(h.EB7.last+50);

  // Verify the startup plan even where the user's ignition and pneumatic recordings are unavailable.
  const info={rail:true,doorDuration:3,hissDuration:4};
  get('r16Door').checked=true;
  get('r16StartHiss').checked=true;
  const original=h.seqRead();
  const tests=[
    ['keyIn',81.4,'keyLen',-1],['keyOut',82.7,'keyLen',1],
    ['crankIn',14.1,'crankLen',-1],['crankOut',15.6,'crankLen',1],
    ['catchMs',240,'catchAt',-.001],['seqCrankGap',320,'crankAt',.001],
    ['idleFade',810,'Combustion → idle.len',.001],['seqIdleHandoff',930,'Combustion → idle.len',.001],
    ['seqBayanDelay',430,'Bayan / coupling.at',.001],['seqBayanFade',460,'Bayan / coupling.len',.001],
    ['seqFieldDelay',720,'Cathedral.at',.001],['seqFieldFade',1700,'Cathedral.len',.001],
    ['seqHumRelease',940,'Electrical hum.len',.001],['seqDoorIn',10,'doorLen',-.03],
    ['seqDoorOut',85,'doorLen',.03],['seqHissIn',20,'hissLen',-.04],['seqHissOut',60,'hissLen',.04],
    ['r16HumLead',.8,'keyAt',1],['r16DoorGap',.7,'keyAt',1],['r16StartDelay',.85,'hissAt',1],
  ];
  for(const [id,value,output,factor] of tests) {
    const observe=()=>{
      const plan=h.seqPlan(h.seqRead(),info);
      const [name,field]=output.split('.');
      return {value:field?plan.tracks.find(t=>t.name===name)[field]:plan[name]};
    };
    const initial=observe().value;
    test({id,value,scenario:'Ignition + rail schedule, 3 s door and 4 s hiss durations',
      consumer:'seqPlan '+output,observe,predict:v=>initial+(v-original[id])*factor});
  }
  return {sampleRate:ctx.sampleRate,geometryDiscrepancies,rows};
};
