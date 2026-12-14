"use strict";
const assert=require("node:assert/strict");
require("./iteration.js");
const {
  budget,range,at,concat,slice,rowSort,argmin,nearestLinear,prepareNearest,
  tuning,createScanner,maxRows
}=globalThis.ApexIteration;

assert.deepEqual(budget().map([2,3],v=>v**2),[4,9]);
assert.deepEqual(budget().filter([1,2,3],v=>v%2),[1,3]);
assert.deepEqual(budget().flatMap([1,2],n=>[n,n+1]),[1,2,2,3]);
assert.equal(budget().reduce([], (a,b)=>a+b,7),7);
const visited=[];
budget().repeat(4,i=>visited.push(i));
assert.deepEqual(visited,range(4));
assert.deepEqual(at([1],3),{valid:false});
assert.deepEqual(at([1],0),{valid:true,value:1});
assert.deepEqual(concat([1],[2]),[1,2]);
assert.deepEqual(slice([1,2,3],1,-1),[2]);
assert.deepEqual(rowSort([{k:1,v:"first"},{k:1,v:"second"},{k:0,v:"small"}],row=>row.k).map(row=>row.v),["small","first","second"]);
assert.equal(argmin([],()=>0),null);
assert.throws(()=>budget({limit:2}).map([1,2,3],n=>n),/limit|exceeded/i);
assert.throws(()=>budget().map(new Array(maxRows+1),n=>n),/rows/i);
assert.throws(()=>budget().flatMap([1,2],()=>range(100)),/capacity/);
const abort=new AbortController();
abort.abort();
assert.throws(()=>budget({signal:abort.signal}).map([1],n=>n),/cancelled/);
const ops=budget();
const recurse=n=>n?ops.map([1],()=>recurse(n-1)):[];
assert.throws(()=>recurse(5),/nesting/);
const samples=[{id:"C4",hz:261.625565},{id:"A3",hz:220},{id:"A3-alt",hz:220},{id:"E4",hz:329.627557}];
const prepared=prepareNearest(samples);
for(let i=0;i<1000;i++){
  const hz=110*2**(i/500);
  assert.deepEqual(prepared(hz),nearestLinear(samples,hz));
}
assert.equal(prepared(220).entry.id,"A3");
assert.equal(prepareNearest([])(220),null);
assert.deepEqual(tuning({rootHz:220,degrees:[],samples}).rows,[]);
assert.deepEqual(tuning({rootHz:220,degrees:[0,350,700],samples}).rows,
  tuning({rootHz:220,degrees:[0,350,700],samples,method:"prepared"}).rows);
assert.equal(tuning({rootHz:220,degrees:[0],samples:[]}).rows[0].sample,null);
const a=createScanner({low:.2,high:.5,cooldown:.2}), b=createScanner();
const rods=[{id:"r1",left:0,forward:0,hz:200}];
const frame=(scanner,time,x=0)=>scanner.frame(rods,{x,y:0,sigma:1,time});
assert.equal(frame(a,0).events.length,1);
assert.throws(()=>frame(a,0),/increase/);
assert.equal(frame(a,.02).events.length,0);
assert.equal(frame(a,.04,3).events.length,0);
assert.equal(frame(a,.06).events.length,0);
assert.equal(frame(b,.06).events.length,1);
assert.equal(frame(a,.3,3).events.length,0);
assert.equal(frame(a,.4).events.length,1);
assert.throws(()=>a.frame([...rods,...rods],{x:0,y:0,sigma:1,time:.8}),/unique/);
assert.equal(frame(a,.5).events.length,0);
a.reset();
assert.equal(frame(a,0).events.length,1);
console.log("Passed bounded collections, exact nearest equivalence, capacity, cancellation and scanner isolation");
