const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype;
   window.counts={};
   for(const name of ['clearRect','putImageData','fillRect','drawImage']) {
     const f=proto[name];
     proto[name]=function(...args){
       const key=this.canvas.id+'.'+name;
       if(['scope','gauge','specCanvas'].includes(this.canvas.id))counts[key]=(counts[key]??0)+1;
       return f.apply(this,args);
     }
   }
 });
 await page.goto(process.argv[2]||'http://127.0.0.1:3789/research/apex-composition-lab/stage-07/');
 await page.locator('#studioWelcome').click();
 if(process.argv.includes('--drive')){
  await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
  await page.locator('#studioDrive').click();
  await page.waitForFunction(()=>document.querySelector('#statusText').textContent==='RUNNING');
 }
 for(const kind of ['Gallery','Patch Studio','Cockpit']){
   await page.getByRole('button',{name:kind,exact:true}).click();
   await page.waitForTimeout(300);
   console.log(kind,await page.evaluate(async()=>{
    window.counts={};
    const t=performance.now();
    const modal=document.querySelector('dialog[open]')?.id;
    let frames=0;
    await new Promise(resolve=>requestAnimationFrame(function f(ts){frames++;if(ts-t>=1000)resolve();else requestAnimationFrame(f)}));
    return {modal,frames,counts,dt:performance.now()-t,engine:document.querySelector('#statusText').textContent,analyser:document.querySelector('#specHealth').textContent};
   }));
 }
 }finally{await browser.close()}
})();
