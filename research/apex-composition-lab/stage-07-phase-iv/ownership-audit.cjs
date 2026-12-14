'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const stage='/research/apex-composition-lab/stage-07/';
const anchor='histCommit();apexSessionSetup();apexWelcome();';
const hook=`window.labourProbe={ensureAudio,wireRead,wireManual,wireEvaluate,wirePrepareGraph,wireApply,wireUnit,
  presetSnapshot,presetApply,STATE,updateLabour,
  fixture(initial){
    Object.assign(STATE,{mode:'running',rpm:1700,throttle:.75,gear:2});
    clutch=0;clutchTorque=fullTorque(1700)*.64;
    loadSmooth=initial;labourSmooth=initial;
    GEAR_AUDIO.fall=0;GEAR_AUDIO.overrun=0;GEAR_AUDIO.unload=0;
  },
  audio:()=>({filter:LABOUR_FX,sampleRate:AC.sampleRate})};`;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((request,response)=>{
  const url=new URL(request.url,'http://localhost');
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return response.writeHead(404).end();
  response.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  const data=fs.readFileSync(file);
  return response.end(url.pathname===stage?data.toString().replace(anchor,anchor+hook):data);
});
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)});
    page.on('console',msg=>{if(msg.text().startsWith('Labour audit'))console.error(msg.text());});
    await page.addInitScript(()=>{
      const targets=new WeakMap(), original=AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime=function(value,time,tau){
        const output=original.call(this,value,time,tau);
        targets.set(this,{value,time,tau});
        return output;
      };
      window.labourSchedule=targets;
    });
    await page.goto('http://127.0.0.1:'+server.address().port+stage,{waitUntil:"domcontentloaded",timeout:45000});
    await page.waitForFunction(()=>window.labourProbe);
    await page.locator('#exploreApex').click();
    await page.evaluate(()=>labourProbe.ensureAudio());
    console.error('Labour audit context initialized');
    const result=await page.evaluate(()=>{
      const h=window.labourProbe, get=id=>document.getElementById(id);
      const start=h.presetSnapshot(), empty={version:2,nodes:[],links:[]};
      const defaults={labourAmount:.65,labourThreshold:2500,labourBass:4,boomHz:105,boomGain:6,
        boomQ:1.2,rough:.12,labourAttack:.08,labourRelease:.18,labourDrive:0,gearLug:0};
      const edit=(id,value)=>{
        get(id).value=String(value);get(id).dispatchEvent(new Event('input',{bubbles:true}));
        h.wireEvaluate(0);
      };
      const prepare=()=>{
        h.wireApply(h.wirePrepareGraph(empty));
        get('labourOn').checked=true;get('fxBypass').checked=false;
        for(const [id,value] of Object.entries(defaults))get(id).value=String(value);
        h.wireEvaluate(0);
      };
      const dt=.05;
      const fraction=value=>Math.min(1,Math.max(0,value));
      function predict(caseRow,initial){
        const v={...defaults,[caseRow.id]:h.wireRead(caseRow.id)};
        const load=.64;
        const target=load*fraction((v.labourThreshold-1700)/Math.max(1,v.labourThreshold-930))**1.15*v.labourAmount;
        const elapsedFactor=1-Math.exp(-dt/(target>initial?v.labourAttack:v.labourRelease));
        const state=initial+(target-initial)*elapsedFactor;
        const values={bass:state*v.labourBass,boom:state*v.boomGain,hz:v.boomHz,q:v.boomQ,depth:state*v.rough};
        return values[caseRow.output];
      }
      const cases=[
        {id:'labourAmount',manual:.38,drive:.82,output:'bass',consumer:'Envelope multiplier → LABOUR_FX.bass.gain',equivalent:'Typed gain multiply before attack/release'},
        {id:'labourThreshold',manual:1950,drive:3100,output:'bass',consumer:'Low-RPM window → envelope → LABOUR_FX.bass.gain',equivalent:'Clamped RPM mapping and Power with explicit units'},
        {id:'labourBass',manual:2,drive:7,output:'bass',consumer:'Envelope × dB magnitude → LABOUR_FX.bass.gain',equivalent:'Scaled filter-gain command; dB magnitude is an intentional mapping'},
        {id:'boomHz',manual:85,drive:160,output:'hz',consumer:'LABOUR_FX.boom.frequency',equivalent:'Typed frequency constant or calculated Hz'},
        {id:'boomGain',manual:3,drive:10,output:'boom',consumer:'Envelope × dB magnitude → LABOUR_FX.boom.gain',equivalent:'Scaled peak gain'},
        {id:'boomQ',manual:.8,drive:2,output:'q',consumer:'LABOUR_FX.boom.Q',equivalent:'Classified filter Q input'},
        {id:'rough',manual:.08,drive:.3,output:'depth',consumer:'Envelope × roughness → LABOUR_FX.depth.gain and complementary pulse',
          equivalent:'Clamped gain multiply with complementary amplitude'},
        {id:'labourAttack',manual:.05,drive:.19,output:'bass',consumer:'Asymmetric envelope rise → LABOUR_FX.bass.gain',equivalent:'Temporal attack/release smoothing with verified seconds'},
        {id:'labourRelease',manual:.11,drive:.4,output:'bass',initial:.62,consumer:'Asymmetric envelope fall → LABOUR_FX.bass.gain',
          equivalent:'Temporal attack/release smoothing with verified seconds'}
      ];
      const records=cases.map(item=>{
        const {filter}=h.audio();
        const endpoints={bass:filter.bass.gain,boom:filter.boom.gain,hz:filter.boom.frequency,q:filter.boom.Q,depth:filter.depth.gain};
        const take=()=>{
          h.fixture(item.initial??0);
          h.updateLabour(dt);
          const schedule=window.labourSchedule.get(endpoints[item.output]);
          return {displayed:get(item.id).valueAsNumber,base:h.wireManual(item.id),effective:h.wireRead(item.id),
            schedule,instantaneous:endpoints[item.output].value,expected:predict(item,item.initial??0)};
        };
        prepare();const original=take();
        edit(item.id,item.manual);const manual=take();
        const preset=JSON.parse(JSON.stringify(h.presetSnapshot()));
        edit(item.id,defaults[item.id]);
        h.presetApply(preset);
        const restored=take();
        let graph,rejection;
        const id='node-audit-owned';
        const unit=h.wireUnit(item.id);
        try {
          h.wireApply(h.wirePrepareGraph({version:2,nodes:[{id,kind:'constant',unit,value:item.drive}],
            links:[{source:id,target:item.id,port:'in'}]}));
          h.wireEvaluate(0);
          graph=take();
        }catch(error){rejection=error.message;}
        console.log('Labour audit '+item.id);
        return {...item,unit,owner:'Native LABOUR_FX / WIRE19 effective control',original,manual,restored,graph,rejection,
          persistence:preset.settings[item.id],indirect:'Labour filter and blended engine path',confidence:'Controlled native AudioParam scheduling'};
      });
      h.STATE.mode='off';h.presetApply(start);
      return {sampleRate:h.audio().sampleRate,records};
    });
    function near(a,b,tolerance=1e-9){assert(Math.abs(a-b)<tolerance,`${a} != ${b}`);}
    for(const row of result.records){
      assert.notEqual(row.manual.schedule.value,row.original.schedule.value,row.id);
      near(row.manual.base,row.manual.effective);
      near(row.restored.base,row.manual.base);
      for(const state of [row.original,row.manual,row.restored,row.graph].filter(Boolean)){
        near(state.schedule.value,state.expected);
        near(state.schedule.tau,.025);
        assert(Number.isFinite(state.instantaneous));
      }
      if(row.graph){near(row.graph.base,row.manual.base);near(row.graph.effective,row.drive);}
    }
    assert.deepEqual(errors,[]);
    const artifact={browser:browser.version(),newlyVerified:result.records.length,
      verifiedGraphOverrides:result.records.filter(row=>row.graph).length,highConfidenceAdjustmentTotal:50+result.records.length,
      auditedAdjustments:459,...result};
    fs.writeFileSync(path.join(__dirname,'ownership-audit-results.json'),JSON.stringify(artifact,null,2)+'\n');
    console.log(JSON.stringify({newlyVerified:artifact.newlyVerified,verifiedGraphOverrides:artifact.verifiedGraphOverrides},null,2));
  }finally{await browser.close();server.close();}
}
run().catch(error=>{console.error(error);server.close();process.exitCode=1;});
