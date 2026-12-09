// Shared by the import worker and deterministic DSP tests.
export const SLOT_COUNT = 8;
export const MAX_SECONDS = 600;
const midi = f => 69 + 12 * Math.log2(f / 440);

export function analyze(pcm, rate, progress = () => {}, {min = 45, max = 6000} = {}) {
 const duration = pcm.length / rate;
 if (!(duration > 0 && duration <= MAX_SECONDS) || !(min >= 25 && max > min && max <= 6000))
  throw Error('Invalid analysis range or recording duration (maximum 10 minutes)');
 const size = 2 ** Math.floor(Math.log2(rate * .17));
 const hop = Math.round(rate * .05), step = hop / rate;
 const count = Math.ceil(pcm.length / hop);
 const frames = new Float32Array(count * SLOT_COUNT * 2), metrics = new Float32Array(count * 4);
 const re = new Float64Array(size), im = new Float64Array(size), bins = new Float64Array(size / 2);
 const previous = new Float64Array(bins.length);
 const window = Float64Array.from(re, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / size));
 const reverse = new Uint32Array(size);
 for(let i=1;i<size;i++)reverse[i]=(reverse[i>>1]>>1)|((i&1)*(size>>1));
 const cos=Float64Array.from(re,(_,i)=>Math.cos(-2*Math.PI*i/size));
 const sin=Float64Array.from(re,(_,i)=>Math.sin(-2*Math.PI*i/size));
 const notes=[], active=new Map(), tracks=Array(SLOT_COUNT).fill(0);
 for(let frame=0;frame<count;frame++){
  let energy=0;
  for(let i=0;i<size;i++){
   const v=pcm[frame*hop+i-(size>>1)]||0;energy+=v*v;re[reverse[i]]=v*window[i];im[i]=0;
  }
  for(let span=2;span<=size;span*=2)for(let first=0;first<size;first+=span)for(let j=0;j<span/2;j++){
   const a=first+j,b=a+span/2,k=j*size/span;
   const x=re[b]*cos[k]-im[b]*sin[k],y=re[b]*sin[k]+im[b]*cos[k];
   re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;
  }
  let sum=0,centroid=0,flux=0;
  for(let i=0;i<bins.length;i++){
   const v=Math.hypot(re[i],im[i])*4/size;
   bins[i]=v;sum+=v;centroid+=v*i*rate/size;flux+=Math.max(0,v-previous[i]);previous[i]=v;
  }
  metrics.set([Math.sqrt(energy/size),centroid/(sum||1),flux/(sum||1),sum],frame*4);
  const peaks=[];
  for(let i=Math.max(1,Math.ceil(min*size/rate));i<Math.min(bins.length-1,max*size/rate);i++){
   const a=bins[i-1],b=bins[i],c=bins[i+1];
   if(b<.001||b<=a||b<=c)continue;
   const shift=.5*(Math.log(a+1e-12)-Math.log(c+1e-12))/(Math.log(a+1e-12)-2*Math.log(b)+Math.log(c+1e-12));
   peaks.push({f:(i+shift)*rate/size,a:b});
  }
  peaks.sort((a,b)=>b.a-a.a);
  const available=peaks.slice(0,SLOT_COUNT), used=new Set();
  for(let slot=0;slot<SLOT_COUNT;slot++){
   const prior=tracks[slot];
   if(!prior)continue;
   const j=available.findIndex((p,i)=>!used.has(i)&&Math.abs(Math.log2(p.f/prior))<.075);
   tracks[slot]=j<0?0:available[j].f;
   if(j>=0){used.add(j);frames.set([tracks[slot],available[j].a],(frame*SLOT_COUNT+slot)*2);}
  }
  for(const [j,peak] of available.entries()){
   if(used.has(j))continue;
   const slot=tracks.indexOf(0);
   if(slot<0)break;
   tracks[slot]=peak.f;frames.set([peak.f,peak.a],(frame*SLOT_COUNT+slot)*2);
  }
  const present=new Map();
  for(const p of peaks.slice(0,24)){
   if(p.a<(peaks[0]?.a??0)*.10||p.f>2200)continue;
   if(peaks.some(q=>q.f<p.f*.53&&q.a>p.a*.25&&Math.abs(p.f/q.f-Math.round(p.f/q.f))<.035))continue;
   const n=Math.round(midi(p.f));
   if(!present.has(n))present.set(n,p);
   if(present.size===6)break;
  }
  const time=frame*step;
  for(const [n,event] of active){
   if(present.has(n))continue;
   if(time-event.start>=step*1.9)notes.push({...event,end:time,hz:event.hz/event.frames,confidence:event.confidence/event.frames});
   active.delete(n);
  }
  for(const [n,peak] of present){
   const event=active.get(n)??{n,tr:0,ch:0,start:time,hz:0,vel:0,confidence:0,frames:0};
   event.hz+=peak.f;event.frames++;event.vel=Math.max(event.vel,Math.min(127,Math.round(Math.sqrt(peak.a)*127)));
   event.confidence+=Math.min(1,peak.a/(sum||1)*5);active.set(n,event);
  }
  if(frame%24===0)progress(frame/count);
 }
 for(const event of active.values())if(duration-event.start>=step*1.9)
  notes.push({...event,end:duration,hz:event.hz/event.frames,confidence:event.confidence/event.frames});
 notes.sort((a,b)=>a.start-b.start);
 return {version:1,duration,step,frames,metrics,notes,settings:{min,max},names:['Transcribed pitches']};
}
