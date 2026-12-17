"""One uninterrupted M3 drive under live edits. Uses the earlier worklet thresholds."""
from pilot import *
mode=os.getenv('CLOCK_MODE','original')
assert mode in ('original','matrix','contention')
probe="""class Meter extends AudioWorkletProcessor{
 constructor(){super();this.port.onmessage=()=>this.done=true;this.tail=null;this.step=0;this.repeated=0;this.absent=0;this.absentAt=[];this.lastBlock=new Float32Array(128);this.total=0;this.next=null;this.gap=0;this.jumps=[];this.bad=0;this.checked=0;this.cursor=0;this.quiet=0;this.longest=0;this.peak=0;this.clips=0}
 process([input,pilot]){
   if(this.done)return false;
   const n=input[0]?.length||128;
   const first=input?.[0];
   if(!first){this.absent+=n;if(this.absentAt.length<12)this.absentAt.push(this.total)}
   else{
     let equal=this.tail!==null;
     for(let j=0;j<n;j++){
       if(first[j]!==this.lastBlock[j])equal=false;
       this.lastBlock[j]=first[j];
     }
     if(equal)this.repeated++;
     if(this.tail!==null)this.step=Math.max(this.step,Math.abs(first[0]-this.tail));
   }
   if(this.next!==null&&this.next!==currentFrame){
     this.gap+=Math.abs(currentFrame-this.next);
     if(this.jumps.length<50)this.jumps.push({atSeconds:this.total/sampleRate,frames:currentFrame-this.next,clock:currentTime,expectedPilot:this.cursor,firstPilot:pilot[0]?.[0],signalStep:first?first[0]-this.tail:null});
   }
   // Independent, inaudible sample counter. Check actual sample progression
   // even if the global worklet frame stamp repeats for one render quantum.
   if(pilot?.[0])for(const x of pilot[0]){
     if(!x&&!this.checked)continue;
     if(this.checked&&x!==this.cursor)this.bad++;
     this.cursor=x===1?1/65536:x+1/65536;
     this.checked++;
   }
   this.tail=first?.[n-1]??null;
   this.next=currentFrame+n;
   let peak=0;
   for(const channel of input)for(const value of channel){
     peak=Math.max(peak,Math.abs(value));if(Math.abs(value)>=.999)this.clips++
   }
   this.peak=Math.max(this.peak,peak);
   this.quiet=peak<1e-5?this.quiet+n:0;this.longest=Math.max(this.longest,this.quiet);
   const report=Math.floor(this.total/sampleRate);
   this.total+=n;
   if(Math.floor(this.total/sampleRate)!==report)this.port.postMessage({
    absent:this.absent,absentAt:this.absentAt,repeated:this.repeated,maxBoundaryStep:this.step,pilotSamples:this.checked,pilotErrors:this.bad,frames:this.total,gaps:this.gap,jumps:this.jumps,peak:this.peak,clips:this.clips,longest:this.longest,rate:sampleRate
   });
   return true
 }
}
registerProcessor("monitor09",Meter)"""


