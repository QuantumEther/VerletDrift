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
    panner:processor('Stereo panner',['pan']),output:{...processor('Patch output',['gain']),out:null,params:{gain:1}}
  };
  Object.assign(fields,{
    mix:field('Wet balance',.35,0,1,.01,true), time:field('Delay · s',.22,.012,1.5,.001,true),
    threshold:field('Threshold · dB',-18,-60,0,.1,true), drive:field('Drive',2,1,12,.1,true),
    frequency:field('Frequency · Hz',.42,.02,12,.01,true), release:field('Release · s',.3,.01,3,.01),
    transpose:field('Transposition limit · st',24,0,48,1), q:field('Resonance · Q',.7,.1,12,.1,true)
  });
  Object.assign(types,{
    recorded:{label:'Recorded engine',group:'Engine taps',out:'audio'},
    pre:{label:'Engine pre-FX',group:'Engine taps',out:'audio'},
    post:{label:'Engine post-FX',group:'Engine taps',out:'audio'},
    blend:{...processor('Crossfade',['mix']),second:true},
    delay:processor('Delay · wet',['time']),verb:processor('Room reverb · wet'),
    dynamics:processor('Compressor',['threshold']),saturate:processor('Saturation',['drive']),
    filter:{...processor('Multimode filter',['cutoff','q']),enums:{mode:{lowpass:'Low-pass',highpass:'High-pass',bandpass:'Band-pass',notch:'Notch'}}},
    curve:{label:'Curve mapper',group:'Control',out:scalar,numeric:['value'],settings:['min','max','low','high'],
      params:{min:0,max:1,low:0,high:1,points:[[0,0],[.5,.24],[1,1]]},
      enums:{interpolation:{smooth:'Smooth',linear:'Linear'},outside:{clamp:'Clamp',extend:'Extrapolate'}}},
    lfo:{label:'Sine LFO',group:'Control',out:scalar,settings:['frequency'],unit:'ratio'}
  });
  Object.assign(types.sample.enums,{play:{once:'One-shot',hold:'Sustain until release'},loop:{off:'No loop',on:'Loop full recording'},tuning:{nearest:'Nearest root',native:'Native pitch'}});
  types.sample.settings=['release','transpose'];
  Object.assign(fields,{
    track:field('MIDI track · −1 = all',-1,-1,255,1),channel:field('MIDI channel · 0 = all',0,0,16,1),
    noteLow:field('Lowest MIDI note',0,0,127,1),noteHigh:field('Highest MIDI note',127,0,127,1),
    confidence:field('Minimum estimated confidence',.72,0,1),interval:field('Minimum interval · s',2.4,0,20),
    accent:field('Minimum toll velocity',.55,0,1),intervalSemitones:field('Bass interval · st',0,-12,12,1),
    tailScale:field('Tail retention',1,0,1),voices:field('Voice allocation',12,1,24,1),tilt:field('Band tilt',0,-1,1,.01,true)
  });
  Object.assign(types.midi,{label:'Musical input',settings:['track','channel','noteLow','noteHigh','confidence','interval','accent','intervalSemitones'],
    enums:{source:{any:'All musical sources',global:'Shared imported MIDI',recording:'Shared analyzed audio',phrase:'Patch phrase',manual:'Manual notes'},
      interpretation:{direct:'Direct notes',toll:'Sparse accents',bass:'Folded bass'}}});
  types.sample.enums.play.natural='Natural one-shot · full recording';
  types.sample.settings.push('voices','tailScale');
  Object.assign(types,{
    analyzer:{...processor('Band energy analyzer'),group:'Spectral',out:'spectrum'},
    mask:{label:'Spectral tilt',group:'Spectral',profile:true,out:'spectrum',numeric:['tilt']},
    imprint:{...processor('Spectral imprint',['mix']),profile:true,group:'Spectral'}
  });
  const quantity=window.ApexQuantities;
  types.magnitude={label:'MagnitudeIn · Studio',group:'Control',out:scalar,numeric:['value'],
    enums:{referenceUnit:quantity.magnitudeOptions},params:{referenceUnit:quantity.magnitudeDefault}};
  types.foundation={label:'Typed operation · Studio',group:'Control',out:scalar,
    params:{operation:window.ApexOperations.configure('constant')}};
  const collections=window.ApexCollections;
  for(const [kind,label,out] of [
    ['editableTable','Editable Table','collection'],
    ['collection','Collection Transform','collection'],
    ['collectionValue','Collection Value','control']
  ])types[kind]={label,group:'Collections',out,params:{collection:collections.configure(kind)}};
  const own=(x,k)=>Object.hasOwn(x,k);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const idRule=/^e3-[A-Za-z0-9_-]{1,48}$/;
  const ports=node=>{
    const kind=typeof node==='string'?node:node.kind;
    if(collections.isKind(kind)){
      const plan=node.collectionPlan??collections.compile(kind,node.params?.collection??types[kind].params.collection);
      return plan.keys.map(key=>{
        const spec=plan.inputs[key];
        return {key,name:spec.name+' · '+spec.displayUnit,unit:spec.signalClass};
      });
    }
    if(kind==='foundation'){
      const compiled=node.foundation??window.ApexOperations.compile(node.params?.operation??types.foundation.params.operation);
      return window.ApexOperations.operations[compiled.config.op].inputs.map(spec=>{
        const input=compiled.inputs[spec.key];
        return {key:spec.key,name:spec.label+' · '+(input.displayUnit??input.unit),unit:scalar};
      });
    }
    const t=types[kind], result=(t.numeric??[]).map(key=>({key,name:fields[key]?.label??(kind==='magnitude'?'Quantity input':'Value'),unit:scalar}));
    if(t.profile)result.unshift({key:'profile',name:'Band-energy profile',unit:'spectrum'});
    if(t.second)result.unshift({key:'wet',name:'B input',unit:'audio',many:true});
    if(t.event)result.unshift({key:'trigger',name:'Trigger',unit:'event',many:true});
    if(t.audio)result.unshift({key:'audio',name:t.second?'A input':'Audio in',unit:'audio',many:true});
    return result;
  };
  function make(id,kind,params={},muted=false){
    const t=types[kind];
    const numbers=Object.fromEntries([...(t.numeric??[]),...(t.settings??[])].filter(k=>fields[k]).map(k=>[k,fields[k].value]));
    const enums=Object.fromEntries(Object.entries(t.enums??{}).map(([k,options])=>[k,Object.keys(options)[0]]));
    return {id,kind,params:{...numbers,...enums,...t.params,...(kind==='sample'?{bank:'Local',sampleFile:''}:{}),...params},muted};
  }
  const link=(source,target,port)=>({source,target,port});
  const edgeID=({source,target,port})=>source+'>'+target+':'+port;
  const empty=()=>({version:4,name:'Untitled composition',nodes:[],links:[],positions:{},collapsed:[],groups:[],banks:[]});
  function compile(raw,stockExists) {
    if(!object(raw)||![3,4,5,6,7].includes(raw.version)||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>64||
      !Array.isArray(raw.nodes)||raw.nodes.length>48||!Array.isArray(raw.links)||raw.links.length>120)throw Error('Invalid Stage III graph or graph limit exceeded');
    const nodes=new Map();
    const positions={},collapsed=[];
    for(const n of raw.nodes){
      if(!object(n)||typeof n.id!=='string'||!idRule.test(n.id)||nodes.has(n.id)||!own(types,n.kind)||
        (n.muted!==undefined&&typeof n.muted!=='boolean')||!object(n.params))throw Error('Invalid or duplicate acoustic node');
      const value=make(n.id,n.kind,{},n.muted);
      for(const [key,param] of Object.entries(n.params)){
        if(!own(value.params,key))throw Error('Unknown parameter '+key);
        if(key==='operation'&&n.kind==='foundation'){
          value.params.operation=window.ApexOperations.normalize(param);
          continue;
        }
        if(key==='collection'&&collections.isKind(n.kind)){
          value.params.collection=collections.compile(n.kind,param).config;
          continue;
        }
        if(key==='points'){
          if(!Array.isArray(param)||param.length<2||param.length>16||param.some((p,i)=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>1)||i&&p[0]<=param[i-1][0])||param[0][0]!==0||param.at(-1)[0]!==1)throw Error('Curve points must span 0–1 in increasing order');
        }else if(key==='sampleFile'){
          if(typeof param!=='string'||param.length>255)throw Error('Invalid sample filename');
        }else if(key==='bank'){
          if(typeof param!=='string'||!param.trim()||param.length>64)throw Error('Invalid bank name');
        }else if(fields[key]){
          const {min,max}=fields[key];
          if(!Number.isFinite(param)||param<min||param>max)throw Error('Out of range: '+fields[key].label);
        }else if(!own(types[n.kind].enums[key],param))throw Error('Unknown instrument setting');
        value.params[key]=param;
      }
      if(['map','curve'].includes(n.kind)&&value.params.min===value.params.max)throw Error('Map Range endpoints must differ');
      if(n.kind==='foundation'){
        const compiled=window.ApexOperations.compile(value.params.operation);
        value.params.operation=compiled.config;
        Object.defineProperty(value,'foundation',{value:compiled});
      }
      if(collections.isKind(n.kind)){
        const plan=collections.compile(n.kind,value.params.collection);
        value.params.collection=plan.config;
        Object.defineProperties(value,{collectionPlan:{value:plan},collectionScratch:{value:{}},
          collectionCache:{value:{snapshot:null,result:undefined}}});
      }
      value.bypass=n.bypass===true;
      if(n.title!==undefined){if(!short(n.title,64))throw Error('Invalid node name');value.title=n.title;}
      nodes.set(n.id,value);
    }
    if(object(raw.positions))for(const [id,pos] of Object.entries(raw.positions)){
      if((nodes.has(id)||stockExists(id)||(raw.groups??[]).some(g=>g?.id===id))&&Array.isArray(pos)&&pos.length===2&&pos.every(n=>Number.isFinite(n)&&Math.abs(n)<=2000))positions[id]=pos.slice();
    }
    if(Array.isArray(raw.collapsed))for(const id of new Set(raw.collapsed))if(nodes.has(id)||stockExists(id))collapsed.push(id);
    const links=[],incoming=new Map(),modulation=new Map(),routes=new Map(),unique=new Set(),audioOutputs=new Map();
    const outputType=(id)=>nodes.has(id)?types[nodes.get(id).kind].out:stockExists(id)?scalar:null;
    for(const row of raw.links){
      if(!object(row)||typeof row.source!=='string'||typeof row.target!=='string'||typeof row.port!=='string'||
        (row.muted!==undefined&&typeof row.muted!=='boolean'))throw Error('Invalid connection');
      const {source,target,port,muted=false}=row,b=nodes.get(target);
      const type=outputType(source),destination=b&&ports(b).find(p=>p.key===port);
      if(!type||type!==destination?.unit||source===target)throw Error('Choose compatible sockets of the same signal type');
      const id=edgeID(row),inlet=target+':'+port;
      if(unique.has(id))throw Error('Cable is already connected');
      unique.add(id);
      if((type===scalar||type==='spectrum'||type==='collection')&&incoming.has(inlet))throw Error('Remove the existing modulation cable first');
      if(type===scalar||type==='spectrum'||type==='collection')incoming.set(inlet,source);
      if(type==='audio'){
        if(!audioOutputs.has(source))audioOutputs.set(source,[]);
        audioOutputs.get(source).push(target);
      }
      const level=row.level??1;
      if(!Number.isFinite(level)||level<0||level>1)throw Error('Branch gain must be between 0 and 1');

      const foundation=b.kind==='foundation'||nodes.get(source)?.kind==='foundation'||
        collections.isKind(b.kind)||collections.isKind(nodes.get(source)?.kind)||
        (!nodes.has(source)&&stockExists.quantity?.(source)?.requiresQuantity===true);
      const prepared=row.binding===undefined&&!foundation&&b.kind!=='magnitude'?{}:window.ApexQuantities.prepare(row.binding,
        nodes.has(source)?window.ApexQuantities.studioPort(window.ApexStudioModel,nodes.get(source)):
          stockExists.quantity?.(source)??window.ApexQuantities.port(),
        window.ApexQuantities.studioPort(window.ApexStudioModel,b,port));
      if(foundation&&type===scalar&&row.binding===undefined)
        throw Error('Typed operation cables need a saved, verified binding. Reconnect the sockets to author it.');
      const edge={id,source,target,port,type,muted,level,...prepared};
      links.push(edge);
      if(type===scalar||type==='collection')modulation.set(inlet,edge);
      if(type==='event'){
        const kind=nodes.get(source).kind;
        if(!routes.has(kind))routes.set(kind,[]);
        routes.get(kind).push(edge);
      }
    }
    const visiting=new Set(),done=new Set(),adj=new Map();
    for(const l of links){if(!adj.has(l.source))adj.set(l.source,[]);adj.get(l.source).push(l.target);}
    function visit(id){
      if(visiting.has(id))throw Error('Feedback loops are disabled');
      if(done.has(id))return;
      visiting.add(id);for(const child of adj.get(id)??[])visit(child);
      visiting.delete(id);done.add(id);
    }
    for(const id of nodes.keys())visit(id);
    if([...nodes.values()].filter(n=>['analyzer','imprint'].includes(n.kind)).length>8)throw Error('Use at most eight spectral analyzers and imprints per patch');
    const groups=validateGroups(raw.groups??[],nodes,links);
    const banks=raw.banks??[];
    if(!Array.isArray(banks)||banks.length>12||banks.some(b=>!short(b.name,64)||!Array.isArray(b.entries)||b.entries.length>48||
      b.entries.some(e=>!short(e.file,255)||(e.verifiedRoot!==undefined&&typeof e.verifiedRoot!=='boolean')||!Number.isInteger(e.root)||e.root<0||e.root>127))||new Set(banks.map(b=>b.name)).size!==banks.length)throw Error('Invalid bank metadata');
    if(raw.frames!==undefined&&(!Array.isArray(raw.frames)||raw.frames.length>16))throw Error('Frame limit is 16');
    const frameIds=new Set();
    const frames=(raw.frames??[]).map(f=>{
      if(!f||!/^frame-[a-z0-9-]{1,40}$/.test(f.id)||frameIds.has(f.id)||!short(f.name,64)||
        !Array.isArray(f.members)||f.members.length>48||f.members.some(id=>typeof id!=='string'))throw Error('Invalid visual frame');
      frameIds.add(f.id);
      return {id:f.id,name:f.name,members:[...new Set(f.members)].filter(id=>nodes.has(id)||groups.some(g=>g.id===id))};
    }).filter(f=>f.members.length);
    const score=raw.score??null;
    if(score!==null&&(!Array.isArray(score)||score.length>4096||score.some((n,i)=>
      !n||!Number.isFinite(n.start)||!Number.isFinite(n.end)||n.start<0||n.end<=n.start||n.end>14400||
      !Number.isInteger(n.n)||n.n<0||n.n>127||!Number.isFinite(n.vel)||n.vel<0||n.vel>1||(i&&n.start<score[i-1].start))))throw Error('Invalid note sequence');
    const saved=links.map(({source,target,port,muted,level,binding},i)=>{
      const pts=raw.links[i].points??[];
      if(!Array.isArray(pts)||pts.length>8||pts.some(p=>!position(p)))throw Error('Invalid reroute points');
      return {source,target,port,muted,level,...(binding?{binding}:{}),...(pts.length?{points:pts}: {})};
    });
    const mechanisms={};
    for(const [name,settings] of Object.entries(raw.mechanisms??{})){
      if(!Object.hasOwn(window.ApexBodies?.shared??{},name)||!object(settings))throw Error('Unknown acoustic mechanism');
      const values={...window.ApexBodies.apiDefaults};
      for(const [key,v] of Object.entries(settings)){
        if(!own(values,key)||!Number.isFinite(v)||v<(key==='pan'?-1:0)||v>(key==='brightness'?2:1))throw Error('Invalid mechanism control');
        values[key]=v;
      }
      mechanisms[name]=values;
    }
    return {nodes,links,modulation,routes,audioOutputs,data:{version:[...nodes.values()].some(n=>collections.isKind(n.kind))?7:[...nodes.values()].some(n=>n.kind==="foundation")?6:saved.some(e=>e.binding)||[...nodes.values()].some(n=>n.kind==="magnitude")?5:4,name:raw.name,nodes:[...nodes.values()],links:saved,positions,collapsed,groups,banks,frames,...(Object.keys(mechanisms).length?{mechanisms}:{}),...(score?{score}:{})}};
  }
  const short=(s,len)=>typeof s==='string'&&s.trim().length>0&&s.length<=len;
  const position=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=20000);
  function validateGroups(groups,nodes,links){
    if(!Array.isArray(groups)||groups.length>24)throw Error('Group limit is 24');
    const by=new Map(),owner=new Map();
    for(const g of groups){
      if(!g||!/^grp-[A-Za-z0-9_-]{1,40}$/.test(g.id)||by.has(g.id)||!short(g.name,64)||typeof g.description!=='string'||g.description.length>400||!Array.isArray(g.members)||!g.members.length||g.members.length>72)throw Error('Invalid group');
      by.set(g.id,g);
      for(const id of g.members){if(owner.has(id))throw Error('Each component belongs to one group');owner.set(id,g.id);}
    }
    for(const id of owner.keys()){
      if(!by.has(id)&&!nodes.has(id))throw Error('Unknown group member');
      const seen=new Set();for(let k=id;k;k=owner.get(k)){if(seen.has(k))throw Error('Recursive group');seen.add(k);}
    }
    for(const g of groups){
      const inside=id=>{for(let k=id;k;k=owner.get(k))if(owner.get(k)===g.id)return true;return false;};
      const valid=(a,test)=>Array.isArray(a)&&a.length<=120&&a.every(test);
      if(!valid(g.inputs,x=>x&&inside(x.id)&&nodes.has(x.id)&&ports(nodes.get(x.id)).some(p=>p.key===x.port))||
        !valid(g.outputs,id=>inside(id)&&nodes.has(id)&&types[nodes.get(id).kind].out)||
        !valid(g.parameters,x=>x&&inside(x.id)&&nodes.has(x.id)&&own(nodes.get(x.id).params,x.key)))throw Error('Invalid group interface');
      if(g.outputNames!==undefined&&(!object(g.outputNames)||
        Object.entries(g.outputNames).some(([id,name])=>!g.outputs.includes(id)||!short(name,64))))
        throw Error('Invalid group output name');
      for(const input of g.inputs)if(input.name!==undefined&&!short(input.name,64))
        throw Error('Invalid group input name');
      for(const parameter of g.parameters){
        if((parameter.name!==undefined&&!short(parameter.name,64))||
          (parameter.description!==undefined&&(typeof parameter.description!=='string'||parameter.description.length>240))||
          (parameter.category!==undefined&&!short(parameter.category,40))||
          (parameter.main!==undefined&&typeof parameter.main!=='boolean')||
          (parameter.main&&!fields[parameter.key])||
          (parameter.control!==undefined&&!['number','slider'].includes(parameter.control)))
          throw Error('Invalid exposed group parameter metadata');
      }
      for(const l of links){
        if(inside(l.target)&&!inside(l.source)&&!g.inputs.some(x=>x.id===l.target&&x.port===l.port))throw Error('Expose the connected group input first');
        if(inside(l.source)&&!inside(l.target)&&!g.outputs.includes(l.source))throw Error('Expose the connected group output first');
      }
    }
    return structuredClone(groups);
  }
  function curve(p,v){
    let x=(v-p.min)/(p.max-p.min);
    if(p.outside==='clamp')x=clamp(x,0,1);
    const points=p.points,i=points.findIndex(q=>q[0]>=x);
    const j=i<0?points.length-1:Math.max(1,i),a=points[j-1],b=points[j];
    let t=(x-a[0])/(b[0]-a[0]);
    if(p.interpolation==='smooth'&&t>=0&&t<=1)t=t*t*(3-2*t);
    return p.low+(p.high-p.low)*(a[1]+(b[1]-a[1])*t);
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
  demos.push(demo('Engine in the room','Start the fixture. Compare Original and Patch only. Parallel adds only the room return.',
    [n('engine','pre'),n('room','verb'),n('wet','gain',{gain:.48}),n('out','output')],
    [e('engine','room','audio'),e('room','wet','audio'),e('wet','out','audio')]),
    demo('Split bronze','Strike the bell. Its dry voice and delayed reflection meet at the crossfade.',
    [n('hand','manual'),n('bronze','resonator',{decay:3.6}),n('echo','delay',{time:.31}),n('mix','blend'),n('out','output')],
    [e('hand','bronze','trigger'),e('bronze','mix','audio'),e('bronze','echo','audio'),e('echo','mix','wet'),e('mix','out','audio')]),
    demo('Breathing glass','Strike the glass. An editable curve shapes a slow pitch movement while the glass rings.',
    [n('hand','manual'),n('pulse','lfo'),n('shape','curve',{high:8}),n('glass','resonator',{sound:'glass',decay:8}),n('out','output')],
    [e('hand','glass','trigger'),e('pulse','shape','value'),e('shape','glass','bend'),e('glass','out','audio')]));
  demos[5]=demo('Parallel Engine Processing','Start fixture engine, then choose Patch only. Solo a cable to compare the filtered direct branch with the delay return.',
    [n('engine','pre'),n('tone','filter',{cutoff:820}),n('echo','delay',{time:.14}),n('return','gain',{gain:.23}),n('sum','mixer',{gain:.68}),n('out','output')],
    [e('engine','tone','audio'),e('engine','echo','audio'),e('echo','return','audio'),e('return','sum','audio'),e('tone','sum','audio'),e('sum','out','audio')]);
  const group=(id,name,description,members,inputs,outputs,parameters)=>({id:'grp-'+id,name,description,
    members:members.map(k=>k.startsWith('grp-')?k:'e3-'+k),inputs:inputs.map(([id,port])=>({id:'e3-'+id,port})),outputs:outputs.map(k=>'e3-'+k),
    parameters:parameters.map(([id,key])=>({id:'e3-'+id,key}))});
  const live=demo('Living Mechanical Resonance','Fire a strike or engage a gear. Hold throttle and raise RPM while the plate rings. Enter the group to edit its three vehicle mappings.',
    [n('hand','manual'),n('gear','gear'),n('rpm','rpm'),n('throttle','throttle'),n('load','load'),n('pitch','curve',{min:800,max:6500,low:-4,high:12}),
      n('cut','curve',{low:330,high:4300}),n('res','curve',{low:.5,high:5}),n('amp','map',{max:1,low:.35,high:1}),n('plate','resonator',{sound:'plate',decay:7}),
      n('filter','filter'),n('out','output')],
    [e('hand','plate','trigger'),e('gear','plate','trigger'),e('rpm','pitch','value'),e('throttle','cut','value'),e('load','res','value'),e('load','amp','value'),
      e('amp','plate','amplitude'),e('pitch','plate','bend'),e('plate','filter','audio'),e('cut','filter','cutoff'),e('res','filter','q'),e('filter','out','audio')]);
  live.patch.groups=[group('body','Mechanical body','Plate and filter driven by RPM, throttle and load.',
    ['pitch','cut','res','amp','plate','filter'],[['plate','trigger'],['pitch','value'],['cut','value'],['res','value'],['amp','value']],['filter'],[['plate','decay'],['pitch','high']])];
  const nonlinear=demo('Nonlinear Acoustic Mapping','Start the fixture in Patch only. The engine stays dark until mid-range, then opens sharply. Select Curve mapper to reshape the transition.',
    [n('rpm','rpm'),n('engine','recorded'),n('knee','curve',{min:850,max:6500,low:180,high:5050,points:[[0,0],[.48,.04],[.70,.8],[1,1]]}),n('filter','filter',{q:1.6}),n('out','output')],
    [e('rpm','knee','value'),e('knee','filter','cutoff'),e('engine','filter','audio'),e('filter','out','audio')]);
  const instrument=demo('User-Created Instrument','Play MIDI phrase for the generated Workshop bank. Enter Keyed body, then Sampler to substitute a local bank. Group controls set attack, decay and brightness.',
    [n('keys','midi'),n('sample','sample',{sound:'local',bank:'Workshop',note:'follow',decay:1.4}),
      n('lfo','lfo',{frequency:.7}),n('shape','curve',{low:700,high:3700}),n('filter','filter'),n('out','output')],
    [e('keys','sample','trigger'),e('sample','filter','audio'),e('lfo','shape','value'),e('shape','filter','cutoff'),e('filter','out','audio')]);
  instrument.patch.groups=[
    group('sampler','Sampler','Root-mapped sample excitation and envelope.',['sample'],[['sample','trigger']],['sample'],[['sample','attack'],['sample','decay']]),
    group('instrument','Keyed body','Sample instrument with moving spectral brightness.',['grp-sampler','lfo','shape','filter'],[['sample','trigger']],['filter'],[['sample','attack'],['sample','decay'],['shape','high']])];
  const ab=demo('Acoustic Comparison','Start the fixture in Original cockpit. Choose Cockpit + wet returns for the room send, or Patch only for the reflections alone. Solo either cable.',
    [n('engine','post'),n('room','verb'),n('wet','gain',{gain:.48}),n('out','output')],
    [e('engine','room','audio'),e('room','wet','audio'),e('wet','out','audio')]);
  demos.push(live,nonlinear,instrument,ab);
  window.ApexStudioModel={curve,fields,types,ports,make,empty,compile,migrate,link,edgeID,demos,clamp};
})();
