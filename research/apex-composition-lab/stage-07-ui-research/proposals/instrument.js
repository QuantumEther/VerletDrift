// A deterministic interaction fixture. This is independent of the production DSP.
(() => {
  const s = {running:false,rpm:0,gear:0,throttle:0,clutch:0,brake:0,key:100,master:70,bayan:35,reeds:48,
    x:40,y:65,source:'Mix',frozen:false,seconds:8,range:8000,active:'Foundry',preview:'',selected:'Foundry',
    preset:'Default',patchGain:65,audio:false};
  const history=[], held=new Set();
  let pinned, seq=0, context, voices;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const pedals={KeyW:'throttle',KeyD:'throttle',ArrowUp:'throttle',KeyS:'brake',ArrowDown:'brake',KeyA:'clutch'};
  function pedal(key,value){s[key]=s.running?clamp(+value,0,100):0}
  function release(){held.clear();s.throttle=s.clutch=s.brake=0}
  function shift(n){if(s.running)s.gear=clamp(+n,-1,6)}
  function power(on){
    release();s.gear=0;s.running=!!on;s.rpm=on?930:0;
  }
  const locked=()=>document.querySelector('dialog[open]')||document.activeElement?.matches('select,textarea,input:not([type=range]):not([type=checkbox]),[contenteditable=true]');
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&locked()&&!document.querySelector('dialog[open]'))document.activeElement.blur();
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||locked())return;
    if(!s.running){
      if(e.code==='KeyR'&&!e.repeat) document.querySelector('#power,#engine')?.click();
      return;
    }
    const k=e.code;
    if(pedals[k]){
      if(e.target.type==='range'&&k.startsWith('Arrow'))return;
      held.add(k);pedal(pedals[k],pedals[k]==='throttle'?s.key:100);
    }else if(!e.repeat&&/^(Digit|Numpad)[1-7]$/.test(k))shift(k.endsWith('7')?-1:+k.at(-1));
    else if(!e.repeat&&['KeyN','KeyQ','KeyE'].includes(k))
      shift(({KeyN:0,KeyQ:s.gear-1,KeyE:s.gear+1})[k]);
    else return;
    e.preventDefault();
  });
  window.addEventListener('keyup',e=>{
    if(held.delete(e.code)&&![...held].some(k=>pedals[k]===pedals[e.code]))pedal(pedals[e.code],0);
  });
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
  new MutationObserver(()=>{if(document.querySelector('dialog[open]'))release()})
    .observe(document.body||document.documentElement,{subtree:true,attributeFilter:['open']});
  function freeze(on){
    if(on&&!s.frozen)pinned=history.slice();
    s.frozen=!!on;
    if(!on)pinned=null;
  }
  function audioUnavailable(){
    s.audio=false;
    const toggle=document.querySelector('#audio,#sound');
    if(toggle){
      toggle.textContent='Sound off';
      toggle.setAttribute('aria-pressed','false');
    }
    const dialog=document.createElement('dialog');
    dialog.innerHTML='<p>Browser audio unavailable. Check site sound permission, then retry Sound.</p><form method="dialog"><button>Continue silently</button></form>';
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }
  function listen(on){
    try{setAudio(on)}catch{audioUnavailable()}
  }
  function setAudio(on){
    if(on&&!context){
      context=new AudioContext();
      voices=['triangle','sine','triangle','sine'].map(type=>{
        const osc=context.createOscillator(),gain=context.createGain(),pan=context.createStereoPanner();
        osc.type=type;gain.gain.value=0;
        osc.connect(gain).connect(pan).connect(context.destination);osc.start();
        return {osc,gain,pan};
      });
    }
    if(on)context.resume().catch(audioUnavailable);
    s.audio=!!on;
    if(!on&&context)context.suspend();
  }
  function snapshot(){
    const name=String(s.preview||s.active);
    const tone=[...name].reduce((a,c)=>(a*31+c.charCodeAt(0))%29,0);
    const base=46+tone*2+s.rpm/54;
    const distance=(x,y)=>1/(1+Math.hypot(s.x-x,s.y-y)/42);
    const enabled=Number(s.running||!!s.preview);
    const levels=[s.running?0.34+s.throttle*.005:0,enabled*s.bayan/80*distance(24,22),
      enabled*s.reeds/115*distance(80,30),enabled*s.patchGain/130];
    return {rpm:s.rpm,gear:s.gear,throttle:s.throttle,seq:seq++,levels,volume:s.master/100,
      freq:[32+s.rpm/31,base,base*1.508,base*(1+tone/25)]};
  }
  function play(frame){
    if(!s.audio)return;
    const now=context.currentTime;
    voices.forEach(({osc,gain,pan},i)=>{
      osc.frequency.setTargetAtTime(frame.freq[i],now,.04);
      gain.gain.setTargetAtTime(frame.levels[i]*frame.volume*.11,now,.025);
      pan.pan.setTargetAtTime(clamp(([50,24,80,50][i]-s.x)/80,-1,1),now,.04);
    });
  }
  // Estimate harmonic strength on a logarithmic frequency grid. Retain the
  // source frames so a frozen event can be compared on several buses.
  const surfaces=new WeakMap();
  function paintSpectrum(canvas,w,h){
    const frames=(s.frozen&&pinned?pinned:history).slice(-25*s.seconds);
    const count=Math.round(25*s.seconds), bins=192;
    const key=[s.source,s.range,s.seconds,w,h].join('/');
    let cache=surfaces.get(canvas);
    if(!cache||cache.key!==key){
      const texture=document.createElement('canvas');
      texture.width=count*3;texture.height=bins;
      const ctx=texture.getContext('2d');
      ctx.fillStyle='#061118';ctx.fillRect(0,0,count*3,bins);
      cache={key,texture,ctx,last:-1};surfaces.set(canvas,cache);
      canvas.onpointermove=e=>{cache=surfaces.get(canvas);cache.cursor=[e.offsetX,e.offsetY];cache.dirty=true};
      canvas.onpointerleave=()=>{cache=surfaces.get(canvas);cache.cursor=null;cache.dirty=true};
    }
    const last=frames.at(-1)?.seq??-1;
    if(last===cache.last&&!cache.dirty)return;
    const log=Math.log(s.range/25);
    const {ctx,texture}=cache;
    const n=Math.min(count,last-cache.last);
    if(n>0&&n<count)ctx.drawImage(texture,-n*3,0);
    if(n>0)frames.slice(-n).forEach((frame,i,rows)=>{
      const amplitudes=new Float32Array(bins);
      const bus=['Mix','Engine','Bayan','Reeds'].indexOf(s.source)-1;
      frame.freq.forEach((f,j)=>{
        if(bus>=0&&bus!==j)return;
        const level=frame.levels[j]*(bus<0?frame.volume:1);
        for(let harmonic=1;harmonic*f<s.range&&harmonic<44;harmonic++){
          const center=Math.log(f*harmonic/25)/log*bins;
          const magnitude=level*(1.55+.33*Math.cos(harmonic*4+j))/(harmonic**.57);
          for(let y=Math.max(0,Math.floor(center)-6);y<Math.min(bins,center+6);y++)
            amplitudes[y]+=magnitude/(1+(y-center)**2*1.9);
        }
      });
      const column=ctx.createImageData(3,bins);
      for(let y=0;y<bins;y++)for(let dx=0;dx<3;dx++){
        const grain=Math.sin(frame.seq*78.23+y*38.11+dx*110.7)*.5+.5;
        const t=Math.min(1,Math.sqrt(amplitudes[y])*(.93+grain*.36)+grain*.025);
        const k=((bins-1-y)*3+dx)*4;
        column.data.set([6+Math.max(0,t-.42)*475,15+Math.min(1,t*1.55)*179,24+Math.min(t,.46)*345-Math.max(0,t-.53)*214,255],k);
      }
      ctx.putImageData(column,(count-rows.length+i)*3,0);
    });
    cache.last=last;cache.dirty=false;
    const g=canvas.getContext('2d'),left=43,bottom=h-23;
    g.fillStyle='#081217';g.fillRect(0,0,w,h);
    g.drawImage(texture,left,6,w-left,bottom-6);
    g.font='12px monospace';g.strokeStyle='#acc9d12e';g.textAlign='right';g.fillStyle='#aac3c9';
    let prev=Infinity;
    for(const f of [50,100,200,500,1000,2000,4000,8000]){
      const y=bottom-Math.log(f/25)/log*(bottom-6);
      if(y<4||prev-y<17)continue;
      g.fillText(f>=1000?f/1000+'k':f,left-6,Math.max(12,y+4));
      g.beginPath();g.moveTo(left,y);g.lineTo(w,y);g.stroke();prev=y;
    }
    for(let i=0;i<=4;i++){
      const x=left+(w-left)*i/4;
      g.textAlign=i===4?'right':'center';g.fillText((i/4-1)*s.seconds+' s',x,h-6);
      g.beginPath();g.moveTo(x,6);g.lineTo(x,bottom);g.stroke();
    }
    if(cache.cursor){
      const [x,y]=cache.cursor,frac=clamp((x-left)/(w-left),0,1);
      const row=frames.at(Math.min(-1,Math.floor((frac-1)*count)));
      g.strokeStyle='#fff';g.beginPath();g.moveTo(x,6);g.lineTo(x,bottom);g.stroke();
      const f=Math.round(25*Math.exp(log*clamp((bottom-y)/(bottom-6),0,1)));
      const caption=f+' Hz   '+((frac-1)*s.seconds).toFixed(2)+' s   '+(row?row.rpm+' RPM   '+row.throttle+'%':'No sample');
      g.fillStyle='#020b10ed';g.fillRect(left,6,g.measureText(caption).width+14,23);
      g.fillStyle='white';g.textAlign='left';g.fillText(caption,left+6,22);
    }
  }
  function paintTach(canvas,w,h){
    const g=canvas.getContext('2d'),r=Math.min(w*.48,h*.91);
    const ink=getComputedStyle(canvas).color;
    g.clearRect(0,0,w,h);g.save();g.translate(w/2,h*.95);
    g.textAlign='center';g.textBaseline='middle';
    const angle=n=>Math.PI*(1+n/8000);
    function arc(a,b,r,width,color){
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(0,0,r,angle(a),angle(b));g.stroke();
    }
    arc(0,8000,r*.95,r*.05,'#314247');arc(6500,8000,r*.95,r*.05,'#ac4c3a');
    arc(0,s.rpm,r*.95,r*.05,ink);
    g.font='bold '+Math.max(12,r*.088)+'px monospace';
    for(let i=0;i<=40;i++){
      const a=angle(i*200),x=Math.cos(a),y=Math.sin(a);
      g.strokeStyle=i>32?'#ff8b6a':'#d7e2e5';g.lineWidth=i%5?1:2;
      g.beginPath();g.moveTo(x*r*.89,y*r*.89);g.lineTo(x*r*(i%5?.85:.78),y*r*(i%5?.85:.78));g.stroke();
      g.fillStyle=g.strokeStyle;
      if(!(i%5))g.fillText(i/5,x*r*.68,Math.min(-8,y*r*.68));
    }
    const a=angle(s.rpm);
    g.rotate(a);g.fillStyle=ink;g.beginPath();g.moveTo(r*.46,-4);g.lineTo(r*.92,0);g.lineTo(r*.46,4);g.fill();g.rotate(-a);
    g.font='600 '+Math.floor(r*.225)+'px monospace';g.fillStyle='#f3f6f7';g.fillText(s.rpm,0,-r*.23);
    g.font='12px monospace';g.fillStyle='#afc4ce';g.fillText('RPM',0,-r*.055);g.restore();
  }
  function draw(canvas){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!canvas.checkVisibility())return;
    if(!canvas.closest('dialog')&&document.querySelector('dialog[open]'))return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(canvas.hasAttribute('data-tach'))paintTach(canvas,w,h);
    else paintSpectrum(canvas,w,h);
  }
  window.sim={s,pedal,shift,release,power,freeze,listen};
  function advance(){
    if(s.running){
      const target=930+s.throttle*(62-3*Math.abs(s.gear)*(1-s.clutch/100))*(1-s.brake*.007);
      s.rpm=Math.round(s.rpm+(target-s.rpm)*.16);
    }
    const frame=snapshot();history.push(frame);if(history.length>200)history.shift();
    play(frame);window.sim.tick?.(s);
    document.querySelectorAll('canvas[data-spectrum],canvas[data-tach]').forEach(draw);
  }
  setInterval(advance,40);
})();
