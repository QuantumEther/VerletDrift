(() => {
 'use strict';
 const {bodies,...desk}=window.mixDesk;
 const {graphs,fields}=window.apexGraphs;
 const names=graphs.filter(x=>x.badge);
 const escape=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const val=k=>({vol:S.master/100,ebLevel:S.bayan/100,cabinMix:S.mix,acousticCoord_x:Math.round(-38+1.48*S.x)/100,acousticCoord_z:Math.round(-182+2.67*S.y)/100})[k]??S.params[k]??desk[k]?.initial;
 const adjusted=(k,v)=>{
   if(k==='vol'||k==='ebLevel')return {[k==='vol'?'master':'bayan']:Math.round(v*100)};
   if(k==='cabinMix')return {mix:v};
   if(k==='acousticCoord_x')return {x:(+v+.38)/.0148};
   if(k==='acousticCoord_z')return {y:(+v+1.82)/.0267};
   const params={...S.params,[k]:v};
   if(['v12Couple','v12Coupling'].includes(k)){
     const mode=params.v12Couple??val('v12Couple'),amp=+(params.v12Coupling??val('v12Coupling'));
     params.rbResonance=mode==='res'?amp:mode==='both'?amp/2:0;
     params.rbImprint=mode==='imprint'?amp:mode==='both'?amp/2:0;
   }
   return {params};
 };
 function param(k,spec=desk[k]){
   const {name,type,opts,min,max,step,initial}=spec;
   const v=val(k)??initial,a='data-mix="'+escape(k)+'" aria-label="'+escape(name)+'" id="dm-'+escape(k)+'"';
   const limits=['min','max','step'].map((key,i)=>[min,max,step][i]!=null?' '+key+'="'+[min,max,step][i]+'"':'').join('');
   const control=opts?'<select '+a+(opts.length?'':' disabled')+'>'+(opts.length?opts.map(([o,label])=>'<option value="'+escape(o)+'" '+(o===v?'selected':'')+'>'+escape(label)+'</option>').join(''):'<option>Needs rail files</option>')+'</select>':
    type==='checkbox'?'<input type="checkbox" '+a+(v?' checked':'')+'>':
    '<input type="'+type+'" '+a+limits+' value="'+escape(v)+'">';
   return '<label title="'+escape(k)+'" class="dmParam"><span>'+escape(name)+'</span>'+control+(type==='range'?'<output>'+escape(v)+'</output>':'')+'</label>';
 }
 function bind(el,patch,after){
   for(const input of el.querySelectorAll('[data-mix]')){
     input.oninput=()=>{if(input.type==='range')input.nextElementSibling.value=input.value};
     input.onchange=()=>{
       const k=input.dataset.mix;
       if(!input.checkValidity()||input.type==='number'&&!input.value){
         input.reportValidity();input.value=val(k)??input.defaultValue;return;
       }
       const value=input.type==='checkbox'?input.checked:['number','range'].includes(input.type)?input.valueAsNumber:input.value;
       const next=adjusted(k,value);
       if(k.includes('/mechanism/')){
         const name=graphs.find(g=>g.id===k.split('/')[0])?.name;
         if(name)next.dirty=[...new Set([...S.dirty,name])];
       }
       if(patch)Object.assign(next,{edit:patch.name,dirty:[...new Set([...(S.dirty||[]),patch.name])]});
       change(next);refresh();after?.(k);
     };
   }
 }
 const groups=[
   ['Output & levels',/^(vol|cabinMix|coast|knob|spOutput|spImmersion|ebLevel|rbLevel|eb9Mix|r16Master|radVol|eb7(?:Engine|Primary|Legacy|Room|Harmony))/],
   ['ElectroBayan · manuals',/^(eb(?:Enabled|Ratio|Mode|Detune|Pressure|Fold)|rb|unified|v12)/],
   ['Cathedral Field',/^(eb9|eb10|ebCyl)/],['Recording analysis',/^af/],
   ['Engine · synthesis',/^(v15|limiter|extended|phase)/],
   ['Labour & resonance',/^(labour|boom|rough)/],['Environment & FX',/^(env|fx|bass|mid|treble|hp$|lp|wet|decay)/],
   ['Spatial buses',/^sp/],['Listener & geometry',/^acoustic/],['Radio & announcements',/^rad/],
   ['Rail & mechanical',/^r16/],['Gear audio',/^gear(?!Profile)/],['Startup sequence',/^(key|crank|seq|idle|catch)/],
   ['Vehicle & ratios',/^(car|hpPower|mass|final|engineInertia|traction|assist|auto|human|sync|gearProfile|ratio)/],
   ['Legacy · harmonies',/^eb[26]/],['Morph & resynthesis',/^eb[345]/],['Drone & scales',/^eb[78]/]
 ];
 const mixSections={},mixIndex={};
 for(const [k,s] of Object.entries(desk)){
   const section=groups.find(([,re])=>re.test(k))?.[0]||'Other';
   (mixSections[section]??=[]).push(k);mixIndex[k]=section;
   if(k.startsWith('acousticCoord_')){
     const id=k.slice(14);
     s.name=id.replace(/([XYZ])$/,' · $1')+(id==='yaw'?' (°)':' (m)');
     const [min,max,step]=id==='yaw'?[-180,180,1]:id==='height'||id.endsWith('Y')?[-.85,.60,.01]:id==='z'||id.endsWith('Z')?[-1.82,.85,.01]:[-.38,1.10,.01];
     Object.assign(s,{min:Math.min(min,+s.initial),max:Math.max(max,+s.initial),step});
   }
   if(k.startsWith('ratio'))s.name='Gear '+(+k.slice(-1)===6?'R':1+(+k.slice(-1)))+' ratio';
   if(k.startsWith('eb2VoiceRatio'))s.name='Voice '+(1+(+k.slice(-1)))+' ratio';
   if(/^(sp|r16).*_/.test(k))s.name=k.split('_')[1]+' · '+s.name;
 }
 const master=mixSections['Output & levels'];
 const quick=['vol','ebLevel','rbLevel','eb9Mix','coastLevel','r16Master','cabinMix','spOutput'];
 mixSections['Output & levels']=[...quick,...master.filter(k=>!quick.includes(k))];
 const range=(name,initial=1,min=0,max=1,step=.01)=>({type:'range',name,min,max,step,initial});
 for(const type of ['bells','bass']){
   const bell=type==='bells',section=bell?'Legacy · TITAN Bells':'Legacy · Bayan Titan';
   mixSections[section]=[];
   const layer={on:{name:'Enable layer',type:'checkbox',initial:false},volume:range('Layer volume',bell?.71:.72),solo:{name:'Solo',type:'checkbox',initial:false},synthetic:{name:'Generated fallback',type:'checkbox',initial:false}};
   const settings=bell?{variant:{name:'Recording version',opts:[['all','Either version'],['native','NATIVE'],['titan','TITAN']],initial:'all'},response:range('Musical responsiveness',.72),density:range('Seconds between tolls',2.4,.2,12,.1),decay:range('Tail retention'),resonance:range('Resonance',.7)}:
    {reinforce:range('Bass reinforcement',.85),harmony:range('Complementary fifth',0),register:{name:'Musical register',opts:[['12','12'],['24','24']],initial:'12'},presence:range('Harmonic presence',.55)};
   for(const [key,spec] of Object.entries({...layer,...settings})){
     const id=type+'-'+key;desk[id]=spec;mixSections[section].push(id);mixIndex[id]=section;
   }
 }
 function mechanisms(){
   const patch=names.find(x=>x.name===S.edit)?.id||'triad';
   for(const family of new Set(Object.values(bodies).map(x=>x[0]))){
     const rows=mixSections[family]=[];
     function add(key,spec){desk[key]=spec;mixIndex[key]=family;rows.push(key)}
     for(const [k,name] of Object.entries({gain:'Intensity',mechanical:'Mechanical coupling',direct:'Direct musical playback',sympathy:'Sympathetic response',harmony:'Harmonic bandwidth',ring:'Resonant sustain',brightness:'Spectral brightness',pan:'Stereo position'})){
       add(patch+'/mechanism/'+family+'/'+k,range(name,k==='pan'?0:1,k==='pan'?-1:0,k==='brightness'?2:1));
     }
     for(const [member,[group,,label]] of Object.entries(bodies))if(group===family){
       add('monitor/'+member+'/gain',range(label+' · monitor trim'));
       for(const action of ['mute','solo'])add('monitor/'+member+'/'+action,{name:label+' · '+action,type:'checkbox',initial:false});
     }
   }
 }
 const context={
   'Output & levels':'Manual base levels • bus gain and voice level are independent. Master sits after the mix.',
   'ElectroBayan · manuals':'Changing the coupling macro writes both sympathetic resonance and imprint. Individual overrides remain until the next macro edit.',
   'Cathedral Field':'The field responds to score and engine excitation. Its return is distinct from the Studio room.',
   'Listener & geometry':'Coordinates are in metres. Original mix bypasses the scene. The cockpit map represents receiver X and Z only.',
   'Spatial buses':'Pan and distance shape each source separately from the receiver position.',
   'Vehicle & ratios':'Values only • no vehicle model, ratio validation or preset application.',
   'Rail & mechanical':'Rail playback needs identified recordings. The mechanism mix is separate from the legacy rail bus.'
 };
 let mixGroup='Output & levels',mixQuery='',anchor='',last;
 window.focusMix=id=>{S.feature=id;last=null;go('mixer');S.feature=''};
 window.mixer=el=>{
   mechanisms();
   const id=(S.feature||(last===undefined?new URLSearchParams(location.search).get('id'):last)||'').replace(/^param-/,'');
   if(last!==id){
     last=id;
     if(mixIndex[id]){mixGroup=mixIndex[id];anchor=id;mixQuery=''}
     else if(/^(mechanism|member)-/.test(id)){
       mixGroup='Unified Bayan';mixQuery='';
       anchor=mixSections[mixGroup].find(k=>k.endsWith('/'+id.split('-')[1])&&k.startsWith('monitor/')===id.startsWith('member'))||'';
     }else if(id.startsWith('layer-')){mixGroup='Legacy · TITAN Bells';mixQuery=''}
   }
   el.innerHTML='<div class="dgGrid"><div class="panel dgShelf"><h2>Mix & configure</h2><input id="dmSearch" aria-label="Search parameters" placeholder="Find parameter or ID" value="'+escape(mixQuery)+'"><div class="dgList"></div></div><div class="panel dgDetail"></div><div class="panel dgSide"></div></div>';
   const panel=el.querySelector('.dgDetail'),list=el.querySelector('.dgList'),search=el.querySelector('#dmSearch');
   const sides=el.querySelector('.dgSide');
   const render=()=>{
     const keys=Object.values(mixSections).flat();
     const rows=mixQuery?keys.filter(k=>(desk[k].name+' '+k+' '+mixIndex[k]).toLowerCase().includes(mixQuery.toLowerCase())):mixSections[mixGroup];
     const mech=rows.some(k=>k.includes('/mechanism/'));
     list.innerHTML=Object.entries(mixSections).map(([name,items])=>'<button class="'+(!mixQuery&&mixGroup===name?'on':'')+'">'+name+' <small>'+items.length+'</small></button>').join('');
     [...list.children].forEach((b,i)=>b.onclick=()=>{mixQuery=search.value='';mixGroup=Object.keys(mixSections)[i];render();panel.scrollTop=0;list.children[i].focus()});
     panel.innerHTML='<div class="eyebrow">Session • manual values / simulated</div><h2>'+(mixQuery?rows.length+' matches':mixGroup)+'</h2><p class="muted">'+(mixQuery?'Across all mix sections':mech?'Family controls for '+escape(graphs.find(g=>g.id===rows[0].split('/')[0])?.name)+'. Monitor trim, mute and solo are session-wide within this family.':context[mixGroup]||'Parameters retain their own values. Associated processing and preset side effects are simulated only.')+'</p>'+
       rows.map((k,i)=>((mixQuery&&mixIndex[k]!==mixIndex[rows[i-1]])?'<h3>'+mixIndex[k]+'</h3>':'')+param(k)).join('');
     sides.innerHTML='<div class="eyebrow">Signal path • reference</div><h3>Layer ownership</h3><div class="dgPath">Recorded engine → engine FX<br>Manuals → primary bus<br>Score → Cathedral return<br>Road + rail + radio<br>↓<br>Listening mix → master</div><div class="dgPath">Studio body amplitude<br>× family intensity × monitor trim<br>↓<br>Group sum → patch output</div><p>Patch routing depends on listen mode. Signal paths are schematic. Only the study tone is audible.</p><button id="dmBody">Right-hand reed amplitude →</button><button id="dmLib">Sound Library →</button><button id="dmDrive">Cockpit →</button>';
     sides.querySelector('#dmBody').onclick=()=>{jump=true;S.selected=names[0].name;galleryTab='Bodies';galleryQuery='';galleryFilter='All';go('gallery')};
     sides.querySelector('#dmLib').onclick=()=>go('library');
     sides.querySelector('#dmDrive').onclick=()=>go('cockpit');
     bind(panel,null,k=>{
       if(k.includes('/mechanism/'))toast('Draft • '+(graphs.find(g=>g.id===k.split('/')[0])?.name||''));

       if(k==='v12Couple'||k==='v12Coupling')for(const key of ['rbResonance','rbImprint']){
         const i=panel.querySelector('#dm-'+key);if(i){i.value=val(key);i.nextElementSibling.value=i.value}
       }
     });
   };
   search.oninput=()=>{mixQuery=search.value.trim();render();panel.scrollTop=0};
   render();
   if(anchor){const target=document.getElementById('dm-'+anchor);target?.focus();target?.scrollIntoView({block:'center'});anchor=''}
 };
 let jump=false,galleryTab='Macros',galleryQuery='',galleryFilter='All',scroll=0;
 const glass={
   id:'glass',name:'Resonant Glass · Bowed Array (future)',badge:'Proposed • 8 voices / 32 controls',future:true,
   description:'Fixture only. RPM → bow pressure, throttle → edge brightness. Inspect sympathetic ringing and contact noise independently. No production node exists.',
   controls:Array.from({length:32},(_,i)=>({id:'glass-'+Math.floor(i/4),key:['pressure','brightness','ring','noise'][i%4],label:'Bowl '+(1+Math.floor(i/4))+' · '+['Pressure','Brightness','Ring','Noise'][i%4]})),
   nodes:[],links:[],groups:[]
 };
 const catalog=()=>[...names,...(S.session==='E'?[glass]:[]),...(['C','E'].includes(S.session)?Array.from({length:90},(_,i)=>({
   ...names[i%15],id:'study'+i,name:names[i%15].name+' · Alternate registration '+String(i+1).padStart(2,'0')+' / '+['Solo chamber','Suspended mechanical choir','Midnight procession with distant counterpoint'][i%3],variant:true
 })):[])];
 const key=(g,id,k)=>[g.id,id,k].join('/');
 function deps(g){
   if(g.future)return ['future'];
   return [...new Set(g.nodes.flatMap(n=>n.kind==='body'?[bodies[n.params.body][1]]:n.params.bank?[val(key(g,n.id,'bank'))??n.params.bank]:['pre','post','engine','recorded'].includes(n.kind)?['engine']:[]))];
 }
 const builtin=id=>['Atelier reeds','Foundry pipes'].includes(id);
 const missing=g=>deps(g).some(d=>!bankReady(d)&&!builtin(d));
 const dirty=g=>S.dirty.includes(g.name);
 const fixture=g=>g.variant||g.future;
 window.gallery=el=>{
   const all=catalog(),g=all.find(g=>g.name===S.selected)||all[0];
   S.selected=g.name;
   const bodyRows=g.nodes.filter(n=>n.kind==='body');
   if(!bodyRows.length)galleryTab='Macros';
   const q=s=>el.querySelector('#'+s),draw=()=>gallery(el);
   el.innerHTML=`<div class="dgGrid">
     <div class="panel dgShelf"><h2>Instruments <small> / ${all.length}</small></h2>
       <input id="dgSearch" aria-label="Search instruments" placeholder="Search title, mechanism, bank" value="${escape(galleryQuery)}">
       <select id="dgFilter" aria-label="Instrument filter">${['All','Missing recordings','Parallel','Drafts','Factory','Study fixtures'].map(f=>'<option '+(f===galleryFilter?'selected':'')+'>'+f+'</option>').join('')}</select>
       <div id="dgList" class="dgList"></div></div>
     <div class="panel dgDetail"><div class="eyebrow">Selected • ${fixture(g)?'Research fixture':'Factory / '+g.mode}</div>
       <h2>${escape(g.name)}</h2><p>${escape(g.description)}</p>
       <div class="row dgActions">
         <button class="on" id="dgAudition">${S.audition===g.name?'End audition':'Audition'}</button>
         ${S.audition&&S.audition!==g.name?'<button id="dgStop">Stop preview</button>':''}
         <button class="primary" id="dgActivate" ${S.active===g.name?'disabled':''}>${S.active===g.name?'Active':'Activate'}</button>
         <button id="dgStudio" ${fixture(g)?'disabled title="Expansion fixture has no production graph"':''}>Edit in Studio →</button>
       </div>
       <p class="muted">Audition uses a study tone. Activation changes the running instrument. ${fixture(g)?'Study fixtures have no Studio graph.':''}</p>
       <div class="dgPath">${g.future?'Glass samples → bow response → ring monitor → monitor sum':escape(g.badge)+' → patch output'}<br>
       <small>${g.future?'Future diagnostic • ring time / contact noise':g.nodes.length+' nodes · '+g.links.length+' cables · '+g.groups.length+' groups'}</small></div>
       <div class="row dgActions"><button id="dgMain" class="${galleryTab==='Macros'?'on':''}">Macros</button>
       ${bodyRows.length?'<button id="dgBodies" class="'+(galleryTab==='Bodies'?'on':'')+'">Bodies · '+bodyRows.length+'</button>':''}
       <button id="dgMix">Mixer →</button></div>
       <div class="row spread"><small id="dgDraft"></small><button id="dgReset">Discard draft</button></div>
       <div id="dgParams"></div></div>
     <div class="panel dgSide">
       <div class="eyebrow">Active</div><h3>${escape(S.active)}</h3>
       <button id="dgReturn" ${S.previous?'':'disabled'}>Return${S.previous?' · '+escape(S.previous):' to previous'}</button>
       <div class="eyebrow">Audition</div><p>${escape(S.audition||'Off')}</p>
       <div class="eyebrow">Editing</div><p id="dgEditing"></p>
       <div class="eyebrow">Selected • inputs</div><div id="dgBanks"></div>
       <button id="dgBack">Cockpit →</button>
     </div></div>`;
   function list(){
     const results=all.filter(x=>[x.name,x.badge,...deps(x)].join(' ').toLowerCase().includes(galleryQuery.toLowerCase())&&
       ({'Missing recordings':missing(x),Parallel:x.mode==='parallel',Drafts:dirty(x),Factory:!fixture(x),'Study fixtures':fixture(x)})[galleryFilter]!==false);
     const area=q('dgList');
     area.innerHTML=results.map(x=>'<button class="'+(x===g?'on':'')+'"><strong>'+escape(x.name)+'</strong><small>'+(dirty(x)?'● Draft · ':'')+(x.name===S.active?'Active · ':'')+(x.name===S.audition?'Preview · ':'')+(fixture(x)?'Fixture · ':'')+(missing(x)?'<span class="dgWarn">Missing bank</span>':x.future?'Proposed':x.mode)+'</small></button>').join('')||'<p class="muted">No matches. Selection retained.</p>';
     area.scrollTop=scroll;area.onscroll=()=>scroll=area.scrollTop;
     [...area.children].forEach((b,i)=>b.onclick=()=>{if(!results[i])return;scroll=area.scrollTop;S.selected=results[i].name;draw();q('dgList').querySelector('.on')?.focus({preventScroll:true})});
   }
   function summary(){
     list();
     q('dgEditing').textContent=S.edit;
     q('dgDraft').textContent=(dirty(g)?'Unsaved · ':'')+'Draft values only • no DSP';
     q('dgReset').disabled=!dirty(g);
     let warn=q('dgWarning');
     if(!warn){warn=document.createElement('small');warn.className='dgWarn';warn.id='dgWarning';q('dgActivate').parentElement.after(warn)}
     warn.textContent=missing(g)?'Missing banks · only the study tone is available, even after activation.':'';
     q('dgBanks').innerHTML=deps(g).map(id=>{
       const known=['engine','TITAN Church Bells','Bayan Titan','Rail recordings','Left-hand Bayan','Right-hand Bayan','future','Original Bayan'].includes(id);
       return '<button data-bank="'+escape(known?id:'custom')+'" '+(builtin(id)?'disabled':'')+'>'+escape(id)+'<br><small class="'+(!bankReady(id)&&!builtin(id)?'dgWarn':'')+'">'+(builtin(id)?'Generated':bankReady(id)?'Loaded →':known?'Missing • locate →':'Link custom bank →')+'</small></button>'
     }).join('')||'<p class="muted">No external bank required</p>';
     q('dgBanks').querySelectorAll('button').forEach(b=>b.onclick=()=>openBank(b.dataset.bank));
   }
   const controls=galleryTab==='Bodies'?bodyRows.flatMap(n=>['amplitude','mechanical','direct','sympathy','damping','bandwidth','cutoff','pan'].map(k=>({id:n.id,key:k,label:fields[k].label,title:k==='amplitude'?n.title:''}))):g.controls;
   q('dgParams').innerHTML=controls.map(c=>{
     const initial=g.future?.5:g.nodes.find(n=>n.id===c.id).params[c.key];
     const spec=g.future?range(c.label,.5):c.key==='bank'?{type:'text',name:c.label,initial}:{...fields[c.key],name:c.label,type:'range',initial};
     return (c.title?'<h3>'+escape(c.title)+'</h3>':'')+param(key(g,c.id,c.key),spec);
   }).join('');
   summary();
   bind(q('dgParams'),g,summary);
   q('dgSearch').oninput=e=>{galleryQuery=e.target.value;scroll=0;list()};
   q('dgFilter').onchange=e=>{galleryFilter=e.target.value;scroll=0;list()};
   function preview(value){S.audition=value;if(value)sound(true);refresh();draw()}
   q('dgAudition').onclick=()=>preview(S.audition===g.name?'':g.name);
   if(q('dgStop'))q('dgStop').onclick=()=>preview('');
   const use=name=>{S.audition='';change({active:name,previous:S.active});refresh();draw()};
   q('dgActivate').onclick=()=>use(g.name);
   q('dgReturn').onclick=()=>use(S.previous);
   q('dgStudio').onclick=()=>{S.edit=g.name;go('studio')};
   q('dgBack').onclick=()=>go('cockpit');
   if(galleryTab==='Bodies'&&g===names[0]){const right=document.getElementById('dm-triad/e3-bayan1-right/amplitude');if(right&&jump){right.scrollIntoView({block:'center'});right.focus();jump=false}}
   q('dgMain').onclick=()=>{galleryTab='Macros';draw()};
   if(q('dgBodies'))q('dgBodies').onclick=()=>{galleryTab='Bodies';draw()};
   q('dgMix').onclick=()=>{if(!fixture(g))S.edit=g.name;mixQuery='';mixGroup=bodyRows.length?bodies[bodyRows[0].params.body][0]:'Output & levels';go('mixer')};
   q('dgReset').onclick=()=>{
     change({dirty:S.dirty.filter(name=>name!==g.name),params:Object.fromEntries(Object.entries(S.params).filter(([id])=>!id.startsWith(g.id+'/')))});
     toast('Draft cleared • Undo to recover');draw();
   };
 };
})();
