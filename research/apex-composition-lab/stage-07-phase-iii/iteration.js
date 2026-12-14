/* Bounded, synchronous collection operations for trusted prototype kernels. */
((root)=>{
  "use strict";
  const maxRows=128;
  const maxNested=4;
  const maxWork=16384;
  function list(rows){
    if(!Array.isArray(rows)||rows.length>maxRows)throw Error("Expected at most "+maxRows+" rows");
    return rows;
  }
  function finite(value,label){
    if(!Number.isFinite(value))throw Error(label+" must be finite");
    return value;
  }
  function positive(value,label){
    if(finite(value,label)<=0)throw Error(label+" must be positive");
    return value;
  }
  function budget({signal,limit=maxWork}={}){
    if(!Number.isInteger(limit)||limit<1||limit>maxWork)throw Error("Invalid work limit");
    let work=0,depth=0;
    function iterate(rows,transform){
      list(rows);
      if(depth>=maxNested)throw Error("Iteration nesting limit");
      depth++;
      try{
        for(let i=0;i<rows.length;i++){
          if(signal?.aborted)throw Error("Iteration cancelled");
          if(++work>limit)throw Error("Exceeded "+limit+" row operations");
          transform(rows[i],i);
        }
      }finally{depth--;}
    }
    return {
      get work(){return work;},
      each:iterate,
      map(rows,fn){const result=[];iterate(rows,(row,i)=>result.push(fn(row,i)));return result;},
      filter(rows,fn){const result=[];iterate(rows,(row,i)=>{if(fn(row,i))result.push(row);});return result;},
      flatMap(rows,fn){
        const result=[];
        iterate(rows,(row,i)=>{
          iterate(fn(row,i),entry=>{
            if(result.length>=maxRows)throw Error("Flattened result capacity exceeded");
            result.push(entry);
          });
        });
        return result;
      },
      reduce(rows,fn,initial){let result=initial;iterate(rows,(row,i)=>result=fn(result,row,i));return result;},
      repeat(count,fn){iterate(range(count),(_,i)=>fn(i));}
    };
  }
  function range(count){
    if(!Number.isInteger(count)||count<0||count>maxRows)throw Error("Invalid bounded range");
    return Array.from({length:count},(_,i)=>i);
  }
  function at(rows,i){
    list(rows);
    return Number.isInteger(i)&&i>=0&&i<rows.length?{valid:true,value:rows[i]}:{valid:false};
  }
  function concat(a,b){return list([...list(a),...list(b)]);}
  function slice(rows,start,end){
    if(!Number.isInteger(start)||end!==undefined&&!Number.isInteger(end))throw Error("Slice bounds must be integers");
    return list(rows).slice(start,end);
  }
  function rowSort(rows,key){
    return list(rows).map((row,index)=>({row,key:finite(key(row),"Sort key"),index}))
      .sort((a,b)=>a.key-b.key||a.index-b.index).map(entry=>entry.row);
  }
  function argmin(rows,metric,ops=budget()){
    let choice=null,score=Infinity;
    ops.each(rows,(entry,index)=>{
      const error=finite(metric(entry,index),"Selection metric");
      if(error<score){choice={entry,index,error};score=error;}
    });
    return choice;
  }
  const pitch = hz=>1200*Math.log2(positive(hz,"Frequency"));
  function nearestLinear(samples,hz,ops=budget()){
    const target=pitch(hz);
    return argmin(samples,sample=>Math.abs(pitch(sample.hz)-target),ops);
  }
  function prepareNearest(samples){
    const sorted=list(samples).map((entry,index)=>({entry,index,pitch:pitch(entry.hz)}))
      .sort((a,b)=>a.pitch-b.pitch||a.index-b.index);
    const unique=sorted.filter((entry,index)=>index===0||entry.pitch!==sorted[index-1].pitch);
    return hz=>{
      const target=pitch(hz);
      if(!unique.length)return null;
      let lo=0,hi=unique.length;
      while(lo<hi){
        const mid=(lo+hi)>>>1;
        if(unique[mid].pitch<target)lo=mid+1;
        else hi=mid;
      }
      let best=null;
      function consider(sample){
        const {entry,index,pitch:samplePitch}=sample;
        const error=Math.abs(samplePitch-target);
        if(best&&error>best.error)return false;
        if(!best||error<best.error||index<best.index)best={entry,index,error};
        return true;
      }
      // Walk the equal-score neighbors as well. Near the limits of float64
      // precision, unequal sample pitches can yield equal numerical distances.
      for(let i=lo;i<unique.length&&consider(unique[i]);i++){}
      for(let i=lo-1;i>=0&&consider(unique[i]);i--){}
      return best;
    };
  }

  function tuning({rootHz,degrees,samples,method="linear",signal}){
    positive(rootHz,"Root");
    const tryLookup=method==="prepared"?prepareNearest(samples):null;
    const ops=budget({signal});
    const rows=ops.map(degrees,(degree,index)=>{
      const cents=finite(degree,"Cents");
      const hz=positive(rootHz*2**(cents/1200),"Pitch target");
      const match=tryLookup?tryLookup(hz):nearestLinear(samples,hz,ops);
      return {index,cents,hz,sample:match?.entry.id??null,playbackRate:match?hz/match.entry.hz:null,errorCents:match?.error??null};
    });
    return {rows,work:ops.work,method};
  }

  function createScanner({low=.2,high=.35,cooldown=.18}={}){
    if(![low,high,cooldown].every(Number.isFinite)||low<0||high<=low||high>1||cooldown<0)throw Error("Expected 0 ≤ low < high ≤ 1 and nonnegative cooldown");
    let prior=new Map(),last=null;
    return {
      reset(){prior.clear();last=null;},
      frame(items,{x,y,sigma,time,signal}){
        finite(x,"Vehicle x");finite(y,"Vehicle y");positive(sigma,"Attenuation radius");finite(time,"Timestamp");
        // A duplicate timestamp cannot advance state. Reject invalid gaps/order before mutating.
        if(last!==null&&time<=last)throw Error("Scanner timestamp must increase");
        const next=new Map();
        const events=[];
        const ops=budget({signal});
        const rows=ops.map(items,item=>{
          if(typeof item.id!=="string"||!item.id||next.has(item.id))throw Error("Rod IDs must be unique and nonempty");
          const {id,left,forward,hz}=item;
          positive(hz,"Rod pitch");
          const distance=Math.hypot(finite(left,"Rod x")-x,finite(forward,"Rod y")-y);
          const excitation=Math.exp(-distance/sigma);
          const history=prior.get(id);
          const armed=excitation>=high||(excitation>low&&!!history?.armed);
          const fire=armed&&!history?.armed&&time-(history?.lastFired??-Infinity)>=cooldown;
          if(fire)events.push({id,at:time,hz,excitation});
          next.set(id,{armed,lastFired:fire?time:history?.lastFired??-Infinity});
          return {id,hz,distance,excitation,armed,fire};
        });
        // Publish one atomic state update after the whole bounded pass succeeds.
        prior=next;
        last=time;
        return {rows,events,work:ops.work};
      }
    };
  }
  const api={maxRows,maxWork,budget,range,at,concat,slice,rowSort,argmin,nearestLinear,prepareNearest,tuning,createScanner};
  root.ApexIteration=api;
  if(typeof module==="object")module.exports=api;
})(globalThis);
