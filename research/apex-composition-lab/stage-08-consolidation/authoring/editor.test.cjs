// Serve the repository root on 4512, or set APEX_ORIGIN to your local server.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin=process.env.APEX_ORIGIN||'http://127.0.0.1:4512';
const source=origin+'/research/apex-composition-lab/stage-08/';
(async()=>{
  const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});
  try {
    const page=await browser.newPage({viewport:{width:1536,height:870}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    // Use the production host mount with a clean workspace.
    await page.route('**/smoke.html',route=>route.fulfill({contentType:'text/html',body:
      '<iframe style="width:99%;height:95vh"></iframe><script type="module">import {mount} from "./host.js"; const win=await mount(document.querySelector("iframe"));win.ApexApplication.navigation.open("studio");window.ready=true;</script>'}));
    await page.goto(source+'smoke.html');
    await page.waitForFunction(()=>window.ready);
    const frame=page.frames()[1];
    await frame.evaluate(()=>{
      const h=stage8Canvas;
      h.openAdd();
      document.getElementById('wireQuickResults').value='Control:throttle';
      document.getElementById('wireQuickInsert').click();
      h.studio().add('filter');
    });
    async function dragToBackground(selector,expected){
      const socket=frame.locator(selector);
      await socket.scrollIntoViewIfNeeded({timeout:5000});
      const box=await socket.boundingBox();
      const dest=await frame.evaluate(()=>{
        const board=document.getElementById('wireCanvasBoard');
        for(let y=80;y<innerHeight-40;y+=10)for(let x=50;x<innerWidth-40;x+=15) {
          const target=document.elementFromPoint(x,y);
          if(board.contains(target)&&!target.closest('button, .wire-canvas-card, .wire-canvas-hit'))return {x,y};
        }
      });
      assert.ok(dest,'Empty canvas space');
      const iframe=await page.locator('iframe').boundingBox();
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
      await page.mouse.down();
      await page.mouse.move(iframe.x+2+dest.x,iframe.y+2+dest.y,{steps:4});
      await page.mouse.up();
      const title=await frame.locator('#a8Title').innerText({timeout:3000});
      assert.match(title,expected);
      await frame.locator('#a8Planner header button').click();
      return title;
    }
    const drags=[
      await dragToBackground('.wire-canvas-card[data-endpoint="throttle"] [data-jack="out"]',/From Throttle/),
      await dragToBackground('.wire-canvas-card[data-endpoint="e3-filter1"] [data-port="cutoff"]',/Feed Multimode filter/)
    ];
    const result=await frame.evaluate(()=>{
      const h=stage8Canvas,s=h.studio(),a=ApexAuthor,ops=ApexOperations;
      const modal=document.getElementById('a8Planner');
      const click=selector=>{
        const button=modal.querySelector(selector);
        if(!button)throw Error(selector+' absent · '+modal.textContent.slice(0,160));
        button.click();
      };
      const accept=()=>{
        click('#a8Apply');
        if(modal.open)throw Error(modal.textContent);
      };
      const validate=(ok,message)=>{if(!ok)throw Error(message);};
      const add=(value)=>{
        h.openAdd();
        const select=document.getElementById('wireQuickResults');
        select.value=value;
        validate(select.value===value,value+' unavailable');
        document.getElementById('wireQuickInsert').click();
        return h.ui.scope.id;
      };
      h.openAdd();
      const options=Array.from(document.getElementById('wireQuickResults').options);
      const documented=options.filter(option=>a.metadata(option).purpose).length;
      validate(documented===options.length,'Missing node description');
      const throttle=add('Control:throttle');
      const local=add('Studio Vehicle:throttle');
      const context=a.suggest(throttle).filter(row=>!row.reason).map(row=>row.kind);
      const matrix=[];
      for(const source of [throttle,local])for(const [type,key] of [
        ['Node:units','in'],['Node:map','in'],['WIRE19 operators:mapRange','a'],['Studio Control:map','value']]){
        const target=add(type);
        const original=h.rawError(source,target,key);
        const advice=a.diagnose(source,target,key,original);
        h.arm(source);
        const input=document.querySelector('.wire-canvas-card[data-endpoint="'+target+'"] [data-port="'+key+'"]');
        input.click();
        if(modal.open)accept();
        const route=h.studioRoutes().find(r=>r.target===target&&r.port===key);
        validate(route,'Missing link '+source+' → '+type+' · '+h.ui.status.textContent);
        matrix.push({source,type,original,action:advice.mode,actual:route.source});
      }
      const filter=add('Studio Audio:filter');
      const count=()=>h.studioRoutes().length;
      const before=count();
      h.arm(throttle);
      document.querySelector('.wire-canvas-card[data-endpoint="'+filter+'"] [data-port="cutoff"]').click();
      const fields=modal.querySelectorAll('.a8-range input');
      fields[2].value='200';fields[3].value='8000';
      accept();
      const after=count();
      const map=s.links().find(x=>x.target===filter&&x.port==='cutoff').source;
      const config=h.wire.nodes.get(map).operation;
      const plan=ops.compile(config);
      const endpoints=[0,.5,1].map(a=>plan.evaluate({a}));
      Desk.history(-1);const undo=count();
      Desk.history(1);const redo=count();
      const reverse=add('Studio Audio:gain');
      a.open(reverse,'gain');click('button[data-kind=throttle]');accept();
      validate(s.links().some(l=>l.target===reverse&&l.port==='gain'),'Missing reverse');
      a.open(local);click('button[data-kind=mapRange]');accept();
      validate(s.links().some(l=>l.source===local&&s.nodes().get(l.target).kind==='foundation'),'Missing local operation');
      a.explain(filter);
      validate(modal.textContent.includes('Throttle'),'Trace missed throttle');
      modal.close();
      const rejection=a.diagnose(filter,map,'a').reason;
      const oversized=ApexStudioModel.empty();
      oversized.nodes=Array(49).fill(null);
      let capacity;
      try{s.prepare(oversized);}catch(error){capacity=error.message;}
      const blip=ApexBlip.factory();
      const fast=blip.nodes.find(n=>n.id==='fast');
      function trigger(rpm,clutch){
        const plan=ApexBlip.compile(blip);
        const state={rpm,clutch,running:true};
        plan.step({timeMs:0,value:0,state},[]);
        plan.step({timeMs:40,value:.6,state},[]);
        validate(plan.data.nodes.find(n=>n.id==='fast').params.threshold===5,'Saved threshold changed');
        return plan.get('fast');
      }
      const original=trigger(1800,0);
      fast.params['RPM weight per 10,000 RPM']=70;
      fast.params['Subtract clutch weight']=6;
      const weights={original,idle:trigger(900,0),loaded:trigger(1800,0),engaged:trigger(1800,1)};
      return {documented,matrix,context:context.slice(0,8),weights,blip,before,after,undo,redo,endpoints,rejection,capacity};
    });
    const {blip,...measurements}=result;
    measurements.drags=drags;
    console.log(measurements,errors);
    assert.equal(errors.length,0);
    assert.equal(result.after,result.before+2);
    assert.equal(result.undo,result.before);
    assert.equal(result.redo,result.after);
    assert.deepEqual(result.endpoints,[200,4100,8000]);
    assert.deepEqual(result.weights,{original:true,idle:true,loaded:false,engaged:true});
    assert.match(result.capacity,/49\/48/);
    assert.match(result.rejection,/Multimode filter/);
    fs.writeFileSync(path.join(__dirname,'editor-results.json'),JSON.stringify(measurements,null,2)+'\n');
    fs.writeFileSync(path.join(__dirname,'adaptive-blip.json'),JSON.stringify(blip,null,2)+'\n');
  } finally {await browser.close();}
})();
