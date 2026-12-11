'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const scope={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'quantities.js'),'utf8'),scope);
const q=scope.ApexQuantities;
const p=(unit,quantity,displayUnit)=>q.port({unit,quantity,displayUnit});
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-12*Math.max(1,Math.abs(expected)));
const conversions=[
  ['s','ms',.25,250],['min','s',.2,12],['h','min',.5,30],
  ['ratio','percent',-.25,-25,'Proportion'],['percent','ratio',145,1.45,'Proportion'],
  ['rpm','krpm',6500,6.5],['rpm','rev/s',60,1],['m/s','km/h',10,36],
  ['degrees','rad',-180,-Math.PI],['cents','semitones',250,2.5]
];
for(const [from,to,input,expected,quantity] of conversions){
  const original=q.author(p(from,quantity),p(to,quantity));
  const serialized=JSON.stringify(original),saved=JSON.parse(serialized);
  const {scale,binding}=q.prepare(saved,p(from,quantity,'display only'),p(to,quantity));
  assert.equal(JSON.stringify(binding),serialized);near(q.apply(input,scale),expected);
  const inverse=q.prepare(q.author(p(to,quantity),p(from,quantity)),p(to,quantity),p(from,quantity));
  near(q.apply(expected,inverse.scale),input);
  assert.throws(()=>q.prepare({...saved,scale:123},p(from,quantity),p(to,quantity)));
  assert.throws(()=>q.prepare({...saved,version:2},p(from,quantity),p(to,quantity)));
}
assert.throws(()=>q.author(p('rpm'),p('Hz','Audio frequency')),/explicit Map Range/);
assert.throws(()=>q.author(p('rpm'),p('ratio','Amplitude gain')),/explicit Map Range/);
assert.throws(()=>q.author(p('ratio','Engine load'),p('percent','Throttle opening')),/explicit Map Range/);
assert.equal(q.author(p('rpm'),p('Hz')).kind,'raw');
assert.equal(q.author(p('s'),p('s')).kind,'exact');
assert.equal(q.apply(-7,q.prepare(undefined,p('s'),p('ms')).scale),-7);
assert.equal(q.apply(undefined,1000),undefined);
const sink=q.port({unit:'scalar',magnitude:true});
for(const [from,input] of [['rpm/s',.3],['rev/s²',.005]]){
  const saved=JSON.parse(JSON.stringify(q.author(p(from),sink,'rpm/s')));
  assert.equal(saved.kind,'magnitude');
  for(const displayUnit of ['rpm/s','rev/s²'])near(q.apply(input,q.prepare(saved,p(from,undefined,displayUnit),sink).scale),.3);
}
assert.throws(()=>q.author(p('rpm/s'),sink,'Hz/s'));
assert.throws(()=>q.author(p('rpm/s'),p('s'),'rpm/s'));
assert.throws(()=>q.prepare({kind:'magnitude',version:1,from:'rpm/s'},p('rpm/s'),sink));
console.log('PASS unit adapters, versioned serialization, stable MagnitudeIn reference, unknown and legacy transfer');
