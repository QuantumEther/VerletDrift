/* Instrumented source oracle. No production initializer, decoder or graph runtime is loaded.
   Functions between markers are extracted from Stage 07 by maqam-build.cjs. */
((root) => {
  'use strict';
  const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
  function capture() {
    const elements = new Map();
    const $ = id => {
      if (!elements.has(id)) elements.set(id,{});
      return elements.get(id);
    };
    const value = (id,x) => { $(id).value = x; };
    const checked = (id,x) => { $(id).checked = x; };
    const wireRead = id => Number($(id).value);
    const eb7V = key => wireRead('eb7'+key);
    const audioParam = () => ({value:0,setTargetAtTime(v,now,tau) {Object.assign(this,{target:v,tau,now});}});
    const EB = {bank:[],bus:{},quant:null};
    const EB2 = {root:null,last:0,holding:false,voices:[{},{},{},{}],bus:{gain:audioParam()},send:{gain:audioParam()},wet:{gain:audioParam()}};
    const EB7 = {
      last:0,clock:0,epoch:0,active:true,root:0,bank:EB.bank,
      v:Array.from({length:7}, () => ({
        out:{gain:audioParam(),connect(){},disconnect(){}},
        osc:Array.from({length:3}, () => ({frequency:audioParam(),setPeriodicWave(){}})),
        g:Array.from({length:4}, () => ({gain:audioParam()}))
      })),
      inspect:{getFloatFrequencyData(){}},data:[],inspectId:-1,profiles:[]
    };
    const EB8 = {epoch:null,pattern:'steady'};
    const STATE = {};
    const AC = {currentTime:0,sampleRate:48000};
    const eb6ById = new Map([['modal-rast',true]]);
    let model, clutch, idle, REDLINE;
    const eb7Mode = () => model;
    const eb7Mixer = () => {};
    const eb7Init = () => {};
    const eb7Bank = () => {};
    const eb7Release = () => {};
    const eb7Sample = () => false;
    const eb2Init = () => {};
    const eb2Clear = () => {EB2.root=null;EB2.holding=false;};
    const eb2Voice = (slot,f,gain) => { Object.assign(slot,{frequency:f,gain});return gain>=.003; };
    const ebNote = () => '';
    // Extracted legacy functions, including control computation in the original update functions.
    function eb2Root(){
 const shared=eb7Shared();if(shared)return shared;
 let f=STATE.rpm*Number($('ebCyl').value)/120*Number($('ebRatio').value);
 if($('ebFold').checked){while(f<196)f*=2;while(f>=392)f/=2;}
 if($('ebMode').value==='notes'&&EB.quant!==null)f=440*2**((EB.quant-69)/12);
 return f*2**(wireRead('ebDetune')/1200);
}
function eb2Update(ts){
 if(ts-EB2.last<20)return;const dt=EB2.last?Math.min(.1,(ts-EB2.last)/1000):.02;EB2.last=ts;
 const on=$('eb2On').checked,room=$('eb2Room').checked;
 if(!AC||!EB.bus||!EB.bank.length)return;
 const now=AC.currentTime,live=STATE.mode==='running'&&STATE.rpm>0&&$('ebEnabled').checked;
 if(!EB2.bus&&!on&&!room)return;
 eb2Init();
 if(EB2.bank!==EB.bank){eb2Clear(now,true);EB2.bank=EB.bank;}
 EB2.send.gain.setTargetAtTime(live&&room?wireRead('eb2Wet'):0,now,.04);
 EB2.wet.gain.setTargetAtTime(room?1:0,now,.04);
 if(!live||!on){EB2.bus.gain.setTargetAtTime(0,now,.035);eb2Clear(now);$('eb2Count').textContent='0';$('eb2State').textContent=room?'REVERB ONLY':'REFERENCE';for(let i=0;i<4;i++)$('eb2VoiceHz'+i).textContent='—';return;}
 const target=eb2Root();if(!(target>0))return;
 const suspended=$('eb2Cadence').checked&&(STATE.shifting||clutch>.45);
 const prior=EB2.root;
 if(eb7Shared()||prior===null)EB2.root=target;
 else if(!suspended){
  const delta=Math.log2(target/prior);
  // Octave-fold jumps are register changes, not an unintended octave glide.
  if(!EB2.holding&&Math.abs(delta)>.75)EB2.root=target;
  else EB2.root=prior*2**(delta*(1-Math.exp(-dt/Math.max(.025,wireRead('eb2Resolve')/3000))));
 }
 EB2.holding=suspended;
 const throttle=clamp(STATE.throttle,0,1),r=clamp((STATE.rpm-idle)/Math.max(1,REDLINE-idle),0,1);
 const dyn=$('eb2Registers').checked,spread=$('eb6Exact').checked&&eb6ById.has($('eb2Preset').value)?0:wireRead('eb2Spread')*($('eb2Converge').checked?1-throttle:1);
 const weights=[1,.35+.65*r,.2+.8*r,clamp((r-.15)/.65,0,1)];
 const expression=$('ebPressure').checked?.24+.76*Math.sqrt(throttle):1;
 // L1-normalized voice amplitudes cap extra coherent sum at 65% of V1, before wet send.
 const raw=EB2.voices.map((_,i)=>$('eb2VoiceOn'+i).checked?wireRead('eb2VoiceGain'+i)*(dyn?weights[i]:1):0);
 const norm=Math.max(1,raw.reduce((a,b)=>a+b,0));let count=0;
 EB2.bus.gain.setTargetAtTime(wireRead('ebLevel')*expression*wireRead('eb2Level')*.65,now,.04);
 for(let i=0;i<4;i++){
  const ratio=Number($('eb2VoiceRatio'+i).value),offset=[-1,-.45,.45,1][i]*spread;
  const f=EB2.root*ratio*2**(offset/1200);
  if(eb2Voice(EB2.voices[i],f,raw[i]/norm,now)){count++;$('eb2VoiceHz'+i).textContent=ebNote(f)+' '+f.toFixed(1)+' Hz';}else $('eb2VoiceHz'+i).textContent='—';
 }
 $('eb2Count').textContent=String(count);
 $('eb2State').textContent=suspended?'SUSPENDED':Math.abs(Math.log2(target/EB2.root))*1200>12?'RESOLVING':'COUPLED';
}
function eb7Ratio(c){return 2**(c/1200);}
function eb7Snap(c,d){let best=0,dist=Infinity,b=Math.floor(c/1200);for(let o=b-1;o<=b+1;o++)for(const v of d){let p=o*1200+v,q=Math.abs(p-c);if(q<dist){dist=q;best=p;}}return best;}
function eb7RootTarget(rpm,cyl,ratio,fixed,mode,d,reg){const raw=Math.max(10,rpm*cyl*ratio/120);return (mode==='fixed'?fixed:mode==='quant'?fixed*eb7Ratio(eb7Snap(1200*Math.log2(raw/fixed),d)):raw)*2**reg;}
function eb7Notes(mode,d,phrase,t,tempo,spread,rpm,i,c){
 if(i===4)return c[4];if(mode==='chord')return c[i];
 if(mode==='rpm')return i===0?d[Math.floor(clamp((rpm-930)/5570,0,.999999)*d.length)]:null;
 const path=mode==='scale'?[...d,1200,...d.slice(1).reverse(),0]:phrase;
 if(mode!=='ensemble'&&i>0)return null;
 return path[Math.floor(Math.max(0,t-(mode==='ensemble'?i*spread/1000:0))*tempo)%path.length];
}
function eb7Shared(){return $('eb7On').checked&&$('eb7Sync').checked&&EB7.active&&EB7.root>0?EB7.root:null;}
function eb7Update(ts){
 if(ts-EB7.last<20)return;const dt=EB7.last?Math.min(.1,(ts-EB7.last)/1000):.02;EB7.last=ts;if(!AC)return;eb7Mixer();
 if(!$('eb7On').checked){if(EB7.active){for(const v of EB7.v){v.out.gain.setTargetAtTime(0,AC.currentTime,.025);eb7Release(v,AC.currentTime);}EB7.active=false;}$('eb7Status').textContent='V6 REFERENCE';return;}
 try{
 eb7Init();if(EB.bank.length&&EB7.bank!==EB.bank)eb7Bank();EB7.active=true;EB7.clock+=dt;
 const m=eb7Mode(),play=$('eb7Play').value,kind=$('eb7Timbre').value,now=AC.currentTime,running=STATE.mode==='running'&&STATE.rpm>0,rpm=running?STATE.rpm:930;
 const f=eb7RootTarget(rpm,Number($('ebCyl').value),eb7V('Ratio'),eb7V('Tonic'),$('eb7RootMode').value,m[2],eb7V('Register'));EB7.root=f;
 const cents=Array.from({length:5},(_,i)=>{let v=Number($('eb7Cents'+i).value);return Number.isFinite(v)?clamp(v,-2400,2400):0;});
 const notes=Array.from({length:4},(_,i)=>eb7Notes(play,m[2],m[4],EB7.clock-EB7.epoch,eb7V('Tempo'),eb7V('Spread'),rpm,i,cents));
 const pattern=eb8Frame(now,m[2],rpm);
 for(const [offset] of pattern)notes.push(cents[4]+offset);
 const droneBudget=$('eb7VoiceOn4').checked?wireRead('eb7Gain4')*eb7V('Drone'):0;
 const a=notes.map((c,i)=>i>=4?droneBudget*pattern[i-4][1]:$('eb8Solo').checked||c===null||!$('eb7VoiceOn'+i).checked?0:wireRead('eb7Gain'+i)),norm=Math.max(1,a.slice(0,4).reduce((s,v)=>s+v,0)+droneBudget),expr=$('eb7Expression').checked&&running?.3+.7*Math.sqrt(clamp(STATE.throttle,0,1)):1,tau=Math.max(.005,eb7V('Glide')/3000),morph=eb7V('Morph');
 for(let i=0;i<7;i++){
  const v=EB7.v[i],c=notes[i],orn=play==='ensemble'&&i<4&&kind!=='sine'?eb7V('Vibrato')*Math.sin(2*Math.PI*(eb7V('VibRate')+i*.19)*EB7.clock+i*1.71):0,hz=f*eb7Ratio((c??0)+orn),ok=a[i]>0&&hz>=18&&hz<AC.sampleRate*.35;v.target=hz;
  v.out.gain.setTargetAtTime(ok?a[i]/norm*.85*expr:0,now,.025);v.osc.forEach(o=>o.frequency.setTargetAtTime(clamp(hz,18,AC.sampleRate*.35),now,tau));
  const wave=EB7.wave||EB7.fallback;if(v.wave!==wave){v.osc[1].setPeriodicWave(wave);v.wave=wave;}if(v.carrier!==EB7.carrier){v.osc[2].setPeriodicWave(EB7.carrier);v.carrier=EB7.carrier;}
  let sampled=false;if(ok&&(kind==='sample'||kind==='rich')){const pool=kind==='sample'?EB7.profiles.filter(p=>p.purity>=.75):EB7.profiles;if(pool.length){const p=pool.reduce((a,b)=>Math.abs(Math.log(hz/b.f))<Math.abs(Math.log(hz/a.f))?b:a);sampled=eb7Sample(v,p,hz,now,tau);}}
  if(!sampled)eb7Release(v,now);const sine=kind==='sine',reed=!sine&&!sampled;[sine?1:0,reed?morph:0,reed?1-morph:0,sampled?1:0].forEach((x,j)=>v.g[j].gain.setTargetAtTime(x,now,.03));
  if(i<5)$('eb7VoiceHz'+i).textContent=ok?hz.toFixed(2)+' Hz · '+c+'¢ · '+(sampled?'SAMPLE':sine?'SINE':'ADDITIVE'):'—';
 }
 $('eb8Notes').textContent=notes.slice(4).map((c,i)=>a[i+4]>.001?(f*eb7Ratio(c)).toFixed(1)+' Hz':'—').join(' / ');$('eb8Tempo').textContent=Number($('eb8Speed').value).toFixed(2)+'×';
 const idx=Number($('eb7Inspect').value),v=EB7.v[idx];if(EB7.inspectId!==idx){if(EB7.inspectId>=0)EB7.v[EB7.inspectId].out.disconnect(EB7.inspect);v.out.connect(EB7.inspect);EB7.inspectId=idx;}
 const bin=AC.sampleRate/16384;EB7.inspect.getFloatFrequencyData(EB7.data);let best=-Infinity,bk=0;
 for(let k=Math.max(1,Math.floor(v.target*.96/bin));k<=Math.min(EB7.data.length-2,Math.ceil(v.target*1.04/bin));k++)if(EB7.data[k]>best){best=EB7.data[k];bk=k;}
 $('eb7Measured').textContent=best>-95?(bk*bin).toFixed(1)+' Hz · '+best.toFixed(1)+' dB':'—';$('eb7Resolution').textContent=bin.toFixed(2)+' Hz/bin';$('eb7Hz').textContent=f.toFixed(2)+' Hz';$('eb7Status').textContent=(kind==='sine'?'DIAGNOSTIC SINE':kind==='sample'?'SCREENED SAMPLE / FALLBACK':kind==='rich'?'RICH SAMPLE / FALLBACK':EB7.wave?'MEASURED BAYAN ADDITIVE':'MODELED REED FALLBACK')+' · '+play.toUpperCase();
 }catch(e){$('eb7On').checked=false;eb7Mixer();$('eb7Status').textContent='V7 ERROR · '+e.message;console.error(e);}
}
function eb8Support(scale,target){
 return scale.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a,scale[0]);
}
function eb8Hash(i){
 let x=Math.imul(i|0,0x9e3779b1)^0x6d2b79f5;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return ((x^(x>>>15))>>>0)/4294967296;
}
function eb8Pattern(name,t,speed,depth,scale,rpm){
 const fifth=scale.includes(700)?700:eb8Support(scale,500),third=eb8Support(scale,350),second=scale[1]??0,last=scale.at(-1)??0;
 const u=Math.max(0,t)*speed,phase=u-Math.floor(u),step=Math.floor(u),cycle=(n)=>((u/n)%1+1)%1;
 const swell=(p)=>.5-.5*Math.cos(2*Math.PI*p);
 const pulse=(p)=>Math.min(1,p/.12)*Math.exp(-3.5*p);
 const accent=(v)=>1-depth+depth*v;
 let v;
 switch(name){
 case 'octaves':v=[[0,.46],[1200,.34],[2400,.20]];break;
 case 'fifth':v=[[0,.48],[1200,.30],[fifth,.22]];break;
 case 'tanpura':{const seq=[1200+fifth,1200,1200,0];v=[[0,.30],[seq[step%4],.53*accent(pulse(phase))],[1200,.17]];break;}
 case 'pendulum':v=[[0,.28],[step%2?1200:0,.57*accent(pulse(phase))],[2400,.15*accent(swell(cycle(2)))]];break;
 case 'ostinato':{const seq=[0,fifth,third,second,0,third,fifth,second];v=[[0,.26],[seq[step%seq.length],.59*accent(pulse(phase))],[1200,.15]];break;}
 case 'bells':v=[[0,.44],[1200,.32*accent(swell(cycle(4)))],[1200+fifth,.24*accent(swell((cycle(4)+.42)%1))]];break;
 case 'breath':v=[[0,.50*accent(.4+.6*swell(cycle(5)))],[1200,.32*accent(.4+.6*swell((cycle(5)+.33)%1))],[fifth,.18*accent(.4+.6*swell((cycle(5)+.66)%1))]];break;
 case 'tension':{const seq=[0,third,fifth,last,last,third,second,0];v=[[0,.38],[seq[step%8],.48],[1200,.14*accent(swell(cycle(8)))]];break;}
 case 'traction':{const r=clamp((rpm-930)/5570,0,1),p=(u*(.7+2.3*r))%1;v=[[0,.40],[1200,.40*accent(pulse(p))],[fifth,.20*accent(pulse((p+.5)%1))]];break;}
 case 'evolve':{const k=Math.floor(u/3),p=cycle(3),i=Math.floor(eb8Hash(k)*scale.length),j=Math.floor(eb8Hash(k+1741)*scale.length);v=[[0,.4],[scale[i],.34*accent(swell(p))],[1200+scale[j],.26*accent(swell(p))]];break;}
 default:v=[[0,1],[0,0],[0,0]];
 }
 return v;
}
function eb8Frame(now,scale,rpm){
 const name=$('eb8Pattern').value;
 if(EB8.epoch===null||EB8.pattern!==name){EB8.epoch=now;EB8.pattern=name;}
 const speed=wireRead('eb8Speed'),depth=wireRead('eb8Depth');
 return eb8Pattern(name,now-EB8.epoch,speed,depth,scale,rpm);
}

    function v7(x) {
      Object.assign(STATE,{running:x.running,mode:x.running?'running':'off',rpm:x.rpm,throttle:x.throttle});
      AC.currentTime = x.now ?? Math.max(x.clock,10);
      AC.sampleRate = x.sampleRate;
      Object.assign(EB7,{clock:x.clock-x.dt,epoch:x.clock-x.age,last:x.dt===.02?0:(AC.currentTime-x.dt)*1000});
      Object.assign(EB8,{epoch:AC.currentTime-x.patternAge,pattern:x.pattern});
      model = [null,null,x.scale,null,x.phrase];
      const controls = {
        ebCyl:x.cylinders,eb7Play:x.play,eb7Timbre:x.timbre,eb7RootMode:x.rootMode,eb7Tonic:x.fixedHz,eb7Ratio:x.ratio,
        eb7Register:x.register,eb7Glide:x.glideMs,eb7Tempo:x.tempo,eb7Spread:x.spreadMs,eb7Vibrato:x.vibrato,eb7VibRate:x.vibratoHz,
        eb7Drone:x.droneLevel,eb7Morph:1,eb7Inspect:0,eb8Pattern:x.pattern,eb8Speed:x.patternSpeed,eb8Depth:x.patternDepth
      };
      Object.entries(controls).forEach(([k,v])=>value(k,v));
      checked('eb7Expression',x.expression); checked('eb7On',true); checked('eb8Solo',x.droneSolo);
      x.cents.forEach((c,i)=>{
        value('eb7Cents'+i,c);value('eb7Gain'+i,x.gains[i]);checked('eb7VoiceOn'+i,x.enabled[i]);
      });
        eb7Update(AC.currentTime*1000);
      if (!$('eb7On').checked) throw Error($('eb7Status').textContent);
      return {rootHz:EB7.root,glideTau:EB7.v[0].osc[0].frequency.tau,voices:EB7.v.map(v=>({
        target:v.target,frequency:v.osc[0].frequency.target,gain:v.out.gain.target
      }))};
    }
    function v6(x) {
      Object.assign(STATE,{mode:'running',rpm:x.rpm,throttle:x.throttle,shifting:x.suspended});
      Object.assign(EB2,{last:0,root:x.priorRoot,holding:x.priorHolding,bank:EB.bank});
      Object.assign(EB7,{root:x.sharedHz||0,active:!!x.sharedHz});
      EB.bank.push({fixture:true});EB.quant=x.quantizedMidi;
      AC.currentTime=10;
      if (x.dt !== .02) EB2.last=(AC.currentTime-x.dt)*1000;
      idle=x.idle;REDLINE=x.redline;clutch=0;
      const controls={
        ebCyl:x.cylinders,ebRatio:x.ratio,ebMode:x.quantizedMidi===null?'cont':'notes',ebDetune:x.detune,
        eb2Resolve:x.resolveMs,eb2Level:x.legacyLevel,ebLevel:x.primaryLevel,eb2Spread:x.spread,
        eb2Preset:x.isModal?'modal-rast':'custom'
      };
      Object.entries(controls).forEach(([k,v])=>value(k,v));
      const gates={
        eb7On:!!x.sharedHz,eb7Sync:!!x.sharedHz,eb2On:true,ebEnabled:true,ebFold:x.fold,eb2Cadence:true,
        eb6Exact:x.preserveModal,eb2Registers:x.dynamic,eb2Converge:x.converge,ebPressure:x.expression
      };
      Object.entries(gates).forEach(([k,v])=>checked(k,v));
      x.legacyCents.forEach((c,i)=>{
        value('eb2VoiceRatio'+i,2**(c/1200));value('eb2VoiceGain'+i,x.legacyGains[i]);checked('eb2VoiceOn'+i,x.legacyEnabled[i]);
      });
      eb2Update(AC.currentTime*1000);
      EB.bank.pop();
      return {rootHz:EB2.root,holding:EB2.holding,bus:EB2.bus.gain.target,voices:EB2.voices};
    }
    return {v6,v7};
  }
  if (typeof module !== 'undefined') module.exports = {capture};
  else root.ModalLegacy = {capture};
})(globalThis);
