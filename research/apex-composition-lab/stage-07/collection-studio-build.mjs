/* Studio adaptation for fixed-capacity typed collections. */
export function collectionHostBuild(source,edit){
  const assets='../../../apex-composition-lab/stage-07/';
  const anchor='<script src="'+assets+'foundation-editor.js?v=7.6"></script>';
  return edit(source,anchor,anchor+'\n'+['collections','collection-editor'].map(name=>
    '<script src="'+assets+name+'.js?v=7.7"></script>').join('\n')+
    '\n<link rel="stylesheet" href="'+assets+'collection-editor.css?v=7.7">');
}
export function collectionStudioModel(source,edit){
  const replace=(from,to)=>{source=edit(source,from,to);};
  replace('  const own=(x,k)=>', `  const collections=window.ApexCollections;
  for(const [kind,label,out] of [
    ['editableTable','Editable Table','collection'],
    ['collection','Collection Transform','collection'],
    ['collectionValue','Collection Value','control']
  ])types[kind]={label,group:'Collections',out,params:{collection:collections.configure(kind)}};
  const own=(x,k)=>`);
  replace("    if(kind==='foundation'){", `    if(collections.isKind(kind)){
      const plan=node.collectionPlan??collections.compile(kind,node.params?.collection??types[kind].params.collection);
      return plan.keys.map(key=>{
        const spec=plan.inputs[key];
        return {key,name:spec.name+' · '+spec.displayUnit,unit:spec.signalClass};
      });
    }
    if(kind==='foundation'){`);
  replace('![3,4,5,6].includes(raw.version)','![3,4,5,6,7].includes(raw.version)');
  replace("        if(key==='points'){", `        if(key==='collection'&&collections.isKind(n.kind)){
          value.params.collection=collections.compile(n.kind,param).config;
          continue;
        }
        if(key==='points'){`);
  replace('      value.bypass=n.bypass===true;', `      if(collections.isKind(n.kind)){
        const plan=collections.compile(n.kind,value.params.collection);
        value.params.collection=plan.config;
        Object.defineProperties(value,{collectionPlan:{value:plan},collectionScratch:{value:{}},
          collectionCache:{value:{snapshot:null,result:undefined}}});
      }
      value.bypass=n.bypass===true;`);
  replace("      if((type===scalar||type==='spectrum')&&incoming.has(inlet))", "      if((type===scalar||type==='spectrum'||type==='collection')&&incoming.has(inlet))");
  replace("      if(type===scalar||type==='spectrum')incoming.set(inlet,source);", "      if(type===scalar||type==='spectrum'||type==='collection')incoming.set(inlet,source);");
  replace("      const foundation=b.kind==='foundation'||nodes.get(source)?.kind==='foundation'||", "      const foundation=b.kind==='foundation'||nodes.get(source)?.kind==='foundation'||\n        collections.isKind(b.kind)||collections.isKind(nodes.get(source)?.kind)||");
  replace("      if(type===scalar)modulation.set(inlet,edge);", "      if(type===scalar||type==='collection')modulation.set(inlet,edge);");
  replace('version:[...nodes.values()].some(n=>n.kind==="foundation")?6:', 'version:[...nodes.values()].some(n=>collections.isKind(n.kind))?7:[...nodes.values()].some(n=>n.kind==="foundation")?6:');
  return source;
}
export function collectionStudioRuntime(source,edit){
  const replace=(from,to)=>{source=edit(source,from,to);};
  replace("    function numeric(source,snap){", `    function collectionValue(node,snap){
      const values=node.collectionScratch,plan=node.collectionPlan,cache=node.collectionCache;
      if(cache.snapshot===snap)return cache.result;
      for(const key of plan.keys){
        const edge=graph.modulation.get(node.id+':'+key);
        if(edge&&!edge.muted)values[key]=edgeValue(edge,snap);
        else delete values[key];
      }
      const result=plan.run(values);
      cache.snapshot=snap;cache.result=result;
      return result;
    }
    function numeric(source,snap){`);
  replace("      if(n.kind==='foundation')return foundationValue(n,snap).value;", `      if(window.ApexCollections.isKind(n.kind))return collectionValue(n,snap);
      if(n.kind==='foundation')return foundationValue(n,snap).value;`);
  replace("      if(n.kind==='foundation'){\n        const live=", `      if(window.ApexCollections.isKind(n.kind)){
        const live=element('output',cardValue(id),{className:'studio-last'});
        live.dataset.collectionStudioValue=id;
        container.append(live);
        window.ApexCollectionEditor.render(container,n,configuration=>{
          mutate(data=>{
            const next=data.nodes.find(entry=>entry.id===n.id);
            next.params.collection=configuration;
            for(const cable of data.links.filter(row=>row.target===n.id||row.source===n.id)){
              const target=data.nodes.find(entry=>entry.id===cable.target);
              const origin=data.nodes.find(entry=>entry.id===cable.source);
              if(cable.target===n.id&&!ports(next).some(p=>p.key===cable.port))
                throw Error('Disconnect '+cable.port+' before selecting an operation without that input.');
              const describe=window.ApexQuantities.studioPort,model=window.ApexStudioModel;
              const from=origin?describe(model,origin):host.stockExists.quantity(cable.source);
              const to=describe(model,target,cable.port);
              cable.binding=window.ApexQuantities.author(from,to,cable.binding?.referenceUnit);
            }
          });
        });
        return true;
      }
      if(n.kind==='foundation'){
        const live=`);
  replace("      if(t.out==='spectrum')return", `      if(window.ApexCollections.isKind(n.kind)){
        if(n.muted)return 'Muted';
        const result=numeric(id,host.snapshot()),plan=n.collectionPlan;
        const text=plan.error||(result?.array?
          result.length+' elements · '+plan.output.unit+(result.length?' · '+result.array.slice(0,4).join(', ')+(result.length>4?' …':''):''):
          result===undefined?'No current value':result+' '+plan.output.unit);
        return text+(plan.steps?' · '+plan.steps+' bounded steps':'');
      }
      if(t.out==='spectrum')return`);
  replace("      if(n.kind==='foundation'){\n        const value=edgeValue(edge,snapshot);", `      if(window.ApexCollections.isKind(n.kind)){
        const value=edgeValue(edge,snapshot);
        return value?.array?value.length+' elements':value===undefined?'Invalid input':String(value);
      }
      if(n.kind==='foundation'){
        const value=edgeValue(edge,snapshot);`);
  replace("      const value=panel.querySelector('[data-foundation-studio-value]');", `      const collection=panel.querySelector('[data-collection-studio-value]');
      if(collection&&graph.nodes.has(collection.dataset.collectionStudioValue)){
        const text=cardValue(collection.dataset.collectionStudioValue);
        if(collection.textContent!==text)collection.textContent=text;
      }
      const value=panel.querySelector('[data-foundation-studio-value]');`);
  replace("        if(target.kind==='foundation'){", `        if(window.ApexCollections.isKind(target.kind)){
          const descriptor=target.collectionPlan.inputs[route.port],adapted=edgeValue(route,state);
          return {raw:value,value:adapted,applied:adapted,lo:-1,hi:1,muted:route.muted||source?.muted,
            format:v=>String(v)+' '+descriptor.displayUnit};
        }
        if(target.kind==='foundation'){`);
  replace("      motionAudio:()=>audio,", `      motionAudio:()=>audio,
      readCollection:id=>{
        const node=graph.nodes.get(id);
        if(!node?.collectionPlan)return null;
        const value=numeric(id,host.snapshot()),plan=node.collectionPlan;
        return {value:value?.array?value.array.slice(0,value.length):value,error:node.muted?'Muted':plan.error,steps:plan.steps};
      },`);
  return source;
}
export function collectionStudioEditor(source,edit){
  return edit(source,'version:d.nodes.some(n=>set.has(n.id)&&n.kind===\'foundation\')?6:',
    "version:d.nodes.some(n=>set.has(n.id)&&window.ApexCollections.isKind(n.kind))?7:d.nodes.some(n=>set.has(n.id)&&n.kind==='foundation')?6:");
}
