"use strict";
const fs = require("node:fs");
global.window = globalThis;
require("./capabilities.js");
const rows = require("./behaviors.json");
const capabilities = new Map(auditCapabilities.map(spec => [spec.id,spec]));
function closure(key, result = new Set(), ancestors = new Set()) {
  if (ancestors.has(key)) throw Error("Capability cycle: "+key);
  if (!capabilities.has(key)) throw Error("Unknown capability: "+key);
  if (!result.has(key)) {
    result.add(key);
    for (const needed of capabilities.get(key).requires) closure(needed,result,new Set([...ancestors,key]));
  }
  return result;
}
const inventory = rows.map(row=>{
  const required = new Set();
  for(const key of row.missing) closure(key,required);
  return {id:row.id,name:row.name,class:row.class,scope:row.limits,
    inputs:row.inputs,outputs:row.outputs,equivalent:row.equivalent,evidence:row.evidence,
    eligible:row.projectable===true && ["C","D","E"].includes(row.class) && required.size>0,
    direct:row.missing,transitive:[...required].sort()};
});
const eligible = inventory.filter(row=>row.eligible);
const rank = [...capabilities.keys()].map(id=>{
  const bundle = closure(id);
  const gains = eligible.filter(row=>row.transitive.every(key=>bundle.has(key))).map(row=>row.id);
  const direct=eligible.filter(row=>row.transitive.every(key=>key===id)).map(row=>row.id);
  return {id,bundle:[...bundle],familyAlone:direct,count:gains.length,percentageOfEligible:100*gains.length/eligible.length,behaviors:gains};
}).sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
const output = {
  counts:{audited:inventory.length, eligible:eligible.length, classes:Object.fromEntries("ABCDEFGU".split("").map(k=>[k,inventory.filter(row=>row.class===k).length]))},
  scope:"Projections assume implementation and verification of every required capability, including non-node work. Eligible rows describe the scoped residual, not every aspect of the production feature.",
  rank,inventory
};
const csv = (file,list) => {
  const keys=Object.keys(list[0]);
  const field=value=>'"'+(Array.isArray(value)?value.join(" | "):String(value??"")).replaceAll('"','""')+'"';
  fs.writeFileSync(file,[keys.join(","),...list.map(row=>keys.map(k=>field(row[k])).join(","))].join("\n")+"\n");
};
fs.writeFileSync("coverage.json",JSON.stringify(output,null,2)+"\n");
fs.writeFileSync("capabilities.json",JSON.stringify(auditCapabilities,null,2)+"\n");
csv("capabilities.csv",auditCapabilities);
csv("coverage.csv",inventory);
console.log(JSON.stringify({counts:output.counts,rank:rank.slice(0,7)},null,2));
