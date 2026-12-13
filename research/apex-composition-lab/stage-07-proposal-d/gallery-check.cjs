const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
 const p=await b.newPage({viewport:{width:1280,height:800}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto((process.env.STUDY_URL||'http://127.0.0.1:3941/')+'app.html?session=E&view=gallery');
 const data=await p.evaluate(()=>{
   const count=sel=>document.querySelectorAll(sel).length;
   const result={items:count('#dgList button'),future:count('#dgParams input'),factory:{},mixer:{}};
   for(const g of apexGraphs.graphs.filter(g=>g.badge)){
     S.selected=g.name;go('gallery');
     document.querySelector('#dgBodies')?.click();document.querySelector('#dgMain').click();
     result.factory[g.id]=count('#dgParams input');
   }
   go('mixer');
   for(let i=0;i<count('.dgList button');i++){
      const b=document.querySelectorAll('.dgList button')[i],name=b.firstChild.textContent.trim();
      b.click();result.mixer[name]=count('[data-mix]');
   }
   focusMix('param-rbLevel');result.link=document.activeElement.id;
   document.querySelector('#dmBody').click();result.reed=document.activeElement.id;
   const i=document.activeElement;i.value=.04;i.dispatchEvent(new Event('change'));
   result.draft=S.params;
   document.querySelector('#dgReset').click();result.discard=S.params;
   focusMix('param-v12Couple');const c=document.getElementById('dm-v12Couple');c.value='both';c.dispatchEvent(new Event('change'));result.combined=S.params;
   return result;
 });
 assert.equal(data.items,106);assert.equal(data.future,32);assert.equal(Object.keys(data.factory).length,15);
 assert.equal(Object.keys(data.mixer).length,22);assert.equal(data.link,'dm-rbLevel');
 assert.equal(data.draft['triad/e3-bayan1-right/amplitude'],.04);assert.deepEqual(data.discard,{});
 assert.deepEqual(data.combined,{v12Couple:'both',rbResonance:.325,rbImprint:.325});
 assert.deepEqual(errors,[]);
 fs.writeFileSync('gallery-results.json',JSON.stringify(data,null,2)+'\n');
 }finally{await b.close()}
})();
