const {chromium}=require('playwright'),fs=require('fs');
const base=process.env.STUDY_URL||'http://127.0.0.1:3941/';
const results={checks:[],errors:[],screens:[],geometry:[]};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
results.browser=browser.version();
try{
for(const [width,height] of [[1280,800],[1440,960],[1920,1080],[2560,1600],[1100,680],[1024,640]]){
 const p=await browser.newPage({deviceScaleFactor:width===1024?1.25:1,viewport:{width,height}});p.setDefaultTimeout(3800);
 p.on('pageerror',err=>{if(results.errors.length<10)results.errors.push(err.stack)});
 const click=sel=>p.click(sel),nav=v=>click('[data-view="'+v+'"]'),get=fn=>p.evaluate(fn);
 function check(label,value){results.checks.push({width,label,pass:!!value});if(!value)console.log(width,label,'FAIL')}
 const snap=async(name,title,reference)=>{
 const file=name+'-'+width+'.jpg';await p.screenshot({path:'shots/'+file,quality:88});
 results.screens.push({file,title,width,height,reference})
 };
 const layout=async()=>{
 const report=await get(()=>{
 const bounds=e=>e.getBoundingClientRect(),controls=Array.from(document.querySelectorAll('button,input,select,canvas')).filter(e=>e.offsetWidth&&e.offsetHeight);
 const key=e=>e.id||e.textContent.trim().slice(0,40);
 const driving=controls.filter(e=>e.closest('#bar,#strip,#cluster,#water,#field'));
 const off=driving.filter(e=>{const r=bounds(e);return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}).map(key);
 const clip=controls.filter(e=>e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2).map(key);
 const plot=document.querySelector('#daPlot');
 return {view:S.view,width:innerWidth,off,clip,scroll:workspace.scrollHeight-workspace.clientHeight,overflow:workspace.scrollWidth-workspace.clientWidth,plot:plot&&[plot.clientWidth,plot.clientHeight]}
 });results.geometry.push(report);return report
 };
 await p.goto(base+'app.html');await click('#power');await p.keyboard.press('q');check('relative gear floor',await get(()=>S.gear===0));await p.keyboard.down('w');await p.waitForTimeout(470);await p.keyboard.press('2');
 check('simultaneous rev + shift',await get(()=>S.throttle===55&&S.rpm>2200&&S.gear===2));
 const geo=await layout();check('visible controls, plot, no scroll',!geo.off.length&&!geo.scroll&&!geo.overflow&&geo.plot[0]>405&&geo.plot[1]>=155);
 await p.keyboard.up('w');await p.keyboard.down('a');await p.waitForTimeout(110);check('clutch',await get(()=>S.clutch===100));await click('#helpD');await p.keyboard.press('3');check('dialog releases + blocks',await get(()=>!S.clutch&&S.gear===2));await p.keyboard.up('a');await p.keyboard.press('Escape');
 await click('#collapseD');check('collapse',!(await p.isVisible('#daPlot')));await click('#collapseD');
 await p.locator('#field').click({position:{x:26,y:32}});check('listener',await get(()=>S.x<20&&S.y<50));
 await click('#undoD');check('undo',await get(()=>S.x===45));await click('#redoD');check('redo',await get(()=>S.x<20));
 await p.locator('#bayanD').press('ArrowRight');await nav('mixer');check('Bayan sync',await p.inputValue('#dm-ebLevel')==='0.36');
 await p.locator('#dm-vol').press('ArrowLeft');await layout();
 await nav('gallery');await p.fill('#dgSearch','Metropolitan');await p.keyboard.press('4');check('editing focus',await get(()=>S.gear===2));await p.fill('#dgSearch','Metropolitan');await click('#dgList button');
 await click('#dgAudition');check('audition separate',await get(()=>S.audition!==S.active&&S.audition));await click('#dgActivate');check('preview restores mute',await get(()=>soundD.textContent==='Sound off'));check('activate',await get(()=>S.active.startsWith('Metropolitan')&&!S.audition));await click('#dgReturn');check('return',await get(()=>S.active.startsWith('ElectroBayan')));await layout();
 await nav('cockpit');check('master sync + drive persists',await get(()=>S.master===69&&S.running&&S.gear===2));
 if(width===1440||width===1280){
 await click('#soundD');await click('[data-demand="100"]');
 for(const k of ['w','w','s','w']){await p.keyboard.down(k);await p.waitForTimeout(490);await p.keyboard.up(k);await p.waitForTimeout(440)}
 await p.keyboard.down('w');await p.waitForTimeout(210);await snap('drive','Cockpit · repeated blips and second gear','drive');
 await p.keyboard.up('w');await click('#daMark');await click('#daHold');await nav('analysis');check('mark and hold',await get(()=>document.querySelector('[data-recall]')&&/hold|frozen|resume/i.test(daStatus.textContent+daHold.textContent)));await layout();
 if(width===1440){await p.waitForTimeout(2900);await snap('analysis','Analysis · held frame and marked settings','frozen');await nav('mixer');await snap('mix','Mixer · independent gain stages','mix')}
 }
 await nav('library');await layout();await nav('studio');await p.selectOption('#gPatch',{label:'Requiem of Machines · Night procession'});await click('#gFit');await layout();
 check('real graph',await p.locator('.gn').count()===45);
 if(width===1440)await snap('real','Studio · full Requiem topology','studio');
 await p.selectOption('#gPatch',{label:'Stress · 48 nodes / 120 cables'});await click('#gFit');
 check('stress count',await p.locator('.gn').count()===48&&await p.locator('.gc').count()>=120);
 await click('#gMore');await nav('cockpit');await nav('studio');check('graph draft persists',/Stress/.test(await p.inputValue('#gPatch')));
 await click('#reviewBtn');await p.fill('#findD','ebLevel');check('feature lookup',await p.locator('#matches button').count()>0);await click('#matches button');check('context status',await get(()=>reviewLine.textContent.length>15));
 if(width===1440){
 for(const [q,selector] of [['independent resonance','#dm-rbResonance'],['right-hand reed amplitude','#gPatch'],['extended-RPM','#libFind'],['effective destination','#gCanvas']]){
 await click('#reviewBtn');await p.fill('#findD',q);await click('#matches button');check(q,await p.isVisible(selector)&&await get(()=>reviewLine.textContent.length>15))
 }
 for(const [s,v,name] of [['A','cockpit','Minimal · engine only'],['C','library','Complex · populated library'],['C','gallery','Complex · expanded collection'],['C','studio','Complex · Requiem detail'],['D','library','Recovery · missing and invalid roles'],['E','gallery','Expansion · bowed array']]){
 await p.goto(base+'app.html?session='+s+'&view='+v);await p.waitForTimeout(200);await snap(s+v,name,v);
 if(s==='C'&&v==='studio'){await p.selectOption('#gPatch',{label:'Stress · 48 nodes / 120 cables'});await click('#gFit');await snap('stress','Stress · 48 nodes and 120 links')}
 if(s==='D'){await click('#libRepair');await click('#libBad');check('retained replacement',await get(()=>S.assets.loaded.engine==='base.wav'));await click('#libReplace');check('recovery',await get(()=>S.ready&&S.assets.loaded.engine==='alternate/base.wav'))}
 }
 }
 await p.close()
}
} catch(e){results.errors.push(e.stack);console.error(e)} finally {
 await browser.close();fs.writeFileSync('validation.json',JSON.stringify(results,null,2));console.log(results.checks.length,results.errors.slice(0,1));if(results.errors.length||results.checks.some(c=>!c.pass))process.exitCode=1
}
})();
