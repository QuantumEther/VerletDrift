const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'../../..');
const mount='/VerletDrift/';
const route=mount+'research/apex-composition-lab/stage-05/';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice(mount.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404).end();return;
  }
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

const node=(name,kind)=>({id:'e3-'+name,kind,params:{}});
const link=(source,target,port)=>({source:'e3-'+source,target:'e3-'+target,port});
const fixture={
  version:4,name:'Cable edit verification',
  nodes:[node('pedal','throttle'),node('load','load'),node('manual','manual'),node('a','curve'),node('b','curve'),
    node('bell','resonator'),node('other','sample'),node('out','output')],
  links:[link('pedal','a','value'),link('a','b','value'),link('manual','bell','trigger'),link('bell','out','audio')],
  groups:[]
};

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-webgl','--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    await page.locator('#studioWelcome').click();
    const card=id=>page.locator('.wire-canvas-card[data-endpoint="e3-'+id+'"]');
    const out=id=>card(id).locator('[data-jack=out]');
    const input=(id,port)=>card(id).locator('[data-jack=in][data-port='+port+']');
    const cable=(source,target,port)=>page.locator('.wire-canvas-hit[data-route="e3-'+source+'>e3-'+target+':'+port+'"]');
    const waitCable=(source,target,port,state='attached')=>cable(source,target,port).waitFor({state});
    const command=(keys)=>page.keyboard.press(keys);
    const verifyNodes=async count=>assert.equal(await page.locator('.wire-canvas-card[data-endpoint^=e3-]').count(),count);
    const importPatch=async patch=>{
      await page.locator('#studioImportFile').setInputFiles({name:'edit.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(patch))});
      await page.waitForFunction(()=>document.getElementById('studioPatchName').textContent==='Cable edit verification');
    };
    await importPatch(fixture);
    await waitCable('pedal','a','value');
    await verifyNodes(8);

    // Stage IV selected and deleted the source when X was pressed during wiring.
    await out('load').press('Enter');await command('x');await verifyNodes(8);
    await waitCable('pedal','a','value');
    await out('load').press('Enter');await input('a','value').press('Enter');
    await waitCable('load','a','value');await waitCable('pedal','a','value','detached');await verifyNodes(8);
    await page.locator('#wireCanvasBoard').focus();
    await command('Meta+z');
    await waitCable('pedal','a','value');await waitCable('load','a','value','detached');
    await command('Meta+Shift+z');
    await waitCable('load','a','value');await verifyNodes(8);

    for(const badSource of ['manual','b']){
      await out(badSource).press('Enter');await input('a','value').press('Enter');
      await waitCable('load','a','value');
      assert.equal(await cable(badSource,'a','value').count(),0);
      await command('Escape');
    }
    await out('other').press('Enter');await input('out','audio').press('Enter');
    await waitCable('other','out','audio');await waitCable('bell','out','audio');
    await verifyNodes(8);

    await cable('load','a','value').dispatchEvent('click');
    await page.getByRole('button',{name:'Move source',exact:true}).click();
    await out('pedal').press('Enter');
    await waitCable('pedal','a','value');await waitCable('load','a','value','detached');
    await verifyNodes(8);

    // Drag the connected input onto another single-input socket. Its existing cable
    // is replaced in the same edit, but the old upstream and downstream nodes stay.
    await page.locator('#wireFit').click();
    await input('a','value').scrollIntoViewIfNeeded();
    await input('b','value').scrollIntoViewIfNeeded();
    const a=await input('a','value').boundingBox(),b=await input('b','value').boundingBox();
    assert(a&&b);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});await page.mouse.up();
    await waitCable('pedal','b','value');await waitCable('pedal','a','value','detached');await waitCable('a','b','value','detached');
    await verifyNodes(8);
    await command('Meta+z');
    await waitCable('pedal','a','value');await waitCable('a','b','value');

    await cable('pedal','a','value').dispatchEvent('click');
    await command('Delete');await waitCable('pedal','a','value','detached');
    await verifyNodes(8);await command('Meta+z');await waitCable('pedal','a','value');
    await card('pedal').locator('.wire-canvas-name').click();
    await command('Delete');await card('pedal').waitFor({state:'detached'});
    await verifyNodes(7);
    await command('Meta+z');await card('pedal').waitFor();
    await waitCable('pedal','a','value');await verifyNodes(8);
    const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#studioExport').dispatchEvent('click')]);
    const preset=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
    preset.wireGraph={
      version:2,
      nodes:[
        {id:'node-first',kind:'constant',value:.2},{id:'node-second',kind:'constant',value:.8},
        {id:'node-rpms',kind:'constant',unit:'rpm',value:1400},
        {id:'node-destination',kind:'smooth'}
      ],
      links:[{source:'node-first',target:'node-destination',port:'in'}]
    };
    await page.locator('#studioImportFile').setInputFiles({
      name:'native-replace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))
    });
    const legacySocket=(id,side)=>page.locator('.wire-canvas-card[data-endpoint=node-'+id+'] [data-jack='+side+']');
    const legacyCable=id=>page.locator('.wire-canvas-hit[data-route="node-'+id+'>node-destination:in"]');
    await legacyCable('first').waitFor({state:'attached'});
    await legacySocket('rpms','out').press('Enter');await legacySocket('destination','in').press('Enter');
    await legacyCable('first').waitFor({state:'attached'});
    assert.equal(await legacyCable('rpms').count(),0);
    await command('Escape');
    await legacySocket('second','out').press('Enter');await legacySocket('destination','in').press('Enter');
    await legacyCable('second').waitFor({state:'attached'});await legacyCable('first').waitFor({state:'detached'});
    await command('Meta+z');await legacyCable('first').waitFor({state:'attached'});
    await legacyCable('first').dispatchEvent('click');
    await page.getByRole('button',{name:'Move destination',exact:true}).click();await command('Escape');
    await legacyCable('first').waitFor({state:'attached'});
    await command('Delete');await legacyCable('first').waitFor({state:'detached'});
    assert.equal(await page.locator('.wire-canvas-card[data-endpoint^=node-]').count(),4);
    const transition=await page.evaluate(async()=>{
      const context=new OfflineAudioContext(1,9600,48000);
      const M=ApexStudioModel;
      const audio=new ApexStudioAudio(context,context.destination,{listen(){},taps:()=>({})});
      const patch={...M.empty(),nodes:[M.make('e3-src','resonator'),M.make('e3-output','output')],
        links:[M.link('e3-src','e3-output','audio')]};
      const before=M.compile(patch,()=>false);
      audio.reconcile(before);audio.update(before,(n,key)=>n.params[key]);
      const constant=context.createConstantSource();
      constant.offset.value=.4;constant.connect(audio.processors.get('e3-src').input);constant.start();
      let splice=0,retired=false,level=0;
      const editing=context.suspend(.1).then(()=>{
        splice=Math.round(context.currentTime*context.sampleRate);
        level=[...audio.edges.values()][0].branch.gain.value;
        audio.reconcile(M.compile({...patch,links:[]},()=>false));
        retired=!!audio.fading;
        return context.resume();
      });
      const pcm=(await context.startRendering()).getChannelData(0);
      await editing;audio.dispose();
      return {left:pcm[splice-1],first:pcm[splice+1],half:pcm[splice+335],right:pcm[splice+800],retired,level};
    });
    console.log('Measured removal ramp',transition);
    assert(transition.retired&&transition.left>.30);
    assert(Math.abs(transition.first-transition.left)<.003&&transition.half>.10&&transition.half<.24);
    assert(Math.abs(transition.right)<.0001);
    assert.deepEqual(errors,[]);
    console.log('PASS Stage IV delete reproduction, occupied single inputs, bad type/feedback rejection, multichannel append, source reconnect, input drag, cable-only deletion, distinct node deletion, native replacement/cancellation, Meta/Shift Undo/Redo and an audio removal ramp measured in PCM');
  }finally{await browser.close();}
}

main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
