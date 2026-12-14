'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const env={};env.window=env;vm.createContext(env);
const stage=path.join(__dirname,'../../stage-07');
for(const f of ['quantities.js','operations.js','collections.js'])
  vm.runInContext(fs.readFileSync(path.join(stage,f),'utf8'),env,{filename:f});
const {ApexCollections:c,ApexOperations:ops,ApexQuantities:q}=env;
const Hz={unit:'Hz',quantity:'Frequency'};
const N={unit:'scalar',quantity:'Number'};
const prop={unit:'ratio',quantity:'Proportion'};
const rpm={unit:'rpm',quantity:'Rotational speed'};
const pitch={unit:'cents',quantity:'Pitch interval'};
const st={unit:'semitones',quantity:'Pitch interval'};
const ratio={unit:'factor',quantity:'Frequency ratio'};
const metre={unit:'m',quantity:'Distance'};
const save=(file,document)=>fs.writeFileSync(path.join(__dirname,file),JSON.stringify(document,null,2)+'\n');
function build(name){
  const nodes=[],links=[],positions={},groups=[];
  function node(short,title,kind,params,plan){
    const id='e3-'+short,i=nodes.length;
    positions[id]=[(i%5)*228,Math.floor(i/5)*154];
    nodes.push({id,kind,title,params,muted:false});
    return {id,plan};
  }
  function foundation(id,title,raw){
    const plan=ops.compile(raw);
    return node(id,title,'foundation',{operation:plan.config},plan);
  }
  function collection(id,title,kind,raw){
    const plan=c.compile(kind,{version:1,...raw});
    return node(id,title,kind,{collection:plan.config},plan);
  }
  function constant(id,title,descriptor,value){
    return foundation(id,title,{op:'constant',constant:{...descriptor,value}});
  }
  function connect(source,target,key,untypedInput){
    const destination=target.plan?.inputs[key]??untypedInput;
    const binding=destination&&q.author(source.plan.output,destination);
    links.push({source:source.id,target:target.id,port:key,...(binding?{binding}:{})});
  }
  function group(id,title,description,members,outputs,parameters=[],inputs=[]){
    groups.push({id,name:title,description,members:members.map(n=>n.id??n),outputs:outputs.map(n=>n.id),inputs,parameters});
  }
  return {nodes,links,positions,groups,node,foundation,collection,constant,connect,group,
    patch:()=>({version:7,name,nodes,links,positions,groups,collapsed:[],banks:[]})};
}
function maqam(title,degrees){
  const b=build('Editable Maqam • '+title);
  const {node,foundation,collection,constant,connect,group}=b;
  const tuning=collection('degree-table','Editable '+title+' tuning','editableTable',{element:pitch,values:degrees});
  const fixed=constant('fixed-tonic','Fixed tonic',Hz,220);
  const engine=node('engine-rpm','Live engine RPM','rpm',{}, {output:ops.compile({op:'constant',constant:{...rpm,value:0}}).output});
  const track=foundation('rpm-to-frequency','Two cylinder engine rate',{op:'mapRange',ports:{a:rpm,low:Hz},defaults:{a:1800,fromHigh:6000,high:100},clamp:false});
  connect(engine,track,'a');
  const floor=foundation('track-floor','Track floor (10 Hz)',{op:'maximum',ports:{a:Hz},defaults:{b:10}});
  connect(track,floor,'a');
  const relative=foundation('relative-tonic','Track / fixed tonic',{op:'divide',ports:{a:Hz,b:Hz}});
  connect(floor,relative,'a');connect(fixed,relative,'b');
  const oct=foundation('octave-distance','Relative octave distance',{op:'log2',ports:{a:prop}});
  connect(relative,oct,'a');
  const cents=foundation('cents-distance','Octaves → cents',{op:'mapRange',ports:{a:N,low:pitch},defaults:{high:1200},clamp:false});
  connect(oct,cents,'a');
  const nearest=collection('periodic-nearest','Nearest degree in adjacent octaves','collectionValue',
    {op:'nearest',element:pitch,defaults:{period:1200}});
  connect(tuning,nearest,'values');connect(cents,nearest,'query');
  const snapRatio=foundation('tonic-snap-ratio','Nearest cents → ratio',{op:'centsToRatio'});
  connect(nearest,snapRatio,'a');
  const quantized=foundation('quantized-tonic','Scale-snapped tonic',{op:'multiply',ports:{a:Hz,b:ratio}});
  connect(fixed,quantized,'a');connect(snapRatio,quantized,'b');
  const quant=foundation('quantize-mode','Quantize tracked tonic?',{op:'select',ports:{yes:Hz},defaults:{condition:true}});
  connect(quantized,quant,'yes');connect(floor,quant,'no');
  const tonic=foundation('track-mode','Track engine tonic?',{op:'select',ports:{yes:Hz},defaults:{condition:false}});
  connect(quant,tonic,'yes');connect(fixed,tonic,'no');
  const register=foundation('octave-register','Register factor · 2 ^ octave',{op:'power',defaults:{a:2,b:0},ports:{a:N,b:N}});
  const rooted=foundation('registered-tonic','Registered tonic',{op:'multiply',ports:{a:Hz,b:N}});
  connect(tonic,rooted,'a');connect(register,rooted,'b');
  const ratios=collection('degree-ratios','For each degree: cents → ratio','collection',
    {op:'map',element:pitch,kernel:{op:'centsToRatio'}});
  connect(tuning,ratios,'values');
  const freqs=collection('degree-frequencies','For each ratio: multiply by tonic','collection',
    {op:'map',element:ratio,kernel:{op:'multiply',ports:{a:ratio,b:Hz}}});
  connect(ratios,freqs,'values');connect(rooted,freqs,'b');
  const choose=collection('degree-select','Selected degree (zero-based)','collectionValue',{op:'at',element:Hz,defaults:{index:1}});
  connect(freqs,choose,'values');
  const anchor=constant('sample-anchor-hz','Generated sample reference',Hz,440);
  const toAnchor=foundation('against-anchor','Target / sample reference',{op:'divide',ports:{a:Hz,b:Hz}});
  connect(choose,toAnchor,'a');connect(anchor,toAnchor,'b');
  const bufferOct=foundation('target-octaves','Sample pitch octave offset',{op:'log2',ports:{a:prop}});
  connect(toAnchor,bufferOct,'a');
  const bufferSt=foundation('target-semitones','Sample transposition (semitones)',{op:'mapRange',ports:{a:N,low:st},defaults:{high:12},clamp:false});
  connect(bufferOct,bufferSt,'a');
  const trigger=node('strike','Manual trigger','manual',{});
  const voice=node('voice','Generated Workshop Bronze A4','sample',
    {sound:'local',bank:'Workshop',sampleFile:'Bronze A4',note:'fixed',tuning:'native',attack:.008,decay:.9,intensity:.42,amplitude:.4});
  linksNative(trigger,voice,'trigger');
  connect(bufferSt,voice,'pitch',ops.compile({op:'constant',constant:{...st,value:0}}).output);
  const members=b.nodes.map(n=>n.id);
  const output=node('output','Studio output','output',{gain:.16});
  linksNative(voice,output,'audio');
  group('grp-maqam','Editable Maqam tuning',
    'A typed degree table, periodic nearest quantizer and bounded pitch mapping with a generated sample audition.',
    members,[voice,choose],[
      {id:voice.id,key:'amplitude',name:'Maqam voice level',description:'Gain of the generated Workshop audition voice.',category:'Maqam',main:true,control:'slider'}
    ]);
  b.groups[0].outputNames={[voice.id]:'Audition audio',[choose.id]:'Selected pitch (Hz)'};
  function linksNative(source,target,port){b.links.push({source:source.id,target:target.id,port});}
  return b.patch();
}
for(const [id,name,values] of [
  ['rast','Rast',[0,200,350,500,700,900,1050]],
  ['hijaz','Hijaz',[0,100,400,500,700,800,1000]],
  ['custom','Custom',[0,117,471,690]]
 ]){
  const patch=maqam(name,values);
  save('maqam-'+id+'.json',patch);
  if(id==='custom'){
    const group=structuredClone(patch), output='e3-output';
    group.nodes=group.nodes.filter(node=>node.id!==output);
    group.links=group.links.filter(link=>link.target!==output);
    delete group.positions[output];
    save('maqam-reusable-group.json',group);
  }
}

