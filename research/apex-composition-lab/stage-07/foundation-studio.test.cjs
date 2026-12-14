'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../..');
const route = '/research/apex-composition-lab/stage-07/';
const entry = 'histCommit();apexSessionSetup();apexWelcome();';
const hook = 'window.phase3Test={studio,WIRE19,wireQuantity,wirePrepareGraph,wireApply,wireEvaluate,presetSnapshot,presetApply};';
const server = http.createServer((request,response) => {
  const pathname = new URL(request.url,'http://localhost').pathname;
  const name = path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if (!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile()) {
    response.writeHead(404).end();
    return;
  }
  const content = fs.readFileSync(name);
  response.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(name)]||'application/octet-stream');
  if (name.endsWith(route+'index.html')) {
    assert(content.includes(entry));
    response.end(content.toString().replace(entry,entry+hook));
  } else response.end(content);
});
(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    await page.waitForFunction(()=>window.phase3Test?.studio);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.locator('#wireToolbarAdd').click();
    await page.locator('#wireQuickSearch').fill('Typed operation');
    const options=await page.locator('#wireQuickResults option').allTextContents();
    const typedLabel=options.find(label=>label.includes('Typed operation')&&!label.includes('WIRE19'));
    assert(typedLabel,JSON.stringify(options));
    await page.locator('#wireQuickResults').selectOption({label:typedLabel});
    await page.locator('#wireQuickInsert').click();
    const count = await page.evaluate(()=>[...phase3Test.studio.nodes().values()].filter(n=>n.kind==='foundation').length);
    assert.equal(count,1);
    const picker = page.locator('[data-foundation-operation]').last();
    await picker.selectOption('add');
    await page.getByLabel('Value A default',{exact:true}).fill('0.2');
    await page.getByLabel('Value B default',{exact:true}).fill('0.3');
    await page.getByRole('button',{name:'Apply operation',exact:true}).click();
    assert.equal(await page.evaluate(()=>{
      const s=phase3Test.studio;
      const n=[...s.nodes().values()].find(row=>row.kind==='foundation');
      return s.readFoundation(n.id)?.value;
    }),.5);

    const result = await page.evaluate(()=>{
      const h=window.phase3Test,s=h.studio,m=ApexStudioModel,q=ApexQuantities;
      const typed=(id,operation)=>m.make('e3-'+id,'foundation',{operation});
      const constant=(id,value,unit,quantity)=>typed(id,{op:'constant',constant:{value,unit,quantity}});
      const duration=constant('duration',250,'ms','Duration');
      const sum=typed('sum',{op:'add',ports:{a:{unit:'s',quantity:'Duration'},b:{unit:'ms',quantity:'Duration'}},defaults:{b:100}});
      const gt=typed('gt',{op:'gt',ports:{a:{unit:'s',quantity:'Duration'}},defaults:{b:.3}});
      const choose=typed('choose',{op:'select',ports:{yes:{unit:'ratio',quantity:'Amplitude gain'}},defaults:{yes:.8,no:.3}});
      const gain=m.make('e3-gain','gain');
      const prepared=s.prepare({...m.empty(),nodes:[duration,sum,gt,choose,gain]});
      s.restore(prepared);
      s.connect(duration.id,sum.id,'a');
      s.connect(sum.id,gt.id,'a');
      s.connect(gt.id,choose.id,'condition');
      s.connect(choose.id,gain.id,'gain');
      const booleanPrevented=Boolean(s.portError(gt.id,gain.id,'gain'));
      const forgedHz=constant('forged-hz',440,'Hz','Frequency');
      let rawRejected=false;
      try {
        s.prepare({...m.empty(),nodes:[forgedHz,gain],links:[{
          source:forgedHz.id,target:gain.id,port:'gain',binding:{version:1,kind:'raw'}
        }]});
      } catch { rawRejected=true; }
      const version=s.data().version;
      const serial=JSON.parse(JSON.stringify(s.data()));
      const gainValue=s.signalMotion(s.links().find(e=>e.target===gain.id)).applied;
      s.restore(s.prepare(serial));
      const sumAfter=s.readFoundation(sum.id).value;
      const condition=s.readFoundation(gt.id).value;
      const selected=s.readFoundation(choose.id).value;
      const invalid=typed('invalid',{op:'divide',defaults:{a:1,b:0}});
      s.restore(s.prepare({...m.empty(),nodes:[invalid]}));
      const error=s.readFoundation(invalid.id);
      return {booleanPrevented,rawRejected,version,gainValue,sumAfter,condition,selected,error};
    });
    assert.equal(result.version,6);
    assert(result.booleanPrevented);
    assert(result.rawRejected);
    assert(Math.abs(result.sumAfter-.35)<1e-12);
    assert.equal(result.condition,true);
    assert.equal(result.selected,.8);
    assert.equal(result.gainValue,.8);
    assert(result.error.error);
    assert.equal(result.error.value,undefined);
    const example=JSON.parse(fs.readFileSync(path.join(__dirname,'../stage-07-phase-iii/examples/maqam-pitch-studio.json')));
    const pitch = await page.evaluate(example=>{
      const s=phase3Test.studio;
      const samples=[];
      for(const fixed of [true,false])for(const reg of [-1,0,1])for(const rpm of [0,930,1800,6500]){
        const next=structuredClone(example);
        const node=id=>next.nodes.find(n=>n.id==='e3-'+id);
        node('fixed-or-tracked').params.operation.defaults.condition=fixed;
        node('register-factor').params.operation.defaults.b=reg;
        node('two-cylinder-tracked-tonic').params.operation.defaults.a=rpm;
        s.restore(s.prepare(next));
        const root=(fixed?220:Math.max(10,rpm*2/120))*2**reg;
        const targets=[0,117,471,690].map((c,i)=>({
          expected:root*2**(c/1200),actual:s.readFoundation('e3-voice-'+i+'-hz').value
        }));
        samples.push({fixed,reg,rpm,targets});
      }
      return {cases:samples.length,targets:samples.length*4,
        maxHzError:Math.max(...samples.flatMap(row=>row.targets.map(t=>Math.abs(t.expected-t.actual))))};
    },example);
    assert(pitch.maxHzError<1e-10);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({ chromium:browser.version(), graphicalCreateEdit:true, ...result, maqamPitch:pitch },null,2));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
