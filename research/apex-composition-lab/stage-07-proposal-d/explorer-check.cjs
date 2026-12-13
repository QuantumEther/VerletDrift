const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];
 p.setDefaultTimeout(4000);
 p.on('pageerror',err=>errors.push(err.message));
 await p.goto((process.env.D_URL||'http://127.0.0.1:3984/research/apex-composition-lab/stage-07-proposal-d/')+'explorer.html');
 const counts=await p.evaluate(()=>({
  results:document.querySelectorAll('#results button').length,
  unique:new Set(features.map(x=>x.id)).size,
  families:new Set(features.map(x=>x.prior)).size,
  incomplete:features.filter(x=>Object.values(x).some(v=>typeof v!=='string'||!v)||!x.view||!x.destination).map(x=>x.id),
  overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight
 }));
 assert.equal(counts.results,counts.unique);
 assert.equal(counts.families,124);
 assert.deepEqual(counts.incomplete,[]);
 assert.equal(counts.overflow,false);
 const journeys={};
 for(const [query,id] of [['rbLevel','param-rbLevel'],['extended rpm','param-highFile'],['independent resonance','param-rbResonance'],['effective','op-101'],['omitted workflow','action-lazy-connect']]){
  await p.click('[data-q="'+query+'"]');await p.click('#'+id);
  const target=await p.getAttribute('#details .btn','href');
  assert.ok(target.endsWith('&id='+id));journeys[query]=target;
 }
 for(const [query,id] of [['right-hand reed amplitude','studio-body-amplitude'],['extended-RPM','param-highFile'],['effective destination','op-101']]){
  await p.fill('#query',query); assert.ok(await p.locator('#'+id).count()); journeys[query]=id;
 }
 await p.click('#clear');await p.selectOption('#status',{label:'Unresolved'});
 assert.equal(await p.locator('#results button').count(),6);
 assert.deepEqual(errors,[]);
 console.log({counts,journeys});fs.writeFileSync('explorer-results.json',JSON.stringify({counts,journeys,errors},null,2));
 }finally{await b.close()}
})();
