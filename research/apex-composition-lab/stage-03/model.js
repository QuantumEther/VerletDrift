(() => {
  'use strict';
  const scalar='control';
  const field=(label,value,min,max,step=.01,live=false)=>({label,value,min,max,step,live});
  const fields={
    intensity:field('Excitation',.55,0,1), attack:field('Attack · s',.008,.003,1,.001),
    decay:field('Decay · s',2.8,.025,10,.025), pitch:field('Strike pitch · st',0,-36,36,1),
    amplitude:field('Amplitude',1,0,1,.01,true), bend:field('Live pitch · st',0,-24,24,.1,true),
    cutoff:field('Cutoff · Hz',1800,40,16000,1,true), pan:field('Pan',0,-1,1,.01,true),
    gain:field('Gain',.8,0,1,.01,true),
    min:field('Input low',0,-20000,20000,1), max:field('Input high',320,-20000,20000,1),
    low:field('Output low',.22,-20000,20000,.01), high:field('Output high',1,-20000,20000,.01)
  };
  const event=label=>({label,group:'Events',out:'event'});
  const physical=(label,unit)=>({label,group:'Vehicle',out:scalar,unit});
  const voice=(label,sounds,params={})=>({label,group:'Voices',out:'audio',event:true,
    numeric:['intensity','attack','decay','pitch','amplitude','bend'],
    enums:{sound:sounds,note:{fixed:'Fixed pitch',follow:'Follow MIDI notes'}},params});
  const processor=(label,numeric=[],params={})=>({label,group:'Audio',out:'audio',audio:true,numeric,params});
  const types={
    gear:event('Gear engagement'),redline:event('Redline crossing'),clutch:event('Clutch release'),manual:event('Manual trigger'),midi:event('MIDI notes'),
    torque:physical('Engine torque','N·m'),rpm:physical('Engine RPM','rpm'),throttle:physical('Throttle','ratio'),
    load:physical('Engine load','ratio'),speed:physical('Vehicle speed','km/h'),
    map:{label:'Event Map Range',group:'Control',out:scalar,numeric:['value'],settings:['min','max','low','high']},
    resonator:voice('Modal resonator',{bell:'Church bell',plate:'Steel plate',glass:'Glass'}),
    sample:voice('Sample playback',{felt:'Felt strike',air:'Air tick',local:'Local bank'},{decay:.42}),
    gain:processor('Gain',['gain']), mixer:processor('Mixer',['gain']),
    lowpass:processor('Low-pass filter',['cutoff']),highpass:processor('High-pass filter',['cutoff'],{cutoff:250}),
    panner:processor('Stereo panner',['pan']),output:{...processor('Event audio output',['gain']),out:null,params:{gain:1}}
  };
  const own=(x,k)=>Object.hasOwn(x,k);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const idRule=/^e3-[A-Za-z0-9_-]{1,48}$/;
  const ports=kind=>{
    const t=types[kind], result=(t.numeric??[]).map(key=>({key,name:fields[key]?.label??'Value',unit:scalar}));
    if(t.event)result.unshift({key:'trigger',name:'Trigger',unit:'event'});
    if(t.audio)result.unshift({key:'audio',name:'Audio in',unit:'audio'});
    return result;
  };
  function make(id,kind,params={},muted=false){
    const t=types[kind];
    const numbers=Object.fromEntries([...(t.numeric??[]),...(t.settings??[])].filter(k=>fields[k]).map(k=>[k,fields[k].value]));
    const enums=Object.fromEntries(Object.entries(t.enums??{}).map(([k,options])=>[k,Object.keys(options)[0]]));
    return {id,kind,params:{...numbers,...enums,...t.params,...(kind==='sample'?{bank:'Local'}:{}),...params},muted};
  }
  const link=(source,target,port)=>({source,target,port});
  const edgeID=({source,target,port})=>source+'>'+target+':'+port;
  const empty=()=>({version:3,name:'Untitled composition',nodes:[],links:[],positions:{},collapsed:[]});
  function compile(raw,stockExists) {
    if(!object(raw)||raw.version!==3||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>64||
      !Array.isArray(raw.nodes)||raw.nodes.length>48||!Array.isArray(raw.links)||raw.links.length>120)throw Error('Invalid Stage III graph or graph limit exceeded');
    const nodes=new Map();
    const positions={},collapsed=[];
    for(const n of raw.nodes){
      if(!object(n)||typeof n.id!=='string'||!idRule.test(n.id)||nodes.has(n.id)||!own(types,n.kind)||
        (n.muted!==undefined&&typeof n.muted!=='boolean')||!object(n.params))throw Error('Invalid or duplicate acoustic node');
      const value=make(n.id,n.kind,{},n.muted);
      for(const [key,param] of Object.entries(n.params)){
        if(!own(value.params,key))throw Error('Unknown parameter '+key);
        if(key==='bank'){
          if(typeof param!=='string'||!param.trim()||param.length>64)throw Error('Invalid bank name');
        }else if(fields[key]){
          const {min,max}=fields[key];
          if(!Number.isFinite(param)||param<min||param>max)throw Error('Out of range: '+fields[key].label);
        }else if(!own(types[n.kind].enums[key],param))throw Error('Unknown instrument setting');
        value.params[key]=param;
      }
      if(n.kind==='map'&&value.params.min===value.params.max)throw Error('Map Range endpoints must differ');
      nodes.set(n.id,value);
    }
    if(object(raw.positions))for(const [id,pos] of Object.entries(raw.positions)){
      if((nodes.has(id)||stockExists(id))&&Array.isArray(pos)&&pos.length===2&&pos.every(n=>Number.isFinite(n)&&Math.abs(n)<=2000))positions[id]=pos.slice();
    }
    if(Array.isArray(raw.collapsed))for(const id of new Set(raw.collapsed))if(nodes.has(id)||stockExists(id))collapsed.push(id);
    const links=[],incoming=new Map(),modulation=new Map(),routes=new Map(),unique=new Set(),audioOutputs=new Map();
    const outputType=(id)=>nodes.has(id)?types[nodes.get(id).kind].out:stockExists(id)?scalar:null;
    for(const row of raw.links){
      if(!object(row)||typeof row.source!=='string'||typeof row.target!=='string'||typeof row.port!=='string'||
        (row.muted!==undefined&&typeof row.muted!=='boolean'))throw Error('Invalid connection');
      const {source,target,port,muted=false}=row,b=nodes.get(target);
      const type=outputType(source),destination=b&&ports(b.kind).find(p=>p.key===port);
      if(!type||type!==destination?.unit||source===target)throw Error('Choose compatible sockets of the same signal type');
      const id=edgeID(row),inlet=target+':'+port;
      if(unique.has(id))throw Error('Cable is already connected');
      unique.add(id);
      if(type===scalar&&incoming.has(inlet))throw Error('Remove the existing modulation cable first');
      if(type===scalar)incoming.set(inlet,source);
      if(type==='audio'){
        if(audioOutputs.has(source))throw Error('Audio outputs accept one route. Use a mixer to sum voices.');
        audioOutputs.set(source,target);
      }
      const edge={id,source,target,port,type,muted};
      links.push(edge);
      if(type===scalar)modulation.set(inlet,edge);
      if(type==='event'){
        const kind=nodes.get(source).kind;
        if(!routes.has(kind))routes.set(kind,[]);
        routes.get(kind).push(edge);
      }
    }
    for(const n of nodes.values()){
      const seen=new Set();
      for(let id=n.id;id;id=audioOutputs.get(id)||incoming.get(id+':value')){
        if(seen.has(id))throw Error('Feedback loops are disabled');
        seen.add(id);
      }
    }
    return {nodes,links,modulation,routes,audioOutputs,data:{version:3,name:raw.name,nodes:[...nodes.values()],
      links:links.map(({source,target,port,muted})=>({source,target,port,muted})),positions,collapsed}};
  }

  function migrate(raw) {
    if(!raw||raw.version!==1||!Array.isArray(raw.nodes)||!Array.isArray(raw.links))throw Error('Choose an exported Stage II event patch');
    if(raw.nodes.some(n=>!object(n)||!own(types,n.kind)||types[n.kind].group==='Audio'))throw Error('Unexpected Stage II node');
    let output='e3-s2-output';
    while(raw.nodes.some(n=>'e3-'+n.id===output))output+='-';
    return {...empty(),name:raw.name,nodes:[...raw.nodes.map(n=>make('e3-'+n.id,n.kind,n.params)),make(output,'output')],
      links:[...raw.links.map(r=>link('e3-'+r.from,'e3-'+r.to,r.port)),
        ...raw.nodes.filter(n=>types[n.kind]?.event).map(n=>link('e3-'+n.id,output,'audio'))]};
  }

  const n=(id,kind,params)=>make('e3-'+id,kind,params);
  const e=(a,b,p)=>link('e3-'+a,'e3-'+b,p);
  const demo=(name,tip,nodes,links)=>({tip,patch:{...empty(),name,nodes,links}});
  const demos=[
    demo('Torque bell','Audition the bell, or start the fixture and engage first gear. Torque sets each new strike.',
      [n('shift','gear'),n('hand','manual'),n('torque','torque'),n('strength','map'),n('bell','resonator',{decay:4.5}),n('out','output')],
      [e('shift','bell','trigger'),e('hand','bell','trigger'),e('torque','strength','value'),e('strength','bell','intensity'),e('bell','out','audio')]),
    demo('Living resonance','Audition the long bell and hold throttle. Throttle opens the filter and bends the already-ringing note.',
      [n('hand','manual'),n('bell','resonator',{decay:8}),n('cut','map',{max:1,low:190,high:3200}),n('bend','map',{max:1,low:0,high:7}),n('filter','lowpass'),n('out','output')],
      [e('hand','bell','trigger'),link('throttle','e3-cut','value'),link('throttle','e3-bend','value'),e('bend','bell','bend'),
        e('cut','filter','cutoff'),e('bell','filter','audio'),e('filter','out','audio')]),
    demo('Musical vehicle','Play the MIDI phrase, then drive. Vehicle speed moves the sampled notes across the stereo field.',
      [n('notes','midi'),n('instrument','sample',{note:'follow',decay:.65}),n('pan-map','map',{max:22,low:-.7,high:.7}),n('pan','panner'),n('out','output')],
      [e('notes','instrument','trigger'),link('speedPhysical','e3-pan-map','value'),e('pan-map','pan','pan'),
        e('instrument','pan','audio'),e('pan','out','audio')]),
    demo('Acoustic processing chain','Strike both voices. Select a solid audio cable to edit the chain.',
      [n('hand','manual'),n('plate','resonator',{sound:'plate'}),n('air','sample',{sound:'air'}),n('sum','mixer'),n('filter','highpass'),n('gain','gain'),n('out','output')],
      [e('hand','plate','trigger'),e('hand','air','trigger'),e('plate','sum','audio'),e('air','sum','audio'),
        e('sum','filter','audio'),e('filter','gain','audio'),e('gain','out','audio')]),
    demo('Local instrument','Load a bank named Local, then play the phrase or audition the sample node. Assign a root note beside each file.',
      [n('notes','midi'),n('sample','sample',{sound:'local',note:'follow',decay:3}),n('out','output')],
      [e('notes','sample','trigger'),e('sample','out','audio')])
  ];
  window.ApexStudioModel={fields,types,ports,make,empty,compile,migrate,link,edgeID,demos,clamp};
})();
