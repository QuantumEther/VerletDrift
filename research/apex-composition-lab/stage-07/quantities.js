((root)=>{
  'use strict';
  const dimensions=Object.freeze({
    scalar:'1',time:'T',frequency:'T^-1',frequencyRate:'T^-2',speed:'L T^-1',
    acceleration:'L T^-2',length:'L',mass:'M',power:'M L^2 T^-3',torque:'M L^2 T^-2',
    inertia:'M L^2',lengthRate:'L T^-1',massRate:'M T^-1',powerRate:'M L^2 T^-4'
  });
  // Fixed scale relative to each quantity family’s reference representation.
  const unitRows={
    s:['time',1,'linear','Duration'],ms:['time',.001,'linear','Duration'],
    min:['time',60,'linear','Duration'],h:['time',3600,'linear','Duration'],
    rpm:['frequency',1/60,'linear','Rotational speed'],krpm:['frequency',1000/60,'linear','Rotational speed'],
    'rev/s':['frequency',1,'linear','Rotational speed'],Hz:['frequency',1,'linear'],
    'rpm/s':['frequencyRate',1/60,'linear','Rotational acceleration'],
    'krpm/s':['frequencyRate',1000/60,'linear','Rotational acceleration'],
    'rev/s²':['frequencyRate',1,'linear','Rotational acceleration'],'Hz/s':['frequencyRate',1,'linear'],
    'm/s':['speed',1,'linear','Linear speed'],'km/h':['speed',1/3.6,'linear','Linear speed'],
    'm/s²':['acceleration',1,'linear','Linear acceleration'],
    'ratio/s':['frequency',1,'fraction rate','Throttle opening rate'],
    'pp/s':['frequency',.01,'percentage-point rate','Throttle opening rate'],
    m:['length',1,'linear','Distance'],kg:['mass',1,'linear','Mass'],
    hp:['power',null,'horsepower'],inertia:['inertia',1,'linear','Moment of inertia'],
    'N·m':['torque',1,'linear','Torque'],
    degrees:['scalar',Math.PI/180,'angle','Angle'],rad:['scalar',1,'angle','Angle'],
    ratio:['scalar',1,'fraction'],percent:['scalar',.01,'percent'],
    factor:['scalar',1,'multiplier'],scalar:['scalar',1,'number'],
    dB:['scalar',null,'log-level'],'dB/oct':['scalar',null,'log-slope'],
    cents:['scalar',.01,'pitch-interval','Pitch interval'],
    semitones:['scalar',1,'pitch-interval','Pitch interval'],
    octaves:['scalar',12,'pitch-interval','Pitch interval'],
    Q:['scalar',1,'quality-factor','Filter quality factor'],
    bool:['scalar',null,'boolean','Boolean']
  };
  const units=Object.freeze(Object.fromEntries(Object.entries(unitRows).map(([id,[dim,scale,representation,quantity]])=>
    [id,Object.freeze({dimension:dimensions[dim],scale,representation,quantity})])));
  const labels=Object.freeze({exact:'Exact quantity match',convertible:'Convertible representation',
    semantic:'Different semantic quantities',dimension:'Incompatible dimensions',class:'Different signal classes',
    remap:'Intentional remapping',magnitude:'Magnitude extraction candidate',unknown:'Quantity unverified',
    saturation:'Range saturation',legacy:'Legacy numeric mapping'});
  const guidance={
    convertible:'A compatible unit adapter preserves the quantity.',
    semantic:'Use an explicit map if you intend one quantity to drive the other.',
    dimension:'Use an explicit map only if the relation is intentional.',
    magnitude:'Use MagnitudeIn to extract a number using an explicit reference unit.',
    unknown:'Confirm what the endpoint represents before adding any conversion.',
    saturation:'Check the incoming range and map it explicitly if you need to preserve variation.',
    legacy:'Keep the saved numeric mapping when importing this patch.'
  };
  function port({signalClass='control',unit=null,quantity,displayUnit=unit,range=null,rate=null,temporal=null,magnitude=false}={}){
    const entry=units[unit];
    return {signalClass,dataType:signalClass==='control'?(unit==='bool'?'boolean':'float64'):signalClass==='audio'?'sample stream':
      signalClass==='event'?'event payload':'band-energy profile',
      dimension:entry?.dimension??null,quantity:quantity??entry?.quantity??null,unit,displayUnit,
      representation:entry?.representation??null,scale:entry?.scale??null,range,rate,temporal,magnitude};
  }
  function classify(source,destination,{remap=false,legacy=false,saturated=false,sourceValue}={}){
    const tags=[];
    let compatibility;
    if(source.signalClass!==destination.signalClass||booleanMismatch(source,destination))compatibility='class';
    else if(source.signalClass==='collection')compatibility=source.unit===destination.unit&&source.quantity===destination.quantity?'exact':'semantic';
    else if(source.signalClass!=='control')compatibility=source.quantity&&source.quantity===destination.quantity?'exact':'unknown';
    else if(!source.dimension||!destination.dimension)compatibility='unknown';
    else if(destination.magnitude&&source.quantity&&source.dimension!==dimensions.scalar)compatibility='magnitude';
    else if(source.dimension!==destination.dimension)compatibility='dimension';
    else if(!source.quantity||!destination.quantity)compatibility='unknown';
    else if(source.quantity!==destination.quantity)compatibility='semantic';
    else if(source.unit===destination.unit)compatibility='exact';
    else compatibility=source.scale!==null&&destination.scale!==null?'convertible':'unknown';

    if(legacy)tags.push('legacy');
    if(remap&&source.signalClass===destination.signalClass)tags.push('remap');
    tags.push(compatibility);
    const range=destination.range;
    const outside=value=>Number.isFinite(value)&&
      (value<Math.min(...range)||value>Math.max(...range));
    const potential=Boolean(range&&(outside(sourceValue)||source.range?.some(outside)));
    if(saturated||potential)tags.push('saturation');
    const recommendation=tags.includes('legacy')?'legacy':
      tags.includes('remap')?(tags.includes('saturation')?'saturation':null):
      guidance[compatibility]?compatibility:tags.includes('saturation')?'saturation':null;
    const scale=compatibility==='convertible'?source.scale/destination.scale:null;
    return {primary:tags[0],compatibility,tags,potential,saturated,scale,recommendation:guidance[recommendation]??null};
  }
  const scalarSources={
    rpmRaw:['rpm'],rpm:['ratio','Normalized engine speed'],
    speedPhysical:['m/s'],speed:['ratio','Normalized vehicle speed'],
    throttle:['ratio','Throttle opening'],engineLoad:['ratio','Engine load'],
    clutch:['ratio','Clutch engagement'],upshift:['ratio','Forward upshift state']
  };
  const studioSources={rpm:['rpm'],speed:['km/h'],load:scalarSources.engineLoad,
    throttle:scalarSources.throttle,torque:['N·m'],lfo:['ratio','LFO position']};
  const stockParameters={
    hp:['Hz','Filter cutoff'],lp:['Hz','Filter cutoff'],boomHz:['Hz','Filter center frequency'],
    vol:['ratio','Amplitude gain'],envPan:['ratio','Stereo position'],
    envDistance:['m','Distance'],labourAttack:['s'],labourRelease:['s'],
    labourThreshold:['rpm'],boomQ:['Q'],ebDetune:['cents'],eb2Resolve:['ms'],
    wet:['ratio','Wet balance'],envAmount:['ratio','Reflection strength'],
    coastLevel:['ratio','Road texture blend'],
    specShadow:['percent','Shadow response'],specMid:['percent','Midtone response'],specHigh:['percent','Highlight response']
  };
  const studioParameters={
    attack:['s'],decay:['s'],damping:['s'],time:['s'],pitch:['semitones'],bend:['semitones'],
    cutoff:['Hz','Filter cutoff'],gain:['ratio','Amplitude gain'],amplitude:['ratio','Amplitude gain'],
    pan:['ratio','Stereo position'],threshold:['dB','Compression threshold'],q:['Q'],
    mix:['ratio','Wet balance'],intensity:['ratio','Excitation intensity'],drive:['factor','Saturation drive'],
    tilt:['ratio','Spectral tilt'],strikeLevel:['ratio','Manual strike intensity'],
    response:['scalar','Drive curve exponent'],mechanical:['ratio','Mechanical coupling'],
    direct:['ratio','Direct note playback'],sympathy:['ratio','Sympathetic coupling'],
    bandwidth:['cents','Pitch interval']
  };
  const rateUnits={'rate:rpm':'rpm/s','rate:krpm':'krpm/s','rate:rev/s':'rev/s²','rate:Hz':'Hz/s','rate:m/s':'m/s²'};
  // Each profile declares a verified inlet and the registered representation of q / second.
  // The same evaluator serves every profile, including future non-throttle quantities.
  const derivativeProfiles=Object.freeze({
    'throttle-ratio':Object.freeze({label:'Throttle opening · ratio',input:'ratio',quantity:'Throttle opening',output:'ratio/s'}),
    'throttle-percent':Object.freeze({label:'Throttle opening · percent',input:'percent',quantity:'Throttle opening',output:'pp/s'}),
    rpm:Object.freeze({label:'Rotational speed · RPM',input:'rpm',quantity:'Rotational speed',output:'rpm/s'})
  });
  const derivativeVersion=1,derivativeGap=.25;
  function perSecond(dimension){
    const factors=dimension==='1'?[]:dimension.split(' ');
    const time=factors.find(factor=>factor==='T'||factor.startsWith('T^'));
    const exponent=(time==='T'?1:time?Number(time.slice(2)):0)-1;
    const remaining=factors.filter(factor=>factor!==time);
    if(exponent)remaining.push(exponent===1?'T':'T^'+exponent);
    return remaining.join(' ')||'1';
  }
  function derivativePort(profile,key){
    const spec=derivativeProfiles[profile];
    const metadata=port({unit:key?spec.input:spec.output,quantity:key?spec.quantity:undefined,
      rate:'WIRE19 frame',temporal:'Signed backward difference · elapsed seconds'});
    if(key)return {...metadata,requiresQuantity:true,operator:'Typed Rate of Change'};
    const dimension=perSecond(units[spec.input].dimension);
    if(dimension!==metadata.dimension||units[spec.input].scale!==metadata.scale)
      throw Error('Invalid derivative representation: '+spec.output);
    return {...metadata,dimension};
  }
  function sampleDerivative(state,value,elapsed){
    if(!Number.isFinite(value)){
      state.previous=undefined;
      state.output=undefined;
      state.sampleElapsed=undefined;
      state.sampleStatus='Waiting for signal';
    }else if(!Number.isFinite(elapsed)||elapsed<=0){
      // Graph refreshes pass zero. Keep the last real sample and never consume the inlet.
    }else{
      const gap=elapsed>derivativeGap;
      const priming=state.previous===undefined||gap;
      const result=priming?0:(value-state.previous)/elapsed;
      state.output=Number.isFinite(result)?result:undefined;
      state.sampleElapsed=elapsed;
      state.sampleStatus=gap?'Rebased after frame gap':priming?'Primed':state.output===undefined?'Result out of range':'Sampling';
      state.previous=value;
    }
    return state.output;
  }
  const magnitudeReferences=Object.freeze(Object.keys(units).filter(unit=>units[unit].quantity&&units[unit].scale!==null));
  const magnitudeDefault='rpm/s';
  const referenceLabel=unit=>unit==='degrees'?'Degrees':unit;
  const magnitudeOptions=Object.freeze(Object.fromEntries(magnitudeReferences.map(u=>[u,referenceLabel(u)])));
  const stockReference=unit=>Object.keys(rateUnits).find(key=>rateUnits[key]===unit)??unit;
  function magnitudePort(reference,key){
    return key?{...port({unit:reference,rate:'Control read'}),requiresQuantity:true}:
      port({unit:'scalar',quantity:'Extracted magnitude',rate:'Control read',temporal:'Stateless · no output without an active input'});
  }
  const nonScalar={
    audio:{quantity:'PCM audio',rate:'Audio sample clock',temporal:'Continuous stream'},
    event:{quantity:'Acoustic trigger event',rate:'Event dispatch',temporal:'Discrete messages'},
    spectrum:{quantity:'Octave-band energy profile',rate:'Profile refresh',temporal:'Sampled band energies'}
  };
  const dimensionlessRoles=Object.freeze(['Proportion','Amplitude gain','Throttle opening','Engine load',
    'Normalized engine speed','Normalized vehicle speed','Clutch engagement','Wet balance']);
  function declaredQuantity(unit,quantity){
    if(quantity===undefined||quantity===null||quantity==='')return undefined;
    if(!['ratio','percent'].includes(unit)||!dimensionlessRoles.includes(quantity))
      throw Error('Choose a verified fraction or percentage quantity');
    return quantity;
  }
  function stockPort(id,key,n,unit,control){
    if(n?.kind==='typedRate')return derivativePort(n.profile,key);
    if(n?.kind==='magnitude')return magnitudePort(n.referenceUnit,key);
    const mapping=stockParameters[id]??scalarSources[id];
    // Keep heuristically labelled stock controls unverified.
    const actual=unit??(key?n?.inputUnit:n?.unit);
    const verifiedUnit=mapping?.[0]??(n?rateUnits[actual]??actual:null);
    const configured=key?n?.inputQuantity:n?.quantity;
    const range=control?[control.limits.low,control.limits.high]:
      n?.kind==='map'?(key?[n.fromLow,n.fromHigh]:[n.toLow,n.toHigh]):null;
    return port({unit:verifiedUnit,quantity:mapping?.[1]??configured,displayUnit:verifiedUnit==='ratio'?'percent':verifiedUnit,
      range,rate:scalarSources[id]?'Host telemetry':'WIRE19 frame',
      temporal:n?.kind==='rate'?'Stateful derivative':n?.kind==='smooth'?'Stateful smoothing':null,
      magnitude:n?.kind==='map'&&key==='in'&&actual==='scalar'});
  }
  function studioPort(model,n,key){
    if(!n)return port();
    const collection=root.ApexCollections?.portFor(n,key);if(collection)return collection;
    if(n.kind==='foundation'){
      const compiled=n.foundation??root.ApexOperations.compile(n.params.operation);
      return key?compiled.inputs[key]??port():compiled.output;
    }
    if(n.kind==='magnitude')return magnitudePort(n.params.referenceUnit,key);
    const type=model.types[n.kind],input=key?model.ports(n.kind).find(p=>p.key===key):null;
    const signalClass=input?.unit??type.out??'control';
    if(signalClass!=='control')return port({signalClass,...nonScalar[signalClass]});
    const isMap=n.kind==='map'||n.kind==='curve';
    const [unit,quantity]=(key?studioParameters[key]:studioSources[n.kind])??[];
    const field=key&&model.fields[key];
    const range=isMap?
      key?[n.params.min,n.params.max]:n.kind==='curve'&&n.params.outside==='extend'?null:[n.params.low,n.params.high]:
      field?[field.min,field.max]:n.kind==='lfo'?[0,1]:null;
    return port({unit:isMap&&key==='value'?'scalar':unit,quantity,range,
      rate:key&&!field?.live&&type.event?'At event dispatch':'Control read',
      temporal:key&&type.event&&!field?.live?'Latched when triggered':key&&field?.live?'Live parameter read':n.kind==='lfo'?'Audio-clock position':null,
      magnitude:isMap&&key==='value'});
  }
  function referenceUnits(source,destination){
    if(classify(source,destination).compatibility!=='magnitude'||source.scale===null)return [];
    return Object.keys(units).filter(unit=>{
      const entry=units[unit];
      return entry.dimension===source.dimension&&entry.quantity===source.quantity&&entry.scale!==null;
    });
  }
  // The serialized record captures intent. Coefficients are derived again
  // at compile time from the verified endpoints and this versioned contract.
  function booleanMismatch(source,destination){
    return (source.dataType==='boolean')!==(destination.dataType==='boolean');
  }
  function author(source,destination,referenceUnit){
    if(source.signalClass==='collection'||destination.signalClass==='collection')return root.ApexCollections.binding(source,destination,referenceUnit);
    if(source.signalClass!==destination.signalClass)throw Error('Choose compatible signal classes');
    if(booleanMismatch(source,destination))throw Error('Boolean sockets only accept Boolean outputs');
    if(source.signalClass!=='control')return undefined;
    if(referenceUnit!==undefined){
      if(!referenceUnits(source,destination).includes(referenceUnit))
        throw Error('MagnitudeIn needs a verified source, a compatible reference unit and a numeric Map input');
      return {version:1,kind:'magnitude',from:source.unit,referenceUnit,quantity:source.quantity};
    }
    const {compatibility}=classify(source,destination);
    if(destination.requiresQuantity&&!['exact','convertible'].includes(compatibility))
      throw Error(destination.operator?destination.operator+' needs a verified input matching its configured quantity':
        'MagnitudeIn needs a verified input matching its reference quantity');
    if(compatibility==='convertible')
      return {version:1,kind:'unit',from:source.unit,to:destination.unit,quantity:source.quantity};
    if(['semantic','dimension'].includes(compatibility)&&source.quantity&&destination.quantity)
      throw Error('Choose an explicit Map Range or MagnitudeIn operation for these quantities');
    return {version:1,kind:compatibility==='exact'?'exact':'raw'};
  }
  function prepare(saved,source,destination){
    if(source.signalClass==='collection'||destination.signalClass==='collection')return root.ApexCollections.prepare(saved,source,destination);
    if(booleanMismatch(source,destination))throw Error('Boolean sockets only accept Boolean outputs');
    if(saved===undefined){
      if(source.requiresQuantity||destination.requiresQuantity)throw Error('Connect the '+(destination.operator??'MagnitudeIn')+' input using a verified quantity binding');
      return {};
    }
    if(!saved||saved.version!==1||source.signalClass!=='control'||destination.signalClass!=='control')
      throw Error('Unsupported scalar binding');
    // A historical raw binding records numeric intent even after metadata expands.
    if(saved.kind==='raw'&&!source.requiresQuantity&&!destination.requiresQuantity&&Object.keys(saved).length===2)
      return {binding:{version:1,kind:'raw'}};
    const expected=author(source,destination,saved.kind==='magnitude'?saved.referenceUnit:undefined);
    if(!expected||Object.keys(saved).length!==Object.keys(expected).length||
       Object.keys(expected).some(key=>!Object.hasOwn(saved,key)||saved[key]!==expected[key]))
      throw Error('Saved quantity binding does not match the endpoints');
    const scale=saved.kind==='unit'?source.scale/destination.scale:
      saved.kind==='magnitude'?source.scale/units[saved.referenceUnit].scale:undefined;
    return {binding:expected,scale};
  }
  const apply=(value,scale)=>Number.isFinite(value)&&scale!==undefined?value*scale:value;
  const api={perSecond,derivativeProfiles,derivativeVersion,derivativeGap,derivativePort,sampleDerivative,magnitudeOptions,magnitudeDefault,stockReference,dimensions,units,labels,port,classify,stockPort,studioPort,declaredQuantity,dimensionlessRoles,referenceUnits,author,prepare,apply};
  root.ApexQuantities=api;
})(globalThis);
