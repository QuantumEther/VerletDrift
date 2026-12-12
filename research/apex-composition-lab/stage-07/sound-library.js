/* Stage 07 loading UI. Audio decoding and engine startup stay in their existing loaders. */
const assetNames={engine:'base.wav','x1.5':'rpm-x1p5.wav',x2:'rpm-x2p0.wav','x2.5':'rpm-x2p5.wav',
 shift:'shift.wav',left:'source.mp3',right:'instrument.json',coasting:'coasting-loop.wav',midi:'default.mid'};
let soundPanel,individualBusy=false,soundReturnFocus,soundRefreshTimer;
const soundActions=new Map();
async function readSoundManifest(file){
 try{return JSON.parse(await file.text());}
 catch(error){throw Error(v17Path(file)+': '+error.message);}
}
function soundPresetResult(message){
 const status=$('soundPresetStatus');
 if(status){status.textContent=message;status.hidden=false;}
}
function soundButton(label,action){
 const button=document.createElement('button');button.type='button';button.textContent=label;
 button.addEventListener('click',action);return button;
}
function engineLibraryBlock(){
 if(!raw)return 'Base engine WAV required. Choose the original 92.107-second recording.';
 const {keyOut,crankOut}=seqRead();
 if(!mono||Math.max(keyOut,crankOut)>mono.length/fs)return 'Startup trims extend past the loaded recording.';
 return '';
}
function refreshSoundLibrary(){
 if(!soundPanel?.open)return;
 const blocked=individualBusy?'Loading selected asset…':v17Block();
 const engine=engineLibraryBlock();
 $('soundReadiness').textContent=blocked||engine||'Engine ready to start. Other recordings are optional.';
 $('soundStart').disabled=!!(blocked||engine);
 $('soundFolder').disabled=!!blocked;
 $('soundBundled').disabled=!!blocked||!!raw;
 $('soundPreset').disabled=!!blocked;
 for(const action of soundActions.values())action.disabled=!!blocked;
}
function openSoundLibrary(){
 if(soundPanel.open)return true;
 soundReturnFocus=document.activeElement;
 soundPanel.showModal();
 soundRefreshTimer=setInterval(refreshSoundLibrary,150);
 refreshSoundLibrary();
 $('soundFolder').focus();
 return true;
}
function beginSoundScan(){
 for(const key of ['eb','dg','rail'])v17Asset(key,'missing','Not recognized in this selection');
 for(const role of LIB.roles)libRow(role,LIB.loaded[role]?'ready':'missing',LIB.loaded[role]?'Retained '+LIB.loaded[role]:'Not selected');
}
function identifySoundGroups(parts){
 for(const [key,files] of [['eb',parts.eb],['dg',parts.dg],['rail',parts.rail]]){
  if(files.length)v17Asset(key,'pending','Recognized · '+files.length+' files');
 }
}
function installSoundLibrary(){
 soundPanel=document.createElement('dialog');soundPanel.id='soundLibrary';soundPanel.setAttribute('aria-labelledby','soundLibraryTitle');
 soundPanel.innerHTML=`<header><h2 id="soundLibraryTitle">Sound Library</h2><button id="soundClose" type="button">Close</button></header>
 <p>Select the extracted master folder. APEX validates and decodes the recordings on this device.</p>
 <div class="sound-library-actions"><button id="soundFolder" type="button">Choose master folder</button><button id="soundPreset" type="button">Load preset</button></div>
 <p id="soundPresetStatus" role="status" hidden></p><section id="soundGroups" aria-label="Recognized libraries"></section>
 <h3>Individual assets</h3><section id="soundAssets"></section>
 <footer><p id="soundReadiness" role="status"></p><div class="sound-library-actions"><button id="soundStart" type="button">Start engine</button><button id="soundBundled" type="button">Try bundled engine WAV</button></div></footer>`;
 document.body.append(soundPanel);
 const style=document.createElement('style');
 style.textContent=`
 #soundLibrary{width:min(740px,calc(100% - 28px));max-height:90dvh;overflow:auto;box-sizing:border-box;background:#111821;color:#e4ebf4;border:1px solid #344559;border-radius:16px;padding:22px;font:14px system-ui;touch-action:auto}
 #soundLibrary::backdrop{background:#080c12bd}
 #soundLibrary header,.sound-library-actions,#soundLibrary [data-role],#soundLibrary .assetRow,.soundAssetExtra{display:flex;gap:12px;align-items:center}
 #soundLibrary header{justify-content:space-between}#soundLibrary h2{margin:0;font-size:24px}
 #soundLibrary h3{color:#ffac70;margin:18px 0 6px;font-size:14px}
 #soundLibrary p{margin:10px 0;color:#a8b8c9}
 #soundLibrary button{color:#edf4fc;background:#1a2633;border:1px solid #40556c;border-radius:7px;padding:7px 11px;cursor:pointer}
 #soundLibrary button:disabled{opacity:.45;cursor:default}#soundLibrary button:focus-visible{outline:2px solid #78cfef;outline-offset:3px}
 #soundLibrary #soundStart,#soundLibrary #soundFolder{background:#9a3e10;border-color:#f58241}
 #soundLibrary .assetRow,#soundLibrary [data-role],.soundAssetExtra{display:grid;grid-template-columns:minmax(105px,1fr) minmax(130px,2fr) auto;padding:6px 0;border-bottom:1px solid #293644}
 #soundLibrary [data-state]{overflow-wrap:anywhere}#soundLibrary [data-state]::before{display:block;font-size:11px;font-weight:700}
 #soundLibrary [data-state=ready]::before{content:'Ready'}#soundLibrary [data-state=pending]::before{content:'Loading'}
 #soundLibrary [data-state=missing]::before{content:'Missing'}#soundLibrary [data-state=error]::before,#soundLibrary [data-state=warning]::before{content:'Needs attention'}#soundLibrary [data-state=ready]{color:#83e0b5}#soundLibrary [data-state=pending]{color:#83c9e7}
 #soundLibrary [data-state=error],#soundLibrary [data-state=warning]{color:#ffb681}
 #soundLibrary footer{position:sticky;bottom:-22px;background:#111821;border-top:1px solid #40556c;padding:10px 0}
 #soundLibrary #v17Errors{white-space:pre-wrap;overflow-wrap:anywhere}
 #soundLibrary #v17Details{border:0;padding:0}#soundLibrary #v17Details summary{display:none}
 #overlay #startBtn[hidden]{display:none}
 `;
 document.head.append(style);
 $('soundGroups').append($('v17Details'));
 for(const [key,label] of [['dg','DG R4'],['rail','Rail R2']]){
  const button=soundButton('Choose folder',()=>v17Open());
  button.setAttribute('aria-label','Choose '+label+' folder');
  $('v17_'+key).parentElement.append(button);
  soundActions.set(key,button);
 }
 $('soundAssets').append($('libList'));
 $('apexLibraryDetails').hidden=true;
 $('libraryOpen').textContent=$('libraryOverlay').textContent='Sound Library';
 for(const id of ['libraryOverlayStatus','overlayNote'])$(id).hidden=true;
 $('loadOther').closest('details').hidden=true;
 for(const id of ['loadHigh','loadKnob'])$(id).hidden=true;
 $('coastFile').closest('details').hidden=true;
 $('ebFile').hidden=true;
 $('rbFolder').hidden=true;
 document.querySelector('label[for="rbFolder"]').hidden=true;
 // Preserve field drop and analysis settings. Move its picker to the shared panel.
 $('eb9File').hidden=true;
 const fieldDrop=$('afDrop');
 fieldDrop.querySelector('label').removeAttribute('for');
 fieldDrop.append(soundButton('Sound Library',openSoundLibrary));
 $('soundClose').onclick=()=>soundPanel.close();
 soundPanel.addEventListener('close',()=>{clearInterval(soundRefreshTimer);soundReturnFocus?.focus();});
 $('soundFolder').onclick=()=>v17Open();
 $('soundPreset').onclick=()=>$('presetFile').click();
 $('soundStart').onclick=async()=>{
  if(v17Block()||individualBusy||engineLibraryBlock())return;
  await startEngine();
  if(STATE.mode!=='off'||SEQ.active)soundPanel.close();
  else {v17Message($('overlayNote').textContent);refreshSoundLibrary();}
 };
 async function operation(row,files,load){
  const blocked=v17Block();
  if(blocked){v17Message(blocked);return;}
  const names=files.map(v17Path).join(', ');
  individualBusy=true;
  const update=(state,message)=>LIB.roles.includes(row)?libRow(row,state,message):v17Asset(row,state,message);
  update('pending','Decoding '+names+'…');refreshSoundLibrary();
  try{await load();update('ready',names);}
  catch(error){if(row==='engine'&&!raw)delete LIB.loaded.engine;update('error',names+': '+error.message);}
  finally{individualBusy=false;refreshSoundLibrary();}
 }
 $('soundBundled').onclick=()=>operation('engine',[{name:'Audacity_RPMs_01_original.wav'}],async()=>{
  if(!await loadDefault())throw Error('Bundled WAV unavailable or invalid. Choose your original engine WAV.');
  LIB.loaded.engine='Audacity_RPMs_01_original.wav';
 });
 function picker(row,inputId,label,loader,parent){
  const input=typeof inputId==='string'?$(inputId):inputId;
  input.hidden=true;soundPanel.append(input);
  input.addEventListener('change',event=>{
   event.stopImmediatePropagation();
   const files=Array.from(input.files);input.value='';
   if(files.length)operation(row,files,async()=>{
    await loader(files);
    if(LIB.roles.includes(row))LIB.loaded[row]=v17Path(files[0]);
   });
  },true);
  const button=soundButton(label,()=>input.click());
  button.setAttribute('aria-label',label+' '+(LIB.labels[LIB.roles.indexOf(row)]||'extended RPM recordings'));
  soundActions.set(row,button);parent.append(button);
 }
 function attach(role,inputId,loader,label='Replace'){
  const row=$('libList').querySelector('[data-role="'+role+'"]');
  // libRow writes to lastChild, so keep the status element last in the DOM.
  const status=row.lastChild;
  picker(role,inputId,label,loader,row);row.append(status);
  status.style.gridColumn='2';status.style.gridRow='1';soundActions.get(role).style.gridColumn='3';
 }
 attach('engine','sourceFile',files=>loadFile(files[0]));
 attach('shift','knobFile',async files=>decodeKnob(await files[0].arrayBuffer()));
 attach('left','ebFile',async files=>{if(!await ebLoad(files[0]))throw Error($('ebStatus').textContent);});
 attach('right','rbFolder',async files=>{if(!await rbLoad(files))throw Error($('rbStatus').textContent);},'Choose folder');
 attach('coasting','coastFile',files=>coastLoad(files[0]));
 attach('midi','eb9File',async files=>{
  await acousticImport(files[0]);
  if(EB9.error||EB9.filename!==files[0].name)throw Error(EB9.error||$('afStatus').textContent);
 },'Choose source');
 for(const role of ['x1.5','x2','x2.5']){
  const input=document.createElement('input');input.type='file';input.accept=$('highFile').accept;
  const spec=SHIFTED_SOURCES.find(item=>item.factor===Number(role.slice(1)));
  attach(role,input,async files=>decodeShifted(await files[0].arrayBuffer(),spec));
 }
 const extended=document.createElement('div');extended.className='soundAssetExtra';extended.textContent='Extended RPM recordings';
 $('soundAssets').append(extended);
 picker('extended','highFile','Choose WAVs',async files=>{
  const failures=[];
  for(const file of files)try{
   const factor=await decodeShifted(await file.arrayBuffer());
   LIB.loaded['x'+factor]=file.name;libRow('x'+factor,'ready',file.name);
  }catch(error){failures.push(file.name+': '+error.message);}
  if(failures.length)throw Error(failures.join(' · '));
 },extended);
 const extendedStatus=document.createElement('span');extendedStatus.id='v17_extended';extended.insertBefore(extendedStatus,extended.lastChild);
 $('r16OpenBank').textContent='Sound Library';
 $('r16File').hidden=true;
}
