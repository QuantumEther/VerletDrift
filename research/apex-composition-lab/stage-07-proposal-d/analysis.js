/* Proposal D — synthetic data only. One history for two views. */
(() => {
  const sources=['Final mix · post master','Engine · processed','Left foundation','Right extension','Independent reeds','Reed coupling','Road / cabin','Harmonic Cathedral','Gear mechanics','Legacy voices','Recording monitor','R4 raw renderer','Rail · electrical hum','Rail · traction acceleration','Rail · overrun','Rail · steady speed','Rail · rolling structure','Rail · pneumatics','Rail · door / mechanical events','Rail · complete subsystem','Diagnostic · 1 kHz','Studio pin · proposed']
  const history=[.1,.25,.5,1,2,5,10,20,30]
  const regions={'Full':[20,20000],'Bass':[20,500],'Reed':[50,4000],'High':[2000,20000]}
  const palettes={
    Thermal:'080e1b 153863 127b99 2bd5c3 f6d561 ff8724 fff3d8',
    Inferno:'070510 6a176e e04338 fdf688',Viridis:'440455 38588c 22a884 f8e621',
    Ice:'070c18 22439b 6ce5fa ffffff',Monochrome:'050709 ffffff',Ember:'0d0906 662814 ff833b fff8c0',Custom:'080b20 1e2769 1170b2 27c0bc aedc52 fff469'
  }
  const levels={black:-90,white:-15,gamma:1,tilt:0,shadow:25,mid:50,high:75,palette:'Thermal'}
  const p={...levels,source:sources[0],mode:'Waterfall',axis:'Log Hz',region:'Full',min:20,max:20000,omin:.5,omax:30,seconds:10,harm:false,fft:8192,smooth:12,rate:30,paint:30,map:'Hz',custom:'#'+palettes.Custom.replaceAll(' ',',#')}
  let frames=[],past=[],marks=[],frozen=null,paused=false,session,seq=0,next=0,lastPaint=-1e6,dirty=true,root,cv,board,pointer,logs=[]
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
  const el=id=>root?.querySelector('#da'+id)
  const log=s=>{logs.unshift((performance.now()/1000).toFixed(1)+'s · '+s);logs.length=Math.min(12,logs.length);if(el('Log'))el('Log').textContent=logs.join(' / ')}
  const frame=ms=>({ms,pin:S.pin,rpm:Math.round(S.rpm),gear:S.gear,throttle:Math.round(S.throttle),clutch:Math.round(S.clutch),brake:Math.round(S.brake),running:S.running,patch:S.active,audition:S.audition,master:S.master,bayan:S.bayan,x:S.x,y:S.y})
  const bins=512, span=Math.log(2400),hz=Float64Array.from({length:bins},(_,i)=>10*Math.exp(i/(bins-1)*span))
  function capture(t){
    const src=sources.indexOf(p.source),base=Math.max(20,t.rpm/40),prev=frames.at(-1),sm=prev&&t.ms-prev.ms<150?p.smooth/100:0
    const db=new Float32Array(bins).fill(-125),drive=t.throttle/100
    function peak(f,amp){
      const center=Math.log(f/10)/span*(bins-1),width=clamp(1.35+2200000/(p.fft*f),1,16)
      for(let j=Math.max(0,Math.floor(center-4*width));j<bins&&j<center+4*width;j++)
        db[j]=Math.max(db[j],amp-6*((center-j)/width)**2)
    }
    const identity=[...(t.audition||t.patch||'')].reduce((a,c)=>(a*31+c.charCodeAt(0))%541,0)
    const gain=src===0?20*Math.log10(Math.max(.00001,t.master/100)):0
    if(src===21&&!t.pin){}
    else if(src===20)peak(1000,-24)
    else if(t.running||t.audition){
      if([0,1,11].includes(src))for(let k=1;k<=32;k++)peak(base*k,-28+16*drive-19*Math.log10(k)+4*Math.cos(k+t.ms/500)+gain)
      if(src===0||(src>=2&&src<=5)){
        for(let k=1;k<=12;k++)peak((100+identity%40)*(1+base/500)*k*(1+src*.035),-32-14*Math.log10(k)+20*Math.log10(Math.max(.001,t.bayan/100))+gain)
      }else if(src!==1&&src!==11){
        for(let k=1;k<=10;k++)peak((60+src*7+base*.4)*k,-30-3*k+6*Math.cos(src+k+t.ms/600))
      }
      for(let j=0;j<bins;j++)db[j]=Math.max(db[j],-88+18*drive+9*Math.sin(j*13.53+t.ms*.137)+5*Math.sin(j/18+t.ms*.003)+gain)
    }
    if(sm)for(let j=0;j<bins;j++)db[j]+=(prev.db[j]-db[j])*sm
    frames.push({...t,db,source:p.source,fft:p.fft,smooth:p.smooth})
    while(frames.length>800||t.ms-frames[0].ms>32000)frames.shift()
  }
  const sample=(f,h)=>h<10||h>24000?-125:f.db[Math.round(Math.log(h/10)/span*(bins-1))]
  function clear(){frames=[];frozen=null;next=0;dirty=true;pointer=null;log('Spectrum cleared')}
  function checkSession(){
    if(session!==S.session){
      session=S.session;marks=[];past=[];logs=[];paused=false;seq=0;clear()
    }
  }
  window.acquire=ms=>{
    checkSession()
    const t=frame(ms)
    past.push(t);while(past.length>400||ms-past[0].ms>15000)past.shift()
    if(!paused&&ms>=next){capture(t);next=Math.max(ms+1,next+1000/p.rate);if(!frozen)dirty=true}
    if(!cv?.isConnected||document.hidden||document.querySelector('dialog[open]')||ms-lastPaint<1000/p.paint-1)return
    if(!cv.clientWidth||!cv.clientHeight)return
    if(dirty||cv.width!==cv.clientWidth||cv.height!==cv.clientHeight){draw();lastPaint=ms}
  }
  const scratch=document.createElement('canvas'),sctx=scratch.getContext('2d')
  let image,colors
  function palette(){
    const stops=palettes[p.palette].split(' ').map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)))
    const curve=[0,p.shadow,p.mid,p.high,100]
    colors=Array.from({length:256},(_,i)=>{
      const x=(i/255)**p.gamma*4,j=Math.min(3,Math.floor(x))
      const q=((1-x+j)*curve[j]+(x-j)*curve[j+1])*(stops.length-1)/100,k=clamp(Math.floor(q),0,stops.length-2)
      return stops[k].map((c,n)=>Math.round(c+(q-k)*(stops[k+1][n]-c)))
    })
  }
  function draw(){
    dirty=false
    const W=cv.clientWidth,H=cv.clientHeight
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const g=cv.getContext('2d'),w=W-56,h=H-22
    g.fillStyle='#080e1b';g.fillRect(0,0,W,H)
    g.font='11px monospace';g.fillStyle='#a1b7c8'
    const list=frozen||frames,f=list.at(-1)
    if(!f||w<50||h<35){g.fillText(!f?'Waiting for frames':'Expand to inspect',12,23);return}
    const map=p.mode==='RPM map',line=p.mode==='Spectrum',order=map?p.map==='Order':p.axis==='Order'
    const a=map?0:order?p.omin:p.min,b=map?(order?40:4000):order?p.omax:p.max
    const value=r=>!map&&p.axis==='Log Hz'?a*(b/a)**r:a+(b-a)*r
    const freq=(r,t)=>value(r)*(order?t.rpm/60:1)
    const cursor=pointer&&clamp((pointer.x-52)/w)
    let hit=f,fr=0,level=0
    g.save();g.translate(52,0)
    if(line){
      g.strokeStyle='#52e5d9';g.lineWidth=1.6;g.beginPath()
      for(let x=0;x<=w;x++){
        const d=sample(f,freq(x/w,f))
        g.lineTo(x,h*(1-clamp((d-p.black)/(p.white-p.black))))
      }
      g.stroke()
      fr=freq(cursor||0,f);level=sample(f,fr)
    }else{
      const cols=map?100:Math.max(3,Math.min(w,Math.ceil(p.seconds*Math.min(25,p.rate))))
      const rows=Math.min(420,h)
      if(scratch.width!==cols||scratch.height!==rows){scratch.width=cols;scratch.height=rows;image=sctx.createImageData(cols,rows)}
      const data=image.data;data.fill(0)
      const peaks=map?new Float32Array(cols*rows).fill(-Infinity):null
      const axis=Float64Array.from({length:rows},(_,j)=>value(1-j/(rows-1)))
      const xAt=t=>map?t.rpm/10000:1-(f.ms-t.ms)/(1000*p.seconds)
      hit=null
      for(let i=list.length-1;i>=0;i--){
        const t=list[i],x=map?Math.min(cols-1,Math.floor(xAt(t)*cols)):cols-1-Math.round((f.ms-t.ms)*cols/(1000*p.seconds))
        if(x<0)break
        if(!map&&data[x*4+3])continue
        for(let j=0;j<rows;j++){
          const index=j*cols+x,z=axis[j]*(order?t.rpm/60:1),d=sample(t,z)
          if(map){if(peaks[index]>=d)continue;peaks[index]=d}
          if(cursor!==null&&x===Math.min(cols-1,Math.floor(cursor*cols))&&j===clamp(Math.floor(pointer.y/h*rows),0,rows-1)){hit=t;fr=z;level=d}
          const c=colors[Math.round(clamp((d+p.tilt*Math.log2(Math.max(1,z)/1000)-p.black)/(p.white-p.black))*255)]
          const m=4*index;data[m]=c[0];data[m+1]=c[1];data[m+2]=c[2];data[m+3]=255
        }
      }
      sctx.putImageData(image,0,0);g.drawImage(scratch,0,0,w,h)
      if(!map)for(const m of marks){
        const x=xAt(m.t)*w;if(x<0||x>w||m.source!==p.source)continue
        g.fillStyle='#ffd38a';g.fillRect(x,0,1,h);g.fillText('M'+m.id,x-20,13)
      }
    }
    if(p.source===sources[21]&&!f.pin){g.fillText('Pin unavailable',12,26)}
    else if(!f.running&&!f.audition&&p.source!=='Diagnostic · 1 kHz'){
      g.textAlign='right';g.fillStyle='#b8c5d0';g.fillText('Idle · start engine or audition',w-8,h-12)
    }
    if(!map&&p.harm&&f.rpm){
      g.fillStyle='#ffffff88'
      for(let i=1;i<=8;i++){
        const v=1.5*i*(order?1:f.rpm/60),r=p.axis==='Log Hz'?Math.log(v/a)/Math.log(b/a):(v-a)/(b-a)
        if(r>=0&&r<=1)line?g.fillRect(w*r,0,1,h):g.fillRect(w-22,(1-r)*h,22,2)
      }
    }
    g.fillStyle='#adc4d1';g.textAlign='right'
    const fmt=v=>v>=1000?+(v/1000).toFixed(1)+'k':+v.toFixed(1)
    const ticks=clamp(Math.floor(h/45),2,8)
    for(let i=0;i<=ticks;i++){
      const r=i/ticks,y=(1-r)*h
      g.fillText(line?Math.round(p.black+r*(p.white-p.black))+' dB':fmt(value(r))+(order?'×':' Hz'),-5,clamp(y+4,11,h))
      g.fillStyle='#abcfee28';g.fillRect(0,y,w,1);g.fillStyle='#adc4d1'
    }
    for(let i=0;i<=4;i++){
      const r=i/4;g.textAlign=i===0?'left':i===4?'right':'center'
      g.fillText(line?fmt(value(r))+(order?'×':' Hz'):map?10000*r+' rpm':i===4?'0 s':+((r-1)*p.seconds).toFixed(3)+' s',w*r,h+16)
    }
    g.restore()
    if(pointer){g.fillStyle='#ffffff80';g.fillRect(pointer.x,0,1,h);g.fillRect(52,pointer.y,w,1)}
    el('Read').textContent=pointer?(hit?Math.round(fr)+' Hz · '+Math.round(level)+' dB · '+hit.rpm+' rpm · '+(hit.gear||'N')+' · '+hit.throttle+'% · '+((hit.ms-f.ms)/1000).toFixed(2)+' s':'No frame here'):
      (frozen?'HOLD':paused?'PAUSED':'LIVE')+' · '+list.length+' frames · '+p.fft+' FFT · '+p.black+'…'+p.white+' dB · SIM'

  }
  function download(name,data,type){
    const a=document.createElement('a');a.download=name
    a.href=URL.createObjectURL(new Blob([data],{type}));a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  window.savePast=()=>{
    checkSession()
    if(!past.length)return toast('Waiting for telemetry')
    download('apex-past.json',JSON.stringify({simulated:true,audio:false,telemetry:past,marks:marks.filter(m=>m.t.ms>=past[0].ms)}),'application/json')
    toast('Past 15 s · available telemetry only')
  }
  function csv(){
    const list=frozen||frames
    if(!list.length)return toast('Waiting for telemetry')
    const keys=Object.keys(list[0]).filter(k=>k!=='db')
    download('apex-simulation.csv',[keys.join(','),...list.map(f=>keys.map(k=>'"'+String(f[k]).replaceAll('"','""')+'"').join(','))].join('\r\n'),'text/csv')
  }
  window.markMoment=()=>{
    checkSession()
    const f=(frozen||frames).at(-1)
    if(!f)return toast('Waiting for frames')
    const {db,...t}=f
    marks.unshift({id:++seq,t,source:t.source,profile:Array.from(db,Math.round)})
    if(marks.length>3)marks.pop()
    dirty=true;cards();toast('M'+seq+' · '+t.rpm+' rpm · Analysis → marks')
  }
  function cards(){
    if(!el('Marks'))return
    el('Marks').innerHTML=marks.map(({id,t},i)=>'<section class="daCard"><b>M'+id+' · '+(t.ms/1000).toFixed(2)+' s · '+t.rpm+' rpm / '+(t.gear||'N')+'</b><br>'+esc(t.patch)+(t.audition?' · preview '+esc(t.audition):'')+'<br>'+esc(t.source)+' · T/C/B '+[t.throttle,t.clutch,t.brake].join('/')+'%<br>Master '+t.master+' · Bayan '+t.bayan+' · XY '+Math.round(t.x)+','+Math.round(t.y)+'<br><button data-recall="'+i+'">Recall levels + XY</button> <button data-profile="'+i+'">Profile ↓</button></section>').join('')
    el('Marks').querySelectorAll('[data-recall]').forEach(b=>b.onclick=()=>{
      const {master,bayan,x,y}=marks[b.dataset.recall].t;change({master,bayan,x,y});toast('Levels and listener recalled · no replay')
    })
    el('Marks').querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>download('mark.json',JSON.stringify({simulated:true,hz:Array.from(hz),mark:marks[b.dataset.profile]}),'application/json'))
  }
  const select=(k,xs,title)=>'<select aria-label="'+title+'" data-key="'+k+'">'+xs.map(x=>'<option '+(p[k]===x?'selected':'')+'>'+x+'</option>').join('')+'</select>'
  const field=(title,k,...args)=>'<label>'+title+(Array.isArray(args[0])?select(k,args[0],title):'<input data-key="'+k+'" '+(args.length?'type="number" min="'+args[0]+'" max="'+args[1]+'" step="'+(args[2]||1)+'"':'type="text"')+' value="'+esc(p[k])+'">')+'</label>'
  function sync(){
    root.querySelectorAll('[data-key]').forEach(n=>{if(n.type==='checkbox')n.checked=p[n.dataset.key];else n.value=p[n.dataset.key]})
    el('Hold').textContent=frozen?'Release':'Hold'
    el('Hold').classList.toggle('on',!!frozen)
    el('Status').textContent=paused?'PAUSED':frozen?'HOLD':'LIVE'
    if(board)el('Pause').textContent=paused?'Resume capture':'Pause capture'
    dirty=true;palette()
  }
  function bind(){
    root.querySelectorAll('[data-key]').forEach(n=>n.onchange=()=>{
      const k=n.dataset.key
      let v=n.type==='checkbox'?n.checked:typeof p[k]==='number'?Number(n.value):n.value
      if(n.type==='number'&&!n.checkValidity()){sync();return}
      if(k==='source'&&v===sources[21]&&!S.pin){toast('Pin a signal in Studio first');sync();return}
      if(['source','fft','smooth'].includes(k)){
        if(frozen&&!confirm('This starts a new capture and clears held frames. Continue?')){sync();return}
        clear();toast('New capture · marks retained')
      }
      if(k==='custom'){
        if(!/^#[\da-f]{6}(,\s*#[\da-f]{6})+$/i.test(v)){toast('Use comma-separated #rrggbb colours');sync();return}
        palettes.Custom=v.replaceAll('#','').replaceAll(' ','');p.palette='Custom'
      }
      p[k]=v
      if(k==='region'&&regions[v]){[p.min,p.max]=regions[v];p.axis='Log Hz'}
      if(['min','max'].includes(k))p.region='Custom'
      if(k==='mid'){p.shadow=Math.min(v,p.shadow);p.high=Math.max(v,p.high)}
      p.shadow=Math.min(p.shadow,p.mid);p.high=Math.max(p.high,p.mid)
      p.max=Math.max(p.min+1,p.max);p.omax=Math.max(p.omin+.1,p.omax)
      log(k+' → '+v);sync()
    })
    el('Hold').onclick=()=>{if(frames.length){frozen=frozen?null:frames.slice();sync()}}
    el('Mark').onclick=markMoment
    cv=el('Plot')
    cv.onpointermove=e=>{pointer={x:e.offsetX,y:e.offsetY};dirty=true}
    cv.onpointerleave=()=>{pointer=null;dirty=true}
    cv.onwheel=e=>{
      e.preventDefault()
      const d=Math.sign(e.deltaY)
      if(e.shiftKey)p.seconds=history[clamp(history.indexOf(p.seconds)+d,0,history.length-1)]
      else if(p.mode==='RPM map')toast('RPM map uses fixed ranges')
      else if(p.axis==='Order')p.omax=clamp(+(p.omax*1.25**d).toFixed(1),p.omin+.1,500)
      else{p.max=clamp(Math.round(p.max*1.25**d),Math.max(20,p.min+1),24000);p.region='Custom'}
      sync()
    }
    sync()
  }
  const plot=()=>'<div class="dScope"><div class="row"><b id="daStatus"></b>'+select('source',sources,'Spectral source · switching clears history')+'<button id="daHold" title="Freeze display only">Hold</button><button id="daMark" title="Mark latest displayed frame">Mark</button></div><canvas id="daPlot" aria-label="Synthetic spectral monitor"></canvas><div class="daRead" id="daRead"></div></div>'
  window.scope=el=>{
    checkSession();root=el;board=false;pointer=null;root.innerHTML=plot();bind()
  }
  window.analysis=host=>{
    checkSession();board=true;pointer=null
    host.innerHTML='<div class="dAnalysis"><article>'+plot()+
      '<div class="row">'+select('mode',['Waterfall','Spectrum','RPM map'],'View')+select('region',[...Object.keys(regions),'Custom'],'Frequency region')+
      '<button id="daPause"></button><button id="daReset">Reset zoom</button><button id="daFull">Expand</button></div>'+
      '<small>Wheel zooms frequency · Shift + wheel changes history · Hold fixes the picture while capture continues. Mark retains the last three profiles. Recall changes levels and position only.</small><div id="daMarks"></div></article>'+
      '<aside><details open><summary>Capture &amp; coordinates</summary><small>Illustrative taps · FFT, smoothing or source resets frames. Simulated 48 kHz, update ceiling 25 Hz.</small><div class="daPair">'+
      field('FFT window','fft',[1024,2048,4096,8192,16384,32768])+field('Smooth %','smooth',0,90)+field('Capture Hz','rate',[15,30,60])+field('Paint Hz','paint',[15,30,60,120,240])+field('History s','seconds',history)+field('Frequency axis','axis',['Log Hz','Linear Hz','Order'])+
      field('Low Hz','min',10,19000)+field('High Hz','max',20,24000)+field('Low order','omin',.1,490,.1)+field('High order','omax',1,500,.1)+field('RPM map','map',['Hz','Order'])+
      '<label>Firing harmonics<input type="checkbox" data-key="harm"></label></div><small>Map shows peak per RPM bin. Order uses RPM/60. Ticks show the latest I3 harmonics.</small></details>'+
      '<details><summary>Colour &amp; contrast</summary><div class="daPair">'+field('Black dB','black',-120,-45)+field('White dB','white',-40,0)+field('Gamma','gamma',.25,4,.05)+field('Tilt dB/oct','tilt',-9,9,.25)+field('Shadows','shadow',0,100)+field('Midtones','mid',0,100)+field('Highlights','high',0,100)+field('Palette','palette',Object.keys(palettes))+'</div>'+field('Custom · hex list','custom')+
      '<div class="row"><button id="daNeutral">Neutral</button><button id="daWeak">Weak signals</button><button id="daContrast">Contrast</button></div></details>'+
      '<details open><summary>Evidence &amp; export</summary><div class="row"><button id="daCSV">Frames CSV</button><button id="daRetro">Past 15 s JSON</button></div><small>Synthetic telemetry only. Production also records a selected tap forward to WAV (60 s) and saves retrospective audio tracks with changes to ZIP. Neither audio export runs here.</small></details>'+
      '<details><summary>Health &amp; activity</summary><div class="row"><button id="daRestart">Restart sampler</button><button id="daClear">Clear frames</button></div><small id="daLog"></small></details>'+
      '<details><summary>Specialist tools · reference only</summary><small>Stage 07 supports dual resolution with short FFT above a crossover, sample-wrap and legacy cut markers, a level curve and a combustion microscope with 1 / 4 / 16 / 32 cycles over 720°. The calculus panel maps time, Hz, order, rpm, speed, clutch torque or throttle to X / Y. Colour encodes level, first through third time or frequency derivatives, mixed derivative or relative power integral. Choose mean or absolute peak, span and frequency limit. These require renderer data or spectral computation beyond this study.</small></details></aside></div>'
    root=host.querySelector('.dAnalysis')
    bind();cards();el('Log').textContent=logs.join(' / ')
    el('Pause').onclick=()=>{paused=!paused;log(paused?'Paused':'Resumed');sync()}
    el('Reset').onclick=()=>{Object.assign(p,{axis:'Log Hz',region:'Full',min:20,max:20000,omin:.5,omax:30,seconds:10});sync()}
    el('Clear').onclick=()=>{if(confirm('Clear spectral frames? Marks and retrospective telemetry remain.')){clear();sync();el('Read').textContent='Waiting'}}
    el('Restart').onclick=()=>{paused=false;next=0;log('Sampler restarted · frames retained');sync()}
    el('Full').onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen().catch(()=>toast('Fullscreen unavailable'))
    el('Neutral').onclick=()=>{Object.assign(p,levels);sync()}
    el('Weak').onclick=()=>{Object.assign(p,levels,{black:-115,gamma:.65});sync()}
    el('Contrast').onclick=()=>{Object.assign(p,levels,{black:-65,white:-28});sync()}
    el('CSV').onclick=csv;el('Retro').onclick=savePast
  }
})()
