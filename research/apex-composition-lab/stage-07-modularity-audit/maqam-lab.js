(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {normalInputs,drive,frame,choose,sampleRate} = ModalRenderer;
  const factoryGraph=ModalGraph.graphs.v7;
  let settings={...normalInputs}, graph=factoryGraph, side='reference';
  let audio, voices=[], bus, start=performance.now(), elapsed=0, listening=false;
  let points=[];
  const {modes,patterns}=ModalGraph;
  for(const [key,label] of modes)$('mode').add(new Option(label,key));
  for(const [key,label] of patterns)$('pattern').add(new Option(label,key));
  function resetClock(){start=performance.now();points=[];}
  function setMode(key) {
    const [,name,scale,chord,phrase]=modes.find(mode=>mode[0]===key);
    Object.assign(settings,{scale,phrase,cents:[...chord,-1200]});
    $('degrees').value=scale.join(', ');
    $('status').textContent=name+' · factory voicing';
    resetClock();
  }
  $('mode').onchange=e=>setMode(e.target.value);
  $('mode').value='rast';setMode('rast');
  $('apply').onclick=()=>{
    const raw=$('degrees').value.split(',').map(s=>s.trim());
    const scale=[...new Set(raw.map(Number))].sort((a,b)=>a-b);
    if(raw.some(v=>!v)||scale.some(v=>!Number.isFinite(v)||v<0||v>=1200)||scale[0]!==0||scale.length<2||scale.length>24){
      $('status').textContent='Enter 2–24 distinct cents values, starting at 0 after sorting.';
      return;
    }
    settings.scale=scale;
    settings.phrase=[...scale,1200,...scale.slice(1).reverse(),0];
    settings.cents=[0,scale[1],scale[Math.floor(scale.length/2)],scale.at(-1),-1200];
    $('status').textContent='Custom scale applied';resetClock();
  };
  for(const key of ['play','rootMode','pattern']){
    $(key).value=settings[key];
    $(key).onchange=e=>{settings[key]=e.target.value;resetClock();};
  }
  $('auto').onchange=resetClock;
  for(const b of document.querySelectorAll('button[data-side]'))b.onclick=()=>{
    side=b.dataset.side;
    document.querySelectorAll('[data-side]').forEach(button=>button.setAttribute('aria-pressed',button===b));
  };
  $('graphFile').onchange=async e=>{
    const file=e.target.files[0];
    if(!file) return;
    try {
      if(file.size>512000)throw Error('File exceeds the 512 kB research limit');
      const value=JSON.parse(await file.text());
      const candidate=value.graphs?.v7||value;
      const outcome=choose('graph',drive(0,settings),candidate);
      if(outcome.voices.length!==7||outcome.voices.some(v=>!Number.isFinite(v.gain)||!Number.isFinite(v.frequency)))throw Error('Seven numeric voice outputs required');
      graph=candidate;
      $('status').textContent='Research graph loaded';
    } catch(error) {$('status').textContent='Graph retained · '+error.message;}
  };
  $('reset').onclick=()=>{graph=factoryGraph;$('graphFile').value='';$('status').textContent='Factory research graph restored';};
  function stop() {
    if(!audio) return;
    for(const {oscillator,gain} of voices){oscillator.stop();oscillator.disconnect();gain.disconnect();}
    bus.disconnect();audio.close();audio=null;voices=[];listening=false;
    $('hear').textContent='Start sound';
  }
  $('hear').onclick=async ()=>{
    if(listening){stop();return;}
    try {
      audio=new AudioContext({sampleRate});
      bus=audio.createGain();bus.gain.value=.24;bus.connect(audio.destination);
      voices=Array.from({length:7},()=>{
        const oscillator=audio.createOscillator(),gain=audio.createGain();
        gain.gain.value=0;oscillator.frequency.value=220;oscillator.connect(gain).connect(bus);oscillator.start();
        return {oscillator,gain};
      });
      listening=true;await audio.resume();$('hear').textContent='Stop sound';
    } catch(error) {$('status').textContent=error.message;stop();}
  };
  window.addEventListener('pagehide',stop);
  const plot=$('plot'),ctx=plot.getContext('2d');
  function draw(){
    const w=plot.width=Math.max(10,plot.clientWidth),h=plot.height;
    const top=Math.max(...points.map(point=>Math.max(point.a,point.b)),2);
    const highErr=Math.max(...points.map(point=>point.err),1e-8);
    for(const [field,color] of [['a','#78ded4'],['b','#d5e5ec'],['err','#ffbc75']]){
      ctx.strokeStyle=color;ctx.lineWidth=field==='a'?4:1.5;ctx.beginPath();
      points.forEach((point,i)=>{
        const x=i/Math.max(1,points.length-1)*(w-16)+8;
        const y=field==='err'?h-14-45*point.err/highErr:132-106*point[field]/top;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      });
      ctx.stroke();
    }
    ctx.font='13px monospace';
    ctx.fillStyle='#bde8e6';ctx.fillText('Tonic Hz · A / B · '+top.toFixed(1)+' max',12,17);
    ctx.fillStyle='#ffbc75';ctx.fillText('Largest voice error · '+highErr.toExponential(1)+' cents scale',12,150);
  }
  function tick() {
    if(document.hidden)return;
    elapsed=(performance.now()-start)/1000;
    settings.tempo=Number($('tempo').value);
    const rpm=Number($('rpm').value);
    const input=$('auto').checked?drive(elapsed,settings):frame(elapsed,{...settings,rpm,throttle:(rpm-930)/5570});
    let a,b;
    try {a=choose('reference',input,graph);b=choose('graph',input,graph);}
    catch(error){$('status').textContent=error.message;stop();return;}
    const chosen=side==='reference'?a:b;
    if(listening)chosen.voices.forEach((p,i)=>{
      const {gain,oscillator}=voices[i],t=audio.currentTime;
      gain.gain.setTargetAtTime(Math.max(0,Math.min(1,p.gain)),t,.025);
      oscillator.frequency.setTargetAtTime(Math.max(18,Math.min(16000,p.frequency)),t,Math.max(.005,chosen.glideTau));
    });
    const diffs=a.voices.map((v,i)=>1200*Math.log2(b.voices[i].target/v.target));
    $('voiceRows').innerHTML=a.voices.map((v,i)=>'<tr><td>'+['Melody 1','Melody 2','Melody 3','Melody 4','Drone 1','Drone 2','Drone 3'][i]+'</td><td>'+v.target.toFixed(3)+'</td><td>'+b.voices[i].target.toFixed(3)+'</td><td>'+diffs[i].toExponential(2)+'</td><td>'+v.gain.toFixed(4)+'</td><td>'+b.voices[i].gain.toFixed(4)+'</td></tr>').join('');
    $('rpmRead').value=Math.round(input.rpm);
    $('tempoRead').value=settings.tempo.toFixed(1);
    $('transport').value=elapsed.toFixed(2)+' s · '+Math.round(input.rpm)+' RPM';
    points.push({a:a.rootHz,b:b.rootHz,err:Math.max(...diffs.map(Math.abs))});
    if(points.length>180)points.shift();draw();
  }
  setInterval(tick,40);tick();
})();
