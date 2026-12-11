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
    const tasks={
      duration:[['node-time','node-convert','in']],
      fanout:[['node-accel','node-magnitude','in'],['node-magnitude','node-left','in'],['node-magnitude','node-right','in']],
      hybrid:[['node-time','e3-delay','time'],['e3-fire','e3-sample','trigger'],['e3-sample','e3-delay','audio'],['e3-delay','e3-output','audio']]
    };
    async function reset(task){
      await page.evaluate(task=>{
        const h=testHost,{empty,make}=ApexStudioModel;
        const duration={id:'node-time',kind:'constant',unit:'ms',value:250};
        const magnitude={id:'node-magnitude',kind:'magnitude',referenceUnit:'rpm/s'};
        const map=id=>({id,kind:'map',inputUnit:'scalar',unit:'scalar',fromLow:-1,fromHigh:1,toLow:-1,toHigh:1});
        const nodes=task==='fanout'?[{id:'node-accel',kind:'constant',unit:'rate:rev/s',value:.005},magnitude,map('node-left'),map('node-right')]:
          task==='duration'?[duration,{id:'node-convert',kind:'map',inputUnit:'s',unit:'s',fromLow:0,fromHigh:1,toLow:0,toHigh:1}]:[duration,{id:'node-other-time',kind:'constant',unit:'ms',value:125}];
        h.wireApply(h.wirePrepareGraph({version:3,nodes,links:[]}));
        const studioNodes=task==='hybrid'?[make('e3-delay','delay'),make('e3-output','output'),make('e3-fire','manual'),make('e3-sample','sample')]:[];
        h.studio.restore(h.studio.prepare({...empty(),name:'Authoring trial',nodes:studioNodes}));
        document.querySelector('#wireFit').click();
      },task);
    }
    async function nativeLink(source,target,port){
      const socket=(id,jack,key='')=>page.locator('#wireCanvasBoard [data-endpoint="'+id+'"][data-jack="'+jack+'"]'+
        (key?'[data-port="'+key+'"]':'')).filter({visible:true}).first();
      await socket(source,'out').press('Enter');
      await socket(target,'in',port).press('Enter');
    }
    const dialog=page.getByRole('dialog',{name:'Graph overview'});
    const open=async()=>{
      await page.getByRole('button',{name:'Graph overview',exact:true}).click();
      await dialog.getByText('Connect ports',{exact:true}).click();
    };
    const selectors=()=>[dialog.getByLabel('Source output'),dialog.getByLabel('Destination input')];
    async function trialLink(source,target,port){
      const [from,to]=selectors();
      await from.selectOption(source);
      await to.selectOption(target+'|'+port);
      await dialog.getByRole('button',{name:'Connect',exact:true}).click();
      assert.equal(await dialog.locator('.apex-overview-trial [role=status]').textContent(),'Cable connected.');
    }
    const records={};
    for(const [task,links] of Object.entries(tasks)){
      const samples={native:[],overview:[]};
      const results={};
      for(let pass=0;pass<4;pass++){
        for(const mode of pass%2?['overview','native']:['native','overview']){
          await reset(task);
          const start=performance.now();
          if(mode==='overview')await open();
          for(const [source,target,port] of links){
            if(mode==='overview')await trialLink(source,target,port);else await nativeLink(source,target,port);
          }
          if(mode==='overview')await dialog.getByRole('button',{name:'Close',exact:true}).click();
          samples[mode].push(Math.round(performance.now()-start));
          results[mode]=await page.evaluate(task=>{
            const h=testHost,patch=h.presetSnapshot();
            return {wire:patch.wireGraph,studio:patch.studioPatch,value:task==='duration'?h.WIRE19.values.get('node-convert'):
              task==='fanout'?['node-left','node-right'].map(id=>h.WIRE19.values.get(id)):
              h.studio.signalMotion(h.studio.links().find(l=>l.target==='e3-delay'&&l.port==='time')).applied};
          },task);
          assert.equal(results[mode].wire.links.length+results[mode].studio.links.length,links.length);
        }
        assert.deepEqual(results.overview,results.native);
      }
      const median=values=>{const sorted=[...values].sort((a,b)=>a-b);return (sorted[1]+sorted[2])/2;};
      records[task]={cables:links.length,value:results.overview.value,
        nativeActions:2*links.length,overviewActions:3*links.length+3,
        nativeMedianMs:median(samples.native),overviewMedianMs:median(samples.overview),samples};
    }
    assert.equal(records.duration.value,.25);
    assert(records.fanout.value.every(n=>Math.abs(n-.3)<1e-12));
    assert.equal(records.hybrid.value,.25);
    const before=await page.evaluate(()=>testHost.presetSnapshot());
    await open();
    const [from,to]=selectors();
    await from.selectOption('e3-sample');await to.selectOption('e3-delay|time');
    assert(await dialog.getByRole('button',{name:'Connect',exact:true}).isDisabled());
    assert.match(await dialog.locator('.apex-overview-trial [role=status]').textContent(),/compatible|signal/i);
    await from.selectOption('e3-delay');await to.selectOption('e3-output|audio');
    assert(await dialog.getByRole('button',{name:'Connect',exact:true}).isDisabled());
    await dialog.getByRole('button',{name:'Close',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>testHost.presetSnapshot()),before);
    await open();
    const [replacement,occupied]=selectors();
    await replacement.selectOption('node-other-time');
    await occupied.selectOption('e3-delay|time');
    assert.match(await dialog.locator('.apex-overview-trial [role=status]').textContent(),/Replaces the cable/);
    await trialLink('node-other-time','e3-delay','time');
    await dialog.getByRole('button',{name:'Close',exact:true}).click();
    const undo=await page.evaluate(()=>{
      const h=testHost;
      const current=()=>h.studio.signalMotion(h.studio.links().find(l=>l.target==='e3-delay'&&l.port==='time')).applied;
      const after=current();
      h.histMove(-1);const previous=current();
      h.histMove(1);const redo=current();
      h.histMove(-1);
      return {after,previous,redo};
    });
    assert.deepEqual(undo,{after:.125,previous:.25,redo:.125});
    const played=await page.evaluate(async()=>{
      const h=testHost;
      return new Promise(resolve=>{
        h.WIRE19.panel.dialog.addEventListener('apex-signal-event',event=>resolve(event.detail),{once:true});
        h.studio.action(h.studio.nodes().get('e3-fire')).click();
      });
    });
    assert(played.accepted);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({chromium:browser.version(),tasks:records,serializedParity:true,undo,hybridEventAccepted:true},null,2));
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
