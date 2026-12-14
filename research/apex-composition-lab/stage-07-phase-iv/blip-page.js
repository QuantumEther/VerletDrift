(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const cases=ApexBlipScenarios.rows;
 const select=$('scenario'), notice=$('notice'), canvas=$('plot'), ctx=canvas.getContext('2d');
 let result,timers=[],context,player,bank,requestId=0;
 for(let i=0;i<cases.length;i++)select.add(new Option(cases[i][0],i));
 function draw(){
  const graph=ApexBlip.factory();
  const sensitivity=$('sensitivity').valueAsNumber, interval=$('cooldown').valueAsNumber;
  graph.nodes.find(n=>n.id==='slope').params.sensitivity=sensitivity;
  graph.nodes.find(n=>n.id==='rearm').params.seconds=Math.max(0,Math.min(5000,Number.isFinite(interval)?interval:75))/1000;
  result=ApexBlipScenarios.simulate(graph,cases[Number(select.value)]);
  const {traces,triggered,scheduled}=result,w=canvas.width,h=canvas.height;
  const max=Math.max(180,traces.at(-1).timeMs+10),x=t=>w*(.025+.95*t/max);
  ctx.clearRect(0,0,w,h);
  for(const [key,color,scale] of [
   ['raw','#80e2f1',v=>h*(.94-.88*v)],['simulated','#efc17d',v=>h*(.94-.88*v)],
   ['rate','#b3ecaa',v=>h*(.5-.4*Math.min(1,Math.max(-1,v/30)))]
  ]){
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();let first=true;
   for(const row of traces){
    if(!Number.isFinite(row[key]))continue;
    if(first)ctx.moveTo(x(row.timeMs),scale(row[key]));else ctx.lineTo(x(row.timeMs),scale(row[key]));
    first=false;
   }
   ctx.stroke();
  }
  ctx.strokeStyle='#eff4f7';ctx.lineWidth=1;
  for(const row of triggered){ctx.beginPath();ctx.moveTo(x(row.timeMs),0);ctx.lineTo(x(row.timeMs),h);ctx.stroke();}
  notice.textContent=triggered.length+' detected · '+scheduled+' eligible for playback · deterministic fixture';
  const table=document.createElement('table');
  const cols=['Time ms','Demand','Filtered','Rate ratio/s','Gate','Recording','Playback'];
  const head=table.createTHead().insertRow();
  for(const name of cols){const cell=document.createElement('th');cell.textContent=name;head.append(cell);}
  const body=table.createTBody(),fmt=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'–';
  for(const t of traces){
   const row=body.insertRow();
   for(const value of [fmt(t.timeMs,1),fmt(t.raw),fmt(t.simulated),fmt(t.rate),t.threshold?'Open':'Closed',
     t.trigger?.sample??'–',t.trigger?t.trigger.scheduled?'Eligible':'Suppressed while suspended':'–'])row.insertCell().textContent=value;
  }
  $('blipTable').replaceChildren(table);
 }
 function stop(){
  requestId++;
  for(const timer of timers)clearTimeout(timer);
  timers=[];
  player?.stop();
 }
 for(const input of [select,$('sensitivity'),$('cooldown')])input.oninput=()=>{stop();draw();};
 $('stop').onclick=stop;
 $('play').onclick=async()=>{
  stop();
  const request=requestId;
  try{
   if(!context){
    context=new AudioContext();const gain=context.createGain();gain.gain.value=.35;gain.connect(context.destination);
    player=ApexBlip.createPlayer(()=>({context,destination:gain}));
    bank=ApexBlip.fixture(context);
   }
   await context.resume();
   if(request!==requestId)return;
   for(const t of result.triggered){
    if(!t.scheduled)continue;
    timers.push(setTimeout(()=>{
     const play=player.play({...t,sample:bank[t.slot]});
     const label=play.selected??play.why;
     notice.textContent='Fixture · '+label+(Number.isFinite(play.time)?' scheduled at '+play.time.toFixed(3)+' audio seconds':'');
    },t.timeMs));
   }
   if(!result.scheduled)notice.textContent='This scenario schedules no recordings.';
  }catch(error){notice.textContent=error.message;}
 };
 addEventListener('pagehide',()=>{stop();void context?.close();});
 draw();
})();
