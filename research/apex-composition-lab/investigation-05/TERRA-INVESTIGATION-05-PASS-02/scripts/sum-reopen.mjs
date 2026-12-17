import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(),out={};
try{
 await p.locator('#file').setInputFiles('projects/sum-via-cents.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForTimeout(600);
 out.state=await p.evaluate(()=>({running,values:g.nodes.map(n=>({id:n.id,kind:n.k,value:values.get(n.id)??null})),master:peak(finalMeter)}));
}catch(e){out.error=e.message}
finally{write('evidence/sum-reopen.json',JSON.stringify(out,null,2));await browser.close()}
