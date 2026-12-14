'use strict';
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../..');
const shell='/research/apex-composition-lab/';
const patch=(s,key,code)=>{
  if(s.split(key).length!==2)throw Error('Instrumentation mismatch '+key);
  return s.replace(key,()=>key+code);
};
// Instrument closure access in the test server only. Production files remain byte-identical.
function instrument(file,bytes) {
  if(file.endsWith('/stage-07/index.html')) {
    let html=patch(bytes.toString(),'histCommit();apexSessionSetup();apexWelcome();',
      'window.qa={WIRE19,studio,wireQuantity,wirePorts,wireUnit,wireNewNodeId,wireExportGraph,wirePrepareGraph,wireApply,wireNodeConfig,wireLabel,wireManual,wireUnitSpec,wireUnits,wireRateInputs,wireSignals,wireKinds,presetApply,presetSnapshot,wirePinControl,wireEvaluate,wireRender};');
    return patch(html,'const candidates=new Map();',`
      window.canvasProbe={
        eligible(source,id,key){
          const old=armed;armed=source;candidates.clear();
          try{return connectionError(id,key);}
          finally{armed=old;candidates.clear();}
        },
        plan(source,target,key){
          const map=mapping(source,target,key);
          const range=map&&(explicitConversionRange(source,target,key)??suggestedRange(source,target,key));
          return connection(source,target,key,range);
        }
      };`);
  }
  if(file.endsWith('/stage-07/studio.js'))return patch(bytes.toString(),'function resetActivity(){events.clear();lastVoice.clear();}',`
    window.studioProbe={
      load(data){graph=compile(data,host.stockExists);},
      current(){return graph;},
      reset(previous){graph=previous;},
      draft(source,target,port){return connectionDraft(source,target,port).data;}
    };`);
  return bytes;
}
module.exports=async function run(stage,task) {
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    res.end(instrument(file,fs.readFileSync(file)));
  });
  await new Promise(r=>server.listen(Number(process.env.MATRIX_PORT)||0,'127.0.0.1',r));
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
    const page=await browser.newPage({viewport:{width:1660,height:1080}});
    const errors=[];
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    page.setDefaultTimeout(20000);
    const origin='http://127.0.0.1:'+server.address().port+shell;
    if(stage==='atlas'){
      await page.goto(origin+'stage-08-consolidation/connectivity/');
      await task(page.mainFrame(),page);
      if(errors.length)throw Error(errors.join('\n'));
      return;
    }
    await page.goto(origin+'stage-'+stage+'/');
    let frame=page.mainFrame();
    if(stage==='07'){
      await page.locator('#studioWelcome').click();
      await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    }else{
      await page.waitForFunction(()=>window.stage08);
      frame=await (await page.locator('#engine').elementHandle()).contentFrame();
      await frame.waitForFunction(()=>window.qa&&window.ApexAuthor);
      await page.locator('nav [data-page="editor"]').click();
      await frame.locator('#wire19Panel[open]').waitFor();
    }
    await frame.waitForFunction(()=>window.canvasProbe&&window.studioProbe&&window.qa);
    await task(frame,page);
    if(errors.length)throw Error(errors.join('\n'));
  }finally{await browser?.close();server.close();}
};
