"""Two one-minute live segments with an intentional patch switch between them."""
from tests import *
import time
p.set_default_timeout(22000)
report={'browser':b.version,'segments':[],'transitions':[]}
probe="""class Meter extends AudioWorkletProcessor{
 constructor(){super();this.port.onmessage=()=>this.done=true;this.total=0;this.next=null;this.gap=0;this.quiet=0;this.longest=0;this.peak=0;this.clips=0}
 process([input]){
   if(this.done)return false;
   const n=input[0]?.length||128;
   if(this.next!==null)this.gap+=Math.abs(currentFrame-this.next);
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
    frames:this.total,gaps:this.gap,peak:this.peak,clips:this.clips,longest:this.longest,rate:sampleRate
   });
   return true
 }
}
registerProcessor("monitor09",Meter)"""

def switch(name):
 open_factory(name)
 assert ev("g.name===recipes['"+name+"'][0] && !running && !vehicle.rawThrottle")
 assert p.inner_text('#patchname')==ev('g.name')
 report['transitions'].append(name)

def segment():
 click('#go')
 p.wait_for_function('vehicle.mode==="running" && peak(finalMeter)>.0001')
 wait(1200)
 ev("""async code=>{
 if(!window.probeInstalled){
  const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  await ctx.audioWorklet.addModule(u);URL.revokeObjectURL(u);window.probeInstalled=true;
 }
 const node=new AudioWorkletNode(ctx,'monitor09');
 window.observe09=node;
 const records=window.samples=[];
 const start=window.startTime09=performance.now();
 node.port.onmessage=e=>records.push({...e.data,elapsed:performance.now()-start,rpm:vehicle.rpm,
 voice:!!rack.get('reed')?.voice,voices:rack.get('reed')?.bankVoices?.size??1,a:peak(rack.get('sum')?.aMeter),b:peak(rack.get('sum')?.bMeter)});
 finalMeter.connect(node);
 node.connect(ctx.destination);
 }""",probe)
 start=time.monotonic()
 edits=0
 while time.monotonic()-start<60:
  p.keyboard.down('w');wait(970);p.keyboard.up('w')
  click('[data-node="sweep"] .title')
  hi=p.get_by_label('High',exact=True)
  target=4400 if edits%2==0 else 7000
  hi.fill(str(target));hi.press('Enter')
  assert ev('by("sweep").p.hi')==target
  edits+=1
  wait(1050)
  if edits%2==0:
   p.keyboard.down('a');wait(380);p.keyboard.up('a')
   click('[data-node="tone"] .title')
   assert ev('selected==="tone"')
  wait(950)
 data=ev("""()=>{
  const seconds=(performance.now()-startTime09)/1000;
  observe09.port.onmessage=null;observe09.port.postMessage('stop');observe09.port.close();
  finalMeter.disconnect(observe09);observe09.disconnect();
  return {seconds,samples,context:ctx.state};
 }""")
 rows=data['samples']
 last=rows[-1]
 data.update(edits=edits,audio=last['frames']/last['rate'],coverage=last['frames']/last['rate']/data['seconds'],
             simultaneous=sum(1 for x in rows if x['voice'] and x['a']>1e-5 and x['b']>1e-5),
             maxSilence=last['longest']/last['rate'])
 data['checks']={'coverage': 0.9<=data['coverage']<=1.01,'clock':last['gaps']==0,'noClip':last['clips']==0,
    'silence':data['maxSilence']<=.120,'branches':data['simultaneous']==len(rows),'voiceBound':max(x['voices'] for x in rows)<=4,
    'edits':edits>=2,'rpm':max(x['rpm'] for x in rows)-min(x['rpm'] for x in rows)>100}
 report['segments'].append(data)
 print({k:v for k,v in data.items() if k!='samples'},last,flush=True)

try:
 if os.getenv('APEX_SUSTAIN_BANK'):
  click('#library')
  with p.expect_file_chooser() as picker:
   click('#bankPick')
  picker.value.set_files(os.getenv('APEX_SUSTAIN_BANK'))
  p.wait_for_function('libraryBanks.size===1 && !libraryTask')
  p.locator('#preferBank').check()
  click('#close')
 begin=time.monotonic()
 switch('live');segment()
 switch('drive');click('#go');wait(520)
 assert ev('running && peak(finalMeter)>.0001 && vehicle.mode==="off"')
 switch('live');segment()
 click('#stop');wait(450)
 assert ev('!running && peak(finalMeter)<1e-5 && !rack.size && !heldDrive.size')
 report['wallWithSwitchAndStarts']=time.monotonic()-begin
 report['errors']=errors
 report['pass']=all(all(x['checks'].values()) for x in report['segments']) and not errors
 assert report['pass']
finally:
 Path(os.getenv('APEX_REPORT','/tmp/sustain09.json')).write_text(json.dumps(report,indent=2)+'\n')
 b.close();pw.stop()
