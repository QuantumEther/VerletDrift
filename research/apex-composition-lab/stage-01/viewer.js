'use strict';
const el=id=>document.getElementById(id),run=el('run'),zoom=el('zoom'),pan=el('pan'),player=el('player'),plot=el('plot');
const colors=['#125d61','#9c4316','#2446a1','#773a77','#a53f5b','#5c7140','#333'];
for(const id of Object.keys(window.series)){const o=new Option([id.includes('vehicle')?'Vehicle drive':'Analytical ramp',id.startsWith('quiet')?'no stall':'200 ms stall',id.endsWith('obs')?'observed':'reference'].join(' · '),id);run.add(o);}
if(window.series['stall-200-analytical-obs'])run.value='stall-200-analytical-obs';
let record,lines=[],cursor=null,geometry;
function selectTap(){player.src='runs/'+run.value+'/'+el('tap').value+'.wav';}
function changeRun(){
  record=window.series[run.value];lines=Object.keys(record.series);cursor=null;pan.value=0;
  const panel=el('traces');panel.replaceChildren();
  for(const k of lines){
    const label=document.createElement('label'),box=document.createElement('input');
    box.type='checkbox';box.checked=!k.includes('dBFS')&&!k.startsWith('engine_pre_fx · Hz');box.value=k;box.oninput=draw;
    label.append(box,k);panel.append(label);
  }
  const base='runs/'+run.value+'/';
  el('raw').href=base+'replay.json';el('cap').href=base+'capture.json';
  el('blocks').textContent=run.value.endsWith('obs')?'· Per-block CSV':'';el('blocks').href=base+'blocks.csv';
  el('clock').textContent='Largest empirical clock allowance ±'+record.uncertainty.toFixed(1)+' ms. Unwrapped phase and held duration use the renderer frame counter. Target age has gaps outside the calibrated host intervals.';
  selectTap();draw();
}
function draw(){
  const from=+pan.value,width=Math.min(+zoom.value,record.duration),to=from+width;
  pan.max=Math.max(0,Math.ceil(record.duration-width));pan.disabled=pan.max<5;
  if(+pan.value!==from){draw();return;}
  const enabled=[...el('traces').querySelectorAll('input:checked')].map(x=>x.value);
  const rpm=enabled.filter(k=>k.toLowerCase().includes('rpm'));
  const groups=[rpm,...enabled.filter(k=>!rpm.includes(k)).map(k=>[k])].filter(g=>g.length);
  const w=plot.getBoundingClientRect().width,row=99,margin=48,top=8,h=Math.max(80,top+row*groups.length+32),dpr=devicePixelRatio;
  plot.style.height=h+'px';plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr);const ctx=plot.getContext('2d');ctx.scale(dpr,dpr);
  const left=margin,right=w-15, X=t=>left+(t-from)/width*(right-left);geometry={left,right,from,width};
  ctx.font='12px system-ui';ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
  for(const [i,g] of groups.entries()){
    const y0=top+i*row+20,y1=y0+65;
    const visible=g.flatMap(k=>record.series[k].filter(p=>p[0]>=from&&p[0]<=to).map(p=>p[1]));
    let min=visible.length?Math.min(...visible):0,max=visible.length?Math.max(...visible):1;
    if(max-min<1e-7){max+=.5;min-=.5;}const pad=(max-min)*.05;max+=pad;min-=pad;
    const Y=v=>y1-(v-min)/(max-min)*(y1-y0);
    ctx.fillStyle='#f3f5f1';ctx.fillRect(left,y0,right-left,y1-y0);
    for(const [a,b] of record.faults){const x=Math.max(left,X(a)),end=Math.min(right,X(b));if(end>x){ctx.fillStyle='#f8d0ac';ctx.fillRect(x,y0,end-x,y1-y0);}}
    ctx.fillStyle='#40564f';ctx.fillText(max.toFixed(1),2,y0+8);ctx.fillText(min.toFixed(1),2,y1);
    ctx.save();ctx.beginPath();ctx.rect(left,y0,right-left,y1-y0);ctx.clip();
    for(const [j,k] of g.entries()){
      const points=record.series[k];let last=null;
      ctx.beginPath();ctx.strokeStyle=colors[j%colors.length];ctx.lineWidth=1.7;
      for(const [t,v] of points){
        if(t<from-65||t>to+65)continue;
        if(!last||t-last[0]>65)ctx.moveTo(X(t),Y(v));
        else{if(k==='consumed RPM'||k==='transmitted RPM')ctx.lineTo(X(t),Y(last[1]));ctx.lineTo(X(t),Y(v));}
        last=[t,v];
      }
      ctx.stroke();
    }
    ctx.restore();let labelX=left;
    for(const [j,k] of g.entries()){ctx.fillStyle=colors[j%colors.length];ctx.fillText(k,labelX,y0-5);labelX+=ctx.measureText(k).width+12;}
  }
  for(let j=0;j<=5;j++){const t=from+width*j/5;ctx.fillStyle='#40564f';ctx.fillText(Math.round(t)+' ms',Math.min(right-45,X(t)-5),h-8);}
  if(cursor!==null&&cursor>=from&&cursor<=to){
    ctx.strokeStyle='#383c39';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(X(cursor),top);ctx.lineTo(X(cursor),h-27);ctx.stroke();
    const values=enabled.map(k=>{
      let nearest=null;for(const pt of record.series[k])if(!nearest||Math.abs(pt[0]-cursor)<Math.abs(nearest[0]-cursor))nearest=pt;
      return k+'  '+(nearest&&Math.abs(nearest[0]-cursor)<45?nearest[1].toFixed(2):'—');
    });el('readout').textContent='Capture '+cursor.toFixed(1)+' ms · audio frame '+Math.round(record.frame+cursor*record.rate/1000)+'\n'+values.join('   |   ');
  }else el('readout').textContent='';
  el('span').textContent=Math.round(from)+'–'+Math.round(to)+' ms';
}
function point(e){return geometry.from+geometry.width*(e.clientX-plot.getBoundingClientRect().left-geometry.left)/(geometry.right-geometry.left);}
plot.onpointermove=e=>{cursor=point(e);draw();};plot.onclick=e=>{player.currentTime=Math.max(0,point(e)/1000);};
player.ontimeupdate=()=>{if(!player.paused){cursor=player.currentTime*1000;draw();}};
el('focus').onclick=()=>{zoom.value='400';draw();pan.value=1280;cursor=1450;draw();};
zoom.onchange=draw;pan.oninput=draw;run.onchange=changeRun;el('tap').onchange=selectTap;
window.addEventListener('resize',draw);changeRun();
