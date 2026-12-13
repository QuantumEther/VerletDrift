const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage();
 await p.goto(process.env.APEX_URL||'http://127.0.0.1:8756/research/apex-composition-lab/stage-07/');
 const data=await p.evaluate(()=>{
 const controls=[...document.querySelectorAll('input[id],select[id]')].filter(i=>i.type!=='file'&&!/^(spec|wire|audit|studio|rpmMap|r2|acListen|engine$)/.test(i.id));
 const out={};
 for(const c of controls){
   const {id,type,min,max,step,value,checked}=c;
   let name=c.ariaLabel||Array.from(c.closest('label')?.childNodes??[]).filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim()||c.closest('label')?.querySelector('.wire-dial')?.ariaLabel||[...c.labels??[]].map(l=>Array.from(l.childNodes).filter(a=>a.nodeType===3).map(a=>a.textContent).join(' ').trim()).filter(Boolean)[0]||id;
   const opts=type==='select-one'?[...c.options].map(o=>[o.value,o.text]):null;
   const initial=type==='checkbox'?checked:value;
   out[id]={name,type,initial,...(min!==''?{min:+min}:{}),...(max!==''?{max:+max}:{}),...(step?{step}:{}),...(opts?{opts}:{})};
 }
 out.bodies=ApexBodies.bodies;return out;
 });
 fs.writeFileSync('catalog.js','window.mixDesk='+JSON.stringify(data)+';\n');
 } finally {await b.close()}
})();
