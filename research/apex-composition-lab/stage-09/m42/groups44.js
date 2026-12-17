// Presentations only. Each scene translates one set of local graph coordinates.
const scenes44=new Map(), cameras44=new Map(), open44=new Set();
let context44, trace44, interfaceDrag44, previous44, adding44;
const inner44=id=>room || (open44.has(containerOf(id)?.id)?containerOf(id).id:'');
const scopeOf44=l=>l&&containerOf(l.a)&&containerOf(l.a)===containerOf(l.b)?containerOf(l.a).id:'';
const scene44=()=>context44||scenes44.get(room||'');
const active44=()=>!!room||open44.size>0;
const camera44=()=>({ox,oy,zoom});
function restore44(view){
  if(view){({ox,oy,zoom}=view);transform();}
}
function reset44(){
  scenes44.clear();open44.clear();cameras44.clear();
  trace44=previous44=adding44=null;
}
function saveView44(){
  return {expanded:[...open44],views:Object.fromEntries(cameras44),inside:room,view:camera44()};
}
function loadView44(saved){
  if(!saved)return;
  for(const a of g.groups||[]){
    if(Array.isArray(saved.expanded)&&saved.expanded.includes(a.id))open44.add(a.id);
    const v=saved.views?.[a.id];
    if(validCamera44(v))cameras44.set(a.id,v);
  }
  if(validCamera44(saved.views?.compact))cameras44.set('compact',saved.views.compact);
  drawGraph();
  if(assembly(saved.inside))enterGroup(saved.inside);
  if(validCamera44(saved.view))restore44(saved.view);
}
function validCamera44(v){
  return v&&[v.ox,v.oy,v.zoom].every(Number.isFinite)&&v.zoom>=.03&&v.zoom<=2&&Math.max(Math.abs(v.ox),Math.abs(v.oy))<200000;
}
function presentationGroup44(a){
  if(!a||a.interface)return a;
  const projected={...a};
  captureInterface42(g,projected);
  return projected;
}
function panel44(a,dir){
  const name=dir==='in'?'Group Input':'Group Output';
  const ports=(a.interface||[]).filter(p=>p.dir===dir);
  return '<div class="portal44" data-side="'+dir+'" data-owner="'+a.id+'"><div class="title">'+name+
    '<button data-edit44="'+a.id+'" title="Edit published sockets">Edit</button></div>'+
    ports.map(p=>{
      const links=affected42(a,p),n=by(p.n);
      const internal=dir==='in'&&inputLink42(p.n,p.port);
      const type=dir==='in'?ins(n)[p.port]:endpoint(g,n,undefined,p.port);
      const label=links.length?(links.length>1?links.length+' destinations · ':'')+links.map(l=>graphTitle(by(dir==='in'?l.a:l.b))).join(', '):
        dir==='out'?'No consumer':internal?'Internal · '+graphTitle(by(internal.a)):'Local';
      return '<button class="binding44 '+cls(type)+(links.length?' linked44':'')+'" data-trace44="'+a.id+'/'+p.id+
        '" title="'+esc(label+' · '+graphTitle(n)+' '+p.n+' / '+p.port)+'"><b>'+esc(p.label)+'</b><span>'+esc(label)+'</span><small></small></button>';
    }).join('')+(!ports.length?'<p>No published sockets</p>':'')+'</div>';
}
function read44(a,p){
  const n=by(p.n),input=p.dir==='in',l=input&&inputLink42(n.id,p.port);
  const type=input?ins(n)[p.port]:endpoint(g,n,undefined,p.port);
  const id=input?l?.a:n.id;
  if(type==='Audio')return id&&running&&rack.get(id)?.meter?levelDB(peak(rack.get(id).meter)):'Audio';
  const raw=id?value42(id,input?sourcePort(l):p.port):inputPolicy42(n,p.port);
  const value=input&&raw===bypass45?inputPolicy42(n,p.port):raw;
  if(typeof value==='string')return type+' · '+value;
  return Number.isFinite(value)?fmt(value,3)+' '+type:value==null?type+' · —':format42(value,type);
}
function paint44(){
  for(const el of all('#inside [data-reading45]')){
    const [id,pid]=el.dataset.reading45.split('/');
    const a=assembly(id),p=a?.interface?.find(p=>p.id===pid);
    if(p){const reading=read44(a,p);if(el.textContent!==reading)el.textContent=reading;}
  }
  const readout=$('traceValue44');
  if(trace44&&readout){
    const [id,pid]=trace44.split('/'),a=presentationGroup44(assembly(id)),p=a?.interface.find(p=>p.id===pid);
    if(p)readout.textContent=read44(a,p);
  }
  for(const scene of scenes44.values())for(const row of scene.rows||[]){
    const value=read44(scene.a,row.p);
    if(row.value.textContent!==value)row.value.textContent=value;
  }
}
function makeScene44(id,nodes,svg){
  const scene={id,nodes,svg,a:assembly(id),dx:0,dy:0,positions:new Map(),rows:[]};
  scenes44.set(id,scene);
  return scene;
}
function mount44(a,scene){
  a=scene.a=presentationGroup44(a);
  scene.nodes.insertAdjacentHTML('beforeend',panel44(a,'in')+panel44(a,'out'));
  scene.panels=[...scene.nodes.querySelectorAll('.portal44')];
  for(const panel of scene.panels){
    for(const el of panel.querySelectorAll('.binding44')){
      const p=a.interface.find(x=>a.id+'/'+x.id===el.dataset.trace44);
      scene.rows.push({el,p,panel,value:el.querySelector('small')});
    }
  }
  scene.connections=svg431('svg');scene.connections.setAttribute('width',1);scene.connections.setAttribute('height',1);scene.connections.classList.add('bindings44');
  scene.svg.after(scene.connections);
}
function render44(){
  scenes44.clear();
  for(const id of open44)if(!assembly(id))open44.delete(id);
  for(const id of cameras44.keys())if(id!=='compact'&&!assembly(id))cameras44.delete(id);
  $('world').querySelectorAll('.sheet44,.bindings44').forEach(el=>el.remove());
  controls44();
  const root=makeScene44(room||'',$('nodes'),$('lines'));
  if(room)mount44(assembly(room),root);
  else for(const a of g.groups||[]){
    const el=root.nodes.querySelector('[data-node="'+a.id+'"]');
    if(!el)continue;
    const expanded=open44.has(a.id);
    const title=el.querySelector('.title');
    title.lastElementChild?.matches('svg')&&title.lastElementChild.remove();
    title.insertAdjacentHTML('beforeend','<button data-toggle44="'+a.id+'" aria-expanded="'+expanded+
      '" title="'+(expanded?'Collapse':'Expand')+' inline">'+(expanded?'Collapse ↑':'⊞')+'</button>');
    for(const jack of el.querySelectorAll('[data-public-port]')){
      const p=a.interface.find(x=>x.id===jack.dataset.publicPort);
      jack.classList.toggle('used',!!affected42(a,p).length);
    }
    if(!expanded)continue;
    el.classList.add('expanded44');
    title.insertAdjacentHTML('beforeend','<button data-fit44="'+a.id+'">Fit</button><button data-add44="'+a.id+'">+ Node</button><button data-enter44="'+a.id+'">Enter ↗</button>');
    const sheet=document.createElement('div');sheet.className='sheet44';sheet.dataset.scope44=a.id;
    sheet.innerHTML='<svg width="1" height="1" class="innerLines44"></svg><div class="members44">'+cards44(a.members.map(by))+'</div>';
    $('world').append(sheet);
    const child=makeScene44(a.id,sheet.lastElementChild,sheet.firstElementChild);
    child.sheet=sheet;child.shell=el;
    mount44(a,child);
  }
  arrangeScenes44();
  paint44();
}
function arrangeScenes44(){
  for(const scene of scenes44.values()){
    const a=assembly(scene.id);
    if(!a)continue;
    const cards=[...scene.nodes.querySelectorAll('.node')];
    const rects=cards.map(el=>{
      const n=by(el.dataset.node);
      return {x:n.x,y:n.y,w:el.offsetWidth,h:el.offsetHeight};
    });
    const left=Math.min(...rects.map(r=>r.x)),right=Math.max(...rects.map(r=>r.x+r.w));
    const top=Math.min(...rects.map(r=>r.y));
    for(const panel of scene.panels){
      const dir=panel.dataset.side;
      const pos=a.panels44?.[dir]||{x:dir==='in'?left-panel.offsetWidth-78:right+78,y:top};
      panel.style.left=pos.x+'px';panel.style.top=pos.y+'px';
      rects.push({...pos,w:panel.offsetWidth,h:panel.offsetHeight});
    }
    const l=Math.min(...rects.map(r=>r.x))-66,t=Math.min(...rects.map(r=>r.y))-102;
    const w=Math.max(...rects.map(r=>r.x+r.w))-l+66,h=Math.max(...rects.map(r=>r.y+r.h))-t+66;
    scene.bounds={l,t,w,h};
    if(!scene.shell)continue;
    Object.assign(scene.shell.style,{width:w+'px',height:h+'px'});
    for(const {el,p,panel} of scene.rows){
      const jack=scene.shell.querySelector('[data-public-port="'+p.id+'"]');
      const y=parseFloat(panel.style.top)+el.offsetTop+el.offsetHeight/2-t;
      if(!jack)continue;
      jack.style.top=(y-13)+'px';
    }
  }
  if(room)return;
  const root=scenes44.get('');
  const items=visibleNodes().map(n=>{
    const el=root.nodes.querySelector('[data-node="'+n.id+'"]');
    return {n,el,x:n.x,y:n.y,w:el.offsetWidth,h:el.offsetHeight};
  });
  const boxes=[];
  for(const item of items.sort((a,b)=>Number(open44.has(b.n.id))-Number(open44.has(a.n.id)))){
    const {n,el,w,h}=item;
    for(const r of boxes){
      if(item.x+w+24<=r.x||item.x>=r.x+r.w+24||item.y+h+24<=r.y||item.y>=r.y+r.h+24)continue;
      if(!open44.has(n.id)&&n.x<r.n.x)item.x=r.x-w-64;
      else if(n.x>=r.n.x+168)item.x=r.x+r.w+72+(n.x-r.n.x-168);
      else item.y=r.y+r.h+64+Math.max(0,n.y-r.n.y-180);
    }
    const child=scenes44.get(n.id);
    if(child){
      boxes.push(item);child.dx=item.x-child.bounds.l;child.dy=item.y-child.bounds.t;
      child.sheet.style.transform='translate('+child.dx+'px,'+child.dy+'px)';
    }
    root.positions.set(n.id,item);
    el.style.left=item.x+'px';el.style.top=item.y+'px';
  }
}
function routeBindings44(scene,state,preview,force){
  const boxes=[...state.cards.values()], prefs=routing431();
  const geometry=JSON.stringify(boxes);
  state.ports44??=new Map();
  for(const key of state.ports44.keys())if(!scene.rows.some(r=>r.p.id===key))state.ports44.delete(key);
  for(const row of scene.rows){
    const {p,el,panel}=row, input=p.dir==='in',key=scene.id+'/'+p.id;
    const target=terminal431(state,JSON.stringify([p.n,p.port]));
    if(!target)continue;
    const x=parseFloat(panel.style.left),y=parseFloat(panel.style.top)+el.offsetTop+el.offsetHeight/2;
    const left=[x,y],right=[x+panel.offsetWidth,y],local=!affected42(scene.a,p).length;
    const ends=input?[[right,target]]:[[target,left]];
    if(scene.shell)ends.push(input?[[scene.bounds.l,y],left]:[right,[scene.bounds.l+scene.bounds.w,y]]);
    if(!state.ports44.has(p.id))state.ports44.set(p.id,[]);
    const cache=state.ports44.get(p.id);
    row.paths??=[];
    ends.forEach(([s,e],i)=>{
      const part=row.paths[i]??={};
      const stamp=JSON.stringify([s,e,prefs.style])+geometry;
      if(!force&&stamp===part.stamp&&!part.pending)return;
      if(!part.path){
        part.path=svg431('path');part.path.setAttribute('class','wire bindingPath44 '+[...el.classList].filter(c=>c!=='binding44'&&c!=='linked44').join(' '));
        part.path.dataset.trace44=key;scene.connections.append(part.path);
      }
      const cached=cache[i];
      let route;
      if(!force&&cached?.stamp===stamp)route=cached.route;
      else if(!force&&cached&&(preview||prefs.mode==='frozen'))route=Router431.endpointPatch(cached.route,s,e);
      else {
        const start=performance.now();
        route=Router431.solve({s,e,from:i?(input?'boundary':'@out'):input?'@in':p.n,to:i?(input?'@in':'boundary'):input?p.n:'@out',source:key},boxes,[],prefs);
        routingStats431.solveMs+=performance.now()-start;
        routingStats431.solves++;routingStats431.searches+=route.searches;
        cache[i]={stamp,route};
      }
      part.pending=preview;part.stamp=stamp;part.path.setAttribute('d',route.d);
      part.path.classList.toggle('local44',local);
    });
  }
}
function fit44(id){
  const scene=scenes44.get(id);
  const rects=id&&scene?.shell?[scene.shell]:[...$('nodes').querySelectorAll('.node,.portal44')];
  if(!rects.length)return;
  const x=Math.min(...rects.map(el=>parseFloat(el.style.left))),y=Math.min(...rects.map(el=>parseFloat(el.style.top)));
  const w=Math.max(...rects.map(el=>parseFloat(el.style.left)+el.offsetWidth))-x;
  const h=Math.max(...rects.map(el=>parseFloat(el.style.top)+el.offsetHeight))-y;
  previous44=camera44();
  zoom=clamp(Math.min((viewport.clientWidth-50)/w,(viewport.clientHeight-82)/h),.03,1.1);
  ox=(viewport.clientWidth-w*zoom)/2-x*zoom;oy=22+(viewport.clientHeight-h*zoom)/2-y*zoom;transform();
}
function toggle44(id){
  endTrace44();clearPlacement431();
  const before=camera44(),closing=open44.has(id);
  if(closing)open44.delete(id);else open44.add(id);
  cancelLink();wireSel=null;selected=id;
  drawGraph();artwork();inspect();
  if(!closing){
    const shell=scenes44.get(id).shell;
    if(shell.offsetWidth*zoom>viewport.clientWidth||shell.offsetHeight*zoom>viewport.clientHeight)fit44();
    if(open44.size===1)cameras44.set('compact',before);
  }else if(!open44.size)restore44(cameras44.get('compact')||{...before,zoom:Math.max(.84,before.zoom)});
  else fit44();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!g.routing?.noMotion)
    $('world').animate([{opacity:.55},{opacity:1}],{duration:225});
  transform();
}
function tracePort44(key, includeControls=false){
  const [id,pid]=key.split('/'),a=presentationGroup44(assembly(id)),p=a?.interface?.find(x=>x.id===pid);
  if(!p){endTrace44();return;}
  cancelLink();wireSel=null;trace44=key;
  const links=affected42(a,p),incoming=p.dir==='in';
  const external=links.map(l=>incoming?l.a:l.b);
  const visited=new Set([p.n]),walk=[p.n],edges=new Set(links.map(routingKey431));
  for(const n of walk)for(const l of g.links){
    const next=incoming?l.b:l.a;
    if((incoming?l.a:l.b)!==n||!a.members.includes(next))continue;
    if(!includeControls&&!incoming&&ins(by(l.b))[l.i]!=='Audio'&&out(by(p.n))==='Audio')continue;
    edges.add(routingKey431(l));
    if(!visited.has(next)){visited.add(next);walk.push(next);}
  }
  if(incoming)for(const id of external)for(const l of g.links)if(l.b===id){edges.add(routingKey431(l));visited.add(l.a);}
  for(const n of external)visited.add(n);
  visited.add(a.id);
  for(const scene of scenes44.values())for(const [k,x] of routingViews431.get(scene.id)?.edges||[]){
    x.dom.group.classList.toggle('dim431',!edges.has(k));x.dom.line.classList.toggle('active',edges.has(k));
  }
  for(const el of all('#world [data-node]'))el.classList.toggle('quiet44',!visited.has(el.dataset.node));
  for(const el of all('#world [data-trace44]'))el.classList.toggle('current44',el.dataset.trace44===key);
  const label=id=>esc(graphTitle(by(id))+' · '+id);
  $('inside').innerHTML='<h2>'+esc(a.name+' / '+p.label)+'</h2><p id="traceValue44">'+esc(read44(a,p))+'</p>'+
    section(incoming?'Source':'External destinations')+
    (external.map(n=>'<button class="wide" data-reveal44="'+n+'">'+label(n)+'</button>').join('')||
      '<p>'+(incoming?(inputLink42(p.n,p.port)?'Internal connection':'Local setting'):'No external consumer')+'</p>')+
    (room?'':('<button class="wide" data-follow44="'+key+'">Follow inside ↗</button>'))+
    section((incoming?'Group Input → ':'Group Output ← ')+esc(p.port))+
    '<button class="wide" data-reveal44="'+p.n+'">'+label(p.n)+'</button>'+
    (!incoming&&out(by(p.n))==='Audio'?'<button class="wide" data-dependencies45="'+key+'">'+
      (includeControls?'Show audio path only':'Show pitch, gain and bank dependencies')+'</button>':'')+
    section(incoming?'Downstream dependencies':includeControls?'Signal and control dependencies':out(by(p.n))==='Audio'?'Upstream audio path':'Upstream dependencies')+
    walk.slice(1).map(n=>'<button class="wide" data-reveal44="'+n+'">'+label(n)+'</button>').join('')+
    '<button class="wide" data-end44>End trace</button>';
}
function endTrace44(){
  if(!trace44)return;
  trace44=null;
  for(const el of all('.quiet44,.current44'))el.classList.remove('quiet44','current44');
  traceRouting431();
}
function setup44(){
  viewport.addEventListener('pointerdown',e=>{
    if(e.target.closest('#nav44')){e.stopImmediatePropagation();return;}
    const b=e.target.closest('[data-toggle44],[data-fit44],[data-enter44],[data-edit44],[data-add44],[data-trace44]');
    if(b){e.stopImmediatePropagation();return;}
    const panel=e.target.closest('.portal44');
    if(!panel)return;
    e.stopImmediatePropagation();
    if(routing431().layout)return;
    const a=assembly(panel.dataset.owner);
    interfaceDrag44={panel,a,dir:panel.dataset.side,before:snapshot(),x:parseFloat(panel.style.left),y:parseFloat(panel.style.top),sx:e.clientX,sy:e.clientY};
    panel.setPointerCapture(e.pointerId);
  },true);
  viewport.addEventListener('dblclick',e=>{
    const jack=e.target.closest('[data-public-port]');
    if(!jack)return;
    const id=jack.closest('[data-node]').dataset.node;
    cancelLink();tracePort44(id+'/'+jack.dataset.publicPort);
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,[data-trace44]');
    if(!el)return;
    const d=el.dataset;
    if(d.side44)focusPanel44(...d.side44.split('/'));
    if(d.all44!==undefined)fit44();
    if(d.previous44!==undefined){const old=camera44();restore44(previous44);previous44=old;}
    if(d.toggle44)toggle44(d.toggle44);
    if(d.fit44)fit44(d.fit44);
    if(d.enter44)enterGroup(d.enter44);
    if(d.edit44){
      const a=assembly(d.edit44);
      if(!a.interface&&!change(()=>captureInterface42(g,a)))return;
      showInterface42(a);
    }
    if(d.add44){palette(null,d.add44);}
    if(d.follow44){
      const [id,pid]=d.follow44.split('/');
      const p=presentationGroup44(assembly(id)).interface.find(p=>p.id===pid);
      if(!open44.has(id))enterGroup(id);
      focusPanel44(id,p.dir);tracePort44(d.follow44);
    }
    if(d.trace44)tracePort44(d.trace44);
    if(d.dependencies45)tracePort44(d.dependencies45,el.textContent.startsWith('Show pitch'));

    if(d.end44!==undefined){endTrace44();inspect();}
    if(d.reveal44){
      const key=trace44,id=d.reveal44,a=containerOf(id);
      if(room&&room!==a?.id)home();
      if(a&&!room&&!open44.has(a.id))enterGroup(a.id);
      focusNode(id);tracePort44(key);
    }
  });
  document.addEventListener('pointermove',e=>{
    const d=interfaceDrag44;if(!d)return;
    const dx=e.clientX-d.sx,dy=e.clientY-d.sy;
    if(Math.hypot(dx,dy)<4&&!d.active)return;
    d.active=true;
    (d.a.panels44??={})[d.dir]={x:d.x+dx/zoom,y:d.y+dy/zoom};
    arrangeScenes44();updateRouting431({measure:true,preview:routing431().mode==='release'});
  });
  function finish(cancel){
    const d=interfaceDrag44;interfaceDrag44=null;
    if(!d?.active)return;
    if(cancel){
      const old=JSON.parse(d.before).g.groups.find(a=>a.id===d.a.id);
      if(old.panels44)d.a.panels44=old.panels44;else delete d.a.panels44;
    }
    arrangeScenes44();updateRouting431({measure:true});
    if(!cancel)push(d.before);
  }
  document.addEventListener('pointerup',()=>finish(false));
  document.addEventListener('pointercancel',()=>finish(true));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(interfaceDrag44||trace44)){
      e.stopImmediatePropagation();finish(true);endTrace44();inspect();
    }
  },true);
}
function traceChoices44(a){
  return '<button class="wide" data-toggle44="'+a.id+'">'+(open44.has(a.id)?'Collapse':'Expand')+' inline</button>'+
    section('Follow signal')+(a.interface||[]).map(p=>'<button class="wide" data-trace44="'+a.id+'/'+p.id+'">'+
      esc(p.label)+' · <span data-reading45="'+a.id+'/'+p.id+'">'+esc(read44(a,p))+'</span></button>').join('');
}
function cableChoice44(l){
  const owners=new Set([containerOf(l.a),containerOf(l.b)]);
  return [...owners].filter(Boolean).map(a=>(a.interface||[]).filter(p=>affected42(a,p).includes(l)).map(p=>
    '<button class="wide" data-trace44="'+a.id+'/'+p.id+'">Trace '+esc(a.name+' / '+p.label)+'</button>').join('')).join('');
}
function controls44(){
  let nav=$('nav44');
  if(!nav){nav=document.createElement('div');nav.id='nav44';viewport.append(nav);}
  nav.hidden=!active44();
  if(nav.hidden)return;
  const ids=room?[room]:[...open44];
  nav.innerHTML='<button data-all44>Fit all</button><button data-previous44 title="Previous view">↶ View</button>'+
    ids.map(id=>'<span>'+esc(assembly(id).name)+'</span><button data-side44="'+id+'/in">Inputs</button><button data-side44="'+id+'/out">Outputs</button>'+
    (room?'':'<button data-toggle44="'+id+'">Collapse</button>')).join('');
}
function focusPanel44(id,dir){
  const scene=scenes44.get(id),panel=scene.panels.find(el=>el.dataset.side===dir);
  previous44=camera44();zoom=Math.min(1,viewport.clientHeight/(panel.offsetHeight+90));
  ox=viewport.clientWidth*(dir==='in'?.37:.64)-(scene.dx+parseFloat(panel.style.left)+panel.offsetWidth/2)*zoom;
  oy=viewport.clientHeight*.54-(scene.dy+parseFloat(panel.style.top)+panel.offsetHeight/2)*zoom;
  transform();
}
