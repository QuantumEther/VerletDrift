((root)=>{
  'use strict';
  const dimensions=Object.freeze({
    scalar:'1',time:'T',frequency:'T^-1',frequencyRate:'T^-2',speed:'L T^-1',
    acceleration:'L T^-2',length:'L',mass:'M',power:'M L^2 T^-3',torque:'M L^2 T^-2',
    inertia:'M L^2',lengthRate:'L T^-1',massRate:'M T^-1',powerRate:'M L^2 T^-4'
  });
  // Scale is advisory metadata expressed relative to a reference representation.
  // Nothing in the graph runtime converts values using this registry.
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
    Q:['scalar',1,'quality-factor','Filter quality factor']
  };
  const units=Object.freeze(Object.fromEntries(Object.entries(unitRows).map(([id,[dim,scale,representation,quantity]])=>
    [id,Object.freeze({dimension:dimensions[dim],scale,representation,quantity})])));
  const labels=Object.freeze({exact:'Exact quantity match',convertible:'Convertible representation',
    semantic:'Different semantic quantities',dimension:'Incompatible dimensions',class:'Different signal classes',
    remap:'Intentional remapping',magnitude:'Magnitude extraction candidate',unknown:'Quantity unverified',
    saturation:'Range saturation',legacy:'Legacy numeric mapping'});
  const guidance={
    convertible:'A future unit adapter could convert this value without changing the quantity.',
    semantic:'Use an explicit map if you intend one quantity to drive the other.',
    dimension:'Use an explicit map only if the relation is intentional.',
    magnitude:'A future MagnitudeIn operator could extract a number using a fixed reference unit.',
    unknown:'Confirm what the endpoint represents before adding any conversion.',
    saturation:'Check the incoming range and map it explicitly if you need to preserve variation.',
    legacy:'Keep the saved numeric mapping when importing this patch.'
  };
  function port({signalClass='control',unit=null,quantity,displayUnit=unit,range=null,rate=null,temporal=null,magnitude=false}={}){
    const entry=units[unit];
    return {signalClass,dataType:signalClass==='control'?'float64':signalClass==='audio'?'sample stream':
      signalClass==='event'?'event payload':'band-energy profile',
      dimension:entry?.dimension??null,quantity:quantity??entry?.quantity??null,unit,displayUnit,
      representation:entry?.representation??null,scale:entry?.scale??null,range,rate,temporal,magnitude};
  }
  function classify(source,destination,{remap=false,legacy=false,saturated=false,sourceValue}={}){
    const tags=[];
    let compatibility;
    if(source.signalClass!==destination.signalClass)compatibility='class';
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
  const api={dimensions,units,labels,port,classify};
  root.ApexQuantities=api;
})(globalThis);
