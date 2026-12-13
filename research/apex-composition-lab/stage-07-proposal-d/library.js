// Proposal D · asset fixtures. Nothing here opens user files or decodes audio.
(() => {
  const count=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const rail=['electrical_hum_primary.wav',
    'electrical_hum_clean.wav',
    'electrical_hum_alternate.wav',
    '011_door_shut_impact_candidate.wav',
    '013_hiss_A_soft_release_natural.wav',
    '013_hiss_A_soft_release_focused.wav',
    '020_hiss_B_strong_release_natural.wav',
    '020_hiss_B_strong_release_focused.wav',
    '009_isolated_click.wav',
    '035_gear_stop_clunk_candidate.wav',
    '029_gear_impact_candidate.wav',
    '061_bogie_suspension_impact_candidate.wav',
    '003_low_mechanical_click.wav',
    '004_metallic_chatter_a.wav',
    '060_bogie_joint_rattle_candidate.wav',
    'bogie_steady_tonal_roll_loop.wav',
    'metro_rolling_tonal_texture_loop.wav',
    'bogie_repeating_rolling_impulses_loop.wav',
    'bogie_rolling_harmonic_layer_loop.wav',
    'metro_rolling_traction_texture_loop.wav',...[125,175,225,275].flatMap(f=>['acceleration','deceleration'].map(d=>'ET2M_'+f+'Hz_'+d+'_order_stabilized.wav'))];
  const dg=['engine.json','stationary/manifest.json','stationary/table01.wav','stationary/table02.wav',
    ...count(20,i=>['','hybrid/h3/','hybrid/h4/'].flatMap(mode=>['reference','coherent'].map(t=>mode+t+'/A'+String(i+1).padStart(2,'0')+'.wav'))).flat()];
  const rows=[];
  const add=(group,id,name,files,detail,action='Replace')=>{
    rows.push({group,id,name,files:Array.isArray(files)?files:[files],detail,action});
  };
  add('Engine','engine','Base engine','base.wav','Required to start. Original WAV, 92.107 s ±0.25 s. Also accepts Audacity_RPMs_01_original.wav. The key, crank and shutdown regions share this recording.');
  for(const [x,t] of [[1.5,51.189],[2,120.218],[2.5,30.713]])add('Engine','x'+x,'Extended RPM ×'+x,'rpm-x'+x.toFixed(1).replace('.','p')+'.wav','WAV · '+t+' s ±0.35 s and plateau harmonic check. Also accepts sped_up_x'+x+'.wav. Available for speed-dependent blends.');
  add('Engine','shift','Gear mechanics','shift.wav','Auxiliary shift events · gear_shift_knob_sounds.wav also accepted.');
  add('Engine','coasting','Interior coast','coasting-loop.wav','Road texture · prepared loop or coasting_engine.mp3 with local crossfade.');
  add('Manuals','left','Left manual','source.mp3','Bayan source · audio file or bayan_test_48khz_256kbps.mp3.');
  add('Manuals','right','Right manual',['instrument.json',...count(60,i=>['loop','purified'].map(kind=>kind+'/'+(i+36)+'.wav')).flat()],'One instrument.json with 1–128 pitches. Each needs a selected loop and purified sample. Verified pitch within 80 cents.','Choose folder');
  add('Scores','midi','Score / field','default.mid','Master scan recognizes MIDI, RMI and KAR. Choose audio to analyze or an exported .apexfield individually. Loading a score does not start playback.','Choose source');
  add('Manifest','manifest','ElectroBayan index','library.json','Optional schema_version 1 · paths relative to this manifest. Without it, use exact filenames or one unambiguous MIDI. Duplicate names need a manifest.','Rescan folder');
  add('Mechanisms','dg','DG R4 · Full',dg,'930–10,000 RPM. At least 20 anchors, coherent/reference and H3/H4 pairs. Stationary schema 1, 38 cycles, two or more tables and matching source hash.','Choose folder');
  add('Mechanisms','rail','Rail R2',rail,'Needs hum, door, soft and strong release, steady and rolling loops, and eight traction files. Optional layers may be absent. Native and discovery folders excluded.','Choose folder');
  for(const [id,n,root] of [['TITAN Church Bells',24,48],['Bayan Titan',23,12],['Original Bayan',21,36],['Rail recordings',28,40],['Left-hand Bayan',32,36],['Right-hand Bayan',48,48],['future',48,44],['custom',12,60]]){
    add('Studio banks',id,id==='future'?'Resonant Glass · Bowed Array':id==='custom'?'Custom bank':id,
      count(n,i=>(id==='TITAN Church Bells'?(i%2?'TITAN':'NATIVE')+' · ':'')+id+'_take_'+String(i+1).padStart(2,'0')+'_'+(i===0?'recorded_at_original_pitch_untrimmed_reference_microphone_position_A_long_decay_':'')+(root+i)+'.wav'),
      (id==='future'?'Future fixture. ':'')+'Studio metadata · reopen files under the same bank name to relink. 48 distinct files per bank. MIDI root 0–127.','Choose folder');
    rows.at(-1).root=root;
  }
  add('Presets','preset','Global preset','Performance.json','D study snapshot of Master and Primary Bayan only. A production global preset can include analysis settings and references. Load recordings separately.','Load preset');
  const byID=id=>rows.find(r=>r.id===id);
  const extended=['x1.5','x2','x2.5'];
  const aliases={presetOpen:'preset',sharedMIDI:'midi',sharedRecording:'midi',
    'assign-midi-root':'Bayan Titan','unload-bank':'Bayan Titan','forget-bank':'Bayan Titan','audition-sample':'Bayan Titan',
    'DG group, v15Link':'dg',sourceFile:'engine',highFile:'x1.5',knobFile:'shift',coastFile:'coasting',ebFile:'left',rbFolder:'right',eb9File:'midi',presetFile:'preset',soundPreset:'preset',presetSave:'preset',studioBankName:'custom',studioBankFiles:'custom',soundBundled:'engine',extended:'x1.5',loadHigh:'x1.5',loadKnob:'shift',r16OpenBank:'rail',r16File:'rail',v17_dg:'dg',v17_rail:'rail'};
  let lastPreview=-Infinity;
  function previewRoot(root){
    if(performance.now()-lastPreview<360)return;
    sound(true);lastPreview=performance.now();
    const tone=audioD.createOscillator(),level=audioD.createGain(),t=audioD.currentTime;
    tone.frequency.value=440*2**((root-69)/12);
    level.gain.setValueAtTime(0,t).linearRampToValueAtTime(S.master*.00035,t+.015).linearRampToValueAtTime(0,t+.30);
    tone.connect(level);level.connect(panD);
    tone.onended=()=>{tone.disconnect();level.disconnect()};
    tone.start(t);tone.stop(t+.31);
  }
  function state(){
    if(S.assets?.session===S.session)return S.assets;
    const loaded={};
    const seeds={A:['engine'],B:['engine','coasting','left','right','midi','shift','manifest','Left-hand Bayan','Right-hand Bayan','Bayan Titan'],D:['left','shift']};
    for(const r of rows)if(r.id!=='custom'&&((seeds[S.session]?.includes(r.id)??(r.id!=='future'||S.session==='E'))||r.id==='preset'))loaded[r.id]=r.files[0];
    const errors=S.session==='D'?{engine:'Missing required base.wav',manifest:'Invalid library.json · unsupported schema',right:'Missing purified/65.wav',left:'Bad replacement · prior file retained',rail:'Missing traction pair · 125 Hz'}:{};
    return S.assets={session:S.session,loaded,errors,roots:{},unloaded:{},message:S.session==='D'?'Partial recognition · failed replacement retained left manual.':'Fixture library · no private recordings.'};
  }
  window.bankReady=id=>{const a=state();return !!(Object.hasOwn(a.loaded,id)&&a.loaded[id])||!!(a.customName===id&&a.loaded.custom)};
  let selected='engine',group='',filter='',search='',fileSearch='',session='',scan=null,position=0;
  window.openBank=id=>{
    group=filter=search=fileSearch='';position=0;
    selected=aliases[id]||(byID(id)?id:'engine');
    session=S.session;go('library');
    const item=document.querySelector('.libRows .on');item?.scrollIntoView({block:'nearest'});item?.focus({preventScroll:true});
  };
  window.libraryBusy=()=>scan?.state===S.assets && !!scan;
  const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  window.library=el=>{
    if(session!==S.session){session=S.session;selected='engine';position=0;filter=search=fileSearch=group=''}
    const a=state(),busy=libraryBusy(),locked=busy||S.running;
    const q=sel=>el.querySelector(sel);
    const btn=(id,label,disabled=locked,cls='')=>`<button id="${id}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`;
    const bind=(id,fn)=>{const b=q('#'+id);if(b)b.onclick=fn};
    const load=(b,message)=>{
      if(S.running||libraryBusy())return;
      b.message=message;
      const ready=!!b.loaded.engine&&!b.trim;
      change({assets:b,ready});
      if(q('.libD'))library(el);
    };
    const install=(b,id,file=byID(id).files[0])=>{
      b.loaded[id]=file;delete b.errors[id];delete b.unloaded[id];if(id==='engine')b.trim=false;
    };
    const restore=(ids,message)=>{
      const b=structuredClone(a);
      ids.forEach(id=>install(b,id));load(b,message);
    };
    const render=()=>{position=q('.libRows')?.scrollTop||0;library(el)};
    const row=byID(selected);
    const problem=r=>a.errors[r.id]||(!a.loaded[r.id]&&r.id==='engine');
    const included=rows.filter(r=>r.id!=='future'||S.session==='E');
    const loaded=included.filter(r=>a.loaded[r.id]);
    const issues=included.filter(problem);
    const status=r=>problem(r)?(a.loaded[r.id]?'Retained':'Check'):a.loaded[r.id]?(r.id==='engine'&&S.running?'Running':'Loaded'):a.unloaded[r.id]?'Relink':'Optional';
    el.innerHTML=`<section class="libD">
      <div class="row libBar">
        <strong>Sound Library</strong>
        <select id="libCase" aria-label="Fixture master folder" ${locked?'disabled':''}><option>Complete folder</option><option>Partial folder</option><option>Invalid manifest</option><option>Empty session</option></select>
        ${btn('libScan','Scan master folder',locked,'primary')}
        ${btn('libMore','Extended WAVs')}
        ${btn('libPreset','Presets',false)}
        <span class="libFlex"></span><small>SIMULATED FILES</small>
      </div>
      <div class="row libStatus"><strong>${S.running?'Engine running':S.ready?'Engine ready':'Start blocked'}</strong>
        <span role="status" class="libFlex">${busy?'Scanning · validating manifests and decoding recordings…':S.running?'Stop before replacing assets. Fixture names identify assignments only.':escape(a.message)}</span>
        ${issues.length?btn('libRepair','Repair '+issues.length+' issue'+(issues.length===1?'':'s')):''}
        ${btn('libPower',S.running?'Stop engine':'Start engine',busy||!S.ready,'primary')}
      </div>
      <div class="libBody">
        <div class="libGroups"><small>SOURCES</small>
        ${['',...new Set(included.map(r=>r.group))].map(g=>`<button class="${g===group?'on':''}" data-group="${g}">${g||'All roles'} <span>${included.filter(r=>!g||r.group===g).length}</span></button>`).join('')}
        <p>${loaded.reduce((t,r)=>t+r.files.length,0)} fixture files<br>${loaded.length} roles assigned</p>
        <p>Generated banks<br>Workshop<br>Foundry pipes<br>Atelier reeds</p>
        <button id="libStudio">Studio →</button></div>
        <div class="libMain"><div class="row">
          <input type="search" id="libFind" placeholder="Find role or filename" aria-label="Find role or filename" value="${escape(search)}">
          <select id="libFilter" aria-label="Asset status">${['All states','Loaded','Needs attention','Unassigned'].map((l,i)=>`<option value="${i||''}" ${String(i||'')===filter?'selected':''}>${l}</option>`).join('')}</select>
        </div><div class="libRows"></div></div>
        <aside class="libInspector"></aside>
      </div>
      <div class="libFoot">ASSIGNMENTS ONLY  ·  Preview audio uses tones. No recordings are played.  ·  ${S.running?'Engine assigned to '+escape(a.loaded.engine):'Engine stopped'}  ·  Active instrument ${escape(S.active)}</div>
    </section>`;
    function list(){
      const filtered=included.filter(r=>(!group||group===r.group)&&(!filter||[null,a.loaded[r.id],problem(r),!a.loaded[r.id]][filter])&&[r.name,r.id,r.id==='custom'?a.customName:'',a.loaded[r.id],r.detail,...r.files].join(' ').toLowerCase().includes(search.toLowerCase()));
      q('.libRows').innerHTML=filtered.map(r=>`<button data-asset="${r.id}" class="${r.id===selected?'on':''}">
      <span>${r.id==='custom'&&a.customName?'Bank · '+escape(a.customName):r.name}<small>${escape(a.loaded[r.id]||'Expected · '+r.files[0])}</small></span><small>${r.files.length>1?r.files.length+' files':''}</small>
      <span class="${problem(r)?'libError':a.loaded[r.id]?'libGood':''}">${status(r)}</span></button>`).join('')||'<p>No matching roles. Clear search or change filter.</p>';
      q('.libRows').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=b.dataset.asset;fileSearch='';render();q('.libRows .on')?.focus({preventScroll:true})});
    }
    list();q('.libRows').scrollTop=position;
    q('#libFind').oninput=e=>{search=e.target.value;list()};
    q('#libFilter').onchange=e=>{filter=e.target.value;list()};
    el.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{
      group=b.dataset.group;filter=search=fileSearch='';selected=included.find(r=>!group||r.group===group).id;position=0;library(el);
    });
    bind('libStudio',()=>go('studio'));
    bind('libPreset',()=>openBank('preset'));
    bind('libPower',()=>{toggleEngine();if(q('.libD'))render()});
    bind('libMore',()=>restore(extended,'Three shifted WAVs decoded · simulated harmonic check.'));
    bind('libRepair',()=>{group=search=filter=fileSearch='';position=0;selected='engine';restore(issues.map(r=>r.id),'Recovered flagged roles from known-good fixtures.')});
    bind('libScan',()=>{
      const index=q('#libCase').selectedIndex;
      const b=structuredClone(a);
      if(index===3){
        delete b.customName;b.loaded={preset:a.loaded.preset||'Performance.json'};b.errors={};b.unloaded={};b.roots={};b.trim=false;
        load(b,'No library selected · scan a master folder or try bundled WAV.');return;
      }
      const job=scan={state:a};
      render();
      setTimeout(()=>{
        if(job!==scan)return;
        scan=null;
        if(S.assets!==a||S.running){if(q('.libD'))render();return}
        for(const r of included){
          if(r.root||r.id==='preset')continue;
          if(index===2&&r.id!=='rail'&&r.id!=='dg')continue;
          if(index===1&&!['engine','manifest','left'].includes(r.id))continue;
          install(b,r.id);
        }
        if(index===2)b.errors.manifest='Invalid schema · ElectroBayan skipped';
        if(index===1)b.errors.coasting='Missing referenced coast.wav';
        load(b,['Master decoded · Studio sample banks load separately.','Partial recognition · unselected assignments retained.','Invalid library.json · DG and rail loaded independently.'][index]);
      },1050);
    });
    const id=row.id,assignment=a.loaded[id],pres=id==='preset',isBank=!!row.root;
    const failure=id==='manifest'?'Unsupported library.json schema':id==='dg'?'Stationary manifest hash mismatch':id==='rail'?'Missing acceleration file':id==='right'?'Missing purified note':pres?'Unknown preset schema':'Could not decode replacement';
    q('.libInspector').innerHTML=`
      <small>ROLE INSPECTOR · ${row.group.toUpperCase()}</small><h2>${row.name}</h2>
      <p>${row.detail}</p>
      ${a.errors[id]?`<p class="libError">${a.errors[id]}</p>`:''}
      <p class="libPath">${pres?'Current · '+escape(S.preset):assignment?'Assigned · '+escape(assignment):a.unloaded[id]?'Unloaded · root metadata retained':'Unassigned · expects '+escape(row.files[0])}</p>
      ${id==='custom'?`<label>Bank name <input id="libName" maxlength="64" value="${escape(a.customName||'Local')}"></label><p><small>One custom slot in D. Choosing a new name replaces this slot.</small></p>`:''}
      ${pres?`<select id="libChoose" aria-label="Preset"><option>Performance</option><option>Reed study</option>${a.saved?'<option>Session snapshot</option>':''}</select>`:''}
      ${id==='midi'?'<select id="libSource" aria-label="Score source"><option>default.mid</option><option>recording.flac</option><option>recovered.apexfield</option></select>':''}
      <div class="row">
        ${btn('libReplace',row.action,locked,'primary')}
        ${btn('libBad','Test failure')}
        ${id==='engine'?btn('libFallback','Try bundled WAV',locked||!!assignment)+btn('libTrim',a.trim?'Restore trims':'Test bad trims',locked||!assignment):''}
        ${pres?btn('libSave','Save snapshot'):''}
        ${isBank?btn('libFiles','Choose files')+btn('libUnload','Unload bank',locked||!assignment)+btn('libForget','Forget bank',locked||(!assignment&&!a.unloaded[id])):''}
      </div>
      <p><small>${pres?'Snapshot lasts until session reset.':isBank?'Folder and files use the same named fixture.':id==='engine'?'Proposed safeguard · a failed replacement keeps the last good WAV.':'Replaces this role with a known-good fixture.'}</small></p>
      ${row.files.length>1?`<h3>${assignment?'Assigned':'Expected'} files · ${row.files.length}</h3>
        ${isBank?'<small>♪ plays a 300 ms synthetic root, independent of Sound.</small>':''}<input id="libFileSearch" type="search" placeholder="Filter files" aria-label="Filter files" value="${escape(fileSearch)}">
        <div class="libFiles"></div>`:''}`;
    function replace(){
      const b=structuredClone(a);
      if(pres){
        const preset=q('#libChoose').value;
        const values=[{master:70,bayan:S.session==='A'?0:35},{master:46,bayan:74},a.saved][q('#libChoose').selectedIndex];
        install(b,id,preset+'.json');b.message='Preset applied · master and Bayan only.';
        change({...values,preset,assets:b});render();return;
      }
      if(id==='custom'){
        const name=q('#libName').value.trim();
        if(!name||byID(name)||['Workshop','Foundry pipes','Atelier reeds'].includes(name))return toast('Use a unique bank name.');
        if(b.customName!==name)delete b.roots.custom;
        b.customName=name;
      }
      const file=id==='midi'?q('#libSource').value:assignment&&row.files.length===1&&id!=='manifest'?'alternate/'+row.files[0]:row.files[0];
      install(b,id,file);load(b,(id==='custom'?b.customName:row.name)+' · validated fixture assigned.');
    }
    bind('libReplace',replace);
    bind('libFiles',replace);
    bind('libSave',()=>{
      const b=structuredClone(a);b.saved={master:S.master,bayan:S.bayan};
      load(b,'Snapshot saved in memory. Choose Session snapshot to load.');
    });
    bind('libBad',()=>{
      const b=structuredClone(a);b.errors[id]=failure+(assignment?' · previous assignment retained':'');
      load(b,b.errors[id]);
    });
    bind('libFallback',()=>{
      const b=structuredClone(a);install(b,id,'Audacity_RPMs_01_original.wav');load(b,'Bundled fallback succeeded · simulated.');
    });
    bind('libTrim',()=>{
      const b=structuredClone(a);b.trim=!a.trim;
      if(b.trim)b.errors.engine='Startup trims exceed recording duration';else delete b.errors.engine;
      load(b,b.trim?'Start blocked · restore startup trims.':'Startup trims restored.');
    });
    for(const mode of ['Unload','Forget'])bind('lib'+mode,()=>{
      const b=structuredClone(a);delete b.loaded[id];delete b.errors[id];
      if(mode==='Forget'){delete b.roots[id];delete b.unloaded[id];if(id==='custom')delete b.customName}else b.unloaded[id]=true;
      load(b,mode==='Forget'?'Bank metadata removed.':'Bank unloaded · metadata retained.');
    });
    if(row.files.length>1){
      function files(){
        q('.libFiles').innerHTML=row.files.map((file,i)=>!file.toLowerCase().includes(fileSearch.toLowerCase())?'':`<div>${escape(file)}
        ${isBank?`<input type="number" aria-label="MIDI root for ${escape(file)}" required data-index="${i}" value="${a.roots[id]?.[i]??row.root+i}" min="0" max="127" step="1" ${locked||!assignment?'disabled':''}><button data-play="${i}" aria-label="Audition synthetic ${escape(file)}" ${locked||!assignment?'disabled':''}>♪</button>` :''}</div>`).join('')||'<p>No matching files</p>';
        q('.libFiles').querySelectorAll('[data-play]').forEach(button=>button.onclick=()=>{
          const i=+button.dataset.play;previewRoot(a.roots[id]?.[i]??row.root+i);
        });
        q('.libFiles').onchange=e=>{
          const input=e.target;if(!input.checkValidity()||!input.value){input.reportValidity();return}
          const scroll=q('.libInspector').scrollTop;
          const b=structuredClone(a);(b.roots[id]??={})[input.dataset.index]=+input.value;
          load(b,'MIDI root saved for this sample.');
          q('.libInspector').scrollTop=scroll;
        };
      }
      q('#libFileSearch').oninput=e=>{fileSearch=e.target.value;files()};files();
    }
  };
})();
