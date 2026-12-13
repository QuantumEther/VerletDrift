const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const inspect=require('./validation-tests.js');
const root=path.resolve(__dirname,'..');
const sizes=[[1280,800],[1440,960],[1920,1080],[2560,1600]];
const states='startup library cockpit drive collapsed mix listener frozen gallery studio inspector diagnostics'.split(' ');
async function run(capture=true){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try{
    for(const name of ['current','A','B','C']){
      if(process.argv[2]&&process.argv[2]!==name)continue;
      const baseline=name==='current';
      const workflow=require(baseline?'./current.cjs':'../proposals/'+name+'/workflow.cjs');
      for(const [width,height] of sizes){
        if(process.argv[3]&&+process.argv[3]!==width)continue;
        const id=width+'x'+height;
        const dir=path.join(root,'screenshots',name,id);
        fs.mkdirSync(dir,{recursive:true});
        const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
        page.setDefaultTimeout(7500);
        const results={browser:browser.version(),name,id,tests:[],errors:[],screens:{}};
        const check=(test,ok)=>{results.tests.push({test,ok:!!ok});if(!ok)results.errors.push(test)};
        page.on('pageerror',e=>results.errors.push(e.message));
        async function shot(key){
          await page.waitForTimeout(170);
          if(!baseline&&key==='cockpit'){
            await page.locator('#engine,#power').first().click();
            check('stopped for ignition test',await page.evaluate(()=>!sim.s.running));
            await page.keyboard.press('r');
            check('R restarts ready engine',await page.evaluate(()=>sim.s.running));
            await page.keyboard.press('7');
            check('7 selects reverse',await page.evaluate(()=>sim.s.gear===-1));
            await page.keyboard.press('n');
            const control=page.locator('[data-essential=throttle]').first();
            const r=await control.boundingBox();
            await page.mouse.move(r.x+r.width*.34,r.y+r.height*.5);
            await page.mouse.down();
            const low=await page.evaluate(()=>sim.s.throttle);
            for(const fraction of [.45,.65,.82,.6,.51,.28,.16]){
              await page.mouse.move(r.x+r.width*fraction,r.y+r.height*.5,{steps:5});
              await page.waitForTimeout(140);
            }
            check('variable throttle responds',low>0&&low<100&&await page.evaluate(v=>sim.s.throttle<v,low));
            await page.mouse.up();
            await page.waitForTimeout(650);
            check('variable throttle releases',await page.evaluate(()=>sim.s.throttle===0));
          }
          if(!baseline&&key==='gallery')check('preview is audible in model',await page.evaluate(()=>sim.s.audio&&!!sim.s.preview));
          const info=await page.evaluate(inspect);
          if(baseline)delete info.missing;
          results.screens[key]=info;
          if(capture)await page.screenshot({path:path.join(dir,key+'.jpg'),quality:91,type:'jpeg'});
          if(!baseline&&['drive','cockpit'].includes(key)){
            check(key+' essential controls in view '+info.missing.join(','),!info.missing.length);
            check(key+' no page scrolling',info.page.join(',')===[0,0,width,height].join(','));
            check(key+' waterfall visible',info.spectrum?.[2]&&info.spectrum[1]>=95);
          }
        }
        try{
          await page.goto(baseline?(process.env.APEX_URL||'http://127.0.0.1:3789/research/apex-composition-lab/stage-07/'):
            (process.env.STUDY_URL?new URL('proposals/'+name+'/',process.env.STUDY_URL).href:pathToFileURL(path.resolve(root,'proposals',name,'index.html')).href));
          await workflow(page,shot,check);
          if(!baseline){
            await page.evaluate(()=>{
              AudioContext.prototype.resume=()=>Promise.reject(new Error('simulated permission failure'));
              sim.listen(true);
            });
            const recovery=page.getByRole('button',{name:'Continue silently'});
            await recovery.waitFor();
            check('rejected audio resume reports silent state',await page.evaluate(()=>!sim.s.audio));
            await recovery.click();
          }
          for(const k of states)if(!baseline||k!=='collapsed')check('reached '+k,!!results.screens[k]);
        }catch(e){results.errors.push(e.message);console.error(e.stack)}
        finally{await page.close()}
        fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(results,null,2)+'\n');
        console.log(name,id,results.errors,Object.entries(results.screens).filter(([,v])=>v.clipped.length||v.overlap.length).map(([k,v])=>[k,v.clipped,...v.overlap]));
        if(results.errors.length)process.exitCode=1;
      }
    }
  }finally{await browser.close()}
}
module.exports={run};
if(require.main===module)run();
