'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base=process.env.APEX_ROOT||'http://127.0.0.1:4514/research/apex-composition-lab/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(20000)
  const report={browser:browser.version(),source:'Generated engine fixture · W key',errors:[]}
  page.on('pageerror',error=>report.errors.push(error.message))
  await page.goto(base+'stage-08/?view=instruments')
  await page.waitForSelector('.inst-detail h1')
  for(const slug of ['condition','rods','rpm','pitch','filter']){
    await page.locator('#active').click()
    await page.locator('.inst-results [data-id="'+slug+'"]').click()
    await page.locator('.inst-detail').getByRole('button',{name:'Open',exact:true}).click()
    if(slug==='condition'){
      await page.locator('#power').click()
      await page.waitForFunction(()=>window.stage08.api.session.snapshot().running)
    }
    await page.locator('#hear').click()
    await page.evaluate(slug=>{
      const {studio,api}=window.stage08
      window.rows=[]
      function tick(){
        const {throttle,rpm}=api.session.snapshot()
        const id={filter:'sweep',condition:'choice',pitch:'sweep',rods:'nearest',rpm:'target'}[slug]
        const measured=(studio.readFoundation('e3-'+id)??studio.readCollection('e3-'+id)).value
        const position=-3+11*throttle
        const distances=[-3,-1,3,5,8].map(x=>Math.abs(x-position))
        const expected={filter:200+7800*throttle,condition:rpm<2000&&throttle>.8?6500:640,pitch:12*throttle,rods:distances.indexOf(Math.min(...distances)),rpm:rpm/60*12}[slug]
        window.rows.push({throttle,rpm,measured,expected})
        window.measure=requestAnimationFrame(tick)
      }
      tick()
    },slug)
    await page.keyboard.down('w')
    await page.waitForTimeout(430)
    await page.keyboard.up('w')
    await page.waitForTimeout(270)
    const rows=await page.evaluate(()=>{cancelAnimationFrame(window.measure);return window.rows})
    report[slug]={frames:rows.length,low:rows.reduce((a,b)=>a.measured<b.measured?a:b),high:rows.reduce((a,b)=>a.measured>b.measured?a:b),
      maxError:Math.max(...rows.map(r=>Math.abs(r.measured-r.expected)))}
    console.log(slug,report[slug])
  }
  fs.writeFileSync(__dirname+'/drive.json',JSON.stringify(report,null,2)+'\n')
  for(const slug of ['condition','rods','rpm','pitch','filter']){
    assert(report[slug].maxError<1e-7)
    assert(report[slug].high.measured>report[slug].low.measured)
  }
  assert.deepEqual(report.errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
