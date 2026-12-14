'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const { chromium }=require('playwright');
const root=path.resolve(__dirname,'../../..');
const stage='/research/apex-composition-lab/stage-07/';
const anchor='histCommit();apexSessionSetup();apexWelcome();';
const exposed='window.groupProbe={studio,WIRE19,histMove,presetSnapshot,presetApply};';
const overrides=new Map();
const media={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const filename=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile())return res.writeHead(404).end();
  const content=overrides.get(path.basename(filename))??fs.readFileSync(filename);
  res.setHeader('Content-Type',media[path.extname(filename)]||'application/octet-stream');
  res.end(url.pathname===stage?content.toString().replace(anchor,anchor+exposed):content);
});
const closeTo=(a,b)=>assert(Math.abs(a-b)<1e-12,a+' != '+b);
async function run(){
  if(process.env.APEX_GROUP_TRANSFORM==='1'){
    const transforms=await import('./groups-build.mjs');
    const edit=(source,from,to)=>{assert.equal(source.split(from).length,2,from);return source.replace(from,()=>to);};
    for(const [transform,name] of [['groupsHost','index.html'],['groupsModel','model.js'],['groupsRuntime','studio.js'],['groupsEditor','editor.js']]){
      const source=fs.readFileSync(path.join(__dirname,name),'utf8');
      overrides.set(name,transforms[transform](source,edit));
    }
  }
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});
    page.setDefaultTimeout(25000);
    await page.goto('http://127.0.0.1:'+server.address().port+stage,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.groupProbe);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.evaluate(()=>{
      const {studio}=groupProbe,m=ApexStudioModel;
      const node=(id,kind,params)=>m.make(id,kind,params);
      const link=(source,target)=>({source,target,port:'audio'});
      const patch={...m.empty(),name:'Phase IV modular instrument fixture',
        nodes:[node('e3-source','recorded'),node('e3-first','gain',{gain:.35}),
          node('e3-second','gain',{gain:.74}),node('e3-output','output')],
        links:[link('e3-source','e3-first'),link('e3-first','e3-second'),link('e3-second','e3-output')]};
      studio.restore(studio.prepare(patch));
      groupProbe.WIRE19.panel.canvas.refresh();
    });
    const select=id=>page.locator('#wireCanvasBoard [data-endpoint="'+id+'"] .wire-canvas-name').first();
    await select('e3-first').click();
    await select('e3-second').click({modifiers:['Shift']});
    await page.locator(".v-more > summary").click();
    await page.getByRole('button',{name:'Group selection',exact:true}).first().click();
    const origin=await page.evaluate(()=>{
      const {studio}=groupProbe,{groups,links}=studio.data();
      return {group:groups[0],links:links.map(e=>[e.source,e.target,e.port])};
    });
    assert.equal(origin.links.length,3);
    assert.deepEqual(origin.group.inputs,[{id:'e3-first',port:'audio'}]);
    assert.deepEqual(origin.group.outputs,['e3-second']);
    await page.evaluate(id=>{
      const {studio}=groupProbe;
      const patch=structuredClone(studio.data()),group=patch.groups[0];
      group.name='Dual gain';group.inputs[0].name='Incoming signal';group.outputNames={'e3-second':'Processed output'};
      group.parameters=[{id:'e3-first',key:'gain',name:'Performance gain',description:'A shared base',category:'Mix',main:true}];
      studio.restore(studio.prepare(patch));
      groupProbe.WIRE19.panel.canvas.refresh();
      groupProbe.WIRE19.panel.canvas.inspectNode(id);
    },origin.group.id);
    await page.locator('#wire19List').getByRole('button',{name:'New instance',exact:true}).click();
    const copied=await page.evaluate(()=>{
      const s=groupProbe.studio, data=s.data();
      return {groups:data.groups,links:data.links.length,controls:s.groupControls()};
    });
    assert.equal(copied.groups.length,2);assert.equal(copied.links,4);assert.equal(copied.controls.length,2);
    const independent=copied.controls[0].nodeId!==copied.controls[1].nodeId;
    assert(independent);
    assert.equal(Object.values(copied.groups[1].outputNames)[0],'Processed output');
    const instances=await page.evaluate(()=>{
      const h=groupProbe,s=h.studio,patch=structuredClone(s.data());
      const outer={id:'grp-parent',name:'Nested instrument',description:'Two independent copies',
        members:patch.groups.map(g=>g.id), inputs:[{id:'e3-first',port:'audio'}],outputs:['e3-second'],parameters:[]};
      patch.groups.push(outer);
      s.restore(s.prepare(patch));
      h.WIRE19.panel.canvas.refresh();
      return {location:s.location(),ids:patch.groups.map(g=>g.id)};
    });
    assert.equal(instances.ids.length,3);
    await page.evaluate(id=>groupProbe.studio.revealComponent(id),'e3-first');
    await page.waitForFunction(id=>groupProbe.studio.location()===id,origin.group.id);
    await page.getByRole('button',{name:'Nested instrument',exact:true}).first().waitFor();
    await page.locator('#wireZoomOut').click();
    await page.locator('#wireZoomOut').click();
    const contextView=await page.evaluate(()=>groupProbe.WIRE19.panel.canvas.view());
    await page.getByRole('button',{name:'Patch',exact:true}).first().click();
    await page.evaluate(id=>groupProbe.studio.revealComponent(id),'e3-first');
    await page.waitForFunction(view=>Math.abs(groupProbe.WIRE19.panel.canvas.view().zoom-view.zoom)<1e-5,contextView);
    await page.evaluate(()=>groupProbe.WIRE19.panel.dialog.close());
    const dock=page.locator('.phase4-group-dock');
    await dock.locator('summary').click();
    const live=dock.getByRole('spinbutton',{name:'Performance gain'}).first();
    await live.fill('0.56');
    await live.press('Tab');
    const observed=await page.evaluate(()=>groupProbe.studio.groupControls().map(x=>x.base));
    closeTo(observed[0],.56);closeTo(observed[1],.35);
    const afterRestoration=await page.evaluate(()=>{
      const h=groupProbe,s=h.studio;
      const preset=JSON.parse(JSON.stringify(h.presetSnapshot()));
      h.presetApply(preset);
      const result=s.groupControls().map(x=>x.base);
      h.histMove(-1);
      return {saved:result,undo:s.groupControls().map(x=>x.base)};
    });
    closeTo(afterRestoration.saved[0],.56);
    closeTo(afterRestoration.saved[1],.35);
    await page.evaluate(id=>groupProbe.studio.revealComponent(id),origin.group.id);
    await page.locator('#wire19List').getByText('Reusable group library',{exact:true}).click();
    await page.locator('#wire19List').getByRole('button',{name:'Save group to library',exact:true}).click();
    assert.equal(await page.evaluate(()=>ApexGroupControls.library.list().length),1);
    assert.equal(await page.evaluate(()=>ApexGroupControls.library.get(ApexGroupControls.library.list()[0].id).groups.length),1);
    const invalidMetadata=await page.evaluate(()=>{
      const s=groupProbe.studio,patch=structuredClone(s.data());
      patch.groups[0].outputNames={'e3-missing':'Unknown'};
      try{s.prepare(patch);return false;}catch{return true;}
    });
    assert.equal(invalidMetadata,true);
    const nativeViews=[];
    const layouts=process.env.APEX_GROUP_BENCH==='1'?[[1280,800],[1440,960],[1920,1080],[2560,1440]]:[];
    for(const [width,height] of layouts){
      await page.setViewportSize({width,height});
      for(const fixture of width===1280?['small','requiem','dense']:['requiem']){
        const measure=await page.evaluate(fixture=>{
          const {studio,WIRE19}=groupProbe,m=ApexStudioModel;
          const requiem=ApexShowcase.instruments.find(item=>item.name.startsWith('Requiem of Machines'));
          if(!requiem)throw Error('Requiem fixture unavailable');
          const dense=()=>{
            const nodes=Array.from({length:48},(_,index)=>m.make('e3-dense-'+index,'gain'));
            const links=[];
            for(const gap of [1,2,4])for(let i=gap; i<nodes.length&&links.length<120; i++)
              links.push({source:nodes[i-gap].id,target:nodes[i].id,port:'audio'});
            return {...m.empty(),name:'48-node, 120-link visual stress',nodes,links};
          };
          const patch=fixture==='requiem'?requiem.patch:fixture==='dense'?dense():m.demos[0].patch;
          const start=performance.now(),candidate=studio.prepare(patch);
          const compileMs=performance.now()-start;
          const renderStart=performance.now();
          studio.restore(candidate);WIRE19.panel.canvas.refresh();
          const rebuildMs=performance.now()-renderStart;
          return {nodes:patch.nodes.length,links:patch.links.length,compileMs,rebuildMs};
        },fixture);
        await page.evaluate(()=>document.getElementById('wireFit').click());
        const viewport=await page.evaluate(()=>{
          const board=document.getElementById('wireCanvasBoard');
          return {zoom:groupProbe.WIRE19.panel.canvas.view().zoom,
            cards:board.querySelectorAll('.wire-canvas-card:not([hidden])').length,
            semanticDetail:board.dataset.detail};
        });
        assert(measure.nodes>0&&viewport.cards>0&&viewport.zoom>=.35);
        nativeViews.push({width,height,fixture,...measure,...viewport});
      }
    }
    assert.deepEqual(errors,[]);
    const results={chromium:browser.version(),externalLinksPreserved:origin.links.length,generatedInput:origin.group.inputs[0],
      generatedOutput:origin.group.outputs[0],independentInstances:independent,roundTrip:afterRestoration,nestedDepth:2,
      savedZoom:contextView.zoom,mainEdit:observed,layoutSamples:nativeViews,nativeLibrary:true,invalidMetadataRejected:invalidMetadata};
    const filename=layouts.length?'groups-layout-results.json':'groups-results.json';
    fs.writeFileSync(path.join(__dirname,'../stage-07-phase-iv',filename),JSON.stringify(results,null,2)+'\n');
    console.log(JSON.stringify(results,null,2));
  }finally{await browser.close();server.close();}
}
run().catch(error=>{console.error(error);server.close();process.exitCode=1;});
