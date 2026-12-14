'use strict';
const dataset = window.auditRecon;
const byId = id => document.getElementById(id);
const select = byId('trial'), frame = byId('frame'), figure = byId('figure');
let selected = 'A', difference = false, playing = false, clock, sources=[], rails=[], version=0;
let startAt=0, duration=0, renderer=0, loading=false;
const entries = Object.entries(dataset.trials);
select.replaceChildren(...entries.map(([key, trial])=>new Option(trial.name,key)));
const current = () => dataset.trials[select.value];
const numbers = n => Number.isFinite(n) ? (n===0?'0':Math.abs(n)<1e-4?n.toExponential(3):Number(n.toFixed(6)).toString()) : '—';

function details(id, pairs) {
  byId(id).replaceChildren(...pairs.flatMap(([label,value])=>{
    const name=document.createElement('dt'), data=document.createElement('dd');
    name.textContent=label;
    data.textContent=value;
    return [name,data];
  }));
}

function draw(){
  const ctx=figure.getContext('2d'), pixel=Math.min(2,window.devicePixelRatio);
  const width=Math.round(figure.clientWidth*pixel),height=Math.round(figure.clientHeight*pixel);
  if (figure.width!==width || figure.height!==height) {figure.width=width;figure.height=height;}
  const currentTrial = current(), {original,reconstructed} = currentTrial;
  const delta = original.map((x,i)=>x-reconstructed[i]);
  const series = difference ? [[delta,'#ffb569']] : [[original,'#5be3da'],[reconstructed,'#ffb569']];
  const X = i => 50*pixel+(width-60*pixel)*i/(original.length-1);
  const values=series.flatMap(([data])=>data);
  const lo=Math.min(0,...values),hi=Math.max(lo+1e-15,...values)*1.04;
  const Y = n => height-23*pixel-(height-36*pixel)*(n-lo)/(hi-lo);
  ctx.clearRect(0,0,width,height);ctx.font=11*pixel+'px monospace';ctx.lineWidth=pixel;
  for(let row=0;row<5;row++){
    const n=lo+(hi-lo)*row/4, y=Y(n);
    ctx.strokeStyle='#253747';ctx.beginPath();ctx.moveTo(X(0),y);ctx.lineTo(X(original.length-1),y);ctx.stroke();
    ctx.fillStyle='#a3b6c4';ctx.fillText(n.toPrecision(2),2*pixel,y);
  }
  for(const [data,color] of series){
    ctx.strokeStyle=color;
    ctx.lineWidth=pixel*(color==='#ffb569'?1.2:2.6);
    ctx.beginPath();
    for(let i=0;i<data.length;i++){if(i)ctx.lineTo(X(i),Y(data[i]));else ctx.moveTo(X(i),Y(data[i]));}
    ctx.stroke();
  }
  const n=Number(frame.value);
  ctx.strokeStyle='#e4eff5';ctx.lineWidth=pixel;
  ctx.beginPath();ctx.moveTo(X(n),Y(lo));ctx.lineTo(X(n),Y(hi));ctx.stroke();
  byId('cursor').value=(n+1)+' / '+original.length;
  details('sample',[
    ['Original',numbers(original[n])],['Graph',numbers(reconstructed[n])],['Original − graph',numbers(delta[n])],
    ...Object.entries(currentTrial.input[n]).map(([k,v])=>[k,typeof v==='number'?numbers(v):String(v)])
  ]);
}

function svg(name,attrs,text) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  if(text)node.textContent=text;
  return node;
}
function drawGraph(trial) {
  const recipe = new Map(trial.nodes.map(x=>[x.id,x]));
  const ids = new Set([...recipe.keys(), ...trial.links.flatMap(l=>[l.source,l.target])]);
  const depths = new Map();
  function depth(id){
    if(!depths.has(id))depths.set(id,Math.max(0,...trial.links.filter(l=>l.target===id).map(l=>depth(l.source)+1)));
    return depths.get(id);
  }
  const rows = new Map(), points=new Map();
  for(const id of ids){
    const col=depth(id),row=rows.get(col)||0;
    rows.set(col,row+1);points.set(id,[col*178+12,row*58+9]);
  }
  const area = svg('svg',{width:rows.size*178,height:Math.max(...rows.values())*58+16,
    role:'img','aria-label':'Preset topology'});
  for(const l of trial.links){
    const [a,b]=points.get(l.source),[x,y]=points.get(l.target);
    area.append(svg('path',{d:'M '+(a+151)+' '+(b+20)+' C '+(a+174)+' '+(b+20)+' '+(x-22)+' '+(y+20)+' '+x+' '+(y+20),
      stroke:'#5ba4a7',fill:'none','stroke-opacity':.68}));
  }
  for(const [id,[x,y]] of points){
    const node=recipe.get(id);
    area.append(svg('rect',{x,y,width:151,height:40,rx:4,fill:'#141f2b',stroke:node?'#45596d':'#5be3da'}));
    area.append(svg('text',{x:x+7,y:y+15,fill:'#e4eff5','font-size':11,'font-family':'monospace'},id.replace(/^node-/,'')));
    area.append(svg('text',{x:x+7,y:y+31,fill:'#a3b6c4','font-size':10,'font-family':'monospace'},node?.kind||'host'));
  }
  byId('nodeView').replaceChildren(area);
  const table=document.createElement('table');
  const row=(cols,header=false)=>{const line=document.createElement('tr');for(const x of cols){const el=document.createElement(header?'th':'td');el.textContent=x;line.append(el);}return line;};
  table.append(row(['Source','Target','Input'],true));
  for(const l of trial.links)table.append(row([l.source,l.target,l.port]));
  byId('edgeTable').replaceChildren(table);
}

