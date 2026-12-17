import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
try {
const result=await p.evaluate(()=>{
 const make=(id,x,y,w=100,h=85)=>({id,l:x,r:x+w,t:y,b:y+h});
 const samples=[];
 for(const [count,columns] of [[10,4],[25,5],[50,8],[80,10],[96,12]]){
  const cards=Array.from({length:count},(_,i)=>make('c'+i,(i%columns)*170,Math.floor(i/columns)*130));
  const others=[], timings=[], routes={}, conflicts=[];
  for(let i=0;i<Math.min(48,count*2);i++){
   const a=cards[(i*17+2)%count],b=cards[(i*7+1)%count];
   if(a===b)continue;
   const source=a.id+'-out',s=[a.r,a.t+36],e=[b.l,b.t+58];
   const start=performance.now();
   const route=Router431.solve({s,e,source,from:a.id,to:b.id,fan:i%3},cards,others,{style:'adaptive',stable:20});
   timings.push(performance.now()-start);
   const endpointError=Math.max(Math.hypot(s[0]-route.pts[0][0],s[1]-route.pts[0][1]),
    Math.hypot(e[0]-route.pts.at(-1)[0],e[1]-route.pts.at(-1)[1]));
   const blocked=cards.filter(r=>r!==a&&r!==b&&Router431.intersects(route.pts,r)).map(r=>r.id);
   routes[route.type]=(routes[route.type]||0)+1;
   if(endpointError>0.05||blocked.length)conflicts.push({i,from:a.id,to:b.id,endpointError,blocked,type:route.type});
   others.push({route,source});
  }
  samples.push({count,columns,routes,conflicts,timings});
 }
 const unblocked=Router431.solve({s:[100,42],e:[440,42],via:[[270,20]],from:'a',to:'b'},[make('a',0,0),make('b',440,0)],[],{style:'adaptive',stable:20});
 const blocked=Router431.solve({s:[100,42],e:[440,42],via:[[270,20]],from:'a',to:'b'},[make('a',0,0),make('b',440,0),make('obstacle',230,0)],[],{style:'adaptive',stable:20});
 return {samples,waypoint:{openType:unblocked.type,openSuspended:!!unblocked.suspended,blockedType:blocked.type,blockedSuspended:!!blocked.suspended}};
});
write('EVIDENCE/routing.json',JSON.stringify(result,null,2));
}finally{await browser.close();}
