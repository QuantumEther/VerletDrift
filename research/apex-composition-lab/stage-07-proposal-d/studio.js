/* Proposal D — inspect a draft, never start DSP or replace the live patch. */
(()=>{
 const {graphs,bridge,fields,types,ports}=window.apexGraphs;
 const all=structuredClone(graphs);
 const {studioPatch,wireGraph}=bridge;
 all.push({...studioPatch,id:'bridge',nodes:[...wireGraph.nodes.map(n=>({...n,wire:true,params:{}})),...studioPatch.nodes],links:[...wireGraph.links,...studioPatch.links]});
 const extra={throttle:['Throttle','ratio'],rpmRaw:['Engine RPM','rpm'],speedPhysical:['Speed','m/s']};
 for(const g of all){
   g.id??=g.name;
   for(const {source} of g.links)if(!g.nodes.find(n=>n.id===source))g.nodes.push({id:source,kind:'stock',wire:true,params:{},title:extra[source][0],unit:extra[source][1]});
   g.nodes.forEach(n=>{
     n.caption=n.title||(n.wire?(n.kind==='typedRate'?'Signed rate · '+n.profile:'MagnitudeIn · '+n.referenceUnit):types[n.kind].label);
     n.signal=n.wire?'control':types[n.kind].out;
     n.inputs=n.wire?n.kind==='stock'?[]:[{key:'in',name:n.inputUnit||n.referenceUnit,unit:'control'}]:ports[n.kind];
   });
 }
 const views=new Map(), tint={audio:'var(--cyan)',control:'#99b9ff',event:'var(--amber)',spectrum:'#d49bff'};
 let first=true;
 window.revealStudio=({id})=>{
   if(id==='op-101'){
     first=false;S.edit=studioPatch.name;
     Object.assign(context().v,{sel:'e3-magnitude',group:'',edge:5,z:0});
     go('studio');return
   }
   const [runtime,kind,param]=id.split('-');
   if(!['studio','wire','signal'].includes(runtime))return;
   const match=n=>id==='studio-body-amplitude'?n.id==='e3-bayan1-right':runtime==='signal'?n.id===kind:!!n.wire===(runtime==='wire')&&n.kind===kind&&(!param||param in n.params);
   const p=all.find(p=>p.name===S.edit&&p.nodes.some(match))||all.find(p=>p.nodes.some(match));
   if(!p)return;
   first=false;S.edit=p.name;
   const {v}=context();Object.assign(v,{sel:p.nodes.find(match).id,group:'',edge:null,z:0});
   go('studio');
   if(param)document.querySelector('.gSide [data-field="'+CSS.escape(param)+'"]')?.focus()
 };
 function context(){
   let g=all.find(g=>g.name===S.edit), deep;
   if(first){
     const key=new URLSearchParams(location.search).get('id')||'';
     if(key==='op-101'){g=all.at(-1);S.edit=g.name;deep='e3-magnitude';first=false}
     if(/^studio-|^wire-(typedRate|magnitude)/.test(key)){
       const [runtime,kind,param]=key.split('-');
       const match=n=>key==='studio-body-amplitude'?n.id==='e3-bayan1-right':!!n.wire===(runtime==='wire')&&n.kind===kind&&(!param||param in n.params);
       const hit=all.find(p=>p.nodes.some(match));
       if(hit){g=hit;S.edit=g.name;deep=g.nodes.find(match).id;first=false}
     }
   }
   if(!g)return null;
   const key=S.session+'|'+g.name;
   if(!views.has(key))views.set(key,{sel:g.nodes.find(n=>n.kind==='body')?.id||g.nodes[0].id,group:'',pos:{},z:0,x:0,y:0,edge:null});
   const v=views.get(key);
   if(deep){v.sel=deep;v.edge=new URLSearchParams(location.search).get('id')==='op-101'?5:null}
   const node=id=>g.nodes.find(n=>n.id===id);
   const id=(n,k)=>g.id+'/'+n.id+'/'+k;
   const val=(n,k)=>S.params?.[id(n,k)]??n.params[k];
   const patch=(n,k,t)=>change({params:{...S.params,[id(n,k)]:t},dirty:[...new Set([...(S.dirty||[]),g.name])]});
   return {g,v,node,id,val,patch};
 }
 const opt=(value,name,selected)=>'<option value="'+value+'" '+(selected?'selected':'')+'>'+name+'</option>';
 function inspect(el,c,compact=false,focus=()=>go('studio')){
   const {g,v,node,val,patch}=c;
   const l=g.links[v.edge], n=node(v.sel), a=l&&node(l.source), b=l&&node(l.target), kind=a?.signal||n.signal||'audio';
   // Explicit snapshot for quantity inspection, including sign. Never imply measured telemetry.
   const examples={throttle:[.42,'ratio'],rpmRaw:[3100,'rpm'],'node-rpm':[1600,'rpm/s'],'node-typedRate-1':[-2.5,'ratio/s'],'node-pp':[-250,'pp/s'],'e3-magnitude':[-250,'scalar'],speedPhysical:[12,'m/s']};
   const edit=l?{id:'cable'+v.edge,params:{level:l.level??1}}:n;
   const audio=kind==='audio', muted=val(edit,'_mute'),solo=val(edit,'_solo');
   let body='';
   if(l){
     const binding=l.binding||{},ex=examples[a.id]||({rpm:[3100,'rpm'],load:[.65,'ratio'],throttle:[.42,'ratio'],torque:[150,'N·m'],speed:[45,'km/h']})[a.kind];
     const target=b.inputs.find(t=>t.key===l.port)?.name;
     body='<div class="gPair">'+a.caption+' → '+b.caption+' / '+target+'</div>';
     if(kind==='control'){
       const converted=ex&&ex[0]*(binding.kind==='unit'?(binding.to==='krpm/s'?.001:100):1);
       const input=converted??.62;
       const f=fields[l.port];
       const limited=f?Math.max(f.min,Math.min(f.max,input)):input;
       body+='<div class="gPair">'+(binding.quantity||'Numeric control')+' · '+(binding.kind==='unit'?'automatic conversion':binding.kind==='exact'?'exact':'raw · semantics unverified')+'<br>Fixture source '+(ex?ex.join(' '):'0.62 raw')+'<br>Effective input '+(muted||val(a,'_mute')?'disconnected':limited+' '+(binding.to||ex?.[1]||'raw')+(limited!==input?' · clamped':''))+'</div>';
       if(['curve','map'].includes(b.kind))body+='<div>Mapping ['+val(b,'min')+', '+val(b,'max')+'] → ['+val(b,'low')+', '+val(b,'high')+']</div>';
     }else body+='<div class="gPair">'+({audio:'Audio bus · branch gain before summing',spectrum:'Band energy · profile input',event:'Trigger · event payload sampled on onset'})[kind]+'</div>';
     if(a.wire&&!b.wire)body+='<b>WIRE19 → Studio · control bridge</b>';
   }
   if(!l&&examples[n.id])body+='<div class="gPair">Snapshot · '+examples[n.id].join(' ')+'</div>';
   if((l?b:n).kind==='magnitude'&&!(l?b:n).wire&&val(l?b:n,'referenceUnit')!=='pp/s')body+='<small style="color:var(--amber)">New unit pending validation · fixture values retain the original binding</small>';
   const params=Object.keys(edit.params).filter(k=>!l||audio);
   el.innerHTML='<div class="gInspect"><div class="gCaps" style="color:'+tint[kind]+'">'+(compact?g.name+' · ': '')+(l?'Cable '+(+v.edge+1):n.wire?'WIRE19':'Studio')+' / '+kind+'</div><strong>'+(l?'Signal path':n.caption)+'</strong>'+body+
     (!l?'<small>'+n.id+' · '+n.kind+(n.unit?' · '+n.unit:'')+(n.inputUnit?' · '+n.inputUnit+' in':'')+'</small>':'')+
     '<div class="row"><button id="gPin">Pin</button><button id="gMute" class="'+(muted?'on':'')+'">Mute</button>'+(audio?'<button id="gSolo" class="'+(solo?'on':'')+'">Solo</button>':'')+'</div><small>Draft only · simulated monitoring</small>'+
     params.map(k=>{
       const f=k==='level'?{label:'Branch level',min:0,max:1,step:.01}:fields[k],p=val(edit,k),e=types[n.kind]?.enums?.[k];
       return '<label class="gParam">'+(f?.label||k)+(f?'<input type="number" value="'+p+'" data-field="'+k+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'">':e?'<select data-field="'+k+'">'+Object.entries(e).map(([v,s])=>opt(v,s,p===v)).join('')+'</select>':'<small>'+ (p?JSON.stringify(p):'Auto')+'</small>')+'</label>';
     }).join('')+
     (!compact?'<div class="gCaps">Trace · '+(l?'endpoints':n.inputs.length+' inputs')+'</div>'+(l?[a,b].map(x=>'<button data-jump="'+x.id+'">'+x.caption+'</button>').join(''):g.links.map((e,i)=>e.source===n.id||e.target===n.id?'<button data-link="'+i+'">'+(e.source===n.id?'→ '+node(e.target).caption:'← '+node(e.source).caption)+' / '+e.port+'</button>':'').join('')):'')+'</div>';
   const redraw=()=>{const y=el.scrollTop;if(compact)window.graphDock(el.parentNode);else focus(v.sel,v.edge,false);el.scrollTop=y};
   const pinned=(a||n).caption+(l?' → '+b.caption:'')+' · '+(examples[(a||n).id]?.join(' ')||kind)+' (fixture)';
   const pin=el.querySelector('#gPin');
   if(S.pin===pinned)pin.textContent='Unpin';
   pin.onclick=()=>{change({pin:S.pin===pinned?'':pinned});pin.textContent=S.pin?'Unpin':'Pin';toast(S.pin||'Removed pin')};
   el.querySelector('#gMute').onclick=()=>{patch(edit,'_mute',!muted);redraw()};
   if(audio)el.querySelector('#gSolo').onclick=()=>{patch(edit,'_solo',!solo);redraw()};
   for(const field of el.querySelectorAll('[data-field]'))field.onchange=()=>{
     const k=field.dataset.field,p=field.type==='number'?field.valueAsNumber:field.value;
     if(!field.validity.valid||Number.isNaN(p)||(['min','max'].includes(k)&&p===val(edit,k==='min'?'max':'min'))){toast('Check range, step or equal endpoints');redraw();return}
     patch(edit,k,p);if(k==='referenceUnit')redraw();
   };
   for(const btn of el.querySelectorAll('[data-jump],[data-link]'))btn.onclick=()=>focus(btn.dataset.jump,btn.dataset.link);
 }
 function unavailable(el){
   el.innerHTML='<div class="panel gInspect"><strong>No graph in this fixture</strong><small>Use Gallery to edit the instrument. Opening a separate example changes the draft in view only.</small><div class="row"><button id="gReturn">Gallery</button><button id="gExample">Open Three manuals</button></div></div>';
   el.querySelector('#gReturn').onclick=()=>go('gallery');
   el.querySelector('#gExample').onclick=()=>{S.edit=all[0].name;go('studio')};
 }
 window.graphDock=el=>{
   const c=context();if(!c)return unavailable(el);
   const trace=document.createElement('button');
   trace.textContent='Trace throttle ↗';
   trace.title='Open the separate signed-rate example in Studio. Your existing draft remains available.';
   trace.onclick=()=>{
     first=false;S.edit=studioPatch.name;
     const {v}=context();v.sel='node-pp';v.edge=2;v.z=0;go('studio');
   };
   const dock=document.createElement('div');el.replaceChildren(dock);inspect(dock,c,true);
   const actions=dock.querySelector('.row');actions.append(trace);
 };
 window.studio=el=>{
   const c=context();if(!c)return unavailable(el);
   const {g,v,node,val}=c;
   first=false;
   el.innerHTML='<div class="gStudio"><div class="gToolbar"><select id="gPatch" aria-label="Edit draft">'+all.map(p=>opt(p.name,p.name,g===p)).join('')+'</select><select id="gGroup" aria-label="Group focus">'+opt('','All groups',!v.group)+g.groups.map(q=>opt(q.id,q.name,v.group===q.id)).join('')+'</select><input id="gFind" type="search" placeholder="Find node or parameter" aria-label="Find node or parameter"><button id="gLess">−</button><button id="gMore">+</button><button id="gFit">Fit</button><button id="gCenter">Focus</button><button id="gPorts">All ports</button></div>'+
     '<div class="gInfo"></div><div class="gDesk"><div id="gCanvas"><svg width="100%" height="100%"><g></g></svg><svg class="gMap" aria-label="Graph navigator"><g></g></svg><div id="gHits"></div></div><div class="gSide"></div></div>'+
     '<div class="gFoot">'+Object.entries(tint).map(([k,col])=>'<span style="color:'+col+'">● '+k+'</span>').join('　')+'　　 Drag to pan · wheel to zoom · click a cable to trace　 /　 Draft changes stay separate from playback</div></div>';
   const $=s=>el.querySelector(s), canvas=$('#gCanvas'), layer=$('svg g'), side=$('.gSide'), hits=$('#gHits');
   const group=q=>g.groups.find(x=>x.id===q);
   const members=q=>q?group(q).members.flatMap(i=>group(i)?members(i):[i]):g.nodes.map(n=>n.id);
   let positions={},width,height;
   const overview=$('.gMap');
   overview.hidden=g.nodes.length<12;
   overview.onpointerdown=e=>{
     e.stopPropagation();
     const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(overview.getScreenCTM().inverse());
     v.x=canvas.clientWidth/2-point.x*v.z;v.y=canvas.clientHeight/2-point.y*v.z;apply()
   };
   const apply=()=>{
     layer.setAttribute('transform','translate('+v.x+' '+v.y+') scale('+v.z+')');
     const viewport=$('.gWindow');
     if(viewport){for(const [attr,value] of Object.entries({x:-v.x/v.z,y:-v.y/v.z,width:canvas.clientWidth/v.z,height:canvas.clientHeight/v.z}))viewport.setAttribute(attr,value)}
     const inside=members(v.group);
     $('.gInfo').textContent=(g.name!==S.edit?'No matching graph · example':g.name===S.active?'Active source · draft':'Editing only')+'   /   '+g.nodes.length+' nodes · '+g.links.length+' cables   /   '+Math.round(v.z*100)+'%'+(v.group?'   /   '+group(v.group).name+' · '+inside.length+' nodes · external cables in trace':'')+(v.z<.55?'   /   Overview · Focus to read':'');
   };
   function zoom(next,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
     const z=Math.max(.08,Math.min(2,next));v.x=x-(x-v.x)*z/v.z;v.y=y-(y-v.y)*z/v.z;v.z=z;apply()
   }
   function fit(){
     v.z=Math.max(.01,Math.min(1,(canvas.clientWidth-34)/width,(canvas.clientHeight-34)/height));
     v.x=(canvas.clientWidth-v.z*width)/2;v.y=(canvas.clientHeight-v.z*height)/2;apply()
   }
   function center(){
     const p=positions[v.sel];if(!p)return;
     v.z=1;v.x=canvas.clientWidth/2-p.x-98;v.y=canvas.clientHeight/2-p.y-p.h/2;apply()
   }
   function draw(){
     const inside=members(v.group), nodes=g.nodes.filter(n=>inside.includes(n.id)), links=g.links.filter(e=>inside.includes(e.source)&&inside.includes(e.target));
     const rank=id=>positions[id]?.r??(positions[id]={r:Math.max(0,...links.filter(e=>e.target===id).map(e=>1+rank(e.source)))}).r;
     positions={};nodes.forEach(n=>rank(n.id));
     const rows=[];
     for(const n of nodes){
       const p=positions[n.id], k=p.r;
       p.ports=n.inputs.filter(t=>v.full||links.some(e=>e.target===n.id&&e.port===t.key));
       p.x=k*296;p.y=rows[k]||25;p.h=56+p.ports.length*18;rows[k]=p.y+p.h+24;
     }
     width=rows.length*296-100;height=Math.max(...rows)-24;
     rows.forEach((y,k)=>{for(const p of Object.values(positions))if(p.r===k)p.y+=(height+24-y)/2});
     overview.setAttribute('viewBox','0 0 '+width+' '+height);
     overview.style.display=nodes.length<12?'none':'block';
     overview.innerHTML=Object.entries(positions).map(([id,p])=>'<rect x="'+p.x+'" y="'+p.y+'" width="196" height="'+p.h+'" fill="'+(id===v.sel?'white':tint[node(id).signal||'audio'])+'"/>').join('')+'<rect class="gWindow" stroke="var(--amber)" stroke-width="1.5" vector-effect="non-scaling-stroke" fill="#ffbb6520"/>';
     const path=e=>{
       const a=positions[e.source],b=positions[e.target],x=a.x+196,y=a.y+26,X=b.x,Y=b.y+54+b.ports.findIndex(t=>t.key===e.port)*18;
       if(b.r>a.r+1){
         const lane=6+g.links.indexOf(e)%8*2;
         return 'M'+x+' '+y+' Q'+(x+lane)+' '+y+' '+(x+lane)+' '+(y-20)+' V'+(24-lane)+' H'+(X-lane)+' V'+(Y-14)+' Q'+(X-lane)+' '+Y+' '+X+' '+Y;
       }
       return 'M'+x+' '+y+' C'+(x+62)+' '+y+' '+(X-62)+' '+Y+' '+X+' '+Y;
     };
     const traced=links.filter(e=>e.source===v.sel||e.target===v.sel);
     layer.innerHTML=links.sort((a,b)=>Number(g.links[v.edge]===a)-Number(g.links[v.edge]===b)).map(e=>{
       const i=g.links.indexOf(e),hot=v.edge===i,related=v.edge===null&&traced.includes(e);
       return '<g style="opacity:'+(val({id:'cable'+i,params:{}},'_mute')?.3:1)+'" class="gc" data-i="'+i+'"><path stroke="'+(hot?'white':tint[node(e.source).signal])+'" stroke-width="'+(hot?4:related?3:2)+'" opacity="'+(hot||related?1:.52)+'" d="'+path(e)+'"/><path stroke="transparent" stroke-width="14" d="'+path(e)+'"/></g>';
     }).join('')+nodes.map(n=>{
       const p=positions[n.id],color=tint[n.signal||'audio'],active=n.id===v.sel;
       return '<g style="opacity:'+(val(n,'_mute')?.5:1)+'" class="gn" data-n="'+n.id+'" transform="translate('+p.x+' '+p.y+')"><title>'+n.caption+'</title><rect width="196" height="'+p.h+'" rx="4" fill="'+(active?'#203941':'#152128')+'" stroke="'+(active?'#fff':'#415461')+'" stroke-width="'+(active?2:1)+'"/><rect width="4" height="38" fill="'+color+'"/><text x="12" y="19">'+(n.caption.length>24?n.caption.slice(0,23)+'…':n.caption)+'</text><text x="12" y="36" style="fill:'+color+'">'+(n.wire?'WIRE19':n.kind)+' · '+(n.unit||n.signal||'out')+'</text>'+(n.signal?'<circle cx="196" cy="26" r="5" fill="'+color+'"/>':'')+p.ports.map((p,i)=>'<circle cx="0" cy="'+(54+i*18)+'" r="4" fill="'+tint[p.unit]+'"/><text x="11" y="'+(58+i*18)+'">'+(p.name.length>24?p.name.slice(0,23)+'…':p.name)+'</text>').join('')+'</g>';
     }).join('');
     $('#gPorts').classList.toggle('on',!!v.full);$('#gGroup').value=v.group;
     inspect(side,c,false,focus);apply()
   }
   function focus(id,i,jump=true){
     v.edge=i==null?null:+i;v.sel=id||g.links[i].target;
     if(!members(v.group).includes(v.sel)||i!=null&&!members(v.group).includes(g.links[i].source))v.group='';
     draw();if(jump)center()
   }
   $('#gPatch').onchange=e=>{S.edit=e.target.value;refresh();window.studio(el)};
   $('#gGroup').onchange=e=>{v.group=e.target.value;focus(members(v.group)[0]);fit()};
   $('#gFind').oninput=e=>{
     const q=e.target.value.toLowerCase().trim();
     hits.replaceChildren();if(!q)return;
     for(const n of g.nodes.filter(n=>[n.caption,n.id,n.kind,...Object.keys(n.params)].join(' ').toLowerCase().includes(q))){
       const item=document.createElement('button');item.textContent=n.caption+' / '+n.id;
       item.onclick=()=>{hits.replaceChildren();e.target.value='';focus(n.id)};hits.append(item)
     }
     if(!hits.children.length)hits.textContent='No matching node in this draft'
   };
   $('#gFit').onclick=fit;$('#gCenter').onclick=center;
   $('#gLess').onclick=()=>zoom(v.z/1.3);$('#gMore').onclick=()=>zoom(v.z*1.3);
   $('#gPorts').onclick=()=>{v.full=!v.full;draw();center()};
   canvas.onwheel=e=>{if(e.target.closest('#gHits'))return;e.preventDefault();const r=canvas.getBoundingClientRect();zoom(v.z*Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)};
   canvas.onpointercancel=()=>{canvas.onpointermove=null;canvas.onpointerup=null};
   canvas.onpointerdown=e=>{
     if(e.target.closest('#gHits'))return;
     hits.replaceChildren();$('#gFind').value='';
     const origin=e.target.closest('.gn,.gc'),x=v.x,y=v.y;
     canvas.setPointerCapture(e.pointerId);
     canvas.onpointermove=t=>{v.x=x+t.clientX-e.clientX;v.y=y+t.clientY-e.clientY;apply()};
     canvas.onpointerup=()=>{canvas.onpointermove=null;if(origin&&Math.hypot(x-v.x,y-v.y)<5)focus(origin.dataset.n,origin.dataset.i,false)};
   };
   draw();if(!v.z){fit();if(v.z<.51)center()}
 };
})();
