// Phase IV temporal operators join the existing WIRE19 compiler and editor.
export function temporalBuild(html, edit) {
  const change = (from,to) => { html = edit(html,from,to); };
  const asset = '../../../apex-composition-lab/stage-07/';
  const editor = '<script src="'+asset+'foundation-editor.js?v=7.6"></script>';
  change(editor,editor+'\n<script src="'+asset+'temporal.js?v=7.7"></script>');
  change('function throttleState(){\n const demand=throttleDemand();held=demand>0;', `// Raw input transitions are observed in input callbacks, prior to filtering and RAF.
const rawInputJournal=window.ApexTemporal.createJournal(512);
const wireEventJournal=window.ApexTemporal.createJournal(512);
const eventsView=journal=>Object.freeze({
 subscribe:journal.subscribe,read:journal.read,on:journal.on,diagnostics:journal.diagnostics
});
window.apexInputEvents=eventsView(rawInputJournal);
window.apexTemporalEvents=eventsView(wireEventJournal);
const rawInputSequence={throttle:0,brake:0,clutch:0};
const rawInputLast={throttle:0,brake:0,clutch:0};
function inputState(){
 return {rpm:STATE.rpm,throttle:STATE.throttle,gear:STATE.gear,speed:STATE.speed,
  clutch:1-clutch,clutchDemand:Number(clutchHeld||clutchKeys),brake:Number(brakeHeld||brakeKeys),
  mode:STATE.mode,running:STATE.mode==='running',stopPending,shifting:Boolean(shift),
  load:wireSignals.get('engineLoad').read()};
}
function captureApexInput(type,value,event){
 if(value===rawInputLast[type])return;
 const direction=Math.sign(value-rawInputLast[type]);
 rawInputLast[type]=value;
 rawInputJournal.append({type,source:type==='throttle'?'throttleDemand':type+'Demand',
  sourceSequence:++rawInputSequence[type],timeMs:performance.now(),deviceTimeMs:event?.timeStamp,
  value,quantity:type==='throttle'?'Throttle demand':type==='brake'?'Brake demand':'Clutch demand',
  direction,state:inputState()});
}
function captureApexPedals(event){
 captureApexInput('clutch',Number(clutchHeld||clutchKeys),event);
 captureApexInput('brake',Number(brakeHeld||brakeKeys),event);
}
function throttleState(event){
 const demand=throttleDemand();held=demand>0;
 captureApexInput('throttle',demand,event);`);
  change("const drag=e=>{const b=pedal.getBoundingClientRect();mouseThrottle=pointerThrottle(e.clientX,b.left,b.width);throttleState();};",
    "const drag=e=>{const b=pedal.getBoundingClientRect();mouseThrottle=pointerThrottle(e.clientX,b.left,b.width);throttleState(e);};");
  change('keys.add(e.code);throttleState();return;', 'keys.add(e.code);throttleState(e);return;');
  change('pointerId=null;mouseThrottle=0;throttleState();};','pointerId=null;mouseThrottle=0;throttleState(e);};');
  change("if(e.code==='KeyA'){e.preventDefault();clutchKeys=true;return;}if(e.code==='KeyS'||e.code==='ArrowDown'){e.preventDefault();brakeKeys=true;return;}",
    "if(e.code==='KeyA'){e.preventDefault();clutchKeys=true;captureApexPedals(e);return;}if(e.code==='KeyS'||e.code==='ArrowDown'){e.preventDefault();brakeKeys=true;captureApexPedals(e);return;}");
  change("if(revCodes.includes(e.code)){keys.delete(e.code);throttleState();}if(e.code==='KeyA')clutchKeys=false;if(e.code==='KeyS'||e.code==='ArrowDown')brakeKeys=false;",
    "if(revCodes.includes(e.code)){keys.delete(e.code);throttleState(e);}if(e.code==='KeyA')clutchKeys=false;if(e.code==='KeyS'||e.code==='ArrowDown')brakeKeys=false;captureApexPedals(e);");
  change("clutchHeld=false;brakeHeld=false;throttleState();};window.addEventListener('blur',release);",
    "clutchHeld=false;brakeHeld=false;throttleState();captureApexPedals();};window.addEventListener('blur',release);");
  change("bindHeld('clutchPedal',v=>clutchHeld=v);bindHeld('brakePedal',v=>brakeHeld=v);",
    "bindHeld('clutchPedal',v=>{clutchHeld=v;captureApexPedals();});bindHeld('brakePedal',v=>{brakeHeld=v;captureApexPedals();});");

  change("const wireSignals=new Map([\n", `const wireSignals=new Map([
 ['rawThrottle',{name:'Raw throttle demand',unit:'ratio',read:throttleDemand}],
 ['brakeDemand',{name:'Raw brake demand',unit:'ratio',read:()=>Number(brakeHeld||brakeKeys)}],
 ['clutchDemand',{name:'Raw clutch demand',unit:'ratio',read:()=>Number(clutchHeld||clutchKeys)}],
`);
  change("const wireKinds=new Map([\n", `const wireKinds=new Map([
 ['temporal',{name:'Temporal operation · WIRE19',formula:'Typed state and pulse on the control clock'}],
`);
  change("node.kind==='foundation'?window.ApexOperations.operations[node.operation.op].label+' · WIRE19':wireKinds.get(node.kind).name;",
    "node.kind==='foundation'?window.ApexOperations.operations[node.operation.op].label+' · WIRE19':node.kind==='temporal'?window.ApexTemporal.names[node.temporal.op]+' · WIRE19':wireKinds.get(node.kind).name;");
  change("const wireUnit=(id,nodes=WIRE19.nodes)=>wireSignals.get(id)?.unit??\n (",
    `const wireTemporalPlan=node=>node.temporalMachine??window.ApexTemporal.describe(node.temporal);
const wireUnit=(id,nodes=WIRE19.nodes)=>wireSignals.get(id)?.unit??
 (nodes.get(id)?.kind==='temporal'?wireFoundationUnit(wireTemporalPlan(nodes.get(id)).output):
 `);
  change(" switch(n.kind){\n  case 'foundation':{", ` switch(n.kind){
  case 'temporal':{
   const plan=wireTemporalPlan(n);
   const labels={in:'Input',gate:n.temporal.op==='memory'?'Write':n.temporal.op==='hold'?'Capture':'Enable',reset:'Reset'};
   return Object.entries(plan.inputs).map(([key,port])=>({key,name:labels[key]+' · '+port.unit,unit:wireFoundationUnit(port)}));
  }
  case 'foundation':{`);
  change(" if(raw.muted)n.muted=true;\n if(kind==='foundation'){", ` if(raw.muted)n.muted=true;
 if(kind==='temporal'){
  n.temporal=window.ApexTemporal.describe(raw.temporal).config;
  return n;
 }
 if(kind==='foundation'){`);
  change("function wireQuantity(id,key,nodes=WIRE19.nodes){\n const n=nodes.get(id);",
    `function wireQuantity(id,key,nodes=WIRE19.nodes){
 const n=nodes.get(id);
 if(n?.kind==='temporal'){
  const plan=wireTemporalPlan(n);
  return key?plan.inputs[key]:plan.output;
 }
 const rawQuantity={rawThrottle:'Throttle demand',brakeDemand:'Brake demand',clutchDemand:'Clutch demand'};
 if(Object.hasOwn(rawQuantity,id))return window.ApexQuantities.port({unit:'ratio',quantity:rawQuantity[id],
  rate:'WIRE19 frame snapshot',temporal:'Latest captured input demand. Use the input journal for event timing.'});`);
  change("||['magnitude','typedRate','foundation'].includes(n.kind));", "||['magnitude','typedRate','foundation','temporal'].includes(n.kind));");
  change("  const n=wireNodeConfig(raw);\n  if(n.kind==='foundation'){", `  const n=wireNodeConfig(raw);
  if(n.kind==='temporal')n.temporalMachine=window.ApexTemporal.create(n.temporal);
  if(n.kind==='foundation'){`);
  change("const typedEndpoint=nodes.get(source)?.kind==='foundation'||nodes.get(target)?.kind==='foundation';",
    "const typedEndpoint=['foundation','temporal'].includes(nodes.get(source)?.kind)||['foundation','temporal'].includes(nodes.get(target)?.kind);");
  change("  if(old?.kind===node.kind){\n   if(node.kind==='typedRate'){", `  if(old?.kind===node.kind){
   if(node.kind==='temporal'){
    if(wireSameUpstream(prepared,node.id,new Set()))node.temporalMachine=old.temporalMachine;
    continue;
   }
   if(node.kind==='typedRate'){`);
  change("function wireEvaluateNode(node,links,dt,values=WIRE19.values){\n if(node.kind==='foundation')",
    `let wireTemporalClock;
function wireTemporalStep(node,links,elapsed,values){
 const machine=node.temporalMachine;
 if(node.muted)return machine.reset();
 if(elapsed<=0)return machine.value;
 let input,gate=false,reset=false;
 for(const link of links){
  if(link.muted)continue;
  const source=values.get(link.source);
  if(link.port==='in')input=link.scale===undefined?source:window.ApexQuantities.apply(source,link.scale);
  else if(link.port==='gate')gate=source;
  else if(link.port==='reset')reset=source;
 }
 const output=machine.step(input,wireTemporalClock,gate,reset);
 // Every delivered event is logged, even when several delayed pulses land in one frame.
 for(let index=0;index<machine.emissions;index++){
  wireEventJournal.append({type:node.temporal.op,source:node.id,
   sourceSequence:machine.sourceSequence-machine.emissions+index+1,timeMs:performance.now(),
   direction:node.temporal.op==='falling'?-1:['rising','trigger'].includes(node.temporal.op)?1:0,
   dueMs:machine.dueAt(index),value:true,quantity:'Boolean'});
 }
 node.output=output;
 return output;
}
function wireEvaluateNode(node,links,dt,values=WIRE19.values){
 if(node.kind==='temporal')return wireTemporalStep(node,links,dt,values);
 if(node.kind==='foundation')`);
  change("function wireEvaluate(dt,elapsed=dt){\n const {nodes", `function wireEvaluate(dt,elapsed=dt,frameTime){
 if(elapsed>0)wireTemporalClock=Number.isFinite(frameTime)?frameTime:(wireTemporalClock??0)+elapsed*1000;
 const {nodes`);
  change("node.kind==='rate'||node.kind==='typedRate'?elapsed:dt","['rate','typedRate','temporal'].includes(node.kind)?elapsed:dt");
  change("if(WIRE19.routes.length||WIRE19.nodes.size||WIRE19.panel?.dialog.open)wireEvaluate(dt,elapsed);",
    "if(WIRE19.routes.length||WIRE19.nodes.size||WIRE19.panel?.dialog.open)wireEvaluate(dt,elapsed,ts);");
  change(" if(node?.kind==='foundation'){\n  const output=", ` if(node?.kind==='temporal'){
  const machine=node.temporalMachine;
  return window.ApexTemporal.names[node.temporal.op]+' · '+(node.muted?'Muted':show(machine.value,unit));
 }
 if(node?.kind==='foundation'){
  const output=`);
  change("  const text=[...operands,'Output · '+output].join(' · ');", `  if(node.kind==='temporal'){
   const timing=node.temporalMachine.diagnostics();
   operands.push('Control clock',timing.timingStatus);
   if(timing.intervalMs!==undefined)operands.push(timing.intervalMs.toFixed(1)+' ms');
   if(node.temporal.op==='delay')operands.push(timing.pending+' queued · '+timing.delaysDropped+' dropped');
  }
  const text=[...operands,'Output · '+output].join(' · ');`);
  change(" if(n.kind==='foundation'){\n  const plan=wireFoundationCompile(n),spec=", ` if(n.kind==='temporal'){
  wireTemporalEditor(n,fields);
  box.append(fields,wireButton('Remove node',()=>wireRemoveNode(id)));
  return box;
 }
 if(n.kind==='foundation'){
  const plan=wireFoundationCompile(n),spec=`);
  change("function wireNodeInspector(id){", `function wireTemporalEditor(node,fields){
 const temporal=window.ApexTemporal;
 const operation=wireElement('select'),unit=wireElement('select'),quantity=wireElement('input');
 for(const [id,name] of Object.entries(temporal.names))operation.add(new Option(name,id));
 for(const [id,name] of Object.entries(window.ApexOperations.unitOptions))if(id!=='bool')unit.add(new Option(name,id));
 quantity.maxLength=96;
 const labeled=(text,child)=>{
  const label=wireElement('label','',text);
  label.append(child);fields.append(label);
  return label;
 };
 labeled('Operation',operation);
 labeled('Input unit',unit);
 labeled('Input quantity',quantity);
 const settingInputs={};
 for(const [key,title] of [['initial','Initial value'],['low','Lower threshold'],['high','Upper threshold'],
  ['epsilon','Change tolerance'],['seconds','Interval / delay · seconds'],['gapMs','Gap limit · ms']]){
  const input=wireElement('input');
  input.type='number';input.step='any';
  settingInputs[key]=input;
  labeled(title,input);
 }
 const contract=wireElement('small'),status=wireElement('output'),apply=wireButton('Apply temporal settings');
 const machine=node.temporalMachine,original=node.temporal;
 const present=config=>{
  operation.value=config.op;unit.value=config.unit==='bool'?'ratio':config.unit;quantity.value=config.quantity;
  const binary=config.unit==='bool';
  unit.parentElement.hidden=binary;quantity.parentElement.hidden=binary;
  const shown={
   initial:['previous','memory','hold','integrator','counter'].includes(config.op),
   low:config.op==='hysteresis',high:config.op==='hysteresis',epsilon:config.op==='change',
   seconds:['cooldown','delay'].includes(config.op),gapMs:['rate','integrator'].includes(config.op)
  };
  for(const [key,input] of Object.entries(settingInputs)){
   input.value=config[key];input.parentElement.hidden=!shown[key];
  }
  contract.textContent=temporal.descriptions[config.op];
 };
 operation.onchange=()=>present(operation.value===original.op?original:temporal.describe({op:operation.value}).config);
 unit.onchange=()=>{
  const chosen=window.ApexOperations.quantityOptions(unit.value);
  if(chosen.length&&!chosen.includes(quantity.value))quantity.value=chosen[0];
 };
 apply.onclick=()=>{
  try{
   const settings=Object.fromEntries(Object.entries(settingInputs).map(([key,input])=>[key,input.valueAsNumber]));
   const next=temporal.describe({...settings,op:operation.value,unit:unit.value,quantity:quantity.value.trim()}).config;
   if(!wirePatchNode(node.id,{temporal:next}))throw Error('The current connections do not accept the new quantity or ports');
   status.textContent='Temporal settings applied';
  }catch(error){status.textContent=error.message;}
 };
 const {pending,delaysDropped}=machine.diagnostics();
 fields.append(contract,wireElement('small','','Control clock · Reset input clears state · pending '+pending+
  ' · dropped delays '+delaysDropped),apply,status);
 present(original);
}
function wireNodeInspector(id){`);
  change("   ...Object.entries(window.ApexOperations.operations).map", `   ...Object.entries(window.ApexTemporal.names).map(([id,label])=>({id,label,type:'WIRE19 temporal'})),
   ...Object.entries(window.ApexOperations.operations).map`);
  change("  if(type==='WIRE19 operators'){", `  if(type==='WIRE19 temporal'){
   const graph=wireExportGraph(),node=wireNewNodeId(graph,'temporal');
   graph.nodes.push({id:node,kind:'temporal',temporal:{version:1,op:id}});
   if(!wireChange(graph))return;
   pickOperand(node);
  }else if(type==='WIRE19 operators'){`);
  change("  if(['magnitude','typedRate','foundation'].includes(WIRE19.nodes.get(id)?.kind)||wireUnit(source)==='bool')return false;",
    "  if(['magnitude','typedRate','foundation','temporal'].includes(WIRE19.nodes.get(id)?.kind)||wireUnit(source)==='bool')return false;");
  return html;
}
