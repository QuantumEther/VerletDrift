/* APEX segmented voice announcer — original recordings, non-destructive DSP. */
window.ApexRadio = function({ensure, context, master, state, limit, dock, readSetting}) {
 const by=id=>document.getElementById(id), bank={}, buffers=new Map();
 const names=['shestj','semj','vosemj','devjatj','desjatj'];
 const presets={clean:[70,10500,0,0,0,0],metro:[380,2450,17,.017,.62,11],aviation:[520,2150,13,.025,.035,6],wired:[180,3400,8,.009,.16,4]};
 const panel=document.createElement('details');panel.id='radioPanel';panel.style.cssText='padding:12px;border:1px solid #405362;border-radius:8px;background:#101923;color:#dbe9f5;max-width:720px';
 panel.innerHTML=`<summary>Radiophonic announcements · Речевой информатор</summary><p>Segmented Russian speech • independent radio channel • adjustable pauses</p><label><input id="radEnabled" type="checkbox"> Automatic announcements</label> <label><input id="radClean" type="checkbox"> Dry bypass</label><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px" id="radControls"></div><p><label>Load original voice MP3s <input id="radFiles" type="file" accept=".mp3,audio/mpeg" multiple></label></p><p><button id="radReady">Система готова</button> <button id="radStart">Запуск</button> <button id="radWarn">Внимание / RPM</button> <button id="radCaution">Осторожно</button> <button id="radFull">Full phrase</button> <button id="radFaultTest">Test analog faults</button> <button id="radStop">Stop speech</button></p><p id="radStatus" role="status">Standby</p>`;
 const launch=document.createElement('button');launch.type='button';launch.textContent='Radiophonic alerts';dock.append(launch);panel.style.cssText+=';position:fixed;z-index:10007;top:8vh;right:12px;width:min(720px,calc(100vw - 24px));max-height:80vh;overflow:auto;display:none';document.body.append(panel);launch.onclick=()=>{panel.style.display=panel.style.display==='none'?'block':'none';panel.open=true};
 const ctl=by('radControls');ctl.innerHTML='<label>Channel <select id="radProfile"><option value="metro">Metro PA</option><option value="aviation">Aviation intercom</option><option value="wired">Wired radio</option><option value="clean">Clean</option></select></label><label>Channel gate <select id="radGate"><option value="continuous">Continuous</option><option value="switched">Per word</option></select></label>';
 const ranges=[['radGap','Word pause (ms)',0,600,10,160],['radPhrase','Attention pause (ms)',0,1500,25,400],['radJitter','Timing variation (ms)',0,100,5,10],['radSpeed','Playback rate',.75,1.25,.01,.96],['radVol','Voice level',0,1,.01,.7],['radHP','High-pass (Hz)',60,800,10,380],['radLP','Low-pass (Hz)',1100,11000,50,2450],['radDrive','Amplifier drive (dB)',0,32,.5,17],['radNoise','Noise',0,.10,.001,.017],['radRoom','Speaker reflections',0,1,.01,.62],['radHorn','Horn resonance (dB)',0,18,.5,11],['radClick','Relay click',0,.16,.002,.036],['radHum','Mains buzz',0,.08,.002,0],['radWow','Tape flutter (ms)',0,3,.1,0],['radFaultRate','Contact faults per second',0,4,.1,0],['radFaultDepth','Fault depth',0,1,.05,.7],['radFaultTime','Fault length (ms)',15,350,5,85],['radCabinTrim','Dispatcher trim (dB)',-24,6,1,-7],['radThreshold','Warning threshold (RPM)',6000,10000,100,9000],['radNumber','Test RPM (thousands)',6,10,1,9]];
 for(const [id,label,min,max,step,value] of ranges){const l=document.createElement('label');l.textContent=label+' ';const o=document.createElement('output');o.value=value;const i=document.createElement('input');Object.assign(i,{id,type:'range',min,max,step,value});i.style.width='100%';i.oninput=()=>o.value=i.value;l.append(o,i);ctl.append(l)}
 const val=id=>readSetting?.(id)??Number(by(id).value), status=s=>by('radStatus').textContent=s;
 by('radProfile').onchange=()=>presets[by('radProfile').value].forEach((v,i)=>{const el=by(['radHP','radLP','radDrive','radNoise','radRoom','radHorn'][i]);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))});
 ctl.addEventListener('input',()=>active?.updateChannel());
 by('radClean').onchange=()=>active?.updateChannel();
 const required=[...names,"tysjach","vnimanie","prevyshenie_dopustimoj_chistoty_vraschenija","oborotov_v_minutu","sistema","gotova","k_rabote","zapusk","ostorozhno","sistema_gotova_k_rabote"];
 by("radFiles").onchange=async e=>{stop();for(const f of e.target.files){const k=f.name.replace(/\.mp3$/i,"");if(required.includes(k)){bank[k]=await f.arrayBuffer();buffers.delete(k)}}status("Loaded "+required.filter(k=>bank[k]).length+"/"+required.length+" clips")};
 let active=null, generation=0, previous=null, warned=false, pending=false, queuedReady=false, aboveSince=null, cooldown=0;
 let lastPlayback=null;
 function playbackObservation(){
   const observation=active?.observation;
   if(observation&&context()?.currentTime>=observation.start)lastPlayback=observation;
   return lastPlayback;
 }
 function stop(){playbackObservation();generation++;pending=false;queuedReady=false;if(active){const a=active;active=null;for(const n of a.sources)try{n.stop()}catch{};for(const n of a.nodes)try{n.disconnect()}catch{};}status('Standby')}
 async function clip(key,ac){if(buffers.has(key))return buffers.get(key);if(!bank[key])throw Error('Missing clip: '+key);const b=await ac.decodeAudioData(bank[key].slice(0));const x=b.getChannelData(0);let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v));let a=0,z=x.length-1;const threshold=Math.max(.002,peak*.018);while(a<z&&Math.abs(x[a])<threshold)a++;while(z>a&&Math.abs(x[z])<threshold)z--;a=Math.max(0,a-Math.round(b.sampleRate*.045));z=Math.min(x.length,z+Math.round(b.sampleRate*.065));const trimmed={buffer:b,offset:a/b.sampleRate,duration:Math.max(.02,(z-a)/b.sampleRate),gain:Math.min(3,.55/Math.max(.01,peak))};buffers.set(key,trimmed);return trimmed}
 function rpmWords(n){return ['vnimanie','prevyshenie_dopustimoj_chistoty_vraschenija',names[Math.max(0,Math.min(4,n-6))],'tysjach','oborotov_v_minutu']}
 async function play(words,label,priority=1,demoFaults=false){if((active||pending)&&priority<2)return;stop();const token=generation;pending=true;status('Loading '+label);try{await ensure();const ac=context();const clips=await Promise.all(words.map(k=>clip(k,ac)));if(token!==generation)return;pending=false;
 const nodes = [], sources = [];
 const add = node => (nodes.push(node), node);
 const source = node => (sources.push(node), add(node));
 const input = add(ac.createGain()), dryBus = add(ac.createGain()), wetBus = add(ac.createGain());
 const effects = add(ac.createGain()), noiseLevel = add(ac.createGain()), clickLevel = add(ac.createGain());
 const gain = () => add(ac.createGain());
 const filter = (type, hz, q) => {
   const node = add(ac.createBiquadFilter());
   node.type = type;
   node.frequency.value = hz;
   node.Q.value = q;
   return node;
 };
 const hp = filter('highpass', 380, .707), lp = filter('lowpass', 2400, .707);
 const edge = filter('lowpass', 2400, .707), horn = filter('peaking', 1430, 1.8);
 const body = filter('peaking', 680, 1.25), pre = gain(), direct = gain(), clipped = gain();
 const shaper = add(ac.createWaveShaper()), compressor = add(ac.createDynamicsCompressor());
 shaper.curve = Float32Array.from({length:4097}, (_,i) => Math.tanh(i/2048-1)/Math.tanh(1));
 shaper.oversample = '2x';
 const out = gain(), line = gain(), room = gain();
 input.connect(dryBus).connect(out);
 const transport=add(ac.createDelay(.03)), faultGain=gain(), wowDepth=gain();
 const wow=source(ac.createOscillator()), hum=source(ac.createOscillator()), humLevel=gain();
 const crackle=source(ac.createBufferSource()), crackleEnvelope=gain(), crackleLevel=gain();
 const noiseBuffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
 const noiseData=noiseBuffer.getChannelData(0);
 for(let i=0;i<noiseData.length;i++)noiseData[i]=Math.random()*2-1;
 crackle.buffer=noiseBuffer;crackle.loop=true;crackleEnvelope.gain.value=0;
 const staticBand=filter('bandpass',1600,.8);
 crackle.connect(staticBand).connect(crackleEnvelope).connect(crackleLevel).connect(line);
 transport.delayTime.value=.006;
 wow.frequency.value=4.4;wow.connect(wowDepth).connect(transport.delayTime);
 hum.type='triangle';hum.frequency.value=100;
 hum.connect(humLevel).connect(wetBus);
 input.connect(transport).connect(faultGain).connect(line);
 noiseLevel.connect(effects);
 clickLevel.connect(effects);
 effects.connect(line);
 line.connect(hp).connect(body).connect(horn).connect(pre).connect(shaper).connect(clipped);
 horn.connect(direct);
 direct.connect(lp);
 clipped.connect(lp);
 lp.connect(edge).connect(compressor).connect(wetBus);
 for (const [seconds, level] of [[.033,.5],[.079,.34],[.139,.21]]){
   const delay = add(ac.createDelay(.2)), tap = gain();
   delay.delayTime.value = seconds;
   tap.gain.value = level;
   compressor.connect(delay).connect(tap).connect(room);
 }
 room.connect(wetBus);
 wetBus.connect(out);
 out.connect(master());
 function updateChannel() {
   const set = (p,v) => p.setTargetAtTime(v,ac.currentTime,.009);
   const bypass = by('radClean').checked || by('radProfile').value==='clean';
   const drive = val('radDrive'), resonance = val('radHorn');
   set(hp.frequency,val('radHP'));
   set(lp.frequency,val('radLP'));
   set(edge.frequency,val('radLP'));
   set(horn.gain,resonance);
   set(body.gain,resonance*.45);
   set(pre.gain,Math.pow(10,drive/20));
   set(direct.gain,drive===0?1:0);
   set(clipped.gain,drive===0?0:.72);
   set(compressor.threshold,-16-resonance*.5);
   set(compressor.ratio,3+resonance*.5);
   set(compressor.attack,.003);
   set(compressor.release,.10);
   set(room.gain,val('radRoom'));
   set(noiseLevel.gain,val('radNoise'));
   set(clickLevel.gain,val('radClick'));
   set(dryBus.gain,bypass?1:0);
   set(wetBus.gain,bypass?0:1);
   set(out.gain,val('radVol')*.65*10**(val('radCabinTrim')/20));
   set(humLevel.gain,(demoFaults?Math.max(.014,val('radHum')):val('radHum')));
   set(wowDepth.gain,(demoFaults?Math.max(.9,val('radWow')):val('radWow'))/1000);
   set(crackleLevel.gain,(demoFaults?Math.max(.55,val('radFaultDepth')):val('radFaultDepth'))*.12);
 }
 updateChannel();
 const start=ac.currentTime+.06,rate=val('radSpeed');let t=start;const spans=[];clips.forEach((c,i)=>{const s=source(ac.createBufferSource()),g=add(ac.createGain());s.buffer=c.buffer;s.playbackRate.value=rate;s.connect(g).connect(input);const d=c.duration/rate,f=Math.min(.008,d/3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(c.gain,t+f);g.gain.setValueAtTime(c.gain,t+d-f);g.gain.linearRampToValueAtTime(0,t+d);s.start(t,c.offset,c.duration);spans.push([t,t+d]);t+=d+Math.max(0,((words[i]==='vnimanie'?val('radPhrase'):val('radGap'))+(Math.random()*2-1)*val('radJitter'))/1000)});
 const end=spans.at(-1)[1];
 wow.start(start);hum.start(start);crackle.start(start);
 for(const oscillator of [wow,hum,crackle])oscillator.stop(end+.025);
 // Schedule non-overlapping contact interruptions inside spoken clips.
 const faultRate=demoFaults?Math.max(2,val('radFaultRate')):val('radFaultRate');
 const faultDepth=demoFaults?Math.max(.7,val('radFaultDepth')):val('radFaultDepth');
 const faultLength=val('radFaultTime')/1000;
 if(faultRate>0&&faultDepth>0){
   for(const [a,b] of spans){
     for(let at=a+(demoFaults?.22:.25+Math.random()/faultRate);at+faultLength+.012<b;at+=faultLength+.13+Math.random()/faultRate){
       faultGain.gain.setValueAtTime(1,at);
       faultGain.gain.linearRampToValueAtTime(1-faultDepth,at+.006);
       faultGain.gain.setValueAtTime(1-faultDepth,at+faultLength);
       faultGain.gain.linearRampToValueAtTime(1,at+faultLength+.012);
       crackleEnvelope.gain.setValueAtTime(0,at);
       crackleEnvelope.gain.linearRampToValueAtTime(.75,at+.003);
       crackleEnvelope.gain.exponentialRampToValueAtTime(.0001,at+.021);
     }
   }
 }
 {const noise=source(ac.createBufferSource()),ng=add(ac.createGain()),nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;noise.buffer=nb;noise.loop=true;noise.connect(ng).connect(noiseLevel);const level=1,gates=by('radGate').value==='switched'?spans:[[start,end]];ng.gain.value=0;for(const [a,b] of gates){ng.gain.setValueAtTime(0,a);ng.gain.linearRampToValueAtTime(level,a+.008);ng.gain.setValueAtTime(level,b-.008);ng.gain.linearRampToValueAtTime(0,b);const click=source(ac.createBufferSource()),cg=add(ac.createGain()),cb=ac.createBuffer(1,Math.ceil(ac.sampleRate*.018),ac.sampleRate),cx=cb.getChannelData(0);for(let j=0;j<cx.length;j++)cx[j]=(Math.random()*2-1)*Math.exp(-j/(ac.sampleRate*.003));click.buffer=cb;cg.gain.value=1;click.connect(cg).connect(clickLevel);click.start(a)}noise.start(start);noise.stop(end+.01)}
 active={nodes,sources,updateChannel,observation:{rate,start,label,time:performance.now()+(start-ac.currentTime)*1000}};status('Playing: '+label);setTimeout(()=>{if(token===generation){const ready=queuedReady;stop();if(ready&&by("radEnabled").checked&&state().mode==="running")play(["sistema","gotova","k_rabote"],"Ready")}},Math.ceil((end-ac.currentTime+.3)*1000));
 }catch(e){if(token===generation){stop();status('Radio error: '+e.message)}}}
 by('radReady').onclick=()=>play(['sistema','gotova','k_rabote'],'Система… готова… к работе',2);by('radStart').onclick=()=>play(['zapusk'],'Запуск',2);by('radWarn').onclick=()=>play(rpmWords(Math.round(val('radNumber'))),'RPM warning',2);by('radCaution').onclick=()=>play(['ostorozhno'],'Осторожно',2);by('radFull').onclick=()=>play(['sistema_gotova_k_rabote'],'Full phrase',2);by('radStop').onclick=stop;by('radFaultTest').onclick=()=>play(['sistema_gotova_k_rabote'],'Analog fault test',2,true);
 return {playbackObservation,refreshChannel:()=>active?.updateChannel(),tick(){
   const s=state(),mode=s.mode,threshold=val('radThreshold'),now=context()?.currentTime??0;
   if(!by('radEnabled').checked||!required.every(k=>bank[k])){previous=mode;warned=false;aboveSince=null;cooldown=0;return}
   if(previous!==mode){
     if(mode==='cranking')play(['zapusk'],'Запуск');
     if(mode==='running'){if(active||pending)queuedReady=true;else play(['sistema','gotova','k_rabote'],'Ready')}
     previous=mode;
   }
   if(mode!=='running'||s.rpm<threshold-350){warned=false;aboveSince=null;}
   if(mode!=='running'||s.rpm<threshold||warned){aboveSince=null;return}
   aboveSince??=now;
   if(!active&&!pending&&now>=cooldown&&now-aboveSince>=.38){
     warned=true;cooldown=now+7;
     // Use the general phrase when the sampled number cannot represent actual RPM.
     const bucket=Math.round(s.rpm/1000);
     const words=Math.abs(s.rpm-bucket*1000)<=150&&bucket>=6&&bucket<=10
       ?rpmWords(bucket):['vnimanie','prevyshenie_dopustimoj_chistoty_vraschenija'];
     play(words,'RPM warning');
   }
 },stop};
};
