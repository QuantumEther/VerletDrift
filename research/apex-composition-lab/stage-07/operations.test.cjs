'use strict';
const assert=require('node:assert/strict');
const Ops=require('./operations.cjs');
const Q=globalThis.ApexQuantities;
const T=(unit,quantity)=>quantity===undefined?{unit}:{unit,quantity};
const near=(actual,expected,tolerance=1e-12)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);
const run=(op,values,options)=>Ops.compile({op,...options}).run(values);
const result=(op,values,options)=>{
  const answer=run(op,values,options);
  assert.equal(answer.error,null,op);
  return answer.value;
};
const examples={
  add:[{a:.4,b:.3},.7],
  subtract:[{a:.4,b:.3},.1],
  multiply:[{a:.4,b:2},.8],
  divide:[{a:.4,b:2},.2],
  negate:[{a:.4},-.4],
  absolute:[{a:-.3},.3],
  minimum:[{a:.4,b:.3},.3],
  maximum:[{a:.4,b:.3},.4],
  clamp:[{a:.8,low:.3,high:.7},.7],
  power:[{a:2,b:10},1024],
  sqrt:[{a:4},2],
  modulo:[{a:-.5,b:2},1.5],
  floor:[{a:-.3},-1],
  ceiling:[{a:1.3},2],
  round:[{a:-1.5},-1],
  fraction:[{a:-.4},.6],
  lerp:[{a:10,b:20,t:.2},12],
  mapRange:[{a:25,fromLow:100,fromHigh:0,low:-1,high:1},.5],
  exp:[{a:1},Math.E],
  ln:[{a:Math.E},1],
  log2:[{a:256},8],
  log10:[{a:100},2],
  sin:[{a:Math.PI/6},.5],
  cos:[{a:Math.PI/3},.5],
  tan:[{a:Math.PI/4},1],
  asin:[{a:.5},Math.PI/6],
  acos:[{a:.5},Math.PI/3],
  atan:[{a:1},Math.PI/4],
  sign:[{a:-50},-1],
  wrap:[{a:-3,low:0,high:5},2],
  pingPong:[{a:6,low:0,high:5},4],
  centsToRatio:[{a:1200},2],
  dBToGain:[{a:-6},10**(-6/20)],
  gt:[{a:1,b:0},true],
  gte:[{a:1,b:1},true],
  lt:[{a:1,b:0},false],
  lte:[{a:1,b:1},true],
  eq:[{a:1,b:1},true],
  neq:[{a:1,b:0},true],
  approx:[{a:1,b:1.04,tolerance:.05},true],
  within:[{a:-1,low:-1,high:1},true],
  outside:[{a:1,low:-1,high:1},false],
  and:[{a:true,b:false},false],
  or:[{a:true,b:false},true],
  not:[{a:true},false],
  xor:[{a:true,b:false},true],
  select:[{condition:false,yes:1,no:.5},.5],
  constant:[{},0]
};
assert.equal(Object.keys(examples).length,Object.keys(Ops.operations).length);
for(const [op,[input,expected]] of Object.entries(examples)){
  const actual=result(op,input);
  typeof expected==='boolean'?assert.equal(actual,expected):near(actual,expected);
  const normalized=Ops.configure(op);
  assert.deepEqual(Ops.normalize(JSON.parse(JSON.stringify(normalized))),normalized,op);
  assert.equal(run(op).error,null,op+' has an operable default');
}
near(result('add',{a:1,b:250},{ports:{a:T('s'),b:T('ms')}}),1.25);
assert.equal(result('add',{a:1200,b:600},{ports:{a:T('rpm')}}),1800);
near(result('subtract',{a:90,b:Math.PI/4},{ports:{a:T('degrees'),b:T('rad')}}),45);
assert.equal(result('gt',{a:1750,b:1},{ports:{a:T('ms'),b:T('s')}}),true);
assert.equal(result('eq',{a:250,b:.25},{ports:{a:T('ms'),b:T('s')}}),true);
assert.equal(result('approx',{a:1,b:1010,tolerance:15},{ports:{a:T('s'),b:T('ms'),tolerance:T('ms')}}),true);
near(result('sin',{a:30},{ports:{a:T('degrees')}}),.5);
near(result('asin',{a:1},{output:T('degrees')}),90);
assert.equal(result('centsToRatio',{a:12},{ports:{a:T('semitones')}}),2);
assert.equal(result('centsToRatio',{a:1},{ports:{a:T('octaves')}}),2);
assert.equal(result('constant',{}, {constant:{unit:'bool',value:true}}),true);
for(const [unit,value] of [['Hz',440],['rpm',1000],['ms',250],['ratio',.5],['dB',-6],['cents',120],['m',1],['degrees',90]]){
  const compiled=Ops.compile({op:'constant',constant:{unit,value}});
  assert.equal(compiled.evaluate(),value);
  assert.equal(compiled.output.unit,unit);
}
function verifyProduct(op,ports,input,value,unit,quantity){
  const plan=Ops.compile({op,ports});
  near(plan.evaluate(input),value);
  assert.equal(plan.output.unit,unit);
  assert.equal(plan.output.quantity,quantity);
}
verifyProduct('divide',{a:T('m'),b:T('ms')},{a:10,b:2000},5,'m/s','Linear speed');
verifyProduct('divide',{a:T('km/h'),b:T('s')},{a:36,b:2},5,'m/s²','Linear acceleration');
verifyProduct('divide',{a:T('ratio','Throttle opening'),b:T('ms')},{a:.4,b:200},2,'ratio/s','Throttle opening rate');
verifyProduct('divide',{a:T('percent','Throttle opening'),b:T('ms')},{a:40,b:200},200,'pp/s','Throttle opening rate');
verifyProduct('divide',{a:T('Hz'),b:T('Hz')},{a:440,b:220},2,'ratio','Proportion');
verifyProduct('multiply',{a:T('Hz'),b:T('percent')},{a:440,b:50},220,'Hz','Frequency');
verifyProduct('multiply',{a:T('percent','Amplitude gain'),b:T('ratio','Amplitude gain')},{a:50,b:.5},.25,'ratio','Amplitude gain');
const product=Ops.compile({op:'multiply',ports:{a:T('kg'),b:T('m')}});
assert.equal(product.output.dimension,'M L');
assert.equal(product.evaluate({a:2,b:3}),6);
const remap={ports:{a:T('rpm')},output:T('ratio','Amplitude gain')};
near(result('mapRange',{a:5000,fromLow:1000,fromHigh:6000,low:.2,high:.7},remap),.6);
near(result('mapRange',{a:7000,fromLow:1000,fromHigh:6000,low:.2,high:.7},remap),.7);
near(result('mapRange',{a:7000,fromLow:1000,fromHigh:6000,low:.2,high:.7},{...remap,clamp:false}),.8);
assert.equal(result('select',{condition:false,yes:undefined,no:250},{ports:{yes:T('s'),no:T('ms')}}),.25);
assert.equal(result('select',{condition:true,yes:true,no:false},{ports:{yes:T('bool')}}),true);
for(const [op,values] of [
  ['divide',{a:1,b:0}],['sqrt',{a:-1}],['ln',{a:0}],['log2',{a:-1}],['exp',{a:1000}],['add',{a:1e308,b:1e308}],
  ['add',{a:NaN}],['add',{a:Infinity}],['tan',{a:Math.PI/2}],['asin',{a:2}],
  ['mapRange',{fromLow:0,fromHigh:0}],['clamp',{a:0,low:1,high:0}],['wrap',{a:0,low:1,high:1}],
  ['approx',{tolerance:-1}],['modulo',{b:-1}],['not',{a:1}],['select',{condition:0}],['xor',{a:0,b:false}]
]){
  const answer=run(op,values);
  assert.equal(answer.value,undefined,op);
  assert.equal(typeof answer.error,'string');
}
assert.equal(result('exp',{a:-1000}),0);
assert.throws(()=>Ops.compile({version:2,op:'add'}),/version/);
assert.throws(()=>Ops.compile({op:'bogus'}),/Unknown/);
assert.throws(()=>Ops.compile({op:'add',ports:{a:T('rpm'),b:T('Hz')}}),/Cannot combine/);
assert.throws(()=>Ops.compile({op:'add',ports:{a:T('ratio','Throttle opening'),b:T('ratio','Amplitude gain')}}),/Cannot combine/);
assert.throws(()=>Ops.compile({op:'power',ports:{a:T('rpm')}}),/dimensionless/);
assert.throws(()=>Ops.compile({op:'and',ports:{a:T('ratio')}}),/Boolean/);
assert.throws(()=>Ops.compile({op:'constant',constant:{unit:'bool',value:1}}),/constant/);
assert.throws(()=>Ops.compile({op:'add',ports:{a:T('dB')}}),/explicitly|Convert/);
const bool=Ops.compile({op:'gt'}).output;
const boolInput=Ops.compile({op:'not'}).inputs.a;
const scalar=Q.port({unit:'ratio',quantity:'Proportion'});
assert.equal(Q.author(bool,boolInput).kind,'exact');
assert.equal(Q.prepare({kind:'exact',version:1},bool,boolInput).binding.kind,'exact');
assert.throws(()=>Q.author(bool,scalar),/Boolean/);
assert.throws(()=>Q.prepare(undefined,bool,scalar),/Boolean/);
assert.throws(()=>Q.prepare({version:1,kind:'raw'},scalar,boolInput),/Boolean/);
assert.equal(Q.classify(scalar,boolInput).compatibility,'class');
console.log('PASS',Object.keys(examples).length,'Foundation operations, quantity algebra, immutable semantics, and finite-output guards');
