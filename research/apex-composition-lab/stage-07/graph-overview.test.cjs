'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const stage='research/apex-composition-lab/stage-07/';
const anchor='histCommit();apexSessionSetup();apexWelcome();';
const api=`window.testHost={WIRE19,studio,wireStockScope,wirePrepareGraph,wireApply,wireEvaluate,
 wireEvaluateNode,wireChange,wireQuantity,presetSnapshot,presetApply,histMove};`;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  const content=fs.readFileSync(file);
  res.end(file===path.join(root,stage,'index.html')?content.toString().replace(anchor,anchor+api):content);
});
async function run(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1500,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+stage);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    const snapshot=await page.evaluate(()=>{
      const h=testHost,{empty,make,link}=ApexStudioModel;
      const constant=id=>({id,kind:'constant',unit:'ms',value:250});
      h.wireApply(h.wirePrepareGraph({version:3,nodes:[
        constant('node-time'),
        {id:'node-convert',kind:'map',inputUnit:'s',unit:'s',fromLow:0,fromHigh:1,toLow:0,toHigh:1}
      ],links:[{source:'node-time',target:'node-convert',binding:{version:1,kind:'unit',from:'ms',to:'s',quantity:'Duration'}}]}));
      h.studio.restore(h.studio.prepare({...empty(),name:'Overview fixture',nodes:[
        make('e3-delay','delay'),make('e3-output','output'),make('e3-fire','manual'),make('e3-sample','sample')
      ],links:[
        link('node-convert','e3-delay','time'), link('e3-delay','e3-output','audio'),
        {...link('e3-fire','e3-sample','trigger'),muted:true}, link('e3-sample','e3-delay','audio')
      ],groups:[{id:'grp-delay',name:'Space',description:'Delay group',members:['e3-delay'],
        inputs:[{id:'e3-delay',port:'time'},{id:'e3-delay',port:'audio'}],outputs:['e3-delay'],parameters:[]}]}));
      return h.presetSnapshot();
    });
    const open=()=>page.getByRole('button',{name:'Graph overview',exact:true}).click();
    await open();
    const dialog=page.getByRole('dialog',{name:'Graph overview'});
    const routes=dialog.locator('[data-route]');
    assert.equal(await routes.count(),5);
    assert.match(await dialog.getByRole('status').textContent(),/5 of 5 cables · 1 WIRE19 → Studio bridges/);
    const trace=dialog.getByLabel('Trace upstream to');
    await trace.selectOption('studio:e3-output');
    assert.equal(await routes.count(),5);
    await trace.selectOption('studio:e3-sample');
    assert.equal(await routes.count(),1);
    assert.match(await routes.first().textContent(),/event.*Muted/);
    await trace.selectOption('');
    await dialog.getByLabel('Show').selectOption('wire19');
    assert.match(await routes.first().textContent(),/ms → s/);
    await dialog.getByLabel('Show').selectOption('bridge');
    assert.equal(await routes.count(),1);
    await dialog.getByRole('searchbox').fill('space time');
    assert.equal(await routes.count(),1);
    await routes.first().click();
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await page.evaluate(()=>testHost.studio.location()),'grp-delay');
    assert.equal(await page.evaluate(()=>testHost.WIRE19.panel.routeId),'node-convert>e3-delay:time');
    assert.deepEqual(await page.evaluate(()=>testHost.presetSnapshot()),snapshot);
    await open();
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(),false);
    assert.deepEqual(await page.evaluate(()=>testHost.presetSnapshot()),snapshot);
    assert.deepEqual(errors,[]);
    console.log('PASS combined routes, bridge filters, structural tracing, group reveal and unchanged preset');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
