import os,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *
folder=Path(sys.argv[1])
old=os.getenv('M45_OLD')=='1'
patches={}
for name in ['reconvergent-11','default-with-reconvergence','reconvergent-audio']:
    patches[name]=json.loads((Path(os.environ['M45_EVIDENCE'])/'T/projects'/f'{name}.json').read_text())['graph']
result=ev("""({patches,old})=>{
 const results={};
 let compare=[],drawing=[];
 const show=render;
 render=(...args)=>{const a=performance.now();try{return show(...args)}finally{drawing.push(performance.now()-a)}};
 if(!old){
   const inner=compareInputs45;
   compareInputs45=(...args)=>{const a=performance.now();try{return inner(...args)}finally{compare.push(performance.now()-a)}};
 }
 function summary(xs){const a=xs.slice().sort((x,y)=>x-y);return {count:a.length,median:a[Math.floor(a.length/2)],p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1),samples:xs}}
 for(const [name,G] of Object.entries(patches)){
   if(old&&name!=='reconvergent-11')continue;
   replaceGraph(G);
   const times=[],frames=[],searches=[];
   for(let i=0;i<(old?4:24);i++){
     compare=[];drawing=[];
     const start=performance.now(), n=routingStats431.searches;
     change(()=>{const n=node('constantRatio','benchspare');n.x=4000;n.y=3400;g.nodes.push(n)});
     const ms=performance.now()-start, cost=compare[0], draw=drawing[0];
     if(i)times.push({ms,compare:cost??null,render:draw,searches:routingStats431.searches-n});
     undo();
   }
   results[name]={total:summary(times.map(x=>x.ms)),render:summary(times.map(x=>x.render)),
     searches:summary(times.map(x=>x.searches)),compare:old?null:summary(times.map(x=>x.compare))};
 }
 return results;
}""",dict(patches=patches,old=old))
(folder/('perf-old.json' if old else 'perf-new.json')).write_text(json.dumps(result,indent=2))
for name,data in result.items():
 print(name,{k:round(v['p95'],2) for k,v in data.items() if v},flush=True)
finish()
