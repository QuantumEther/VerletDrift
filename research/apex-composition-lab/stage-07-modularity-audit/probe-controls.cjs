const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const output = process.env.CONTROL_PROBE_OUTPUT || '/tmp/apex-stage07-control-probe.json';
const url = process.env.APEX_URL || 'http://127.0.0.1:42732/research/apex-composition-lab/stage-07/';

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960}});
    const data = {revision:'1006137db33cfe8f8b694c0972a69c9e77cccd0a',chromium:browser.version(),host:{},r4:{},actions:{},visits:[],errors:[],checks:{}};
    page.setDefaultTimeout(24000);
    page.on('pageerror',e=>data.errors.push(e.stack?.split('\n').slice(0,3).join('\n')||e.message));
    await page.addInitScript(()=>{
      const listeners = new WeakMap();
      const original = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function(type, callback, options){
        if (typeof callback === 'function' && this instanceof HTMLElement &&
            /^(click|change|input|keydown|keyup|pointerdown|pointerup|wheel|contextmenu|dblclick)$/.test(type)) {
          const list = listeners.get(this) || [];
          list.push([type,Function.prototype.toString.call(callback).slice(0,470)]);
          listeners.set(this,list);
        }
        return original.call(this,type,callback,options);
      };
      window.auditListeners = listeners;
    });
    await page.route(url,async route=>{
      const res = await route.fetch();
      const original = 'histCommit();apexSessionSetup();apexWelcome();';
      const html = await res.text();
      assert(html.includes(original));
      await route.fulfill({response:res,body:html.replace(original,original+
        'window.auditRuntime={WIRE19,wireSignals,wireKinds,presetSnapshot,wireRead,STATE,engineDriveLoad,labourTarget,environmentParams,ensureAudio,EB7,getMaster:()=>MASTER};')});
    });
    await page.goto(url);
    data.registry = await page.evaluate(()=>{
      const {WIRE19,wireSignals,wireKinds,presetSnapshot} = auditRuntime;
      const {fields,types,make,ports} = ApexStudioModel;
      const initial = presetSnapshot();
      return {
        controls:Object.fromEntries([...WIRE19.controls].map(([k,{name,unit,target,limits}])=>[k,{name,unit,target,limits}])),
        signals:Object.fromEntries(wireSignals), kinds:Object.fromEntries(wireKinds), settings:initial.settings,
        analysis:initial.analysis, vehicle:initial.vehicle, fields,
        types:Object.fromEntries(Object.keys(types).map(k=>[k,{...types[k],defaults:make('e3-test',k).params,ports:ports(k)}]))
      };
    });

    async function collect(scope){
      return scope.locator('input, select, textarea, button, canvas, [role="button"], details>summary').evaluateAll(items=>items.map(el=>{
        const text = x=>(x?.textContent||'').trim().replace(/\s+/g,' ');
        const brief = value => (value||'').length<=115 ? (value||'') : '';
        const ancestor = el.closest('section,fieldset,details,dialog,[role="dialog"]');
        const label = el.labels?.[0]?.cloneNode(true);
        label?.querySelectorAll('input,select,textarea,button,output').forEach(control=>control.remove());
        const closestID = el.parentElement?.closest('[id]')?.id||'';
        const handlers = [...(window.auditListeners?.get(el)||[])];
        for(const event of ['click','change','input','keydown','keyup','pointerdown','pointerup','wheel','contextmenu','dblclick']){
          if(el['on'+event])handlers.push([event,String(el['on'+event]).slice(0,470)]);
        }
        return {id:el.id,type:el.type||el.tagName,tag:el.tagName,
          name:el.getAttribute('aria-label')||brief(text(label))||brief(el.title)||brief(text(el)),
          value:el.type==='checkbox'?el.checked:el.type==='file'?null:el.value,
          initialAttribute:el.getAttribute('value'), min:el.min,max:el.max,step:el.step,
          options:el.options?[...el.options].map(o=>({value:o.value,label:o.textContent})):null,
          disabled:!!el.disabled,
          shown:el.checkVisibility()&&!el.closest('[inert]'),
          section:brief(text(ancestor?.querySelector('h2,h3,summary,legend')))||ancestor?.id||closestID,
          parent:closestID, handlers, dataset:{...el.dataset}};
      }));
    }
    async function snapshot(label,scope=page,which='host'){
      const items = await collect(scope);
      for(const item of items) {
        if (!item.id) {
          if (!item.name || item.shown===false || item.tag==='CANVAS') continue;
          const key = item.type+'|'+item.parent+'|'+item.name;
          if(!data.actions[key])data.actions[key]={...item,states:[]};
          data.actions[key].states.push(label);
          continue;
        }
        const bucket = data[which];
        if(!bucket[item.id])bucket[item.id]={...item,observedIn:label,states:[],visible:[],enabled:[],observations:[]};
        const row=bucket[item.id];
        row.states.push(label);
        if(item.shown)row.visible.push(label);
        if(!item.disabled)row.enabled.push(label);
        if(!Object.is(item.value,row.value))row.observations.push({state:label,value:item.value});
      }
      data.visits.push({label,document:which,controls:items.length,countWithID:items.filter(i=>i.id).length,cssVisible:items.filter(i=>i.shown).length});
      fs.writeFileSync(output,JSON.stringify(data));
    }
    await snapshot('startup');
    await page.locator('#studioWelcome').click();
    for (const view of ['Gallery','Patch Studio','Acoustic Lab','Performance']) {
      const button = page.getByRole('button',{name:view,exact:true});
      await button.click({force:true});
      await snapshot(view);
    }
    const cockpit=page.locator('#wire19Panel').getByRole('button',{name:'Cockpit',exact:true});
    await cockpit.click({force:true});
    await page.goto(url);
    await page.locator('#exploreApex').click();
    await page.evaluate(()=>auditRuntime.ensureAudio());
    await page.evaluate(()=>{
      for(const details of document.querySelectorAll('#v12Workspace details'))details.open = true;
    });
    for (const mode of ['vehicle','sound']){
      const tab = page.locator('#v12Tabs [data-tab="'+mode+'"]');
      if (await tab.count() && await tab.isVisible()) await tab.click();
      await snapshot('advanced-'+mode);
    }
    await page.locator('#v12Tabs [data-tab=vehicle]').click({force:true});
    const enter = page.locator('#v15Open');
    if (await enter.isVisible()) await enter.click({force:true});
    const frame = page.frameLocator('#v15Panel iframe');
    await snapshot('r4-embedded',frame,'r4');
    if (await enter.isVisible()) await enter.click({force:true});
    await page.locator('#v12Tabs [data-tab=sound]').click({force:true});
    await page.evaluate(()=>{
      for (const [key,value] of [['eb7Scale','rast'],['eb7RootMode','fixed'],['eb7Tonic','220'],['eb7Timbre','sine'],['eb7Play','chord']]) {
        const field = document.getElementById(key);
        field.value=value;
        field.dispatchEvent(new Event('change',{bubbles:true}));
      }
      const on = document.getElementById('eb7On');
      on.checked=true;
      on.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await page.waitForFunction(()=>auditRuntime.EB7.active && auditRuntime.EB7.root===220);
    const modeBaseline = await page.evaluate(()=>({
      root:auditRuntime.EB7.root,
      cents:Array.from({length:4},(_,i)=>+document.getElementById('eb7Cents'+i).value),
      targets:auditRuntime.EB7.v.slice(0,4).map(v=>v.target)
    }));
    const changeSecond = await page.evaluate(()=>{
      const e=document.getElementById('eb7Cents1');
      e.value='137';
      e.dispatchEvent(new Event('change',{bubbles:true}));
      return +e.value;
    });
    await page.waitForFunction(()=>Math.abs(auditRuntime.EB7.v[1].target-220*2**(137/1200))<1e-9);
    data.checks.maqam = {profile:'Rast, fixed 220 Hz, chord, sine, cold engine',modeBaseline, changeSecond,
      changedTarget:await page.evaluate(()=>auditRuntime.EB7.v[1].target)};
    await snapshot('maqam-active');
    data.checks.manualControls = await page.evaluate(()=>{
      const {wireRead,presetSnapshot} = auditRuntime;
      const ids = ['vol','ebLevel','eb7Primary','rbLevel','rbResonance','rbImprint','cabinMix','labourDrive','eb8Scale'];
      const before = Object.fromEntries(ids.map(id=>[id,{dom:document.getElementById(id)?.value,wireValue:wireRead(id),saved:presetSnapshot().settings[id]}]));
      const previous = document.getElementById('vol').value;
      const slider = document.getElementById('vol');
      slider.value = '.40';
      slider.dispatchEvent(new Event('input',{bubbles:true}));
      const changed = [wireRead('vol'),presetSnapshot().settings.vol];
      slider.value = previous;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
      return {before,afterVolumeInput:changed,restored:wireRead('vol')};
    });
    await page.waitForTimeout(150);
    data.checks.masterAudioTarget = await page.evaluate(async ()=>{
      const master = auditRuntime.getMaster();
      if (!master) return {skipped:'Audio context has no master'};
      const property = master.gain;
      let target;
      const original = property.setTargetAtTime;
      property.setTargetAtTime = function(value,time,tau){
        target = {value,timeConstantSeconds:tau};
        return original.call(this,value,time,tau);
      };
      const slider = document.getElementById('vol');
      const saved = slider.value;
      slider.value = '0.4';
      slider.dispatchEvent(new Event('input',{bubbles:true}));
      const observed = {...target};
      slider.value = saved;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
      property.setTargetAtTime=original;
      return {input:0.4,...observed};
    });
    assert.equal(data.checks.manualControls.afterVolumeInput[0], .4);
    assert.equal(data.checks.masterAudioTarget.value, .26);
    fs.writeFileSync(output, JSON.stringify(data));
    assert.deepEqual(data.errors, []);
    console.log(JSON.stringify({visits:data.visits,host:Object.keys(data.host).length,r4:Object.keys(data.r4).length,checks:data.checks}));
  } finally {
    await browser.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1});
