(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {createDemo}=window.ApexPublicationLab;
  const configIDs={base:'baseGain',intercept:'intercept',factor:'factor'};
  let config={base:.8,intercept:.3,factor:.25},runtime=createDemo(config),undo=[],rows=[],stepCount=0;
  const say=message=>{$('bridgeStatus').textContent=message;};
  const toText=(value,digits=3)=>Number(value).toFixed(digits);
  function show(){
    $('trace').replaceChildren();
    for(const row of rows){
      const tr=document.createElement('tr');
      const cells=[row.tick,row.timeMs,row.sourceTick===null?'Manual base':'Evaluation '+row.sourceTick,toText(row.effective),
        toText(row.scheduledTarget),row.publish?toText(row.studioPercent,2)+'%':'Missing',row.rejected?'Competing writer rejected':'Declared writer'];
      for(const value of cells){const cell=document.createElement('td');cell.textContent=value;tr.append(cell);}
      $('trace').append(tr);
    }
  }
  function resetState(message){
    runtime=createDemo(config);rows=[];stepCount=0;show();say(message);
  }
  function step(extra={}){
    const clock=$('clock').value,interval=clock==='irregular'?[8,39,13,54,8,22][stepCount%6]:Number(clock);
    const row=runtime.step({dtMs:interval,...extra});stepCount++;
    rows.push(row);if(rows.length>36)rows.shift();show();
    const stats=runtime.diagnostics();
    say(row.rejected??('Evaluation '+row.tick+' · '+row.source+' · '+stats.missing+' missing publications · '+stats.buffered+' committed sample'));
  }
  $('bridgeControls').onsubmit=event=>{
    event.preventDefault();
    const next=Object.fromEntries(Object.entries(configIDs).map(([key,id])=>[key,$(id).valueAsNumber]));
    try{
      const plan=createDemo(next);
      undo.push(config);if(undo.length>16)undo.shift();
      config=next;runtime=plan;rows=[];stepCount=0;show();$('undoBridge').disabled=false;
      say('Draft applied. History retains settings and the publication state starts empty.');
    }catch(error){say(error.message);}
  };
  $('undoBridge').onclick=()=>{
    if(!undo.length)return;
    config=undo.pop();
    for(const [key,id] of Object.entries(configIDs))$(id).value=config[key];
    $('undoBridge').disabled=!undo.length;
    resetState('Prior settings restored. Delayed samples reset.');
  };
  $('resetBridge').onclick=()=>resetState('Channel reset. Next evaluation uses the manual base.');
  $('next').onclick=()=>step();
  $('runBridge').onclick=()=>{for(let i=0;i<8;i++)step();};
  $('gap').onclick=()=>step({publish:false});
  $('conflict').onclick=()=>step({conflict:true});

  function draw(){
    const canvas=$('bridgeGraph'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,m=18,gap=36,box=(w-2*m-3*gap)/4,
      headings=['Studio operation','Publish','One evaluation delay','WIRE19 input'],
      captions=['intercept + factor × gain','Amplitude gain · percent','Last committed sample','Amplitude gain · ratio'];
    ctx.fillStyle='#0b1219';ctx.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){
      const x=m+i*(box+gap);ctx.fillStyle='#172b39';ctx.fillRect(x,32,box,66);
      ctx.strokeStyle=i===2?'#ffcc8a':'#4d6d80';ctx.strokeRect(x,32,box,66);
      ctx.font='bold 16px system-ui';ctx.fillStyle='#e8f0f7';ctx.textAlign='center';ctx.fillText(headings[i],x+box/2,57);
      ctx.font='13px system-ui';ctx.fillStyle='#b8cbd6';ctx.fillText(captions[i],x+box/2,81);
      if(i<3){ctx.strokeStyle='#71dbc9';ctx.beginPath();ctx.moveTo(x+box,65);ctx.lineTo(x+box+gap-5,65);ctx.lineTo(x+box+gap-12,59);ctx.moveTo(x+box+gap-5,65);ctx.lineTo(x+box+gap-12,71);ctx.stroke();}
    }
    const labelX=w/2;
    ctx.strokeStyle='#86a2b5';ctx.beginPath();ctx.moveTo(w-box/2-m,99);ctx.lineTo(w-box/2-m,147);ctx.lineTo(box/2+m,147);ctx.lineTo(box/2+m,102);ctx.lineTo(box/2+m-5,109);ctx.moveTo(box/2+m,102);ctx.lineTo(box/2+m+5,109);ctx.stroke();
    ctx.fillStyle='#0b1219';ctx.fillRect(labelX-139,133,278,26);
    ctx.fillStyle='#c3d3dd';ctx.fillText('Existing WIRE19-to-Studio gain observation',labelX,150);
  }
  draw();step();step();
})();
