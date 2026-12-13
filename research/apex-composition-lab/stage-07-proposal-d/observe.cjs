const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium', args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:960}});page.setDefaultTimeout(7500)
 const url=process.env.APEX_URL||'http://127.0.0.1:3984/research/apex-composition-lab/stage-07/';
 await page.route(url,async route=>{
 const res=await route.fetch();
 await route.fulfill({response:res,body:(await res.text()).replace('histCommit();apexSessionSetup();apexWelcome();','histCommit();apexSessionSetup();apexWelcome();window.survey={WIRE19,wireSignals,wireKinds,presetSnapshot};')});
 });
 await page.goto(url)
 const registry=await page.evaluate(()=>{
 const {WIRE19,wireSignals,wireKinds,presetSnapshot}=survey,{fields,types,make,ports}=ApexStudioModel,p=presetSnapshot()
 return {controls:Object.fromEntries([...WIRE19.controls].map(([k,{name,unit,target,limits}])=>[k,{name,unit,target,limits}])),wireSignals:Object.fromEntries(wireSignals),wireKinds:Object.fromEntries(wireKinds),settings:p.settings,analysis:p.analysis,fields,types:Object.fromEntries(Object.keys(types).map(k=>[k,{...types[k],defaults:make('e3-test',k).params,ports:ports(k)}]))}
 })
 const states={},ids={},buttons=new Set()
 registry.r4=await page.frameLocator('#v15Panel iframe').locator('input[id],select[id],button[id],canvas[id]').evaluateAll(items=>Object.fromEntries(items.map(e=>[e.id,{name:(e.getAttribute('aria-label')||e.title||e.labels?.[0]?.firstChild?.textContent||e.textContent||'').trim().slice(0,60),value:e.type==='checkbox'?String(e.checked):e.value,options:e.options?[...e.options].map(o=>o.value):null,min:e.min,max:e.max,tag:e.tagName,type:e.type}])))
 async function shot(state){
 const result=await page.evaluate(()=>[...document.querySelectorAll('input,button,select,textarea,canvas,[role="button"],details>summary')].map(e=>{
 const text=n=>(n?.textContent||'').trim().replace(/\s+/g,' '),caps=n=>n.length>100?'':n
 const sec=e.closest('section,details,dialog,[role="dialog"],fieldset'),frame=e.closest('[id]:not(input,button,textarea,select,canvas,summary)');
 return {id:e.id,tag:e.tagName,type:e.type,name:caps(e.getAttribute('aria-label')||'')||caps(text(e.labels?.[0]?.firstChild))||caps(text(e.labels?.[0]))||caps(e.title||'')||caps(text(e)),title:caps(e.title||''),min:e.min,max:e.max,step:e.step,value:e.type==='checkbox'?String(e.checked):e.type==='file'?'':e.value,options:e.options?[...e.options].map(o=>o.value):null,section:caps(text(sec?.querySelector('h2,h3,summary,legend')))||sec?.id,parent:frame?.id,shown:e.checkVisibility()&&!e.closest('[inert]'),disabled:e.disabled}
 }))
 states[state]=result.length
 for(const x of result){
 if(!x.id){if(x.name)buttons.add(x.name);continue}
 if(!ids[x.id])ids[x.id]={...x,seen:state,visible:[]}
 if(x.shown)ids[x.id].visible.push(state)
 }
 console.log(state,result.length,Object.keys(ids).length)
 fs.writeFileSync('/tmp/surveyD.json',JSON.stringify({registry,states,ids,buttons:[...buttons]}))
 }
 await require('../stage-07-ui-research/automation/current.cjs')(page,shot)
 }finally{await browser.close()}
})()
