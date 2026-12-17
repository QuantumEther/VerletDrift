// Display state is independent of audio evaluation and owned by the editor.
const routingDefaults431 = {style:'adaptive', mode:'live', layout:false, suggest:true, magnet:false, bridges:true, stable:20};
const routingViews431 = new Map();
const routingStats431 = {passes:0, evaluated:0, changed:0, searches:0, solves:0, solveMs:0, geometryMs:0};
const routing431 = () => ({...routingDefaults431,...g.routing});
const routingKey431 = l => JSON.stringify([l.a,sourcePort(l),l.b,l.i]);
const routingScope431 = () => context44?.id ?? room ?? '';
let routeDrag431, routeFrame431 = 0, placement431, routeHover431;
const svg431 = name => document.createElementNS('http://www.w3.org/2000/svg',name);
const sameRoute431 = (a,b) => JSON.stringify(a)===JSON.stringify(b);
function validateRouting431(G,fail) {
  const validPoint = p => Array.isArray(p) && p.length===2 && p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e7);
  const validPoints = (p,max,min=0) => Array.isArray(p)&&p.length>=min&&p.length<=max&&p.every(validPoint);
  const path = r => r && validPoints(r.pts,2500,1)&&validPoints(r.spine,1000,1)&&
    typeof r.d==='string'&&r.d.length<120000&&/^M[-+.eE0-9 ,LQC]+$/.test(r.d);
  if(G.routing){
    const p=G.routing;
    if(typeof p!=='object'||Array.isArray(p)||
       p.mode!==undefined&&!['live','release','frozen'].includes(p.mode)||
       p.style!==undefined&&!['adaptive','technical'].includes(p.style)||
       ['layout','magnet','suggest','bridges'].some(k=>p[k]!==undefined&&typeof p[k]!=='boolean'))
      fail('Invalid cable routing preferences.');
  }
  for(const l of G.links) if(l.visual){
    const v=l.visual, routes = v.routes ?? {};
    if(typeof v!=='object'||Array.isArray(v)||typeof routes!=='object'||Array.isArray(routes)||
       Object.keys(routes).length>4||Object.values(routes).some(x=>!x||typeof x!=='object'||
       x.via!==undefined&&!validPoints(x.via,4)||
       x.lock!==undefined&&!path(x.lock)||x.frozen!==undefined&&!path(x.frozen)))
      fail('Invalid visual cable geometry.');
  }
}
function routeRecord431(l,create=false) {
  const scope=scopeOf44(l) || '@root';
  if(!create)return l.visual?.routes?.[scope] || {};
  l.visual ??= {};
  l.visual.routes ??= {};
  return l.visual.routes[scope] ??= {};
}
function routeState431(key=routingScope431()) {
  if(!routingViews431.has(key))routingViews431.set(key,{cards:new Map(), sockets:new Map(), edges:new Map()});
  return routingViews431.get(key);
}
function measureRouting431(state) {
  const zoomNow = new DOMMatrixReadOnly(getComputedStyle($('world')).transform).a || 1;
  const cards=new Map(), sockets=new Map();
  for(const el of scene44().nodes.querySelectorAll('.node')){
    const id=el.dataset.node, n=scene44().positions.get(id)||viewBy(id), box=el.getBoundingClientRect();
    const card={id,l:n.x,t:n.y,r:n.x+el.offsetWidth,b:n.y+el.offsetHeight};
    cards.set(id,card);
    for(const jack of el.querySelectorAll('.jack[data-id][data-port]')){
      const {id:node,port}=jack.dataset, row=jack.getBoundingClientRect(), output=isOutput42(port);
      sockets.set(JSON.stringify([node,port]),{id,output,dy:Math.round((row.top+row.height/2-box.top)/zoomNow*64)/64});
    }
  }
  for(const panel of scene44().panels||[]){
    const id='@'+panel.dataset.side,l=parseFloat(panel.style.left),t=parseFloat(panel.style.top);
    cards.set(id,{id,l,t,r:l+panel.offsetWidth,b:t+panel.offsetHeight});
  }
  state.cards=cards;state.sockets=sockets;
  for(const key of routingViews431.keys())if(key&&!assembly(key))routingViews431.delete(key);
}
function terminal431(state,key) {
  const j=state.sockets.get(key), r=j&&state.cards.get(j.id);
  return r&&[j.output?r.r:r.l,r.t+j.dy];
}
function routeCapture431(r) {
  const {d,pts,spine,type,suspended}=r;
  return {d,pts,spine,type,...(suspended?{suspended:true}:{})};
}
function addCable431(state,x) {
  const group=svg431('g'),hit=svg431('path'),line=svg431('path');
  hit.setAttribute('class','hit');line.setAttribute('class','wire '+cls(endpoint(g,by(x.l.a),undefined,sourcePort(x.l))));
  group.append(hit,line);state.cables.append(group);
  return {group,hit,line};
}
function rebuildLayer431(state) {
  const svg=scene44().svg;
  if(svg.firstChild===state.cables)return;
  state.crossPending=true;
  state.cables=svg431('g');state.masks=svg431('defs');state.pins=svg431('g');
  const draft=svg431('path');draft.id=scene44().shell?'draft-'+scene44().id:'draft';draft.setAttribute('class','wire cc active');
  svg.replaceChildren(state.cables,state.masks,draft,state.pins);
  for(const x of state.edges.values())x.dom=null;
}
function separateCrossings431(state) {
  state.masks.replaceChildren();
  const routes=[...state.edges.values()].filter(x=>x.route);
  const use=routing431().bridges;
  routes.forEach((x,index)=>{
    x.dom.line.removeAttribute('mask');
    if(!use)return;
    const points=[];
    for(const y of routes.slice(index+1)) {
      if(x.source===y.source)continue;
      for(const cross of Router431.interaction(x.route,y.route,false).crosses){
        if(cross.angle>=38&&points.length<20&&!points.some(p=>Router431.length(p,cross.point)<16))points.push(cross.point);
      }
    }
    if(!points.length)return;
    const mask=svg431('mask'), base=svg431('rect'), r=x.route.bounds;
    mask.id='route-gap-'+scene44().id+'-'+index;
    for(const [k,v] of Object.entries({maskUnits:'userSpaceOnUse',x:r.l-20,y:r.t-20,width:r.r-r.l+40,height:r.b-r.t+40}))mask.setAttribute(k,v);
    for(const k of ['x','y','width','height'])base.setAttribute(k,mask.getAttribute(k));
    base.setAttribute('fill','white');mask.append(base);
    for(const [cx,cy] of points){
      const gap=svg431('circle');
      gap.setAttribute('cx',cx);gap.setAttribute('cy',cy);gap.setAttribute('r',5);gap.setAttribute('fill','black');mask.append(gap);
    }
    state.masks.append(mask);x.dom.line.setAttribute('mask','url(#'+mask.id+')');
  });
}
function traceRouting431(){
  for(const scene of scenes44.values())traceScene44(scene);
}
function traceScene44(scene) {
  const state=routeState431(scene.id), sel=wireSel&&routingKey431(wireSel), focus=sel||routeHover431;
  if(!state.pins)return;
  for(const [key,x] of state.edges){
    x.dom?.group.classList.toggle('dim431',!!focus&&focus!==key);
    x.dom?.line.classList.toggle('active',focus===key);
  }
  state.pins.replaceChildren();
  const found=state.edges.get(sel);
  if(found) (routeRecord431(found.l).via||[]).forEach(([cx,cy],i)=>{
    const v=svg431('circle');v.dataset.pin431=i;
    v.setAttribute('class','pin431'+(found.route.suspended?' suspended431':''));
    v.setAttribute('cx',cx);v.setAttribute('cy',cy);v.setAttribute('r',6);state.pins.append(v);
  });
}
function updateRouting431(options={}){
  if(options.moved&&active44()){
    arrangeScenes44();
    options={...options,measure:true,moved:null};
  }
  try{
    for(const scene of scenes44.values()){
      context44=scene;
      routeScene44(options);
      if(scene.a)routeBindings44(scene,routeState431(),options.preview,options.force==='all');
    }
  }finally{context44=null;}
}
function routeScene44({measure=false, moved, preview=false, force, noCapture=false}={}) {
  const begin=performance.now(), state=routeState431(), prefs=routing431();
  routingStats431.passes++;
  rebuildLayer431(state);
  const oldCards=new Map(state.cards);
  if(measure)measureRouting431(state);
  if(moved){
    const r=state.cards.get(moved), n=viewBy(moved);
    if(r&&n)state.cards.set(moved,{id:moved,l:n.x,t:n.y,r:n.x+r.r-r.l,b:n.y+r.b-r.t});
  }
  const rectangles=[...state.cards.values()];
  const altered=[...new Set([...oldCards.keys(),...state.cards.keys()])].filter(id=>!sameRoute431(oldCards.get(id),state.cards.get(id)))
    .flatMap(id=>[oldCards.get(id),state.cards.get(id)].filter(Boolean));
  const edges=new Map(), fans=new Map();
  g.links.forEach((l,i)=>{
    const source=JSON.stringify([l.a,sourcePort(l)]), target=JSON.stringify([l.b,l.i]);
    if(scopeOf44(l)!==scene44().id)return;
    const from=scene44().a?l.a:viewId(l.a),to=scene44().a?l.b:viewId(l.b);
    if(from===to&&!room)return;
    const s=terminal431(state,source),e=terminal431(state,target);
    if(!s||!e)return;
    const key=routingKey431(l), prior=state.edges.get(key), visual=routeRecord431(l);
    const x={...prior,key,l,i,source,from,to,s,e,visual,via:visual.via||[],fan:0};
    edges.set(key,x);
    if(!fans.has(source))fans.set(source,[]);
    fans.get(source).push(x);
  });
  for(const family of fans.values()){
    family.sort((a,b)=>a.e[1]-b.e[1]||a.e[0]-b.e[0]||a.key.localeCompare(b.key));
    family.forEach((x,i)=>x.fan=(i-(family.length-1)/2)*13);
  }
  let changed=false, solveCost=0;
  for(const [key,x] of state.edges)if(!edges.has(key)){x.dom?.group.remove(); changed=true;}
  for(const [key,x] of edges){
    const prev=state.edges.get(key), explicit=force===key||force==='all'&&!x.visual.lock;
    const hold=x.visual.lock||(prefs.mode==='frozen'?x.visual.frozen:null);
    const stamp=JSON.stringify([x.s,x.e,x.via,x.fan,prefs.style,prefs.mode,!!x.visual.lock,!!x.visual.frozen]);
    const nearby=prev?.route&&altered.some(r=>Router431.near(prev.route.bounds,r,24)||
      x.via.some(p=>Router431.inside(p,r)));
    if(!prev?.route||explicit||nearby||stamp!==prev.stamp||prev.pending&&!preview||hold&&hold.d!==prev.held){
      routingStats431.evaluated++;
      if(!explicit&&(hold||preview||prefs.mode==='frozen')){
        const preserved=hold ? Router431.decorate(hold) : x.base;
        x.route=Router431.endpointPatch(preserved,x.s,x.e);
        if(prefs.mode==='frozen'&&!hold&&!noCapture)routeRecord431(x.l,true).frozen=routeCapture431(x.route);
        x.pending=preview&&!hold;
      }else{
        const t=performance.now();
        const corridor=Router431.bounds([x.s,...x.via,x.e]);
        const others=[...edges.values()].filter(o=>o.key!==key&&o.route&&Router431.near(corridor,o.route.bounds,160)).slice(0,24);
        x.route=Router431.solve(x,rectangles,others,prefs,prev?.base);
        solveCost+=performance.now()-t;
        routingStats431.searches+=x.route.searches;
        routingStats431.solves++;
        x.base=x.route;x.pending=false;
        if(!noCapture&&explicit&&(x.visual.lock||prefs.mode==='frozen')){
          routeRecord431(x.l,true)[x.visual.lock?'lock':'frozen']=routeCapture431(x.route);
          if(x.visual.lock&&prefs.mode==='frozen')routeRecord431(x.l,true).frozen=routeCapture431(x.route);
        }
      }
      x.stamp=stamp;x.held=(x.visual.lock||x.visual.frozen)?.d;
    }
    if(!x.dom)x.dom=addCable431(state,x);
    x.dom.hit.dataset.wire=x.i;
    if(x.dom.line.getAttribute('d')!==x.route.d){
      if(preview)x.dom.line.removeAttribute('mask');
      x.dom.hit.setAttribute('d',x.route.d);x.dom.line.setAttribute('d',x.route.d);
      routingStats431.changed++;changed=true;
    }
    if(!prev||x.route!==prev.route||nearby||stamp!==prev.stamp){
      x.conflict=!!(hold||prefs.mode==='frozen')&&rectangles.some(r=>r.id!==x.from&&r.id!==x.to&&
        Router431.near(x.route.bounds,r)&&Router431.intersects(x.route.pts,r));
      x.dom.line.classList.toggle('conflict431',x.conflict||x.route.type==='fallback');
      x.dom.group.dataset.routing=x.route.suspended?'suspended':x.conflict?'conflict':x.route.type||'frozen';
    }
  }
  state.edges=edges;
  if(!preview&&(changed||state.lastBridges!==prefs.bridges||state.crossPending)){
    separateCrossings431(state);state.lastBridges=prefs.bridges;state.crossPending=false;
  }else if(preview&&changed)state.crossPending=true;
  traceScene44(scene44());
  routingStats431.solveMs+=solveCost;
  routingStats431.geometryMs+=performance.now()-begin-solveCost;
  $('routingOptions431').textContent='Routing · '+({live:'Live',release:'On release',frozen:'Frozen'})[prefs.mode];
  $('layoutLock431').setAttribute('aria-pressed',prefs.layout);
  $('recalc431').disabled=prefs.layout;
}
function routeCommand431(fn, force) {
  const before=snapshot();fn();updateRouting431({force});push(before);inspect();
}
function routePrefs431(changes){
  routeCommand431(()=>{
    const next={...routing431(),...changes};
    if(next.mode==='frozen'&&routing431().mode!=='frozen'){
      for(const [scope,state] of routingViews431) for(const [key,x] of state.edges){
        const l=g.links.find(l=>routingKey431(l)===key);
        if(!l||!x.route)continue;
        l.visual ??= {};l.visual.routes ??= {};
        const v=l.visual.routes[scope||'@root'] ??= {};
        v.frozen=routeCapture431(x.route);
      }
    }
    if(next.mode!=='frozen')for(const l of g.links)for(const r of Object.values(l.visual?.routes||{}))delete r.frozen;
    g.routing=next;
  });
}
function openRouting431(){
  const prefs=routing431(), menu=$('routeMenu431');
  if(!menu.hidden){menu.hidden=true;return;}
  menu.hidden=false;
  menu.innerHTML='<strong>Cable routing</strong><label>Appearance <select data-pref431="style"><option value="adaptive">Adaptive</option><option value="technical">Technical</option></select></label>'+
    '<label>Computation <select data-pref431="mode"><option value="live">Live</option><option value="release">On release</option><option value="frozen">Frozen</option></select></label>'+
    [['suggest','Placement suggestions'],['magnet','Magnetic placement (Alt bypasses)'],['bridges','Separate cable crossings'],['noMotion','Reduce group motion']].map(([key,title])=>
      '<label><input type="checkbox" data-pref431="'+key+'">'+title+'</label>').join('')+
    '<small>Drag a cable or double-click it to set a waypoint. Double-click a waypoint to remove it.</small>';
  for(const field of menu.querySelectorAll('[data-pref431]')){
    const key=field.dataset.pref431,isCheck=field.type==='checkbox';
    if(isCheck)field.checked=prefs[key];else field.value=prefs[key];
    field.disabled=prefs.layout && ['style','mode','bridges'].includes(key);
    field.onchange=()=>routePrefs431({[key]:isCheck?field.checked:field.value});
  }
}
function routeInspector431(l){
  const disabled=routing431().layout?' disabled':'';
  const x=routeState431(scopeOf44(l)).edges.get(routingKey431(l)),v=routeRecord431(l);
  return section('Cable routing')+'<p>'+[v.lock?'Route locked':routing431().mode==='frozen'?'Frozen route':'Automatic route',
    x?.route?.suspended?'Waypoint suspended':v.via?.length?v.via.length+' waypoint(s)':'',
    x?.route?.buried?'Socket covered by a card':'',
    x?.dom?.group.dataset.routing==='conflict'?'Route crosses a card':''].filter(Boolean).join(' · ')+'</p>'+
    '<button class="wide" data-route431="lock"'+disabled+'>'+(v.lock?'Unlock route':'Lock route')+'</button>'+
    '<button class="wide" data-route431="recalculate"'+disabled+'>Recalculate route</button>'+
    (v.via?.length?'<button class="wide" data-route431="reset"'+disabled+'>Reset manual routing</button>':'');
}
function initializeRouting431(){
  $('routingOptions431').onclick=openRouting431;
  $('recalc431').onclick=()=>!routing431().layout&&routeCommand431(()=>{},'all');
  $('layoutLock431').onclick=()=>{clearPlacement431();cancelLink();routePrefs431({layout:!routing431().layout});};
  $('acceptRoutePlacement431').onclick=()=>acceptPlacement431();
  $('inside').addEventListener('click',e=>{
    const action=e.target.closest('[data-route431]')?.dataset.route431;
    if(!action||!wireSel||routing431().layout)return;
    const key=routingKey431(wireSel),x=routeState431(scopeOf44(wireSel)).edges.get(key);
    if(!x)return;
    routeCommand431(()=>{
      const v=routeRecord431(x.l,true);
      if(action==='lock'){
        if(v.lock){if(routing431().mode==='frozen')v.frozen=routeCapture431(x.route);delete v.lock;}
        else v.lock=routeCapture431(x.route);
      }
      if(action==='reset')delete v.via;
    },action==='lock'?undefined:key);
  });
  $('world').addEventListener('pointerover',e=>{
    const index=e.target.dataset.wire;
    if(index!=null){routeHover431=routingKey431(g.links[+index]);traceRouting431();}
  });
  $('world').addEventListener('pointerout',e=>{
    if(e.target.dataset.wire!=null&&routeHover431){routeHover431=null;traceRouting431();}
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#routeMenu431,#routingOptions431'))$('routeMenu431').hidden=true;
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(routeDrag431||drag?.item){e.preventDefault();e.stopImmediatePropagation();cancelRoutingDrag431();}
      $('routeMenu431').hidden=true;
    }
  },true);
}
function pointRouting431(e){
  const r=viewport.getBoundingClientRect();
  const scene=scenes44.get(scopeOf44(wireSel));
  return [(e.clientX-r.left-ox)/zoom-(scene?.dx||0),(e.clientY-r.top-oy)/zoom-(scene?.dy||0)].map(x=>Math.round(x*10)/10);
}
function putWaypoint431(x,p,pin){
  const v=routeRecord431(x.l,true);
  v.via ??= [];
  if(pin!==null)v.via[pin]=p;
  else if(!v.via.length)v.via.push(p);
  else {
    const guides=[x.s,...v.via,x.e];
    const distance=(a,b)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1];
      const q=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
      return Math.hypot(p[0]-a[0]-q*dx,p[1]-a[1]-q*dy);
    };
    let slot=0;
    for(let i=1;i<guides.length-1;i++)if(distance(guides[i],guides[i+1])<distance(guides[slot],guides[slot+1]))slot=i;
    if(v.via.length<4)v.via.splice(slot,0,p);else return null;
    return slot;
  }
  return pin??0;
}
function startRoutePointer431(e,index){
  const pin=e.target.dataset.pin431;
  const l=index!=null?g.links[+index]:pin!=null?wireSel:null;
  if(!l)return false;
  if(wireSel!==l)select(l.a,l);
  const key=routingKey431(l), x=routeState431(scopeOf44(wireSel)).edges.get(key);
  if(!x||routing431().layout||x.visual.lock)return true;
  routeDrag431={key,l,pin:pin==null?null:+pin,before:snapshot(),visual:l.visual?copy(l.visual):undefined,
    x:e.clientX,y:e.clientY,id:e.pointerId};
  return true;
}
function moveRoutePointer431(e){
  const d=routeDrag431;
  if(!d)return false;
  if(e.pointerId!==d.id)return true;
  if(!d.active&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return true;
  d.point=pointRouting431(e);d.active=true;
  if(!routeFrame431)routeFrame431=requestAnimationFrame(()=>{
    routeFrame431=0;
    if(routeDrag431===d)applyRoutePointer431(d);
  });
  return true;
}
function applyRoutePointer431(d){
  const x=routeState431(scopeOf44(d.l)).edges.get(d.key);
  if(!x||!d.point)return;
  d.pin=putWaypoint431(x,d.point,d.pin);
  if(d.pin!==null)updateRouting431({force:d.key,noCapture:true});
}
function finishRoutePointer431(e){
  const d=routeDrag431;
  if(!d||e.pointerId!==d.id)return false;
  routeDrag431=null;
  if(!d.active)return true;
  cancelAnimationFrame(routeFrame431);routeFrame431=0;
  d.point=pointRouting431(e);
  applyRoutePointer431(d);
  updateRouting431({force:d.key});
  push(d.before);inspect();
  return true;
}
function doubleRoutePointer431(e){
  const pin=e.target.dataset.pin431,index=e.target.dataset.wire;
  if(pin==null&&index==null)return false;
  const l=pin!=null?wireSel:g.links[+index];
  if(!l||routing431().layout||routeRecord431(l).lock)return true;
  const key=routingKey431(l),x=routeState431(scopeOf44(wireSel)).edges.get(key);
  if(!x)return true;
  routeCommand431(()=>{
    if(pin!=null)routeRecord431(l,true).via.splice(+pin,1);
    else putWaypoint431(x,pointRouting431(e),null);
  },key);
  return true;
}
function placementCandidate431(n){
  const state=routeState431(inner44(n.id)), home=state.cards.get(n.id);
  if(!home)return null;
  const others=[...state.cards.values()].filter(r=>r.id!==n.id);
  const linked=[...state.edges.values()].filter(x=>x.from===n.id||x.to===n.id);
  const score=(dx,dy)=>{
    const r={l:n.x+dx,t:n.y+dy,r:n.x+dx+home.r-home.l,b:n.y+dy+home.b-home.t};
    let cost=0;
    for(const o of others){
      const w=Math.min(r.r+8,o.r)-Math.max(r.l-8,o.l), h=Math.min(r.b+8,o.b)-Math.max(r.t-8,o.t);
      if(w>0&&h>0)cost+=w*h/25+18;
    }
    for(const x of linked){
      const p=x.from===n.id?[r.r+12,x.s[1]+r.t-home.t]:[r.l-12,x.e[1]+r.t-home.t];
      if(others.some(o=>Router431.inside(p,o)))cost+=35;
      cost+=Router431.length(p,x.from===n.id?x.e:x.s)*.009;
    }
    return cost;
  };
  const initial=score(0,0);
  let best=initial, result=null;
  for(const distance of [12,24,36,48])for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    const dx=x*distance,dy=y*distance;
    const cost=score(dx,dy)+Math.hypot(dx,dy)*.34;
    if(best-cost>1){best=cost;result={id:n.id,x:n.x+dx,y:n.y+dy,w:home.r-home.l,h:home.b-home.t};}
  }
  return initial-best>10?result:null;
}
function displayPlacement431(s){
  placement431=s;
  let el=$('placementGhost431');
  if(!el){el=document.createElement('div');el.id='placementGhost431';$('world').append(el);}
  el.hidden=!s;$('acceptRoutePlacement431').hidden=!s;
  if(s){
    const scene=scenes44.get(inner44(s.id));
    Object.assign(el.style,{left:(s.x+scene.dx)+'px',top:(s.y+scene.dy)+'px',width:s.w+'px',height:s.h+'px'});
  }
}
function clearPlacement431(){displayPlacement431(null);}
function acceptPlacement431(){
  const s=placement431, n=s&&viewBy(s.id), el=s&&all('#world .node').find(x=>x.dataset.node===s.id);
  if(!s||!n||!el||routing431().layout)return;
  const before=snapshot();
  n.x=s.x;n.y=s.y;el.style.left=n.x+'px';el.style.top=n.y+'px';clearPlacement431();
  updateRouting431({moved:n.id});push(before);
}
function moving431(d,e){
  d.alt=e.altKey;
  if(routeFrame431)return;
  routeFrame431=requestAnimationFrame(()=>{
    routeFrame431=0;
    const prefs=routing431();
    updateRouting431({moved:d.item.id,preview:prefs.mode==='release'});
    if((!open44.size||inner44(d.item.id))&&(prefs.suggest||prefs.magnet))displayPlacement431(placementCandidate431(d.item));
  });
}
function endNodeRouting431(d,e) {
  if(!d.moved431)return;
  cancelAnimationFrame(routeFrame431);routeFrame431=0;
  const prefs=routing431(),s=(!open44.size||inner44(d.item.id))&&(prefs.suggest||prefs.magnet)?placementCandidate431(d.item):null;
  if(prefs.magnet&&!e.altKey&&s){
    d.item.x=s.x;d.item.y=s.y;d.el.style.left=s.x+'px';d.el.style.top=s.y+'px';
    clearPlacement431();
  } else displayPlacement431(prefs.suggest?s:null);
  updateRouting431({moved:d.item.id});
}
function cancelRoutingDrag431(){
  cancelAnimationFrame(routeFrame431);routeFrame431=0;
  if(routeDrag431){
    const d=routeDrag431;routeDrag431=null;
    if(d.active){
      if(d.visual)d.l.visual=d.visual;else delete d.l.visual;
      updateRouting431({force:d.key,noCapture:true});inspect();
    }
  }
  if(drag?.item){
    const d=drag;drag=null;
    d.item.x=d.x;d.item.y=d.y;d.el.style.left=d.x+'px';d.el.style.top=d.y+'px';
    updateRouting431({moved:d.item.id});
  }
  clearPlacement431();
}
function signalFingerprint431(G){
  const {routing,nodes,groups,links,...rest}=G;
  const withoutPosition=({x,y,panels44,...other})=>other;
  return JSON.stringify([rest,nodes.map(withoutPosition),groups?.map(withoutPosition),links.map(routingKey431)]);
}
function pruneRouting431(G){
  const groups=new Set((G.groups||[]).map(a=>a.id));
  for(const l of G.links){
    const routes=l.visual?.routes;
    if(!routes)continue;
    for(const key of Object.keys(routes))if((key!=='@root'&&!groups.has(key))||!Object.keys(routes[key]).length)delete routes[key];
    if(!Object.keys(routes).length)delete l.visual;
  }
}
function copyGroupRoutes431(source,target,groups){
  for(const [prior,next] of groups){
    const v=source.visual?.routes?.[prior];
    if(v){target.visual ??= {routes:{}};target.visual.routes[next]=copy(v);}
  }
}
function layoutFingerprint431(G){
  return JSON.stringify([G.nodes.map(n=>[n.id,n.k,n.x,n.y]),G.groups?.map(a=>[a.id,a.x,a.y,a.members]),G.links.map(routingKey431)]);
}
