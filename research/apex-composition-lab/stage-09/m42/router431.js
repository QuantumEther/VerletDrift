// Orthogonal corridors with bounded search and sampled drawing geometry.
// Inspired by the visibility search, progressive clearance and lead-ins in Study 03.
const Router431=(()=>{
  const EPS=.04, same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<EPS;
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const expand=(r,p)=>({id:r.id,l:r.l-p,r:r.r+p,t:r.t-p,b:r.b+p});
  const inside=(p,r)=>p[0]>r.l+EPS&&p[0]<r.r-EPS&&p[1]>r.t+EPS&&p[1]<r.b-EPS;
  const bounds=p=>({l:Math.min(...p.map(a=>a[0])),r:Math.max(...p.map(a=>a[0])),
    t:Math.min(...p.map(a=>a[1])),b:Math.max(...p.map(a=>a[1]))});
  const segment=(a,b)=>({l:Math.min(a[0],b[0]),r:Math.max(a[0],b[0]),t:Math.min(a[1],b[1]),b:Math.max(a[1],b[1])});
  const near=(a,b,p=0)=>a.l<=b.r+p&&a.r>=b.l-p&&a.t<=b.b+p&&a.b>=b.t-p;
  function hits(a,b,r){
    // Parametric segment clipping against the open interior. Touching node edges
    // remains legal in the final, zero-clearance pass.
    let lo=0,hi=1;
    for(const [axis,min,max] of [[0,r.l+EPS,r.r-EPS],[1,r.t+EPS,r.b-EPS]]){
      const d=b[axis]-a[axis];
      if(Math.abs(d)<1e-8){if(a[axis]<=min||a[axis]>=max)return false;continue;}
      const t=(min-a[axis])/d,u=(max-a[axis])/d;
      lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
      if(lo>=hi)return false;
    }
    return true;
  }
  function intersects(points,r){
    if(!points.length||!near(bounds(points),r))return false;
    return points.some((p,i)=>i>0&&hits(points[i-1],p,r));
  }
  function clear(points,rects){
    const b=bounds(points);
    return !rects.some(r=>near(b,r)&&points.some((p,i)=>i&&hits(points[i-1],p,r)));
  }
  function clean(pts){
    const p=[];
    for(const a of pts){
      if(p.length&&same(a,p.at(-1)))continue;
      if(p.length>1){
        const x=p.at(-2),y=p.at(-1), u=[y[0]-x[0],y[1]-x[1]],v=[a[0]-y[0],a[1]-y[1]];
        if(Math.abs(u[0]*v[1]-u[1]*v[0])<EPS&&u[0]*v[0]+u[1]*v[1]>=0)p.pop();
      }
      p.push(a);
    }
    return p;
  }
  const point=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  const xy=p=>p.map(x=>Math.round(x*100)/100).join(',');
  function rounded(points,r,keep=[]){
    const p=clean(points), samples=[p[0]];
    let d='M'+xy(p[0]);
    for(let i=1;i<p.length-1;i++){
      const a=p[i-1],b=p[i],c=p[i+1];
      const n=keep.some(x=>same(x,b))?0:Math.min(r,length(a,b)*.42,length(b,c)*.42);
      if(n<EPS){d+=' L'+xy(b);samples.push(b);continue;}
      const u=point(b,a,n/length(a,b)),v=point(b,c,n/length(b,c));
      d+=' L'+xy(u)+' Q'+xy(b)+' '+xy(v);
      samples.push(u);
      for(let j=1;j<=6;j++){const t=j/6;samples.push(point(point(u,b,t),point(b,v,t),t));}
    }
    if(p.length>1){d+=' L'+xy(p.at(-1));samples.push(p.at(-1));}
    return {d,pts:samples,spine:p};
  }
  function curve(s,e,lead){
    const dx=e[0]-s[0],l=Math.min(lead,dx*.24);
    const a=[s[0]+l,s[1]], b=[e[0]-l,e[1]], h=(b[0]-a[0])*.42;
    const c=[a[0]+h,a[1]], d=[b[0]-h,b[1]], pts=[s,a];
    for(let i=1;i<=16;i++){
      const t=i/16;
      pts.push(point(point(point(a,c,t),point(c,d,t),t),point(point(c,d,t),point(d,b,t),t),t));
    }
    pts.push(e);
    return {d:'M'+xy(s)+' L'+xy(a)+' C'+xy(c)+' '+xy(d)+' '+xy(b)+' L'+xy(e),pts,spine:pts};
  }
  class Heap {
    constructor(){this.rows=[];}
    push(item){
      const a=this.rows;let i=a.length;
      a.push(item);
      while(i){const p=(i-1)>>1;if(a[p][0]<=item[0])break;a[i]=a[p];i=p;}
      a[i]=item;
    }
    pop(){
      const a=this.rows,top=a[0],tail=a.pop();
      if(a.length){let i=0;
        while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;
          if(a[c][0]>=tail[0])break;a[i]=a[c];i=c;}
        a[i]=tail;
      }
      return top;
    }
  }
  function search(s,e,rects,budget){
    const corridor=segment(s,e);
    rects=rects.filter(r=>near(corridor,r,240));
    const xs=[...new Set([s[0],e[0],...rects.flatMap(r=>[r.l,r.r])])].sort((a,b)=>a-b);
    const ys=[...new Set([s[1],e[1],...rects.flatMap(r=>[r.t,r.b])])].sort((a,b)=>a-b);
    const w=xs.length,h=ys.length,count=w*h;
    const start=xs.indexOf(s[0])+w*ys.indexOf(s[1]),end=xs.indexOf(e[0])+w*ys.indexOf(e[1]);
    const queue=new Heap(),cost=new Map(),back=new Map(),allowed=new Map();
    const at=i=>[xs[i%w],ys[Math.floor(i/w)]];
    const heuristic=p=>Math.abs(p[0]-e[0])+Math.abs(p[1]-e[1]);
    const enqueue=(i,dir,g,prev)=>{
      const key=i*2+dir;if(g>=(cost.get(key)??Infinity))return;
      cost.set(key,g);back.set(key,prev);queue.push([g+heuristic(at(i)),key,g]);
    };
    enqueue(start,0,0,-1);
    while(queue.rows.length&&budget.left-->0){
      const [,key,g]=queue.pop(),i=key>>1,dir=key%2;
      if(cost.get(key)!==g)continue;
      if(i===end){const path=[];let k=key;while(k!==-1){path.push(at(k>>1));k=back.get(k);}return path.reverse();}
      const p=at(i);
      for(const [j,d] of [[i%w>0?i-1:-1,0],[i%w<w-1?i+1:-1,0],[i-w,1],[i+w,1]]){
        if(j<0||j>=count)continue;
        const q=at(j),id=Math.min(i,j)*count+Math.max(i,j);
        if(!allowed.has(id))allowed.set(id,clear([p,q],rects));
        if(allowed.get(id))enqueue(j,d,g+length(p,q)+(dir===d?0:22),key);
      }
    }
    return null;
  }
  function crossing(a,b,c,d){
    const u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-c[0],d[1]-c[1]],w=[c[0]-a[0],c[1]-a[1]];
    const z=u[0]*v[1]-u[1]*v[0];if(Math.abs(z)<EPS)return null;
    const t=(w[0]*v[1]-w[1]*v[0])/z,k=(w[0]*u[1]-w[1]*u[0])/z;
    if(t<0||t>1||k<0||k>1)return null;
    return {point:point(a,b,t),angle:Math.asin(Math.min(1,Math.abs(z)/(length(a,b)*length(c,d))))*180/Math.PI};
  }
  function interaction(a,b,sameSource){
    const crosses=[];let parallel=0;
    if(!near(a.bounds,b.bounds,9))return {crosses,parallel};
    for(let i=1;i<a.pts.length;i++){
      const p=a.pts[i-1],q=a.pts[i], ab=segment(p,q);
      for(let j=1;j<b.pts.length;j++){
        const s=b.pts[j-1],e=b.pts[j], cd=segment(s,e);
        if(!near(ab,cd,9))continue;
        const x=crossing(p,q,s,e);
        if(x&&!crosses.some(c=>length(c.point,x.point)<1)&&
           [a.pts[0],a.pts.at(-1),b.pts[0],b.pts.at(-1)].every(p=>length(p,x.point)>15))crosses.push(x);
        if(sameSource&&i<3&&j<3)continue;
        for(const [axis,k] of [[0,1],[1,0]])if(Math.abs(p[k]-q[k])<EPS&&Math.abs(s[k]-e[k])<EPS&&Math.abs(p[k]-s[k])<8)
          parallel+=Math.max(0,Math.min(Math.max(p[axis],q[axis]),Math.max(s[axis],e[axis]))-
            Math.max(Math.min(p[axis],q[axis]),Math.min(s[axis],e[axis])));
      }
    }
    return {crosses,parallel};
  }
  function decorate(r){return {...r,bounds:bounds(r.pts)};}
  function portal(p,dir,boxes,lead,buried){
    const axis=dir[0]?0:1,sign=dir[axis],other=1-axis;
    const rayBefore=r=>axis===0?r.l:r.t,rayAfter=r=>axis===0?r.r:r.b;
    let dist=lead;
    if(buried.length)dist=Math.max(dist,...buried.map(r=>sign>0?rayAfter(r)-p[axis]:p[axis]-rayBefore(r)));
    for(const r of boxes){
      if(buried.includes(r)||p[other]<=(axis===0?r.t:r.l)+EPS||p[other]>=(axis===0?r.b:r.r)-EPS)continue;
      const d=sign>0?rayBefore(r)-p[axis]:p[axis]-rayAfter(r);
      if(d>=-EPS)dist=Math.min(dist,Math.max(0,d));
    }
    const q=[...p];q[axis]+=sign*dist;
    return q;
  }
  function endpointPatch(route,s,e,radius=8){
    if(!route)return decorate(rounded([s,[s[0]+13,s[1]],[s[0]+13,e[1]],e],radius));
    if(same(route.pts[0],s)&&same(route.pts.at(-1),e))return route;
    const a=route.pts[0],b=route.pts.at(-1),u=[s[0]+10,s[1]],v=[e[0]-10,e[1]];
    const start=rounded(same(s,a)?[a]:[s,u,[u[0],a[1]],a],radius),
      end=rounded(same(e,b)?[b]:[b,[v[0],b[1]],v,e],radius);
    return decorate({...route,d:start.d+route.d.replace(/^M[^ ]+/,'')+end.d.replace(/^M[^ ]+/,''),
      pts:[...start.pts,...route.pts.slice(1),...end.pts.slice(1)],spine:route.spine});
  }
  function solve(edge,rects,others,prefs,history){
    const {s,e,via=[],fan=0}=edge;
    const buriedS=rects.filter(r=>inside(s,r)),buriedE=rects.filter(r=>inside(e,r));
    let best=null,score=Infinity,searches=0;
    const progress={left:2200};
    const evaluate=(trace,type,pad,escape=0)=>{
      const r=decorate(trace);
      const n=r.pts.reduce((t,p,i)=>i?t+length(r.pts[i-1],p):0,0);
      let cost=n+(12-pad)*8+escape*3+(type==='curve'?-18:0)+r.spine.length*(type==='curve'?0:7);
      if(history?.type===type)cost-=prefs.stable;
      if(cost>score+30)return;
      for(const entry of others){
        const h=interaction(r,entry.route,edge.source===entry.source);
        cost+=h.parallel*1.6+h.crosses.reduce((s,x)=>s+28+60*(1-x.angle/90)**2,0);
      }
      if(cost<score){score=cost;best={...r,type,buried:buriedS.length+buriedE.length};}
    };
    if(!via.length&&!buriedS.length&&!buriedE.length&&e[0]>=s[0]&&same([0,s[1]],[0,e[1]])&&clear([s,e],rects.map(r=>expand(r,[edge.from,edge.to].includes(r.id)?0:5))))
      return {...decorate(rounded([s,e],0)),type:'straight',searches:0};
    if(!via.length&&prefs.style==='adaptive'&&e[0]>s[0]+20&&e[0]-s[0]>Math.abs(e[1]-s[1])*.38&&!buriedS.length&&!buriedE.length&&!fan){
      const r=curve(s,e,18);
      const wide=rects.map(r=>expand(r,[edge.from,edge.to].includes(r.id)?0:7));
      if(clear(r.pts,wide)){evaluate(r,'curve',12);if(!fan&&score<length(s,e)+55)return {...best,searches};}
    }
    for(const pad of [12,4,0]){
      const boxes=rects.map(r=>expand(r,pad));
      const from=boxes.filter(r=>inside(s,r)||r.id===edge.from),to=boxes.filter(r=>inside(e,r)||r.id===edge.to);
      if(via.some(p=>boxes.some(r=>inside(p,r))))continue;
      const sd=buriedS.length?[[1,0],[0,1],[0,-1],[-1,0]]:[[1,0]];
      const ed=buriedE.length?[[-1,0],[0,1],[0,-1],[1,0]]:[[-1,0]];
      for(const d of sd)for(const f of ed){
        const u=portal(s,d,boxes,Math.max(pad,14+fan*.35),from);
        const v=portal(e,f,boxes,Math.max(pad,14),to);
        if(!clear([s,u],rects.filter(r=>!buriedS.includes(r)&&r.id!==edge.from))||
           !clear([v,e],rects.filter(r=>!buriedE.includes(r)&&r.id!==edge.to)))continue;
        const targets=[u,...via,v];
        const trails=[[s,u]];
        for(let i=1;i<targets.length;i++){
          const a=targets[i-1],b=targets[i],mid=(a[0]+b[0])/2+fan,
            y=(a[1]+b[1])/2+fan;
          const probes=[['lane',[a,[mid,a[1]],[mid,b[1]],b]],['shelf',[a,[a[0],y],[b[0],y],b]],
            ['north',[a,[a[0],Math.min(a[1],b[1])-18],[b[0],Math.min(a[1],b[1])-18],b]],
            ['south',[a,[a[0],Math.max(a[1],b[1])+18],[b[0],Math.max(a[1],b[1])+18],b]]];
          // Backward routes around adjacent cards need alternatives to the same
          // nearest obstacle boundary. Give scoring two clear shelves beyond it.
          if(b[0]<a[0]){
            const between=boxes.filter(r=>r.l<=a[0]&&r.r>=b[0]&&
              r.t<Math.max(a[1],b[1])+65&&r.b>Math.min(a[1],b[1])-65);
            const top=Math.min(a[1],b[1],...between.map(r=>r.t));
            const bottom=Math.max(a[1],b[1],...between.map(r=>r.b));
            for(const lane of [top,bottom,top-16,bottom+16]){
              const q=[a,[a[0],lane],[b[0],lane],b];
              if(clear(q,boxes))probes.push(['rail',q]);
            }
          }
          if(history?.spine?.length>3&&!via.length){
            const h=history.spine.slice(1,-1),aa=h[0],bb=h.at(-1);
            probes.unshift(['keep',[a,[aa[0],a[1]],...h,[bb[0],b[1]],b]]);
          }
          let pass=probes.filter(x=>clear(x[1],boxes));
          if(!pass.length&&progress.left>0){
            const q=search(a,b,boxes,progress);searches++;
            if(q)pass.push(['search',q]);
          }
          pass=pass.filter(x=>clear(x[1],boxes));
          if(!pass.length){trails.length=0;break;}
          const prior=[...trails];trails.length=0;
          for(const pre of prior.slice(0,3))for(const [kind,path] of pass.slice(0,5)){
            const next=[...pre,...path];next.kind=kind;trails.push(next);
          }
        }
        for(const path of trails){
          const full=[...path,e], escape=length(s,u)+length(v,e);
          for(const rad of [prefs.style==='technical'?9:17,5,0]){
            const r=rounded(full,rad,via);
            // Terminal traversals are allowed only through their own buried cards.
            const inner=rounded(path.slice(1),rad,[u,v,...via]);
            if(!clear(inner.pts,rects))continue;
            if(!buriedS.length&&!buriedE.length&&!clear(r.pts,rects))continue;
            evaluate(buriedS.length||buriedE.length?rounded(full,rad,[u,v,...via]):r,path.kind||'lane',pad,escape);
            break;
          }
        }
      }
      if(best)break;
    }
    if(best)return {...best,searches};
    if(via.length){const r=solve({...edge,via:[]},rects,others,prefs,history);return {...r,suspended:true,searches:r.searches+searches};}
    // Outer corridors keep an impossible endpoint visible and avoid a long
    // diagonal across unrelated devices. Record conflicts rather than hiding them.
    const all=bounds([s,e,...rects.flatMap(r=>[[r.l,r.t],[r.r,r.b]])]);
    const fallback=[all.t-20,all.b+20].map(y=>rounded([s,[all.r+16,s[1]],[all.r+16,y],[all.l-16,y],[all.l-16,e[1]],e],5));
    const r=fallback.sort((a,b)=>rects.filter(x=>intersects(a.pts,x)).length-rects.filter(x=>intersects(b.pts,x)).length)[0];
    return {...decorate(r),type:'fallback',buried:buriedS.length+buriedE.length,searches};
  }
  return {solve,intersects,inside,near,bounds,interaction,endpointPatch,rounded,decorate,length};
})();
