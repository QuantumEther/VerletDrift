(() => {
  'use strict';
  const {types,fields,ports,edgeID,compile,empty,curve,clamp}=window.ApexStudioModel;
  const $=id=>document.getElementById(id);
  const key=(id,port)=>id+'|'+(port??'');
  const clone=structuredClone;
  function install(api){
    const {host,panel,ui,graph,audio,enable,mutate,field,label,announce,button,element,handle,labeled}=api;
    const btn=(name,fn)=>button(name,handle(fn));
    const data=()=>graph().data;
    const group=id=>data().groups.find(g=>g.id===id);
    const node=id=>graph().nodes.get(id);
    const parent=id=>data().groups.find(g=>g.members.includes(id))?.id;
    let location=null,listen='original',probe=null,curvePaint=null,geometry=null;
    const selection=()=>host.selection();
    const tools=panel.querySelector('.studio-tools');
    const nav=element('nav',undefined,{className:'ac-nav'});
    const crumb=element('div',undefined,{className:'ac-crumb',ariaLabel:'Group path'});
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
    ($('v12Header')??$('wire19Open')).after(groupDock.element);
    const bench=element('div',undefined,{className:'ac-bench'});
    const mode=element('select',undefined,{id:'acListen'});
    for(const [id,name] of [['original','Cockpit + instruments'],['dry','Original cockpit only'],['patch','Patch only'],['parallel','Cockpit + wet returns']])mode.add(new Option(name,id));
    async function setMode(next){await enable();listen=next;mode.value=next;audio().listen(next);panel.dispatchEvent(new Event('apex-listen-change'));explain();}
    mode.onchange=handle(()=>setMode(mode.value));
    function explain(){
      const blocked=[...(audio()?.paths.values()??[])].some(flags=>flags===1||flags===3);
      announce(listen==='original'?'Cockpit + instruments · engine taps are observation only. Constructed voices can play.':
        listen==='dry'?'Original cockpit only · studio outputs silenced.':
        listen==='patch'?'Patch only · cockpit muted at the monitor. The engine continues running.':
        'Parallel · wet-only engine returns enabled.'+(blocked?' Outputs carrying a dry engine path are gated.':''));
    }
    function changed(){
      if(location&&!group(location))location=null;
      if(probe&&!graph().links.some(l=>l.id===probe.edge.id))suspend();
      drawCrumbs();
      groupDock.update();
    }
    function go(id){
      if(panel.open)selectedBefore={context:location,node:selection().at(-1)??null};
      navigate(id);
    }
    function drawCrumbs(){
      const path=[];for(let id=location;id;id=parent(id))path.unshift(id);
      crumb.replaceChildren(btn('Patch',()=>go(null)));
      for(const id of path)crumb.append(element('span','/'),btn(group(id).name,()=>go(id)));
    }
    function leaves(ids){
      const out=new Set();
      function visit(id){if(out.has(id))return;out.add(id);group(id)?.members.forEach(visit);}
      ids.forEach(visit);return out;
    }
    const uid=prefix=>prefix+crypto.randomUUID().slice(0,12);
    const remapOutputNames=(group,map)=>group.outputNames?Object.fromEntries(
      Object.entries(group.outputNames).map(([id,name])=>[map(id),name])):undefined;
    function encapsulate(){
      const ids=selection().filter(id=>(node(id)||group(id))&&parent(id)===(location??undefined));
      if(ids.length<2)throw Error('Shift-click at least two studio nodes or groups in this level');
      const set=leaves(ids),id=uid('grp-');
      const inputs=[],outputs=[];
      for(const l of graph().links){
        if(set.has(l.target)&&!set.has(l.source)&&!inputs.some(x=>x.id===l.target&&x.port===l.port))inputs.push({id:l.target,port:l.port});
        if(set.has(l.source)&&!set.has(l.target)&&!outputs.includes(l.source))outputs.push(l.source);
      }
      mutate(d=>{
        const outer=d.groups.find(g=>g.id===location);
        if(outer)outer.members=[...outer.members.filter(k=>!ids.includes(k)),id];
        d.groups.push({id,name:'Instrument group',description:'',members:ids,inputs,outputs,parameters:[]});
      });host.select(id);
    }
    function packageGroup(id){
      const set=leaves([id]),d=data();
      const links=d.links.filter(l=>set.has(l.source)&&set.has(l.target));
      return {...empty(),version:d.nodes.some(n=>set.has(n.id)&&window.ApexCollections.isKind(n.kind))?7:d.nodes.some(n=>set.has(n.id)&&n.kind==='foundation')?6:links.some(l=>l.binding)||d.nodes.some(n=>set.has(n.id)&&n.kind==='magnitude')?5:4,name:group(id).name,
        nodes:d.nodes.filter(n=>set.has(n.id)),groups:d.groups.filter(g=>set.has(g.id)),links,
        positions:Object.fromEntries(Object.entries(d.positions).filter(([k])=>set.has(k))),
        banks:d.banks.filter(b=>d.nodes.some(n=>set.has(n.id)&&n.kind==='sample'&&n.params.bank===b.name))};
    }
    function instantiate(raw,container){
      const selectedPosition=(id,pos)=>[Math.min(2000,pos[0]+28),Math.min(2000,pos[1]+22)];
      const d=compile(raw,()=>false).data,root=d.groups.filter(g=>!d.groups.some(other=>other.members.includes(g.id)));
      if(root.length!==1||d.nodes.some(n=>!d.groups.some(g=>g.members.includes(n.id))))throw Error('Choose a self-contained instrument group');
      const ids=new Map([...d.nodes,...d.groups].map(o=>[o.id,uid(o.members?'grp-':'e3-')]));
      const remap=id=>ids.get(id);
      mutate(target=>{
        target.nodes.push(...d.nodes.map(n=>({...n,id:remap(n.id)})));
        target.links.push(...d.links.map(l=>({...l,source:remap(l.source),target:remap(l.target)})));
        for(const [id,pos] of Object.entries(d.positions))target.positions[remap(id)]=selectedPosition(id,pos);
        target.groups.push(...d.groups.map(g=>({...g,id:remap(g.id),members:g.members.map(remap),outputs:g.outputs.map(remap),
          inputs:g.inputs.map(x=>({...x,id:remap(x.id)})),parameters:g.parameters.map(x=>({...x,id:remap(x.id)})),outputNames:remapOutputNames(g,remap)})));
        target.groups.find(g=>g.id===container)?.members.push(remap(root[0].id));
        for(const b of d.banks)if(!target.banks.some(x=>x.name===b.name))target.banks.push(b);
      });host.select(remap(root[0].id));
    }
    function ungroup(id){
      mutate(d=>{
        const inner=d.groups.find(g=>g.id===id),outer=d.groups.find(g=>g.members.includes(id));
        if(outer)outer.members=outer.members.flatMap(k=>k===id?inner.members:[k]);
        d.groups=d.groups.filter(g=>g.id!==id);
      });
    }
    function download(name,value){
      const href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
      element('a',undefined,{href,download:name}).click();setTimeout(()=>URL.revokeObjectURL(href),1000);
    }
    function groupInspector(g,box){
      const change=(key,value)=>mutate(d=>{d.groups.find(row=>row.id===g.id)[key]=value;});
      const text=(key,max)=>element('input',undefined,{value:g[key],maxLength:max,onchange:handle(e=>change(key,e.target.value))});
      box.append(btn('Enter group',()=>go(g.id)),element('small','Instances are independent copies. Edits affect only this group.'));
      const library=element('details',undefined,{className:'v-param-fold'});
      library.append(element('summary','Reusable group library'));
      const selectSaved=element('select',undefined,{ariaLabel:'Saved group'});
      const scan=()=>selectSaved.replaceChildren(...window.ApexGroupControls.library.list().map(row=>new Option(row.name,row.id)));
      scan();
      library.append(selectSaved,btn('Save group to library',()=>{window.ApexGroupControls.library.save(g.name,packageGroup(g.id));scan();}),
        btn('Instantiate saved group',()=>instantiate(window.ApexGroupControls.library.get(selectSaved.value),location)),
        btn('Remove saved group',()=>{window.ApexGroupControls.library.remove(selectSaved.value);scan();}));
      box.append(library);
      for(const parameter of g.parameters){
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
      }
      const manage=element('details',undefined,{className:'v-param-fold'});
      manage.append(element('summary','Manage group'),labeled('Name',text('name',64)),labeled('Description',text('description',400)));
      box.append(manage,btn('New instance',()=>instantiate(packageGroup(g.id),parent(g.id))),
        btn('Export group',()=>download('apex-instrument.json',packageGroup(g.id))),btn('Ungroup',()=>ungroup(g.id)));
      const exposed=element('details');exposed.append(element('summary','Edit exposed sockets and controls'));
      for(const id of leaves(g.members)){
        const n=node(id);if(!n)continue;
        exposed.append(element('strong',label(id)));
        function choice(name,list,item){
          const signature=x=>typeof x==='string'?x:x.id+':'+(x.port??x.key);
          const has=g[list].some(x=>signature(x)===signature(item));
          const check=element('input',undefined,{type:'checkbox',checked:has});
          check.onchange=handle(()=>{try{
            if(has&&list==='outputs'){
              mutate(d=>{
                const saved=d.groups.find(row=>row.id===g.id);saved.outputs=saved.outputs.filter(x=>x!==item);
                if(saved.outputNames)delete saved.outputNames[item];
              });
            }else change(list,has?g[list].filter(x=>signature(x)!==signature(item)):[...g[list],item]);
          }catch(e){check.checked=has;throw e;}});
          exposed.append(labeled(name,check));
        }
        for(const p of ports(n))choice('In · '+p.name,'inputs',{id,port:p.key});
        if(types[n.kind].out)choice('Out · '+types[n.kind].out,'outputs',id);
        for(const k of Object.keys(n.params))if(fields[k])choice('Control · '+fields[k].label,'parameters',{id,key:k});
      }
      box.append(exposed);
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
      if(g.inputs.length||g.outputs.length)box.append(aliases);
    }
    function project({cards,graph:boardGraph,board,unused,all,ids,socket,pickOperand}){
      const boxes=new Map(),pins=new Map();
      const owner=id=>{
        let k=id,p=parent(k);
        while(p&&p!==location){k=p;p=parent(k);}
        return (p??null)===location?k:null;
      };
      for(const id of ids){const el=cards.get(id).card;el.hidden=false;if(owner(id)===id)boxes.set(id,el);}
      for(const g of data().groups.filter(g=>(parent(g.id)??null)===location)){
        const el=element('article',undefined,{className:'wire-canvas-card ac-group'});el.dataset.endpoint=g.id;
        const name=btn(g.name,e=>pickOperand(g.id,e.shiftKey));name.className='wire-canvas-name';
        el.append(element('small','INSTRUMENT GROUP'),name,element('p',g.description||g.members.length+' components'),btn('Enter',()=>go(g.id)));
        for(const p of g.inputs){
          const spec=ports(node(p.id)).find(x=>x.key===p.port),pin=socket(p.id,{...spec,name:p.name||label(p.id)+' · '+spec.name});
          pin.dataset.studioType=spec.unit;el.append(pin);pins.set(key(p.id,p.port),pin);
        }
        for(const id of g.outputs){
          const pin=socket(id);pin.append(document.createTextNode(g.outputNames?.[id]||label(id)));pin.dataset.studioType=types[node(id).kind].out;
          el.append(pin);pins.set(key(id),pin);
        }
        const [x,y]=data().positions[g.id]??[0,0];el.style.translate=x+'px '+y+'px';boxes.set(g.id,el);
      }
      const boundary=new Map();
      function portal(id,port,incoming){
        const k=key(id,port);
        if(boundary.has(k))return boundary.get(k);
        const outside=node(id);
        const card=element('article',undefined,{className:'wire-canvas-card ac-boundary'});
        const virtual='boundary-'+k;
        card.dataset.endpoint=virtual;
        const marker=element('small',incoming?'FROM PARENT':'TO PARENT');
        const spec=port?ports(outside).find(x=>x.key===port):null;
        const pin=socket(id,spec);
        pin.dataset.studioType=spec?.unit??types[outside?.kind]?.out??'control';
        card.append(marker,element('strong',label(id)),pin);
        boundary.set(k,virtual);boxes.set(virtual,card);pins.set(k,pin);
        return virtual;
      }
      const routes=[];
      for(const l of all){
        const a=owner(l.source),b=owner(l.target);
        if(a&&b&&a!==b)routes.push(l);
        else if(location&&l.type&&Boolean(a)!==Boolean(b)){
          if(!a)portal(l.source,null,true);else portal(l.target,l.port,false);
          routes.push(l);
        }
      }
      const visibleOwner=(id,port)=>owner(id)??boundary.get(key(id,port));
      if(data().groups.length){
        const ranks=new Map(),pending=new Set(boxes.keys());
        while(pending.size){
          let progressed=false;
          for(const id of pending){
            const sources=routes.filter(l=>visibleOwner(l.target,l.port)===id).map(l=>visibleOwner(l.source));
            if(sources.some(k=>pending.has(k)))continue;
            ranks.set(id,Math.max(0,...sources.map(k=>(ranks.get(k)??0)+1)));pending.delete(id);progressed=true;
          }
          if(!progressed){for(const k of pending)ranks.set(k,0);break;}
        }
        const lanes=[];
        for(const [id,el] of boxes){const i=ranks.get(id)??0;(lanes[i]??=element('div',undefined,{className:'wire-canvas-lane'})).append(el);}
        boardGraph.replaceChildren(...lanes);boardGraph.hidden=false;unused.hidden=true;
        boardGraph.style.setProperty('--wire-cols',Math.max(1,lanes.length));board.style.minWidth=lanes.length*264+'px';
      }
      geometry={boxes,owner:visibleOwner,routes};return {...geometry,pin:(id,port)=>pins.get(key(id,port))};
    }
    function edit(action,ids,route){
      if(route)return false;
      if(action==='duplicate'&&ids.some(id=>group(id)||parent(id))){
        const roots=ids.filter(id=>(node(id)||group(id))&&(parent(id)??null)===location);
        if(!roots.length)return false;
        const set=leaves(roots),map=new Map([...set].map(id=>[id,uid(group(id)?'grp-':'e3-')]));
        mutate(d=>{
          d.nodes.push(...d.nodes.filter(n=>set.has(n.id)).map(n=>({...clone(n),id:map.get(n.id)})));
          d.links.push(...d.links.filter(l=>set.has(l.source)&&set.has(l.target)).map(l=>({...clone(l),source:map.get(l.source),target:map.get(l.target)})));
          d.groups.push(...d.groups.filter(g=>set.has(g.id)).map(g=>({...clone(g),id:map.get(g.id),members:g.members.map(k=>map.get(k)),
            inputs:g.inputs.map(x=>({...x,id:map.get(x.id)})),outputs:g.outputs.map(k=>map.get(k)),parameters:g.parameters.map(x=>({...x,id:map.get(x.id)})),outputNames:remapOutputNames(g,id=>map.get(id))})));
          for(const [id,pos] of Object.entries(d.positions))if(map.has(id))d.positions[map.get(id)]=pos.map(v=>clamp(v+24,-2000,2000));
          d.groups.find(g=>g.id===location)?.members.push(...roots.map(k=>map.get(k)));
        });host.select(map.get(roots[0]));return true;
      }
      if(action==='mute'&&ids.some(id=>group(id))){
        const set=leaves(ids);mutate(d=>{const ns=d.nodes.filter(n=>set.has(n.id)),mute=ns.some(n=>!n.muted);for(const n of ns)n.muted=mute;});return true;
      }
      if(action==='delete'&&ids.some(id=>parent(id)||group(id))){
        const set=leaves(ids);
        mutate(d=>{
          d.nodes=d.nodes.filter(n=>!set.has(n.id));d.links=d.links.filter(l=>!set.has(l.source)&&!set.has(l.target));
          d.groups=d.groups.filter(g=>!set.has(g.id));
          for(const g of d.groups){
            g.members=g.members.filter(k=>!set.has(k));g.outputs=g.outputs.filter(k=>!set.has(k));
            if(g.outputNames)for(const id of Object.keys(g.outputNames))if(set.has(id))delete g.outputNames[id];
            g.inputs=g.inputs.filter(x=>!set.has(x.id));g.parameters=g.parameters.filter(x=>!set.has(x.id));
          }
          if(d.groups.some(g=>!g.members.length))throw Error('Ungroup the last component first');
        });return true;
      }
      return false;
    }
    const monitor=element('section',undefined,{className:'v-pinned-monitor',hidden:true,ariaLabel:'Pinned cable monitor'});
    function stopProbe(){audio()?.unwatch();probe=null;monitor.replaceChildren();monitor.hidden=true;}
    function suspend(){stopProbe();curvePaint=null;}
    function canvas(w,h){return element('canvas',undefined,{width:w,height:h,className:'ac-plot'});}
    function trace(cv,values,low,high,color){
      const c=cv.getContext('2d'),{width:w,height:h}=cv;
      c.fillStyle='#10181c';c.fillRect(0,0,w,h);c.strokeStyle='#344145';c.lineWidth=1;
      for(let i=1;i<4;i++){c.beginPath();c.moveTo(0,h*i/4);c.lineTo(w,h*i/4);c.stroke();}
      c.strokeStyle=color;c.lineWidth=2;c.beginPath();
      for(let i=0;i<values.length;i++){const x=i*w/Math.max(1,values.length-1),y=h-h*(values[i]-low)/(high-low||1);if(i)c.lineTo(x,y);else c.moveTo(x,y);}
      c.stroke();
    }
    function curveEditor(n,box){
      const cv=canvas(320,138),info=element('output');cv.title='Drag a point. Double-click to add. Right-click an interior point to remove.';
      let points=clone(n.params.points),picked=-1;
      const save=()=>mutate(d=>{d.nodes.find(x=>x.id===n.id).params.points=points;});
      const loc=e=>{const r=cv.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width,0,1),clamp(1-(e.clientY-r.top)/r.height,0,1)];};
      const nearest=p=>points.reduce((best,q,i)=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.hypot(points[best][0]-p[0],points[best][1]-p[1])?i:best,0);
      function paint(){
        const p={...n.params,points},count=120,raw=api.numeric(n.id),edge=graph().modulation.get(n.id+':value');
        const v=edge&&!edge.muted?api.numeric(edge.source):p.min;
        trace(cv,Array.from({length:count},(_,i)=>curve({...p,min:0,max:1,low:0,high:1},i/(count-1))),0,1,'#ff995b');
        const c=cv.getContext('2d');
        function dot(x,y,color,r){c.beginPath();c.fillStyle=color;c.arc(x*cv.width,(1-y)*cv.height,r,0,2*Math.PI);c.fill();}
        points.forEach(([x,y])=>dot(x,y,'#f8d0ae',4));
        dot(clamp((v-p.min)/(p.max-p.min),0,1),clamp((raw-p.low)/(p.high-p.low||1),0,1),'#72dce4',6);
        info.textContent='Input '+format(v)+'  →  '+format(raw);
      }
      cv.onpointerdown=e=>{if(e.button!==0)return;picked=nearest(loc(e));cv.setPointerCapture(e.pointerId);};
      cv.onpointermove=e=>{if(picked<0)return;const [x,y]=loc(e);points[picked]=[picked===0?0:picked===points.length-1?1:clamp(x,points[picked-1][0]+.001,points[picked+1][0]-.001),y];paint();};
      let moved=false;cv.addEventListener('pointermove',()=>{if(picked>=0)moved=true;});
      cv.onpointerup=()=>{picked=-1;if(moved){moved=false;save();}};
      cv.onpointercancel=()=>{picked=-1;moved=false;points=clone(n.params.points);paint();};
      cv.ondblclick=handle(e=>{const p=loc(e);if(points.length>=16)throw Error('A curve supports up to 16 points');if(points.every(q=>Math.abs(q[0]-p[0])>.015)){points.push(p);points.sort((a,b)=>a[0]-b[0]);save();}});
      cv.oncontextmenu=handle(e=>{e.preventDefault();const i=nearest(loc(e));if(i&&i<points.length-1){points.splice(i,1);save();}});
      const presets=element('select');for(const k of ['Linear','Late rise','Early rise','Valley'])presets.add(new Option(k));
      box.append(cv,info,labeled('Curve shape',presets),btn('Apply shape',()=>{
        points=clone([[[0,0],[1,1]],[[0,0],[.72,.09],[1,1]],[[0,0],[.3,.87],[1,1]],[[0,1],[.5,.05],[1,1]]][presets.selectedIndex]);save();
      }),btn('Invert curve',()=>{points=points.map(([x,y])=>[x,1-y]);save();}));
      curvePaint=()=>{if(cv.isConnected)paint();};paint();
    }
    const format=v=>Number.isFinite(v)?Number(v.toFixed(3)).toString():'—';
    function inspect(id,edge,box){
      if(!probe?.pinned)stopProbe();
      curvePaint=null;
      if(group(id)){groupInspector(group(id),box);return true;}
      if(node(id)?.kind==='curve')curveEditor(node(id),box);
      if(node(id)&&['imprint','filter','lowpass','highpass','saturate','verb','delay','dynamics','panner'].includes(node(id).kind)){
        box.append(btn(node(id).bypass?'Enable processor':'Bypass processor',()=>mutate(d=>{const n=d.nodes.find(x=>x.id===id);n.bypass=!n.bypass;})));
      }
      if(!edge||!graph().links.some(l=>l.id===edge.id))return false;
      if(edge.type==='spectrum'){
        const info=element('output',undefined,{className:'v6-spectrum-reading'});
        const cv=canvas(300,82);
        box.append(element('p','Octave-band energy · relative dB'),cv,info);
        curvePaint=()=>{
          if(!info.isConnected)return;
          const profile=audio()?.spectral.profiles.get(edge.source);
          info.textContent=profile&&!edge.muted?profile.bands.map((b,i)=>b+' Hz '+Math.round(profile.db[i])+' dB').join(' · '):'Waiting for measured audio';
          trace(cv,profile&&!edge.muted?profile.db:[],-36,6,'#f0d782');
        };
        curvePaint();return false;
      }
      const change=fn=>mutate(d=>fn(d.links.find(l=>edgeID(l)===edge.id)));
      const wave=canvas(300,82),fft=canvas(300,58),value=element('output');
      if(edge.type==='audio'){
        const gain=element('input',undefined,{type:'number',min:0,max:1,step:.01,value:edge.level,onchange:handle(e=>change(l=>{l.level=e.target.valueAsNumber;}))});
        box.append(labeled('Branch gain',gain));
      }
      function begin(solo,pinned=false){
        return handle(async()=>{
          stopProbe();
          if(edge.type==='audio'){const a=await enable();a.observe(edge.id,solo);}
          probe={edge,wave,fft,value,history:[],pinned};
          wave.hidden=edge.type==='event';fft.hidden=edge.type!=='audio';
          if(pinned){
            monitor.hidden=false;monitor.append(element('h3',label(edge.source)+' → '+label(edge.target)),
              value,wave,fft,btn('Close pinned monitor',stopProbe));
          }
          tick();
        });
      }
      wave.hidden=fft.hidden=true;
      const commands=element('div',undefined,{className:'v-probe-actions'});
      commands.append(button('Inspect signal',begin(false)));
      if(edge.type==='audio')commands.append(button('Solo branch',begin(true)));
      const pinned=button('Pin monitor',begin(false,true));
      commands.append(pinned,btn('End inspection',()=>{stopProbe();wave.hidden=fft.hidden=true;value.textContent='';}));
      box.append(commands,wave,fft,value);
      const points=data().links.find(l=>edgeID(l)===edge.id)?.points??[];
      if(points.length){
        const details=element('details');details.append(element('summary','Reroute points · '+points.length));
        points.forEach((point,i)=>{
          const row=element('div',undefined,{className:'ac-point'});
          point.forEach((v,axis)=>row.append(labeled(axis?'Y':'X',element('input',undefined,{type:'number',min:0,max:20000,value:Math.round(v),
            onchange:handle(e=>change(l=>{l.points[i][axis]=e.target.valueAsNumber;}))}))));
          row.append(btn('Remove',()=>change(l=>l.points.splice(i,1))));details.append(row);
        });
        box.append(details);
      }
      return false;
    }
    function tick(){
      if($('wireInspector').open)curvePaint?.();if(!probe)return;
      const {edge,wave,fft,value,history}=probe;
      if(!value.isConnected||document.hidden||!panel.open){suspend();return;}
      if(edge.type==='audio'){
        const w=audio()?.watch;if(!w)return;
        w.analyser.getFloatTimeDomainData(w.wave);w.analyser.getByteFrequencyData(w.spectrum);
        const peak=w.wave.reduce((a,b)=>Math.max(a,Math.abs(b)),0),rms=Math.sqrt(w.wave.reduce((a,b)=>a+b*b,0)/w.wave.length);
        trace(wave,w.wave,-Math.max(.02,peak),Math.max(.02,peak),'#8adbd5');trace(fft,w.spectrum,0,255,'#d8b2ff');
        value.textContent=(audio().solo?'Solo · ':'')+'Peak '+format(peak)+' · RMS '+format(rms)+' · spectrum 0–'+Math.round(audio().context.sampleRate/2000)+' kHz';
      }else if(edge.type==='control'){
        const v=api.numeric(edge.source);if(Number.isFinite(v)){history.push(v);if(history.length>100)history.shift();}
        const min=Math.min(...history),max=Math.max(...history),n=node(edge.target),manual=n.params[edge.port];
        trace(wave,history,min,max,'#82dde5');value.textContent=format(v)+' '+(types[node(edge.source)?.kind]?.unit??host.stockUnit(edge.source)??'')+' · min '+format(min)+' · max '+format(max)+' · manual '+format(manual)+' · applied '+format(edge.port==='value'?(edge.muted?n.params.min:v):api.param(n,edge.port));
      }else{
        const ev=api.events.get(edge.id),v=[...(audio()?.active??[])].filter(v=>v.id===edge.target);
        value.textContent=(ev?.count??0)+' events · '+(ev?JSON.stringify(ev.payload)+' · '+format((performance.now()-ev.time)/1000)+' s ago':'waiting')+' · '+v.length+' active voices'+(v.length?' · oldest '+format(audio().context.currentTime-Math.min(...v.map(x=>x.started)))+' s':'');
      }
    }
    function missing(){
      const names=data().banks.flatMap(b=>{const files=audio()?.banks.get(b.name)??[];return b.entries.filter(e=>!files.some(f=>f.file===e.file)).map(e=>b.name+' / '+e.file);});
      for(const n of data().nodes){
        const name=n.params.bank;
        if(n.kind==='sample'&&n.params.sound==='local'&&name!=='Workshop'&&!window.ApexShowcase?.builtInBanks.includes(name)&&!audio()?.banks.has(name)&&!data().banks.some(b=>b.name===name)&&!names.includes(name))names.push(name);
      }
      return names.length?' · Relink via Sample banks: '+names.slice(0,4).join(', ')+(names.length>4?'…':''):'';
    }
    const file=element('input',undefined,{type:'file',accept:'.json',hidden:true});
    file.onchange=handle(async()=>{const f=file.files[0];file.value='';if(!f)return;if(f.size>1024*1024)throw Error('Group exceeds 1 MiB');instantiate(JSON.parse(await f.text()),location);});
    const overview=element('canvas',undefined,{width:224,height:56,className:'ac-map',title:'Click to navigate the canvas'});
    let mapBounds=null,lastMap='';
    function mapDraw(boxes,w,h){
      const stamp=JSON.stringify([w,h,[...boxes]]);
      if(lastMap===stamp)return;lastMap=stamp;mapBounds=[w,h];
      const c=overview.getContext('2d');c.clearRect(0,0,224,56);
      for(const [id,r] of boxes){
        c.fillStyle=group(id)?'#dfa16c':'#7dacae';
        c.fillRect(r.left*224/w,r.top*56/h,Math.max(2,(r.right-r.left)*224/w),Math.max(2,(r.bottom-r.top)*56/h));
      }
    }
    overview.onclick=e=>{
      if(!mapBounds)return;const r=overview.getBoundingClientRect(),board=$('wireCanvasBoard'),scroller=board.parentElement,z=Number(board.style.zoom)||1;
      scroller.scrollTo((e.clientX-r.left)/r.width*mapBounds[0]*z-scroller.clientWidth/2,(e.clientY-r.top)/r.height*mapBounds[1]*z-scroller.clientHeight/2);
    };
    function arrange(distribute){
      const ids=selection().filter(id=>geometry?.boxes.has(id));
      if(ids.length<(distribute?3:2))throw Error(distribute?'Select at least three cards':'Select at least two cards');
      const z=Number($('wireCanvasBoard').style.zoom)||1,ordered=ids.map(id=>[id,geometry.boxes.get(id).getBoundingClientRect()]).sort((a,b)=>a[1].top-b[1].top);
      mutate(d=>{
        const first=ordered[0][1],last=ordered.at(-1)[1];
        ordered.forEach(([id,r],i)=>{
          const [x,y]=d.positions[id]??[0,0];
          d.positions[id]=distribute?[x,clamp(y+(first.top+(last.top-first.top)*i/(ids.length-1)-r.top)/z,-2000,2000)]:
            [clamp(x+(first.left-r.left)/z,-2000,2000),y];
        });
      });
    }
    function frameSelection(){
      const members=selection().filter(id=>geometry?.boxes.has(id)&&(node(id)||group(id)));
      if(!members.length)throw Error('Select nodes or groups to frame');
      const name=frameName.value.trim()||'Patch section';
      mutate(d=>{(d.frames??=[]).push({id:uid('frame-'),name,members});});
    }
    const frameName=element('input',undefined,{type:'text',placeholder:'Frame name',maxLength:64});
    const organize=element('details',undefined,{className:'ac-tools'}),commands=element('div');
    const search=element('input',undefined,{type:'search',placeholder:'Find name, operation or unit',ariaLabel:'Find node, operation or unit',size:24});
    const marks=element('select'),saved=new Map();
    function findNode(){
      const query=search.value.normalize('NFKD').toLowerCase().replaceAll('-', ' ').trim();
      if(!query)throw Error('Enter a node name, operation or unit');
      const ids=[...leaves(location?group(location).members:[...data().groups.map(g=>g.id),...data().nodes.map(n=>n.id)])];
      const match=ids.find(id=>{
        const n=node(id),q=n?window.ApexQuantities.studioPort(window.ApexStudioModel,n):null;
        const destinations=graph().links.filter(edge=>edge.source===id).map(e=>label(e.target)+' '+e.port);
        const terms=[label(id),id,n?.kind,n?.params?.operation?.op,q?.quantity,q?.unit,...destinations]
          .filter(Boolean).join(' ').normalize('NFKD').toLowerCase().replaceAll('-', ' ');
        return query.split(/\s+/).every(term=>terms.includes(term));
      });
      if(!match)throw Error('No matching node in this group');
      reveal(match);
    }
    search.onkeydown=handle(e=>{if(e.key==='Enter')findNode();});
    organize.append(element('summary','Canvas tools'),commands);
    commands.append(search,btn('Find',findNode),frameName,btn('Frame selection',frameSelection),
      btn('Remove intersecting frames',()=>{const ids=new Set(selection());if(ids.size)mutate(d=>{d.frames=d.frames.filter(f=>!f.members.some(id=>ids.has(id)));});}),btn('Align left',()=>arrange(false)),btn('Distribute vertically',()=>arrange(true)),
      btn('Bookmark view',()=>{const board=$('wireCanvasBoard'),v=board.parentElement,name=(group(location)?.name??'Patch')+' '+(saved.size+1);
        saved.set(name,[location,v.scrollLeft,v.scrollTop]);marks.add(new Option(name,name));marks.value=name;}),marks,
      btn('Previous selection',()=>{const old=selectedBefore;if(old)navigate(old.context&&group(old.context)?old.context:null,old.node);}),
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
      btn('Recall',()=>{const m=saved.get(marks.value);if(!m)return;location=group(m[0])?m[0]:null;drawCrumbs();host.native();requestAnimationFrame(()=>$('wireCanvasBoard').parentElement.scrollTo(m[1],m[2]));}));
    const extra=element('details',undefined,{className:'ac-tools'});
    extra.append(element('summary','z1 patch tools and shortcuts'));
    for(const el of [...panel.children])if(el.matches('#wireEditorActions,#wireWrangler,.wire-help,details:not(#wireInspector)'))extra.append(el);
    panel.append(extra);
    const menu=element('div',undefined,{className:'ac-context',hidden:true});
    menu.append(btn('Inspect',()=>{host.select(menu.dataset.id);menu.hidden=true;}),btn('Group selection',()=>{menu.hidden=true;encapsulate();}),
      btn('Find node in catalog',()=>{menu.hidden=true;$('wireToolbarAdd').click();}));
    panel.append(menu);
    panel.addEventListener('contextmenu',e=>{
      const card=e.target.closest('.wire-canvas-card');if(!card||e.ctrlKey||e.altKey||e.shiftKey)return;
      e.preventDefault();menu.dataset.id=card.dataset.endpoint;menu.hidden=false;
      menu.style.left=Math.min(innerWidth-175,e.clientX)+'px';menu.style.top=Math.min(innerHeight-100,e.clientY)+'px';
    });
    panel.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true;});
    tools.querySelector('.studio-guide').append(element('p','For engine patches start the fixture. Original keeps tapped engine outputs silent. Patch only isolates your graph. Cockpit + wet returns admits engine paths through a wet delay, reverb or tuned acoustic body. Solo a cable for an independent audition.'),
      element('p','Shift-click card titles to select a group, then Group selection. Select the group to name it, expose sockets or controls, create an instance or export it. Enter opens its contents. Use the breadcrumb to return. Double-click a studio cable to place a reroute point.'),
      element('p','Select a curve to drag its points. Double-click adds a point, right-click removes one. In Acoustic Laboratory, select a cable and enable its monitor. Stop inspection to release it.'));
    const close=()=>panel.close();
    nav.append(btn('Cockpit',close),btn('Patch Studio',()=>{panel.dataset.view='patch';host.render();host.fit();}),
      btn('Acoustic Laboratory',()=>{panel.dataset.view='lab';$('wireInspector').open=true;announce('Select a cable, then Inspect signal or Solo branch.');}));
    const spectrum=btn('Cockpit spectrum',()=>{panel.close();$('spectralPanel').scrollIntoView({block:'start'});$('specSource')?.focus({preventScroll:true});});
    spectrum.className='ac-spectrum';nav.append(spectrum);
    panel.querySelector('header form').before(nav);$('wire19Title').textContent='Acoustic Construction Studio';
    bench.append(crumb,overview,labeled('Listen',mode),btn('Group selection',encapsulate),btn('Load group',()=>file.click()),file,
      btn('Undo',host.undo),btn('Redo',host.redo),btn('Release notes',()=>audio()?.release()));
    tools.after(bench,organize);panel.addEventListener('close',()=>{
      suspend();if(!data().nodes.some(n=>n.kind==='body'))listen='original';mode.value=listen;
      audio()?.listen(listen);panel.dispatchEvent(new Event('apex-listen-change'));
    });
    $('wireInspector').addEventListener('toggle',()=>{if(!$('wireInspector').open&&!probe?.pinned)suspend();else if(panel.open)host.render();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else if(panel.open)host.render();});
    drawCrumbs();return {setMode,mapDraw,group,monitor,visibleCables:links=>geometry?links.filter(l=>geometry.routes.some(r=>r.id===l.id)):links,home(){location=null;drawCrumbs();},enter:go,location:()=>location,mode:()=>listen,reveal,controls,changed,inspect,project,edit,tick,suspend,missing};
  }
  window.AcousticDesk={install};
})();
