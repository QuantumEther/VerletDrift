((root)=>{
  'use strict';
  const defaultContract=()=>({
    version:1,id:'studio:audition-gain',writer:'studio:e3-publish',
    source:{unit:'percent',quantity:'Amplitude gain'},
    target:{unit:'ratio',quantity:'Amplitude gain'},
    domain:'control-evaluation',reader:'wire19:vol'
  });
  function createChannel(definition,quantities=root.ApexQuantities){
    if(definition?.version!==1||definition.domain!=='control-evaluation'||
      typeof definition.id!=='string'||typeof definition.writer!=='string'||typeof definition.reader!=='string')
      throw Error('Unsupported publication contract');
    const contract=Object.freeze({...definition,source:Object.freeze({...definition.source}),target:Object.freeze({...definition.target})});
    const from=quantities.port(contract.source),to=quantities.port(contract.target),match=quantities.classify(from,to);
    if(!['exact','convertible'].includes(match.compatibility)||from.dataType!=='float64'||to.dataType!=='float64')
      throw Error('Publisher and subscriber need compatible verified numerical quantities');
    const scale=match.scale??1;
    let committed=null,next=null,current=null,lastTick=-1,lastTime=-Infinity;
    const counts={commits:0,missing:0,conflicts:0,resets:0};
    return Object.freeze({
      contract,
      begin(tick,timeMs){
        if(current)throw Error('Complete the current evaluation first');
        if(!Number.isSafeInteger(tick)||tick<=lastTick||!Number.isFinite(timeMs)||timeMs<lastTime)
          throw Error('Evaluation ordering must be monotonic');
        current={tick,timeMs};
      },
      read(){
        if(!current)throw Error('Read inside a control evaluation');
        // Read only the previous completed transaction, regardless of when publication stages.
        return committed;
      },
      publish(writer,value){
        if(!current)throw Error('Publish inside a control evaluation');
        if(writer!==contract.writer||next){
          counts.conflicts++;
          throw Error(writer===contract.writer?'The writer already published this evaluation':'Writer conflict for '+contract.id);
        }
        const adapted=value*scale;
        if(!Number.isFinite(value)||!Number.isFinite(adapted))throw Error('Published value must be a finite number');
        next=Object.freeze({id:contract.id,writer,value:adapted,emittedValue:value,unit:contract.target.unit,
          quantity:contract.target.quantity,domain:contract.domain,tick:current.tick,timeMs:current.timeMs});
      },
      commit(){
        if(!current)throw Error('No active evaluation');
        // Missing publication clears a previous sample. No indefinitely held stale drive.
        if(next===null)counts.missing++;
        committed=next;
        lastTick=current.tick;lastTime=current.timeMs;
        current=null;next=null;counts.commits++;
      },
      reset(){
        committed=null;next=null;current=null;lastTick=-1;lastTime=-Infinity;counts.resets++;
      },
      diagnostics:()=>({...counts,buffered:Number(committed!==null),staged:Number(next!==null)})
    });
  }
  function derive(effective,intercept,factor){
    if(![effective,intercept,factor].every(Number.isFinite)||factor<0||factor>.85||intercept<0||intercept>1)
      throw Error('Choose finite feedback settings with factor 0–0.85 and intercept 0–1');
    return Math.max(0,Math.min(1,intercept+factor*effective));
  }
  function createDemo(config={},quantities=root.ApexQuantities){
    const base=config.base??.8,intercept=config.intercept??.3,factor=config.factor??.25;
    if(!Number.isFinite(base)||base<0||base>1)throw Error('Base gain must be from 0 to 1');
    derive(base,intercept,factor);
    const contract=defaultContract(),channel=createChannel(contract,quantities);
    let tick=0,time=0;
    return Object.freeze({
      contract,
      step({dtMs=16,publish=true,conflict=false}={}){
        if(!Number.isFinite(dtMs)||dtMs<0||dtMs>1000)throw Error('Time step must be from 0 to 1,000 ms');
        time+=dtMs;
        channel.begin(++tick,time);
        const publication=channel.read(),effective=publication?.value??base;
        const computed=derive(effective,intercept,factor);
        let rejected=null;
        if(conflict){
          try{channel.publish('wire19:competing-writer',70);}
          catch(error){rejected=error.message;}
        }
        if(publish)channel.publish(contract.writer,computed*100);
        const sameFrameReadStable=publication===channel.read();
        channel.commit();
        return {tick,timeMs:time,base,effective,studioPercent:computed*100,sourceTick:publication?.tick??null,
          scheduledTarget:effective*.65,source:publication?.writer??'manual',publish,sameFrameReadStable,rejected};
      },
      reset(){channel.reset();tick=0;time=0;},
      diagnostics:channel.diagnostics
    });
  }

  const api=Object.freeze({defaultContract,createChannel,derive,createDemo});
  root.ApexPublicationLab=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
