/* Orthogonal A* in canvas coordinates. Only geometry changes invalidate routes. */
(() => {
  'use strict';
  const intersects = (a,b,r) => Math.min(a.x,b.x)<r.right && Math.max(a.x,b.x)>r.left &&
    Math.min(a.y,b.y)<r.bottom && Math.max(a.y,b.y)>r.top;
  const vertical = (a,b,r) => a.x>r.left&&a.x<r.right&&Math.min(a.y,b.y)<r.bottom&&Math.max(a.y,b.y)>r.top;
  const horizontal = (a,b,r) => a.y>r.top&&a.y<r.bottom&&Math.min(a.x,b.x)<r.right&&Math.max(a.x,b.x)>r.left;
  const blocked = (a,b,rects) => rects.some(r=>a.x===b.x?vertical(a,b,r):a.y===b.y?horizontal(a,b,r):intersects(a,b,r));
  const point = (x,y) => ({x,y});
  const same = (a,b) => a.x===b.x&&a.y===b.y;
  function compact(points) {
    const result=[];
    for(const p of points){
      const last=result.at(-1),before=result.at(-2);
      if(last&&same(p,last))continue;
      if(before&&((before.x===last.x&&p.x===last.x&&(last.y-before.y)*(p.y-last.y)>=0)||
        (before.y===last.y&&p.y===last.y&&(last.x-before.x)*(p.x-last.x)>=0)))result.pop();
      result.push(p);
    }
    return result;
  }
  function rounded(points,radius=5) {
    const items=compact(points);
    const first=items[0];
    let d='M '+first.x+' '+first.y;
    for(let i=1;i<items.length-1;i++){
      const a=items[i-1],b=items[i],c=items[i+1];
      const r=Math.min(radius,Math.hypot(b.x-a.x,b.y-a.y)/2,Math.hypot(c.x-b.x,c.y-b.y)/2);
      const enter=point(b.x+Math.sign(a.x-b.x)*r,b.y+Math.sign(a.y-b.y)*r);
      const leave=point(b.x+Math.sign(c.x-b.x)*r,b.y+Math.sign(c.y-b.y)*r);
      d+=' L '+enter.x+' '+enter.y+' Q '+b.x+' '+b.y+' '+leave.x+' '+leave.y;
    }
    return d+' L '+items.at(-1).x+' '+items.at(-1).y;
  }

  class Heap {
    items=[];
    push(item){
      const a=this.items;
      let i=a.length;a.push(item);
      while(i){const p=(i-1)>>1;if(a[p][0]<=item[0])break;a[i]=a[p];i=p;}
      a[i]=item;
    }
    pop(){
      const a=this.items,first=a[0],tail=a.pop();
      if(a.length){
        let i=0;
        for(let j=1;j<a.length;j=2*i+1){
          if(j+1<a.length&&a[j+1][0]<a[j][0])j++;
          if(a[j][0]>=tail[0])break;
          a[i]=a[j];i=j;
        }
        a[i]=tail;
      }
      return first;
    }
  }

  class Router {
    key='';
    paths=new Map();
    prepare(boxes,width,height,edges){
      // Center and endpoint coordinates are independent of scroll and zoom.
      const key=JSON.stringify([width,height,[...boxes],[...edges]]);
      if(key===this.key)return;
      const previous=this.boxes??new Map(),oldStep=this.step;
      const changed=[...new Set([...previous.keys(),...boxes.keys()])].filter(id=>JSON.stringify(previous.get(id))!==JSON.stringify(boxes.get(id)));
      this.key=key;this.boxes=boxes;
      this.step=Math.max(9,Math.ceil(Math.sqrt(width*height/52000)));
      this.cols=Math.ceil(width/this.step)+2;
      this.rows=Math.ceil(height/this.step)+2;
      this.rects=[...boxes.values()].map(r=>({left:r.left-7,right:r.right+7,top:r.top-7,bottom:r.bottom+7}));
      this.grid=new Uint8Array(this.cols*this.rows);
      this.traffic=new Uint16Array(this.grid.length);
      this.distance=new Float64Array(this.grid.length*5);
      this.from=new Int32Array(this.distance.length);
      if(oldStep!==this.step)this.paths.clear();
      for(const [cached,record] of this.paths){
        const invalid=!edges.has(record.id)||!record.d||changed.includes(record.source)||changed.includes(record.target)||
          changed.some(id=>{
            const r=boxes.get(id);
            return r&&record.points.some((p,i)=>i&&blocked(record.points[i-1],p,
              [{left:r.left-12,right:r.right+12,top:r.top-12,bottom:r.bottom+12}]));
          });
        if(invalid){this.paths.delete(cached);continue;}
        for(const p of record.cells){
          const x=p.x/this.step,y=p.y/this.step;
          if(x>=0&&x<this.cols&&y>=0&&y<this.rows)this.traffic[y*this.cols+x]++;
        }
      }
      for(const r of this.rects){
        for(let y=Math.max(0,Math.floor(r.top/this.step));y<=Math.min(this.rows-1,Math.ceil(r.bottom/this.step));y++){
          for(let x=Math.max(0,Math.floor(r.left/this.step));x<=Math.min(this.cols-1,Math.ceil(r.right/this.step));x++){
            if(x*this.step>r.left-this.step*.5&&x*this.step<r.right+this.step*.5&&
               y*this.step>r.top-this.step*.5&&y*this.step<r.bottom+this.step*.5)this.grid[y*this.cols+x]=1;
          }
        }
      }
    }
    through(a,b,edge,spread,waypoints){
      if(!waypoints.length)return this.find(a,b,edge,spread);
      const dots=[a,...waypoints.map(([x,y])=>point(x,y)),b];
      return dots.slice(1).map((end,i)=>{
        const start=dots[i];
        return this.find(start,end,edge,spread,i?{right:start.x-12}:undefined,i<dots.length-2?{left:end.x+12}:undefined);
      }).join(' ');
    }
    find(a,b,edge,spread=0,fromBox,toBox) {
      const key=JSON.stringify([edge.id,a,b,spread,fromBox,toBox]);
      if(this.paths.size>640)this.paths.clear();
      if(this.paths.has(key))return this.paths.get(key).d;
      const source=fromBox??this.boxes.get(edge.source),target=toBox??this.boxes.get(edge.target);
      const step=this.step, cols=this.cols,rows=this.rows;
      const elbowA=point(Math.ceil((source.right+12)/step)*step,a.y);
      const elbowB=point(Math.floor((target.left-12)/step)*step,b.y);
      const others=[...this.boxes].filter(([id])=>id!==edge.source&&id!==edge.target).map(([,r])=>r);
      const clear=path=>path.every((p,i)=>!i||!blocked(path[i-1],p,this.rects));
      // Most adjacent lanes admit a short orthogonal path. Test a few
      // inexpensive corridors before spending time in the grid search.
      const middle=Math.round((elbowA.x+elbowB.x)/2/step)*step;
      const stagger=Math.min(5,Math.max(-5,spread))*step;
      const choices=[middle+stagger,middle,elbowA.x,elbowB.x,middle+step*2,middle-step*3];
      for(const x of choices){
        const interior=[elbowA,point(x,a.y),point(x,b.y),elbowB];
        if(!clear(interior)||blocked(a,elbowA,others)||blocked(elbowB,b,others))continue;
        const points=[a,...interior,b],d=rounded(points);
        this.paths.set(key,{d,points,cells:[],id:edge.id,source:edge.source,target:edge.target});return d;
      }
      const gridPoint=id=>point(id%cols*step,Math.floor(id/cols)*step);
      const candidates=(end,side)=>{
        const result=[];
        const x=Math.round(end.x/step),y=Math.round(end.y/step);
        for(let i=0;i<=2;i++)for(let j=-3;j<=3;j++){
          const cx=x+i*side,cy=y+j;
          if(cx<0||cx>=cols||cy<0||cy>=rows)continue;
          const id=cy*cols+cx,p=gridPoint(id),turn=point(p.x,end.y);
          if(!this.grid[id]&&!blocked(end,turn,this.rects)&&!blocked(turn,p,this.rects))result.push({id,cost:Math.abs(j)*1.65+i+Math.abs(j-spread)*.12,turn});
        }
        return result;
      };
      const starts=candidates(elbowA,1),ends=candidates(elbowB,-1);
      const goal=new Map(ends.map(item=>[item.id,item]));
      let best=Infinity,win=-1;
      const priorities=new Heap();
      const distance=this.distance.fill(Infinity),from=this.from.fill(-1);
      const heur=id=>Math.abs(id%cols-elbowB.x/step)+Math.abs(Math.floor(id/cols)-elbowB.y/step);
      for(const s of starts){
        const key=s.id*5+4;
        distance[key]=s.cost;priorities.push([s.cost+heur(s.id),key,s.cost]);
      }
      let budget=10000;
      if(ends.length)while(priorities.items.length&&budget--){
        const [bestPossible,k,actual]=priorities.pop();
        if(actual!==distance[k])continue;
        if(bestPossible>best+2)break;
        const id=Math.floor(k/5),dir=k%5;
        if(goal.has(id)&&actual+goal.get(id).cost<best){best=actual+goal.get(id).cost;win=k;}
        const x=id%cols,y=Math.floor(id/cols);
        for(const [next,d,valid] of [[id+1,0,x+1<cols],[id+cols,1,y+1<rows],[id-1,2,x>0],[id-cols,3,y>0]]){
          if(!valid||this.grid[next])continue;
          const n=next*5+d,c=actual+1+(dir===d||dir===4?0:2.25)+Math.min(this.traffic[next],7)*.44;
          if(c<distance[n]){distance[n]=c;from[n]=k;priorities.push([c+heur(next),n,c]);}
        }
      }
      let d='',points=[],cells=[];
      if(win>=0){
        const ids=[];
        for(let k=win;k>=0;k=from[k])ids.push(Math.floor(k/5));
        ids.reverse();
        for(const id of ids)this.traffic[id]++;
        cells=ids.map(gridPoint);
        points=[a,elbowA,starts.find(s=>s.id===ids[0]).turn,...cells,goal.get(ids.at(-1)).turn,elbowB,b];
        d=rounded(points);
      }
      if(!d){
        const above=Math.max(3,Math.min(...[...this.boxes.values()].map(r=>r.top))-8);
        points=[a,elbowA,point(elbowA.x,above),point(elbowB.x,above),elbowB,b];d=rounded(points);
      }
      this.paths.set(key,{d,points,cells,id:edge.id,source:edge.source,target:edge.target});
      return d;
    }
  }
  window.ApexCableRouter=Router;
})();
