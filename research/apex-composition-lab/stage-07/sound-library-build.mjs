import {readFileSync} from 'node:fs';

export function soundLibraryBuild(html,replace){
 const edit=(from,to)=>{html=replace(html,from,to);};
 const script=readFileSync(new URL('./sound-library.js',import.meta.url),'utf8');
 edit('function v17Path(f)',script+'\nfunction v17Path(f)');
 edit('window.APEX_V17={open:v17Open,load:v17Load};','window.APEX_V17={open:openSoundLibrary,load:v17Load}; installSoundLibrary();');
 edit("  v17Message('Scanning '+input.length+' files…');","  V17.results.clear(); $('v17Errors').textContent=''; beginSoundScan();\n  v17Message('Scanning '+input.length+' files…');");
 edit("  if(!p.eb.length&&!p.dg.length&&!p.rail.length)", "  identifySoundGroups(p);\n  if(!p.eb.length&&!p.dg.length&&!p.rail.length)");
 edit("if(!ebPlan.engine&&!raw)throw Error('Original engine recording missing')","if(!ebPlan.engine&&!raw)throw Error(ebPlan.missing.engine||'Missing base.wav or Audacity_RPMs_01_original.wav')");
 edit(" const get=(p,...ns)=>"," const missing={};\n const get=(p,...ns)=>");
 edit("if(!f)throw Error('Missing path: '+p);","if(!f){missing[ns[0]]='Missing path: '+p;return null;}");
 edit(" return {engine:get(a.engine,"," return {missing,engine:get(a.engine,");
 edit("p[role]?'Waiting':'Not selected'","p[role]?v17Path(p[role]):p.missing[assetNames[role]]||(LIB.loaded[role]?'Retained '+LIB.loaded[role]:'Not selected')");
 edit("libRow(role,'pending','Decoding…');","libRow(role,'pending','Decoding '+v17Path(f)+'…');");
 edit("libRow(role,'ready','Ready');good++;","libRow(role,'ready',v17Path(f));good++;");
 edit("libRow(role,'error',e.message);failed++;","libRow(role,'error',v17Path(f)+': '+e.message);failed++;");
 edit(" const r=$('v17_'+key);if(r){r.dataset.state=state;r.textContent=detail;r.title=detail}"," const r=$('v17_'+key);if(r){r.dataset.state=state;r.textContent=detail;r.title=detail}\n refreshSoundLibrary();");
 edit("const count=LIB.roles.filter(k=>!!LIB.loaded[k]).length;","const count=LIB.roles.filter(k=>!!LIB.loaded[k]).length;\n    const omissions=Object.values(ebPlan.missing);issues.push(...omissions.map(m=>'ElectroBayan: '+m));");
 edit("else v17Asset('eb','ready',count+'/'+LIB.roles.length+' roles ready');","else v17Asset('eb',omissions.length?'warning':'ready',count+'/'+LIB.roles.length+' roles ready');");
 edit("$('libraryFolder').value='';}\n}\nfunction v17Setup()", "$('libraryFolder').value='';refreshSoundLibrary();}\n}\nfunction v17Setup()");
 edit('Object.assign(banks,next);shiftedReady.add(spec.factor);syncPhaseBanks();updateHighStatus();','Object.assign(banks,next);shiftedReady.add(spec.factor);syncPhaseBanks();updateHighStatus();return spec.factor;');
 edit("if(V17.busy){v17Message('Wait for library decoding to finish.');return}", "if(V17.busy||individualBusy){v17Message('Wait for library decoding to finish.');return}");
 edit("if(!ebPlan.engine&&!raw)throw Error(ebPlan.missing.engine||'Missing base.wav or Audacity_RPMs_01_original.wav')", "if(!ebPlan.engine&&!raw){const detail=ebPlan.missing['base.wav']||'Missing base.wav or Audacity_RPMs_01_original.wav';libRow('engine','error',detail);ebPlan=null;throw Error(detail)}");
 edit("legacyLibrary:kind=>$({foundation:'ebFile',right:'rbFolder',unified:'libraryOpen'}[kind]).click(),","legacyLibrary:()=>openSoundLibrary(),");
 edit('if(V17.busy||LIB.busy||R16.loading||starting||loadTask||highTask)', 'if(individualBusy||V17.busy||LIB.busy||R16.loading||starting||loadTask||highTask)');
 edit("catch(e){libRow(role,'error',v17Path(f)+': '+e.message);failed++;}", "catch(e){if(role==='engine'&&!raw)delete LIB.loaded.engine;libRow(role,'error',v17Path(f)+': '+e.message);failed++;}");
 edit("presetImport(JSON.parse(await f.text()),f.name);}catch(err){$('historyStatus').textContent=err.message;}", "presetImport(JSON.parse(await f.text()),f.name);soundPresetResult('Loaded '+f.name);}catch(err){$('historyStatus').textContent=err.message;soundPresetResult(f.name+': '+err.message);}");
 edit("const m=JSON.parse(await p.bank.text()),g=p.byPath.get(p.bankRoot+'stationary/manifest.json');", "const m=await readSoundManifest(p.bank),g=p.byPath.get(p.bankRoot+'stationary/manifest.json');");
 edit('const gm=JSON.parse(await g.text());','const gm=await readSoundManifest(g);');
 edit('const j=JSON.parse(await manifest.text());','const j=await readSoundManifest(manifest);');
 edit("[...result.missing,...result.failed].join(', ')", "[...result.missing.map(key=>R16_FILES[key]??key),...result.failed].join(', ')");
 edit("if(j.schema_version!==1||!j.assets||typeof j.assets!=='object')throw Error('Unsupported library schema');", "if(j?.schema_version!==1||!j.assets||typeof j.assets!=='object'||Array.isArray(j.assets))throw Error(v17Path(manifest)+': unsupported library schema');");
 edit("throw Error('Invalid or incompatible R4 manifests');", "throw Error(p.bank.name+' and stationary/manifest.json are invalid or incompatible');");
 edit("if(blocked){v17Message(blocked);return}", "if(blocked){v17Message(blocked);refreshSoundLibrary();return}");
 edit('<span>LOAD / START ENGINE</span>','<span>OPEN SOUND LIBRARY</span>');
 html=html.replace('<button id="startBtn" class="start-btn" type="button">','<button id="startBtn" class="start-btn" type="button" hidden>');
 return html;
}
