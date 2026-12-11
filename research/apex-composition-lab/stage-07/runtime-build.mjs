// Narrow Stage 07 runtime deltas applied to the unchanged Stage 06 sources.
export function studioModel(source,edit){
  source=edit(source,'  const own=(x,k)=>',`  const quantity=window.ApexQuantities;
  types.magnitude={label:'MagnitudeIn · Studio',group:'Control',out:scalar,numeric:['value'],
    enums:{referenceUnit:quantity.magnitudeOptions},params:{referenceUnit:quantity.magnitudeDefault}};
  const own=(x,k)=>`);
  source=edit(source,"fields[key]?.label??'Value'","fields[key]?.label??(kind==='magnitude'?'Quantity input':'Value')");
  source=edit(source,'      const edge={id,source,target,port,type,muted,level};',`
      const prepared=row.binding===undefined&&b.kind!=='magnitude'?{}:window.ApexQuantities.prepare(row.binding,
        nodes.has(source)?window.ApexQuantities.studioPort(window.ApexStudioModel,nodes.get(source)):
          stockExists.quantity?.(source)??window.ApexQuantities.port(),
        window.ApexQuantities.studioPort(window.ApexStudioModel,b,port));
      const edge={id,source,target,port,type,muted,level,...prepared};`);
  source=edit(source,'links.map(({source,target,port,muted,level},i)=>{','links.map(({source,target,port,muted,level,binding},i)=>{');
  source=edit(source,'return {source,target,port,muted,level,...(pts.length',
    'return {source,target,port,muted,level,...(binding?{binding}:{}),...(pts.length');
  source=edit(source,'![3,4].includes(raw.version)','![3,4,5].includes(raw.version)');
  return edit(source,'data:{version:4,name:raw.name','data:{version:saved.some(e=>e.binding)||[...nodes.values()].some(n=>n.kind==="magnitude")?5:4,name:raw.name');
}
export function studioRuntime(source,edit){
  const q='window.ApexQuantities';
  const replace=(from,to)=>{source=edit(source,from,to);};
  replace("    function numeric(source,snap){",`    function edgeValue(edge,snap){
      const value=edge&&!edge.muted?numeric(edge.source,snap):undefined;
      return edge?.scale===undefined?value:${q}.apply(value,edge.scale);
    }
    function authorLink(source,target,port,referenceUnit){
      const origin=graph.nodes.get(source);
      const from=origin?${q}.studioPort(window.ApexStudioModel,origin):host.stockExists.quantity(source);
      const to=${q}.studioPort(window.ApexStudioModel,graph.nodes.get(target),port);
      const binding=${q}.author(from,to,referenceUnit);
      return {...link(source,target,port),...(binding?{binding}:{})};
    }
    function numeric(source,snap){`);
  replace("      if(n.kind==='lfo')return", `      if(n.kind==='magnitude'){
        const value=edgeValue(graph.modulation.get(n.id+':value'),snap);
        return Number.isFinite(value)?value:undefined;
      }
      if(n.kind==='lfo')return`);
  replace("        try{mutate(data=>{data.nodes.find(x=>x.id===n.id).params[key]=value;});}",`        try{mutate(data=>{
          const edited=data.nodes.find(x=>x.id===n.id);
          edited.params[key]=value;
          if(n.kind==='magnitude'&&key==='referenceUnit'){
            const inlet=data.links.find(edge=>edge.target===n.id&&edge.port==='value');
            if(inlet){
              const source=graph.nodes.get(inlet.source),model=window.ApexStudioModel;
              const from=source?${q}.studioPort(model,source):host.stockExists.quantity(inlet.source);
              inlet.binding=${q}.author(from,${q}.studioPort(model,edited,'value'));
            }
          }
        });}`);
  replace("label=({source:'Input source',", "label=({referenceUnit:'Reference unit',source:'Input source',");
  replace("        const endpoints=isMap?[target.params.min,target.params.max]:[spec?.min??-1,spec?.max??1];",
    "        const endpoints=isMap&&target.kind!=='magnitude'?[target.params.min,target.params.max]:[spec?.min??-1,spec?.max??1];");
  replace("isMap?(types[source?.kind]?.unit??(source?'':host.stockUnit(route.source))):",
    "isMap?(target.kind==='magnitude'?target.params.referenceUnit:types[source?.kind]?.unit??(source?'':host.stockUnit(route.source))):");
  replace("+(t.unit?' '+t.unit:''):'Muted';",
    "+(t.unit?' '+t.unit:''):n.kind==='magnitude'&&!n.muted?'Waiting for verified input':'Muted';");
  replace('const v=edge&&!edge.muted?numeric(edge.source,snap):undefined;', 'const v=edgeValue(edge,snap);');
  replace('const value=edge&&!edge.muted?numeric(edge.source,snap):undefined,f=fields[key];', 'const value=edgeValue(edge,snap),f=fields[key];');
  replace('function connectionDraft(source,target,port,moveId){','function connectionDraft(source,target,port,moveId,referenceUnit){');
  replace('if(same)return {same};','if(same&&referenceUnit===undefined)return {same};');
  replace('const cable=old?{source,target,port,muted:old.muted,level:old.level}:link(source,target,port);',
    'const cable={...authorLink(source,target,port,referenceUnit??old?.binding?.referenceUnit),...(old?{muted:old.muted,level:old.level}:{})};');
  replace('connect(source,target,port,moveId){\n        const {data,id,same}=connectionDraft(source,target,port,moveId);',
    'connect(source,target,port,moveId,referenceUnit){\n        const {data,id,same}=connectionDraft(source,target,port,moveId,referenceUnit);');
  replace('const exists=id=>host.stockExists(id,nextStock);','const exists=host.stockScope(nextStock);');
  replace("        if(!graph.data.links.some(l=>!graph.nodes.has(l.source)&&!exists(l.source)))return;",`        const lost=graph.data.links.some(l=>!graph.nodes.has(l.source)&&!exists(l.source));
        if(!lost&&!graph.links.some(l=>l.binding&&!graph.nodes.has(l.source)))return;`);
  replace('        replace(compile(data,exists));','        const prepared=compile(data,exists);\n        if(lost)replace(prepared);');
  replace("        if(!n||!route.type||!this.insertable(id))return false;",
    "        if(!n||!route.type||!this.insertable(id))return false;\n        if(route.scale!==undefined){announce('Remove the adapter before inserting a processor on this cable');return true;}");
  replace('data.links.push(link(route.source,id,port),{...link(id,route.target,route.port),muted:route.muted});',
    'data.links.push(authorLink(route.source,id,port),{...authorLink(id,route.target,route.port),muted:route.muted});');
  replace("value=key==='value'?numeric(edge.source,snapshot):param(n,key,snapshot);",
    "value=key==='value'?edgeValue(edge,snapshot):param(n,key,snapshot);");
  replace('return {value,lo:Math.min(...endpoints),hi:Math.max(...endpoints),applied,muted:source?.muted,',
    'return {raw:value,value:route.scale===undefined?value:window.ApexQuantities.apply(value,route.scale),lo:Math.min(...endpoints),hi:Math.max(...endpoints),applied,muted:source?.muted,');
  replace('      frames:()=>graph.data.frames??[],',
    '      revealGroup:id=>{if(desk.location()!==id)desk.enter(id);},\n      frames:()=>graph.data.frames??[],');
  return source;
}

export function studioEditor(source,edit){
  return edit(source,
    '      return {...empty(),name:group(id).name,nodes:d.nodes.filter(n=>set.has(n.id)),groups:d.groups.filter(g=>set.has(g.id)),\n        links:d.links.filter(l=>set.has(l.source)&&set.has(l.target)),',
    `      const links=d.links.filter(l=>set.has(l.source)&&set.has(l.target));
      return {...empty(),version:links.some(l=>l.binding)||d.nodes.some(n=>set.has(n.id)&&n.kind==='magnitude')?5:4,name:group(id).name,
        nodes:d.nodes.filter(n=>set.has(n.id)),groups:d.groups.filter(g=>set.has(g.id)),links,`);
}
