/* Experimental compiler for the pinned modal-study/1 DSL. */
((root)=>{
  "use strict";
  const unary = Object.freeze({
    absolute:Math.abs,floor:Math.floor,log2:Math.log2,exp:Math.exp,sqrt:Math.sqrt,sin:Math.sin,cos:Math.cos,
    not:a=>!a,size:a=>a.length,reverse:a=>a.slice().reverse(),sum:a=>a.reduce((sum,n)=>sum+n,0)
  });
  const binary = Object.freeze({
    add:(a,b)=>a+b,subtract:(a,b)=>a-b,multiply:(a,b)=>a*b,divide:(a,b)=>a/b,power:(a,b)=>a**b,
    min:Math.min,max:Math.max,mod:(a,b)=>a%b,gt:(a,b)=>a>b,gte:(a,b)=>a>=b,lt:(a,b)=>a<b,equal:(a,b)=>a===b,
    at:(a,i)=>a[i],imul:Math.imul,xor:(a,b)=>a^b,unsignedShift:(a,b)=>a>>>b
  });
  function prepare(graph,inputKeys,{fold=true}={}) {
    if(graph?.schema!=="modal-study/1") throw Error("Unsupported modal graph");
    let slotsUsed=0, nodes=0, folded=0, iterations=0;
    const inputSlots=new Map(inputKeys.map(key=>[key,slotsUsed++]));
    // Fixed lexical slots. Only the caller-owned inputs and this plan's stack are borrowed.
    const plan=compile(graph.output,inputSlots);
    const scratch=new Array(slotsUsed);
    const setInputs=[...inputSlots];
    return {
      nodes,slots:slotsUsed,folded, evaluate(inputs) {
        iterations=0;
        for(const [key,slot] of setInputs){
          if(!Object.hasOwn(inputs,key))throw Error("Missing input "+key);
          scratch[slot]=inputs[key];
        }
        return plan(scratch);
      }
    };
    function walk(list){
      if(!Array.isArray(list)||list.length<1||list.length>128)throw Error("Expected a bounded nonempty list");
      iterations+=list.length;
      if(iterations>70000)throw Error("Modal plan iteration limit reached");
      return list;
    }
    function literal(value){
      const get=()=>value;
      get.literal=true;
      return get;
    }
    function operation(parts,fn){
      if(fold&&parts.every(part=>part.literal)){
        folded++;
        return literal(fn());
      }
      return fn;
    }
    function compile(node, env, depth=0){
      if(++nodes>6000||depth>64)throw Error("Modal plan shape exceeds limits");
      if(node===null||typeof node!=="object"||Array.isArray(node))return literal(node);
      const child=(value,scope=env)=>compile(value,scope,depth+1);
      if(Object.hasOwn(node,"ref")){
        if(!env.has(node.ref)) throw Error("Unknown value "+node.ref);
        const slot=env.get(node.ref);
        return r=>r[slot];
      }
      if(node.fields){
        const fields=Object.entries(node.fields).map(([key,value])=>[key,child(value)]);
        return r=>Object.fromEntries(fields.map(([key,get])=>[key,get(r)]));
      }
      if(!Array.isArray(node.args))throw Error("Operation must have arguments");
      const [one,two,three]=node.args;
      switch(node.op){
        case "if":{
          const test=child(one),yes=child(two),no=child(three);
          return test.literal&&fold?(folded++,test()?yes:no):r=>test(r)?yes(r):no(r);
        }
        case "switch":{
          const test=child(one),fallback=child(two);
          const cases=new Map(Object.entries(node.cases).map(([key,value])=>[key,child(value)]));
          return r=>(cases.get(String(test(r)))||fallback)(r);
        }
        case "group":{
          const scope=new Map(env);
          const writes=[];
          for(const [key,expr] of node.bindings){
            const reader=child(expr,scope);
            const slot=slotsUsed++;
            writes.push([slot,reader]);
            scope.set(key,slot);
          }
          const result=child(one,scope);
          return r=>{
            for(const [slot,read] of writes)r[slot]=read(r);
            return result(r);
          };
        }
        case "map": case "flatMap": case "nearest":{
          const src=child(one);
          const item=slotsUsed++, index=slotsUsed++;
          const scope=new Map(env);
          scope.set("item",item);scope.set("index",index);
          const read=child(two,scope);
          if(node.op==="nearest") return r=>{
            const list=walk(src(r));
            let best=list[0], error=Infinity;
            for(let i=0;i<list.length;i++){
              r[item]=list[i]; r[index]=i;
              const score=read(r);
              if(score<error){best=list[i];error=score;}
            }
            return best;
          };
          const flatten=node.op==="flatMap";
          return r=>{
            const list=walk(src(r));
            const result=[];
            for(let i=0;i<list.length;i++){
              r[item]=list[i]; r[index]=i;
              const value=read(r);
              if(flatten&&Array.isArray(value)){
                if(result.length+value.length>16384)throw Error("Modal flatMap capacity exceeded");
                for(const entry of value)result.push(entry);
              } else result.push(value);
            }
            return result;
          };
        }
        case "clamp":{
          const n=child(one), lo=child(two), hi=child(three);
          return operation([n,lo,hi],r=>Math.max(lo(r),Math.min(hi(r),n(r))));
        }
        case "and": case "or":{
          const args=node.args.map(expr=>child(expr));
          // The previous interpreter evaluates the inputs eagerly before logical reduction.
          return operation(args,r=>{
            let value=node.op==="and";
            for(const arg of args){
              const bit=Boolean(arg(r));
              value=node.op==="and"?value&&bit:value||bit;
            }
            return value;
          });
        }
        case "array": case "concat": case "slice":{
          const args=node.args.map(expr=>child(expr));
          if(node.op==="array")return operation(args,r=>args.map(arg=>arg(r)));
          if(node.op==="concat")return operation(args,r=>args.map(arg=>arg(r)).flat());
          return operation(args,r=>{const [list,...bounds]=args.map(arg=>arg(r));return list.slice(...bounds);});
        }
        default:{
          if(Object.hasOwn(unary,node.op)){
            const arg=child(one),fn=unary[node.op];
            return operation([arg],r=>fn(arg(r)));
          }
          if(Object.hasOwn(binary,node.op)){
            const a=child(one),b=child(two),fn=binary[node.op];
            return operation([a,b],r=>fn(a(r),b(r)));
          }
          throw Error("Unsupported modal operation "+node.op);
        }
      }
    }
  }
  root.ApexModalPlan={prepare};
  if(typeof module==="object")module.exports=root.ApexModalPlan;
})(globalThis);
