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
const close=(a,b,tolerance=1e-9)=>assert(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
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
    await page.evaluate(()=>{
      const h=testHost,{empty,make,link}=ApexStudioModel;
      const constant=(id,unit,value,quantity)=>({id,kind:'constant',unit,value,quantity});
      const map=id=>({id,kind:'map',inputUnit:'scalar',unit:'scalar',fromLow:-1,fromHigh:1,toLow:-1,toHigh:1});
      h.wireApply(h.wirePrepareGraph({version:3,nodes:[
        constant('node-accel','rate:rev/s',.005),
        constant('node-negative','rate:rev/s',-.005),
        constant('node-unknown','scalar',.3),constant('node-pitch','semitones',.12),
        constant('node-old-gain','ratio',.38,'Amplitude gain'),
        map('node-left'),map('node-right')
      ],links:[{source:'node-old-gain',target:'coastLevel',binding:{version:1,kind:'raw'}}]}));
      const patch={...empty(),name:'Magnitude fan-out fixture',nodes:[
        make('e3-left','map',{min:-1,max:1,low:-1,high:1}),make('e3-right','map',{min:-1,max:1,low:-1,high:1}),
        make('e3-old-gain','gain'),make('e3-fresh-gain','gain')
      ],links:[{...link('coastLevel','e3-old-gain','gain'),binding:{version:1,kind:'raw'}}]};
      h.studio.restore(h.studio.prepare(patch));
    });
    // Exercise the real node catalog for both runtimes.
    async function insert(label){
      await page.locator('#wireToolbarAdd').click();
      await page.locator('#wireQuickSearch').fill('MagnitudeIn');
      await page.locator('#wireQuickResults').selectOption({label});
      await page.locator('#wireQuickInsert').click();
    }
    await insert('MagnitudeIn · WIRE19');
    await insert('MagnitudeIn · Studio');
    const observed=await page.evaluate(()=>{
      const h=testHost,world=h.WIRE19;
      const wire=[...world.nodes.values()].find(n=>n.kind==='magnitude').id;
      const studio=[...h.studio.nodes().values()].find(n=>n.kind==='magnitude').id;
      window.m3={wire,studio};
      const connect=(a,b,p)=>world.panel.canvas.link(a,b,p);
      connect('node-accel',wire,'in');
      connect('node-pitch','ebDetune','in');
      connect(wire,'node-left','in');
      connect(wire,'node-right','in');
      connect('node-negative',studio,'value');
      connect(studio,'e3-left','value');
      connect(studio,'e3-right','value');
      const value=id=>{
        const edge=h.studio.links().find(edge=>edge.target===id);
        return h.studio.signalMotion(edge).raw;
      };
      const stock=['node-left','node-right'].map(id=>world.values.get(id));
      const desktop=['e3-left','e3-right'].map(value);
      const saved=JSON.parse(JSON.stringify(h.presetSnapshot()));
      h.presetApply(saved);
      const restored=JSON.stringify(h.presetSnapshot())===JSON.stringify(saved);
      const rejected=h.studio.portError('node-unknown',studio,'value');
      const tampered=structuredClone(saved);
      delete tampered.studioPatch.links.find(l=>l.target===studio).binding;
      let rejection;
      try{h.presetApply(tampered);}catch(error){rejection=error.message;}
      const atomic=JSON.stringify(h.presetSnapshot())===JSON.stringify(saved);
      const versions=[saved.wireGraph.version,saved.studioPatch.version];
      const converters=h.studio.links().filter(e=>e.scale!==undefined).length+world.routes.filter(e=>e.scale!==undefined).length;
      const old=world.values.get('coastLevel');
      const rawStudio=h.studio.signalMotion(h.studio.links().find(l=>l.target==='e3-old-gain')).applied;
      const blocked=h.studio.portError('coastLevel','e3-fresh-gain','gain');
      const cents=world.values.get('ebDetune');
      const destinations=['labourThreshold','boomQ','ebDetune','eb2Resolve','wet','envAmount','coastLevel','specShadow','specMid','specHigh'];
      const metadata=Object.fromEntries(destinations.map(id=>[id,[
        h.wireQuantity(id,'in').quantity,h.wireQuantity(id,'in').unit
      ]]));
      return {stock,desktop,restored,rejected,rejection,atomic,versions,converters,old,rawStudio,blocked,cents,metadata};
    });
    for(const value of observed.stock)close(value,.3);
    for(const value of observed.desktop)close(value,-.3);
    assert.equal(observed.converters,3);
    assert(observed.restored&&observed.atomic);assert.deepEqual(observed.versions,[3,5]);
    assert.match(observed.rejected,/verified input/);assert.match(observed.rejection,/verified quantity binding/);
    close(observed.old,.38);close(observed.rawStudio,.38);close(observed.cents,12);
    assert.match(observed.blocked,/explicit Map Range/);
    assert.deepEqual(observed.metadata,{
      labourThreshold:['Rotational speed','rpm'],boomQ:['Filter quality factor','Q'],ebDetune:['Pitch interval','cents'],
      eb2Resolve:['Duration','ms'],wet:['Wet balance','ratio'],envAmount:['Reflection strength','ratio'],
      coastLevel:['Road texture blend','ratio'],specShadow:['Shadow response','percent'],
      specMid:['Midtone response','percent'],specHigh:['Highlight response','percent']
    });
    // Editing a compatible reference replaces the inlet binding in the same history step.
    for(const [domain,reference] of [['wire','rev/s²'],['studio','rev/s²']]){
      await page.evaluate(kind=>testHost.WIRE19.panel.canvas.inspectNode(m3[kind]),domain);
      await page.getByLabel('Reference unit',{exact:false}).selectOption(reference);
    }
    const edit=await page.evaluate(()=>{
      const h=testHost,edge=h.studio.links().find(l=>l.target==='e3-left');
      const input=()=>h.studio.signalMotion(edge).raw;
      const edited=[h.WIRE19.values.get('node-left'),input()];
      h.histMove(-1);const undone=input();
      h.histMove(1);const redone=input();
      const saved=h.presetSnapshot();
      saved.wireGraph.links.find(l=>l.target===m3.wire).muted=true;
      saved.studioPatch.links.find(l=>l.target===m3.studio).muted=true;
      h.presetApply(saved);
      const inactive=h.WIRE19.values.get(m3.wire)===undefined&&input()===undefined;
      return {edited,undone,redone,inactive};
    });
    close(edit.edited[0],.005);close(edit.edited[1],-.005);
    close(edit.undone,-.3);close(edit.redone,-.005);assert(edit.inactive);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({observed,edit},null,2));
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
