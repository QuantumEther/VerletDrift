// Stage 07 Phase IV runs group presentation on top of the native Studio graph.
export function groupsModel(source, edit) {
  const anchor = '      for(const l of links){\n        if(inside(l.target)';
  return edit(source, anchor, `      if(g.outputNames!==undefined&&(!object(g.outputNames)||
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
        if(inside(l.target)`);
}

export function groupsRuntime(source, edit) {
  const replace = (from,to) => { source=edit(source,from,to); };
  replace('      revealGroup:id=>{if(desk.location()!==id)desk.enter(id);},',
    '      revealGroup:id=>{if(desk.location()!==id)desk.enter(id);},\n      revealComponent:id=>desk.reveal(id),\n      groupControls:()=>desk.controls(),');
  return source;
}

export function groupsEditor(source, edit) {
  const replace=(from,to)=>{source=edit(source,from,to);};
  replace("    const crumb=element('div',undefined,{className:'ac-crumb'});",`    const crumb=element('div',undefined,{className:'ac-crumb',ariaLabel:'Group path'});
    const views=new Map();
    let viewRequest=0,selectedBefore=null;
    function saveView(){
      if(!panel.open||!host.canvasView)return;
      if(views.size>=48&&!views.has(location))views.delete(views.keys().next().value);
      views.set(location,host.canvasView());
    }
    function navigate(id,reveal){
      if(id!==null&&!group(id))throw Error('This group is no longer available');
      saveView();
      location=id;drawCrumbs();host.native();
      if(panel.dataset.view!=='patch'&&panel.dataset.view!=='lab')panel.querySelector('.ac-nav [data-view=patch]')?.click();
      const request=++viewRequest,view=views.get(id);
      if(!view)host.fit();
      requestAnimationFrame(()=>{
        if(request!==viewRequest||location!==id||!panel.open)return;
        if(view)host.restoreCanvasView(view);
        if(reveal){
          host.select(reveal);
          geometry?.boxes.get(reveal)?.scrollIntoView({block:'nearest',inline:'center'});
        }
      });
    }
    function reveal(id){
      if(!node(id)&&!group(id))return false;
      if(panel.open)selectedBefore={context:location,node:selection().at(-1)??null};
      navigate(parent(id)??null,id);
      return true;
    }
    function controls(mainOnly=false){
      const snapshot=[];
      for(const g of data().groups)for(const p of g.parameters){
        const n=node(p.id),spec=fields[p.key];if(!n||!spec||(mainOnly&&!p.main))continue;
        const info=window.ApexQuantities.studioPort(window.ApexStudioModel,n,p.key);
        const writer=graph().modulation.get(n.id+':'+p.key);
        snapshot.push({id:'group:'+g.id+':'+n.id+':'+p.key,groupId:g.id,nodeId:n.id,group:g.name,
          name:p.name||spec.label,description:p.description||'',category:p.category||'Instrument',
          main:p.main===true,control:p.control||'number',parameter:p.key,
          base:n.params[p.key],effective:api.param(n,p.key),quantity:info.quantity,unit:info.unit,
          default:spec.value,range:[spec.min,spec.max],step:spec.step,
          writer:writer&&!writer.muted?writer.source:null});
      }
      return snapshot;
    }
    const groupDock=window.ApexGroupControls.dock({read:()=>controls(true),reveal,write(id,value){
      const address=controls().find(p=>p.id===id&&p.main);
      if(!address)throw Error('This parameter is no longer exposed on Main');
      mutate(d=>{d.nodes.find(n=>n.id===address.nodeId).params[address.parameter]=value});
    }});
    ($('v12Header')??$('wire19Open')).after(groupDock.element);`);
  replace("      drawCrumbs();\n    }\n    function go(id){location=id;drawCrumbs();host.native();host.fit();}",
    `      drawCrumbs();
      groupDock.update();
    }
    function go(id){
      if(panel.open)selectedBefore={context:location,node:selection().at(-1)??null};
      navigate(id);
    }`);
  replace("    const uid=prefix=>prefix+crypto.randomUUID().slice(0,12);",`    const uid=prefix=>prefix+crypto.randomUUID().slice(0,12);
    const remapOutputNames=(group,map)=>group.outputNames?Object.fromEntries(
      Object.entries(group.outputNames).map(([id,name])=>[map(id),name])):undefined;`);
  replace('    function instantiate(raw,container){',
    `    function instantiate(raw,container){
      const selectedPosition=(id,pos)=>[Math.min(2000,pos[0]+28),Math.min(2000,pos[1]+22)];`);
  replace('target.positions[remap(id)]=pos.slice();','target.positions[remap(id)]=selectedPosition(id,pos);');
  replace('          inputs:g.inputs.map(x=>({...x,id:remap(x.id)})),parameters:g.parameters.map(x=>({...x,id:remap(x.id)}))})));',
    '          inputs:g.inputs.map(x=>({...x,id:remap(x.id)})),parameters:g.parameters.map(x=>({...x,id:remap(x.id)})),outputNames:remapOutputNames(g,remap)})));');
  replace('            inputs:g.inputs.map(x=>({...x,id:map.get(x.id)})),outputs:g.outputs.map(k=>map.get(k)),parameters:g.parameters.map(x=>({...x,id:map.get(x.id)}))})));',
    `            inputs:g.inputs.map(x=>({...x,id:map.get(x.id)})),outputs:g.outputs.map(k=>map.get(k)),parameters:g.parameters.map(x=>({...x,id:map.get(x.id)})),outputNames:remapOutputNames(g,id=>map.get(id))})));
          for(const [id,pos] of Object.entries(d.positions))if(map.has(id))d.positions[map.get(id)]=pos.map(v=>clamp(v+24,-2000,2000));`);
  replace('            g.members=g.members.filter(k=>!set.has(k));g.outputs=g.outputs.filter(k=>!set.has(k));',
    `            g.members=g.members.filter(k=>!set.has(k));g.outputs=g.outputs.filter(k=>!set.has(k));
            if(g.outputNames)for(const id of Object.keys(g.outputNames))if(set.has(id))delete g.outputNames[id];`);
  replace("      box.append(btn('Enter group',()=>go(g.id)));",
    `      box.append(btn('Enter group',()=>go(g.id)),element('small','Instances are independent copies. Edits affect only this group.'));
      const library=element('details',undefined,{className:'v-param-fold'});
      library.append(element('summary','Reusable group library'));
      const selectSaved=element('select',undefined,{ariaLabel:'Saved group'});
      const scan=()=>selectSaved.replaceChildren(...window.ApexGroupControls.library.list().map(row=>new Option(row.name,row.id)));
      scan();
      library.append(selectSaved,btn('Save group to library',()=>{window.ApexGroupControls.library.save(g.name,packageGroup(g.id));scan();}),
        btn('Instantiate saved group',()=>instantiate(window.ApexGroupControls.library.get(selectSaved.value),location)),
        btn('Remove saved group',()=>{window.ApexGroupControls.library.remove(selectSaved.value);scan();}));
      box.append(library);`);
  replace("      for(const {id,key} of g.parameters)box.append(element('small',label(id)),field(node(id),key));",
    `      for(const parameter of g.parameters){
        const {id,key}=parameter,spec=fields[key];
        if(!spec)continue;
        const editParam=(property,value)=>change('parameters',g.parameters.map(p=>
          p.id===id&&p.key===key?{...p,[property]:value}:p));
        const row=element('details',undefined,{className:'v-param-fold'});
        row.append(element('summary',(parameter.name||spec.label)+' · '+label(id)),field(node(id),key));
        const name=element('input',undefined,{value:parameter.name||spec.label,maxLength:64,onchange:handle(e=>editParam('name',e.target.value.trim()||spec.label))});
        const description=element('input',undefined,{value:parameter.description||'',maxLength:240,onchange:handle(e=>editParam('description',e.target.value))});
        const category=element('input',undefined,{value:parameter.category||'Instrument',maxLength:40,onchange:handle(e=>editParam('category',e.target.value.trim()||'Instrument'))});
        const pin=element('input',undefined,{type:'checkbox',checked:parameter.main===true,onchange:handle(e=>editParam('main',e.target.checked))});
        const presentation=element('select');presentation.append(new Option('Number','number'),new Option('Slider','slider'));
        presentation.value=parameter.control||'number';presentation.onchange=handle(e=>editParam('control',e.target.value));
        row.append(labeled('Display name',name),labeled('Description',description),labeled('Category',category),
          labeled('Show on Main',pin),labeled('Main control style',presentation));
        box.append(row);
      }`);
  replace("          const signature=x=>typeof x==='string'?x:JSON.stringify(x);",
    "          const signature=x=>typeof x==='string'?x:x.id+':'+(x.port??x.key);");
  replace("          check.onchange=handle(()=>{try{change(list,has?g[list].filter(x=>signature(x)!==signature(item)):[...g[list],item]);}catch(e){check.checked=has;throw e;}});",
    `          check.onchange=handle(()=>{try{
            if(has&&list==='outputs'){
              mutate(d=>{
                const saved=d.groups.find(row=>row.id===g.id);saved.outputs=saved.outputs.filter(x=>x!==item);
                if(saved.outputNames)delete saved.outputNames[item];
              });
            }else change(list,has?g[list].filter(x=>signature(x)!==signature(item)):[...g[list],item]);
          }catch(e){check.checked=has;throw e;}});`);
  replace("      box.append(exposed);",
    `      box.append(exposed);
      const aliases=element('details',undefined,{className:'v-param-fold'});
      aliases.append(element('summary','Rename exposed ports'));
      for(const input of g.inputs){
        const fallback=ports(node(input.id)).find(p=>p.key===input.port).name;
        aliases.append(labeled('Input · '+label(input.id)+' · '+fallback,element('input',undefined,{
          value:input.name||fallback,maxLength:64,onchange:handle(e=>change('inputs',g.inputs.map(p=>
            p.id===input.id&&p.port===input.port?{...p,name:e.target.value.trim()||fallback}:p)))
        })));
      }
      for(const id of g.outputs)aliases.append(labeled('Output · '+label(id),element('input',undefined,{
        value:g.outputNames?.[id]||label(id),maxLength:64,
        onchange:handle(e=>change('outputNames',{...g.outputNames,[id]:e.target.value.trim()||label(id)}))
      })));
      if(g.inputs.length||g.outputs.length)box.append(aliases);`);
  replace("const spec=ports(node(p.id)).find(x=>x.key===p.port),pin=socket(p.id,{...spec,name:label(p.id)+' · '+spec.name});",
    "const spec=ports(node(p.id)).find(x=>x.key===p.port),pin=socket(p.id,{...spec,name:p.name||label(p.id)+' · '+spec.name});");
  replace("pin.append(document.createTextNode(label(id)));pin.dataset.studioType", "pin.append(document.createTextNode(g.outputNames?.[id]||label(id)));pin.dataset.studioType");
  replace("    const search=element('input',undefined,{type:'search',placeholder:'Find a node',size:15});",
    "    const search=element('input',undefined,{type:'search',placeholder:'Find name, operation or unit',ariaLabel:'Find node, operation or unit',size:24});");
  replace(`      const match=[...geometry?.boxes??[]].find(([id])=>label(id).toLowerCase().includes(search.value.toLowerCase()));
      if(!match)throw Error('No matching node in this level');
      match[1].scrollIntoView({block:'nearest',inline:'center'});host.select(match[0]);`,`      const query=search.value.normalize('NFKD').toLowerCase().replaceAll('-', ' ').trim();
      if(!query)throw Error('Enter a node name, operation or unit');
      const ids=[...leaves(location?group(location).members:[...data().groups.map(g=>g.id),...data().nodes.map(n=>n.id)])];
      const match=ids.find(id=>{
        const n=node(id),q=n?window.ApexQuantities.studioPort(window.ApexStudioModel,n):null;
        const destinations=graph().links.filter(edge=>edge.source===id).map(e=>label(e.target)+' '+e.port);
        const terms=[label(id),id,n?.kind,n?.params?.operation?.op,q?.quantity,q?.unit,...destinations]
          .filter(Boolean).join(' ').normalize('NFKD').toLowerCase().replaceAll('-', ' ');
        return query.split(/\\s+/).every(term=>terms.includes(term));
      });
      if(!match)throw Error('No matching node in this group');
      reveal(match);`);
  replace("      btn('Recall',()=>",`      btn('Previous selection',()=>{const old=selectedBefore;if(old)navigate(old.context&&group(old.context)?old.context:null,old.node);}),
      btn('Trace connections',()=>{
        const id=selection().at(-1);
        if(!id)throw Error('Select a node or group to trace');
        const inside=leaves([id]),edges=graph().links;
        const incoming=edges.filter(e=>inside.has(e.target)&&!inside.has(e.source));
        const outgoing=edges.filter(e=>inside.has(e.source)&&!inside.has(e.target));
        const trace=element('dialog',undefined,{className:'phase4-trace',ariaLabel:'Group connection trace'});
        trace.append(element('h2','Connections · '+label(id)));
        for(const [title,list] of [['Incoming',incoming],['Outgoing',outgoing]]){
          trace.append(element('h3',title+' · '+list.length));
          for(const e of list)trace.append(btn(label(e.source)+' → '+label(e.target),()=>{
            trace.close();if(!reveal(e.target)&&!reveal(e.source))host.inspectCable(e);
            else requestAnimationFrame(()=>host.inspectCable(e));
          }));
        }
        trace.append(btn('Close',()=>trace.close()));trace.addEventListener('close',()=>trace.remove(),{once:true});
        panel.append(trace);trace.showModal();
      }),
      btn('Recall',()=>`);
  replace('location:()=>location,mode:()=>listen,changed,inspect','location:()=>location,mode:()=>listen,reveal,controls,changed,inspect');
  return source;
}

