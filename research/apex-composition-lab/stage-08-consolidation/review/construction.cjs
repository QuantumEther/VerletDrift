'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const base = process.env.APEX_ROOT || 'http://127.0.0.1:4516/research/apex-composition-lab/';

async function trial(page) {
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  const steps = [];
  const act = async (name,fn)=>{
    console.log(name);
    await fn();
    steps.push(name);
  };
  const click = (name,locator)=>act(name,()=>locator.press('Enter'));
  const press = (name,local=page) => click(name,local.getByRole('button',{name,exact:true}));
  const editor = page.frameLocator('#engine');
  const node = id => editor.locator('.wire-canvas-card[data-endpoint="'+id+'"]');
  const nav = id => page.locator('nav [data-page="'+id+'"]');
  await page.goto(base+'stage-08/');
  await page.locator('#loading').waitFor({state:'hidden'});
  await click('Instruments',nav('instruments'));
  const fresh = async () => {
    await press('New instrument');
    await press('Start empty');
    await editor.locator('#wireToolbarAdd').waitFor();
  };
  await fresh();
  for (const [term,id] of [['Throttle','Control:throttle'],['filter','Studio Audio:filter'],
    ['Manual trigger','Studio Events:manual'],['resonator','Studio Voices:resonator'],['output','Studio Audio:output']]) {
    await click('Add node',editor.locator('#wireToolbarAdd'));
    await act('Search '+term,()=>editor.locator('#wireQuickSearch').fill(term));
    const result=editor.locator('#wireQuickResults');
    if(await result.inputValue()!==id) await act('Choose '+id,()=>result.selectOption(id));
    await click('Add '+term,editor.locator('#wireQuickInsert'));
  }
  await click('Fit graph',editor.locator('#wireFit'));
  async function connect(from,to,port) {
    await click(from+' output',node(from).locator('[data-jack="out"]').first());
    await click(to+' '+port,node(to).locator('[data-port="'+port+'"]').first());
  }
  await connect('throttle','e3-filter1','cutoff');
  await click('Apply mapping',editor.locator('#a8Apply'));
  await connect('e3-manual1','e3-resonator1','trigger');
  await connect('e3-resonator1','e3-filter1','audio');
  await connect('e3-filter1','e3-output1','audio');
  const graph = () => page.evaluate(()=>{
    const {studio,win} = window.stage08;
    const patch = studio.data();
    const wire = win.ApexPersistence.wireExportGraph();
    return {nodes:patch.nodes.map(n=>n.id),links:patch.links.map(l=>[l.source,l.target,l.port]),
      wire:wire.nodes.map(n=>({id:n.id,op:n.operation?.op,low:n.operation?.defaults.low,high:n.operation?.defaults.high}))};
  });
  const before=await graph();
  console.log(before);
  const map = before.wire.find(n=>n.op==='mapRange');
  assert.equal(map.low,200);
  assert.equal(map.high,Number(process.env.APEX_FILTER_HIGH || 8000));
  assert.equal(before.links.length,4);
  await click('Inspect Map Range',node(map.id).locator('.wire-canvas-name').first());
  assert.match(await editor.locator('#wireDependencies').textContent(), /Downstream \(2\)/);
  await page.screenshot({path:__dirname+'/built.jpg',quality:86});
  await click('Cockpit',nav('cockpit'));
  await click('Start engine',page.locator('#power'));
  await page.waitForFunction(()=>stage08.api.session.snapshot().rpm>600);
  async function measurement() {
    await click('Audition',page.locator('#hear'));
    return page.evaluate(async ()=>{
      const {studio,api}=stage08;
      const link=studio.links().find(x=>x.port==='cutoff');
      const {context,bus,processors}=studio.motionAudio();
      const tap=context.createAnalyser();
      tap.fftSize=4096;
      bus.connect(tap);
      const pcm=new Float32Array(tap.fftSize);
      let peak=0;
      try {
        for(let i=0;i<6;i++){
          await new Promise(r=>setTimeout(r,40));
          tap.getFloatTimeDomainData(pcm);
          for(const value of pcm)peak=Math.max(peak,Math.abs(value));
        }
      } finally {bus.disconnect(tap);}
      return {throttle:api.session.snapshot().throttle,cutoff:studio.signalMotion(link).applied,filterHz:processors.get(link.target).fx.frequency.value,peak};
    });
  }
  const idle=await measurement();
  await act('Hold W',()=>page.keyboard.down('w'));
  await page.waitForFunction(()=>stage08.api.session.snapshot().throttle>.7);
  const open=await measurement();
  await act('Release W',()=>page.keyboard.up('w'));
  console.log(idle,open);
  assert.ok(open.cutoff>idle.cutoff+2000 && open.filterHz>idle.filterHz+1500 && idle.peak>0 && open.peak>0);
  await click('Stop engine',page.locator('#power'));
  await click('Save',page.locator('#save'));
  await act('Name',()=>page.getByLabel('Name',{exact:true}).fill('Bell under load'));
  await press('Save on this device');
  await fresh();
  assert.equal((await graph()).nodes.length,0);
  await click('Open',page.locator('#open'));
  await press('Bell under load · Instrument');
  await press('Open file');
  await editor.locator('#wireToolbarAdd').waitFor();
  const after=await graph();
  assert.deepEqual(after,before);
  await click('Select Map Range',node(map.id).locator('.wire-canvas-name').first());
  await act('Set upper endpoint to 3200 Hz',()=>editor.getByLabel('Upper endpoint default',{exact:true}).fill('3200'));
  await press('Apply operation',editor);
  const edited=await graph();
  assert.equal(edited.wire.find(n=>n.id===map.id).high,3200);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(__dirname+'/construction.json',JSON.stringify({steps,errors,before,after,edited,idle,open},null,2)+'\n');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  page.setDefaultTimeout(35000);
  try {await trial(page);}
  catch(error) {
    await page.screenshot({path:'/tmp/phase5-construction-error.jpg'});
    throw error;
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
