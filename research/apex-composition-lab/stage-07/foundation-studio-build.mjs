// Apply opt-in Studio scalar nodes to the existing Stage 07 generated files.
export function foundationStudioModel(source, edit) {
  const replace = (oldText, newText) => { source = edit(source, oldText, newText); };
  replace('  const own=(x,k)=>', `  types.foundation={label:'Typed operation · Studio',group:'Control',out:scalar,
    params:{operation:window.ApexOperations.configure('constant')}};
  const own=(x,k)=>`);
  replace('  const ports=kind=>{\n    const t=types[kind],', `  const ports=node=>{
    const kind=typeof node==='string'?node:node.kind;
    if(kind==='foundation'){
      const compiled=node.foundation??window.ApexOperations.compile(node.params?.operation??types.foundation.params.operation);
      return window.ApexOperations.operations[compiled.config.op].inputs.map(spec=>{
        const input=compiled.inputs[spec.key];
        return {key:spec.key,name:spec.label+' · '+(input.displayUnit??input.unit),unit:scalar};
      });
    }
    const t=types[kind],`);
  replace('![3,4,5].includes(raw.version)', '![3,4,5,6].includes(raw.version)');
  replace("        if(key==='points'){", `        if(key==='operation'&&n.kind==='foundation'){
          value.params.operation=window.ApexOperations.normalize(param);
          continue;
        }
        if(key==='points'){`);
  replace('      value.bypass=n.bypass===true;', `      if(n.kind==='foundation'){
        const compiled=window.ApexOperations.compile(value.params.operation);
        value.params.operation=compiled.config;
        Object.defineProperty(value,'foundation',{value:compiled});
      }
      value.bypass=n.bypass===true;`);
  replace('destination=b&&ports(b.kind).find', 'destination=b&&ports(b).find');
  replace("      const prepared=row.binding===undefined&&b.kind!=='magnitude'?{}:window.ApexQuantities.prepare(row.binding,", `      const foundation=b.kind==='foundation'||nodes.get(source)?.kind==='foundation'||
        (!nodes.has(source)&&stockExists.quantity?.(source)?.requiresQuantity===true);
      const prepared=row.binding===undefined&&!foundation&&b.kind!=='magnitude'?{}:window.ApexQuantities.prepare(row.binding,`);
  replace('ports(nodes.get(x.id).kind).some(p=>p.key===x.port)','ports(nodes.get(x.id)).some(p=>p.key===x.port)');
  replace('version:saved.some(e=>e.binding)||[...nodes.values()].some(n=>n.kind==="magnitude")?5:4,',
    'version:[...nodes.values()].some(n=>n.kind==="foundation")?6:saved.some(e=>e.binding)||[...nodes.values()].some(n=>n.kind==="magnitude")?5:4,');
  // Legacy transfers remain unchanged unless touching the opt-in kind.
  replace('      const edge={id,source,target,port,type,muted,level,...prepared};', `      if(foundation&&type===scalar&&row.binding===undefined)
        throw Error('Typed operation cables need a saved, verified binding. Reconnect the sockets to author it.');
      const edge={id,source,target,port,type,muted,level,...prepared};`);
  return source;
}

export function foundationStudioRuntime(source, edit) {
  const replace = (oldText, newText) => { source = edit(source, oldText, newText); };
  replace("    function numeric(source,snap){", `    function foundationValue(node,snap){
      const values={};
      for(const key of Object.keys(node.foundation.inputs)){
        const edge=graph.modulation.get(node.id+':'+key);
        if(edge&&!edge.muted)values[key]=edgeValue(edge,snap);
      }
      return node.foundation.run(values);
    }
    function numeric(source,snap){`);
  replace("      if(n.kind==='magnitude'){", `      if(n.kind==='foundation')return foundationValue(n,snap).value;
      if(n.kind==='magnitude'){`);
  replace('ports(destination.kind).find(p=>p.key===port)', 'ports(destination).find(p=>p.key===port)');
  replace('ports:id=>graph.nodes.has(id)?ports(graph.nodes.get(id).kind):null,',
    'ports:id=>graph.nodes.has(id)?ports(graph.nodes.get(id)):null,');
  replace("      const controls=element('div',undefined,{className:'studio-fields'});", `      if(n.kind==='foundation'){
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
      const controls=element('div',undefined,{className:'studio-fields'});`);
  replace("      if(t.out==='control'){", `      if(n.kind==='foundation'){
        if(n.muted)return 'Muted';
        const result=foundationValue(n,host.snapshot());
        const unit=n.foundation.output.unit;
        return result.error??(typeof result.value==='boolean'?String(result.value):
          Number.isFinite(result.value)?result.value.toLocaleString('en',{maximumSignificantDigits:8})+' '+unit:'Waiting for input');
      }
      if(t.out==='control'){`);
  replace("        const spec=fields[route.port],isMap=route.port==='value',unit=", `        if(target.kind==='foundation'){
          const adapted=edgeValue(route,state),descriptor=target.foundation.inputs[route.port];
          const effective=foundationValue(target,state);
          return {raw:value,value:adapted,applied:effective.value,lo:-1,hi:1,muted:source?.muted,
            format:v=>String(v)+' '+(descriptor.displayUnit??descriptor.unit)};
        }
        const spec=fields[route.port],isMap=route.port==='value',unit=`);
  replace("      label:id=>desk.group(id)?.name??(graph.nodes.has(id)?graph.nodes.get(id).title??types[graph.nodes.get(id).kind].label:null),", `      label:id=>{
        const node=graph.nodes.get(id);
        return desk.group(id)?.name??node?.title??(node?.kind==='foundation'?
          window.ApexOperations.operations[node.foundation.config.op].label+' · Studio':types[node?.kind]?.label??null);
      },`);
  replace('      motionAudio:()=>audio,', `      motionAudio:()=>audio,
      readFoundation:id=>graph.nodes.get(id)?.kind==='foundation'?foundationValue(graph.nodes.get(id),host.snapshot()):null,`);
  replace("      const snapshot=host.snapshot(), value=key==='value'?edgeValue(edge,snapshot):param(n,key,snapshot);", `      const snapshot=host.snapshot();
      if(n.kind==='foundation'){
        const value=edgeValue(edge,snapshot);
        return value===undefined?'Invalid input':String(value);
      }
      const value=key==='value'?edgeValue(edge,snapshot):param(n,key,snapshot);`);
  replace("      const current=panel.querySelector('[data-studio-last]');", `      const value=panel.querySelector('[data-foundation-studio-value]');
      if(value&&graph.nodes.has(value.dataset.foundationStudioValue)){
        const text=cardValue(value.dataset.foundationStudioValue);
        if(value.textContent!==text)value.textContent=text;
      }
      const current=panel.querySelector('[data-studio-last]');`);
  return source;
}

export function foundationStudioEditor(source, edit) {
  const replace = (oldText, newText) => { source = edit(source, oldText, newText); };
  replace("version:links.some(l=>l.binding)||d.nodes.some(n=>set.has(n.id)&&n.kind==='magnitude')?5:4,",
    "version:d.nodes.some(n=>set.has(n.id)&&n.kind==='foundation')?6:links.some(l=>l.binding)||d.nodes.some(n=>set.has(n.id)&&n.kind==='magnitude')?5:4,");
  replace('ports(n.kind))choice', 'ports(n))choice');
  replace('ports(node(p.id).kind).find', 'ports(node(p.id)).find');
  replace('ports(outside.kind).find', 'ports(outside).find');
  return source;
}
