(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const canvas=$('map'), pen=canvas.getContext('2d');
  let network=[], focus=-1, level=20;
  function graph(size){
    const columns=Math.ceil(Math.sqrt(size*2));
    const rows=Math.ceil(size/columns);
    const cellX=(canvas.width-24)/columns,cellY=(canvas.height-20)/rows;
    return Array.from({length:size},(_,id)=>({id,
      x:12+(id%columns)*cellX,y:10+Math.floor(id/columns)*cellY,w:cellX*.78,h:cellY*.62,
      sources:id?[id-1,...(id>columns&&id%3===0?[id-columns]:[])]:[]}));
  }
  function draw(){
    pen.clearRect(0,0,canvas.width,canvas.height);
    pen.strokeStyle='#354f62';pen.beginPath();
    for(const node of network)for(const source of node.sources){
      const parent=network[source];
      pen.moveTo(parent.x+parent.w,parent.y+parent.h/2);pen.lineTo(node.x,node.y+node.h/2);
    }
    pen.stroke();
    for(const node of network){
      pen.fillStyle=node.id===focus?'#396c74':'#224356';
      pen.fillRect(node.x,node.y,node.w,node.h);
      if(level>=25){
        pen.fillStyle='#e1edf2';pen.font='9px monospace';
        pen.fillText(String(node.id),node.x+2,node.y+10,node.w-4);
      }
      if(level>=50){
        pen.fillStyle='#81dfda';
        pen.fillRect(node.x-1,node.y+node.h*.58,3,3);pen.fillRect(node.x+node.w-1,node.y+node.h*.58,3,3);
      }
      if(level>=80){
        pen.fillStyle='#96abb8';pen.font='8px monospace';
        pen.fillText(level>=125?'r · × .93':'ratio',node.x+2,node.y+node.h-2,node.w-4);
      }
    }
  }
  function refresh(){
    network=graph(Number($('count').value));level=Number($('scale').value);focus=-1;
    $('result').textContent='';draw();
  }
  canvas.onclick=event=>{
    const box=canvas.getBoundingClientRect();
    const x=(event.clientX-box.left)*canvas.width/box.width,y=(event.clientY-box.top)*canvas.height/box.height;
    const node=network.find(n=>x>=n.x&&x<=n.x+n.w&&y>=n.y&&y<=n.y+n.h);
    if(!node)return;
    focus=node.id;draw();
    $('selected').textContent='Operation '+node.id+' · Inputs '+(node.sources.join(', ')||'none')+' · Output ratio';
  };
  function measure(){
    for(let i=0;i<10;i++)draw();
    const times=Array.from({length:25},()=>{
      const clock=performance.now();
      for(let n=0;n<4;n++)draw();
      return (performance.now()-clock)*250;
    }).sort((a,b)=>a-b);
    return {nodes:network.length,links:network.reduce((a,b)=>a+b.sources.length,0),level,
      medianUs:times[12],p95Us:times[23],maxUs:times.at(-1)};
  }
  $('count').onchange=$('scale').onchange=refresh;
  $('measure').onclick=()=>{
    const result=measure();
    $('result').textContent=result.nodes+' operations · median '+result.medianUs.toFixed(1)+' µs · P95 '+result.p95Us.toFixed(1)+' µs';
  };
  refresh();
  window.apexScaleMeasure=measure;
})();
