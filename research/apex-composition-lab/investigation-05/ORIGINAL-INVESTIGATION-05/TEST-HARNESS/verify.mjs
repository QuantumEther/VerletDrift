import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
const results={steps:[],pageErrors:[]};
p.on('pageerror',e=>results.pageErrors.push(e.message));
const open=async(path)=>{
 await p.locator('#file').setInputFiles(path);
 await p.locator('#replace').click();
};
try{
 const original=await p.evaluate(()=>pack());
 original.graph.groups[0].portSerial='invalid';
 write('EXAMPLE-PROJECTS/diagnostic-invalid-port-serial.json',JSON.stringify(original,null,2));
 await open('EXAMPLE-PROJECTS/diagnostic-invalid-port-serial.json');
 results.steps.push({case:'reopen corrupt serial',serial:await p.evaluate(()=>g.groups[0].portSerial)});
 await p.getByRole('button',{name:'Edit at 100%',exact:true}).click();
 await p.locator('[data-toggle44="reeds"]').click();
 await p.locator('[data-edit44="reeds"]').first().press('Enter');
 await p.locator('#publish42').click();
 results.steps.push({case:'publish through UI',reading:await p.evaluate(()=>({serial:g.groups[0].portSerial,ports:g.groups[0].interface.length,warning:document.body.innerText.match(/Broken or duplicate published socket[^\n]*/)?.[0]}))});
 await p.screenshot({path:'EVIDENCE/publish-failure.png'});
 await p.getByRole('button',{name:'Close',exact:true}).click();
 const restored=await p.evaluate(()=>pack());
 delete restored.graph.groups[0].portSerial;
 write('EXAMPLE-PROJECTS/diagnostic-recovered-port-serial.json',JSON.stringify(restored,null,2));
 await open('EXAMPLE-PROJECTS/diagnostic-recovered-port-serial.json');
 await p.getByRole('button',{name:'Edit at 100%',exact:true}).click().catch(()=>{});
 if(!await p.locator('[data-edit44="reeds"]').count())await p.locator('[data-toggle44="reeds"]').click();
 await p.locator('[data-edit44="reeds"]').first().press('Enter');
 await p.locator('#publish42').click();
 results.steps.push({case:'publish with allocator metadata removed',reading:await p.evaluate(()=>({serial:g.groups[0].portSerial,ports:g.groups[0].interface.length}))});
}catch(e){results.error=e.message;}
finally{write('EVIDENCE/verification.json',JSON.stringify(results,null,2));await browser.close();}
