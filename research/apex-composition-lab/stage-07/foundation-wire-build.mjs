// Build the versioned typed operators into WIRE19 without rewriting legacy nodes.
export function foundationWireBuild(html, edit) {
  const change = (from, to) => { html = edit(html, from, to); };
  change("const wireKinds=new Map([\n", `const wireKinds=new Map([
 ['foundation',{name:'Typed operation · WIRE19',formula:'Versioned quantity-aware scalar operation'}],
`);
  change(" return wireKinds.get(node.kind).name+(ordinal>1?' '+ordinal:'');",
    ` const nameOfKind=node.kind==='foundation'?window.ApexOperations.operations[node.operation.op].label+' · WIRE19':wireKinds.get(node.kind).name;
 return nameOfKind+(ordinal>1?' '+ordinal:'');`);
  change("const wireUnit=(id,nodes=WIRE19.nodes)=>wireSignals.get(id)?.unit??\n (", `const wireFoundationUnit=description=>window.ApexQuantities.stockReference(description.unit);
const wireFoundationCompile=node=>node.foundationPlan??window.ApexOperations.compile(node.operation);
const wireUnit=(id,nodes=WIRE19.nodes)=>wireSignals.get(id)?.unit??
 (nodes.get(id)?.kind==='foundation'?wireFoundationUnit(wireFoundationCompile(nodes.get(id)).output):
 `);
  change("wireUnitSpec(unit)[0]||'scalar';", "wireUnitSpec(unit)[0]||(unit==='bool'?'Boolean':unit?.startsWith('SI [')?unit:'scalar');");
  change("function wireValue(value,unit='ratio'){\n const suffix=", `function wireValue(value,unit='ratio'){
 if(typeof value==='boolean')return value?'True':'False';
 if(value===undefined)return 'No value';
 const suffix=`);
  change(" const suffix=wireUnitSpec(unit)[0];"," const suffix=wireUnitSpec(unit)[0]||(unit?.startsWith('SI [')?unit:'');");
  change(" switch(n.kind){\n  case 'magnitude':return", ` switch(n.kind){
  case 'foundation':{
   const plan=wireFoundationCompile(n),spec=window.ApexOperations.operations[n.operation.op];
   return spec.inputs.map(({key,label})=>({key,name:label+' · '+(plan.inputs[key].dataType==='boolean'?'Boolean':plan.inputs[key].unit),
    unit:wireFoundationUnit(plan.inputs[key])}));
  }
  case 'magnitude':return`);
  change(" if(raw.muted)n.muted=true;\n const level=", ` if(raw.muted)n.muted=true;
 if(kind==='foundation'){
  n.operation=window.ApexOperations.normalize(raw.operation??{version:1,op:'add'});
  return n;
 }
 const level=`);
  change("function wireQuantity(id,key,nodes=WIRE19.nodes){\n const unit=", `function wireQuantity(id,key,nodes=WIRE19.nodes){
 const n=nodes.get(id);
 if(n?.kind==='foundation'){
  const plan=wireFoundationCompile(n);
  if(key)return {...plan.inputs[key],requiresQuantity:true,operator:window.ApexOperations.operations[n.operation.op].label};
  return plan.output;
 }
 const unit=`);
  change("||['magnitude','typedRate'].includes(n.kind));", "||['magnitude','typedRate','foundation'].includes(n.kind));");
  change("  const n=wireNodeConfig(raw);\n  if(nodes.has(n.id))", `  const n=wireNodeConfig(raw);
  if(n.kind==='foundation'){
   n.foundationPlan=window.ApexOperations.compile(n.operation);
   n.foundationValues={};
   n.foundationKeys=Object.keys(n.foundationPlan.inputs);
  }
  if(nodes.has(n.id))`);
  change("  const prepared=row.binding===undefined&&!['magnitude','typedRate'].includes(nodes.get(target)?.kind)?{}:window.ApexQuantities.prepare(row.binding,",
    `  const typedEndpoint=nodes.get(source)?.kind==='foundation'||nodes.get(target)?.kind==='foundation';
  if(typedEndpoint&&(row.legacyUnit||row.binding===undefined))throw Error('Typed operations need an authored quantity binding');
  const prepared=row.binding===undefined&&!['magnitude','typedRate'].includes(nodes.get(target)?.kind)?{}:window.ApexQuantities.prepare(row.binding,`);
  change("function wireEvaluateNode(node,links,dt,values=WIRE19.values){\n const inputs=", `function wireEvaluateFoundation(node,links,values){
 const plan=node.foundationPlan,scratch=node.foundationValues;
 for(const key of node.foundationKeys)delete scratch[key];
 for(const link of links){
  if(link.muted)continue;
  const raw=values.get(link.source);
  // An own property with an undefined value is distinct from an unconnected default.
  scratch[link.port]=raw===undefined||link.scale===undefined?raw:raw*link.scale;
 }
 const result=plan.run(scratch);
 node.foundationError=result.error;
 node.output=result.value;
 return result.value;
}
function wireEvaluateNode(node,links,dt,values=WIRE19.values){
 if(node.kind==='foundation')return wireEvaluateFoundation(node,links,values);
 const inputs=`);
  change(" const show=(value,unit)=>Number.isFinite(value)?wireValue(value,unit):'Missing signal';",
    " const show=(value,unit)=>Number.isFinite(value)||typeof value==='boolean'?wireValue(value,unit):'Missing signal';");
  change(" if(node?.kind==='map'){\n  const input=node.inputs", ` if(node?.kind==='foundation'){
  const output=node.muted?'Muted':node.foundationError??show(WIRE19.values.get(id),unit);
  return window.ApexOperations.operations[node.operation.op].label+' · '+output;
 }
 if(node?.kind==='map'){
  const input=node.inputs`);
  change("  const operands=wirePorts(node.id).filter(({key})=>'abc'.includes(key)).map(({key,unit})=>{",
    "  const operands=(node.kind==='foundation'?[]:wirePorts(node.id)).filter(({key})=>'abc'.includes(key)).map(({key,unit})=>{");
  change("  const text=[...operands,'Output · '+output].join(' · ');",
    `  if(node.kind==='foundation'){
   const plan=wireFoundationCompile(node),config=plan.config;
   for(const {key,label} of window.ApexOperations.operations[config.op].inputs){
    const connected=Object.hasOwn(node.foundationValues,key);
    const value=connected?node.foundationValues[key]:config.defaults[key];
    operands.push(label+' '+wireValue(value,wireFoundationUnit(plan.inputs[key]))+(connected?'':' (default)'));
   }
   if(node.foundationError&&!node.muted)operands.push('Invalid · '+node.foundationError);
  }
  const text=[...operands,'Output · '+output].join(' · ');`);
  change(" const config=(name,key,min,max,step=1)=>wireNumberField(name,min,max,step,n[key],v=>wirePatchNode(id,{[key]:v}));",
    ` const config=(name,key,min,max,step=1)=>wireNumberField(name,min,max,step,n[key],v=>wirePatchNode(id,{[key]:v}));
 if(n.kind==='foundation'){
  const plan=wireFoundationCompile(n),spec=window.ApexOperations.operations[n.operation.op];
  fields.append(wireElement('small','',spec.description));
  window.ApexFoundationEditor.render(fields,plan,operation=>wirePatchNode(id,{operation}));
  box.append(fields,wireButton('Remove node',()=>wireRemoveNode(id)));
  return box;
 }`);
  change("   ...[...wireKinds].filter(([kind])=>kind!=='legacy').map(([id,kind])=>({id,label:kind.name,type:'Node'})),",
    `   ...[...wireKinds].filter(([kind])=>kind!=='legacy'&&kind!=='foundation').map(([id,kind])=>({id,label:kind.name,type:'Node'})),
   ...Object.entries(window.ApexOperations.operations).map(([id,op])=>({id,label:op.label,type:'WIRE19 operators'})),`);
  change("  if(type!=='Node'&&type!=='Control'){\n   try{pickOperand(studio.add(id));}",
    `  if(type==='WIRE19 operators'){
   const graph=wireExportGraph(),node=wireNewNodeId(graph,'foundation');
   graph.nodes.push({id:node,kind:'foundation',operation:{version:1,op:id}});
   if(!wireChange(graph))return;
   pickOperand(node);
  }else if(type!=='Node'&&type!=='Control'){
   try{pickOperand(studio.add(id));}`);
  change("  if(['magnitude','typedRate'].includes(WIRE19.nodes.get(id)?.kind))return false;",
    `  if(['magnitude','typedRate','foundation'].includes(WIRE19.nodes.get(id)?.kind)||wireUnit(source)==='bool')return false;`);
  return html;
}
