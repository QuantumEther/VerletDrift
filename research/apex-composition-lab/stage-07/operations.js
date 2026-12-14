((root)=>{
  'use strict';
  if(typeof module==='object'&&module.exports&&!root.ApexQuantities)require('./quantities.js');
  const quantities=root.ApexQuantities;
  const version=1;
  const bool='bool', proportion='ratio', scalar='scalar';
  const booleanOperations=new Set(['and','or','not','xor']);
  const comparisons=new Set(['gt','gte','lt','lte','eq','neq','approx','within','outside']);
  const sameQuantityOperations=new Set(['add','subtract','minimum','maximum','lerp','gt','gte','lt','lte','eq','neq','approx']);
  const dimensionlessFunctions=new Set(['power','sqrt','exp','ln','log2','log10','asin','acos','atan']);
  const trigonometric=new Set(['sin','cos','tan']);
  const rangeOperations=new Set(['clamp','within','outside','wrap','pingPong']);
  const pitchAndLevel=new Set(['centsToRatio','dBToGain']);
  const intervalOperations=new Set(['add','subtract']);
  const portLabels={
    a:'Value A',b:'Value B',t:'Interpolation factor',tolerance:'Absolute tolerance',
    low:'Lower endpoint',high:'Upper endpoint',fromLow:'Input from',fromHigh:'Input to',
    condition:'Condition',yes:'Value when true',no:'Value when false'
  };
  const rows={
    constant:['Typed constant','','A user-entered value with an explicit quantity or Boolean type.'],
    add:['Add','a b','Convert B into the representation of A, then add.'],
    subtract:['Subtract','a b','Convert B into the representation of A, then subtract B from A.'],
    multiply:['Multiply','a b','Multiply values and combine their units.'],
    divide:['Divide','a b','Divide values and subtract their dimensional exponents. Zero divisor is invalid.'],
    negate:['Negate','a','Reverse the sign.'],
    absolute:['Absolute value','a','Return the magnitude in the same representation.'],
    minimum:['Minimum','a b','Return the smaller compatible value.'],
    maximum:['Maximum','a b','Return the larger compatible value.'],
    clamp:['Clamp','a low high','Keep A inside the inclusive interval. Reversed bounds are invalid.'],
    power:['Power','a b','Raise a plain dimensionless value to a plain dimensionless exponent.'],
    sqrt:['Square root','a','Take the principal square root of a nonnegative plain number.'],
    modulo:['Modulo','a b','Return the nonnegative remainder for a positive period in the units of A.'],
    floor:['Floor','a','Round down in the configured representation.'],
    ceiling:['Ceiling','a','Round up in the configured representation.'],
    round:['Round','a','Round to nearest, with ties toward positive infinity.'],
    fraction:['Fraction','a','Subtract the floor of A in its configured representation.'],
    lerp:['Linear interpolation','a b t','Interpolate between compatible endpoints. Values of t outside 0–1 extrapolate.'],
    mapRange:['Map Range','a fromLow fromHigh low high','Map one declared quantity to another. Optionally clamp the interpolation factor.'],
    exp:['Exponential','a','Compute e to a plain dimensionless power.'],
    ln:['Natural logarithm','a','Return the natural logarithm of a positive plain number.'],
    log2:['Base-2 logarithm','a','Return the base-2 logarithm of a positive plain number.'],
    log10:['Base-10 logarithm','a','Return the base-10 logarithm of a positive plain number.'],
    sin:['Sine','a','Evaluate the sine of an angle.'],
    cos:['Cosine','a','Evaluate the cosine of an angle.'],
    tan:['Tangent','a','Evaluate the tangent away from odd multiples of π/2.'],
    asin:['Inverse sine','a','Return the principal angle in radians. Input must lie in [−1, 1].'],
    acos:['Inverse cosine','a','Return the principal angle in radians. Input must lie in [−1, 1].'],
    atan:['Inverse tangent','a','Return the principal angle in radians.'],
    sign:['Sign','a','Return −1, 0 or 1 as a plain number.'],
    wrap:['Wrap','a low high','Wrap periodically into [low, high).'],
    pingPong:['Ping-pong','a low high','Reflect periodically between the inclusive endpoints.'],
    centsToRatio:['Cents to frequency ratio','a','Convert a pitch interval to a frequency multiplier using 2^(cents/1200).'],
    dBToGain:['Decibels to amplitude gain','a','Convert amplitude decibels to linear amplitude gain using 10^(dB/20).'],
    gt:['Greater than','a b','Compare compatible quantities.'],
    gte:['Greater than or equal','a b','Compare compatible quantities.'],
    lt:['Less than','a b','Compare compatible quantities.'],
    lte:['Less than or equal','a b','Compare compatible quantities.'],
    eq:['Equal','a b','Exact equality after compatible representation conversion.'],
    neq:['Not equal','a b','Exact inequality after compatible representation conversion.'],
    approx:['Approximately equal','a b tolerance','Compare with a nonnegative absolute tolerance in the units of A.'],
    within:['Within range','a low high','Test inclusive containment in a compatible interval.'],
    outside:['Outside range','a low high','Test strict exclusion from a compatible inclusive interval.'],
    and:['AND','a b','True when both Boolean inputs are true.'],
    or:['OR','a b','True when either Boolean input is true.'],
    not:['NOT','a','Invert a Boolean input.'],
    xor:['XOR','a b','True when Boolean inputs differ.'],
    select:['Select','condition yes no','Return a value from compatible branches based on a Boolean condition. Upstream evaluation is unchanged.']
  };
  const operations=Object.freeze(Object.fromEntries(Object.entries(rows).map(([id,[label,keys,description]])=>[
    id,Object.freeze({label,description,inputs:Object.freeze(keys.split(' ').filter(Boolean).map(key=>Object.freeze({key,label:portLabels[key]})))})
  ])));
  const knownQuantities={
    ratio:['Proportion','Amplitude gain','Throttle opening','Engine load','Normalized engine speed','Normalized vehicle speed',
      'Clutch engagement','Wet balance','Stereo position','Reflection strength','Road texture blend','Excitation intensity',
      'LFO position','Spectral tilt','Manual strike intensity','Mechanical coupling','Direct note playback','Sympathetic coupling',
      'Forward upshift state','Frequency ratio'],
    factor:['Multiplier','Frequency ratio','Saturation drive'],
    scalar:['Number','Extracted magnitude','Drive curve exponent'],
    Hz:['Frequency','Filter cutoff','Filter center frequency'],
    'Hz/s':['Frequency rate'],
    dB:['Decibel level','Compression threshold'],
    'dB/oct':['Decibel slope'],
    hp:['Power']
  };
  knownQuantities.percent=knownQuantities.ratio;
  const aliases={rpm:'RPM',krpm:'kRPM',degrees:'Degrees',rad:'Radians',bool:'Boolean',scalar:'Number'};
  const unitOptions=Object.freeze(Object.fromEntries(Object.keys(quantities.units).map(unit=>[unit,aliases[unit]??unit])));
  const semanticLabel=/^[^\p{Cc}\p{Cf}]{1,120}$/u;
  function quantityOptions(unit){
    if(!Object.hasOwn(unitOptions,unit))return [];
    return [...(knownQuantities[unit]??[quantities.units[unit].quantity].filter(Boolean))];
  }
  function declaration(raw={},fallback={unit:proportion,quantity:'Proportion'}){
    const {unit=fallback.unit,quantity=(unit===fallback.unit?fallback.quantity:undefined)??quantityOptions(unit)[0]}=raw;
    if(!Object.hasOwn(unitOptions,unit)||typeof quantity!=='string'||!semanticLabel.test(quantity)||quantity!==quantity.trim())
      throw Error('Choose a registered unit and a valid semantic quantity label');
    const options=quantityOptions(unit);
    // Ratio and registered number/frequency units may carry a declared semantic role.
    // Immutable semantic representations such as angle, rotational speed and time
    // cannot be relabelled to bypass compatibility checks.
    const roleUnit=['ratio','percent','factor','scalar','Hz','Hz/s','dB','dB/oct','hp'].includes(unit);
    if(!roleUnit&&!options.includes(quantity))throw Error(unit+' must represent '+options.join(' or '));
    return {unit,quantity};
  }
  function requireNumber(metadata){
    if(metadata.dataType!=='float64')throw Error('This operation needs a numerical input');
  }
  function describe(declared){
    return {...quantities.port(declared),rate:'Control read',temporal:'Stateless',requiresQuantity:true,operator:'Foundation'};
  }
  function representationChange(source,destination){
    const {compatibility,scale}=quantities.classify(source,destination);
    if(compatibility==='exact')return 1;
    if(compatibility==='convertible')return scale;
    throw Error('Cannot combine '+source.quantity+' ('+source.unit+') with '+destination.quantity+' ('+destination.unit+')');
  }
  const plain=new Set(['Number','Proportion','Multiplier','Extracted magnitude','Frequency ratio']);
  function isPlain(p){return p.dataType==='float64'&&p.dimension==='1'&&plain.has(p.quantity)&&p.scale!==null;}
  function requirePlain(p){
    if(!isPlain(p))throw Error('Use a plain dimensionless value, proportion or multiplier');
  }
  function isLogarithmic(p){return p.representation?.startsWith('log-');}
  function dimensionProduct(lhs,rhs,sign){
    const exponents=new Map();
    for(const [dimension,coefficient] of [[lhs,1],[rhs,sign]]){
      for(const term of dimension==='1'?[]:dimension.split(' ')){
        const [base,exponent='1']=term.split('^');
        exponents.set(base,(exponents.get(base)??0)+coefficient*Number(exponent));
      }
    }
    return ['M','L','T'].filter(base=>exponents.get(base)).map(base=>{
      const exponent=exponents.get(base);
      return exponent===1?base:base+'^'+exponent;
    }).join(' ')||'1';
  }
  function productOutput(a,b,divide){
    if(a.scale===null||b.scale===null)throw Error('Convert logarithmic or unverified units explicitly before multiplying or dividing');
    if(!divide&&a.quantity==='Amplitude gain'&&b.quantity==='Amplitude gain')
      return describe({unit:'ratio',quantity:'Amplitude gain'});
    if(divide&&a.quantity===b.quantity&&a.dimension===b.dimension)
      return describe({unit:'ratio',quantity:'Proportion'});
    if(isPlain(b))return a;
    if(!divide&&isPlain(a))return b;
    if(divide&&b.quantity==='Duration'){
      const rates={'Throttle opening':a.unit==='percent'?'pp/s':'ratio/s',
        'Rotational speed':({'rev/s':'rev/s²',rpm:'rpm/s',krpm:'krpm/s'})[a.unit],
        'Linear speed':'m/s²', Frequency:'Hz/s', Distance:'m/s'};
      const rate=rates[a.quantity];
      if(rate)return describe(declaration({unit:rate}));
    }
    const dimension=dimensionProduct(a.dimension,b.dimension,divide?-1:1);
    const quantity=divide?a.quantity+' / '+b.quantity:[a.quantity,b.quantity].sort().join(' × ');
    return {...describe({unit:'scalar',quantity}),dimension,unit:'SI ['+dimension+']',representation:'coherent SI'};
  }
  function defaultValue(op,key,metadata){
    if(metadata.dataType==='boolean')return false;
    if(key==='a'&&['ln','log2','log10'].includes(op))return 1;
    if(key==='high'||key==='fromHigh'||key==='tolerance'||(key==='b'&&['divide','modulo','power'].includes(op)))return 1;
    return 0;
  }
  function build(raw={}){
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==undefined&&raw.version!==version)
      throw Error('Unsupported Foundation operation version');
    const op=raw.op??'add';
    // Unrecognized settings should not be interpreted as a different operation.
    if(!Object.hasOwn(operations,op))throw Error('Unknown Foundation operation: '+op);
    const definition=operations[op];
    const config={version,op,ports:{},defaults:{}};
    const inputs={};
    let output;
    if(op==='constant'){
      const constant=declaration(raw.constant,{unit:proportion,quantity:'Proportion'});
      output=describe(constant);
      const value=raw.constant?.value??defaultValue(op,'constant',output);
      if(output.dataType==='boolean'?typeof value!=='boolean':!Number.isFinite(value))
        throw Error('Invalid typed constant');
      config.constant={...constant,value};
    }else{
      const outputRequest=raw.output===undefined?undefined:declaration(raw.output);
      for(const {key} of definition.inputs){
        let fallback;
        if(booleanOperations.has(op)||key==='condition')fallback={unit:bool,quantity:'Boolean'};
        else if(op==='select'&&key==='no')fallback=config.ports.yes;
        else if(key==='t')fallback={unit:proportion,quantity:'Proportion'};
        else if(key==='a'&&trigonometric.has(op))fallback={unit:'rad',quantity:'Angle'};
        else if(key==='a'&&pitchAndLevel.has(op))fallback=declaration({unit:op==='centsToRatio'?'cents':'dB'});
        else if(key==='low'||key==='high')fallback=op==='mapRange'?(config.ports.low??outputRequest):config.ports.a;
        else if(key==='fromLow'||key==='fromHigh'||key==='tolerance'||key==='b'&&(sameQuantityOperations.has(op)||op==='modulo'))fallback=config.ports.a;
        else if(dimensionlessFunctions.has(op)||key==='b'&&['multiply','divide'].includes(op))fallback={unit:scalar,quantity:'Number'};
        const declared=declaration(raw.ports?.[key],fallback);
        const metadata=describe(declared);
        const isBoolean=booleanOperations.has(op)||key==='condition';
        if(isBoolean&&metadata.dataType!=='boolean')throw Error('Boolean input '+key+' must use the Boolean unit');
        if(!isBoolean&&op!=='select')requireNumber(metadata);
        const value=raw.defaults?.[key]??defaultValue(op,key,metadata);
        if(metadata.dataType==='boolean'?typeof value!=='boolean':!Number.isFinite(value))throw Error('Invalid default for '+key);
        config.ports[key]=declared;
        config.defaults[key]=value;
        inputs[key]=metadata;
      }
      if(sameQuantityOperations.has(op)||op==='modulo')representationChange(inputs.b,inputs.a);
      if(intervalOperations.has(op)&&isLogarithmic(inputs.a))
        throw Error('Convert logarithmic levels into the intended linear representation first');
      if(rangeOperations.has(op)){
        representationChange(inputs.low,inputs.a);
        representationChange(inputs.high,inputs.a);
      }
      if(op==='mapRange'){
        representationChange(inputs.fromLow,inputs.a);
        representationChange(inputs.fromHigh,inputs.a);
        representationChange(inputs.high,inputs.low);
        if(raw.clamp!==undefined&&typeof raw.clamp!=='boolean')throw Error('Map Range clamp must be Boolean');
        config.clamp=raw.clamp??true;
      }
      if(op==='approx')representationChange(inputs.tolerance,inputs.a);
      if(op==='lerp')requirePlain(inputs.t);
      if(dimensionlessFunctions.has(op)){
        requirePlain(inputs.a);
        if(inputs.b)requirePlain(inputs.b);
      }
      if(trigonometric.has(op))representationChange(inputs.a,describe({unit:'rad',quantity:'Angle'}));
      if(op==='select')representationChange(inputs.no,inputs.yes);
      if(op==='centsToRatio')representationChange(inputs.a,describe({unit:'cents',quantity:'Pitch interval'}));
      if(op==='dBToGain'&&inputs.a.unit!=='dB')throw Error('Decibel conversion requires dB');
      if(booleanOperations.has(op)||comparisons.has(op))output=describe({unit:bool,quantity:'Boolean'});
      else if(op==='multiply'||op==='divide')output=productOutput(inputs.a,inputs.b,op==='divide');
      else if(op==='select')output=inputs.yes;
      else if(op==='mapRange')output=inputs.low;
      else if(op==='centsToRatio')output=describe({unit:'factor',quantity:'Frequency ratio'});
      else if(op==='dBToGain')output=describe({unit:'ratio',quantity:'Amplitude gain'});
      else if(['asin','acos','atan'].includes(op))output=describe({unit:'rad',quantity:'Angle'});
      else if(dimensionlessFunctions.has(op)||trigonometric.has(op)||op==='sign')output=describe({unit:scalar,quantity:'Number'});
      else output=inputs.a;
      if(outputRequest){
        const destination=describe(outputRequest);
        const outputScale=representationChange(output,destination);
        config.output=outputRequest;
        return {config,inputs,output:destination,outputScale,native:output};
      }
    }
    return {config,inputs,output,outputScale:1,native:output};
  }
  function wrapOffset(value,period){
    const remainder=value%period;
    return remainder<0?remainder+period:remainder;
  }
  function requireBounds(low,high,{strict=false}={}){
    if(low>high||strict&&low===high)
      throw Error(strict?'Upper endpoint must exceed lower endpoint':'Lower endpoint cannot exceed upper endpoint');
  }
  function operationKernel(op,inputs,native,config){
    const inA=inputs.a;
    const inB=inputs.b;
    const convert=(key,target)=>representationChange(inputs[key],target);
    const lowScale=rangeOperations.has(op)?convert('low',inA):1;
    const highScale=rangeOperations.has(op)?convert('high',inA):1;
    if(op==='mapRange'){
      const fromLow=convert('fromLow',inA),fromHigh=convert('fromHigh',inA),toHigh=convert('high',inputs.low);
      return (_a,_b,read)=>{
        const a=read('a'),start=read('fromLow',fromLow),end=read('fromHigh',fromHigh);
        if(end===start)throw Error('Map Range input endpoints cannot coincide');
        const width=end-start;
        if(!Number.isFinite(width))throw Error('Map Range input width exceeds the finite domain');
        let t=(a-start)/width;
        if(config.clamp)t=Math.min(1,Math.max(0,t));
        return read('low')*(1-t)+read('high',toHigh)*t;
      };
    }
    if(op==='select'){
      const noScale=convert('no',inputs.yes);
      return (_a,_b,read)=>read('condition')?read('yes'):read('no',noScale);
    }
    if(op==='multiply'||op==='divide'){
      const aScale=inA.scale/native.scale,bScale=inB.scale;
      if(op==='multiply')return (a,b)=>(a*aScale)*(b*bScale);
      return (a,b)=>{
        if(b===0)throw Error('Division by zero');
        return (a*aScale)/(b*bScale);
      };
    }
    if(rangeOperations.has(op))return (a,_b,read)=>{
      const low=read('low',lowScale),high=read('high',highScale);
      requireBounds(low,high,{strict:op==='wrap'||op==='pingPong'});
      if(op==='clamp')return Math.max(low,Math.min(high,a));
      if(op==='within')return a>=low&&a<=high;
      if(op==='outside')return a<low||a>high;
      const width=high-low;
      if(!Number.isFinite(width)||op==='pingPong'&&!Number.isFinite(2*width))throw Error('Period exceeds the finite domain');
      if(op==='wrap')return low+wrapOffset(a-low,width);
      const phase=wrapOffset(a-low,2*width);
      return low+(phase<=width?phase:2*width-phase);
    };
    const kernels={
      add:(a,b)=>a+b,
      subtract:(a,b)=>a-b,
      negate:a=>-a,
      absolute:Math.abs,
      minimum:(a,b)=>Math.min(a,b),
      maximum:(a,b)=>Math.max(a,b),
      power:(a,b)=>(a*inA.scale)**(b*inB.scale),
      sqrt:a=>Math.sqrt(a*inA.scale),
      modulo:(a,period)=>{
        if(period<=0)throw Error('Modulo needs a positive period');
        return wrapOffset(a,period);
      },
      floor:Math.floor,
      ceiling:Math.ceil,
      round:Math.round,
      fraction:a=>a-Math.floor(a),
      lerp:(a,b,read)=>{
        const t=read('t',inputs.t.scale);
        return a*(1-t)+b*t;
      },
      exp:a=>Math.exp(a*inA.scale),
      ln:a=>Math.log(a*inA.scale),
      log2:a=>Math.log2(a*inA.scale),
      log10:a=>Math.log10(a*inA.scale),
      sin:a=>Math.sin(a*inA.scale),
      cos:a=>Math.cos(a*inA.scale),
      tan:a=>{
        const angle=a*inA.scale;
        if(Math.abs(Math.cos(angle))<=Number.EPSILON)throw Error('Tangent is undefined at this angle');
        return Math.tan(angle);
      },
      asin:a=>Math.asin(a*inA.scale),
      acos:a=>Math.acos(a*inA.scale),
      atan:a=>Math.atan(a*inA.scale),
      sign:Math.sign,
      centsToRatio:a=>2**(a*inA.scale/12),
      dBToGain:a=>10**(a/20),
      gt:(a,b)=>a>b,
      gte:(a,b)=>a>=b,
      lt:(a,b)=>a<b,
      lte:(a,b)=>a<=b,
      eq:(a,b)=>a===b,
      neq:(a,b)=>a!==b,
      and:(a,b)=>a&&b,
      or:(a,b)=>a||b,
      not:a=>!a,
      xor:(a,b)=>a!==b
    };
    if(op==='approx'){
      const toleranceScale=convert('tolerance',inA);
      return (a,b,read)=>{
        const tolerance=read('tolerance',toleranceScale);
        if(tolerance<0)throw Error('Approximate equality needs a nonnegative tolerance');
        return Math.abs(a-b)<=tolerance;
      };
    }
    return kernels[op];
  }
  const empty=Object.freeze({});
  function compile(raw){
    const {config,inputs,output,outputScale,native}=build(raw);
    const {op,defaults,constant}=config;
    const kernel=op==='constant'?null:operationKernel(op,inputs,native,config);
    const bScale=(sameQuantityOperations.has(op)||op==='modulo')?representationChange(inputs.b,inputs.a):1;
    let error=null;
    let current=empty;
    function read(key,scale=1){
      const value=Object.hasOwn(current,key)?current[key]:defaults[key];
      if(inputs[key].dataType==='boolean'){
        if(typeof value!=='boolean')throw Error('Expected a Boolean value at '+key);
        return value;
      }
      if(!Number.isFinite(value))throw Error('No finite numeric value at '+key);
      const converted=value*scale;
      if(!Number.isFinite(converted))throw Error('Conversion exceeds the finite domain at '+key);
      return converted;
    }
    function evaluate(values=empty){
      error=null;
      if(constant)return constant.value;
      current=values;
      try{
        const result=kernel(inputs.a?read('a'):undefined,inputs.b?read('b',bScale):undefined,read);
        if(typeof result==='boolean')return result;
        const value=result*outputScale;
        if(!Number.isFinite(value))throw Error(operations[op].label+' has no finite result for these inputs');
        return value===0?0:value;
      }catch(problem){
        error=problem.message;
        return undefined;
      }finally{current=empty;}
    }
    return {config,inputs,output,evaluate,run(values){const value=evaluate(values);return {value,error};}};
  }
  function normalize(raw){return build(raw).config;}
  function configure(op){return normalize({op});}
  const api=Object.freeze({version,operations,unitOptions,quantityOptions,normalize,configure,compile});
  root.ApexOperations=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
