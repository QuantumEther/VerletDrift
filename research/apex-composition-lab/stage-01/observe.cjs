// Exact insertion points in the pinned z1 response. The CycleRenderer class,
// generated phaseDiag, physics, eligibility expression and calls to render/receive
// stay byte-identical. All acquisition buffers exist before the interval.
const assert=require('node:assert/strict');
function dispatch(m) {
  if(m.labCommand==='start'){
    this.record=true;this.usedBlocks=0;this.usedReceipts=0;this.missedBlocks=0;this.missedReceipts=0;
    this.blockLimit=Math.min(4096,m.limit);this.seq=0;this.port.postMessage({lab:'armed'});return;
  }
  if(m.labCommand==='finish'){
    this.record=false;
    this.port.postMessage({lab:'done',blocks:this.blocks,receipts:this.receipts,nb:this.usedBlocks,nr:this.usedReceipts,
      missedBlocks:this.missedBlocks,missedReceipts:this.missedReceipts});
    return;
  }
  this.renderer.receive(m);
  if(m.type==='mix'){
    this.seq=m.labSeq||0;
    if(this.record){
      if(this.usedReceipts<1024){
        const i=this.usedReceipts++*4;
        this.receipts[i]=this.seq;this.receipts[i+1]=currentFrame;this.receipts[i+2]=currentTime;this.receipts[i+3]=this.renderer.targetRPM;
      }else this.missedReceipts++;
    }
  }
}
function host() {
  const frames=new Float64Array(2048*11), sends=new Float64Array(1024*10), weights=new Float64Array(1024*64);
  let active=false,nf=0,ns=0,seq=0,snap=0,dropF=0,dropS=0,resolveAck=null,ack=null;
  const ids=Object.keys(bankDefs).flatMap(k=>bankDefs[k].map((_,i)=>k+':'+i));
  function command(kind,limit){
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{resolveAck=null;reject(Error('Observer '+kind+' timeout'));},4000);
      resolveAck=m=>{clearTimeout(timeout);resolve(m);};
      phaseNode.port.postMessage({labCommand:kind,limit});
    });
  }
  return {
    async start(limit=4096){await command('start',limit);active=true;},
    recordFrame(ts,elapsed,dt,steps,eligible){
      if(!active)return;
      snap++;
      if(nf===2048){dropF++;return;}
      const i=nf++*11;
      frames[i]=snap;frames[i+1]=performance.now();frames[i+2]=ts;frames[i+3]=STATE.time;
      frames[i+4]=elapsed;frames[i+5]=dt;frames[i+6]=steps;frames[i+7]=STATE.rpm;
      frames[i+8]=eligible?1:0;frames[i+9]=STATE.throttle;frames[i+10]=engineNetTorque;
    },
    send(m) {
      if(m.type!=='mix'||!active)return;
      m.labSeq=++seq;
      if(ns===1024){dropS++;return;}
      const index=ns++, i=index*10;
      sends[i]=seq;sends[i+1]=snap;sends[i+2]=performance.now();sends[i+3]=m.rpm;
      sends[i+4]=m.cut||0;sends[i+5]=m.weights.length;sends[i+6]=STATE.time;
      sends[i+7]=STATE.rpm;sends[i+8]=phaseCount;
      for(let j=0;j<Math.min(32,m.weights.length);j++){
        weights[index*64+j*2]=ids.indexOf(m.weights[j][0]);weights[index*64+j*2+1]=m.weights[j][1];
      }
      sends[i+9]=performance.now();
    },
    accept(m){
      if(!m.lab)return false;
      if(resolveAck){ack=resolveAck;resolveAck=null;ack(m);ack=null;}
      return true;
    },
    async finish(){
      active=false;const d=await command('finish');
      const rows=(buf,width,n)=>Array.from({length:n},(_,i)=>Array.from(buf.subarray(i*width,(i+1)*width)));
      return {producer:rows(frames,11,nf),sends:rows(sends,10,ns),
        weights:Array.from({length:ns},(_,i)=>Array.from({length:sends[i*10+5]},(_,j)=>[ids[weights[i*64+j*2]],weights[i*64+j*2+1]])),
        blocks:rows(d.blocks,12,d.nb),receipts:rows(d.receipts,4,d.nr),
        drops:{hostFrames:dropF,sends:dropS,blocks:d.missedBlocks,receipts:d.missedReceipts}};
    }
  };
}
function transform(src) {
  let html=src;
  function change(anchor,replacement){
    assert.equal(html.split(anchor).length,2,'Missing or duplicated seam '+anchor);
    html=html.replace(anchor,()=>replacement);
  }
  const body="this.renderer=new CycleRenderer(sampleRate);this.port.onmessage=e=>this.renderer.receive(e.data);";
  const init="this.renderer=new CycleRenderer(sampleRate);this.blocks=new Float64Array(4096*12);this.receipts=new Float64Array(1024*4);this.record=false;this.seq=0;this.port.onmessage=e=>this.observeMessage(e.data);";
  change(body,init+'}observeMessage(m){'+dispatch.toString().split('{').slice(1).join('{').slice(0,-1).replace(/\n/g,' ').replace(/'/g,'\\\'') );
  const render='this.renderer.render(out,currentTime);';
  // These snippets live inside z1's single-quoted worklet module source.
  change(render, 'let i=-1;const r=this.renderer;if(this.record){if(this.usedBlocks<this.blockLimit){i=this.usedBlocks++*12;const b=this.blocks;b[i]=currentFrame;b[i+1]=out.length;b[i+2]=this.seq;b[i+3]=r.targetRPM;b[i+4]=r.rpm;b[i+5]=r.phase;b[i+6]=currentTime;b[i+7]=r.voices.size;}else this.missedBlocks++;}'+render+'if(i>=0){this.blocks[i+8]=r.rpm;this.blocks[i+9]=r.phase;this.blocks[i+10]=out[0];this.blocks[i+11]=out[out.length-1];}');
  change("phaseNode.port.onmessage=e=>r2phaseTelemetry(e.data);","phaseNode.port.onmessage=e=>{if(!observer.accept(e.data))r2phaseTelemetry(e.data);};");
  change("function phaseSend(m){","const observer=window.observer=("+host.toString()+")();\nfunction phaseSend(m){observer.send(m);");
  const eligibility="if(ts-lastMix>22){lastMix=ts;mix();}";
  change(eligibility,"observer.recordFrame(ts,elapsed,dt,steps,ts-lastMix>22);"+eligibility);
  const kernel=s=>s.slice(s.indexOf('class CycleRenderer {'),s.indexOf('function phaseSend(m)')).split('const observer=')[0].trim();
  assert.equal(kernel(src),kernel(html));
  return html;
}
module.exports={transform};
