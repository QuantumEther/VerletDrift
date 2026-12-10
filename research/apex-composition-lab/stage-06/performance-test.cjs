const assert=require('node:assert/strict');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const reference='4285f65152da568af63a48f16747dd03be9b96c5';
const root=path.resolve(__dirname,'../../..'),stage='/research/apex-composition-lab/stage-06/';
const cache=new Map();
let baseline=false;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  const ext=path.extname(file);
  res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'})[ext]||'application/octet-stream');
  if(baseline&&path.dirname(file)===__dirname&&['.html','.js','.css'].includes(ext)){
    if(!cache.has(file))cache.set(file,execFileSync('git',['show',reference+':'+path.relative(root,file)],{cwd:root}));
    res.end(cache.get(file));
  }else fs.createReadStream(file).pipe(res);
});
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  const url='http://127.0.0.1:'+server.address().port+stage;
  try{
    const measure=async old=>{
      baseline=old;
      const page=await browser.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{
        let cls;
        Object.defineProperty(window,'ApexStudioAudio',{get:()=>cls,set(Base){cls=class extends Base{
          constructor(...args){super(...args);if(args.length<4)window.engine=this;}
        };}});
      });
      await page.goto(url);
      await page.locator('#studioWelcome').click();
      await page.getByRole('button',{name:'Gallery',exact:true}).click();
      await page.locator('.v-instrument').filter({hasText:'Three manuals'}).getByRole('button',{name:'Open patch'}).click();
      await page.locator('#acHear').click();
      if(!old){await page.getByRole('button',{name:'Performance',exact:true}).click();await page.getByRole('dialog',{name:'APEX performance'}).getByRole('button',{name:'Close',exact:true}).click();}
      await page.waitForFunction(()=>window.engine?.host?.fft);
      const metrics=await page.evaluate(async old=>{
        const {make,empty,compile,link}=ApexStudioModel;
        async function rendered(persistent,times){
          if(!old)ApexPerformance.budget.persistent=persistent;
          const ctx=new OfflineAudioContext(2,48000*4,48000),buffer=ctx.createBuffer(1,48000,48000);
          for(let i=0;i<buffer.length;i++)buffer.getChannelData(0)[i]=.28*Math.sin(2*Math.PI*261.6256*i/48000)+.09*Math.sin(2*Math.PI*523.2512*i/48000);
          const a=new ApexStudioAudio(ctx,ctx.destination,{taps:()=>({}),listen:()=>{},fft:engine.host.fft,snapshot:()=>({running:false,speed:0})});
          a.banks.set('TITAN Church Bells',[{buffer,file:'Fixture',root:60}]);
          const bell=make('e3-bell','body',{body:'bells',direct:0,sympathy:1,damping:2.4,intensity:.7});
          const out=make('e3-out','output');
          const graph=compile({...empty(),nodes:[bell,out],links:[link(bell.id,out.id,'audio')]},()=>false);
          a.reconcile(graph);a.update(graph,(n,k)=>n.params[k]);
          const b=a.processors.get(bell.id).body;
          const clock=performance.now();
          for(let i=0;i<times;i++)b.strike(.75,60,'Musical input');
          const starts=b.hits.modal,allocationMs=performance.now()-clock;
          const snapshot={starts,independent:b.sources.size,persistent:b.modes?.size??0,rejected:a.stats.rejected,partial:a.stats.partial??0,allocationMs};
          const pcm=await ctx.startRendering();a.dispose();
          let peak=0,power=0,onset=-1;
          const ch=pcm.getChannelData(0);
          for(let i=0;i<ch.length;i++){
            const v=ch[i];if(onset<0&&Math.abs(v)>.0001)onset=i;
            peak=Math.max(peak,Math.abs(v));power+=v*v;
          }
          return {...snapshot,peak,rms:Math.sqrt(power/ch.length),onset,points:[...ch.slice(0,48000)].filter((_,i)=>i%6===0)};
        }
        const lookup=(()=>{
          const ctx=new OfflineAudioContext(1,48000,48000);
          const a=new ApexStudioAudio(ctx,ctx.destination,{taps:()=>({}),listen:()=>{},fft:engine.host.fft,snapshot:()=>({running:false,speed:0})});
          const bank=Array.from({length:24},(_,take)=>{
            const buffer=ctx.createBuffer(1,16384,48000),pcm=buffer.getChannelData(0);
            for(let i=0;i<pcm.length;i++)pcm[i]=Math.sin(2*Math.PI*(245+take*2)*i/48000)*.2;
            ApexBodies.profile(buffer,engine.host.fft);
            return {buffer,file:'Take '+take,root:60};
          });
          a.banks.set('TITAN Church Bells',bank);
          const bell=make('e3-lookup','body',{body:'bells',direct:0,intensity:0,sympathy:1});
          const graph=compile({...empty(),nodes:[bell]},()=>false);
          a.reconcile(graph);a.update(graph,(n,k)=>n.params[k]);
          const body=a.processors.get(bell.id).body;
          for(let i=0;i<12;i++)body.strike(.6,48+i,'Musical input');
          const times=[];
          for(let round=0;round<5;round++){
            const start=performance.now();
            for(let i=0;i<1500;i++)body.strike(.6,48+i%12,'Musical input');
            times.push(performance.now()-start);
          }
          a.dispose();return times.sort((a,b)=>a-b)[2];
        })();
        const single=await rendered(false,1);
        const burst=await rendered(false,240);delete burst.points;
        const persistent=old?null:await rendered(true,240);if(persistent)delete persistent.points;
        const parallel=old?null:await (async()=>{
          const buffers=Array.from({length:8},(_,i)=>{
            const b=engine.context.createBuffer(2,48000,48000);
            for(let c=0;c<2;c++)for(let k=0;k<b.length;k++)b.getChannelData(c)[k]=Math.sin(2*Math.PI*(200+i+c)*k/48000);
            return b;
          });
          const start=performance.now(),expected=buffers.map(b=>ApexModalAnalysis.get(b,engine.host.fft)),syncMs=performance.now()-start;
          const clones=buffers.map(b=>{const copy=engine.context.createBuffer(2,b.length,b.sampleRate);for(let c=0;c<2;c++)copy.copyToChannel(b.getChannelData(c),c);return copy;});
          const run=performance.now();const actual=[];
          for(let i=0;i<clones.length;i+=ApexModalAnalysis.concurrency)
            actual.push(...await Promise.all(clones.slice(i,i+ApexModalAnalysis.concurrency).map(b=>ApexModalAnalysis.prepare(b,engine.host.fft))));
          return {syncMs,workerWallMs:performance.now()-run,workerJobs:ApexModalAnalysis.stats.completed,
            workerComputeMs:ApexModalAnalysis.stats.cpuMs,exact:JSON.stringify(expected)===JSON.stringify(actual)};
        })();
        return {single,burst,persistent,parallel,lookupMedianMs:lookup};
      },old);
      assert.deepEqual(errors,[]);
      await page.close();return metrics;
    };
    const reference=await measure(true),current=await measure(false);
    assert.equal(reference.single.onset,current.single.onset);
    let maxNull=0;for(let i=0;i<reference.single.points.length;i++)maxNull=Math.max(maxNull,Math.abs(reference.single.points[i]-current.single.points[i]));
    assert(maxNull<1e-7);
    assert(current.burst.rejected<reference.burst.rejected);
    assert(current.persistent.persistent>0&&current.persistent.independent===0&&current.persistent.rejected===0);
    assert(current.parallel.exact&&current.parallel.workerJobs===8);
    delete current.single.points;delete reference.single.points;
    const page=await browser.newPage();
    await page.goto(url+'benchmark.html');
    await page.locator('#seconds').fill('4');
    const benchmark=[];
    console.log(JSON.stringify({reference,current,maxNull},null,2));
    for(const [kind,count] of [['stereo','96'],['modal','512'],['persistent','512'],['mixed','2048']]){
      await page.locator('#workload').selectOption(kind);await page.locator('#sources').selectOption(count);
      await page.locator('#run').click();
      await page.waitForFunction(()=>document.querySelector('#status').textContent==='Finished.',null,{timeout:30000});
      const [result]=JSON.parse(await page.locator('#results').textContent());
      assert(result.observedBlocks>0&&result.renderedToWallRatio>0);
      benchmark.push(result);
    }
    console.log(JSON.stringify({benchmark},null,2));
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
