((root)=>{
 'use strict';
 const rows=[
  ['Slow opening',[[0,0],[70,.1],[140,.2],[210,.3],[280,.4],[350,.5],[420,.6],[490,.8]],0,0],
  ['Rapid opening',[[0,0],[28,.8],[48,1]],1,1],
  ['Short blip between 50 ms snapshots',[[0,0],[14,.9],[26,0],[50,0]],1,1],
  ['Sudden release',[[0,.9],[12,0]],0,0],
  ['Repeated blips and cooldown',[[0,0],[10,.9],[24,0],[50,.9],[63,0],[130,.95]],2,2],
  ['Sustained full throttle',[[0,0],[12,1],[40,1],[180,1],[480,1]],1,1],
  ['Low RPM nearest slice',[[0,0,{rpm:1050}],[15,.9,{rpm:1050}]],1,1,0],
  ['High RPM rejection',[[0,0,{rpm:2350}],[15,.9,{rpm:2350}]],0,0],
  ['Gear engagement alone',[[0,.6,{gear:0}],[15,.6,{gear:1,shifting:true}],[200,.6,{gear:1}]],0,0],
  ['Clutch cycle with held input',[[0,.7,{clutch:0}],[12,.7,{clutch:1}],[60,.7,{clutch:0}]],0,0],
  ['Irregular frame cadence',[[0,0],[249,0],[250,.8],[271,0],[490,0]],1,1],
  ['Suspension then fresh press',[[0,0],[18,.9,{audio:false}],[38,0,{audio:false}],[180,0],[191,.9]],2,1]
 ];
 const bank=[960,1290,1750].map((rpm,index)=>({rpm,label:'Generated slot '+(index+1),index,generated:true}));
 function simulate(graph,scenario){
  const plan=root.ApexBlip.compile(graph);
  let smoothed=0,last=0;
  const events=scenario[1].map(([timeMs,value,extra],sequence)=>{
   const dt=(timeMs-last)/1000;last=timeMs;
   smoothed+=(value-smoothed)*(1-Math.exp(-dt/(value>smoothed?.045:.025)));
   return {type:'throttle',sequence:sequence+1,timeMs,value,state:{rpm:1300,throttle:smoothed,clutch:0,gear:0,load:.2,shifting:false,running:true,audio:true,...extra}};
  });
  const traces=[],triggered=[];
  for(const event of events){
   let trigger;
   const report=plan.step(event,bank,request=>{
    trigger={timeMs:event.timeMs,sample:request.sample?.label,slot:request.sample?.index,
     scheduled:event.state.audio,gain:request.gain,blend:request.blend,pitch:request.pitch};
    triggered.push(trigger);
   });
   traces.push({timeMs:event.timeMs,raw:event.value,simulated: event.state.throttle,rate:report.derivative,threshold:report.threshold,...(trigger?{trigger}:{})});
  }
  return {name:scenario[0],traces,triggered,scheduled:triggered.filter(r=>r.scheduled).length};
 }
 root.ApexBlipScenarios={rows,bank,simulate};
})(globalThis);