const harmonics=build('Bounded harmonics and reductions');
const indices=harmonics.collection('index','Harmonic index (1 to 8)','collection',{op:'range',element:N,defaults:{start:1,step:1,count:8}});
const f=harmonics.collection('frequency','For each index: index × fundamental','collection',
  {op:'map',element:N,defaults:{b:110},kernel:{op:'multiply',ports:{a:N,b:Hz}}});
harmonics.connect(indices,f,'values');
const power=harmonics.collection('attenuate','For each index: i ^ decay','collection',
  {op:'map',element:N,defaults:{b:1.2},kernel:{op:'power',ports:{a:N,b:N}}});
harmonics.connect(indices,power,'values');
const reciprocal=harmonics.collection('reciprocal','For each power: 1 / i ^ decay','collection',
  {op:'map',element:N,elementPort:'b',defaults:{a:1},kernel:{op:'divide',ports:{a:N,b:N}}});
harmonics.connect(power,reciprocal,'values');
const sum=harmonics.collection('sum','Bounded reduction · total weight','collectionValue',{op:'sum',element:prop});
harmonics.connect(reciprocal,sum,'values');
save('harmonics.json',harmonics.patch());

const rods=build('Bounded nearest rod along a corridor');
const entries=rods.collection('positions','Rod X positions in metres','editableTable',{element:metre,values:[-3,-1,3,5,8]});
const delta=rods.collection('signed-distance','For each rod: position − vehicle X','collection',
  {op:'map',element:metre,defaults:{b:2},kernel:{op:'subtract',ports:{a:metre,b:metre}}});
const absolute=rods.collection('distance','For each rod: absolute distance','collection',
  {op:'map',element:metre,kernel:{op:'absolute',ports:{a:metre}}});
const closest=rods.collection('nearest','Nearest rod index','collectionValue',{op:'argmin',element:metre});
const attenuation=rods.collection('attenuation','For each rod: linear falloff to 6 m','collection',{op:'map',
  element:metre,defaults:{fromHigh:6,low:1,high:0},kernel:{op:'mapRange',ports:{a:metre,low:prop},clamp:true}});
rods.connect(entries,delta,'values');rods.connect(delta,absolute,'values');
rods.connect(absolute,closest,'values');rods.connect(absolute,attenuation,'values');
save('nearest-rods.json',rods.patch());
