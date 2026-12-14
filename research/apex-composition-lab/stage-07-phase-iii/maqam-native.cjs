'use strict';
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../../..');
const route = '/research/apex-composition-lab/stage-07/';
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const hook = `
window.maqamNative = {
 wireSignals, wirePrepareGraph, wireQuantity, wireApply, wireEvaluate, wireRead, wireExportGraph,
 presetSnapshot,presetApply,eb7RootTarget,eb7Ratio
};`;
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server = http.createServer((request,response)=>{
  const url = new URL(request.url,'http://localhost');
  const filename = path.resolve(root,'.' + url.pathname + (url.pathname.endsWith('/')?'index.html':''));
  if (!filename.startsWith(root+path.sep)) return response.writeHead(404).end();
  try {
    const content=fs.readFileSync(filename);
    response.setHeader('Content-Type',mime[path.extname(filename)]||'application/octet-stream');
    if(url.pathname===route) {
      assert.equal(content.toString().split(anchor).length,2);
      return response.end(content.toString().replace(anchor,anchor+hook));
    }
    response.end(content);
  } catch {response.writeHead(404).end();}
});

function graph(config) {
  const rpm={unit:'rpm',quantity:'Rotational speed'};
  const hz={unit:'Hz',quantity:'Frequency'};
  const number={unit:'scalar'};
  const factor={unit:'factor',quantity:'Frequency ratio'};
  const nodes=[];
  const links=[];
  function node(id,op,settings={},inputs={}) {
    const key='node-maqam-'+id;
    nodes.push({id:key,kind:'foundation',operation:{version:1,op,...settings}});
    for (const [port,source] of Object.entries(inputs)) links.push({source,target:key,port});
    return key;
  }
  // A same-document Boolean control exposes root choice without implicit truthiness.
  // RPM → Hz mapping uses the host model's cylinder/2-revolutions firing relationship.
  const fixed = node('fixed','constant',{constant:{...hz,value:config.fixedHz}});
  const engine = node('rpm-to-firing-hz','mapRange',{
    clamp:false,ports:{a:rpm,fromLow:rpm,fromHigh:rpm,low:hz,high:hz},
    defaults:{fromLow:0,fromHigh:120,low:0,high:config.cylinders*config.ratio}
  },{a:'rpmRaw'});
  const floor = node('minimum-frequency','maximum',{ports:{a:hz,b:hz},defaults:{b:10}},{a:engine});
  const mode = node('track-rpm','constant',{constant:{unit:'bool',value:config.tracking}});
  const root = node('choose-root','select',{ports:{yes:hz,no:hz}},{condition:mode,yes:floor,no:fixed});
  const octave = node('register','power',{ports:{a:number,b:number},defaults:{a:2,b:config.register}});
  const registered = node('apply-register','multiply',{ports:{a:hz,b:number}},{a:root,b:octave});
  const cents = node('custom-cents','constant',{constant:{unit:'cents',value:config.cents}});
  const interval = node('interval-ratio','centsToRatio',{}, {a:cents});
  const pitch = node('pitch','multiply',{ports:{a:hz,b:factor}}, {a:registered,b:interval});
  return {wireGraph:{version:3,nodes,links},root:registered,pitch};
}
const variants=[
  {tracking:true,fixedHz:220,cylinders:4,ratio:4,register:0,cents:117},
  {tracking:false,fixedHz:220,cylinders:4,ratio:4,register:1,cents:471},
  {tracking:true,fixedHz:220,cylinders:6,ratio:5.5,register:-1,cents:-173.64}
];

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    await page.waitForFunction(()=>window.maqamNative);
    const trials = variants.map(config=>({config,...graph(config)}));
    const output=await page.evaluate(trials=>{
      const h=window.maqamNative;
      const rpmSource=h.wireSignals.get('rpmRaw');
      const originalRead=rpmSource.read;
      try {
        return trials.map(({config,wireGraph,root,pitch})=>{
          const shell=h.wirePrepareGraph({...wireGraph,links:[]});
          const links=wireGraph.links.map(link=>({...link,binding:ApexQuantities.author(h.wireQuantity(link.source,undefined,shell.nodes),
            h.wireQuantity(link.target,link.port,shell.nodes))}));
          h.wireApply(h.wirePrepareGraph({...wireGraph,links}));
          const preset={...h.presetSnapshot(),name:'Maqam root and voiced pitch (scalar monitor)'};
          h.presetApply(preset);
          const restored=h.wireExportGraph();
          const samples=[0,29,30,65,930,1400,3500,6500,8000].map(rpm=>{
            rpmSource.read=()=>rpm;
            h.wireEvaluate(.02);
            const actualRoot=h.wireRead(root),actualPitch=h.wireRead(pitch);
            const expectedRoot=h.eb7RootTarget(rpm,config.cylinders,config.ratio,config.fixedHz,config.tracking?'track':'fixed',null,config.register);
            return {rpm,actualRoot,expectedRoot,actualPitch,expectedPitch:expectedRoot*h.eb7Ratio(config.cents)};
          });
          return {config,preset,restored,samples};
        });
      } finally {rpmSource.read=originalRead;}
    },trials);
    for (const trial of output) {
      assert.deepEqual(trial.restored,trial.preset.wireGraph);
      for (const sample of trial.samples) {
        assert.ok(Math.abs(sample.actualRoot-sample.expectedRoot)<1e-10,JSON.stringify(sample));
        assert.ok(Math.abs(sample.actualPitch-sample.expectedPitch)<1e-10,JSON.stringify(sample));
      }
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(__dirname,'examples','maqam-pitch-preset.json'),JSON.stringify(output[0].preset,null,2)+'\n');
    fs.writeFileSync(path.join(__dirname,'maqam-native-results.json'),JSON.stringify({browser:browser.version(),errors,trials:output.map(({config,samples})=>({config,samples})),
      maxErrorHz:Math.max(...output.flatMap(row=>row.samples.map(s=>Math.abs(s.actualPitch-s.expectedPitch)))),
      boundary:'Tests stock root calculation and cents-to-ratio at forced RPM. Preset exposes monitor pitch and does not route to an oscillator. Quantized roots and list operations remain outside the graph.'},null,2)+'\n');
    console.log('PASS native Maqam root, register and voiced pitch, 27 samples and preset round-trip');
  } finally {await browser.close();server.close();}
}
main().catch(error=>{console.error(error);server.close();process.exitCode=1;});
