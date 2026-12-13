const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium', args:['--no-sandbox']});
 try{
 const page=await b.newPage();
 await page.goto(process.env.APEX_URL||'http://127.0.0.1:5877/research/apex-composition-lab/stage-07/');
 const data=await page.evaluate(()=>{
 const {fields,types,ports,demos}=ApexStudioModel;
 const graphs=[...ApexShowcase.instruments,...demos].map(({id,patch,controls,badge,description,tip,mode})=>{
 const {name,nodes,links,groups}=patch;
 return {id,name,nodes,links,groups,controls,badge,description,tip,mode};
 });
 const {empty,link,make,compile}=ApexStudioModel;
 const stress={...empty(),name:'Stress · 48 nodes / 120 cables'};
 let previous=['e3-in'];
 stress.nodes.push(make('e3-in','pre'));
 for(let layer=1;layer<=8;++layer){
   const current=Array.from({length:layer===8?1:layer===7?4:7},(_,i)=>{
     const id='e3-pass-'+layer+'-'+i;
     stress.nodes.push({...make(id,layer===8?'output':'mixer',{gain:.25}),title:layer===8?'Patch output':'Bus '+layer+' · '+(i+1)});
     const count=layer===1?1:layer===7?(i===0?1:2):layer===8?4:layer===2&&i<3?2:3;
     for(let j=0;j<count;++j)stress.links.push(link(previous[(i+j*3)%previous.length],id,'audio'));
     return id;
   });
   previous=current;
 }
 compile(stress,()=>false);
 graphs.push({...stress,id:'stress'});
 return {graphs,fields,types,ports:Object.fromEntries(Object.keys(types).map(k=>[k,ports(k)]))};
 });
 const {studioPatch,wireGraph}=require('../stage-07/typed-rate-example.json');
 data.bridge={studioPatch,wireGraph};
 console.table(data.graphs.map(({id,name,nodes,links,groups})=>[id,name,nodes.length,links.length,groups.length]));
 fs.writeFileSync('graph-data.js','window.apexGraphs='+JSON.stringify(data)+';\n');
 }finally{await b.close()}
})();
