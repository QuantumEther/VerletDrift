/* Versioned fixed-capacity Studio control collections. */
((root) => {
  'use strict';
  const q = root.ApexQuantities;
  const ops = root.ApexOperations;
  const max = 128;
  const arrayKinds = Object.freeze({
    range:'Range', slice:'Slice', concatenate:'Concatenate', reverse:'Reverse',
    map:'Map · bounded For Each', repeat:'Bounded Repeat', filter:'Filter by predicate'
  });
  const valueKinds = Object.freeze({
    length:'Length', at:'At · index', minimum:'Minimum', maximum:'Maximum', sum:'Sum',
    average:'Average', argmin:'Argmin', argmax:'Argmax', nearest:'Nearest value',
    nearestIndex:'Nearest index', lookup:'Exact lookup', interpolate:'Interpolate Table',
    reduce:'Reduce · bounded fold'
  });
  const kinds = Object.freeze(['editableTable','collection','collectionValue']);
  const record = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const schema = (unit='scalar',quantity='Number') => ({unit,quantity});
  const number = Object.freeze(ops.compile({op:'constant',constant:{...schema(),value:0}}).output);
  const boolean = Object.freeze(ops.compile({op:'constant',constant:{...schema('bool','Boolean'),value:false}}).output);
  const countPort = { ...number, min:0, max };
  const contract = c => ops.compile({op:'constant',constant:{...c,value:c?.unit==='bool'?false:0}}).output;
  const descriptor = p => ({unit:p.unit,quantity:p.quantity});
  const exact = (a,b) => a.unit===b.unit && a.quantity===b.quantity && a.dataType===b.dataType;
  const finite = x => typeof x==='number' && Number.isFinite(x);
  const count = (x,maxCount=max) => Number.isInteger(x) && x>=0 && x<=maxCount;
  const isNumeric = p => p.dataType==='float64';
  const validScalar = (x,p) => p.dataType==='boolean'?typeof x==='boolean':finite(x);
  function arrayPort(element) {
    return {signalClass:'collection',dataType:'array',quantity:element.quantity,unit:element.unit,
      displayUnit:element.displayUnit,dimension:element.dimension,representation:element.representation,
      element, capacity:max,rate:'Studio control read',temporal:'Immutable during a control read'};
  }
  function requireNumeric(meta,label) {
    if (!isNumeric(meta)) throw Error(label+' needs a numeric quantity.');
  }
  function configure(kind,op) {
    if (kind==='editableTable') return {version:1,element:schema('cents','Pitch interval'),values:[0,117,471,690]};
    const chosen=op ?? (kind==='collection'?'map':'at');
    const configuration={version:1,op:chosen,element:schema()};
    if (['map','repeat','filter'].includes(chosen)) {
      configuration.kernel={...ops.configure(chosen==='filter'?'gt':'add'),ports:{a:schema(),b:schema()}};
    }
    if (chosen==='reduce') configuration.kernel={...ops.configure('add'),ports:{a:schema(),b:schema()}};
    return configuration;
  }
  function binding(source,destination,referenceUnit) {
    if(source.signalClass!=='collection'||destination.signalClass!=='collection'||!exact(source.element,destination.element)||referenceUnit!==undefined)
      throw Error('Collection cable requires the same element quantity and unit. Convert explicitly through Map.');
    return {version:1,kind:'collection',unit:source.element.unit,quantity:source.element.quantity};
  }
  function prepare(saved,source,destination) {
    const expected=binding(source,destination);
    if(!record(saved)||Object.keys(saved).length!==Object.keys(expected).length||
      Object.keys(expected).some(k=>saved[k]!==expected[k])) throw Error('Collection binding does not match the endpoints.');
    return {binding:expected};
  }

  function compile(kind,raw) {
    if (!kinds.includes(kind)||!record(raw)||raw.version!==1) throw Error('Unsupported collection configuration.');
    const config={version:1};
    const inputs={}, keys=[];
    const input=(key,name,meta,initial) => {
      keys.push(key);
      inputs[key]={...meta,name,default:initial};
    };
    let output;
    const element=contract(raw.element);
    config.element=descriptor(element);
    let kernel, inject, table, other;
    if (kind==='editableTable') {
      if (!Array.isArray(raw.values)||raw.values.length>max||raw.values.some(v=>!validScalar(v,element)))
        throw Error('Table needs 0–128 values in one declared element type.');
      config.values=Object.freeze(raw.values.slice());
      output=arrayPort(element);
      table=Object.freeze({unit:element.unit,quantity:element.quantity,length:config.values.length,array:config.values});
    } else {
      const op=raw.op;
      const allowed=kind==='collection'?arrayKinds:valueKinds;
      if(!Object.hasOwn(allowed,op))throw Error('Unknown collection operation.');
      config.op=op;
      output=kind==='collection'?arrayPort(element):element;
      if(!['range','repeat'].includes(op))input('values','Collection',arrayPort(element));
      if(op==='concatenate')input('right','Append',arrayPort(element));
      if(op==='range'){
        requireNumeric(element,'Range');
        input('start','Start',element,0);input('step','Step',element,1);
        input('count','Count',countPort,8);
      }
      if(op==='repeat')input('count','Iterations',countPort,8);
      if(op==='slice'){
        input('start','Inclusive start',countPort,0);input('end','Exclusive end',countPort,max);
      }
      if(op==='at')input('index','Index (zero-based)',countPort,0);
      if(['length','argmin','argmax','nearestIndex'].includes(op))output=number;
      if(['minimum','maximum','sum','average','argmin','argmax','nearest','nearestIndex','interpolate'].includes(op))requireNumeric(element,allowed[op]);
      if(['nearest','nearestIndex','lookup','interpolate'].includes(op))input('query','Search value',element,element.dataType==='boolean'?false:0);
      if(['nearest','nearestIndex'].includes(op))input('period','Optional period (0 = none)',element,0);
      if(['lookup','interpolate'].includes(op)){
        other=contract(raw.result??raw.element);
        if(op==='interpolate')requireNumeric(other,'Interpolation output');
        config.result=descriptor(other);
        input('result','Parallel result values',arrayPort(other));
        output=other;
      }
      if(['map','repeat','filter','reduce'].includes(op)){
        kernel=ops.compile(raw.kernel??configure(kind,op).kernel);
        config.kernel=kernel.config;
        inject=raw.elementPort??'a';
        if(op==='repeat'){
          inject='a';
          if(!kernel.inputs.a||!exact(kernel.inputs.a,number))throw Error('Repeat needs plain Number at Value A for the loop index.');
        }else if(op==='reduce'){
          inject='b';
          if(!kernel.inputs.a||!kernel.inputs.b||!exact(kernel.inputs.b,element)||!exact(kernel.inputs.a,kernel.output))
            throw Error('Reduce needs Value A and output in the same type and Value B in the collection element type.');
        }else if(!kernel.inputs[inject]||!exact(kernel.inputs[inject],element)){
          throw Error('Map element socket needs the same unit and quantity as the collection.');
        }
        config.elementPort=inject;
        if(op==='filter'&&kernel.output.dataType!=='boolean')throw Error('Filter kernel must output Boolean.');
        if(op==='repeat'||op==='map')output=arrayPort(kernel.output);
        if(op==='reduce')output=kernel.output;
        for(const [key,p] of Object.entries(kernel.inputs))if(key!==inject)
          input(key,op==='reduce'&&key==='a'?'Initial accumulator':'Body · '+key,p,kernel.config.defaults[key]);
      }
      const defaults={};
      for(const key of keys){
        const p=inputs[key];
        if(p.signalClass==='collection')continue;
        const initial=raw.defaults?.[key]??p.default;
        if(!validScalar(initial,p))throw Error(p.name+' needs a valid '+p.unit+' value.');
        defaults[key]=initial;
      }
      config.defaults=Object.freeze(defaults);
    }
    Object.freeze(config);
    const storage=output.signalClass==='collection'&&!table?new Array(max):null;
    // Callers can retain the value until this plan's next read. Studio graph caps
    // bound the number of independent stores. Nothing here runs at audio rate.
    const buffer=storage?{unit:output.unit,quantity:output.quantity,length:0,array:storage}:null;
    const args={};
    let steps=0, error='';
    function run(values={}) {
      steps=0;error='';
      try {return evaluation(values);} catch (failure) {error=failure.message;return undefined;}
    }
    function evaluation(values) {
      if(table)return table;
      const read=key=>{
        const p=inputs[key];
        const v=Object.hasOwn(values,key)?values[key]:config.defaults[key];
        if (p.signalClass==='collection') {
          if(!v||v.unit!==p.unit||v.quantity!==p.quantity||!count(v.length)||!Array.isArray(v.array)||v.array.length<v.length)
            throw Error('Connect an active compatible '+p.name+' cable.');
        } else if(!validScalar(v,p))throw Error(p.name+' input is unavailable.');
        return v;
      };
      const op=config.op;
      const list=!['range','repeat'].includes(op)?read('values'):null;
      const n=list?.length??0, arr=list?.array;
      if(op==='length')return n;
      if(op==='at'){
        const i=read('index');if(!count(i,n-1))throw Error('Index must be an integer in 0–'+(n-1)+'.');
        steps=1;return arr[i];
      }
      const put=(i,value)=>{
        if(!validScalar(value,output.element))throw Error('Collection element '+(i+1)+' is outside the finite domain.');
        storage[i]=value;
      };
      const finish=n=>{buffer.length=n;return buffer;};
      if(op==='slice'){
        const a=read('start'),b=read('end');
        if(!count(a)||!count(b)||a>b)throw Error('Slice bounds must be ascending integers in 0–128.');
        const size=Math.max(0,Math.min(n,b)-a);
        for(let i=0;i<size;i++)put(i,arr[i+a]);
        steps=size;return finish(size);
      }
      if(op==='reverse'){
        for(let i=0;i<n;i++)put(i,arr[n-1-i]);
        steps=n;return finish(n);
      }
      if(op==='concatenate'){
        const right=read('right');
        if(n+right.length>max)throw Error('Concatenate result exceeds 128 elements.');
        for(let i=0;i<n;i++)put(i,arr[i]);
        for(let i=0;i<right.length;i++)put(n+i,right.array[i]);
        steps=n+right.length;return finish(steps);
      }
      if(op==='range'){
        const a=read('start'), step=read('step'), total=read('count');
        if(!count(total))throw Error('Range count must be an integer in 0–128.');
        for(let i=0;i<total;i++)put(i,a+i*step);
        steps=total;return finish(total);
      }
      if(kernel){
        for(const key of keys)if(inputs[key].signalClass!=='collection'&&key!=='count')args[key]=read(key);
        const total=op==='repeat'?read('count'):n;
        if(!count(total))throw Error('Repeat count must be an integer in 0–128.');
        let size=0;
        for(let i=0;i<total;i++){
          args[inject]=op==='repeat'?i:arr[i];
          const result=kernel.evaluate(args);
          steps++;
          if(result===undefined)throw Error('Invalid body result at element '+(i+1)+'.');
          if(op==='reduce')args.a=result;
          else if(op!=='filter'||result===true)put(size++,op==='filter'?arr[i]:result);
        }
        return op==='reduce'?args.a:finish(size);
      }
      if(!n)throw Error('This operation needs a nonempty collection.');
      if(['lookup','interpolate'].includes(op)){
        const results=read('result');
        if(results.length!==n)throw Error('Key and result tables must have equal lengths.');
        const value=read('query');
        if(op==='lookup'){
          for(let i=0;i<n;i++){steps++;if(arr[i]===value)return results.array[i];}
          throw Error('No exact key match.');
        }
        for(let i=1;i<n;i++){steps++;if(arr[i]<=arr[i-1])throw Error('Interpolation keys must be strictly increasing.');}
        if(value<=arr[0])return results.array[0];
        for(let i=1;i<n;i++){
          steps++;
          if(value<=arr[i]){
            const t=(value-arr[i-1])/(arr[i]-arr[i-1]);
            const y=results.array[i-1]*(1-t)+results.array[i]*t;
            if(!finite(y))throw Error('Interpolation exceeded the finite domain.');
            return y;
          }
        }
        return results.array[n-1];
      }
      if(op==='sum'||op==='average'){
        let sum=0;
        for(let i=0;i<n;i++)sum+=arr[i];
        steps=n;
        if(!finite(sum))throw Error('Reduction exceeded the finite domain.');
        return op==='average'?sum/n:sum;
      }
      const near=op==='nearest'||op==='nearestIndex', hi=op==='maximum'||op==='argmax';
      const target=near?read('query'):0;
      const period=near?read('period'):0;
      if(period<0)throw Error('Nearest period must be nonnegative.');
      if(period>0){
        let best=-1,value=0,distance=Infinity;
        const octave=Math.floor(target/period);
        if(!Number.isSafeInteger(octave))throw Error('Nearest period is too small for this search value.');
        for(let offset=-1;offset<=1;offset++)for(let i=0;i<n;i++){
          const entry=arr[i];
          if(entry<0||entry>=period)throw Error('Periodic table elements must be in [0, period).');
          const candidate=(octave+offset)*period+entry, delta=Math.abs(target-candidate);
          steps++;
          if(delta<distance){best=i;value=candidate;distance=delta;}
        }
        if(best<0||!finite(value))throw Error('No finite periodic candidate.');
        return op==='nearestIndex'?best:value;
      }
      let best=0, distance=near?Math.abs(arr[0]-target):0;
      for(let i=1;i<n;i++){
        if(near){const d=Math.abs(arr[i]-target);if(d<distance){distance=d;best=i;}}
        else if(hi?arr[i]>arr[best]:arr[i]<arr[best])best=i;
      }
      steps=n;
      return ['nearestIndex','argmin','argmax'].includes(op)?best:arr[best];
    }
    return {config, inputs, keys, output, run, get error(){return error;},get steps(){return steps;}};
  }
  const isKind=kind=>kinds.includes(kind);
  function portFor(node,key){
    if(!node||!isKind(node.kind))return null;
    const plan=node.collectionPlan??compile(node.kind,node.params.collection);
    return key?plan.inputs[key]??null:plan.output;
  }
  root.ApexCollections=Object.freeze({version:1,max,arrayKinds,valueKinds,isKind,configure,compile,portFor,binding,prepare});
})(globalThis);
