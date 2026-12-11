// WIRE19 keeps literal matching for untagged historical edges.
export function addWireBindings(html,edit){
  const change=(from,to)=>{html=edit(html,from,to);};
  change("const wireRateInputs=Object.keys(wireUnits);",
    `Object.assign(wireUnits,{
 min:['min',0,120,.01],h:['h',0,24,.001],'rev/s':['rev/s',0,400,.1],
 'km/h':['km/h',0,400,.1],rad:['rad',-2*Math.PI,2*Math.PI,.01]
});
const wireRateInputs=Object.keys(wireUnits);`);
  change('function wireExportGraph(){',`function wireQuantity(id,key,nodes=WIRE19.nodes){
 const unit=key?wirePorts(id,nodes).find(p=>p.key===key)?.unit:wireUnit(id,nodes);
 return window.ApexQuantities.stockPort(id,key,nodes.get(id),unit,WIRE19.controls.get(id));
}
function wireStockScope(nodes=WIRE19.nodes){
 const exists=id=>nodes.has(id)||WIRE19.controls.has(id)||wireSignals.has(id);
 exists.quantity=id=>wireQuantity(id,undefined,nodes);
 return exists;
}
function authoredWire(source,target,port,referenceUnit){
 const binding=window.ApexQuantities.author(wireQuantity(source),wireQuantity(target,port),referenceUnit);
 return {source,target,port,binding};
}
function wireExportGraph(){`);
  change(" return {version:2,nodes:[...WIRE19.nodes.values()].map(n=>wireNodeConfig(n)),",` const nodes=[...WIRE19.nodes.values()].map(n=>wireNodeConfig(n));
 const typed=WIRE19.routes.some(r=>r.binding)||nodes.some(n=>n.quantity||n.inputQuantity);
 return {version:typed?3:2,nodes,`);
  change('if(!saved||![1,2].includes(saved.version)||!Array.isArray(saved.nodes)||saved.nodes.length>160||',
    'if(!saved||![1,2,3].includes(saved.version)||!Array.isArray(saved.nodes)||saved.nodes.length>160||');
  change('links:WIRE19.routes.map(({id,...link})=>({...link}))','links:WIRE19.routes.map(({id,scale,...link})=>({...link}))');
  change(" return n;\n}\nconst wireOldUnits=", `
 if(kind==='constant'||kind==='map'){
  const quantity=window.ApexQuantities.declaredQuantity(n.unit,raw.quantity);
  if(quantity)n.quantity=quantity;
  if(kind==='map'){
   const inputQuantity=window.ApexQuantities.declaredQuantity(n.inputUnit,raw.inputQuantity);
   if(inputQuantity)n.inputQuantity=inputQuantity;
  }
 }
 return n;
}
const wireOldUnits=`.slice(1));
  change("  if(unit!==socket.unit&&!legacyUnit)throw Error('Output sends '+wireUnitName(unit)+'. Input needs '+wireUnitName(socket.unit)+'.');\n  const cable={source,target,port,muted,...(legacyUnit?{legacyUnit:true}:{})},id=wireRouteId(cable),input=target+':'+port;",
    `  if(row.binding!==undefined&&row.legacyUnit)throw Error('Choose either a saved raw cable or a quantity binding');
  const prepared=row.binding===undefined?{}:window.ApexQuantities.prepare(row.binding,
   wireQuantity(source,undefined,nodes),wireQuantity(target,port,nodes));
  if(unit!==socket.unit&&prepared.scale===undefined&&!legacyUnit)
   throw Error('Output sends '+wireUnitName(unit)+'. Input needs '+wireUnitName(socket.unit)+'.');
  const cable={source,target,port,muted,...(legacyUnit?{legacyUnit:true}:{}),...prepared},id=wireRouteId(cable),input=target+':'+port;`);
  change('  const value=values.get(link.source);\n  if(link.muted||value===undefined)continue;',
    '  const raw=values.get(link.source);\n  if(link.muted||raw===undefined)continue;\n  const value=link.scale===undefined?raw:raw*link.scale;');
  change("  const link=links[0],live=link&&!link.muted?values.get(link.source):undefined;",
    "  const link=links[0],sourceValue=link&&!link.muted?values.get(link.source):undefined;\n  const live=sourceValue===undefined||link.scale===undefined?sourceValue:sourceValue*link.scale;");
  change("  if(studio?.isCustom(source,id))return false;\n  const unit=wirePorts(id)",`  if(studio?.isCustom(source,id))return false;
  if(ui.mapNext.checked)return true;
  if(window.ApexQuantities.classify(wireQuantity(source),wireQuantity(id,key)).compatibility==='convertible')return false;
  const unit=wirePorts(id)`);
  change("  return unit&&(ui.mapNext.checked||unit!==wireUnit(source)&&!(id==='radSpeed'&&wireUnit(source)==='ratio'));",
    `  const from=wireQuantity(source),to=wireQuantity(id,key);
  const match=window.ApexQuantities.classify(from,to).compatibility;
  return unit&&(unit!==wireUnit(source)&&!(id==='radSpeed'&&wireUnit(source)==='ratio')||
   from.quantity&&to.quantity&&['semantic','dimension'].includes(match));`);
  const oldConversion=html.match(/ const unitConversions=\[.*?\n }\n function mapping/s)?.[0];
  if(!oldConversion)throw Error('WIRE19 mapper anchor missing');
  change(oldConversion,` function explicitConversionRange(source,target,key){
  const {scale}=window.ApexQuantities.classify(wireQuantity(source),wireQuantity(target,key));
  if(scale===null)return null;
  const inputUnit=wireUnit(source),unit=wirePorts(target).find(p=>p.key===key).unit;
  const [,low,high]=wireUnitSpec(inputUnit),[,min,max]=wireUnitSpec(unit);
  const fromLow=Math.max(low,min/scale),fromHigh=Math.min(high,max/scale);
  return fromLow<fromHigh?{inputUnit,unit,fromLow,fromHigh,toLow:fromLow*scale,toHigh:fromHigh*scale}:null;
 }
 function mapping`);
  change('  const exact=mapped&&conversion(source,id,key);\n  const range=mapped&&(exact??suggestedRange(source,id,key));',
    '  const exact=mapped&&explicitConversionRange(source,id,key);\n  const range=mapped&&(exact??suggestedRange(source,id,key));');
  change('if(mapped){openMapper(source,id,range,apply,Boolean(exact));return}','if(mapped){openMapper(source,id,range,apply,Boolean(exact));return}');
  change("   next.nodes.push({...range,id,kind:'map'});\n   next.links.push({source,target:id,port:'in'},{source:id,target,port});",`   const from=wireQuantity(source),to=wireQuantity(target,port),q=window.ApexQuantities;
   const declaration=(unit,quantity)=>['ratio','percent'].includes(unit)&&q.dimensionlessRoles.includes(quantity)?quantity:undefined;
   const map={...range,id,kind:'map',inputQuantity:declaration(range.inputUnit,from.quantity),
    quantity:declaration(range.unit,to.quantity)};
   next.nodes.push(map);
   next.links.push({source,target:id,port:'in',binding:q.author(from,q.stockPort(id,'in',map,range.inputUnit))},
    {source:id,target,port,binding:q.author(q.stockPort(id,undefined,map,range.unit),to)});`);
  change("  }else next.links.push({source,target,port,...(previous?{muted:previous.muted}:{})});",
    `  }else{
   const binding=targetNode?.kind==='rate'&&targetNode.inputUnit!==wirePorts(target)[0].unit?
    window.ApexQuantities.author(wireQuantity(source),window.ApexQuantities.stockPort(target,port,targetNode,targetNode.inputUnit)):
    authoredWire(source,target,port,previous?.binding?.referenceUnit).binding;
   next.links.push({source,target,port,binding,...(previous?{muted:previous.muted}:{})});
  }`);
  change("  if(!range&&targetNode?.kind==='rate'&&!next.links.some(link=>link.target===target&&link.port===port)){",
    `  const compatibleRate=window.ApexQuantities.classify(wireQuantity(source),wireQuantity(target,port)).compatibility==='convertible';
  if(!range&&!compatibleRate&&targetNode?.kind==='rate'&&!next.links.some(link=>link.target===target&&link.port===port)){`);
  change("if(!values&&WIRE19.nodes.get(id)?.kind==='rate'&&wireUnit(source)!==wirePorts(id)[0].unit){",
    `if(!values&&WIRE19.nodes.get(id)?.kind==='rate'&&wireUnit(source)!==wirePorts(id)[0].unit&&
     window.ApexQuantities.classify(wireQuantity(source),wireQuantity(id,key)).compatibility!=='convertible'){`);
  change("   const port=wirePorts(target).find(p=>p.unit===wireUnit(source)&&!graph.links.some(l=>l.target===target&&l.port===p.key));\n   if(!port)continue;\n   const next={...graph,links:[...graph.links,{source,target,port:port.key}]};\n   try{wirePrepareGraph(next);graph=next;added++}catch{/* A cyclic branch is skipped. */}",
    `   for(const port of wirePorts(target)){
    if(graph.links.some(l=>l.target===target&&l.port===port.key))continue;
    try{
     const next={...graph,links:[...graph.links,authoredWire(source,target,port.key)]};
     wirePrepareGraph(next);graph=next;added++;break;
    }catch{/* Invalid, incompatible and cyclic branches are skipped. */}
   }`);
  change("+' · Uses free inputs of the same unit.'","+' · Uses compatible free inputs.'");
  change("  [a.muted,b.muted]=[b.muted,a.muted];","  [a.muted,b.muted]=[b.muted,a.muted];\n  [a.binding,b.binding]=[b.binding,a.binding];");
  change("graph.links.push(...operands.map((source,i)=>({source,target:id,port:kind==='sum'?'terms':'ab'[i]})));",
    "graph.links.push(...operands.map((source,i)=>({source,target:id,port:kind==='sum'?'terms':'ab'[i],binding:{version:1,kind:'raw'}})));");
  change("n.kind==='constant'?{unit,value:0}:{unit,a:0,b:unit==='rpm'?10000:1}","n.kind==='constant'?{unit,value:0,quantity:undefined}:{unit,a:0,b:unit==='rpm'?10000:1}");
  change(" if(n.kind==='constant'||n.kind==='shape'){",` if(n.kind==='constant'||n.kind==='map'){
  const roles=[['','Unverified'],...window.ApexQuantities.dimensionlessRoles.map(role=>[role,role])];
  if(['ratio','percent'].includes(n.unit))
   fields.append(wireSelectField('Output quantity',roles,n.quantity??'',quantity=>wirePatchNode(id,{quantity})));
  if(n.kind==='map'&&['ratio','percent'].includes(n.inputUnit))
   fields.append(wireSelectField('Input quantity',roles,n.inputQuantity??'',inputQuantity=>wirePatchNode(id,{inputQuantity})));
 }
 if(n.kind==='constant'||n.kind==='shape'){`);
  change("  const options=wirePorts(id).filter(p=>p.unit===wireUnit(route.source)&&!(WIRE19.incoming.get(id)??[]).some(r=>r.port===p.key));",
    `  if(route.scale!==undefined)return wireStatus('Remove the adapter before inserting an operator on this cable.');
  const options=wirePorts(id).filter(p=>!(WIRE19.incoming.get(id)??[]).some(r=>r.port===p.key));`);
  change("  next.links.push({source:route.source,target:id,port:options[0].key},{source:id,target:route.target,port:route.port,muted:route.muted});",
    `  try{
   next.links.push(authoredWire(route.source,id,options[0].key),
    {...authoredWire(id,route.target,route.port),muted:route.muted});
  }catch(error){wireStatus(error.message);return;}`);
  change("  const read=wireMapFields(entries,n),apply=wireButton('Apply range');",`  const units=Object.keys(wireUnits).map(u=>[u,wireUnitName(u)]);
  const limits=unit=>{const [,lo,hi]=wireUnitSpec(unit);return [Math.max(0,lo),Math.min(1,hi)];};
  fields.append(wireSelectField('Input unit',units,n.inputUnit,inputUnit=>{
   const [fromLow,fromHigh]=limits(inputUnit);
   return wirePatchNode(id,{inputUnit,fromLow,fromHigh,inputQuantity:undefined});
  }),wireSelectField('Output unit',units,n.unit,unit=>{
   const [toLow,toHigh]=limits(unit);
   return wirePatchNode(id,{unit,toLow,toHigh,quantity:undefined});
  }));
  const read=wireMapFields(entries,n),apply=wireButton('Apply range');`);
  change("  const value=WIRE19.values.get(r.source);\n  return {value,lo,hi,muted:WIRE19.nodes.get(r.source)?.muted,",
    "  const raw=WIRE19.values.get(r.source),value=r.scale===undefined?raw:window.ApexQuantities.apply(raw,r.scale);\n  return {value,lo,hi,muted:WIRE19.nodes.get(r.source)?.muted,");
  change(" ['subtract',{name:'Subtract',formula:'A − B'}],",` ['magnitude',{name:'MagnitudeIn · WIRE19',formula:'Number in the selected reference unit'}],
 ['subtract',{name:'Subtract',formula:'A − B'}],`);
  change(" (['constant','units','map','rate'].includes(nodes.get(id)?.kind)?nodes.get(id).unit:",
    " (['constant','units','map','rate','magnitude'].includes(nodes.get(id)?.kind)?nodes.get(id).unit:");
  change(" switch(n.kind){\n  case 'subtract':return",` switch(n.kind){
  case 'magnitude':return [{key:'in',name:'Quantity input',unit:window.ApexQuantities.stockReference(n.referenceUnit)}];
  case 'subtract':return`);
  change(" if(kind==='divide'||kind==='constant'||kind==='units'){",` if(kind==='magnitude'){
  const q=window.ApexQuantities;
  n.referenceUnit=raw.referenceUnit??q.magnitudeDefault;
  if(!Object.hasOwn(q.magnitudeOptions,n.referenceUnit))throw Error('Choose a verified MagnitudeIn reference unit');
  n.unit='scalar';
 }else if(kind==='divide'||kind==='constant'||kind==='units'){`);
  change("const typed=WIRE19.routes.some(r=>r.binding)||nodes.some(n=>n.quantity||n.inputQuantity);",
    "const typed=WIRE19.routes.some(r=>r.binding)||nodes.some(n=>n.quantity||n.inputQuantity||n.kind==='magnitude');");
  change("  const prepared=row.binding===undefined?{}:window.ApexQuantities.prepare(row.binding,",
    "  const prepared=row.binding===undefined&&nodes.get(target)?.kind!=='magnitude'?{}:window.ApexQuantities.prepare(row.binding,");
  change("  case 'constant':result=node.value;break;",`  case 'magnitude':
   node.output=Number.isFinite(signal)?signal:undefined;
   return node.output;
  case 'constant':result=node.value;break;`);
  change("  if(ui.mapNext.checked)return true;",
    "  if(WIRE19.nodes.get(id)?.kind==='magnitude')return false;\n  if(ui.mapNext.checked)return true;");
  change(" if(n.kind==='constant'||n.kind==='map'){\n  const roles=",` if(n.kind==='magnitude'){
  const references=Object.entries(window.ApexQuantities.magnitudeOptions);
  fields.append(wireSelectField('Reference unit',references,n.referenceUnit,
   referenceUnit=>{
    const patch=wireExportGraph();
    const edited=patch.nodes.find(node=>node.id===id);
    edited.referenceUnit=referenceUnit;
    const inlet=patch.links.find(edge=>edge.target===id&&edge.port==='in');
    try{
     if(inlet){
      const q=window.ApexQuantities;
      inlet.binding=q.author(wireQuantity(inlet.source),q.stockPort(id,'in',edited));
     }
     return wireChange(patch);
    }catch(error){wireStatus(error.message);return false;}
   }));
 }
 if(n.kind==='constant'||n.kind==='map'){
  const roles=`);
  change("   const d=studioGesture?.card?curve(a,b):router.through(",
    "   const d=studioGesture?.card||!boxes.has(visible.source)||!boxes.has(visible.target)?curve(a,b):router.through(");
  const oldStock="  stockExists:(id,nodes=WIRE19.nodes)=>nodes.has(id)||wireSignals.has(id)||WIRE19.controls.has(id),";
  change(oldStock,`  stockExists:Object.assign(id=>WIRE19.nodes.has(id)||wireSignals.has(id)||WIRE19.controls.has(id),
   {quantity:id=>wireQuantity(id)}),stockScope:wireStockScope,`);
  // Restore against the proposed stock graph, not the graph being replaced.
  html=html.replaceAll('id=>patch.nodes.has(id)||WIRE19.controls.has(id)||wireSignals.has(id)','wireStockScope(patch.nodes)');
  return html;
}
