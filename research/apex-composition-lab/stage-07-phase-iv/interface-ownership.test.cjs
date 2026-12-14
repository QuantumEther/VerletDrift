const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.PHASE4_HOST||'http://127.0.0.1:3994';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage();p.on('pageerror',error=>console.log('page error',error));
 await p.goto(base+'/research/apex-composition-lab/stage-07/index.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelector('#v15Panel iframe')?.contentWindow?.APEX_R4_LINK,null,{timeout:12000});
 const data=await p.evaluate(()=>{
  const f=document.querySelector('#v15Panel iframe');
  const doc=f.contentDocument;
  const rows=[...doc.querySelectorAll('button,input,select')].filter(el=>/(start|stop|rp(m|M)|state|vol|open|sweep|limit)/i.test(el.id)).map(el=>({
   id:el.id, label:el.getAttribute('aria-label')??el.textContent.trim().slice(0,48),
   disabled:el.disabled,inlineDisplay:el.style.display,hidden:el.hidden,
  }));
  const before={
    primary:ApexApplication.parameters.inspect('ebLevel'),
    right:ApexApplication.parameters.inspect('rbLevel'),
    imprint:ApexApplication.parameters.inspect('rbImprint'),
    resonance:ApexApplication.parameters.inspect('rbResonance'),
  };
  const amount=document.getElementById('v12Coupling'),mode=document.getElementById('v12Couple');
  mode.value='both';mode.dispatchEvent(new Event('change',{bubbles:true}));
  amount.value='.4';amount.dispatchEvent(new Event('input',{bubbles:true}));
  return {r4:{ready:f.contentWindow.APEX_R4_LINK.ready(),controls:rows},bayan:{before,after:{
   primary:ApexApplication.parameters.inspect('ebLevel'),right:ApexApplication.parameters.inspect('rbLevel'),
   imprint:ApexApplication.parameters.inspect('rbImprint'),resonance:ApexApplication.parameters.inspect('rbResonance'),
  }},radioURL:new URL('apex-radio.js',document.baseURI).href};
 });
 const embedded=Object.fromEntries(data.r4.controls.map(row=>[row.id,row]));
 assert(embedded.start?.hidden&&embedded.stop?.hidden);
 assert(embedded.rpm?.disabled&&embedded.state?.disabled&&embedded.limiter?.disabled);
 assert(embedded.vol&&!embedded.vol.disabled);
 assert.equal(data.bayan.before.primary.base,.35);
 assert.equal(data.bayan.before.right.base,.5);
 assert.equal(data.bayan.before.imprint.base,0);
 assert.equal(data.bayan.after.imprint.effective,.2);
 assert.equal(data.bayan.after.resonance.effective,.2);
 assert.equal((await p.request.get(data.radioURL)).status(),200);
 fs.writeFileSync(path.join(__dirname,'interface-ownership-results.json'),JSON.stringify(data,null,2)+'\n');
 console.log('PASS Bayan readback, R4 host ownership and existing radio URL');
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
