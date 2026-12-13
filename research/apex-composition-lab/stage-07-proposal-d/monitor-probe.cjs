// Run from the proposal directory. Pass the served app.html URL as argument one.
const { chromium }=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium', args:['--no-sandbox']})
 try{
 const page=await b.newPage({viewport:{width:1280,height:800}})
 await page.goto(process.argv[2])
 await page.evaluate(()=>{
   const c=CanvasRenderingContext2D.prototype,put=c.putImageData
   window.count=0
   c.putImageData=function(...args){if(!this.canvas.isConnected)count++;return put.apply(this,args)}
 })
 await page.click('#power')
 await page.keyboard.down('w')
 for(const action of ['live','collapse','analysis','hold','resume']){
   if(action==='collapse')await page.click('#collapseD')
   if(action==='analysis')await page.evaluate(()=>go('analysis'))
   if(['hold','resume'].includes(action))await page.click('#daHold')
   await page.waitForTimeout(150)
   const start=await page.evaluate(()=>{window.count=0;return performance.now()})
   await page.waitForTimeout(1000)
   console.log(action,await page.evaluate(start=>[Math.round(performance.now()-start),count,document.querySelector('#daRead')?.textContent],start))
 }
 await page.keyboard.up('w')
 }finally{await b.close()}
})()
