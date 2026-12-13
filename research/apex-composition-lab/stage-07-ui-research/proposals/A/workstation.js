'use strict';
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const {s}=sim;
const print=(id,text)=>{if($(id).textContent!==String(text))$(id).textContent=text;};
let page='session', ready=false, loaded=false, failed=false, collapsed=false;
const instruments={
 Foundry:['Unified Bayan','Three manuals','Pedal weight, left-hand chords and a clear upper reed.','Engine RPM → Map Range → Primary Bayan'],
 Colossus:['Rail mechanism','Traction hull','Low rail tones rise into a brighter mechanical layer.','Engine RPM → Map Range → Rail level'],
 Sanctuary:['TITAN bells','Resonant towers','A paired bell and reed study with a broader tuned interval.','Engine RPM → Map Range → Bells level'],
 Undertow:['Acoustic field','Low register','A coupled reed and engine texture with a narrow interval.','Engine RPM → Map Range → Reed level']
};
const labels={bayan:'Primary Bayan',master:'Master',reeds:'Right-hand reeds',patchGain:'Patch output'};
const edits=[];
function setValues(row){
 Object.assign(s,row);
 for(const slider of all('[data-gain]')){
  slider.value=s[slider.dataset.gain];
  slider.previous=+slider.value;
  slider.parentNode.querySelector('output').textContent=slider.value+'%';
 }
 $('key').value=s.key+'%';
 $('preset').value=s.preset;
 print('presetName',s.preset);
 for(const el of all('[data-pos]'))el.value=s[el.dataset.pos];
 $('listener').style.left=s.x+'%';$('listener').style.top=s.y+'%';
 print('coord',s.x+' / '+s.y);
 print('position','Listener · X '+s.x+'%  /  Y '+s.y+'%');
 print('active',s.active);
 print('monitor',s.preview?'Preview · '+s.preview:'Monitoring active patch');
 $('monitor').classList.toggle('preview',!!s.preview);
 $('cancel').hidden=!s.preview;
 print('instrument',s.active+' · '+instruments[s.active][1]);
 $('undo').disabled=!edits.length;
}
function remember(keys,label){
 edits.push({values:Object.fromEntries(keys.map(k=>[k,s[k]])),label});
 if(edits.length>64)edits.shift();
 print('message',label);
}
function edit(row,label){remember(Object.keys(row),label);setValues(row)}
$('undo').onclick=()=>{
 const {values,label}=edits.pop();
 setValues(values);inspect();print('message','Undone · '+label);
};
function go(view){
 page=view;
 for(const el of all('.page'))el.hidden=el.id!==page;
 for(const el of all('nav button'))el.setAttribute('aria-current',el.dataset.go===page);
 $('spectral').hidden=page==='session';
 $('expand').hidden=page==='analysis';
 if(page==='analysis')collapsed=false;
 spectrum();inspect();
}
all('[data-go]').forEach(el=>el.onclick=()=>go(el.dataset.go));
$('sound').onclick=()=>{
 sim.listen(!s.audio);print('sound',s.audio?'Sound on':'Sound off');
 $('sound').setAttribute('aria-pressed',s.audio);
};
function recordings(){
 const record=(title,file,status,active,problem=false)=>'<div><b>'+title+'</b><span>'+file+'</span><output class="'+(problem?'warn':'')+'">'+status+'</output><span>'+active+'</span></div>';
 $('records').innerHTML=record('Base engine',failed?'Broken.wav':ready?'VW 1.0 L.wav':'—',failed?'Decode failed':ready?'Decoded':'Required',ready?'VW 1.0 L.wav':'None',!ready||failed)+
  record('Coasting',loaded?'Road.wav':'—',loaded?'Decoded':'Optional',loaded?'Road.wav':'None')+
  record('Gear mechanics','—',loaded?'Optional · missing':'Optional','None')+
  record('Bayan bank',loaded?'TITAN':'—',loaded?'18 decoded':'Optional',loaded?'TITAN':'None');
 print('issue',failed?(ready?'Replacement failed. Previous engine retained.':'Invalid engine file. Choose a valid recording.'):ready?'Stop the engine before replacing recordings.':'Load a simulated folder or choose a single recording.');
 print('libState',loaded?'Recognized · Demo library':'Local session');
 print('ready',ready?(s.running?'Engine running':'Ready to start'):'Base engine WAV required');
 $('power').disabled=!ready;
 $('load').disabled=$('replace').disabled=s.running;
 $('start').disabled=!ready;
 print('start',s.running?'Return to drive →':'Start & drive →');
 print('power',s.running?'Stop engine':'Start engine');
 print('state',s.running?'Running':'Off');
}
$('load').onclick=()=>{loaded=failed=true;recordings()};
$('replace').onclick=()=>{sim.release();$('picker').showModal()};
$('close').onclick=()=>$('picker').close();
$('good').onclick=()=>{failed=false;ready=true;$('picker').close();recordings()};
$('bad').onclick=()=>{failed=true;$('picker').close();recordings()};
$('power').onclick=()=>{sim.power(!s.running);recordings()};
$('start').onclick=()=>{if(!s.running)sim.power(true);recordings();go('cockpit')};
$('preset').onchange=e=>{
 const preset=e.target.value;
 const [x,y,key]={Default:[40,65,100],Touring:[30,60,55],Track:[50,40,100]}[preset];
 edit({preset,x,y,key},'Vehicle preset');
};
$('key').onchange=e=>edit({key:parseInt(e.target.value)},'Keyboard throttle');
all('select').forEach(el=>el.addEventListener('change',()=>el.blur()));
for(const gear of [-1,0,1,2,3,4,5,6]){
 const button=document.createElement('button');
 button.textContent=gear<0?'R':gear||'N';
 button.dataset.gear=gear;
 if(gear===0)button.dataset.essential='neutral';
 button.onclick=()=>sim.shift(gear);
 $('gears').append(button);
}
const gears=all('[data-gear]');
for(const [id,key] of [['throttle','W'],['clutch','A'],['brake','S']]){
 const el=document.createElement('button');
 el.innerHTML='<kbd>'+key+'</kbd>'+id[0].toUpperCase()+id.slice(1)+'<output id="'+id+'"></output>';
 el.dataset.essential=id;
 const press=e=>{
  const r=el.getBoundingClientRect();
  sim.pedal(id,id==='throttle'?Math.round(100*(e.clientX-r.left)/r.width):100);
 };
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);press(e)};
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))press(e)};
 el.onlostpointercapture=()=>sim.pedal(id,0);
 el.onkeydown=e=>{if(['Space','Enter'].includes(e.code))sim.pedal(id,id==='throttle'?s.key:100)};
 el.onkeyup=e=>{if(['Space','Enter'].includes(e.code))sim.pedal(id,0)};
 el.onblur=()=>sim.pedal(id,0);
 $('pedals').append(el);
}
function slider(container,key){
 const item=document.createElement('div'), label=document.createElement('label');
 label.className='slider';
 label.innerHTML='<output></output>'+labels[key]+'<input type="range" min="0" max="100" step="1" data-gain="'+key+'" aria-label="'+labels[key]+'">';
 const input=label.querySelector('input');
 if(container===key)input.dataset.essential=key;
 item.append(label);$(container).append(item);
}
slider('master','master');slider('bayan','bayan');
for(const key of ['bayan','reeds','patchGain'])slider('levels',key);
for(const key of Object.keys(labels))slider('faders',key);
slider('patchLevel','patchGain');
for(const el of all('[data-gain],[data-pos]')){
 const key=el.dataset.gain||el.dataset.pos;
 let moving=false;
 el.oninput=()=>{
  if(!moving)remember([key],labels[key]||'Listener');
  moving=true;
  setValues({[key]:+el.value});
 };
 el.onchange=el.onblur=()=>{moving=false};
}
const field=$('field');
function place(e){
 const r=field.getBoundingClientRect();
 const percent=v=>Math.min(100,Math.max(0,Math.round(v*100)));
 setValues({x:percent((e.clientX-r.left)/r.width),y:percent((e.clientY-r.top)/r.height)});
}
field.onpointerdown=e=>{
 field.setPointerCapture(e.pointerId);remember(['x','y'],'Listener');place(e);
};
field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))place(e)};
field.onkeydown=e=>{
 const delta={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];
 if(!delta)return;
 e.preventDefault();
 edit({x:Math.min(100,Math.max(0,s.x+delta[0])),y:Math.min(100,Math.max(0,s.y+delta[1]))},'Listener');
};
$('resetXY').onclick=()=>edit({x:50,y:50},'Listener');
function spectrum(){
 $('spectral').classList.toggle('fold',collapsed);
 document.querySelector('[data-spectrum]').hidden=collapsed;
 print('collapse',collapsed?'Restore waterfall':'Collapse');
 print('extent',s.seconds+' s · '+s.range/1000+' kHz');
 print('capture',s.frozen?'Frozen':collapsed?'Capturing':'Live');
 $('capture').classList.toggle('frozen',s.frozen);
 print('freeze',s.frozen?'Resume':'Freeze');
}
$('tap').onchange=e=>{s.source=e.target.value};
$('freeze').onclick=()=>{sim.freeze(!s.frozen);spectrum()};
$('collapse').onclick=()=>{collapsed=!collapsed;spectrum()};
for(const id of ['range','seconds'])$(id).onchange=e=>{s[id]=+e.target.value;spectrum()};
for(const [name,info] of Object.entries(instruments)){
 const btn=document.createElement('button');
 btn.innerHTML='<b>'+name+'</b><span>'+info[1]+'</span>';
 btn.dataset.name=name;btn.onclick=()=>{s.selected=name;inspect()};
 $('list').append(btn);
}
$('audition').onclick=()=>{
 setValues({preview:s.selected===s.preview?'':s.selected});
 if(s.preview&&!s.audio)$('sound').click();
 inspect();
};
$('cancel').onclick=()=>{setValues({preview:''});inspect()};
all('[data-activate]').forEach(el=>el.onclick=()=>{
 edit({active:s.selected},'Patch activation');setValues({preview:''});inspect();
});
let inspected='source';
function inspect(){
 const [family,title,description,route]=instruments[s.selected];
 print('family',family);print('candidate',s.selected+' · '+title);
 print('description',description);print('summary',route);
 all('[data-name]').forEach(el=>el.setAttribute('aria-selected',el.dataset.name===s.selected));
 print('audition',s.preview===s.selected?'End audition':'Audition');
 all('[data-activate]').forEach(el=>el.disabled=s.active===s.selected&&!s.preview);
 print('editing',s.selected+' · Patch Studio');
 print('scope',s.selected===s.active?'Active':s.selected===s.preview?'Preview':'Selected only');
 print('routeTitle','SIMULATED ROUTE · READ ONLY');
 document.querySelector('[data-node=target]').childNodes[1].nodeValue=route.split(' → ').at(-1);
 const [heading,text]={
  source:['Engine RPM','WIRE19 · rotational speed at the current simulation frame.'],
  wire:['RPM cable','WIRE19 → Map Range · exact RPM binding. No unit conversion.'],
  map:['Map Range','0–6,500 RPM → 0–100%. Higher inputs clamp at 100%.'],
  target:[route.split(' → ').at(-1),'Proposed gain target. The trace is isolated from live levels.']
 }[inspected];
 print('insTitle',heading);print('insText',text);
 for(const el of all('[data-node],#wire'))el.setAttribute('aria-selected',(el.dataset.node||'wire')===inspected);
}
for(const el of all('[data-node],#wire'))el.onclick=()=>{inspected=el.dataset.node||'wire';inspect()};
$('readings').innerHTML=['Source','Destination','Mapped target'].map((k,i)=>'<div>'+k+'<output id="trace'+i+'"></output></div>').join('');
let tachRadius=0,lastRPM=-1;
function tach(){
 const canvas=$('revMeter');
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(w*.49,h*.98);
 if(lastRPM===s.rpm&&r===tachRadius)return;
 lastRPM=s.rpm;tachRadius=r;
 if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}
 const g=canvas.getContext('2d');
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
 g.translate(w/2,h*.95);
 const angle=rpm=>Math.PI*(1+rpm/8000);
 function arc(a,b,radius,color,weight){
  g.beginPath();g.strokeStyle=color;g.lineWidth=weight;
  g.arc(0,0,radius,angle(a),angle(b));g.stroke();
 }
 arc(0,8000,r*.91,'#35424a',r*.045);
 arc(6500,8000,r*.91,'#b74536',r*.045);
 arc(0,s.rpm,r*.91,'#ff994b',r*.045);
 g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<=40;i++){
  const t=angle(i*200),x=r*Math.cos(t),y=r*Math.sin(t),major=i%5===0;
  g.fillStyle=g.strokeStyle=i>32?'#ff8b6a':'#d7e2e5';g.lineWidth=major?2:1;
  g.beginPath();g.moveTo(x*.865,y*.865);g.lineTo(x*(major?.76:.82),y*(major?.76:.82));g.stroke();
  g.font='600 '+Math.max(12,r*.096)+'px monospace';
  if(major)g.fillText(i/5,x*.65,Math.min(-8,y*.65));
 }

 g.rotate(angle(s.rpm));
 g.fillStyle='#ff994b';g.beginPath();g.moveTo(.4*r,-4);g.lineTo(.9*r,0);g.lineTo(.4*r,4);g.fill();
 g.rotate(-angle(s.rpm));g.fillStyle='#a7b6c4';g.font='12px monospace';g.fillText('× 1000',0,-r*.22);
 g.fillStyle='#ffae63';g.beginPath();g.arc(0,0,4,0,Math.PI*2);g.fill();
}
sim.tick=()=>{
 tach();
 print('rpm',s.rpm);print('gear',s.gear===-1?'R':s.gear||'N');
 for(const el of gears){
  const pressed=String(+el.dataset.gear===s.gear);
  if(el.getAttribute('aria-pressed')!==pressed)el.setAttribute('aria-pressed',pressed);
  if(el.disabled===s.running)el.disabled=!s.running;
 }
 for(const id of ['throttle','clutch','brake']){
  const val=Math.round(s[id])+'%';
  if($(id).textContent!==val){print(id,val);$(id).parentNode.style.setProperty('--amount',val)}
 }
 if(page==='studio'){
  const level=Math.min(100,Math.round(s.rpm/65))+'%';
  for(const key of ['source','trace0','trace1'])print(key,s.rpm+' RPM');
  for(const key of ['mapped','target','trace2'])print(key,level);
 }
 if(page==='analysis')print('order',(s.rpm/60).toFixed(1)+' Hz');
};
setValues({});recordings();go(page);sim.tick();
