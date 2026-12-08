// CHROMIUM_PATH=/usr/bin/chromium node apex-v24-behavior.test.cjs
// Set APEX_AUDIO_DIR to export the reference and blind comparison WAVs.
const assert=require('node:assert/strict');
const {mkdirSync,writeFileSync}=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

function extend(){
 const event=()=>({family:characterState.candidate?.family,description:characterState.candidate?.description});
 const readTake=()=>({graph:wireExportGraph(),values:[...characterState.audition],...event()});
 function telemetry(rpm,load,speed,upshift){
  Object.assign(STATE,{mode:'running',gear:3,rpm,speed,throttle:load>0?.55:0});
  clutchTorque=load*fullTorque(rpm);clutch=0;
  shift=upshift?{old:2,to:3}:null;
 }
 return {
  readTake,
  history:()=>({pos:HIST.pos,length:HIST.states.length,timer:HIST.timer!==null}),
  storage:()=>localStorage.getItem(apexSessionKey),
  measure(){
   const take=characterState.candidate;
   return {graph:take.graph,targets:take.targets,system:take.system,
    samples:behaviorMeasure(take.graph,take.targets),windows:behaviorWindows[take.family]};
  },
  async audio(exportWav){
   // Rebuild the real engine FX path offline. Supply the same three-tone input
   // and the same RPM/load/speed/shift trajectory to each audition state.
   const old={AC,FX,FX_INPUT,ENV_FX,LABOUR_FX,dry:EB10.dry,
    state:{...STATE},clutch,clutchTorque,shift,labourSmooth,loadSmooth};
   const graph=wireExportGraph(),rate=24000,dt=.032;
   const frames=behaviorDrive.map(row=>Math.round(row[0]/dt));
   const end=frames.reduce((a,b)=>a+b,0)*dt;
   const context=new OfflineAudioContext(2,Math.ceil((end+.1)*rate),rate);
   try{
    AC=context;EB10.dry=AC.createGain();EB10.dry.connect(AC.destination);
    setupFX();setupLabourFX();
    const buffer=AC.createBuffer(1,Math.ceil((end+.1)*rate),rate);
    const data=buffer.getChannelData(0);
    const tones=[105,315,4920];
    for(let i=0;i<data.length;i++)data[i]=tones.reduce((sum,f)=>sum+.055*Math.sin(2*Math.PI*f*i/rate),0);
    const input=AC.createBufferSource();input.buffer=buffer;input.connect(LABOUR_FX.input);input.start();
    loadSmooth=labourSmooth=0;
    telemetry(960,0,0,false);wireApply(wirePrepareGraph(graph),false);
    let tick=0,previous=behaviorDrive[0];
    const timing=[],tasks=[];
    for(const [segment,row] of behaviorDrive.entries()){
     const steps=frames[segment],start=tick*dt;
     for(let i=1;i<=steps;i++){
      const at=++tick*dt,progress=i/steps,from=previous;
      tasks.push(context.suspend(at).then(()=>{
       const args=row.slice(1,4).map((v,j)=>lerp(from[j+1],v,progress));
       telemetry(...args,row[4]);
       wireEvaluate(dt);updateLabour(dt);
       return context.resume();
      }));
     }
     timing.push([start,tick*dt]);previous=row;
    }
    let timeout;
    const [rendered]=await Promise.race([
     Promise.all([context.startRendering(),...tasks]),
     new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Offline audio timed out at '+context.currentTime)),12000)})
    ]).finally(()=>clearTimeout(timeout));
    const out=rendered.getChannelData(0);
    let peak=0,jump=0;
    for(let i=1;i<Math.floor(end*rate);i++){
     peak=Math.max(peak,Math.abs(out[i]));
     jump=Math.max(jump,Math.abs(out[i]-out[i-1]));
    }
    // Compare matched 128 ms Hann windows near the end of each segment.
    // Report amplitude in dBFS at each input tone and total RMS.
    const windows=timing.map(([start,stop])=>{
     const last=Math.round((stop-.012)*rate),first=Math.max(Math.round(start*rate),last-3072),n=last-first;
     let energy=0;
     const real=[0,0,0],imag=[0,0,0];
     for(let i=0;i<n;i++){
      const v=out[first+i],window=.5-.5*Math.cos(2*Math.PI*i/(n-1));
      energy+=v*v;
      tones.forEach((f,j)=>{
       const phase=2*Math.PI*f*i/rate;
       real[j]+=window*v*Math.cos(phase);imag[j]+=window*v*Math.sin(phase);
      });
     }
     return {rms:Math.sqrt(energy/n),db:real.map((r,j)=>20*Math.log10(Math.max(1e-9,Math.hypot(r,imag[j])*4/n)))};
    });
    let wav;
    if(exportWav){
     const right=rendered.getChannelData(1);
     const bytes=new Uint8Array(44+4*rendered.length),view=new DataView(bytes.buffer);
     const tag=(offset,value)=>bytes.set(new TextEncoder().encode(value),offset);
     const u16=(offset,value)=>view.setUint16(offset,value,true);
     const u32=(offset,value)=>view.setUint32(offset,value,true);
     tag(0,'RIFF');u32(4,bytes.length-8);tag(8,'WAVE');tag(12,'fmt ');u32(16,16);
     u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);
     tag(36,'data');u32(40,bytes.length-44);
     for(let i=0;i<out.length;i++){
      view.setInt16(44+i*4,Math.round(clamp(out[i],-1,1)*32767),true);
      view.setInt16(46+i*4,Math.round(clamp(right[i],-1,1)*32767),true);
     }
     let binary='';
     for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
     wav=btoa(binary);
    }
    return {peak,jump,windows,wav};
   }finally{
    ({AC,FX,FX_INPUT,ENV_FX,LABOUR_FX,clutch,clutchTorque,shift,labourSmooth,loadSmooth}=old);
    EB10.dry=old.dry;Object.assign(STATE,old.state);
    wireApply(wirePrepareGraph(graph),false);
   }
  },
  prepareLayers(){
   const buffer=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
   RB.bank.set(60,{m:60,f:240,b:buffer,a:[1,.4,.2,.1,.04,.01],scale:.8});
   COAST.src=AC.createBufferSource();
  },
  physics(){
   return {controls:behaviorPhysics.map(wireRead),vehicle:presetSnapshot().vehicle};
  }
 };
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1460,height:1050}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await fixture(page,{version:'24',extend});
  await page.locator('#wire19Open').click();
  const click=id=>page.locator('#'+id).click();
  const select=(id,value)=>page.locator('#'+id).selectOption(value);
  const save=()=>page.evaluate(()=>lab.save());
  const take=()=>page.evaluate(()=>lab.readTake());
  const measure=()=>page.evaluate(()=>lab.measure());
  const audioDir=process.env.APEX_AUDIO_DIR;
  const audio=async name=>{
   const {wav,...metrics}=await page.evaluate(exportWav=>lab.audio(exportWav),!!(audioDir&&name));
   if(wav){
    mkdirSync(audioDir,{recursive:true});
    writeFileSync(path.join(audioDir,name+'.wav'),Buffer.from(wav,'base64'));
   }
   return metrics;
  };
  const history=()=>page.evaluate(()=>lab.history());
  const storage=()=>page.evaluate(()=>lab.storage());
  const physics=()=>page.evaluate(()=>lab.physics());
  const roll=async(family,seed,anchor)=>{
   await select('behaviorFamily',family);
   await page.locator('#wireRollSeed').fill(String(seed));
   await select('characterAnchor',anchor);
   await click('wireTotalRandomize');
   assert.equal((await take()).family,family,await page.locator('#characterStatus').textContent());
  };
  console.log('Rendering the reference drive through engine FX.');
  const baseline=await save(),beforeAudio=await audio('reference'),beforePhysics=await physics();
  const demonstrations=[
   ['strain',47,'Rusted barge','labourDrive',2,0],
   ['shift',73,'Rally kei','treble',9,2],
   ['rolling',119,'Luxury waft','bass',13,0]
  ];
  const results=[];
  for(const [family,seed,anchor,target,active,band] of demonstrations){
   const previousHistory=await history(),saved=await storage();
   await roll(family,seed,anchor);
   const b=await take(),m=await measure();
   assert.equal(m.targets[0].id,target);
   assert.deepEqual(await save(),baseline);
   assert.deepEqual(await physics(),beforePhysics);
   for(let i=0;i<2;i++){
    await click('characterA');assert.deepEqual((await take()).graph,baseline.wireGraph);
    assert.deepEqual((await take()).values,[]);
    await click('characterB');assert.deepEqual(await take(),b);
   }
   console.log('Rendering '+family+' through engine FX.');
   const afterAudio=await audio({strain:'take-2',shift:'take-3',rolling:'take-1'}[family]);
   const change=i=>afterAudio.windows[i].db[band]-beforeAudio.windows[i].db[band];
   const eventContrast=change(active)-change(0);
   assert(Math.abs(eventContrast)>1.1,JSON.stringify({family,eventContrast}));
   for(const i of m.windows.quiet)assert(Math.abs(change(i)-change(0))<1.1,JSON.stringify({family,i,change:change(i)}));
   assert(afterAudio.peak<.8&&afterAudio.peak>.015);
   assert(afterAudio.jump<.19);
   assert(afterAudio.windows.every(w=>w.rms>.018&&w.rms<.2&&Math.max(...w.db)-Math.min(...w.db)<20));
   results.push({family,target,system:m.system,peak:afterAudio.peak,maxSampleStep:afterAudio.jump,
    activeRms:[beforeAudio.windows[active].rms,afterAudio.windows[active].rms],eventContrast,
    quietContrasts:m.windows.quiet.map(i=>change(i)-change(0)),graph:b.graph});
   await click('characterDiscard');
   assert.deepEqual(await save(),baseline);
   assert.deepEqual((await take()).graph,baseline.wireGraph);
   assert.deepEqual(await history(),previousHistory);
   assert.equal(await storage(),saved);
   await roll(family,seed,anchor);assert.deepEqual(await take(),b);
   await click('characterDiscard');
  }
  await roll('strain',47,'Rally kei');
  assert.notDeepEqual((await take()).graph,results[0].graph);
  await click('characterDiscard');

  // Verify a lock across an indirect dependency on another unlocked control.
  // treble -> mid -> boomGain crosses sections, so the two drivers stay intact.
  const protectedGraph={version:2,nodes:[],links:[
   {source:'treble',target:'mid',port:'in',muted:false},
   {source:'mid',target:'boomGain',port:'in',muted:false}
  ]};
  await page.evaluate(({p,g})=>lab.load({...p,wireGraph:g}),{p:baseline,g:protectedGraph});
  const lockedBase=await save();
  await page.getByLabel('Lock Cabin').check();
  await roll('strain',47,'Rusted barge');
  const lockedTake=await take();
  assert.deepEqual(lockedTake.graph.links.slice(0,2),protectedGraph.links);
  assert(!lockedTake.values.some(([id])=>['bass','boomGain','labourBass','coastLevel','treble'].includes(id)));
  await click('characterKeep');
  const kept=await save();
  assert.deepEqual(kept.wireGraph,lockedTake.graph);
  for(const id of ['bass','boomGain','labourBass','coastLevel','treble'])assert.equal(kept.settings[id],lockedBase.settings[id]);
  for(const [id,value] of lockedTake.values)assert.equal(Number(kept.settings[id]),value);
  assert.deepEqual(kept.vehicle,lockedBase.vehicle);
  await page.keyboard.press('Control+z');assert.deepEqual(await save(),lockedBase);
  await page.keyboard.press('Control+Shift+z');assert.deepEqual(await save(),kept);
  await page.evaluate(p=>lab.load(p),kept);assert.deepEqual(await save(),kept);

  await page.getByLabel('Lock Cabin').uncheck();
  await page.evaluate(p=>lab.load(p),baseline);
  await page.evaluate(()=>lab.prepareLayers());
  await roll('shift',73,'Rally kei');assert.equal((await measure()).targets[0].id,'rbLevel');
  await click('characterDiscard');
  await roll('rolling',119,'Luxury waft');assert.equal((await measure()).targets[0].id,'coastLevel');
  await click('characterDiscard');

  await page.locator('#wireRollSeed').fill('17');
  await click('wireWildWiring');
  assert.match(await page.locator('#wireRollLast').textContent(),/Wild Wiring · Seed 17/);
  const wild=await save();assert(wild.wireGraph.links.length);
  assert.deepEqual(wild.settings,baseline.settings);
  console.log('Rendering the Wild Wiring comparison through engine FX.');
  const wildAudio=await audio();
  const wildContrasts=demonstrations.map(([, , , ,active,band])=>
   wildAudio.windows[active].db[band]-beforeAudio.windows[active].db[band]-
   (wildAudio.windows[0].db[band]-beforeAudio.windows[0].db[band]));
  await page.keyboard.press('Control+z');assert.deepEqual(await save(),baseline);
  const coverage=await page.evaluate(()=>lab.auditTotalRandomize());
  assert(coverage.targets.length>80&&coverage.sources.length>80);
  await page.locator('#wire19Panel summary').getByText('Presets',{exact:true}).click();
  await select('wireRecipe','boom');await click('wireRecipeApply');
  assert((await save()).wireGraph.links.some(l=>l.target==='boomGain'));
  // V23 global preset files share the same schema.
  await page.evaluate(p=>lab.load({...p,app_version:23}),wild);
  assert.deepEqual(await save(),wild);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({baseline:{peak:beforeAudio.peak,maxSampleStep:beforeAudio.jump},results,wild:{contrasts:wildContrasts,peak:wildAudio.peak,nodes:wild.wireGraph.nodes.length,links:wild.wireGraph.links.length,targets:coverage.targets.length,sources:coverage.sources.length}},null,2));
  console.log('V24 audition, lock dependencies, deterministic generation, layers, Keep/Undo, presets and offline engine audio passed.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