export function groupsHost(source,edit){
  const replace=(from,to)=>{source=edit(source,from,to);};
  replace('<link rel="stylesheet" href="../../../apex-composition-lab/stage-07/foundation-editor.css?v=7.6">',
    '<link rel="stylesheet" href="../../../apex-composition-lab/stage-07/foundation-editor.css?v=7.6">\n<script src="../../../apex-composition-lab/stage-07/group-controls.js?v=7.7"></script>\n<link rel="stylesheet" href="../../../apex-composition-lab/stage-07/group-controls.css?v=7.7">');
  replace("  zoom=clamp(value,.35,1.5);board.dataset.compact=String(zoom<.66);board.style.zoom=zoom;",
    `  zoom=clamp(value,.35,1.5);board.dataset.compact=String(zoom<.66);board.style.zoom=zoom;
  board.dataset.detail=zoom<.50?'topology':zoom<.8?'ports':zoom<=1.25?'edit':'diagnostics';`);
  replace("  const selected=ids.map(id=>cards.get(id)?.card).filter(Boolean);","  const selected=ids.map(id=>projection?.boxes.get(id)??cards.get(id)?.card).filter(Boolean);");
  replace('return {selection:()=>operands.slice(),invalidate:',`return {selection:()=>operands.slice(),
  view:()=>({zoom,x:board.parentElement.scrollLeft,y:board.parentElement.scrollTop,ids:operands.slice()}),
  restoreView(view){
   setZoom(view.zoom);selectNodes(view.ids.filter(id=>cards.has(id)||studio?.group(id)));
   board.parentElement.scrollTo(view.x,view.y);
  },
  invalidate:`);
  replace('native:wireOpen,invalidate:',`native:wireOpen,
  canvasView:()=>WIRE19.panel.canvas.view(),restoreCanvasView:view=>WIRE19.panel.canvas.restoreView(view),
  invalidate:`);
  return source;
}
