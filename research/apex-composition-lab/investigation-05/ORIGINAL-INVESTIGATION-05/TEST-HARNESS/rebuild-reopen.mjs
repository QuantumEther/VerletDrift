import {browser,fresh} from './common.mjs';
import {writeFileSync} from 'node:fs';
const p=await fresh(), out=[];
try{
 await p.locator('#file').setInputFiles('EXAMPLE-PROJECTS/default-signal-flow-rebuild.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running',{},{timeout:20000});
 await p.keyboard.press('1');await p.keyboard.down('w');
 for(let i=0;i<5;i++){
  await p.waitForTimeout(800);
  out.push(await p.evaluate(()=>({mode:vehicle.mode,rpm:vehicle.rpm,master:peak(finalMeter),
   registers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,hz:values.get(n.id),peak:peaks.get(n.id),bank:sample42(n).length}))})));
 }
 await p.keyboard.up('w');
}catch(e){out.push({error:e.message});}
finally{writeFileSync('EVIDENCE/rebuild-reopen.json',JSON.stringify(out,null,2));await browser.close();}
