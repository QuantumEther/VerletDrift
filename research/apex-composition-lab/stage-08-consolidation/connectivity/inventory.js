/* Browser-only instrumentation loaded by audit.cjs, never by APEX. */
(() => {
  const {WIRE19:wire,wireNodeConfig,wireQuantity,wirePorts,wireUnit,wireManual,studio}=qa;
  const model=ApexStudioModel,q=ApexQuantities,ops=ApexOperations,col=ApexCollections;
  const nodes=[], outputs=[],inputs=[],proxies=[],missing=[];
  const configurations={
    units:qa.wireUnits,typedUnits:ops.unitOptions,roles:q.dimensionlessRoles,
    typedRates:q.derivativeProfiles,magnitude:q.magnitudeOptions,rateInputs:qa.wireRateInputs,
    blip:ApexBlip.config,studio:model.types,fields:model.fields
  };
  const scene=(source,target)=>{
    const stock=[],sound=[];
    for(const [index,port] of [source,target].entries()){
      if(!port)continue;
      const n=nodes[port.node];
      if(n.host)continue;
      const node={...n.config,id:port.endpoint};
      if(n.engine==='Studio')sound.push(node);else stock.push(node);
    }
    wire.nodes=new Map(stock.map(n=>[n.id,n]));
    studioProbe.load({...model.empty(),nodes:sound});
  };
  function portOf(node,dir,key,name,meta,props) {
    const n=nodes[node],input=dir==='in';
    const port={node,id:n.id+'/'+dir+'/'+key,dir,key,name,...meta,...props};
    port.endpoint=n.host??(n.engine==='Studio'?'e3-':'node-')+dir;
    if(n.engine==='Blip')port.endpoint=dir;
    (input?inputs:outputs).push(port);
    return port;
  }
  function add(id,label,engine,config,host) {
    const node=nodes.length;
    nodes.push({id,label,engine,config,host});
    const isStudio=engine==='Studio';
    const endpoint=host??(isStudio?'e3-out':'node-out');
    scene({node,endpoint});
    const compiled=studio.nodes().get(endpoint);
    const desc=key=>isStudio?q.studioPort(model,compiled,key):wireQuantity(endpoint,key);
    if(!isStudio||studio.output(endpoint)){
      portOf(node,'out','out',label,desc(),{multiplicity:'fan-out',socketUnit:isStudio?studio.output(endpoint):wireUnit(endpoint)});
    }
    for(const {key,name,many,unit} of wirePorts(endpoint)){
      const m=desc(key);
      const fallback=host?wireManual(host):m.default??config.params?.operation?.defaults?.[key]??
        config.params?.[key]??config.operation?.defaults?.[key]??config[key]??null;
      portOf(node,'in',key,name,m,{multiplicity:many?'many':'one',default:fallback,
        socketUnit:unit,required:false,usage:({audio:'Audio input',trigger:'Excitation event',profile:'Band profile'})[key]??'Optional modulation or operand'});
    }
  }
  function wireItem(id,label,kind,params={}){
    const {id:unused,...config}=wireNodeConfig({id:'node-test',kind,...params});
    add(id,label,'WIRE19',config);
  }
  function studioItem(id,label,kind,params={}){
    const {id:unused,...config}=model.make('e3-test',kind,params);
    add(id,label,'Studio',config);
  }
  function mechanism(id,label,kind){
    const data=model.empty();
    ApexBodies.insert(data,kind);
    const g=model.compile(data,qa.wireStockScope??(()=>false)).data.groups[0];
    const alias=key=>data.nodes.find(n=>n.id===key).kind;
    proxies.push({id,label,inputs:g.inputs.map(i=>({...i,kind:alias(i.id)})),
      outputs:g.outputs.map(id=>({id,kind:alias(id)})),parameters:g.parameters});
  }
  function blipItem(kind,spec,signal) {
    const id='Blip:'+kind+(signal?'@'+signal:''),node=nodes.length;
    const label=spec.label+(signal?' · '+signal:'');
    const config={kind,params:signal?{signal}:{}};
    nodes.push({id,label,engine:'Blip',config});
    const meta=key=>{
      const accepted=[key].flat();
      const unit=({number:'scalar',rate:'ratio/s',flag:'bool'})[key]??key;
      if(accepted.length>1)return {...q.port({unit:null}),accepted};
      if(key==='recording')return {signalClass:'recording',dataType:'selection',accepted};
      return {...q.port({unit}),accepted};
    };
    if(spec.out)portOf(node,'out','out',label,meta(signal?spec.out(config.params):spec.out),{multiplicity:'fan-out',rate:'Captured event'});
    for(const [key,tag] of Object.entries(spec.ports))portOf(node,'in',key,key,meta(tag),{multiplicity:'one',required:false,usage:'Connect for detector operation',rate:'Captured event'});
  }
  const original={nodes:wire.nodes,routes:wire.routes,studio:studioProbe.current()};
  function restore(){
    wire.nodes=original.nodes;wire.routes=original.routes;studioProbe.reset(original.studio);
  }
  document.querySelector('#wireToolbarAdd').click();
  const menu=Array.from(document.querySelector('#wireQuickResults').options,o=>[o.value,o.textContent]);
  document.querySelector('#wireQuickCancel').click();
  try{
    wire.routes=[];
    for(const [id,label] of menu){
      const [group,k]=id.split(':');
      if(group==='Control')add(id,label,'WIRE19',null,k);
      else if(group==='Node')wireItem(id,label,k);
      else if(group==='WIRE19 temporal')wireItem(id,label,'temporal',{temporal:{op:k}});
      else if(group==='WIRE19 operators')wireItem(id,label,'foundation',{operation:{op:k}});
      else if(group==='Studio mechanisms')mechanism(id,label,k);
      else studioItem(id,label,k);
    }
    for(const [op,{label}] of Object.entries(ops.operations)){
      if(op!=='constant')studioItem('Studio Control:foundation@'+op,label,'foundation',{operation:ops.configure(op)});
    }
    for(const [kind,options] of [['collection',col.arrayKinds],['collectionValue',col.valueKinds]]){
      for(const [op,label] of Object.entries(options)){
        if(col.configure(kind).op!==op)studioItem('Studio Collections:'+kind+'@'+op,label,kind,{collection:col.configure(kind,op)});
      }
    }
    for(const [profile,spec] of Object.entries(q.derivativeProfiles)){
      if(profile!=='throttle-ratio')wireItem('Node:typedRate@'+profile,'Typed Rate · '+profile,'typedRate',{profile});
    }
    for(const referenceUnit of Object.keys(q.magnitudeOptions)){
      if(referenceUnit===q.magnitudeDefault)continue;
      wireItem('Node:magnitude@'+referenceUnit,'MagnitudeIn · '+referenceUnit,'magnitude',{referenceUnit});
      studioItem('Studio Control:magnitude@'+referenceUnit,'MagnitudeIn · '+referenceUnit,'magnitude',{referenceUnit});
    }
    for(const unit of Object.keys(qa.wireUnits)){
      if(unit!=='ratio')wireItem('Node:constant@'+unit,'Constant · '+unit,'constant',{unit});
    }
    const throttle={unit:'ratio',quantity:'Throttle opening'};
    const operation={op:'mapRange',ports:{a:throttle,low:{unit:'Hz',quantity:'Filter cutoff'}},defaults:{low:220,high:6100}};
    wireItem('WIRE19 operators:mapRange@pedal','Throttle to filter','foundation',{operation});
    studioItem('Studio Control:foundation@pedal','Throttle to filter','foundation',{operation});
    wireItem('Node:map@seconds','Duration map','map',{unit:'s',inputUnit:'s'});
    for(const [kind,spec] of Object.entries(ApexBlip.definitions)){
      if(kind==='input')for(const signal of ApexBlip.config.input.signal)blipItem(kind,spec,signal);
      else blipItem(kind,spec);
    }
    for(const kind of qa.wireKinds.keys())if(!nodes.some(n=>n.engine==='WIRE19'&&n.config?.kind===kind))missing.push('WIRE19 '+kind);
    for(const kind of Object.keys(model.types))if(!nodes.some(n=>n.engine==='Studio'&&n.config?.kind===kind))missing.push('Studio '+kind);
  }finally{restore();}
  const byName=Object.groupBy(menu,([,label])=>label);
  const duplicates=Object.entries(byName).filter(([,values])=>values.length>1).map(([label,values])=>({label,ids:values.map(([id])=>id)}));
  window.matrixFixture={nodes,inputs,outputs,menu,duplicates,proxies,missing,configurations};
  window.matrixTools={scene,restore};
})();
