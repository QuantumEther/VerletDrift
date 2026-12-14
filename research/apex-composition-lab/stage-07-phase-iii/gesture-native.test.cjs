'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

const root = path.resolve(__dirname,'../../..');
const entry = 'research/apex-composition-lab/stage-07/index.html';
const presetName = 'Experiment C · Signed throttle and gesture flags';
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const injection = `window.gestureTestHost = {
  WIRE19,wireSignals,wireEvaluate,wireExportGraph,wireChange,studio,presetSnapshot,presetApply
};`;
const server = http.createServer((req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  const file = path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()){
    return res.writeHead(404).end();
  }
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css'};
  res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
  const data = fs.readFileSync(file);
  res.end(path.relative(root,file)===entry ? data.toString().replace(anchor,anchor+injection) : data);
});
async function verify(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl']
  });
  try{
    const page=await browser.newPage({viewport:{width:1500,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    await page.goto(`http://127.0.0.1:${server.address().port}/${entry}`);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.locator('#studioImportFile').setInputFiles(path.join(__dirname,'gesture-native-preset.json'));
    await page.locator('#studioPatchName').filter({hasText:presetName}).waitFor();
    const readings=await page.evaluate(()=>{
      const h=gestureTestHost;
      let opening=0;
      h.wireSignals.get('throttle').read=()=>opening;
      const studioEdge=h.studio.links().find(edge=>edge.target==='e3-signed');
      const sample=(openingSample,elapsed)=>{
        opening=openingSample;
        h.wireEvaluate(Math.min(.05,elapsed),elapsed);
        const v=h.WIRE19.values;
        return [v.get('node-typedRate-1'),v.get('node-opening-fast'),v.get('node-lift-fast'),
          v.get('node-opening-flag'),v.get('node-lift-flag'),h.studio.signalMotion(studioEdge).raw];
      };
      const capture=h.presetSnapshot();
      const initial=sample(0,.02);
      const press=sample(.5,.05);
      const lift=sample(.2,.03);
      const steady=sample(.2,.03);
      const disabled=h.wireExportGraph();
      disabled.nodes.find(node=>node.id==='node-detector-enabled').operation.constant.value=false;
      if(!h.wireChange(disabled))throw Error(h.WIRE19.panel.status.textContent);
      const ungated=sample(.4,.02);
      h.presetApply(capture);
      const roundTrip=JSON.stringify(h.presetSnapshot())===JSON.stringify(capture);
      return {initial,press,lift,steady,ungated,roundTrip};
    });
    for(const [key,expected] of Object.entries({
      initial:[0,false,false,false,false,0],press:[10,true,false,true,false,1000],
      lift:[-10,false,true,false,true,-1000],steady:[0,false,false,false,false,0],
      ungated:[10,true,false,false,false,1000]
    })){
      readings[key].forEach((actual,index)=>{
        if(typeof actual==='number')assert.ok(Math.abs(expected[index]-actual)<1e-9,key);
        else assert.equal(actual,expected[index],key);
      });
    }
    assert.equal(readings.roundTrip,true);
    await page.goto(`http://127.0.0.1:${server.address().port}/research/apex-composition-lab/stage-07-phase-iii/gesture.html`);
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('1 one-shot events'));
    await page.locator('#cadence').selectOption('gap');
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('0 one-shot events'));
    await page.locator('#cadence').selectOption('steady');
    await page.locator('#scenario').selectOption('Repeated blips');
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('2 one-shot events'));
    await page.locator('#enable').uncheck();
    await page.waitForFunction(()=>document.getElementById('status').textContent.includes('0 one-shot events'));
    assert.deepEqual(errors,[]);
    const result={ chromium:browser.version(), preset:presetName, readings, labInteraction:true, errors };
    if(process.env.APEX_PHASE3_WRITE)fs.writeFileSync('gesture-native-results.json',JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result,null,2));
  }finally{await browser.close();}
}
verify().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
