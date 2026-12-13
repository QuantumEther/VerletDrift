'use strict';
const {s}=sim;
const by=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const main=document.querySelector('main');
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on));
function text(id,value){
  const element=by(id);
  if(element && element.textContent!==String(value))element.textContent=value;
}
function list(rows){
  return '<dl>'+rows.map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
}
function button(parent,label,action){
  const el=document.createElement('button');
  el.textContent=label;
  el.onclick=action;
  by(parent).append(el);
  return el;
}
let view='drive',scanned=false,ready=false,failed=false,retained=false;
function library(){
  const files=[
    ['Engine · required',failed?'base-cut.wav':'base.wav',failed?'Recognized · failed':'Decoded',ready?'base.wav':'—'],
    ['Left manual','source.mp3','Decoded','source.mp3'],
    ['Right manual','instrument.json','Recognized · decoded','Reed bank'],
    ['Road · optional','—','Missing','—'],
    ['Score · optional','default.mid','Parsed','default.mid']
  ];
  by('assets').innerHTML=files.map(([name,file,result,active])=>'<tr><td>'+name+'</td><td>'+(scanned?file:'—')+'</td><td class="'+(scanned&&/failed|Missing/.test(result)?'issue':'')+'">'+(scanned?result:'Awaiting folder')+'</td><td>'+(scanned?active:'—')+'</td></tr>').join('');
  text('scanstate',failed?ready?'Decode failed · previous engine retained':'Engine WAV truncated · try valid copy':scanned?retained?'Previous engine retained':'Fixture files recognized':'No recordings selected');
  text('ready',ready?'Engine ready':'Base WAV required');
  text('working','Patch · '+s.active);
  by('retain').hidden=!failed||!ready;
  by('repair').disabled=!failed;
  by('scan').disabled=s.running;
  by('start').disabled=!ready||s.running;
  by('quick').hidden=ready;
  text('start',s.running?'Engine running':'Start engine →');
}
by('scan').onclick=()=>{scanned=failed=true;library()};
by('repair').onclick=by('retain').onclick=e=>{
  retained=e.target.id==='retain';
  ready=true;failed=false;library();
};
by('configuration').onchange=e=>{
  s.preset=e.target.value;
  s.key=({Default:100,Touring:25,'Hill climb':55})[s.preset];
  by('key').value=s.key;
  text('setting','Key throttle '+s.key+'%');
  text('preset',s.preset);
};
by('session').onclick=()=>{library();by('library').showModal()};
by('close').onclick=()=>by('library').close();
by('start').onclick=by('quick').onclick=()=>{
  ready=scanned=true;failed=false;sim.power(true);by('library').close();show('drive');
};
by('engine').onclick=()=>ready?sim.power(!s.running):by('session').click();
by('audio').onclick=()=>{sim.listen(!s.audio);text('audio',s.audio?'Sound on':'Sound off');pressed(by('audio'),s.audio)};
function show(next){
  view=next;
  main.classList.remove('large');
  text('expand','Expand waterfall');
  for(const panel of all('article'))panel.hidden=panel.id!==view;
  for(const el of all('[data-view]'))pressed(el,el.dataset.view===view);
  if(view==='lab'&&main.classList.contains('fold'))by('collapse').click();
}
for(const el of all('[data-view],[data-go]'))el.onclick=()=>show(el.dataset.view||el.dataset.go);
by('expand').onclick=()=>{
  if(main.classList.contains('fold'))by('collapse').click();
  text('expand',main.classList.toggle('large')?'Show diagnostics':'Expand waterfall');
};
for(const name of ['Mix','Engine','Bayan','Reeds']){
  button('sources',name,()=>{s.source=name;monitor()});
}
function monitor(){
  const folded=main.classList.contains('fold');
  for(const el of all('#sources button'))pressed(el,el.textContent===s.source);
  text('status',(s.frozen?'Frozen':'Live')+(folded?' · capture continues':''));
  text('freeze',s.frozen?'Resume':'Freeze');
  text('collapse',folded?'Restore ↓':'Collapse ↑');
  by('mark').disabled=s.frozen;
  by('acquisition').innerHTML=list([['View',s.frozen?'Frozen':'Live'],['Source',s.source],['Frequency','25–'+s.range+' Hz'],['Buffer','8 s · 25 Hz'],['Window',s.seconds+' s']]);
}
by('freeze').onclick=()=>{sim.freeze(!s.frozen);monitor()};
by('collapse').onclick=()=>{
  main.classList.remove('large');text('expand','Expand waterfall');
  main.classList.toggle('fold');monitor();
};
for(const key of ['range','seconds','key'])by(key).onchange=e=>{s[key]=Number(e.target.value);e.target.blur();monitor()};
for(const select of all('select'))select.addEventListener('change',()=>select.blur());
const gears=['R','N','1','2','3','4','5','6'];
gears.forEach((g,i)=>{
  const el=button('gears',g,()=>sim.shift(i-1));
  if(!i)el.title='Reverse';
  if(i===1)el.dataset.essential='neutral';
});
const pedals={throttle:'Throttle · W / D · drag',clutch:'Clutch · A',brake:'Brake · S'};
for(const [key,name] of Object.entries(pedals)){
  const el=button('pedals','',null);
  el.dataset.essential=key;
  el.innerHTML='<i></i><span>'+name+'<output id="'+key+'"></output></span>';
  const apply=e=>{
    const rect=el.getBoundingClientRect();
    sim.pedal(key,key==='throttle'?Math.round(100*(e.clientX-rect.x)/rect.width):100);
  };
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);apply(e)};
  el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))apply(e)};
  el.onlostpointercapture=()=>sim.pedal(key,0);
  el.onkeydown=e=>{if(['Space','Enter'].includes(e.code))sim.pedal(key,key==='throttle'?s.key:100)};
  el.onkeyup=e=>{if(['Space','Enter'].includes(e.code))sim.pedal(key,0)};
  el.onblur=()=>sim.pedal(key,0);
}
const names={bayan:'Primary Bayan',master:'Master',reeds:'Right-hand reeds',patchGain:'Patch output',x:'Across · left to right',y:'Depth · front to rear'};
const edits=[];
function remember(keys){
  edits.push(Object.fromEntries(keys.map(key=>[key,s[key]])));
  if(edits.length>64)edits.shift();
  by('undo').disabled=false;
}
by('undo').onclick=()=>{
  Object.assign(s,edits.pop());
  by('undo').disabled=!edits.length;refresh();
};
function set(values){
  remember(Object.keys(values));Object.assign(s,values);refresh();
}
for(const [id,keys] of Object.entries({fast:['bayan','master'],host:['bayan','reeds'],returns:['patchGain','master'],near:['bayan','reeds'],axes:['x','y']})){
  for(const key of keys){
    const row=document.createElement('label');
    row.className='fader';
    if(id==='fast')row.dataset.essential=key;
    row.innerHTML=names[key]+'<output></output><input type="range" min="0" max="100" step="1" data-knob="'+key+'">';
    const fader=row.querySelector('input');
    let editing=false;
    fader.oninput=()=>{
      if(!editing)remember([key]);
      editing=true;s[key]=fader.valueAsNumber;refresh();
    };
    fader.onchange=()=>editing=false;
    by(id).append(row);
  }
}
function refresh(){
  for(const el of all('[data-knob]')){
    const value=s[el.dataset.knob];
    el.value=value;el.previousElementSibling.textContent=value+'%';
  }
  text('position','Listener　'+s.x+' / '+s.y+'　→');
  by('head').style.left=s.x+'%';by('head').style.top=s.y+'%';
  by('ray').setAttribute('d','M24 22 L'+s.x+' '+s.y+' L80 30');
  compare();
}
function move(e){
  const r=by('plane').getBoundingClientRect();
  const limit=n=>Math.min(96,Math.max(4,Math.round(n*100)));
  s.x=limit((e.clientX-r.left)/r.width);s.y=limit((e.clientY-r.top)/r.height);refresh();
}
by('plane').onpointerdown=e=>{remember(['x','y']);by('plane').setPointerCapture(e.pointerId);move(e)};
by('plane').onpointermove=e=>{if(by('plane').hasPointerCapture(e.pointerId))move(e)};
by('driver').onclick=()=>set({x:40,y:65});
by('passenger').onclick=()=>set({x:73,y:65});
by('front').onclick=()=>set({x:50,y:18});
const moments=[];
let chosen,serial=0;
function compare(){
  const diff=['bayan','reeds','patchGain','master'].map(key=>{
    const change=chosen?s[key]-chosen.values[key]:0;
    return [names[key],chosen?(change>0?'+':'')+change+' pp':'—'];
  });
  by('diff').innerHTML=(chosen?'Mark '+chosen.number+' · '+chosen.patch:'Mark a moment to compare balances.')+list(diff);
}
function displayMarks(){
  by('takes').replaceChildren();
  for(let i=0;i<3;i++){
    const take=moments[i];
    if(!take){
      const empty=document.createElement('div');empty.textContent='—　Empty mark';by('takes').append(empty);continue;
    }
    const el=button('takes','',()=>{chosen=take;displayMarks();show('mix')});
    el.innerHTML='<span>'+take.number+' · '+take.rpm+' RPM<small>'+take.source+' · '+take.patch+'</small></span>';
    el.prepend(take.frame);pressed(el,chosen===take);
  }
  by('recall').disabled=!chosen;compare();
}
by('mark').onclick=()=>{
  if(main.classList.contains('fold'))return;
  const frame=document.createElement('canvas');
  frame.width=200;frame.height=90;
  frame.getContext('2d').drawImage(document.querySelector('[data-spectrum]'),0,0,200,90);
  const {master,bayan,reeds,patchGain,x,y}=s;
  chosen={values:{master,bayan,reeds,patchGain,x,y},rpm:s.rpm,source:s.source,patch:s.preview||s.active,number:++serial,frame};
  moments.unshift(chosen);moments.length=Math.min(3,moments.length);displayMarks();
};
by('recall').onclick=()=>set(chosen.values);
const patches={
  Foundry:['Traction rail','Engine partials follow the load through a resonant metal body.',['Engine','Rail','Return']],
  Vespers:['Bayan + bells','A reed layer excites bronze modes across a shared chamber.',['Reeds','Bell','Chamber']],
  Titan:['Three manuals','Three reed registers share a score and respond to engine speed.',['Manuals','Mixer','Output']]
};
for(const [name,[subtitle]] of Object.entries(patches)){
  const el=button('catalog',name,()=>{s.selected=name;updatePatch()});
  el.dataset.name=name;el.innerHTML+='<small>'+subtitle+'</small>';
}
for(const row of all('.actions')){
  row.innerHTML='<button>Audition</button><button>Cancel</button><button class="hot">Activate</button>';
  row.children[0].onclick=()=>{s.preview=s.selected;if(!s.audio)by('audio').click();updatePatch()};
  row.children[1].onclick=()=>{s.preview='';updatePatch()};
  row.children[2].onclick=()=>{s.active=s.selected;s.preview='';updatePatch()};
}
function updatePatch(){
  for(const el of all('#catalog button'))pressed(el,el.dataset.name===s.selected);
  text('active',s.active);text('preview',s.preview?'Audition · '+s.preview:'');
  text('candidate',s.selected);text('description',patches[s.selected][1]);
  text('graphname',s.selected+'　/　Cockpit control branch');
  text('working','Patch · '+s.active);
  by('chain').innerHTML=patches[s.selected][2].map(x=>'<span>'+x+'</span>').join('');
  by('routes').innerHTML=list([['Selected',s.selected],['Active',s.active],['Audition',s.preview||'—'],['Monitor',s.preview||s.active]]);
  for(const row of all('.actions')){
    row.children[0].disabled=s.preview===s.selected;
    row.children[1].disabled=!s.preview;
    row.children[2].disabled=s.active===s.selected&&!s.preview;
  }
}
function inspect(id){
  const [title,type,from,to]=[
    ['Engine RPM','Rotational speed','rpm','rpm'],
    ['Map Range','Intentional remap','rpm','ratio'],
    ['V7 harmony','Gain target','ratio','ratio'],
    ['Engine → Map','Raw RPM','rpm','rpm'],
    ['Map → Harmony','Raw ratio','ratio','ratio']
  ][id];
  by('inspector').innerHTML=list([['Selection',title],['Operation',type],['Source','<span id="from" data-value="'+from+'"></span>'],['Destination','<span id="to" data-value="'+to+'"></span>']])+'<p>Probe only · V7 enabled in model</p>';
  for(const el of all('[data-node]'))pressed(el,+el.dataset.node===id);
}
for(const el of all('[data-node]'))el.onclick=()=>inspect(+el.dataset.node);
by('metrics').innerHTML=list([['Input','<span id="liveRpm"></span>'],['Mapped','<span id="liveGain"></span>'],['Lower limit','930 RPM'],['Upper limit','6,500 RPM'],['Clamp','<span id="clip"></span>']]);
const rpmHistory=[];
function draw(){
  const el=by('chart');
  if(!el.clientWidth)return;
  if(el.width!==el.clientWidth)el.width=el.clientWidth;
  if(el.height!==el.clientHeight)el.height=el.clientHeight;
  const g=el.getContext('2d'),w=el.width,h=el.height;
  g.clearRect(0,0,w,h);g.font='12px monospace';g.fillStyle='#a5b5bc';g.strokeStyle='#34464b';
  for(let i=0;i<=8000;i+=2000){
    const y=h-14-(h-28)*i/8000;
    g.fillText(i,4,y+4);g.beginPath();g.moveTo(44,y);g.lineTo(w,y);g.stroke();
  }
  g.strokeStyle='#ffae73';g.lineWidth=2;g.beginPath();
  rpmHistory.forEach((v,i)=>g.lineTo(w-(rpmHistory.length-i-1)*(w-44)/200,h-14-v*(h-28)/8000));g.stroke();g.lineWidth=1;
}
let previousGear;
sim.tick=()=>{
  const rpm=s.rpm+' RPM',gear=gears[s.gear+1];
  text('rpm',rpm);text('gear',gear);text('summary',rpm+'　/　'+gear);
  text('run',s.running?'Running':'Off');
  text('engine',s.running?'Stop engine':'Start engine');
  if(previousGear!==gear){
    previousGear=gear;
    for(const el of all('#gears button'))pressed(el,el.textContent===gear);
  }
  for(const key of Object.keys(pedals)){
    text(key,s[key]+'%');by(key).parentNode.previousSibling.style.width=s[key]+'%';
  }
  rpmHistory.push(s.rpm);if(rpmHistory.length>200)rpmHistory.shift();
  if(view==='patch'||view==='lab'){
    const ratio=Math.max(0,Math.min(1,(s.rpm-930)/5570)).toFixed(3);
    text('input',rpm);text('output',ratio+' gain');
    for(const id of ['from','to'])text(id,by(id).dataset.value==='rpm'?rpm:ratio+' ratio');
    if(view==='lab'){
      text('liveRpm',rpm);text('liveGain',ratio+' ratio');text('clip',s.rpm>6500?'Upper':s.rpm<930?'Lower':'In range');draw();
    }
  }
};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||by('library').open||e.target.tagName==='SELECT')return;
  if(e.code==='KeyM')by('mark').click();
  if(e.code==='KeyF')by('freeze').click();
});
show('drive');displayMarks();updatePatch();inspect(0);refresh();monitor();sim.tick();
text('preset',s.preset);by('session').click();
