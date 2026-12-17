import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(),result=[];
const add=async kind=>{
 await p.locator('#add').click();await p.locator('[data-choice="'+kind+'-"]').click();
 return p.evaluate(k=>g.nodes.findLast(n=>n.k===k).id,kind);
};
const connect=async (a,b,i)=>{
 for(const [id,pin] of [[a,'out'],[b,i]])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space');
 return p.evaluate(({a,b,i})=>({source:a,link:g.links.find(l=>l.b===b&&l.i===i)||null,maps:g.nodes.filter(n=>n.k==='map').map(n=>({id:n.id,settings:n.p})),
  detail:document.body.innerText.match(/Inserted an editable Map Range|Use an explicit Map Range[^\n]*|cannot feed[^\n]*/)?.[0]}),{a,b,i});
};
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();
 await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
 const rpm=await add('rpm'), osc=await add('osc'), reed=await add('reedSample'), out=await add('out');
 result.push({case:'legacy numeric adapter RPM → Oscillator Pitch',result:await connect(rpm,osc,'Pitch')});
 result.push({case:'explicit mapping required RPM → Reed sampler Pitch',result:await connect(rpm,reed,'Pitch')});
 result.push({case:'audio mismatch RPM → Output In',result:await connect(rpm,out,'In')});
 result.push({case:'direct audio Oscillator → Output In',result:await connect(osc,out,'In')});
 // Physical gesture on a focused card. The connection palette should show
 // adapters for legacy paths and withhold direct mismatched primitive sockets.
 const edit=p.getByRole('button',{name:'Edit at 100%',exact:true});
 if(await edit.isVisible())await edit.click();
 const oscOut=p.locator('.jack[data-id="'+osc+'"][data-port="out"]');
 const src=await oscOut.boundingBox(), viewport=await p.locator('#viewport').boundingBox();
 if(src&&viewport&&src.x>viewport.x&&src.x+src.width<viewport.x+viewport.width){
  await p.mouse.move(src.x+src.width/2,src.y+src.height/2);await p.mouse.down();
  await p.mouse.move(viewport.x+7,viewport.y+7,{steps:6});await p.mouse.up();
  result.push({case:'physical socket drag menus',heading:await p.locator('#heading').innerText(),
   choices:await p.locator('dialog[open] [data-choice]').evaluateAll(els=>els.map(e=>e.dataset.choice))});
 }
}catch(e){result.push({error:e.message});}
finally{write('EVIDENCE/compat-ui.json',JSON.stringify(result,null,2));await browser.close();}
