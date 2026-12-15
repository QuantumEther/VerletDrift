"""No APEX code. Count individual samples and timestamps in a bare Chromium context."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,http.server,threading
class Page(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'<button>Run</button>')
server=http.server.HTTPServer(('127.0.0.1',0),Page)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--disable-gpu'])
    page=b.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}')
    churn=os.getenv("CLOCK_CHURN")=="1"
    page.evaluate("enabled=>window.churn=enabled",churn)
    page.evaluate("""()=>document.querySelector('button').onclick=async()=>{
      const ctx=new AudioContext({latencyHint:'interactive'});
      await ctx.suspend();const code='class Probe extends AudioWorkletProcessor{'+
        'count=0;bad=0;next=null;prev=0;absent=0;gaps=0;jumps=[];'+
        'process([[samples]]){'+
        'if(this.next!==null&&currentFrame!==this.next){'+
        'this.gaps+=Math.abs(currentFrame-this.next);'+
        'if(this.jumps.length<100)this.jumps.push([this.count/sampleRate,currentFrame-this.next,this.prev,samples?.[0]])}'+
        'this.next=currentFrame+128;'+
        'if(!samples)this.absent+=128;else for(const x of samples){'+
        'if(this.count&&x!==(this.prev===1?1/65536:this.prev+1/65536))this.bad++;'+
        'this.count++;this.prev=x;}'+
        'if(this.count>=sampleRate*124){this.port.postMessage({samples:this.count,rate:sampleRate,errors:this.bad,absent:this.absent,gaps:this.gaps,jumps:this.jumps});return false}return true}}registerProcessor("probe",Probe)';
      const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      await ctx.audioWorklet.addModule(u);URL.revokeObjectURL(u);
      const node=new AudioWorkletNode(ctx,'probe'), source=ctx.createBufferSource();
      source.buffer=ctx.createBuffer(1,65536,ctx.sampleRate);
      source.buffer.copyToChannel(Float32Array.from({length:65536},(_,i)=>(i+1)/65536),0);
      node.port.onmessage=e=>{window.data=e.data;source.stop();ctx.close()};
      source.loop=true;source.connect(node);node.connect(ctx.destination);source.start();await ctx.resume();
      // Reference stays connected. Manipulate unrelated, silent native nodes
      // only in the middle third. Do not send the counter to the speakers.
      if(window.churn){
        window.batches=0;
        const timer=setInterval(()=>{
          if(ctx.currentTime>=83){clearInterval(timer);return}
          if(ctx.currentTime<41)return;
          window.batches++;
          for(let j=0;j<12;j++){
            const g=ctx.createGain(),filter=ctx.createBiquadFilter(),meter=ctx.createAnalyser();
            g.connect(filter).connect(meter).connect(ctx.destination);
            g.disconnect();filter.disconnect();meter.disconnect()
          }
        },80)
      }
    }""")
    page.click('button')
    page.wait_for_function('!!window.data',timeout=180000)
    result=page.evaluate('data')
    result['browser']=b.version
    if churn:result['batches']=page.evaluate('batches')
    print(result)
    path=Path(os.environ.get('M3_PROOF','/tmp/apex-m3'))
    path.mkdir(exist_ok=True,parents=True)
    (path/('churn.json' if churn else 'control.json')).write_text(json.dumps(result,indent=2)+'\n')
    b.close()
    assert not result['gaps'] and not result['errors'] and not result['absent']
