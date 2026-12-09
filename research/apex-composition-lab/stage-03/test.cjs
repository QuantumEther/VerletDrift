const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const mount='/VerletDrift/';
const route=mount+'research/apex-composition-lab/stage-03/';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice(mount.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404).end();return;
  }
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const fixtureMidi=Buffer.from('4d546864000000060000000100604d54726b0000000c009045646080450000ff2f00','hex');
function wav(){
  const length=4000,sr=8000,b=Buffer.alloc(44+length*2);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);
  b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(length*2,40);
  for(let i=0;i<length;i++)b.writeInt16LE(Math.round(12000*Math.sin(2*Math.PI*240*i/sr)),44+i*2);
  return b;
}

async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-webgl','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1512,height:1020}});
    page.setDefaultTimeout(14000);
    await page.addInitScript(()=>{
      const tracked=new WeakSet(),create=AudioContext.prototype.createOscillator,write=AudioParam.prototype.setTargetAtTime;
      window.testBend=0;
      AudioContext.prototype.createOscillator=function(...args){const oscillator=create.apply(this,args);tracked.add(oscillator.detune);return oscillator;};
      AudioParam.prototype.setTargetAtTime=function(value,...args){
        if(tracked.has(this))window.testBend=Math.max(window.testBend,value);
        return write.call(this,value,...args);
      };
    });
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    const q=id=>page.locator('#'+id),card=id=>page.locator('[data-endpoint="e3-'+id+'"].wire-canvas-card');
    const listen=(name,node='bell')=>card(node).getByRole('button',{name,exact:true}).click();
    const wait=(id,re)=>page.waitForFunction(([id,source])=>new RegExp(source).test(document.getElementById(id)?.textContent),[id,re.source]);
    const peak=()=>page.waitForFunction(()=>document.getElementById('studioMeter').value>.0006);
    const load=async i=>{await q('studioDemos').selectOption(String(i));await q('studioLoadDemo').click();};
    const importFile=(name,data)=>q('studioImportFile').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    const download=async()=>{
      const [file]=await Promise.all([page.waitForEvent('download'),q('studioExport').click()]);
      return JSON.parse(fs.readFileSync(await file.path(),'utf8'));
    };
    await q('studioWelcome').click();
    assert.deepEqual(errors,[]);
    await page.waitForFunction(()=>document.querySelectorAll('.wire-canvas-line[data-studio-type]').length===5);
    await listen('Audition');await wait('studioStatus',/excitation 0\.22/);await peak();
    await wait('studioLive',/1 voices/);
    await q('studioSilence').click();await wait('studioLive',/0 voices/);
    await q('studioDrive').click();
    await wait('statusText',/^RUNNING$/);
    await q('studioGear').click();await wait('studioStatus',/Gear engagement.*gear 1.*excitation/);await peak();
    await q('studioNeutral').click();
    await wait('studioLive',/· N ·/);
    await q('studioSilence').click();
    if(process.env.APEX_SCREENSHOTS){
      await page.locator('.wire-canvas-name').filter({hasText:'Modal resonator'}).first().click();
      await q('wireFit').click();await page.waitForTimeout(180);
      await page.screenshot({path:path.join(__dirname,'torque-bell.png')});
    }

    await load(1);
    await listen('Audition');await peak();await wait('studioLive',/1 voices/);
    const old=await q('studioStatus').getAttribute('data-event');
    await q('e4Throttle').hover();await page.mouse.down();
    await page.waitForFunction(()=>Number(document.querySelector('[data-endpoint="e3-bend"].wire-canvas-card output')?.textContent)>2);
    await page.waitForFunction(()=>window.testBend>200);
    await page.mouse.up();
    assert.equal(await q('studioStatus').getAttribute('data-event'),old,'Live bend must not retrigger');
    await wait('studioLive',/1 voices/);
    await q('studioSilence').click();

    await load(3);
    await listen('Fire event','hand');await peak();await wait('studioLive',/2 voices/);
    await q('studioSilence').click();
    const before=await download();
    assert.equal(before.studioPatch.links.filter(l=>l.port==='audio').length,5);
    const output=card('out').locator('[data-jack=in][data-port=audio]');
    const src=card('gain').locator('[data-jack=out]');
    await src.focus();await src.press('Enter');await output.click();
    await page.getByRole('button',{name:'Remove cable',exact:true}).click();
    await listen('Fire event','hand');await wait('studioStatus',/Connect Audio out/);
    await q('wireCanvasBoard').focus();await page.keyboard.press('Control+z');
    await listen('Fire event','hand');await peak();
    await q('studioSilence').click();
    await page.waitForFunction(()=>[...document.querySelectorAll('.wire-canvas-line[data-studio-type]')].every(p=>p.getAttribute('d').length>15));
    const crossings=await page.evaluate(()=>{
      const cards=[...document.querySelectorAll('.wire-canvas-card')];
      return [...document.querySelectorAll('.wire-canvas-hit')].filter(p=>{
        const [from,dest]=p.dataset.route.split('>'),to=dest.split(':')[0],matrix=p.getScreenCTM();
        for(let d=0;d<p.getTotalLength();d+=3){
          const point=DOMPoint.fromPoint(p.getPointAtLength(d)).matrixTransform(matrix);
          if(cards.some(c=>{
            if([from,to].includes(c.dataset.endpoint))return false;
            const r=c.getBoundingClientRect();return point.x>r.left+1&&point.x<r.right-1&&point.y>r.top+1&&point.y<r.bottom-1;
          }))return true;
        }
        return false;
      }).map(p=>p.dataset.route);
    });
    assert.deepEqual(crossings,[],'No visible route may traverse an unrelated card');
    if(process.env.APEX_SCREENSHOTS){
      await q('wireFit').click();await page.waitForTimeout(180);
      await page.screenshot({path:path.join(__dirname,'processing-chain.png')});
    }
    const moved=card('plate').locator('.wire-canvas-name');
    await moved.scrollIntoViewIfNeeded();
    const box=await moved.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    const routeCount=await page.locator('.wire-canvas-hit').count();
    await page.keyboard.down('Alt');
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+25,y+20,{steps:5});await page.mouse.up();
    await page.keyboard.up('Alt');
    const relocated=(await download()).studioPatch.positions['e3-plate'];
    assert(relocated?.[0]>10&&relocated?.[1]>10,'Alt drag must save the moved position');
    assert.equal(await page.locator('.wire-canvas-hit').count(),routeCount);
    await card('plate').getByRole('button',{name:/Collapse or expand/}).click();
    assert((await download()).studioPatch.collapsed.includes('e3-plate'));
    await card('plate').getByRole('button',{name:/Collapse or expand/}).click();

    await load(1);
    const throttle=page.locator('.wire-canvas-card[data-endpoint=throttle] [data-jack=out]');
    const liveIn=card('bell').locator('[data-jack=in][data-port=amplitude]');
    const a=await throttle.boundingBox(),b=await liveIn.boundingBox();
    assert(a&&b);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});await page.mouse.up();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.wire-canvas-hit')).some(el=>el.dataset.route==='throttle>e3-bell:amplitude'));
    await load(3);
    const bad=structuredClone(before);
    bad.studioPatch.links=bad.studioPatch.links.filter(l=>l.source!=='e3-gain');
    bad.studioPatch.links.push({source:'e3-gain',target:'e3-sum',port:'audio'});
    await importFile('feedback.json',bad);await wait('studioStatus',/Feedback loops/);
    assert.equal((await download()).studioPatch.links.length,before.studioPatch.links.length);

    await load(4);
    await listen('Audition','sample');await wait('studioStatus',/Missing sample bank/);
    await q('studioBankFiles').setInputFiles([{name:'C4.wav',mimeType:'audio/wav',buffer:wav()},{name:'A4.wav',mimeType:'audio/wav',buffer:wav()}]);
    await wait('studioStatus',/2 samples available/);
    await q('studioMIDI').setInputFiles({name:'phrase.mid',mimeType:'audio/midi',buffer:fixtureMidi});
    await wait('studioStatus',/1 notes ready/);
    await q('studioPhrase').click();await wait('studioStatus',/MIDI 69.*A4\.wav.*root 69/);await peak();
    await q('studioSilence').click();await wait('studioLive',/0 voices/);
    await importFile('stage2.json',{version:1,name:'Stage II parity',nodes:[
      {id:'hit',kind:'manual',params:{}},{id:'bell',kind:'resonator',params:{pitch:-4,decay:4.4}}],
      links:[{from:'hit',to:'bell',port:'trigger'}]});
    await wait('studioStatus',/Loaded Stage II parity/);
    const migrated=await download();
    assert.equal(migrated.studioPatch.nodes.find(n=>n.id==='e3-bell').params.pitch,-4);
    assert(migrated.studioPatch.links.some(l=>l.port==='audio'));
    await listen('Fire event','hit');await peak();
    await q('studioSilence').click();
    const large=structuredClone(migrated), p=large.studioPatch;
    p.name='Routing load';
    p.nodes=[p.nodes[0],p.nodes.at(-1)];p.links=[];
    for(let i=0;i<8;i++){
      p.nodes.push({id:'e3-v'+i,kind:'sample',params:{}});
      p.links.push({source:'e3-hit',target:'e3-v'+i,port:'trigger'});
      let prev='e3-v'+i;
      for(let j=0;j<3;j++){
        const id='e3-processor'+i+'-'+j;
        p.nodes.push({id,kind:j===0?'lowpass':j===1?'gain':'panner',params:{}});
        p.links.push({source:prev,target:id,port:'audio'});
        prev=id;
      }
      p.links.push({source:prev,target:'e3-s2-output',port:'audio'});
    }
    const mark=Date.now();
    await importFile('routing-load.json',large);
    await page.waitForFunction(n=>document.querySelectorAll('.wire-canvas-line[data-studio-type]').length>=n&&
      [...document.querySelectorAll('.wire-canvas-hit')].every(path=>path.getAttribute('d')?.length>15),p.links.length);
    const wall=Date.now()-mark;
    await page.waitForTimeout(180);
    const draws=await page.evaluate(async()=>{
      let draws=0;
      const observer=new MutationObserver(records=>{draws+=records.length;});
      observer.observe(document.getElementById('wireCanvasStrokes'),{subtree:true,attributes:true,attributeFilter:['d']});
      await new Promise(r=>setTimeout(r,350));observer.disconnect();return draws;
    });
    assert.equal(draws,0,'Idle telemetry must not rewrite cable trajectories');
    console.log('Routing stress: '+p.nodes.length+' nodes, '+p.links.length+' cables, '+wall+' ms import-through-draw; '+draws+' idle path writes');
    assert.deepEqual(errors,[]);
    console.log('PASS stock z1 startup and accepted gear; modal output; live modulation without retrigger; edited audio routing; undo; obstacle clearance; loop rejection; local samples and MIDI; Stage II import; tail cleanup');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
