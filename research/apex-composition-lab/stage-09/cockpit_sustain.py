"""One uninterrupted M3 drive under live edits. Uses the earlier worklet thresholds."""
from pilot import *
probe="""class Meter extends AudioWorkletProcessor{
 constructor(){super();this.port.onmessage=()=>this.done=true;this.total=0;this.next=null;this.gap=0;this.jumps=[];this.bad=0;this.checked=0;this.cursor=0;this.quiet=0;this.longest=0;this.peak=0;this.clips=0}
 process([input,pilot]){
   if(this.done)return false;
   const n=input[0]?.length||128;
   if(this.next!==null&&this.next!==currentFrame){
     this.gap+=Math.abs(currentFrame-this.next);
     if(this.jumps.length<50)this.jumps.push({atSeconds:this.total/sampleRate,frames:currentFrame-this.next});
   }
   // Independent, inaudible sample counter. Check actual sample progression
   // even if the global worklet frame stamp repeats for one render quantum.
   if(pilot?.[0])for(const x of pilot[0]){
     if(!x&&!this.checked)continue;
     if(this.checked&&x!==this.cursor)this.bad++;
     this.cursor=x===1?1/65536:x+1/65536;
     this.checked++;
   }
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
    pilotSamples:this.checked,pilotErrors:this.bad,frames:this.total,gaps:this.gap,jumps:this.jumps,peak:this.peak,clips:this.clips,longest:this.longest,rate:sampleRate
   });
   return true
 }
}
registerProcessor("monitor09",Meter)"""


try:
 with tempfile.TemporaryDirectory() as td:
  scan(library_fixture(Path(td)/'Demo'))
  p.check('#preferBank')
  click('#close')
  start()
  mapping=add('pitch')
  add('pan')
  group=add('bayan')
  select_node(mapping)
  until('!!rack.get(assembly(g.groups[0].id).members[0])?.voice')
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
      const v=rack.get(g.groups[0].members[0]);
      records.push({...e.data,elapsed:performance.now()-start,rpm:vehicle.rpm,time:vehicle.time,gear:vehicle.gear,
       voice:!!v?.voice,voices:v?.bankVoices?.size||0,continuous:engine===engineSession&&bus===currentBus&&oscillator===rack.get(first("osc").id)?.gen&&held===rack.get(sampler.id)?.voice,
       a:peak(rack.get('car')?.meter),b:peak(v?.meter)});
    };
    finalMeter.connect(observe09);observe09.connect(ctx.destination)
  }""",probe)
  start_time=time.monotonic()
  edits=0
  while time.monotonic()-start_time<122:
    field('hi',370 if edits%2 else 740)
    edits+=1
    p.locator('#d-demand').press('Home')
    wait(1300)
    if edits%4==0:
      add('osc');click('#undo');click('#redo');click('#undo')
      select_node(mapping)
    if edits%4==2:
      click('#library');click('#close')
      p.dblclick('.instrument .title');click('#home');select_node(mapping)
    p.locator('#d-demand').press('End')
    wait(1800)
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
  data.update(edits=edits,audio=last['frames']/last['rate'],coverage=last['frames']/last['rate']/data['seconds'],
      simultaneous=sum(1 for x in rows if x['voice'] and x['a']>1e-5 and x['b']>1e-5),last=last,
      maxSilence=last['longest']/last['rate'],rpmRange=[min(x['rpm'] for x in rows),max(x['rpm'] for x in rows)],
      maxVoices=max(x['voices'] for x in rows))
  ev("window.oldRack=[...rack.values()]")
  click('#stop');wait(500)
  data['checks']={'coverage':0.9<=data['coverage']<=1.01,'clock':last['gaps']==0,'noClip':last['clips']==0,
    'silence':data['maxSilence']<=.120,'branches':data['simultaneous']==len(rows),'voiceBound':data['maxVoices']<=4,
    'sampleCounter':last['pilotSamples']>=last['frames']-1024 and last['pilotErrors']==0,
    'edits':edits>=2,'rpm':data['rpmRange'][1]-data['rpmRange'][0]>100,
    'identity':all(r['continuous'] and r['gear']==2 for r in rows),
    'cleanup':ev('!running&&peak(finalMeter)<1e-5&&!rack.size&&!heldDrive.size&&oldRack.every(r=>!r.bankVoices?.size&&!r.voice)')}
  print(data,flush=True)
  (proof/'sustained.json').write_text(json.dumps(data,indent=2)+'\n')
  assert all(data['checks'].values())
finally:finish()
