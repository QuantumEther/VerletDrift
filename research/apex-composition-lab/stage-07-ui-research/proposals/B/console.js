'use strict';
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const s=sim.s;
const put=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t};
const fmt=v=>Math.round(v).toLocaleString('en-US');
const note=t=>put('message',t);
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on));
const edits=[];
const gains={bayan:'Primary Bayan',master:'Master',reeds:'Right-hand reeds',patchGain:'Patch amplitude',limit:'Map ceiling'};
const presets={'Default':[35,70,48,65],'Reed study':[55,60,78,40],'Open road':[24,73,25,72]};
const instruments=[
  ['Foundry','Engine · bronze','Mechanical overtones reinforce the motor as RPM rises.'],
  ['Titan','Bayan · paired reeds','Layered reeds and a resonant body add weight to the left manual.'],
  ['Campanile','Bell · tower','Higher partials over a steady engine fundamental.']
];
let loaded=false,ready=false,coast=false,broken=false;
let tool='mix',node='source',expanded=false,collapsed=false;
s.limit=82;
function save(name,keys){
  edits.push({name,values:Object.fromEntries(keys.map(k=>[k,s[k]]))});
  if(edits.length>64)edits.shift();
  $('undo').disabled=false;
  $('undo').title='Undo '+name;
}
$('undo').onclick=()=>{
  const edit=edits.pop();
  if(!edit)return;
  Object.assign(s,edit.values);
  $('undo').disabled=!edits.length;
  $('undo').title=edits.length?'Undo '+edits.at(-1).name:'';
  sync();note('Restored '+edit.name);
};
function levels(){
  [s.bayan,s.master,s.reeds,s.patchGain]=presets[s.preset];
}
$('preset').onchange=e=>{
  save('mix preset',['preset','bayan','master','reeds','patchGain']);
  s.preset=e.target.value;levels();sync();
};
$('resetMix').onclick=()=>{
  save('previous levels',['bayan','master','reeds','patchGain']);levels();sync();
};
function library(){
  put('folder',loaded?'APEX demo · folder recognized':'Load the demo folder to check required and optional files.');
  put('base',ready?'base.wav · decoded · active':loaded?'base.wav missing · replace to start':'Awaiting folder');
  put('bank',broken?'broken.wav · failed decode. titan.wav still active':loaded?'titan.wav · decoded · active':'Awaiting folder');
  put('road',coast?'coast.wav · decoded · active':loaded?'coast.wav missing · optional':'Awaiting folder');
  put('ready',ready?s.running?'Engine running':'Ready to start':'Base engine required');
  put('start',s.running?'Resume cockpit':'Start engine');
  put('replace',broken?'Dismiss failure':'Try broken file');
  $('base').classList.toggle('warn',loaded&&!ready);
  $('bank').classList.toggle('warn',broken);
  $('load').disabled=loaded;
  $('repair').disabled=ready||!loaded;
  $('coast').disabled=coast||!loaded;
  $('replace').disabled=!loaded;
  $('start').disabled=!ready;
  put('working','Active patch · '+s.active);
  put('session',ready?'base.wav / '+s.preset:'No engine loaded');
}
$('library').onclick=()=>{sim.release();library();$('setup').showModal()};
$('close').onclick=()=>$('setup').close();
$('load').onclick=()=>{loaded=true;library()};
$('repair').onclick=()=>{ready=true;library()};
$('coast').onclick=()=>{coast=true;library()};
$('replace').onclick=()=>{broken=!broken;library()};
$('start').onclick=()=>{
  if(!s.running)sim.power(true);
  $('setup').close();$('power').focus();sync();
};
$('power').onclick=()=>{if(!ready)return $('library').click();sim.power(!s.running);sync()};
$('sound').onclick=()=>{sim.listen(!s.audio);sync()};
$('key').onchange=e=>{s.key=+e.target.value};
$('source').onchange=e=>{s.source=e.target.value};
$('region').onchange=e=>{s.range=+e.target.value};
$('time').onchange=e=>{s.seconds=+e.target.value};
all('select').forEach(el=>el.addEventListener('change',()=>el.blur()));
$('freeze').onclick=()=>{sim.freeze(!s.frozen);layout()};
$('collapse').onclick=()=>{collapsed=!collapsed;layout()};
$('expand').onclick=()=>{if(collapsed){collapsed=false;expanded=false}else expanded=!expanded;layout()};
$('detail').onclick=()=>{collapsed=expanded=false;layout();$('source').focus()};
function layout(){
  $('bench').className=collapsed?'collapsed':expanded?'enlarged':'';
  put('expand',collapsed?'Split view':expanded?'Reduce tool':'Expand tool');
  put('collapse',collapsed?'Restore':'Collapse');
  $('collapse').setAttribute('aria-expanded',!collapsed);
  pressed($('freeze'),s.frozen);
  put('freeze',s.frozen?'Go live':'Freeze');
  put('monitoring',s.frozen?'Frozen':collapsed?'Capturing':'Live');
}
all('[data-tool]').forEach(button=>button.onclick=()=>{
  tool=button.dataset.tool;
  all('[data-tool]').forEach(b=>{pressed(b,b===button);$(b.dataset.tool).hidden=b!==button});
  if(tool==='mix'&&expanded){expanded=false;layout()}
  sync();
});
all('[data-gear]').forEach(button=>button.onclick=()=>sim.shift(+button.dataset.gear));
for(const [id,key,label] of [['throttle','W','Throttle'],['clutch','A','Clutch'],['brake','S','Brake']]){
  const button=document.createElement('button');
  button.id=id;button.dataset.essential=id;
  button.innerHTML='<kbd>'+key+'</kbd>'+label+'<span class="track"><i style="width:0"></i></span><output>0%</output>';
  const move=e=>sim.pedal(id,id==='throttle'?100*(e.clientX-button.getBoundingClientRect().left)/button.clientWidth:100);
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);move(e)};
  button.onpointermove=e=>{if(button.hasPointerCapture(e.pointerId))move(e)};
  button.onlostpointercapture=button.onblur=()=>sim.pedal(id,0);
  button.onkeydown=e=>{if([' ','Enter'].includes(e.key))sim.pedal(id,100)};
  button.onkeyup=e=>{if([' ','Enter'].includes(e.key))sim.pedal(id,0)};
  $('pedals').append(button);
}
for(const [id,label] of Object.entries(gains)){
  const row=document.createElement('label');
  row.className='gain';
  row.innerHTML=label+'<input type="range" min="0" max="100" id="'+id+'"><output></output>';
  const input=row.querySelector('input'),pinned=id==='bayan'||id==='master';
  if(pinned)input.dataset.essential=id;
  let editing=false;
  input.oninput=()=>{
    if(!editing)save(label,[id]);
    editing=true;s[id]=input.valueAsNumber;readGains();
  };
  input.onchange=input.onblur=()=>{editing=false};
  $(pinned?'pins':id==='limit'?'mapping':'mixer').append(row);
}
function readGains(){
  for(const id of Object.keys(gains)){
    $(id).value=s[id];$(id).style.setProperty('--p',s[id]+'%');
    $(id).nextElementSibling.textContent=s[id]+'%';
  }
}
function listener(x,y){
  s.x=Math.max(0,Math.min(100,Math.round(x)));s.y=Math.max(0,Math.min(100,Math.round(y)));
  $('dot').style.left=s.x+'%';$('dot').style.top=s.y+'%';put('coords','X '+s.x+'% / Y '+s.y+'%');
}
function place(e){
  const r=$('field').getBoundingClientRect();listener((e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height);
}
$('field').onpointerdown=e=>{save('listener',['x','y']);$('field').setPointerCapture(e.pointerId);place(e)};
$('field').onpointermove=e=>{if($('field').hasPointerCapture(e.pointerId))place(e)};
$('field').onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();if(!e.repeat)save('listener',['x','y']);
  listener(s.x+2*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),s.y+2*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
};
all('[data-seat]').forEach(button=>button.onclick=()=>{
  save('listener',['x','y']);listener(...button.dataset.seat.split(',').map(Number));
});
instruments.forEach(([name,type],index)=>{
  const button=document.createElement('button');
  button.innerHTML='<canvas aria-hidden="true" width="216" height="72"></canvas><span><b>'+name+'</b><span>'+type+'</span></span>';
  const g=button.querySelector('canvas').getContext('2d');
  for(let i=0;i<42;i++){
    const v=Math.sin(i*Math.PI/42),h=1+31*Math.abs(Math.sin(i*(index+1)*.39))*[v,1-v*.85,Math.exp(-i*.044)][index];
    g.fillStyle=['#86cce3','#fbaa78','#a49ee6'][index];g.fillRect(i*5,36-h,3,2*h);
  }
  button.onclick=()=>{s.selected=name;sync()};
  $('catalog').append(button);
});
$('preview').onclick=$('hear').onclick=()=>{s.preview=s.preview===s.selected?'':s.selected;if(s.preview&&!s.audio)sim.listen(true);sync()};
$('cancel').onclick=()=>{s.preview='';sync()};
$('openPatch').onclick=()=>document.querySelector('[data-tool=studio]').click();
$('applyGallery').onclick=$('activate').onclick=()=>{
  save('active patch',['active']);s.active=s.selected;s.preview='';sync();note('Activated '+s.active);
};
all('[data-node]').forEach(button=>button.onclick=()=>{
  node=button.dataset.node;all('[data-node]').forEach(b=>pressed(b,b===button));updateGraph();
});
$('trace').onclick=()=>{$('openPatch').click();document.querySelector('[data-node=link]').click()};
function sync(){
  library();layout();readGains();listener(s.x,s.y);$('preset').value=s.preset;
  put('status',s.running?'Running':ready?'Ready':'Standby');
  put('power',s.running?'Stop engine':ready?'Start engine':'Prepare engine');
  $('power').classList.toggle('hot',!s.running);
  for(const el of all('[data-gear],#pedals button'))el.disabled=!s.running;
  put('sound',s.audio?'Sound on':'Sound off');pressed($('sound'),s.audio);
  put('active','Active · '+s.active);
  $('cancel').hidden=!s.preview;put('cancel','Preview · '+s.preview+' ×');
  $('cancel').title='Stop audition and return to '+s.active;
  put('choice',s.selected);
  put('description',instruments.find(v=>v[0]===s.selected)[2]);
  all('#catalog button').forEach((b,i)=>pressed(b,instruments[i][0]===s.selected));
  for(const id of ['preview','hear'])put(id,s.preview===s.selected?'End audition':'Audition');
  $('applyGallery').disabled=$('activate').disabled=s.active===s.selected&&!s.preview;
  put('editing','Inspect · '+s.selected+' / WIRE19');
  updateGraph();
}
function updateGraph(){
  const raw=fmt(s.rpm)+' RPM',mapped=Math.min(1,s.rpm/6500)*s.limit;
  const gain=mapped.toFixed(1)+'%';
  put('rpmNode',raw);put('mapped',gain);
  const info={
    source:['Engine speed',raw+' · WIRE19 telemetry'],
    link:['Engine RPM → Map input',raw+' → '+raw+' · exact match'],
    map:['Map Range','0–6,500 RPM → 0–'+s.limit+'% · clamped'],
    mapped:['Map output → V7 gain',gain+' → '+gain+' · direct ratio'],
    target:['V7 engine bus','Base 100% · driven '+gain]
  };
  put('object',info[node][0]);put('read',info[node][1]);
}
function metric(id,labels){
  labels.forEach((label,i)=>{
    const row=document.createElement('div');row.className='metric';row.innerHTML=label+'<output id="'+id+i+'"></output>';$(id).append(row);
  });
}
metric('traces',['Engine speed','Map output','Over ceiling','Destination']);
metric('analysis',['Source','History','Log band','Fixture rate']);
function dial(){
  const c=$('dial'),w=c.clientWidth,h=c.clientHeight;
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const g=c.getContext('2d'),r=Math.min(w*.445,h*.61),y=h*.085+r;
  g.clearRect(0,0,w,h);g.save();g.translate(w/2,y);
  const angle=value=>Math.PI*(.86+value/8000*1.28);
  function arc(radius,a,b,width,color){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.arc(0,0,radius,angle(a),angle(b));g.stroke();
  }
  arc(r,0,8000,r*.045,'#384850');arc(r,6500,8000,r*.045,'#b14b42');
  arc(r,0,s.rpm,r*.045,'#ffa568');arc(r*.94,0,8000,1,'#506670');
  g.textAlign='center';g.textBaseline='middle';g.font='600 '+Math.max(14,.114*r)+'px monospace';
  for(let i=0;i<=80;i++){
    const a=angle(i*100),x=Math.cos(a),y=Math.sin(a),len=i%10===0?.81:i%5===0?.854:.89;
    g.strokeStyle=i>=65?'#ff8b79':'#adc3cd';g.lineWidth=i%10===0?2.3:1;
    g.beginPath();g.moveTo(x*r*.94,y*r*.94);g.lineTo(x*r*len,y*r*len);g.stroke();
    if(i%10===0){g.fillStyle=g.strokeStyle;g.fillText(i/10,x*r*.705,y*r*.705)}
  }
  g.fillStyle='#b8c5cc';g.font=Math.max(12,r*.078)+'px monospace';g.fillText('× 1000',0,-r*.42);
  g.rotate(angle(s.rpm));g.fillStyle='#ffa568';g.beginPath();g.moveTo(-.12*r,-3);g.lineTo(.9*r,0);g.lineTo(-.12*r,3);g.fill();
  g.beginPath();g.arc(0,0,.074*r,0,Math.PI*2);g.fill();
  g.fillStyle='#12191d';g.beginPath();g.arc(0,0,.038*r,0,Math.PI*2);g.fill();g.restore();
}
let lastGear;
sim.tick=()=>{
  dial();put('rpm',fmt(s.rpm));put('gear',s.gear===-1?'R':s.gear||'N');
  if(lastGear!==s.gear){
    all('[data-gear]').forEach(button=>pressed(button,+button.dataset.gear===s.gear));lastGear=s.gear;
  }
  for(const id of ['throttle','brake','clutch']){
    const value=Math.round(s[id])+'%';
    if($(id).lastElementChild.textContent!==value){
      $(id).lastElementChild.textContent=value;$(id).querySelector('i').style.width=value;
    }
  }
  if(tool==='studio')updateGraph();
  if(tool==='diagnostics'){
    [fmt(s.rpm)+' RPM',(Math.min(s.rpm/6500,1)*s.limit).toFixed(1)+'%',s.rpm>6500?'Yes · clamped':'No','V7 engine bus'].forEach((t,i)=>put('traces'+i,t));
    [s.source,s.seconds+' s · '+(s.frozen?'frozen':'live'),'25–'+fmt(s.range)+' Hz','25 Hz'].forEach((t,i)=>put('analysis'+i,t));
  }
};
document.querySelector('[data-tool=mix]').click();document.querySelector('[data-node=source]').click();
sim.tick();$('library').click();
