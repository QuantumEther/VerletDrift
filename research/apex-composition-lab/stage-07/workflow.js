(() => {
  'use strict';
  const key='apex.phase4.workflow.v1';
  const placements=['Undecided','Always visible on Main','Contextually visible','Mixer','Graph inspector',
    'Instrument-specific','Advanced','Hidden','Candidate for retirement'];
  const make=(tag,body='')=>Object.assign(document.createElement(tag),{textContent:body});
  const button=(label,action)=>Object.assign(make('button',label),{type:'button',onclick:action});
  const clean=()=>({uses:{},views:{},viewMs:{},pairs:{},searches:0,locations:0,locateMs:0,undo:0,outsideMs:0});
  function dict(input,max){
    if(!input||typeof input!=='object'||Array.isArray(input))return {};
    return Object.fromEntries(Object.entries(input).filter(([id,count])=>
      /^[A-Za-z0-9_.:>/ -]{1,180}$/.test(id)&&Number.isFinite(count)&&count>=0).slice(0,max));
  }
  function read(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data?.version!==1)return {usage:clean(),decisions:{},excluded:[]};
      const usage=clean();
      for(const id in usage)if(typeof usage[id]==='number'){
        const incoming=data.usage?.[id];
        if(Number.isFinite(incoming)&&incoming>=0)usage[id]=incoming;
      }else usage[id]=dict(data.usage?.[id],500);
      const decisions=Object.fromEntries(Object.entries(data.decisions??{}).filter(([id,p])=>
        id.length<=100&&placements.includes(p)).slice(0,1000));
      return {usage,decisions,excluded:Array.isArray(data.excluded)?data.excluded.filter(x=>typeof x==='string').slice(0,500):[]};
    }catch{return {usage:clean(),decisions:{},excluded:[]};}
  }
  function install(mount){
    if(!mount)return;
    const data=read();
    let active=false,interval=null,previous='',last=performance.now(),latest=null;
    let lastCommit=0,panelVisible=false;
    const dialog=make('dialog');
    dialog.className='phase4-workflow';
    dialog.setAttribute('aria-label','Local workflow and control preferences');
    const status=make('p');
    status.setAttribute('role','status');
    const watch=button('Start local tracking',()=>toggle(!active));
    const rows=make('div');
    const usage=make('pre');
    const search=Object.assign(make('input'),{type:'search',placeholder:'Find parameter',ariaLabel:'Find parameter'});
    const filter=make('select');
    filter.setAttribute('aria-label','Placement filter');
    for(const p of ['All placements',...placements])filter.add(new Option(p,p));
    const write=()=>{
      try{localStorage.setItem(key,JSON.stringify({version:1,...data}));}
      catch{status.textContent='Browser storage unavailable. Export to keep a copy.';}
    };
    const registry=()=>window.ApexApplication?.parameters.list()??[];
    const known=new Set();
    function bump(target,id,max=500){
      if(Object.hasOwn(target,id))target[id]++;
      else if(Object.keys(target).length<max)Object.defineProperty(target,id,{value:1,writable:true,enumerable:true,configurable:true});
    }
    const trackChange=event=>{
      if(!active||!event.isTrusted||document.hidden)return;
      const id=event.target.id;
      if(!known.has(id)||data.excluded.includes(id))return;
      bump(data.usage.uses,id);
      const now=performance.now();
      if(latest&&latest.id!==id&&now-latest.at<=10000){
        const pair=[latest.id,id].sort().join(' > ');
        bump(data.usage.pairs,pair,128);
      }
      latest={id,at:now};
    };
    const onFinder=event=>{
      if(!active)return;
      const {action,elapsedMs}=event.detail??{};
      if(action==='open')data.usage.searches++;
      if(action==='locate'){
        data.usage.locations++;
        if(Number.isFinite(elapsedMs))data.usage.locateMs+=Math.min(300000,Math.max(0,elapsedMs));
      }
    };
    const onUndo=event=>{
      if(active&&event.isTrusted&&event.target.closest('#undoBtn,#wireToolbarUndo'))data.usage.undo++;
    };
    function sample(){
      const now=performance.now();
      const view=window.ApexApplication?.navigation.current()??'unknown';
      if(!document.hidden){
        const intervalMs=Math.min(1500,now-last);
        data.usage.viewMs[view]=(data.usage.viewMs[view]??0)+intervalMs;
        if(view!=='cockpit')data.usage.outsideMs+=intervalMs;
        if(view!==previous)bump(data.usage.views,view,12);
      }
      last=now;
      previous=view;
      if(now-lastCommit>=30000){write();lastCommit=now;}
      if(panelVisible)renderUsage();
    }
    function toggle(enabled){
      if(enabled===active)return;
      active=enabled;
      if(active){
        known.clear();
        for(const row of registry())known.add(row.id);
        last=performance.now();
        previous='';
        interval=setInterval(sample,1000);
        document.addEventListener('change',trackChange);
        document.addEventListener('apex:finder',onFinder);
        document.addEventListener('click',onUndo);
      }else{
        clearInterval(interval);
        latest=null;
        document.removeEventListener('change',trackChange);
        document.removeEventListener('apex:finder',onFinder);
        document.removeEventListener('click',onUndo);
        write();
      }
      watch.textContent=active?'Pause local tracking':'Start local tracking';
      status.textContent=active?'Tracking on this tab. Only IDs, counts and durations are retained.':'Tracking paused.';
    }
    function renderUsage(){
      const ranked=Object.entries(data.usage.uses).sort((a,b)=>b[1]-a[1]).slice(0,8);
      usage.textContent=JSON.stringify({suggestedMainIds:ranked.slice(0,4).map(([id])=>id),
        suggestedMixerIds:ranked.slice(4).map(([id])=>id),
        workspaceVisits:data.usage.views,timeAwayFromCockpitMs:Math.round(data.usage.outsideMs),
        finderOpens:data.usage.searches,locates:data.usage.locations,
        meanLocateMs:data.usage.locations?Math.round(data.usage.locateMs/data.usage.locations):null,
        undoButtonClicks:data.usage.undo,commonPairs:Object.entries(data.usage.pairs).sort((a,b)=>b[1]-a[1]).slice(0,4)},null,2);
    }
    function render(){
      const list=registry();
      const query=search.value.trim().toLowerCase();
      const filtered=list.filter(row=>(row.name+' '+row.id+' '+row.category).toLowerCase().includes(query)&&
        (filter.value==='All placements'||(data.decisions[row.id]??placements[0])===filter.value));
      rows.replaceChildren(make('p',Object.values(data.decisions).filter(p=>p!==placements[0]).length+
        ' decided · '+filtered.length+' matches · showing at most 60'));
      for(const row of filtered.slice(0,60)){
        const line=make('div'),label=make('span',row.name+' · '+row.id);
        const choice=make('select');
        choice.setAttribute('aria-label','Placement for '+row.name);
        for(const p of placements)choice.add(new Option(p,p));
        choice.value=data.decisions[row.id]??placements[0];
        choice.onchange=()=>{data.decisions[row.id]=choice.value;write();render();};
        const exclude=Object.assign(make('input'),{type:'checkbox',checked:data.excluded.includes(row.id)});
        const exclusion=make('label','Exclude from usage ');
        exclude.onchange=()=>{
          data.excluded=data.excluded.filter(id=>id!==row.id);
          if(exclude.checked){
            data.excluded.push(row.id);
            delete data.usage.uses[row.id];
            for(const pair of Object.keys(data.usage.pairs))if(pair.split(' > ').includes(row.id))delete data.usage.pairs[pair];
          }
          write();renderUsage();
        };
        exclusion.append(exclude);
        line.append(label,choice,exclusion);
        rows.append(line);
      }
      renderUsage();
    }
    function download(){
      const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,...data},null,2)],{type:'application/json'}));
      const anchor=Object.assign(make('a'),{href:url,download:'apex-workflow-preferences.json'});
      anchor.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    const trigger=button('Workflow',()=>{render();dialog.showModal();panelVisible=true;});
    trigger.id='phase4Workflow';
    mount.after(trigger);
    search.oninput=render;
    filter.onchange=render;
    dialog.onclose=()=>{panelVisible=false;trigger.focus({preventScroll:true});};
    dialog.append(make('h2','Local workflow and placement questionnaire'),
      make('p','Tracking is off when a page opens. Suggestions are ranked by local usage. Your choices do not move any controls.'),
      watch,button('Reset usage',()=>{data.usage=clean();latest=null;write();renderUsage();}),
      button('Export JSON',download),button('Close',()=>dialog.close()),status,usage,search,filter,rows);
    document.body.append(dialog);
    window.addEventListener('pagehide',()=>{if(active)write();});
    if(new URLSearchParams(location.search).get('phase4')==='workflow'){
      document.getElementById('exploreApex')?.addEventListener('click',()=>trigger.click(),{once:true});
    }
  }
  window.ApexWorkflow={install};
})();
