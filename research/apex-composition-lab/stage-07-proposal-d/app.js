'use strict';
const $d=id=>document.getElementById(id),viewsD={cockpit:'Cockpit',library:'Sound Library',gallery:'Gallery',mixer:'Mixer',studio:'Patch Studio',analysis:'Analysis'};
const queryD=new URLSearchParams(location.search),caseD=/^[A-E]$/.test(queryD.get('session'))?queryD.get('session'):'B',instrumentD=apexGraphs.graphs[caseD==='C'?4:0].name;
window.S={session:caseD,view:'',active:caseD==='A'?'Recorded engine':instrumentD,edit:instrumentD,selected:caseD==='E'?'Resonant Glass · Bowed Array (future)':instrumentD,audition:'',master:70,bayan:caseD==='A'?0:35,mix:'driver',params:{},dirty:[],pin:'',running:false,ready:caseD!=='D',preset:'Performance',rpm:0,gear:0,throttle:0,clutch:0,brake:0,x:45,y:58,demand:55};
const pastD=[],futureD=[],heldD=new Set();
let audioD,oscD,busD,panD,toneD,reedD,enabledD=false,flashTimer,shutD=false,manualD=0,reviewD=null;
function toast(msg){$d('flash').textContent=msg;$d('flash').hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>$d('flash').hidden=true,2900)}
function change(key,value){
 const after=typeof key==='string'?{[key]:value}:key,keys=Object.keys(after),before=Object.fromEntries(keys.map(k=>[k,S[k]]));
 if(keys.every(k=>S[k]===after[k]))return;
 const prev=pastD.at(-1),now=performance.now(),drag=document.activeElement?.matches('input[type=range],#field')?document.activeElement:null;
 if(drag&&prev?.drag===drag&&now-prev.time<500&&Object.keys(prev.after).join()===keys.join()){prev.after=after;prev.time=now}
 else pastD.push({before,after,time:now,drag});
 if(pastD.length>60)pastD.shift();futureD.length=0;Object.assign(S,after);refresh()
}
function restoreD(from,to,side){const cmd=from.pop();if(!cmd)return;to.push(cmd);Object.assign(S,cmd[side]);if(!S.ready)S.running=false;go(S.view);toast('Session · '+Object.keys(cmd.after).join(' / '))}
function sound(temporary=false){
 if(!audioD){
 audioD=new AudioContext();busD=audioD.createGain();busD.gain.value=0;panD=audioD.createStereoPanner();busD.connect(panD).connect(audioD.destination);
 oscD=audioD.createOscillator();oscD.type='triangle';oscD.connect(busD);oscD.start();
 toneD=audioD.createOscillator();reedD=audioD.createGain();toneD.connect(reedD).connect(busD);toneD.start()
 }
 audioD.resume();if(!temporary)enabledD=true;refresh()
}
function tuneD(){
 if(!audioD)return;
 const t=audioD.currentTime,identity=S.audition||S.active,seed=[...identity].reduce((a,c)=>(a*31+c.charCodeAt(0))%541,0);
 busD.gain.setTargetAtTime((enabledD&&S.running||S.audition)?S.master*.00052*(S.mix==='comfort'?.72:1):0,t,.024);
 panD.pan.setTargetAtTime(S.x/50-1,t,.03);
 oscD.frequency.setTargetAtTime(S.audition?90+seed%154:30+S.rpm/28,t,.025);
 toneD.frequency.setTargetAtTime(105+seed*.5+S.rpm/36,t,.03);reedD.gain.setTargetAtTime(S.audition?.46:S.bayan*.008,t,.025)
}
function refresh(){
 $d('power').textContent=S.running?'Stop engine':S.ready?'Start engine':'Repair library';$d('power').className=S.running?'on':'primary';
 $d('presetD').textContent='Preset · '+S.preset;$d('identity').textContent=(S.audition?'Preview · '+S.audition+'   /   ':'')+'Active · '+S.active+(S.dirty.length?'   • Draft':'');
 $d('identity').title=$d('identity').textContent;$d('soundD').textContent=S.audition?'End preview':enabledD?'Sound on':'Sound off';$d('soundD').className=enabledD?'on':'';
 $d('pinLabel').textContent=S.pin?'Pin · '+S.pin:'';$d('undoD').disabled=!pastD.length;$d('redoD').disabled=!futureD.length;
 $d('undoD').title='Session undo · '+Object.keys(pastD.at(-1)?.after||{}).join(', ');$d('redoD').title='Redo session edit';
 if($d('pit')){
 $d('engineD').textContent=S.running?'Running':S.ready?'Engine ready':(S.assets?.trim?'Check trims':'Base missing');
 $d('engineD').style.color=S.ready?'var(--cyan)':'var(--amber)';
 for(const k of ['master','bayan']){$d(k+'D').value=S[k];$d(k+'V').value=Math.round(S[k])+'%'}
 $d('mixD').value=S.mix;$d('pointD').style.cssText='left:'+S.x+'%;top:'+S.y+'%';$d('xyD').textContent=Math.round(S.x)+' / '+Math.round(S.y)+' %';
 document.querySelectorAll('[data-gear-d]').forEach(b=>b.classList.toggle('on',+b.dataset.gearD===S.gear));
 document.querySelectorAll('[data-demand]').forEach(b=>b.classList.toggle('on',+b.dataset.demand===S.demand))
 }
 tuneD()
}
function toggleEngine(){if(window.libraryBusy?.())return toast('Wait for scanning to finish');if(!S.ready)return go('library');S.running=!S.running;refresh()}
function go(view){
 if(!Object.hasOwn(viewsD,view))view='cockpit';
 releaseD();S.view=view;document.querySelectorAll('#bar nav button').forEach(b=>b.classList.toggle('here',b.dataset.view===view));
 const el=$d('workspace');el.replaceChildren();el.scrollTop=0;el.scrollLeft=0;
 $d('hint').textContent=view==='cockpit'?'W throttle   ·   A clutch   ·   S brake   ·   1–6 / N   ·   ? help':'Edit mode · Driving keys parked';
 if(typeof window[view]==='function')window[view](el);refresh()
}
function cockpit(el){
 const slider=(k,l)=>'<label class="slider">'+l+'<input type="range" min="0" max="100" step="1" id="'+k+'D"><output id="'+k+'V">0%</output></label>';
 el.innerHTML=`<section id="pit"><section id="cluster" class="panel">
 <div class="row spread"><span class="eyebrow">01 &nbsp; Powertrain</span><b id="engineD"></b></div>
 <canvas id="dial" aria-label="Engine speed tachometer and selected gear"></canvas>
 <div id="gears">${[-1,0,1,2,3,4,5,6].map(g=>'<button data-gear-d="'+g+'">'+gearD(g)+'</button>').join('')}</div>
 <div class="row spread"><span class="muted">Keyboard throttle</span><div class="row">${[25,55,100].map(n=>'<button data-demand="'+n+'">'+n+'%</button>').join('')}</div></div>
 ${slider('throttle','Throttle · W')}
 <div class="row pedals"><button id="clutchD">Clutch · A</button><button id="brakeD">Brake · S</button><button disabled title="Proposed only">Handbrake¹</button></div>
 <div class="gains stack">${slider('bayan','Primary Bayan')}${slider('master','Master')}</div></section>
 <div id="toolsD" class="${shutD?'shut':''}"><section id="water" class="panel"><div class="row spread"><span class="eyebrow">02 &nbsp; Spectral history</span><div class="row"><button onclick="go('analysis')">Analyze →</button><button id="collapseD">${shutD?'Restore':'Collapse'}</button></div></div><div id="scopeBox" ${shutD?'hidden':''}></div></section>
 <div id="pitBottom"><section class="panel"><div class="row spread"><span class="eyebrow">03 &nbsp; Listener</span><output id="xyD"></output></div>
 <div id="field" tabindex="0" aria-label="Listener position, use arrow keys"><span style="left:5%;top:9%">L · reeds</span><span style="right:5%;top:9%">R · reeds</span><span style="bottom:6%;left:42%">Cabin</span><i id="pointD"></i></div>
 <div class="row spread"><select id="mixD" aria-label="Listening mix"><option value="driver">Driver seat</option><option value="comfort">Softer layers</option><option value="original">Original mix</option></select><button onclick="go('mixer')">Mixer →</button></div></section>
 <section class="panel"><div class="row spread"><span class="eyebrow">04 &nbsp; Signal detail</span><button onclick="go('studio')">Studio →</button></div><div id="dock"></div><small style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" id="editLabel"></small></section></div></div></section>`;
 $d('editLabel').textContent='Editing · '+S.edit;
 if(!shutD)window.scope?.($d('scopeBox'));window.graphDock?.($d('dock'));
 $d('collapseD').onclick=()=>{shutD=!shutD;go('cockpit')};
 for(const k of ['master','bayan'])$d(k+'D').oninput=e=>change(k,+e.target.value);
 $d('mixD').onchange=e=>{change('mix',e.target.value);e.target.blur()};
 for(const b of el.querySelectorAll('[data-gear-d]'))b.onclick=()=>shiftD(+b.dataset.gearD);
 for(const b of el.querySelectorAll('[data-demand]'))b.onclick=()=>change('demand',+b.dataset.demand);
 for(const [id,key] of [['clutchD','Clutch'],['brakeD','Brake']]){
 const b=$d(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);heldD.add(key)};b.onlostpointercapture=()=>heldD.delete(key)}
 $d('throttleD').oninput=e=>manualD=+e.target.value;$d('throttleD').onchange=e=>{manualD=0;e.target.blur()};
 const f=$d('field'),limit=x=>Math.round(Math.max(0,Math.min(100,x)));
 function pos(e){const r=f.getBoundingClientRect();change({x:limit((e.clientX-r.left)*100/r.width),y:limit((e.clientY-r.top)*100/r.height)})}
 f.onpointerdown=e=>{f.focus();f.setPointerCapture(e.pointerId);pos(e)};f.onpointermove=e=>{if(f.hasPointerCapture(e.pointerId))pos(e)};
 f.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();e.stopPropagation();change({x:limit(S.x+(e.key==='ArrowRight')-(e.key==='ArrowLeft')),y:limit(S.y+(e.key==='ArrowDown')-(e.key==='ArrowUp'))})}}
}
function gearD(n){return n<0?'R':n||'N'}
function shiftD(n){S.gear=Math.min(6,Math.max(-1,n));refresh()}
function dialD(){
 const c=$d('dial'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 if(c.width!==2*w||c.height!==2*h){c.width=2*w;c.height=2*h}
 const p=c.getContext('2d');p.setTransform(2,0,0,2,0,0);p.clearRect(0,0,w,h);
 const r=Math.min(w*.46,h*.625),a=n=>Math.PI*(.86+1.28*n/8000);
 p.translate(w/2,h*.51+r*.33);
 function arc(n,m,col,l){p.strokeStyle=col;p.lineWidth=l;p.beginPath();p.arc(0,0,r*.94,a(n),a(m));p.stroke()}
 arc(0,6500,'#2d424f',r*.045);arc(6500,8000,'#933e39',r*.045);arc(0,S.rpm,S.rpm>6500?'#ff8375':'#59d9ce',r*.045);
 p.textAlign='center';p.textBaseline='middle';
 function label(txt,x,y,size,color='#e7f2fc'){p.fillStyle=color;p.font='bold '+size+'px monospace';p.fillText(txt,x,y)}
 for(let i=0;i<=40;i++){
 const n=i*200,x=Math.cos(a(n)),y=Math.sin(a(n));p.strokeStyle=n>6500?'#ff8479':'#b0c5d1';p.lineWidth=i%5?1:2;p.beginPath();p.moveTo(x*r,y*r);p.lineTo(x*r*(i%5?.968:.89),y*r*(i%5?.968:.89));p.stroke();
 if(!(i%5))label(i/5,r*x*.79,r*y*.79,Math.max(11,r*.095))}
 p.save();p.rotate(a(S.rpm));p.fillStyle='#ffbb65';p.beginPath();p.moveTo(r*.52,-4);p.lineTo(r*.995,0);p.lineTo(r*.52,4);p.fill();p.restore();
 label(Math.round(S.rpm),0,-r*.15,r*.27);label('R P M',0,r*.035,Math.max(10,r*.074),'#9cb2c3');label(gearD(S.gear),0,r*.28,r*.24,'#ffbb65')
}
const keysD={KeyW:'rev',KeyD:'rev',Space:'rev',ArrowUp:'rev',KeyA:'clutch',KeyS:'brake',ArrowDown:'brake',KeyQ:'down',KeyE:'up',KeyN:'neutral',KeyR:'start'};
function releaseD(){heldD.clear();manualD=S.throttle=S.brake=S.clutch=0}
window.addEventListener('blur',releaseD);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseD()});
window.addEventListener('keyup',e=>heldD.delete(e.code));
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable=true]')||e.altKey)return;
 if(e.ctrlKey||e.metaKey){if(e.code==='KeyZ'){e.preventDefault();$d(e.shiftKey?'redoD':'undoD').click()}return}
 if(e.key==='?')return $d('helpD').click();
 if(S.view!=='cockpit'||e.shiftKey||e.code==='Space'&&e.target.closest('button,a'))return;
 const k=keysD[e.code],num=/^(Digit|Numpad)[1-7]$/.test(e.code);
 if(!k&&!num)return;e.preventDefault();if(e.repeat)return;heldD.add(e.code);
 if(num)shiftD(e.code.endsWith('7')?-1:+e.code.at(-1));
 if(k==='down'||k==='up')shiftD(Math.max(0,S.gear+(k==='up'?1:-1)));if(k==='neutral')shiftD(0);if(k==='start'&&!S.running)toggleEngine()
});
function modalD(name,html){
 releaseD();$d('modalName').textContent=name;$d('modalBody').innerHTML=html;$d('modalD').showModal()
}
$d('helpD').onclick=()=>modalD('Drive the study',`<p>Start engine, then switch Sound on for a quiet illustrative tone. The spectrum, assets, drive model and audio are simulated. No recordings are requested. Many detailed parameters store edits only.</p><p><b>In Cockpit</b> hold W, D, Up or Space to rev. Drag the throttle for partial demand. Use A for clutch, S or Down for brake, 1–6 for drive, 7 for reverse, N for neutral, Q/E to step and R to start. Fields and dialogs own focus. Space operates a focused button.</p><p>Drag the listener or use arrow keys. X controls pan. Y illustrates depth only. ¹ Handbrake is proposed only. Mark a moment, then open Analysis to compare settings. Choose a Gallery preview separately from your active patch.</p><p>Ctrl/Cmd Z undoes session edits, Shift redoes. Transport, monitoring and graph navigation are separate. Changing session or refreshing reloads fixtures and discards edits.</p><p>Find / Review shows feature IDs, implementation status and sources. A destination can be a design proposal only. The coverage explorer contains the full record.</p>`);
function revealD(f){
 if(!f)return;reviewD=f;if(f.view==='studio')window.revealStudio?.(f);if(f.view==='mixer')window.focusMix?.(f.id);if(f.view==='library')openBank(f.key);$d('reviewLine').textContent=f.id+' · '+f.name+' · '+f.status+' · '+f.source;$d('reviewLine').title=$d('reviewLine').textContent;
 const t=$d('dm-'+f.key)||$d(({vol:'masterD',ebLevel:'bayanD',cabinMix:'mixD'})[f.key]);if(t){t.scrollIntoView({block:'nearest'});t.focus()}
}
$d('reviewBtn').onclick=()=>{
 modalD('Feature finder · Reviewer',`<div class="row"><input type="search" id="findD" style="flex:1" placeholder="Search a control, ID or source"><button id="clearD">Exit review</button></div><p class="muted">Opening a destination preserves your session. Concept-only entries take you to the proposed workspace.</p><div id="matches"></div>`);
 $d('clearD').onclick=()=>{reviewD=null;$d('reviewLine').textContent='';$d('modalD').close()};
 const aliases={'studio-body-amplitude':'right-hand reed amplitude','param-highFile':'extended-RPM recordings','param-rbResonance':'independent resonance','op-101':'effective destination'};
 const normalize=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const input=$d('findD');input.focus();input.oninput=()=>{
 const el=$d('matches');el.replaceChildren();const q=normalize(input.value);
 for(const f of (window.features||[]).filter(f=>q?q.split(' ').every(w=>normalize([aliases[f.id],f.name,f.id,f.source,f.key,f.destination,f.relationship].join(' ')).includes(w)):f.view===S.view).sort((a,b)=>Number(!!q&&normalize(aliases[b.id]||'').includes(q))-Number(!!q&&normalize(aliases[a.id]||'').includes(q))).slice(0,80)){
 const b=document.createElement('button'),sub=document.createElement('small');b.textContent=f.name+' → '+f.destination;sub.textContent=[f.id,f.status,f.source].join(' · ');b.append(sub);el.append(b);
 b.onclick=()=>{$d('modalD').close();S.feature=f.id;go(f.view);revealD(f)}
 }if(!el.children.length)el.textContent='No matching controls.'
 };input.oninput()
};
for(const [k,v] of Object.entries(viewsD)){const b=document.createElement('button');b.textContent=v;b.dataset.view=k;b.onclick=()=>go(k);document.querySelector('#bar nav').append(b)}
$d('sessionD').value=caseD;$d('sessionD').onchange=e=>{
 const next=e.target.value;e.target.value=caseD;
 modalD('Load session '+next+'?',`<p>Reload the instrument and discard this session’s edits, marks and history?</p><button class="primary" id="loadD">Load session</button>`);$d('loadD').onclick=()=>location.href='app.html?session='+next
};
$d('power').onclick=()=>{toggleEngine();if(S.view==='library')go('library')};$d('presetD').onclick=()=>window.openBank('preset');
$d('soundD').onclick=()=>{if(S.audition){S.audition='';go(S.view)}else if(enabledD){enabledD=false;refresh()}else sound()};
$d('undoD').onclick=()=>restoreD(pastD,futureD,'before');$d('redoD').onclick=()=>restoreD(futureD,pastD,'after');
go(queryD.get('view')||({D:'library',E:'gallery'})[caseD]||'cockpit');
revealD(window.features?.find(f=>f.id===queryD.get('id')));
let lastD=performance.now();
setInterval(()=>{
 if(document.hidden)return;
 const now=performance.now(),dt=Math.min(.12,(now-lastD)/1000);lastD=now;
 S.throttle=Math.max(manualD,['KeyW','KeyD','ArrowUp','Space'].some(k=>heldD.has(k))?S.demand:0);
 S.brake=heldD.has('KeyS')||heldD.has('ArrowDown')||heldD.has('Brake')?100:0;S.clutch=heldD.has('KeyA')||heldD.has('Clutch')?100:0;
 const target=S.running?820+S.throttle*64*(S.gear&&!S.clutch?.81:1)*(S.brake?.25:1):0;
 S.rpm+=(target-S.rpm)*(1-Math.exp(-dt*5));if(S.rpm<1)S.rpm=0;
 const text=gearD(S.gear)+' · '+Math.round(S.rpm)+' RPM';if($d('driveLive').textContent!==text)$d('driveLive').textContent=text;
 if(S.view==='cockpit'){dialD();$d('throttleD').value=S.throttle;$d('throttleV').value=S.throttle+'%';for(const k of ['brake','clutch'])$d(k+'D').classList.toggle('on',!!S[k])}
 tuneD();window.acquire?.(now)
},40)
