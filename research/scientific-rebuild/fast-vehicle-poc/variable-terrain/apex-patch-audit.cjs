// Run with Node, Playwright and Chromium. Only the test response exposes the fixture.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const file = version => path.join(__dirname,'engine-sim-recorded-v9-electrobayan-'+(version==='z1'?version:'v'+version)+'-unified-library.html');
const appVersion = process.env.APEX_VERSION || '19';
const radio = fs.readFileSync(path.join(__dirname,'apex-radio.js'),'utf8');
async function fixture(page,{initialize=true,version=appVersion,extend,transform=html=>html}={}) {
  const html=transform(fs.readFileSync(file(version),'utf8'));
  // Trace at the real setting read boundary. Only reads during named consumers count.
  const getter = 'const wireRead=id=>WIRE19.values.get(id)??wireManual(id);';
  assert(html.includes(getter));
  const instrumented = html.replace(getter,`const wireRead=id=>{
    const value=WIRE19.values.get(id)??wireManual(id);
    if(window.observing&&window.expected?.get(id)===value)window.observed.set(id,window.observing);
    return value;
  };`).replace('let RADIO=null;',`window.lab=(${installLab.toString()})();${extend?`Object.assign(window.lab,(${extend.toString()})());`:''}let RADIO=null;`);
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!=='http://localhost')return r.abort();
    if(url.pathname==='/')return r.fulfill({body:instrumented,contentType:'text/html'});
    if(url.pathname==='/apex-radio.js')return r.fulfill({body:radio,contentType:'application/javascript'});
    if(['/apex-acoustic-worker.mjs','/apex-acoustic-analysis.mjs'].includes(url.pathname))
      return r.fulfill({path:path.join(__dirname,url.pathname.slice(1)),contentType:'application/javascript'});
    return r.fulfill({status:404,body:''});
  });
  await page.goto('http://localhost/',{waitUntil:'domcontentloaded',timeout:20000});
  if(initialize)await page.evaluate(()=>lab.initialize());
}
function installLab() {
  const empty=()=>({version:1,nodes:[],links:[]});
  const apply=g=>wireApply(wirePrepareGraph(g),false);
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  const near=(a,b)=>Math.abs(a-b)<.000001;
  const at=(label,fn)=>{window.observing=label;try{return fn()}finally{window.observing=null}};
  let stamp=1e6;
  return {
    async initialize(){
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>cb===tick?0:raf(cb);
      $('overlay')?.remove();await ensureAudio();
      window.observed=new Map();window.expected=new Map();
    },
    graph:wireExportGraph,apply,save:presetSnapshot,load:presetApply,read:wireRead,
    trebleGain:()=>FX.treble.gain.value,
    auditTotalRandomize(){
     const sources=new Set(),targets=new Set(),operators=new Set(),counts=new Set();
     for(let seed=0;seed<160;seed++){
      const {graph,count}=wireTotalCandidate(wireRollRandom(seed*8191));
      const prepared=wirePrepareGraph(graph);
      counts.add(count);
      for(const n of graph.nodes)operators.add(n.kind);
      for(const l of graph.links){
       if(!prepared.nodes.has(l.source))sources.add(l.source);
       const control=WIRE19.controls.get(l.target);
       if(!control)continue;
       targets.add(l.target);
       const driver=prepared.nodes.get(l.source);
       if(driver?.kind==='map'){
        for(const bound of [driver.toLow,driver.toHigh]){
         if(!(bound>=control.limits.low&&bound<=control.limits.high))throw Error('Outside target range: '+l.target);
        }
       }
      }
     }
     return {sources:[...sources],targets:[...targets],operators:[...operators],counts:[...counts]};
    },
    open:()=>wireOpen(),show:id=>{WIRE19.panel.mixerVisible.add(id);WIRE19.panel.canvas.choose(id)},
    rpm(value){STATE.mode='running';STATE.rpm=value;wireEvaluate(0);wireReadouts()},
    speed(kmh,dt=0){STATE.speed=kmh/3.6;wireEvaluate(dt);wireReadouts()},
    async prepareConsumers(){
      const buffer=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=.18*Math.sin(2*Math.PI*240*i/AC.sampleRate);
      EB.bank=[{n:'A',t:0,f:240,buffer}];EB.bus=AC.createGain();EB.bus.connect(EB7.b.Primary);
      rbInit();RB.bank.set(60,{m:60,f:240,b:buffer,a:[1,.4,.2,.1,.04,.01],scale:.8});
      for(const id of ['ebEnabled','rbOn','eb2On','eb2Room','eb3On','eb4On','eb7On','eb9On','r16Enable','coastOn','specOn','phaseOn'])$(id).checked=true;
      for(let i=0;i<5;i++)$('eb7VoiceOn'+i).checked=true;
      for(let i=0;i<4;i++)$('eb2VoiceOn'+i).checked=true;
      $('eb7Sync').checked=false;$('eb2Cadence').checked=false;$('eb6Exact').checked=false;$('eb8Solo').checked=false;$('eb7Solo').checked=false;$('eb7Play').value='ensemble';
      $('eb7Timbre').value='rich';$('eb10WetSolo').checked=false;
      Object.assign(STATE,{mode:'running',rpm:1800,speed:10,throttle:.32,gear:3,overrun:true});
      clutchTorque=-60;syncMismatch=250;
      eb3Init();await eb4Setup();await eb10Init();eb7Init();
      EB9.score={duration:60};EB9.selected=[];EB9.playing=true;EB9.pos=0;
      R16.ready=true;R16.buffers.set('clunk',buffer);r16InitAudio();raw=buffer;
      COAST.g=AC.createGain();COAST.src=AC.createBufferSource();COAST.buffer=buffer;
      spatialRoute(COAST.g,EB7.b.Engine,'road');spatialMechanics();
      const osc=AC.createOscillator(),g=AC.createGain();g.gain.value=.12;osc.connect(g).connect(LOOP_BUS);osc.start();
      knobBuffers=[buffer];
      await new Promise(resolve=>setTimeout(resolve,160));
    },
    masterGain:()=>MASTER.gain.value,
    distanceGain:()=>ENV_FX.distance.gain.value,
    originalClick(){
      $('gearSource').value='original';$('human').value=0;
      const g=empty();g.nodes.push({id:'node-click',kind:'constant',value:.22});
      g.links.push({source:'node-click',target:'knobLevel',port:'in'});apply(g);
      const create=AC.createGain.bind(AC),made=[];
      AC.createGain=()=>{const gain=create();made.push(gain);return gain};
      try{playKnob();check(near(made[0].gain.value,.22),'original gear click gain')}
      finally{AC.createGain=create;apply(empty());$('gearSource').value='metro'}
    },
    async measureMixer(){
      $('eb7On').checked=true;$('eb7Solo').checked=false;
      const channel=EB7.b.Primary,osc=AC.createOscillator(),gain=AC.createGain(),analyser=AC.createAnalyser();
      osc.frequency.value=440;gain.gain.value=.08;
      analyser.fftSize=4096;osc.connect(gain).connect(channel);channel.connect(analyser);osc.start();
      const levels=[];
      try{
        for(const value of [.25,.75]){
          apply({version:2,nodes:[{id:'node-level',kind:'constant',value}],links:[{source:'node-level',target:'eb7Primary',port:'in'}]});
          eb7Mixer();await new Promise(r=>setTimeout(r,280));
          const samples=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(samples);
          const rms=Math.sqrt(samples.reduce((total,s)=>total+s*s,0)/samples.length);
          check(Math.abs(channel.gain.value-value)<.001,'Bayan bus gain');
          check(Math.abs(rms-value*.08/Math.SQRT2)<.001,'Bayan bus samples');
          levels.push({gain:channel.gain.value,rms});
        }
        apply(empty());eb7Mixer();await new Promise(r=>setTimeout(r,280));
        check(Math.abs(channel.gain.value-wireManual('eb7Primary'))<.001,'Bayan disconnect gain');
      }finally{osc.stop();osc.disconnect();gain.disconnect();channel.disconnect(analyser)}
      return levels;
    },
    throttleKey:()=>keys.has("KeyW"),
    clutchKey:()=>clutchKeys,
    trackRates(){
      const create=AC.createBufferSource.bind(AC);this.clipRates=[];
      AC.createBufferSource=()=>{const s=create(),start=s.start.bind(s);s.start=(...args)=>{
        if(args.length===3)this.clipRates.push(s.playbackRate.value);return start(...args)
      };return s};
    },
    async inventory(){
      const delayed=document.createElement('input');delayed.type='range';delayed.id='auditDelayed';
      delayed.min=-1;delayed.max=1;delayed.step=.01;
      const label=document.createElement('label');label.append('Late control',delayed);document.body.append(label);
      // Exercise the observer with a real insertion and replacement using the same parameter ID.
      await new Promise(r=>setTimeout(r,0));wireOpen('out',delayed.id);
      const replacement=delayed.cloneNode();replacement.className='';replacement.value='.63';
      label.replaceChildren('Late replacement',replacement);
      await new Promise(r=>setTimeout(r,0));
      check(WIRE19.controls.get(delayed.id).input===replacement,'stale range binding');
      const lateCard=$('wireCanvasBoard').querySelector('article[data-endpoint=auditDelayed]');
      check(lateCard.querySelector('.wire-card-value').textContent==='0.63','stale card knob');
      apply({version:2,nodes:[{id:'node-late',kind:'divide',unit:'scalar',b:1}],links:[{source:delayed.id,target:'node-late',port:'a'}]});
      check(near(WIRE19.nodes.get('node-late').output,.63),'late source');apply(empty());
      label.remove();
      // Remove this test-only endpoint before taking the production inventory.
      WIRE19.controls.delete(delayed.id);WIRE19.ui.delete(delayed.id);
      WIRE19.panel.mixerVisible=new Set([...WIRE19.controls.keys(),...wireSignals.keys()]);wireRender();
      const cards=[...$('wireCanvasBoard').querySelectorAll('article')];
      check(cards.length===WIRE19.controls.size+wireSignals.size,'missing canvas control');
      for(const c of cards){
        const id=c.dataset.endpoint,control=WIRE19.controls.get(id);
        check(c.querySelectorAll('[data-jack=out]').length===1,id+' output socket');
        check(c.querySelectorAll('[data-jack=in]').length===Number(Boolean(control?.target)),id+' input socket');
        if(control){
          const row=control.input.nextElementSibling.querySelector('.wire19-inline');
          check(row.lastElementChild!==null&&row.querySelector('.source'),id+' cockpit output');
          check(Boolean(row.querySelector('.target'))===control.target,id+' cockpit input');
          if(control.target)check(row.firstElementChild.matches('.target')&&row.children[1].matches('.wire-knob-field')&&row.children[2].matches('.source'),id+' port order');
        }
      }
      const embedded=[...document.querySelectorAll('iframe')].map(f=>({title:f.title,
        knobs:f.contentDocument.querySelectorAll('.wire-regular').length,
        ports:f.contentDocument.querySelectorAll('[data-jack],.wire19-inline button.source').length}));
      WIRE19.panel.mixerVisible.clear();WIRE19.panel.dialog.close();wireRender();
      return embedded;
    },
    outputs(){
      const rows=[];
      for(const [id,c] of WIRE19.controls){
        const manual=c.input.value,unit=wireUnit(id),sink='node-probe';
        apply({version:1,nodes:[{id:sink,kind:'divide',unit,b:1}],links:[{source:id,target:sink,port:'a'}]});
        const values=[];
        for(const frac of [.23,.79]){
          c.input.value=c.limits.low+(c.limits.high-c.limits.low)*frac;
          wireEvaluate(0);
          const value=c.input.valueAsNumber,node=WIRE19.nodes.get(sink);
          check(near(node.inputs.get('a'),value)&&near(node.output,value),id+' output');
          values.push(value);
        }
        check(values[0]!==values[1],id+' unchanged output');c.input.value=manual;
        rows.push({id,name:c.name,unit,limits:c.limits,output:values,input:c.target?null:'source only'});
      }
      for(const [id,signal] of wireSignals){
        const unit=wireUnit(id);
        apply({version:1,nodes:[{id:'node-sink',kind:'divide',unit,b:1}],links:[{source:id,target:'node-sink',port:'a'}]});
        const values=[];
        for(const mode of ['off','running']){
          Object.assign(STATE,{mode,rpm:mode==='off'?0:2000,speed:mode==='off'?0:20,gear:2,throttle:.9});
          shift=mode==='running'?{old:2,to:3}:null;
          clutch=.1;clutchTorque=100;wireEvaluate(0);const value=signal.read();
          check(near(WIRE19.nodes.get('node-sink').output,value),id+' telemetry');values.push(value);
        }
        check(values[0]!==values[1],id+' telemetry constant');rows.push({id,name:signal.name,unit,output:values,input:'telemetry'});
      }
      shift=null;apply(empty());return rows
    },
    async inputs(ids){
      const g=empty(),manual=new Map();window.expected.clear();window.observed.clear();
      for(const id of ids){
        const c=WIRE19.controls.get(id),{low,high,step}=c.limits;
        const fallback=c.input.valueAsNumber;
        let value=low+Math.round((high-low)*.43/step)*step;
        if(near(value,fallback))value=value+step<=high?value+step:value-step;
        value=Number(value.toFixed(8));manual.set(id,fallback);window.expected.set(id,value);
        const source='node-src-'+id;g.nodes.push({id:source,kind:'constant',unit:c.unit,value});
        g.links.push({source,target:id,port:'in'});
      }
      apply(g);
      for(const [id,value] of window.expected)check(near(wireRead(id),value),id+' input');
      stamp+=500;const t=stamp;
      at('applyFX',()=>applyFX());at('applyEnvironment',()=>applyEnvironment());
      at('spatialUpdate',()=>spatialUpdate(t));at('specView',specView);at('specAttach',specAttach);
      at('room projection',()=>$('acousticOrbit').oninput());
      if(ids.includes('eb5Flatten'))at('Bayan texture rebuild',eb5Build);
      at('startup sequencer',seqRead);at('foundationUpdate',()=>foundationUpdate(t));
      at('eb2Update',()=>{eb2Update(t);EB2.root=eb2Root()*.99;eb2Update(t+40)});
      at('eb3Update',()=>eb3Update(t));at('eb4Update',()=>eb4Update(t));
      at('eb7Update',()=>eb7Update(t));at('extensionUpdate',()=>extensionUpdate(t));
      at('Cathedral resonator',()=>{eb10Update(t);rbWeights([1,.5,.2,.1,.06,.02],60,.5)});
      at('rbUpdate',()=>rbUpdate(t));at('coastUpdate',()=>coastUpdate(.03));
      at('phase mixer',mix);at('updateLabour',()=>updateLabour(.03));
      at('gear selection',()=>{shift=null;requestGear(4);playKnob()});
      at('shift acoustics',()=>{shift={old:2,to:3,selected:false};clutch=.65;syncMismatch=240;gearAcousticTick(.03);shift=null;clutch=.1});
      at('rail tick',()=>{R16.brake=true;R16.brakeArmed=true;r16Tick(t);r16ShutdownTail()});
      at('dispatcher tick',()=>RADIO.tick());
      if(ids.some(id=>id.startsWith('rad'))){
        window.observing='dispatcher announcement';
        try{await $('radWarn').onclick()}finally{window.observing=null}
        check($('radStatus').textContent.startsWith('Playing'),$('radStatus').textContent);
      }
      if(ids.includes('vol')){

        await new Promise(resolve=>setTimeout(resolve,300));
        check(Math.abs(MASTER.gain.value-window.expected.get('vol')*.65)<.001,'master gain');
        window.observed.set('vol','master AudioParam');
      }
      const evidence=Object.fromEntries(ids.map(id=>[id,[window.expected.get(id),window.observed.get(id)??null]]));
      apply(empty());for(const [id,value] of manual)check(near(wireRead(id),value),id+' disconnect');
      if(ids.includes('eb5Flatten')){
        await new Promise(resolve=>setTimeout(resolve,0));
        check(EB5.cache.size&&EB5.bank===EB.bank,'texture build did not complete');
      }
      return evidence;
    },
    math(){
      const results=[];
      for(const [kind] of wireKinds){
        const target='node-test',config={id:target,kind,inputUnit:'ratio',slew:0,unit:'ratio',a:.6,b:.4,c:.1,attack:0,release:0,control:'rbBright',low:0,high:1,value:.2};
        const defs=new Map([[target,wireNodeConfig(config)]]);
        for(const port of wirePorts(target,defs)){
          const graph={version:1,nodes:[config,{id:'node-source',kind:'constant',unit:port.unit,value:.3}],links:[{source:'node-source',target,port:port.key}]};
          apply(graph);const n=WIRE19.nodes.get(target);
          const button=$('wireCanvasBoard').querySelector('button[data-endpoint="node-test"][data-port="'+port.key+'"]');
          check(button?.textContent.includes(port.name),kind+' '+port.key+' canvas socket');
          const expected={subtract:port.key==='a'?-.1:.3,multiply:port.key==='a'?.12:.18,multiplyAdd:port.key==='a'?.22:port.key==='b'?.28:.54,divide:port.key==='a'?.75:2,sum:.3,shape:.3,smooth:.3,rate:0,map:.3,units:.3,legacy:wireManual('rbBright')+.3};
          check(near(n.output,expected[kind]),kind+':'+port.key);results.push([kind,port.key,n.output])
        }
        const graph={version:2,nodes:[config,{id:'node-sink',kind:'divide',unit:kind==='rate'?'rate:ratio':'ratio',b:1}],links:[{source:target,target:'node-sink',port:'a'}]};
        if(kind!=='constant'){
          graph.nodes.push({id:'node-drive',kind:'constant',value:.2});
          graph.links.push({source:'node-drive',target,port:wirePorts(target,defs)[0].key});
        }
        apply(graph);check($('wireCanvasBoard').querySelector('[data-jack=out][data-endpoint="node-test"]'),kind+' canvas output');const downstream=[];
        for(const v of [.2,.7]){
          const source=kind==='constant'?target:'node-drive';
          WIRE19.nodes.get(source).value=v;wireEvaluate(.01);
          const actual=WIRE19.nodes.get('node-sink').inputs.get('a');
          check(near(actual,WIRE19.nodes.get(target).output),kind+' downstream');downstream.push(actual);
        }
        check(downstream[0]!==downstream[1],kind+' unchanged downstream');results.push([kind,'out',downstream]);
      }
      if(wireKinds.has('rate')){
        const g={version:2,nodes:[{id:'node-rpm',kind:'constant',unit:'rpm',value:2000},
          {id:'node-rate',kind:'rate',mode:'magnitude',slew:0},
          {id:'node-map',kind:'map',inputUnit:'rate:rpm',unit:'ratio',fromLow:0,fromHigh:3000,toLow:.3,toHigh:.65}],
          links:[{source:'node-rpm',target:'node-rate',port:'in'},{source:'node-rate',target:'node-map',port:'in'},
            {source:'node-map',target:'rbBright',port:'in'}]};
        apply(g);
        const rate=WIRE19.nodes.get('node-rate');
        const step=(rpm,dt)=>{WIRE19.nodes.get('node-rpm').value=rpm;wireEvaluate(dt);return rate.output};
        check(near(step(2300,.1),3000)&&near(wireRead('rbBright'),.65),'rising rate');
        check(near(step(2000,.1),3000)&&near(wireRead('rbBright'),.65),'falling magnitude');
        rate.mode='signed';check(near(step(1700,.1),-3000),'falling signed rate');
        check(step(1200,.5)===0,'resume reset');
        apply(wireExportGraph());check(WIRE19.nodes.get('node-rate').output===0,'preset reset');
      }
      apply(empty());return results
    }
  }
}
function clip(name){
  const frames=8000,b=Buffer.alloc(44+frames*2);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(frames*2,40);
  for(let i=0;i<frames;i++)b.writeInt16LE(Math.round(5000*Math.sin(i*.085)),44+i*2);
  return {name:name+'.mp3',mimeType:'audio/wav',buffer:b};
}
async function uploads(page){
  await page.locator('#radFiles').setInputFiles(['zapusk','vnimanie','prevyshenie_dopustimoj_chistoty_vraschenija','shestj','semj','vosemj','devjatj','desjatj','tysjach','oborotov_v_minutu'].map(clip));
  await page.waitForFunction(()=>document.querySelector('#radStatus').textContent.startsWith('Loaded'));
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await fixture(page);await uploads(page);
  const embedded=await page.evaluate(()=>lab.inventory());
  const rows=await page.evaluate(()=>lab.outputs());
  const measuredMixer=await page.evaluate(()=>lab.measureMixer());
  await page.evaluate(()=>lab.prepareConsumers());
  await page.evaluate(()=>lab.originalClick());
  const inputs=rows.filter(r=>r.input===null);
  for(let i=0;i<inputs.length;i+=55){
    const batch=inputs.slice(i,i+55);
    const evidence=await page.evaluate(ids=>lab.inputs(ids),batch.map(r=>r.id));
    for(const r of batch)r.input=evidence[r.id];
  }
  const math=await page.evaluate(()=>lab.math());
  const gaps=inputs.filter(r=>!r.input[1]).map(r=>r.id);
  const inventory={rows,math,embedded,measuredMixer,errors,gaps};
  if(process.env.AUDIT_JSON)fs.writeFileSync(process.env.AUDIT_JSON,JSON.stringify(inventory,null,2));
  console.log(rows.length,'control and signal outputs;',inputs.length,'control inputs;',math.length,'math sockets; gaps:',gaps,'errors:',errors);
  assert.deepEqual(errors,[]);
  assert.deepEqual(gaps,[]);
 }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
module.exports={fixture,uploads};
