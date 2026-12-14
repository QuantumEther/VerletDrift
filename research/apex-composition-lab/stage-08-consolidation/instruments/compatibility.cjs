'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.APEX_ROOT||'http://127.0.0.1:4514/research/apex-composition-lab/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(20000)
  const report={browser:browser.version(),errors:[]}
  page.on('pageerror',error=>{report.errors.push(error.message);console.error(error.stack)})
  await page.goto(base+'stage-08/?view=instruments')
  await page.waitForSelector('.inst-detail h1')
  const open=async name=>{
    await page.locator('#open').click()
    await page.locator('.inst-dialog input[type=file]').setInputFiles(path.resolve(__dirname,name))
    await page.getByRole('button',{name:'Open file',exact:true}).click()
  }
  report.catalogue=await page.evaluate(()=>{
    const {studio,win}=window.stage08
    const list=[...win.ApexShowcase.instruments,...win.ApexStudioModel.demos]
    const items=list.map(({patch})=>studio.prepare(patch).data)
    return items.map(item=>({name:item.name,version:item.version,groups:item.groups.length,unbound:item.links.filter(l=>!l.binding).length}))
  })
  await open('preset-v13.json')
  report.legacyPreset=await page.evaluate(()=>({
    volume:window.stage08.native('vol').value,
    translation:window.stage08.native('presetMigration').textContent
  }))
  console.log(report.legacyPreset)
  assert.equal(+report.legacyPreset.volume,.42)
  await page.locator('.inst-dialog').getByText('Close',{exact:true}).click()
  await open('wire-v2.json')
  report.wire=await page.evaluate(()=>window.stage08.win.ApexPersistence.wireExportGraph())
  console.log(report.wire)
  assert.equal(report.wire.links[0].source,'node-static')
  assert.equal(report.wire.links[0].binding,undefined)
  await open('bank-v4.json')
  assert.equal(await page.evaluate(()=>window.stage08.studio.data().name),'Missing second strike')
  await page.locator('#save').click()
  await page.locator('.inst-dialog select').selectOption('Project')
  await page.locator('.inst-dialog input').fill('Trial')
  await page.getByText('Save on this device',{exact:true}).click()
  await page.locator('#open').click()
  await page.getByText('Trial · Project',{exact:true}).click()
  await page.getByRole('button',{name:'Open file',exact:true}).click()
  await page.locator('.inst-dialog').getByText('Close',{exact:true}).click()
  report.project=await page.evaluate(()=>{
    const {studio,win}=window.stage08
    const saved=JSON.parse(localStorage.getItem('apex.stage08.files.v1'))[0].data
    const current=win.ApexPersistence.presetSnapshot()
    return {intact:Object.keys(current).filter(key=>JSON.stringify(saved[key])!==JSON.stringify(current[key])),missing:studio.data().banks}
  })
  console.log(report.project)
  assert.deepEqual(report.project.intact,[])
  await open('../../stage-07-phase-iv/examples/maqam-custom.json')
  report.maqam=await page.evaluate(()=>window.stage08.studio.readCollection('e3-degree-select').value)
  assert(Math.abs(report.maqam-220*Math.pow(2,117/1200))<1e-8)
  await open('../../stage-07-phase-iv/blip-factory.json')
  const blip=page.frameLocator('#engine').locator('#phase4BlipDialog')
  await blip.getByText('Imported version-1 graph',{exact:false}).waitFor()
  await blip.getByRole('button',{name:'Start generated engine fixture',exact:true}).click()
  await page.waitForFunction(()=>window.stage08.api.session.snapshot().running)
  await blip.getByRole('checkbox',{name:'Enable graph instead of legacy blip'}).check()
  await page.evaluate(()=>window.stage08.win.document.activeElement.blur())
  await page.keyboard.down('w')
  await page.waitForTimeout(45)
  await page.keyboard.up('w')
  await page.waitForFunction(()=>window.stage08.win.document.querySelector('.blip-tail')?.textContent.includes('scheduled'))
  report.trigger=await blip.locator('.blip-tail').innerText()
  assert.equal(report.trigger.match(/scheduled/g)?.length,1)
  assert.deepEqual(report.errors,[])
  fs.writeFileSync(__dirname+'/compatibility.json',JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