function stop() {
  if(!playing)return;
  cancelAnimationFrame(renderer);
  playing=false;
  for(const source of sources){try{source.stop();}catch{}source.disconnect();}
  for(const rail of rails)rail.disconnect();
  sources=[];rails=[];
  byId('run').textContent='Play A/B';
}
function invalidate() {
  version++;
  loading=false;
  stop();
}
function updateSwitch() {
  byId('listenA').setAttribute('aria-pressed',String(selected==='A'));
  byId('listenB').setAttribute('aria-pressed',String(selected==='B'));
  if (rails.length)for(const [i,gain] of rails.entries())gain.gain.setTargetAtTime(i===(selected==='A'?0:1)?.3:0,clock.currentTime,.008);
}
async function loadWav(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('Could not load the WAV');
  return clock.decodeAudioData(await response.arrayBuffer());
}
async function play() {
  if(playing||loading){invalidate();byId('run').textContent='Play A/B';return;}
  const {audioA,audioB,input}=current();
  if(!audioA||!audioB)return;
  if(!clock)clock=new AudioContext();
  await clock.resume();
  const token=++version;
  loading=true;
  byId('run').textContent='Cancel';
  try {
    const a=loadWav(audioA);
    const assets=await Promise.all([a,audioA===audioB?a:loadWav(audioB)]);
    if(token!==version)return;
    rails=assets.map(()=>clock.createGain());
    sources=assets.map((asset,i)=>{
      const source=clock.createBufferSource();source.buffer=asset;
      rails[i].gain.value=i===(selected==='A'?0:1)?.3:0;
      source.connect(rails[i]).connect(clock.destination);return source;
    });
    const times=[0];for(const sample of input)times.push(times.at(-1)+sample.dt);
    duration=Math.min(...assets.map(a=>a.duration));
    const offset=Math.min(duration-.001,times[Number(frame.value)]);
    startAt=clock.currentTime+.06;
    sources.forEach(source=>source.start(startAt,offset));
    playing=true;
    loading=false;
    byId('run').textContent='Stop';
    function tick(){
      if(!playing)return;
      const t=Math.max(0,clock.currentTime-startAt+offset);
      if(t>=duration){stop();return;}
      frame.value=Math.min(input.length-1,Math.max(0,times.findIndex(time=>time>t)-1));
      draw();
      renderer=requestAnimationFrame(tick);
    }
    renderer=requestAnimationFrame(tick);
  }catch(error){
    if(token!==version)return;
    loading=false;
    byId('run').textContent='Play A/B';
    byId('warning').textContent=error.message+' Open the extracted archive using a local server or download the WAV files.';
  }
}

function update(){
  invalidate();
  const trial=current(), bench=dataset.benchmark[select.value];
  byId('title').textContent=trial.name;
  byId('notes').textContent=trial.notes;
  byId('run').disabled=!trial.audioA;
  byId('run').textContent='Play A/B';
  for(const key of ['audioA','audioB']){
    byId(key).hidden=!trial[key];
    if(trial[key])byId(key).href=trial[key];
  }
  byId('patch').href=trial.preset;
  frame.max=trial.original.length-1;frame.value=0;
  details('stats',[
    ['Trace',trial.traceLabel],
    ['Native nodes / links',trial.logicNodes+' / '+trial.linkCount],
    ['Maximum control error',numbers(trial.maxError)],
    ['Empty / graph evaluation',numbers(bench.emptyUsPerEval)+' / '+numbers(bench.graphUsPerEval)+' μs'],
    ['PCM peak / RMS error',trial.pcm?numbers(trial.pcm.peak)+' / '+numbers(trial.pcm.rms):'—']
  ]);
  byId('warning').textContent=trial.pcm?.sharedFile?'Both browser renders are sample-identical. The player uses one downloadable WAV on both sides.':
    trial.audioA?'Controlled audio render of the indicated DSP path.':'This graph captured only the speed-and-throttle component. No PCM comparison for this trial.';
  const outcomes={
    labour:'Out-of-scope error with altered threshold and manual floor: '+numbers(trial.supplement.outOfScopeMaxError),
    limiter:'Firing events: '+trial.supplement.events+' · event parity: '+trial.supplement.eventParity+' · max redline checked: 6500 RPM',
    banks:'Maximum absolute weight error across all four banks: '+numbers(trial.supplement.allChannelsMaxError)+' · missing ×1.5 bank changes the result by '+numbers(trial.supplement.missingX1_5MaxError),
    coasting:'Speed-and-throttle-only reference error: '+numbers(trial.supplement.bareMaxError)
  };
  byId('supplement').textContent=outcomes[select.value];
  drawGraph(trial);draw();
}
select.oninput=update;
frame.oninput=()=>{stop();draw();};
byId('run').onclick=play;
byId('listenA').onclick=()=>{selected='A';updateSwitch();};
byId('listenB').onclick=()=>{selected='B';updateSwitch();};
byId('diff').onclick=e=>{difference=!difference;e.target.setAttribute('aria-pressed',String(difference));draw();};
new ResizeObserver(draw).observe(figure);
const requested=new URLSearchParams(location.search).get('trial');
if(requested&&dataset.trials[requested])select.value=requested;
update();
