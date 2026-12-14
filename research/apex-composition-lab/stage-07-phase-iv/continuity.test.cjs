'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const { chromium } = require('playwright');
const url = process.env.APEX_PHASE4_URL || 'http://127.0.0.1:3994/research/apex-composition-lab/stage-07/';
const seconds = Number(process.env.APEX_CONTINUITY_SECONDS || '600');
if(!Number.isFinite(seconds)||seconds<2||seconds>600)throw Error('Choose a wall-clock test length of 2–600 seconds');
const moduleSource = `
class ContinuityProcessor extends AudioWorkletProcessor {
  constructor(){super();this.total=0;this.reset();this.previous=null;this.lastFrame=null;}
  reset(){this.count=0;this.squares=0;this.peak=0;this.clipped=0;this.silent=0;this.silentRun=0;this.maxSilent=0;this.gap=0;this.jump=0;}
  process(inputs){
    const pcm=inputs[0]?.[0],size=pcm?.length??128;
    if(this.lastFrame!==null)this.gap+=Math.max(0,currentFrame-this.lastFrame);
    this.lastFrame=currentFrame+size;
    let blockPeak=0;
    for(let index=0;index<size;index++){
      const value=pcm?.[index]??0;
      this.squares+=value*value;
      blockPeak=Math.max(blockPeak,Math.abs(value));
      if(Math.abs(value)>=.999)this.clipped++;
      if(this.previous!==null)this.jump=Math.max(this.jump,Math.abs(value-this.previous));
      this.previous=value;
    }
    if(blockPeak<1e-5){this.silent+=size;this.silentRun+=size;this.maxSilent=Math.max(this.maxSilent,this.silentRun);}
    else this.silentRun=0;
    this.peak=Math.max(this.peak,blockPeak);
    this.count+=size;
    this.total+=size;
    if(this.count>=sampleRate){
      this.port.postMessage({time:currentTime,frames:this.count,peak:this.peak,clipped:this.clipped,
        rms:Math.sqrt(this.squares/this.count),silenceFrames:this.silent,longestSilentFrames:this.maxSilent,gapFrames:this.gap,maxStep:this.jump});
      const carried=this.silentRun;
      this.reset();
      this.silentRun=carried;
    }
    return true;
  }
}
registerProcessor('continuity-phase4',ContinuityProcessor)
`;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.stack));
    const digests={};
    page.on('response',async response=>{
      const pathname=new URL(response.url()).pathname;
      if(!pathname.includes('/stage-07/')||!(/\.(html|js)$/.test(pathname)||pathname.endsWith('/')))return;
      try{digests[pathname]=crypto.createHash('sha256').update(await response.body()).digest('hex');}catch{}
    });
    await page.route(url,async route=>{
      const response=await route.fetch();
      const content=await response.text();
      const entry='histCommit();apexSessionSetup();apexWelcome();';
      assert(content.includes(entry));
      await route.fulfill({response,body:content.replace(entry,entry+
        'window.continuityHost={STATE,studio,WIRE19,wireRead,fixture:()=>raw,audio:()=>({AC,MASTER,output:SPEC.nodes.get("final")??MASTER})};')});
    });
    await page.goto(url);
    await page.waitForFunction(()=>window.continuityHost?.studio);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.locator('#studioDrive').click();
    await page.waitForFunction(()=>window.continuityHost.STATE.mode==='running',{},{timeout:20000});
    await page.waitForTimeout(1800);
    const sampleRate=await page.evaluate(async source=>{
      const h=window.continuityHost;
      const {AC,output}=h.audio();
      const blob=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      try{await AC.audioWorklet.addModule(blob);}finally{URL.revokeObjectURL(blob);}
      const tap=new AudioWorkletNode(AC,'continuity-phase4',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      const silence=AC.createGain();silence.gain.value=0;
      output.connect(tap);tap.connect(silence).connect(AC.destination);
      window.continuityMeasurement={blocks:[],tap,silence};
      tap.port.onmessage=e=>window.continuityMeasurement.blocks.push(e.data);
      return AC.sampleRate;
    },moduleSource);
    const timeline=[];
    const start=Date.now();
    const destinations=['cockpit','studio','mixer','analysis','gallery','library'];
    let cycle=0;
    while(Date.now()-start<seconds*1000){
      const action=destinations[cycle%destinations.length];
      const sample=await page.evaluate(async ({action,cycle})=>{
        const h=window.continuityHost;
        const s=h.studio;
        if(window.ApexApplication){
          await window.ApexApplication.navigation.open(action);
        }else if(action==='studio')document.getElementById('wire19Open').click();
        else if(action==='cockpit')document.querySelector('dialog[open]')?.close();
        const edit=action==='studio'&&[1,7,13].includes(cycle);
        if(edit)s.add('foundation');
        const {AC}=h.audio();
        return {edit,time:AC.currentTime,rpm:h.STATE.rpm,mode:h.STATE.mode,context:AC.state,
          master:h.wireRead('vol'),voices:s.motionAudio()?.active.size??null,view:window.ApexApplication?.navigation.current()??action};
      },{action,cycle});
      timeline.push({action,...sample});
      cycle++;
      if(cycle%10===0)console.log('Continuity progress '+Math.round((Date.now()-start)/1000)+' wall seconds');
      await page.waitForTimeout(Math.min(2600,Math.max(0,seconds*1000-(Date.now()-start))));
    }
    const wallSeconds=(Date.now()-start)/1000;
    const blocks=await page.evaluate(()=>window.continuityMeasurement.blocks);
    const results={browser:browser.version(),boundary:'Stage I generated continuous engine fixture; mono channel at final output tap, no device loopback',
      wallSeconds,sampleRate,frames:blocks.reduce((total,row)=>total+row.frames,0),count:blocks.length,blocks,timeline,digests,errors,
      maxSilenceMs:Math.max(0,...blocks.map(row=>row.longestSilentFrames))*1000/sampleRate,
      minRms:Math.min(...blocks.map(row=>row.rms)),maxStep:Math.max(...blocks.map(row=>row.maxStep)),
      audioSeconds:blocks.reduce((total,row)=>total+row.frames,0)/sampleRate,
      realtimeCoverage:blocks.reduce((total,row)=>total+row.frames,0)/sampleRate/wallSeconds,
      engineStops:timeline.filter(row=>row.mode!=='running').length};
    fs.writeFileSync(process.env.APEX_CONTINUITY_OUTPUT||'continuity-results.json',JSON.stringify(results,null,2)+'\n');
    assert.deepEqual(errors,[]);
    assert.equal(results.engineStops,0);
    assert(blocks.length>=Math.max(1,Math.floor(seconds*.90)-1));
    assert(results.maxSilenceMs<=120,'Detected sustained silence in a running-engine fixture');
    console.log(`Measured ${blocks.length} windows over ${wallSeconds}s with max silence ${results.maxSilenceMs.toFixed(2)} ms`);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
