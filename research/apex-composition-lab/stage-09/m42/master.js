// The selected master is a session resource. The patch stores roles, policy and
// content references. Files and decoded media stay in this document's memory.
let master43 = { banks: {}, engine: null, pack: null, alias: null, issues: [] };
let activeEngine43 = null;
const enginePacks43=new Map();
const hand43 = n => isRegister(n) ? n.k :
  ['roots','reedSample'].includes(n?.k) ? n.p.profile : null;
const eligible43 = (n, master) => n.p.masterPolicy === 'follow' ||
  (n.p.masterPolicy !== 'pinned' && (n.k === 'motor'
    ? n.p.source.kind === 'fixture' || [drivePack?.digest, master.engine?.ref.digest].includes(n.p.source.digest)
    : n.p.collection === 'generated' || [drivePack?.identity, master.alias, master.banks[hand43(n)]?.id].includes(n.p.collection)));
function followNode43(n, master=master43) {
  if (n.k !== 'motor' && !hand43(n)) return;
  if (!eligible43(n,master)) return;
  if (n.k === 'motor' && master.engine) {
    n.p.source=copy(master.engine.ref);
    n.p.dg=!!master.pack?.anchors.length;
    n.p.masterEngineRev=master.pack?.revision;
    n.p.masterPolicy='follow';
  } else if (master.banks[hand43(n)]) {
    n.p.collection=master.banks[hand43(n)].id;
    n.p.masterPolicy='follow';
  }
}
function followGraph43(G, master=master43) {
  for (const n of G.nodes) followNode43(n,master);
  const motor=G.nodes.find(n=>n.k==='motor');
  if (motor) G.engine=copy(motor.p.source);
  else if (master.engine && (!G.engine || G.engine.kind==='fixture')) G.engine=copy(master.engine.ref);
}
function pin43(n) { n.p.masterPolicy='pinned'; delete n.p.masterEngineRev; }
function masterPack43(ref) {
  if (!ref?.digest) return null;
  const rev=first('motor')?.p.masterEngineRev;
  if(rev && enginePacks43.get(rev)?.digest===ref.digest) return enginePacks43.get(rev);
  if(rev && !enginePacks43.has(rev) && ref.digest!==master43.engine?.ref.digest) return null;
  if (ref.digest===master43.engine?.ref.digest) return master43.pack;
  if (ref.digest===drivePack?.digest) return drivePack;
  return null;
}
const wantedKey43 = () => {
  const ref = choiceSource(), pack=masterPack43(ref);
  return [ref.digest || 'fixture', !!(first('motor')?.p.dg && pack?.anchors.length),
    pack?.revision || pack?.identity || '', !!first('motor')?.p.extended].join('/');
};
function pendingEngine43() { return live() && !!activeEngine43 && activeEngine43.key!==wantedKey43(); }
async function take43(pack, ref) {
  return typeof ref === 'number' ? takeBytes(ref) : ref.arrayBuffer();
}
async function decodeDG43(pack, ref) {
  return ctx.decodeAudioData(await take43(pack,ref));
}
function retireDG43(port) {
  port.dg?.dispose43();
  port.dg=null;
  port.dgKey43=null;
}
const masterRoleLabels43 = { engine:'Volkswagen', foundation:'Foundation', extension:'Extension' };
const masterReedNodes43 = () => g.nodes.filter(n=>n.k==='reedSample'||isRegister(n));
function effectiveSource43(n) { return n.k==='reedSample' ? srcOf(n.id,'Bank') || n : n; }
function masterSummary43() {
  const origin = first('motor'), assigned=origin?.p.source;
  let engine = !assigned ? 'No engine node' : engineLabel(assigned);
  if (activeEngine43 && live())
    engine = engineLabel(activeEngine43.ref) + ' · ' + (backend || 'starting') +
      (peak(rack.get(origin?.id)?.meter)>1e-5 ? ' · rendering' : ' · silent');
  if (pendingEngine43()) engine += ' · pending restart → '+engineLabel(assigned || choiceSource());
  else if (!live() && assigned?.kind==='file')
    engine += missing() ? ' · unavailable' : masterPack43(assigned)?.anchors.length ? ' · D/G R4 ready' : ' · base WAV ready';
  const describe = role => {
    const target=master43.banks[role];
    const nodes=masterReedNodes43().filter(n=>hand43(effectiveSource43(n))===role);
    const assigned=target ? nodes.filter(n=>effectiveSource43(n).p.collection===target.id) : [];
    const active=assigned.filter(n=>rack.get(n.id)?.current && !n.mute && peak(rack.get(n.id).meter)>1e-5);
    const other=nodes.filter(n=>!assigned.includes(n));
    const states=other.reduce((result,n)=>{
      const source=effectiveSource43(n), id=source.p.collection;
      const label=id==='generated'?'generated':libraryBanks.has(id)||id===drivePack?.identity?'custom or bundled':'unavailable';
      result[label]=(result[label]||0)+1;
      return result;
    },{});
    return (target ? target.entries.length+' decoded · '+assigned.length+'/'+nodes.length+' assigned · '+active.length+' rendering' :
      'No master bank assigned') +
      Object.entries(states).map(([label,count])=>' · '+count+' '+label).join('');
  };
  return '<section class="master43"><strong>Master folder · current patch</strong>'+
    diag('Engine',esc(engine))+diag('Foundation',esc(describe('foundation')))+diag('Extension',esc(describe('extension')))+
    (master43.issues.length ? '<details open><summary>Import decisions</summary><ul>'+master43.issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>' : '')+
    (pendingEngine43() ? '<p>Restart applies the assigned recording and returns the vehicle to neutral.</p><button id="restartMaster43">Restart with recording</button>' :
      origin && !live() && !busy ? '<button id="startMaster43" class="mint">Start engine</button>' : '')+
    (master43.engine || Object.keys(master43.banks).length ?
      '<details><summary>Source policies</summary><p>Reset the engine and reed sources to follow their master roles. Existing cables and bank overrides remain wired. One Undo restores the previous choices.</p><button id="resetMaster43">Follow master for all sources</button></details>' : '')+
    '</section>';
}
function bindMaster43() {
  if ($('startMaster43')) $('startMaster43').onclick=()=>{closeModal();startMotor();};
  if ($('restartMaster43')) $('restartMaster43').onclick=()=>{closeModal();stopMotor();startMotor();};
  if ($('resetMaster43')) $('resetMaster43').onclick=()=>{
    change(()=>{
      for(const n of g.nodes.filter(n=>hand43(n)||n.k==='motor')) {
        n.p.masterPolicy='follow';followNode43(n);
      }
    });
    libraryView();
  };
}
function shaPart43(file, task) {
  if (!task.hashes.has(file))
    task.hashes.set(file,file.arrayBuffer().then(BankFormat.digest));
  return task.hashes.get(file);
}
// Read RIFF chunks without holding the library's media in JS memory.
async function wavMaster43(file, frames, duration) {
  const v=new DataView(await file.slice(0,12).arrayBuffer());
  if(v.byteLength!==12||v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645||
     v.getUint32(4,true)+8>file.size) throw Error('Invalid WAV header.');
  let fmt, data;
  for(let i=12, chunks=0;i+8<=file.size&&chunks++<128;){
    const h=new DataView(await file.slice(i,i+8).arrayBuffer()), k=h.getUint32(0), len=h.getUint32(4,true);
    if(i+8+len>file.size) throw Error('Truncated WAV chunk.');
    if(k===0x666d7420 && len>=16) fmt=new DataView(await file.slice(i+8,i+24).arrayBuffer());
    if(k===0x64617461) data=len;
    if(fmt && data) break;
    i+=8+len+(len%2);
  }
  const stride=fmt?.getUint16(12,true), rate=fmt?.getUint32(4,true),
    channels=fmt?.getUint16(2,true), bits=fmt?.getUint16(14,true), kind=fmt?.getUint16(0,true);
  if(![1,3].includes(kind)||![1,2].includes(channels)||![16,24,32].includes(bits)||
     kind===3&&bits!==32||stride!==channels*bits/8||rate<8000||rate>192000||
     !data||data%stride||frames!==undefined&&data!==frames*stride||
     duration!==undefined&&Math.abs(data/(stride*rate)-duration)>.35)
    throw Error('Unexpected WAV format, frame count or duration.');
}
function masterItem43(paths, base, rel) {
  return {file:BankFormat.resolve(paths,base,rel),path:BankFormat.parent(base)+rel.normalize('NFC')};
}
function orderedJSON43(x) {
  if (Array.isArray(x)) return '['+x.map(orderedJSON43).join(', ')+']';
  if(x && typeof x==='object'){
    if(Object.hasOwn(x,'float43')){
      const s=String(x.float43);
      return s.includes('e') ? s.replace(/e([+-])(\d)$/, 'e$10$2') : Number.isInteger(x.float43)?s+'.0':s;
    }
    return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+': '+orderedJSON43(x[k])).join(', ')+'}';
  }
  return JSON.stringify(x);
}
async function legacyAlias43(canon, files, task) {
  const hashes=[];
  for(const file of files){checkImport(task);hashes.push(await shaPart43(file,task));}
  const text=new TextEncoder().encode(orderedJSON43(canon));
  const raw=new Uint8Array(hashes.length*32+text.length);
  hashes.forEach((s,i)=>s.match(/../g).forEach((value,j)=>{raw[i*32+j]=parseInt(value,16);}));
  raw.set(text,hashes.length*32);
  return BankFormat.digest(raw);
}
async function engineResources43(plan, manifest, ref, item, task) {
  const paths=plan.paths, get=rel=>masterItem43(paths,manifest.path,rel).file;
  const assets=manifest.assets, extras={}, extended={};
  const media=[item.file];
  const add=file=>{media.push(file);return media.length-1;};
  for(const key of ['1.5','2','2.5','shift']){
    try{
      const file=get(key==='shift'?assets.shift:assets.extended?.[key]);
      await wavMaster43(file);
      if (file.size>64000000) throw Error('Take exceeds size limit.');
      extras[key]=file;
      if(key!=='shift')extended[key]=add(file);
    }catch(error){task.report.errors.push(key+' · '+error.message);}
  }
  const shift=extras.shift?add(extras.shift):null;
  const pack={digest:ref.digest, anchors:[], tables:[], offsets:{},
    extras:Object.keys(extras).length===4?extras:null, revision:''};
  try {
    const matches=[];
    for(const [path,file] of paths){
      if(!/(^|\/)engine\.json$/i.test(path)) continue;
      const d=await BankFormat.manifest(file);
      if(d.source_sha256===ref.digest)matches.push({path,d});
    }
    if(matches.length!==1)throw Error(matches.length?'Ambiguous D/G manifests. Select one master folder.':'No D/G manifest matches the base WAV.');
    const {path,d}=matches[0], dgFile=rel=>masterItem43(paths,path,rel).file;
    const t=await BankFormat.manifest(dgFile('stationary/manifest.json'));
    const anchors=d.anchors, tables=t.tables;
    if(t.source_sha256!==ref.digest||!Array.isArray(anchors)||anchors.length!==87||
       new Set(anchors.map(a=>a.id)).size!==87||
       Math.min(...anchors.map(a=>a.rpm))!==930||Math.max(...anchors.map(a=>a.rpm))!==10000||
       new Set(anchors.map(a=>a.mode)).size!==4||t.cycles!==38||tables?.[0]?.rpm!==3800||
       tables.length<2||tables.length>128||
       !['rise','overrun','rapid'].every(k=>Number.isFinite(t.phase_offsets?.[k])&&Math.abs(t.phase_offsets[k])<=1))
      throw Error('D/G source or manifest structure does not match.');
    let budget=160e6;
    const check=async (file,frames)=>{
      checkImport(task);
      if(file.size>64e6||(budget-=file.size)<0)throw Error('D/G media exceeds size limit.');
      await wavMaster43(file,frames);
    };
    for(const a of anchors){
      if(!['idle','rise','rapid','overrun'].includes(a.mode)||!Number.isInteger(a.cycles)||a.cycles<1||a.cycles>128||
         !Number.isInteger(a.samples_per_cycle)||a.samples_per_cycle<1||a.samples_per_cycle>24000||
         ![a.rpm,a.actual_rpm,a.phase_offset_cycles].every(Number.isFinite)||
         a.actual_rpm<500||a.actual_rpm>15000||a.rpm<930||a.rpm>10000||Math.abs(a.phase_offset_cycles)>1)
        throw Error('Invalid coherent anchor.');
      const file=dgFile(a.coherent);
      await check(file,a.samples_per_cycle*a.cycles);
      pack.anchors.push({id:'coherent:'+a.id,mode:a.mode,rpm:a.rpm,actual:a.actual_rpm,cycles:a.cycles,offset:a.phase_offset_cycles,index:file});
    }
    for(const [i,row] of tables.entries()){
      if(!Number.isFinite(row.rpm)||row.rpm<1||i&&row.rpm<=tables[i-1].rpm||!Number.isInteger(row.frames)||row.frames<1)
        throw Error('Invalid stationary table.');
      const file=dgFile(row.path);
      await check(file,row.frames);
      pack.tables.push([row.rpm,file]);
    }
    pack.offsets=t.phase_offsets;
  }catch(error){
    checkImport(task);
    pack.anchors=[];pack.tables=[];
    task.report.errors.push('D/G · '+error.message+' Recorded base remains available.');
  }
  const fingerprint=[];
  for(const file of [...Object.values(extras),...pack.anchors.map(a=>a.index),...pack.tables.map(x=>x[1])]){
    checkImport(task);fingerprint.push(await shaPart43(file,task));
  }
  pack.revision=await BankFormat.hashText(JSON.stringify([ref.digest,fingerprint,
    pack.anchors.map(({index,...a})=>a),pack.tables.map(x=>x[0]),pack.offsets]));
  let alias=null;
  if(pack.anchors.length && pack.extras && task.left && task.right){
    try{
      const left=add(task.left.file), notes=[];
      for(let m=35;m<=91;m++){
        const n=task.rightManifest.notes[m], root=n?.estimated_hz;
        if(n?.midi!==m||!Number.isFinite(root))throw Error('Invalid right-hand identity.');
        const loop=masterItem43(paths,task.right.path,n.selected_loop).file;
        await wavMaster43(loop,n.loop_frames);
        notes.push([m,{float43:root},add(loop),add(masterItem43(paths,task.right.path,n.purified).file)]);
      }
      const canon={engine:0,digest:ref.digest,extended,shift,left,notes,
        anchors:pack.anchors.map(a=>({...a,actual:{float43:a.actual},offset:{float43:a.offset},index:add(a.index)})),
        tables:pack.tables.map(([rpm,file])=>[rpm,add(file)]),
        offsets:Object.fromEntries(Object.entries(pack.offsets).map(([k,v])=>[k,{float43:v}]))};
      alias=await legacyAlias43(canon,media,task);
    }catch(error){checkImport(task);task.report.errors.push('Legacy private identity · '+error.message);}
  }
  return {pack,alias};
}
async function scanMaster43(files) {
  if(!files.length || libraryTask)return;
  if(busy){warn('Wait for engine startup to finish.');return;}
  const started=performance.now();
  const task={master43:true,hashes:new WeakMap(),staged:new Map(),ready:[],cancelled:false,
    report:{notes:[],errors:[],pending:[],seconds:0}};
  const part=async(label,work)=>{
    try {checkImport(task);const x=await work();checkImport(task);return x;}
    catch(e){checkImport(task);task.report.errors.push(label+' · '+e.message);return null;}
  };
  audioOn();libraryTask=task;libraryView();
  try{
    const plan=await BankFormat.plan(files);
    task.report.errors.push(...plan.problems);
    const manifests=[...plan.paths].filter(([,f])=>f.name.toLowerCase()==='library.json');
    if(manifests.length!==1)throw Error('Select one extracted master containing library.json. Use Add sample bank for loose files.');
    const [path,file]=manifests[0];
    const {assets:roles}=await BankFormat.manifest(file);
    const role=k=>masterItem43(plan.paths,path,roles[k]);
    const next={...master43,banks:{...master43.banks},issues:task.report.errors};
    const parsed=await part('VW base',async()=>{
      const item=role('engine');
      if(item.file.size>64e6)throw Error('Base WAV exceeds 64 MB.');
      await wavMaster43(item.file,undefined,92.1067);
      const digest=await shaPart43(item.file,task);
      if(!libraryEngines.has(digest)){
        const decoded=await ctx.decodeAudioData(await item.file.arrayBuffer());
        if(Math.abs(decoded.duration-92.1067)>.35||rbRMS(decoded)<=.0001)throw Error('The base recording is silent or incomplete.');
      }
      return { item,ref:{kind:'file',name:'Volkswagen · base WAV',digest},file:item.file };
    });
    const left=await part('Foundation',async()=>{
      task.left=role('left');
      const bank=await leftBank(task.left,task);
      if(bank.entries.length!==EB_DEFS.length)throw Error('The long take is incomplete.');
      return bank;
    });
    const right=await part('Extension',async()=>{
      task.right=role('right');
      task.rightManifest=await BankFormat.manifest(task.right.file);
      const notes=task.rightManifest.notes;
      if(!notes||Object.keys(notes).length!==57||!Array.from({length:57},(_,i)=>i+35)
        .every(m=>notes[m]?.midi===m&&Number.isInteger(notes[m].loop_frames)))
        throw Error('Expected the complete 57-note V16 manifest.');
      const bank=await rightBank(task.right,plan.paths,task);
      if(bank.entries.length!==57){task.staged.delete(bank.id);throw Error('Incomplete note set. Previous Extension retained.');}
      return bank;
    });
    if(left)next.banks.foundation=left;
    if(right)next.banks.extension=right;
    if(parsed){
      progressLibrary('Validating Volkswagen D/G and extended takes…');
      const desc=await engineResources43(plan,{path,assets:roles},parsed.ref,parsed.item,task);
      next.engine={ref:parsed.ref,file:parsed.file};
      if(desc.alias && desc.alias===drivePack?.identity) desc.pack.revision=drivePack.identity;
      next.pack=desc.pack;
      next.alias=desc.alias;
    }
    if(!parsed&&!left&&!right)throw Error('No usable master roles were prepared.');
    checkImport(task);
    const previous=master43, candidate=copy(g);
    followGraph43(candidate,next);
    compile(candidate);
    const currentBytes=libraryBytes();
    if(currentBytes+[...task.staged.values()].reduce((s,b)=>s+b.bytes,0)>384*1048576)
      throw Error('This master exceeds the 384 MiB session bank budget. Reopen the player to clear unused imports.');
    for(const [id,b] of task.staged)if(!libraryBanks.has(id))libraryBanks.set(id,b);
    if(parsed){
      libraryEngines.set(next.engine.ref.digest,next.engine);
      if(!enginePacks43.has(next.pack.revision))enginePacks43.set(next.pack.revision,next.pack);
      while(enginePacks43.size>6)enginePacks43.delete(enginePacks43.keys().next().value);
    }
    master43=next;
    // No compile/render/Undo churn on a byte-identical reimport.
    if(JSON.stringify(candidate)!==JSON.stringify(g))change(()=>{g=candidate;});
    for(const b of [left,right])if(b)reportBank(task,b);
    if(parsed)task.report.notes.unshift('Volkswagen base validated'+(next.pack.anchors.length?' · D/G R4 ready':' · recorded base only'));
    if(previous.pack && previous.engine?.ref.digest===next.engine?.ref.digest &&
       previous.pack.revision===next.pack?.revision)next.pack=previous.pack;
    task.report.pending.push('Rail, coasting and MIDI remain separate.');
  }catch(error){
    task.report.errors.push(task.cancelled?'Import cancelled. Previous assignments retained.':error.message);
  }finally{
    task.worker?.terminate();
    task.report.seconds=(performance.now()-started)/1000;
    libraryReport=task.report;libraryTask=null;
    if(libraryMode&&modal.open)libraryView();
    if(g){buttons();inspect();paint();}
  }
}
function finishMasterBank43(bank,task){
  if(!task.master43)return installBank(bank);
  if(libraryBanks.has(bank.id))return libraryBanks.get(bank.id);
  if(libraryBytes()+bank.bytes+[...task.staged.values()].reduce((s,b)=>s+b.bytes,0)>384*1048576)
    throw Error('Master bank memory limit reached. Previous assignments retained.');
  task.staged.set(bank.id,bank);
  return bank;
}
