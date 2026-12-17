import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), report={};
const state=()=>p.evaluate(()=>({graph:JSON.stringify(g),signal:signalFingerprint431(g),history:history9.length,
  counts:{...routingStats431},mode:routing431().mode,layout:routing431().layout}));
const equal=(a,b)=>a.graph===b.graph;
const press=async(id,pin)=>p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space');
try{
 await p.locator('#file').setInputFiles('EXAMPLE-PROJECTS/two-register-tuned.json');
 await p.locator('#replace').click();
 const n=await p.evaluate(()=>Object.fromEntries(['constantHz','out','reedSample','transpose'].map(k=>[k,first(k).id])));
 const before=await state();
 await press(n.constantHz,'out');await press(n.out,'In');
 const rejected=await state();
 report.invalidReplacementPreservedGraph=equal(before,rejected);
 report.invalidReplacementPreservedHistory=before.history===rejected.history;
 await press(n.transpose,'out');await press(n.reedSample,'Pitch');
 const edited=await state();
 await p.locator('#undo').click();
 const undone=await state();
 await p.locator('#redo').click();
 const redone=await state();
 report.validReplace={changed:!equal(before,edited),undo:equal(before,undone),redo:equal(edited,redone)};
 await p.locator('#routingOptions431').click();
 await p.locator('select[data-pref431=mode]').selectOption('frozen');
 const frozen=await state();
 await p.locator('#layoutLock431').click();
 const locked=await state();
 report.routing={frozen:frozen.mode,locked:locked.layout,sameSignal:frozen.signal===locked.signal&&before.signal===undone.signal};
 const beforeRejected=await state();
 await press(n.constantHz,'out');await press(n.reedSample,'Pitch');
 const afterRejected=await state();
 report.lockPreservedGraph=equal(beforeRejected,afterRejected);
}catch(e){report.error=e.message;}
finally{write('EVIDENCE/history.json',JSON.stringify(report,null,2));await browser.close();}
