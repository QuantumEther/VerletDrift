'use strict';
(() => {
  const {samples, accuracy, sampleCount, simulatedDurationS, profile} = window.coastResults;
  const byId = id => document.getElementById(id);
  const [canvas, metric, original, proposed, seek, run] = ['plot','metric','original','proposed','seek','run'].map(byId);
  const ctx = canvas.getContext('2d');
  const end = samples.at(-1).t;
  let t = 0, started = null, raf = null;
  seek.max = samples.length-1;
  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight, dpr = Math.min(2,devicePixelRatio);
    const dWidth = Math.round(width*dpr), dHeight = Math.round(height*dpr);
    if (canvas.width!==dWidth || canvas.height!==dHeight) {
      canvas.width=dWidth;
      canvas.height=dHeight;
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    const left = 54, top = 22, w = width-left-16, h = height-top-25;
    const error = metric.value==='error';
    const max = error ? 1e-12 : 1, min = error ? -1e-12 : 0;
    const px = s => left+w*s/end;
    const py = value => top+h*(1-(value-min)/(max-min));
    ctx.font='12px monospace';
    ctx.strokeStyle='#364550';
    ctx.fillStyle='#b5c5cf';
    for (let i=0;i<=5;i++) {
      const value=min+(max-min)*i/5, y=py(value);
      ctx.beginPath();
      ctx.moveTo(left,y);
      ctx.lineTo(left+w,y);
      ctx.stroke();
      ctx.textAlign='right';
      ctx.fillText(error ? value.toExponential(0) : value.toFixed(1),left-6,y+4);
    }
    ctx.textAlign='center';
    for (let i=0;i<=3;i++)ctx.fillText(Math.round(end*i/3)+' s',px(end*i/3),top+h+18);
    function trace(select,color,dash) {
      ctx.strokeStyle=color;
      ctx.lineWidth=2;
      ctx.setLineDash(dash);
      ctx.beginPath();
      samples.forEach((sample,index)=>{
        const x=px(sample.t),y=py(select(sample));
        if(index)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if(error)trace(s=>s.reconstructed.gain-s.original.gain,'#f2a9fc',[]);
    else {
      if(original.checked)trace(s=>s.original[metric.value],'#56ded0',[]);
      if(proposed.checked)trace(s=>s.reconstructed[metric.value],'#ffae63',[5,4]);
    }
    const sample=samples[seek.valueAsNumber], x=px(sample.t);
    ctx.strokeStyle='#f6faff';ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(x,top);
    ctx.lineTo(x,top+h);
    ctx.stroke();
    const key=error?'gain':metric.value;
    byId('time').value=sample.t.toFixed(3)+' s';
    byId('read').textContent=
      'Original '+sample.original[key].toFixed(6)+' · Graph '+sample.reconstructed[key].toFixed(6)+
      ' · Difference '+(sample.reconstructed[key]-sample.original[key]).toExponential(2)+
      ' · Speed '+sample.speed.toFixed(2)+' m/s · Throttle '+(sample.throttle*100).toFixed(0)+'%'+
      (sample.brake?' · Braking':'')+(sample.shifting?' · Shifting':'')+(sample.enabled?'':' · Disabled');
  }
  function play(ts){
    if(started===null)started=ts;
    t+=(ts-started)/1000;
    started=ts;
    if(t>=end){t=end;stop()}
    seek.value=samples.findIndex(s=>s.t>=t);
    draw();
    if(raf!==null)raf=requestAnimationFrame(play);
  }
  function stop(){
    cancelAnimationFrame(raf);
    raf=null;
    started=null;
    run.textContent='Play trace';
  }
  run.addEventListener('click',()=>{
    if(raf!==null)return stop();
    t=samples[seek.valueAsNumber].t;
    if(t>=end)t=0;
    run.textContent='Pause trace';
    raf=requestAnimationFrame(play);
  });
  seek.addEventListener('input',()=>{stop();draw()});
  canvas.addEventListener('pointerdown',event=>{
    const ratio=Math.max(0,Math.min(1,(event.offsetX-54)/(canvas.clientWidth-70)));
    seek.value=samples.findIndex(s=>s.t>=ratio*end);
    stop();
    draw();
  });
  for(const control of [metric,original,proposed])control.addEventListener('input',draw);
  new ResizeObserver(draw).observe(canvas);
  const stats=[
    ['Input frames',sampleCount+' / '+simulatedDurationS.toFixed(1)+' s'],
    ['Gain peak / RMS error',accuracy.gain.peak+' / '+accuracy.gain.rms],
    ['Reference median / frame',profile.legacyControlWithStubs.medianUsPerFrame.toFixed(1)+' µs'],
    ['Experimental median / frame',profile.proposedDag.medianUsPerFrame.toFixed(1)+' µs']
  ];
  for(const [key,value] of stats){
    const cell=document.createElement('div'),label=document.createElement('small'),reading=document.createElement('output');
    label.textContent=key;reading.value=value;cell.append(label,document.createElement('br'),reading);byId('stats').append(cell);
  }
})();
