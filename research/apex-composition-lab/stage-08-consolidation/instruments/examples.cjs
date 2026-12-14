// Author the built-ins with the same type checks as the live editor.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const scope = {structuredClone};
scope.window = scope;
vm.createContext(scope);
for (const file of ['quantities','operations','collections','model']) {
  vm.runInContext(fs.readFileSync(path.join(root,'stage-07',file+'.js'),'utf8'),scope);
}
const {ApexStudioModel:model, ApexQuantities:q} = scope;
const throttle = {unit:'ratio',quantity:'Throttle opening'};
const cutoff = {unit:'Hz',quantity:'Filter cutoff'};
const pitch = {unit:'semitones',quantity:'Pitch interval'};
const rpm = {unit:'rpm',quantity:'Rotational speed'};
const hz = {unit:'Hz',quantity:'Frequency'};
const number = {unit:'scalar',quantity:'Number'};
const ratio = {unit:'ratio',quantity:'Proportion'};
const gain = {unit:'ratio',quantity:'Amplitude gain'};
const id = key=>'e3-'+key;
function build(name,file) {
  const graph = file ? JSON.parse(fs.readFileSync(path.join(root,'stage-07-phase-iv/examples', file+'.json'))) : model.empty();
  graph.version=7;
  graph.name=name;
  function add(key,kind,title,params={},x,y){
    const i=graph.nodes.length;
    graph.nodes.push({...model.make(id(key),kind,params),title});
    graph.positions[id(key)]=[(x??(i%5))*247,(y??Math.floor(i/5))*190];
  }
  function operation(key,title,op,ports,defaults,x,y,clamp=true){
    add(key,'foundation',title,{operation:{op,ports,defaults,...(op==='mapRange'?{clamp}:{})}},x,y);
  }
  function wire(source,target,port){
    graph.links.push(model.link(id(source),id(target),port));
  }
  function save(key){
    for(const link of graph.links){
      if(link.binding)continue;
      const from = graph.nodes.find(n=>n.id===link.source);
      const to = graph.nodes.find(n=>n.id===link.target);
      const binding=q.author(q.studioPort(model,from),q.studioPort(model,to,link.port));
      if(binding)link.binding=binding;
    }
    const {data}=model.compile(graph,()=>false);
    fs.writeFileSync(path.join(root,'stage-08/instruments/examples',key+'.json'),JSON.stringify(data,null,2)+'\n');
  }
  function voice(filter=false,workshop=false,x=0,y=1){
    add('trigger','manual','Strike',{},x,y);
    add('voice',workshop?'sample':'resonator',workshop?'Workshop bronze · A4':'Ringing plate',
      workshop?{sound:'local',bank:'Workshop',sampleFile:'Bronze A4',tuning:'native',decay:2}:{sound:'plate',decay:8},x+1,y);
    wire('trigger','voice','trigger');
    if(filter){
      add('filter','lowpass','Low-pass filter',{},x+2,y);
      wire('voice','filter','audio');
    }
    add('out','output','Patch output',{gain:.42},x+(filter?3:2),y);
    wire(filter?'filter':'voice','out','audio');
  }
  return {operation,wire,add,voice,save,graph};
}
for (const filter of [true,false]){
  const {operation,wire,add,voice,save}=build(filter?'Throttle-controlled filter':'Throttle-controlled pitch');
  add('pedal','throttle','Throttle');
  operation('sweep',filter?'Map Range · cutoff':'Map Range · pitch','mapRange',{a:throttle,low:filter?cutoff:pitch},
    filter?{low:200,high:8000}:{low:0,high:12});
  wire('pedal','sweep','a');
  voice(filter);
  wire('sweep',filter?'filter':'voice',filter?'cutoff':'bend');
  save(filter?'filter':'pitch');
}
{
  const {operation,wire,add,voice,save}=build('Conditional low-RPM response');
  add('rpm','rpm','Engine RPM',{},0,0);
  add('pedal','throttle','Throttle',{},0,1);
  operation('slow','Under 2,000 RPM','lt',{a:rpm},{b:2000},1,0);
  operation('wide','Over 80%','gt',{a:throttle},{b:.8},1,1);
  operation('both','Both conditions','and',{},{},2,0);
  operation('choice','Choose cutoff','select',{yes:cutoff},{yes:6500,no:640},2,1);
  wire('rpm','slow','a');
  wire('pedal','wide','a');
  wire('slow','both','a');
  wire('wide','both','b');
  wire('both','choice','condition');
  voice(true,false,0,2);
  wire('choice','filter','cutoff');
  save('condition');
}
for(const series of [false,true]){
  const {operation,wire,add,voice,save}=build(series?'Harmonic series':'RPM-driven harmonic',series?'harmonics':null);
  if(series){
    add('target','collectionValue','Choose harmonic',{collection:{version:1,op:'at',element:hz,defaults:{index:3}}});
    wire('frequency','target','values');
  }else{
    add('rpm','rpm','Engine RPM');
    operation('rotation','One cycle per revolution','mapRange',{a:rpm,low:hz},{fromHigh:60,high:1},1,0,false);
    operation('target','Harmonic order × 12','multiply',{a:hz,b:number},{b:12});
    wire('rpm','rotation','a');
    wire('rotation','target','a');
  }
  operation('floor','55 Hz minimum','maximum',{a:hz},{b:55});
  operation('ratio','Relative to A4','divide',{a:hz,b:hz},{b:440});
  operation('octaves','Pitch in octaves','log2',{a:ratio},{});
  operation('tune','Octaves → semitones','mapRange',{a:number,low:pitch},{high:12},undefined,undefined,false);
  wire('target','floor','a');
  wire('floor','ratio','a');
  wire('ratio','octaves','a');
  wire('octaves','tune','a');
  voice(false,true,0,series?3:2);
  wire('tune','voice','pitch');
  save(series?'harmonics':'rpm');
}
{
  const {operation,wire,add,voice,save}=build('Nearest resonating rod','nearest-rods');
  add('pedal','throttle','Throttle');
  operation('position','Pedal → position','mapRange',{a:throttle,low:{unit:'m',quantity:'Distance'}},{low:-3,high:8});
  wire('pedal','position','a');
  wire('position','signed-distance','b');
  add('pitches','editableTable','Rod pitches',{collection:{version:1,element:pitch,values:[-12,-5,0,3,7]}});
  for(const [name,element,source] of [['tune',pitch,'pitches'],['level',ratio,'attenuation']]){
    add(name,'collectionValue','Nearest rod · '+name,{collection:{version:1,op:'at',element}});
    wire(source,name,'values');
    wire('nearest',name,'index');
  }
  operation('amplitude','Falloff → amplitude','mapRange',{a:ratio,low:gain},{high:.7});
  wire('level','amplitude','a');
  voice(false,false,0,3);
  wire('tune','voice','bend');
  wire('amplitude','voice','amplitude');
  save('rods');
}
{
  const {wire,add,save,graph}=build('Twin filter groups');
  add('pedal','throttle','Throttle',{},0,0);
  add('hand','manual','Strike both',{},0,1);
  add('out','output','Patch output',{gain:.28},2,0);
  for(const [index,side] of ['A','B'].entries()){
    const map='map'+side, tone='tone'+side, filter='filter'+side;
    add(map,'map','Throttle → Hz',{min:0,max:1,low:index?480:260,high:index?7300:2200},0,0);
    add(tone,'resonator','Resonator',{sound:index?'glass':'plate',decay:7},0,1);
    add(filter,'lowpass','Low-pass filter',{},1,1);
    wire('pedal',map,'value');
    wire('hand',tone,'trigger');
    wire(map,filter,'cutoff');
    wire(tone,filter,'audio');
    wire(filter,'out','audio');
    graph.groups.push({id:'grp-'+side,name:'Swept body '+side,description:'Throttle sweeps one ringing body.',
      members:[id(map),id(tone),id(filter)],inputs:[{id:id(map),port:'value'},{id:id(tone),port:'trigger'}],
      outputs:[id(filter)],parameters:[{id:id(map),key:'high',name:side+' · Ceiling in Hz',main:true,control:'number'},
        {id:id(tone),key:'decay',name:side+' · Ring time',main:true,control:'slider'}]});
    graph.positions['grp-'+side]=[247,index*210];
  }
  save('group');
}