try:
 with tempfile.TemporaryDirectory() as td:
  local_master=os.getenv('M43_MASTER')
  scan(library_fixture(Path(td)/'Demo'), 'bankPick' if local_master else 'masterPick')
  p.check('#preferBank')
  click('#close')
  if local_master:
    click('#library')
    with p.expect_file_chooser() as picker:click('#masterPick')
    picker.value.set_files(Path(local_master),timeout=45000)
    until('!libraryTask&&master43.pack?.anchors.length===87',timeout=150000)
    click('#close')
  start()
  mapping=add('pitch')
  if os.getenv('M41_LIVE_OFFSET') == '1':
    mapping=ev("""()=>{let id;change(()=>{
      id=wireDriveMap(by('resolver'),pitchPort,'speed',0,700).id;
      addRoadSibling(by('resolver'));
    });return id}""")
  add('pan')
  group=add('bayan')
  select_node(mapping)
  until("!!rack.get(g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0])?.voice")
  ev("""async code=>{
    const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    await ctx.audioWorklet.addModule(u);URL.revokeObjectURL(u);
    window.observe09=new AudioWorkletNode(ctx,'monitor09',{numberOfInputs:2});
    const pilot=window.pilot09=ctx.createBufferSource();
    pilot.buffer=ctx.createBuffer(1,65536,ctx.sampleRate);
    pilot.buffer.copyToChannel(Float32Array.from({length:65536},(_,i)=>(i+1)/65536),0);
    pilot.loop=true;pilot.connect(observe09,0,1);pilot.start();
    const records=window.samples=[];
    const start=window.startTime09=performance.now();
    const engine=engineSession, bus=currentBus, oscillator=rack.get(first('osc').id).gen;
    const sampler=first('voice'),held=rack.get(sampler.id).voice;
    window.lag=[];let last=start;
    function frame09(t){lag.push(t-last);last=t;if(window.observe09)requestAnimationFrame(frame09)}
    requestAnimationFrame(frame09);
    observe09.port.onmessage=e=>{
      const v=rack.get(g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0]);
      records.push({...e.data,elapsed:performance.now()-start,rpm:vehicle.rpm,time:vehicle.time,gear:vehicle.gear,
       voice:!!v?.voice,voices:v?.bankVoices?.size||0,continuous:engine===engineSession&&bus===currentBus&&oscillator===rack.get(first("osc").id)?.gen&&held===rack.get(sampler.id)?.voice,
       a:peak(rack.get('car')?.meter),b:peak(v?.meter),
       reeds:g.nodes.filter(n=>isRegister(n)||n.k==='reedSample').map(n=>{
         const r=rack.get(n.id);return [Number(!!r?.current), (r?.voices?.size ?? 0)-Number(!!r?.current)];
       })});
    };
    finalMeter.connect(observe09);observe09.connect(ctx.destination)
  }""",probe)
  if mode=='contention':
    ev('window.clog=setInterval(()=>{const start=performance.now();while(performance.now()-start<90){}},300)')
  phases=[]
  start_time=time.monotonic()
  edits=0
  while time.monotonic()-start_time<(128 if os.getenv('M41_LIVE_OFFSET') == '1' else 122):
    elapsed=time.monotonic()-start_time
    phase='edit' if mode!='matrix' else ['steady','cycles','controls','navigation','folder','dense'][min(5,int(elapsed/20))]
    if not phases or phases[-1]['name']!=phase:
        phases.append(dict(name=phase,at=round(elapsed,2),audioAt=ev('samples.at(-1)?.frames/ctx.sampleRate||0')))
        if phase=='dense':
            ev('()=>{for(let i=0;i<14;i++)if(!insertGraph(bayan()))throw Error("capacity");}')
            select_node(mapping)
    if phase=='cycles':
        ev('()=>{for(let i=0;i<6;i++){insertGraph(bayan());remove()}}')
    if phase=='navigation':
        select_node(group);click('#enterGroup');click('#home')
    if phase=='folder':
        scan(Path(td)/'Demo');click('#close')
    if phase=='controls':
        select_node(mapping)
        for v in [490,410,600,550]:field('hi',v)
    if phase in ('edit','dense'):field('hi',370 if edits%2 else 740)
    if os.getenv('M44_GROUPS') and edits%3==0:
      ev("focusNode('reeds')")
      click('.instrument [data-toggle44="reeds"]')
      click('[data-side44="reeds/in"]')
      click('.portal44 [data-trace44="reeds/p3"]')
      click('[data-end44]')
      ev("focusNode('primary')")
      card=p.locator('[data-node="primary"] .title').bounding_box()
      x,y=card['x']+24,card['y']+12
      p.mouse.move(x,y);p.mouse.down()
      p.mouse.move(x+(12 if edits%2 else -12),y,steps=4);p.mouse.up()
      click('#routingOptions431')
      p.select_option('[data-pref431="mode"]',['release','frozen','live'][(edits//3)%3])
      click('#routingOptions431')
      click('#nav44 [data-toggle44="reeds"]')
      select_node(mapping)
    if os.getenv('M431_ROUTING') and edits%3==0:
      ev("focusNode('car')")
      box=p.locator('[data-node="car"] .title').bounding_box()
      x,y=box['x']+34,box['y']+12
      p.mouse.move(x,y);p.mouse.down()
      p.mouse.move(x+(17 if edits%2 else -17),y+9,steps=6)
      p.mouse.up()
      select_node(mapping)
    edits+=1
    p.locator('#d-demand').press('Home')
    wait(1300)
    if phase=='edit' and edits%4==0:
      add('osc');click('#undo');click('#redo');click('#undo')
      select_node(mapping)
    if phase=='edit' and edits%4==2:
      click('#library');click('#close')
      select_node(group);p.dblclick(f'[data-node="{group}"] .title');click('#home');select_node(mapping)
    p.locator('#d-demand').press('End')
    wait(1800)
  if mode=='contention':ev('clearInterval(clog)')
  data=ev("""()=>{
   const seconds=(performance.now()-startTime09)/1000;
   observe09.port.onmessage=null;observe09.port.postMessage("stop");observe09.port.close();
   pilot09.stop();pilot09.disconnect();pilot09=null;
   finalMeter.disconnect(observe09);observe09.disconnect();observe09=null;
   const frames=lag.slice(1).sort((a,b)=>a-b);
   return {seconds,samples,context:ctx.state,p95FrameMs:frames[Math.floor(.95*frames.length)],worstFrameMs:frames.at(-1)}
  }""")
  rows=data.pop('samples')
  last=rows[-1]
  data.update(mode=mode,phases=phases,nodes=ev('g.nodes.length'),edits=edits,audio=last['frames']/last['rate'],coverage=last['frames']/last['rate']/data['seconds'],
      simultaneous=sum(1 for x in rows if x['voice'] and x['a']>1e-5 and x['b']>1e-5),last=last,
      maxSilence=last['longest']/last['rate'],rpmRange=[min(x['rpm'] for x in rows),max(x['rpm'] for x in rows)],
      maxVoices=max(x['voices'] for x in rows),
      maxActiveReeds=max(sum(a for a,_ in x['reeds']) for x in rows),
      maxRetiringReeds=max(sum(r for _,r in x['reeds']) for x in rows))
  ev("window.oldRack=[...rack.values()]")
  click('#stop');wait(500)
  data['checks']={'coverage':0.9<=data['coverage']<=1.01,'clock':last['gaps']==0,'noClip':last['clips']==0,
    'silence':data['maxSilence']<=.120,'branches':data['simultaneous']==len(rows),'voiceBound':data['maxVoices']<=4,
    'sampleCounter':last['pilotSamples']>=last['frames']-1024 and last['pilotErrors']==0,
    'edits':edits>=2,'rpm':data['rpmRange'][1]-data['rpmRange'][0]>100,
    'identity':all(r['continuous'] and r['gear']==2 for r in rows),
    'cleanup':ev('!running&&peak(finalMeter)<1e-5&&!rack.size&&!heldDrive.size&&oldRack.every(r=>!r.bankVoices?.size&&!r.voice)')}
  data['windows']=[]
  for i,ph in enumerate(phases):
    segment=[r for r in rows if ph['at']<=r['elapsed']/1000<(phases[i+1]['at'] if i+1<len(phases) else float('inf'))]
    data['windows'].append(dict(name=ph['name'],reports=len(segment),jumps=sum(ph['audioAt']<=j['atSeconds']<(phases[i+1]['audioAt'] if i+1<len(phases) else float('inf')) for j in last['jumps'])))
  data['checks']['renderedBlocks']=last['absent']==0 and last['repeated']==0
  print(data,flush=True)
  (proof/('sustained.json' if mode=='original' else mode+'.json')).write_text(json.dumps(data,indent=2)+'\n')
  assert all(data['checks'].values())
finally:finish()
