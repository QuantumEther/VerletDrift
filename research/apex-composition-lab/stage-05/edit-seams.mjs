export function applyEditSeams(edit){
  edit(` let operands=[],boxReady=false,projection=null;`,`
 let operands=[],boxReady=false,projection=null;
 let reconnecting=null,reconnectDrag=null,suppressSocketClick=null;`);
  edit(` ui.canvas.refresh();wireDependencies`,` if(selected){
  const moves=wireElement('div','wire-route-actions stage5-cable-ends');
  moves.append(wireButton('Move source',()=>ui.canvas.moveCable(selected,'source')),
    wireButton('Move destination',()=>ui.canvas.moveCable(selected,'target')));
  ui.list.append(moves);
 }
 ui.canvas.refresh();wireDependencies`);
  edit(` function editSelection(action){
  if(studio?.edit(action,operands,ui.routeId))return;`,` function editSelection(action){
  const cable=studioRoutes().find(r=>r.id===ui.routeId);
  if(cable){
   if(action==='delete'){disconnectCable(cable);return;}
   if(action==='duplicate'){wireStatus('Select node titles to duplicate nodes.');return;}
   if(studio?.edit(action,[],cable.id))return;
  }else if(studio?.edit(action,operands,null))return;`);
  edit(`   graph.links=graph.links.filter(l=>l!==route&&!selected.has(l.source)&&!selected.has(l.target));`,`   graph.links=graph.links.filter(l=>!selected.has(l.source)&&!selected.has(l.target));`);
  edit(`  $('wireOperands').textContent=operands.length`,`  $('wireDeleteSelection').textContent=ui.routeId?'Remove cable':'Remove selected nodes';
  $('wireOperands').textContent=operands.length`);
  edit(`  operands=[];
  ui.inspector.open=true;
  armed=null;boxReady=false;ui.scope=null;ui.routeId=route.id;wireRender();`,`  operands=[];
  reconnecting=null;
  ui.inspector.open=true;
  armed=null;boxReady=false;ui.scope=null;ui.routeId=route.id;wireRender();`);
  edit(` function connection(source,target,port,range){
  const next=wireExportGraph();`,` function connection(source,target,port,range,replaced){
  const next=wireExportGraph();
  const socket=wirePorts(target).find(p=>p.key===port);
  if(!socket||source===target)throw Error('Choose a compatible input on another node');
  const previous=next.links.find(l=>wireRouteId(l)===replaced);
  if(replaced&&!previous)throw Error('The cable is no longer available');
  const equals=l=>l.source===source&&l.target===target&&l.port===port;
  const existing=next.links.find(equals);
  if(existing&&existing!==previous){
   if(previous)throw Error('That cable is already connected');
   return next;
  }
  next.links=next.links.filter(l=>l!==previous&&(socket.many||l.target!==target||l.port!==port));`);
  edit(`  }else next.links.push({source,target,port});
  return next;
 }
 function suggestedRange`,`  }else next.links.push({source,target,port,...(previous?{muted:previous.muted}:{})});
  return next;
 }
 function disconnectCable(route){
  if(studio?.cut(new Set([route.id]))){
   selectNodes([]);wireStatus('Cable removed.');return;
  }
  const graph=wireExportGraph();
  graph.links=graph.links.filter(l=>wireRouteId(l)!==route.id);
  if(wireChange(graph)){selectNodes([]);wireStatus('Cable removed.');}
 }
 function socketLinks(id,port){
  return studioRoutes().filter(r=>r.target===id&&r.port===port);
 }
 function moveCable(route,end){
  if(!studioRoutes().some(r=>r.id===route.id))return;
  selectRoute(route);
  reconnecting={route,end};
  refresh();wireStatus('Choose a new '+(end==='source'?'output':'input')+'. Escape cancels.');
 }
 function moveEndpoints(id,port){
  const {route,end}=reconnecting;
  return end==='source'?[id,route.target,route.port]:[route.source,id,port];
 }
 function reconnectError(id,port){
  const {route}=reconnecting,[source,target,key]=moveEndpoints(id,port);
  const studioRoute=Boolean(route.type);
  if(Boolean(studio?.isCustom(source,target))!==studioRoute)return 'Choose sockets from the same routing domain';
  if(studioRoute)return studio.portError(source,target,key,route.id);
  try{wirePrepareGraph(connection(source,target,key,null,route.id));return '';}
  catch(error){return error.message;}
 }
 function reconnect(id,port){
  const error=reconnectError(id,port);
  if(error){wireStatus(error);return false;}
  const {route}=reconnecting,[source,target,key]=moveEndpoints(id,port);
  if(source===route.source&&target===route.target&&key===route.port){selectRoute(route);return true;}
  try{
   if(route.type)selectRoute(studio.connect(source,target,key,route.id));
   else {
    if(!wireChange(connection(source,target,key,null,route.id)))return false;
    selectRoute(WIRE19.routes.find(r=>r.source===source&&r.target===target&&r.port===key));
   }
   return true;
  }catch(error){wireStatus(error.message);return false;}
 }
 function beginSocketReconnect(e,id,port,button){
  if(e.button!==0||(!port&&!e.altKey)||armed||reconnecting||drag||gesture||boxReady)return;
  const peers=port?socketLinks(id,port):studioRoutes().filter(r=>r.source===id);
  const route=peers.find(r=>r.id===ui.routeId)??(peers.length===1?peers[0]:null);
  if(!route)return;
  if(!port){e.stopImmediatePropagation();e.preventDefault();}
  reconnectDrag={button,route,end:port?'target':'source',pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  button.setPointerCapture(e.pointerId);
 }
 function moveSocketReconnect(e){
  const grab=reconnectDrag;if(grab?.pointer!==e.pointerId)return;
  if(!grab.moved&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>5){
   grab.moved=true;moveCable(grab.route,grab.end);
  }
  if(grab.moved){grab.cursor=point(e.clientX,e.clientY);schedule();}
 }
 function finishSocketReconnect(e,cancelled=false){
  const grab=reconnectDrag;if(grab?.pointer!==e.pointerId)return;
  reconnectDrag=null;
  if(grab.button.hasPointerCapture(e.pointerId))grab.button.releasePointerCapture(e.pointerId);
  if(!grab.moved){schedule();return;}
  suppressSocketClick=grab.button;
  setTimeout(()=>{if(suppressSocketClick===grab.button)suppressSocketClick=null;},0);
  const hit=cancelled?null:document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-jack]');
  const input=grab.end==='target';
  if(hit?.dataset.jack===(input?'in':'out')){
   const error=reconnectError(hit.dataset.endpoint,hit.dataset.port);
   if(!error&&reconnect(hit.dataset.endpoint,hit.dataset.port))return;
   selectRoute(grab.route);wireStatus(error||'Cable unchanged.');return;
  }
  selectRoute(grab.route);
  wireStatus('Cable unchanged. Choose a compatible socket to move it.');
 }
 function suggestedRange`);
  edit(`  if(WIRE19.nodes.get(id)?.kind==='rate'&&!ui.mapNext.checked)return false;`,`  if(!ui.mapNext.checked&&(WIRE19.nodes.get(id)?.kind==='rate'||socketLinks(id,key).some(l=>!l.type)))return false;`);
  edit(` function connectionError(id,key){
  if(studio?.isCustom(armed,id)){`,` function connectionError(id,key){
  if(reconnecting?.end==='target')return reconnectError(id,key);
  if(studio?.isCustom(armed,id)){`);
  edit(` function connect(id,key){
  if(!armed){select(id,'in');wireStatus('Showing what feeds '+wireLabel(id)+'.');return}`,` function connect(id,key){
  if(reconnecting){
   if(reconnecting.end==='target')reconnect(id,key);
   else wireStatus('Choose a new output or press Escape.');
   return;
  }
  if(!armed){
   const links=socketLinks(id,key);
   if(links.length===1){selectRoute(links[0]);return;}
   select(id,'in');operands=[];showOperands();
   wireStatus('Showing what feeds '+wireLabel(id)+'.');return;
  }`);
  edit(`  if(mapped&&candidate(id,key)){openMapper(source,id,range,apply,Boolean(exact));return}`,`  const error=connectionError(id,key);
  if(error){wireStatus(error);return;}
  if(mapped){openMapper(source,id,range,apply,Boolean(exact));return}`);
  edit(`  operands=[id];armed=id;select(id,'out');wireStatus('From '+wireLabel(id)+' → choose a highlighted input.');`,`  if(reconnecting?.end==='source'){reconnect(id);return;}
  if(reconnecting){wireStatus('Choose a new input or press Escape.');return;}
  operands=[];armed=id;select(id,'out',true);wireStatus('From '+wireLabel(id)+' → choose a highlighted input.');`);
  edit(`  endDrag();armed=null;boxReady=false;refresh();wireStatus(instructions)`,`  endDrag();
  const wireDrag=reconnectDrag;reconnectDrag=null;
  if(wireDrag?.button.hasPointerCapture(wireDrag.pointer))wireDrag.button.releasePointerCapture(wireDrag.pointer);
  armed=null;reconnecting=null;boxReady=false;refresh();wireStatus(instructions)`);
  edit(`  button.dataset.jack=input?'in':'out';button.dataset.endpoint=id;`,`  button.dataset.jack=input?'in':'out';button.dataset.endpoint=id;
  button.addEventListener('pointerdown',e=>beginSocketReconnect(e,id,port?.key,button));
  button.addEventListener('pointermove',moveSocketReconnect);
  button.addEventListener('pointerup',finishSocketReconnectEvent);
  button.addEventListener('pointercancel',e=>finishSocketReconnect(e,true));
  button.addEventListener('lostpointercapture',e=>finishSocketReconnect(e,true));
  function finishSocketReconnectEvent(e){finishSocketReconnect(e);}`);
  edit(`   button.onclick=()=>connect(id,port.key);`,`   button.onclick=()=>{if(suppressSocketClick!==button)connect(id,port.key);};`);
  edit(`  button.onclick=e=>{if(preview(e)){pin(id);return}if(e.detail===0)click()};`,`  button.onclick=e=>{if(suppressSocketClick===button)return;if(preview(e)){pin(id);return}if(e.detail===0)click()};`);
  edit(`   if(e.button!==0||drag||gesture||preview(e)||(!inline&&boxReady))return;`,`   if(e.button!==0||drag||gesture||preview(e)||(!inline&&boxReady)||suppressSocketClick===button)return;
   if(reconnecting){
    if(reconnecting.end==='source'){e.preventDefault();reconnect(id);}
    return;
   }`);
  edit(`   hit.onclick=()=>selectRoute(r);hit.ondblclick`,`   line.setAttribute('aria-hidden','true');hit.setAttribute('role','button');
   hit.setAttribute('tabindex',ui.routeId===r.id?'0':'-1');
   hit.setAttribute('aria-label',wireLabel(r.source)+' to '+wireLabel(r.target)+' cable');
   hit.onclick=()=>selectRoute(r);
   hit.oncontextmenu=e=>{if(!e.ctrlKey&&!e.altKey){e.preventDefault();selectRoute(r);}};
   hit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectRoute(r);}};
   hit.ondblclick`);
  edit(`  if(armed&&drag&&!drag.inline){`,`  if(reconnectDrag?.cursor&&reconnecting){
   const {route,end}=reconnecting;
   const fixed=end==='target'?projection?.pin(route.source)||cards.get(route.source)?.output:
     projection?.pin(route.target,route.port)||cards.get(route.target)?.inputs.get(route.port)?.button;
   if(fixed){
    const p=anchor(fixed,end==='target'?'out':'in'),m=reconnectDrag.cursor;
    const line=path(end==='target'?curve(p,m):curve(m,p),'wire-canvas-line');
    line.setAttribute('stroke','#ffe0af');line.setAttribute('stroke-width','3');line.setAttribute('stroke-dasharray','5 4');
    transient.append(line);
   }
  }
  if(armed&&drag&&!drag.inline){`);
  edit(`  const identity=button.getAttribute('aria-label');
  const unit=port?wirePorts(id).find(p=>p.key===port).unit:wireUnit(id);`,`  const identity=button.getAttribute('aria-label');
  const inputSpec=port&&wirePorts(id).find(p=>p.key===port);
  const unit=inputSpec?inputSpec.unit:wireUnit(id);
  const replaces=inputSpec&&!inputSpec.many&&links.length&&(armed||reconnecting?.end==='target');
  const occupiedHint=replaces?' · Replaces the current cable':'';`);
  edit(`(state==='incompatible'?' · '+connectionError(id,port):'');`,`(state==='incompatible'?' · '+connectionError(id,port):occupiedHint);`);
  edit(`+' · '+availability;`,`+' · '+availability+(state==='compatible'||state==='mappable'?occupiedHint:'');`);
  edit(`  button.dataset.studioType=type;
  if(type==='event'`,`  button.dataset.studioType=type;
  if(reconnecting){
   const relevant=port?reconnecting.end==='target':reconnecting.end==='source';
   const error=relevant?reconnectError(id,port):'Choose the other socket type';
   button.dataset.state=error?'incompatible':'compatible';button.dataset.badge=error?'×':'+';
   button.title=identity+' · '+(error||'Reconnect cable here'+occupiedHint);
   return;
  }
  if(type==='event'`);
  edit(`  if(ui.dialog.open)ui.refreshLibrary();schedule();`,`  for(const [,el] of projection?.boxes??[]){
   if(!el.classList.contains('ac-group'))continue;
   for(const socket of el.querySelectorAll('[data-jack]'))describe(socket,socket.dataset.endpoint,socket.dataset.port);
  }
  if(ui.dialog.open)ui.refreshLibrary();schedule();`);
  edit(`  if(gesture||drag||e.metaKey)return;`,`  if(gesture||drag||reconnectDrag||reconnecting||e.metaKey)return;`);
  edit(`  if(armed){cancel();return}
  focusCanvas();`,`  if(armed||reconnecting){cancel();return}
  focusCanvas();`);
  edit(` function pending(){return Boolean(armed||drag||gesture||boxReady)}`,` function pending(){return Boolean(armed||drag||gesture||boxReady||reconnecting||reconnectDrag)}
 function removeSelection(){
  if(pending()){cancelOperation();wireStatus('Wiring cancelled.');return;}
  editSelection('delete');
 }`);
  edit(`  if(drag||gesture){wireStatus('Finish the pointer gesture or press Escape to cancel.');return}
  if(armed||boxReady)cancel();`,`  if(drag||gesture||reconnectDrag){wireStatus('Finish the pointer gesture or press Escape to cancel.');return}
  if(armed||boxReady||reconnecting)cancel();`);
  edit(`  KeyX:()=>editSelection('delete'),KeyM:`,`  KeyX:removeSelection,Delete:removeSelection,Backspace:removeSelection,KeyM:`);
  edit(` for(const [id,action] of Object.entries(menuActions))$(id).onclick=()=>command(action);`,` for(const [id,action] of Object.entries(menuActions))$(id).onclick=()=>action===removeSelection?removeSelection():command(action);`);
  edit(`   command(action);
  }
 };
 ui.dialog.addEventListener('click'`,`   if(action===removeSelection)removeSelection();else command(action);
  }
 };
 ui.dialog.addEventListener('click'`);
  edit(`function wireChange(graph,pins){
 try{
  const next=wirePrepareGraph(graph);
  histCommit();
  if(pins)WIRE19.panel.mixerVisible=pins;
  studio?.trim(next.nodes);`,`function wireChange(graph,pins,cutIds){
 try{
  const next=wirePrepareGraph(graph);
  const acoustic=cutIds&&studio?.prepareCut(cutIds);
  histCommit();
  if(pins)WIRE19.panel.mixerVisible=pins;
  if(acoustic)studio.restore(acoustic);
  studio?.trim(next.nodes);`);
  edit(`   const acousticCut=studio?.cut(g.cut);
   if(g.cut.size&&(before!==next.links.length&&wireChange(next)||acousticCut))wireStatus('Cut '+g.cut.size+' cable(s).');
   else if(!g.cut.size)wireStatus('No cables crossed.');`,`   const cut=g.cut.size&&(before!==next.links.length?wireChange(next,undefined,g.cut):studio?.cut(g.cut));
   if(cut)wireStatus('Cut '+g.cut.size+' cable(s).');
   else if(!g.cut.size)wireStatus('No cables crossed.');`);
  edit('id="wireCanvasSvg" aria-hidden="true"','id="wireCanvasSvg" aria-label="Patch cables"');
  edit("inspectCable:selectRoute,open(id){","inspectCable:selectRoute,moveCable,open(id){");
}
