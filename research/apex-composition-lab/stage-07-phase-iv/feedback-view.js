(() => {
  'use strict';
  const $=id=>document.getElementById(id),lab=window.ApexFeedbackLab,initial=lab.defaultGraph();
  const colors=['#6ce1d3','#ffc881','#a4b5ff'];
  const inputs=[];
  const switches=[];
  let context,playing,current,dirty=false,playbackGeneration=0;
  const status=message=>{$('status').textContent=message;};
  function field(value,label,min,max,step){
    const input=document.createElement('input');
    Object.assign(input,{type:'number',value,min,max,step,required:true});
    input.setAttribute('aria-label',label);
    return input;
  }
  for(const mode of initial.modes){
    const row=document.createElement('tr'),head=document.createElement('th');head.scope='row';head.textContent=mode.id;
    row.append(head);
    const set={
      frequency:field(mode.frequency,mode.id+' tuning',15,20000,.1),
      decay:field(mode.decay,mode.id+' decay',.015,5,.005),
      distance:field(mode.distance,mode.id+' distance',0,20,.01)
    };
    for(const input of Object.values(set)){
      const cell=document.createElement('td');cell.append(input);row.append(cell);
    }
    inputs.push({id:mode.id,set});
    $('modes').append(row);
  }
  for(const edge of initial.edges){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.checked=true;label.append(input,edge.from+' → '+edge.to);
    $('edgeSwitches').append(label);switches.push({edge,input});
  }
  function settings(){
    const modes=inputs.map(({id,set})=>({id,...Object.fromEntries(Object.entries(set).map(([key,input])=>[key,input.valueAsNumber]))}));
    const {value:target}=$('target');
    const pulses=Number($('pulses').value);
    return {
      ...initial,modes,couplingRate:$('coupling').valueAsNumber,sampleRate:Number($('rate').value),
      edges:switches.filter(row=>row.input.checked).map(({edge})=>({...edge,delayMs:$('delay').valueAsNumber})),
      impulses:Array.from({length:pulses},(_,i)=>({at:i*.23,target,level:pulses===1?.58:.40}))
    };
  }
  const isReady=()=>Boolean(current&&!dirty);
  function stateChanged(){
    dirty=true;
    $('download').disabled=$('config').disabled=true;
    status('Controls changed. Apply and render, or strike to render and hear the new settings.');
  }
  $('controls').addEventListener('input',stateChanged);

  function setup(canvas,xWord,yWord,xTicks,yTicks){
    const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
    ctx.fillStyle='#0b1219';ctx.fillRect(0,0,W,H);
    ctx.font='12px system-ui';ctx.fillStyle='#a5bac8';
    const left=57,right=W-15,top=16,bottom=H-49;
    const X=x=>left+x*(right-left),Y=y=>bottom-y*(bottom-top);
    ctx.strokeStyle='#263747';ctx.lineWidth=1;
    for(let i=0;i<xTicks.length;i++){
      const x=X(i/(xTicks.length-1));ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
      ctx.textAlign='center';ctx.fillText(xTicks[i],x,bottom+16);
    }
    for(let i=0;i<yTicks.length;i++){
      const y=Y(i/(yTicks.length-1));ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
      ctx.textAlign='right';ctx.fillText(yTicks[i],left-6,y+4);
    }
    ctx.textAlign='center';ctx.fillText(xWord,(left+right)/2,H-10);
    ctx.save();ctx.translate(12,(top+bottom)/2);ctx.rotate(-Math.PI/2);ctx.fillText(yWord,0,0);ctx.restore();
    return {ctx,X,Y};
  }
  function line(ctx,color,points,X,Y){
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));
    ctx.stroke();
  }
  function plot(graph,data){
    const {waveform,history,pcm,sampleRate,peakByMode,witnesses}=data,labels=['0','1','2','3','4'];
    {
      const {ctx,X,Y}=setup($('wave'),'Seconds','Amplitude',labels,['−.24','−.12','0','.12','.24']);
      ctx.strokeStyle=colors[0];ctx.beginPath();
      waveform.forEach(([lo,hi],i)=>{const x=X(i/(waveform.length-1));ctx.moveTo(x,Y(.5+lo/.48));ctx.lineTo(x,Y(.5+hi/.48));});
      ctx.stroke();
    }
    {
      const limit=Math.max(1e-9,...history.flat());
      const {ctx,X,Y}=setup($('energy'),'Seconds','Mode |z|²',labels,[0,limit/2,limit].map(x=>x.toPrecision(2)));
      for(const [mode,color] of colors.entries()){
        line(ctx,color,history.map((row,i)=>[i/(history.length-1),row[mode]/limit]),X,Y);
      }
    }
    {
      const {ctx,X,Y}=setup($('spectrum'),'Frequency (Hz)','dBFS',['0','550','1100','1650','2200'],['−96','−72','−48','−24','0']);
      line(ctx,colors[0],lab.spectrum(pcm,sampleRate).map(({hz,db})=>[hz/2200,(db+96)/96]),X,Y);
    }
    {
      const canvas=$('topology'),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
      ctx.fillStyle='#0b1219';ctx.fillRect(0,0,W,H);
      const points=new Map([['A',[W*.50,46]],['B',[W*.25,182]],['C',[W*.75,182]]]);
      ctx.textAlign='center';ctx.font='13px system-ui';
      for(const edge of graph.edges){
        const [ax,ay]=points.get(edge.from),[bx,by]=points.get(edge.to),dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);
        const x=dx/d,y=dy/d,nx=-y,ny=x;
        const sx=ax+x*30+nx*10,sy=ay+y*30+ny*10,ex=bx-x*33+nx*10,ey=by-y*33+ny*10;
        ctx.lineWidth=2;ctx.strokeStyle=graph.couplingRate?'#79b3c9':'#506674';
        ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);
        ctx.lineTo(ex-x*9+nx*5,ey-y*9+ny*5);ctx.moveTo(ex,ey);ctx.lineTo(ex-x*9-nx*5,ey-y*9-ny*5);ctx.stroke();
        ctx.fillStyle='#b5c8d4';ctx.fillText(edge.delayMs+' ms',(sx+ex)/2+nx*11,(sy+ey)/2+ny*11);
      }
      for(const [index,mode] of graph.modes.entries()){
        const [x,y]=points.get(mode.id);ctx.beginPath();ctx.arc(x,y,28,0,2*Math.PI);
        ctx.fillStyle='#182d3a';ctx.fill();ctx.strokeStyle=colors[index];ctx.stroke();ctx.fillStyle=colors[index];
        ctx.fillText(mode.id,x,y-3);ctx.fillText(mode.frequency.toFixed(1)+' Hz',x,y+13);
      }
    }
    $('causality').textContent=witnesses.length?'Delay witnesses: '+witnesses.map(x=>x.edge+' ('+x.delaySamples+' samples)').join(', '):
      'No cycle present in the enabled directed routes.';
    $('peakModes').replaceChildren(...peakByMode.flatMap((peak,i)=>{
      const span=document.createElement('span');span.style.color=colors[i];span.textContent=data.modes[i]+' peak '+peak.toFixed(4);
      return i?[document.createTextNode(' · '),span]:[span];
    }));
  }
  function stop(){
    playbackGeneration++;
    if(!playing)return;
    const {source,fade}=playing;playing=null;
    const now=context.currentTime;
    fade.gain.cancelScheduledValues(now);fade.gain.setTargetAtTime(0,now,.003);
    source.stop(now+.02);$('stop').disabled=true;
  }
  function apply(){
    if(!$('controls').reportValidity())return false;
    try{
      const graph=settings(),start=performance.now(),result=lab.render(graph),renderTime=performance.now()-start;
      stop();current={graph,result,renderTime};dirty=false;$('download').disabled=$('config').disabled=false;
      plot(graph,result);
      status(result.renderedEvents+' impulses · '+result.pcm.length.toLocaleString()+' samples · '+renderTime.toFixed(1)+
        ' ms render · mix peak '+result.peak.toFixed(4)+' · RMS '+result.rms.toFixed(4));
      return true;
    }catch(error){
      status(error.message);return false;
    }
  }
  $('controls').onsubmit=event=>{event.preventDefault();apply();};
  $('play').onclick=async()=>{
    try{
      if(!isReady()&&!apply())return;
      stop();
      const request=++playbackGeneration;
      context??=new AudioContext();
      await context.resume();
      if(request!==playbackGeneration)return;
      const {result}=current;
      const buffer=context.createBuffer(1,result.pcm.length,result.sampleRate);
      buffer.copyToChannel(result.pcm,0);
      const source=context.createBufferSource(),fade=context.createGain();
      source.buffer=buffer;source.connect(fade);fade.connect(context.destination);
      const now=context.currentTime;
      fade.gain.setValueAtTime(0,now);fade.gain.linearRampToValueAtTime(.82,now+.004);
      playing={source,fade};$('stop').disabled=false;
      source.onended=()=>{
        source.disconnect();fade.disconnect();
        if(playing?.source===source){playing=null;$('stop').disabled=true;status('Playback finished · mix peak '+result.peak.toFixed(4));}
      };
      source.start(now);
      status('Playing '+result.renderedEvents+' impulses · buffer '+result.sampleRate+' Hz · device context '+context.sampleRate+' Hz');
    }catch(error){status(error.message);}
  };
  $('stop').onclick=()=>{stop();status('Playback stopped.');};
  function download(blob,name){
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('config').onclick=()=>{if(isReady())download(new Blob([JSON.stringify(current.graph,null,2)],{type:'application/json'}),'coupled-resonator-graph.json');};
  $('download').onclick=()=>{
    if(!isReady())return;
    const {pcm,sampleRate}=current.result,n=pcm.length,bytes=new ArrayBuffer(44+n*2),view=new DataView(bytes);
    const tag=(at,s)=>[...s].forEach((char,i)=>view.setUint8(at+i,char.charCodeAt(0)));
    tag(0,'RIFF');view.setUint32(4,36+n*2,true);tag(8,'WAVE');tag(12,'fmt ');
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
    tag(36,'data');view.setUint32(40,n*2,true);
    for(let i=0;i<n;i++)view.setInt16(44+i*2,Math.round(pcm[i]*32767),true);
    download(new Blob([bytes],{type:'audio/wav'}),'apex-resonators-fixture.wav');
  };
  apply();
})();
