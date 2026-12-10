import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const path=name=>new URL(name,import.meta.url);
let html=readFileSync(path('../stage-05/index.html'),'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),'4963eb574714775d23fc02a534f0651d0b6472ea0c4a15616b29a1ab4c03e196');
function edit(from,to){assert.equal(html.split(from).length,2,from);html=html.replace(from,()=>to);}
html=html.replaceAll('/stage-05/','/stage-06/').replaceAll('APEX_STAGE_V_','APEX_STAGE_VI_').replaceAll('apex-stage-v-acoustic-field','apex-stage-vi-acoustic-field');
const stage='../../../apex-composition-lab/stage-06/';
edit('<title>APEX · Instrument Studio</title>','<title>APEX · Spectral &amp; Musical Studio</title>');
edit('<script src="'+stage+'studio.js"></script>', ['music','spectral','flagships','modal-core','modal-analysis','performance','mechanisms','ecosystem','quality','studio'].map(s=>'<script src="'+stage+s+'.js"></script>').join('\n'));
edit('let studio;','let studio,scoreRevision=0;');
edit('function eb9Seek(t,soft=false){','function eb9Seek(t,soft=false){\n scoreRevision++;');
edit('if(EB9.playing&&running&&EB9.score&&EB10.ready){','if(EB9.playing&&EB9.score&&AC){');
edit('if(field)acousticMonitor(now,rate,EB9.playing&&running&&EB10.ready);','if(field)acousticMonitor(now,rate,EB9.playing&&!!AC);');
edit('const notes=[],held=new Map(),pedal=',"const tempoMap=[{time:0,tick:0,us:500000}];const notes=[],held=new Map(),pedal=");
edit("if(e.kind==='tempo'){tempo=e.us;continue;}","if(e.kind==='tempo'){tempo=e.us;tempoMap.push({time,tick,us:tempo});continue;}");
edit('return {notes:chosen,names,duration,format:fmt,division,smpte,channel10Fallback:', 'return {notes:chosen,names,duration,format:fmt,division,smpte,tempoMap,channel10Fallback:');
edit('let startupGate, productionListen, studioReturn;', 'let startupGate, productionListen, studioReturn, recordingReturn;');
edit('acoustic.monitor.connect(MASTER);', `recordingReturn=AC.createGain();
 acoustic.monitor.connect(recordingReturn).connect(studioReturn);`);
edit('  taps:()=>({recorded:LOOP_BUS,pre:FX_INPUT,post:EB7.b.Engine}),',`  taps:()=>({recorded:LOOP_BUS,pre:FX_INPUT,post:EB7.b.Engine}),
  music:{
    snapshot:()=>({score:EB9.score,playing:EB9.playing,pos:EB9.pos,revision:scoreRevision,
      track:EB9.track,name:EB9.filename,status:EB9.error??$('afStatus').textContent,rate:EB9.score?.frames?acousticProgress():eb9V('Speed')}),
    loadMIDI:loadScore,loadAudio:acousticImport,
    play:()=>$('eb9Play').click(),pause:()=>$('eb9Pause').click(),stop:()=>$('eb9Stop').click(),seek:eb9Seek,
    original:value=>{$('afOriginal').value=value;},
    cathedral:on=>{$('eb9On').checked=on;if(!on&&AC)eb9Quiet(AC.currentTime);},
    solo:on=>recordingReturn?.gain.setTargetAtTime(on?0:1,AC.currentTime,.016),
    levels:()=>({hasRecording:!!acoustic.buffer,original:+$('afOriginal').value,cathedral:$('eb9On').checked})
  },`);
edit("const type=port?(unit==='event'||unit==='audio'?unit:'control')", "const type=port?(['event','audio','spectrum'].includes(unit)?unit:'control')");
edit("if(type==='event'||type==='audio'||(studio?.nodes().has(id)&&!port)", "if(type==='event'||type==='audio'||type==='spectrum'||(studio?.nodes().has(id)&&!port)");
edit("type==='event'?'#ffb06e':type==='audio'?'#d2bbff':'#75d9e7'","type==='spectrum'?'#e5d67e':type==='event'?'#ffb06e':type==='audio'?'#d2bbff':'#75d9e7'");
edit('<link rel="stylesheet" href="'+stage+'workspace.css">','<link rel="stylesheet" href="'+stage+'workspace.css">\n<link rel="stylesheet" href="'+stage+'quality.css">\n<link rel="stylesheet" href="'+stage+'performance.css">');
edit('let startupGate, productionListen, studioReturn, recordingReturn;', 'let startupGate, productionListen, studioReturn, recordingReturn;\nlet studioListen=1, cockpitIsolated=false;');
edit("listen:(level)=>productionListen?.gain.setTargetAtTime(level,AC.currentTime,.016),", `listen:level=>{studioListen=level;productionListen?.gain.setTargetAtTime(cockpitIsolated?0:level,AC.currentTime,.016);},
  cockpitSolo:on=>{cockpitIsolated=on;productionListen?.gain.setTargetAtTime(on?0:studioListen,AC.currentTime,.016);},
  libraryMount:$('v12Right'),libraryEntry:$('libraryOpen'),
  legacyLibrary:kind=>$({foundation:'ebFile',right:'rbFolder',unified:'libraryOpen'}[kind]).click(),
  fft:eb3FFT,cathedralIR:()=>eb10IR(AC.sampleRate),
  bodyBank:id=>{
    if(id==='left')return EB.bank.map(s=>({root:Math.round(69+12*Math.log2(s.f/440)),buffer:s.buffer,file:s.n,origin:'original',loop:true}));
    if(id==='right')return [...RB.bank].map(([root,s])=>({root,buffer:s.b,file:'Recovered Bayan '+root,origin:'original',loop:true}));
    return [...R16.buffers].filter(([k])=>window.ApexBodies.railRole(R16_FILES[k])===id).map(([k,buffer])=>({root:60,buffer,file:R16_FILES[k],origin:'original',loop:/loop|stabilized|hum/i.test(R16_FILES[k])}));
  },
  originalBank:()=>{
    const entries=new Map(EB.bank.map(s=>{const root=Math.round(69+12*Math.log2(s.f/440));return [root,{root,buffer:s.buffer,file:s.n+' · Original Bayan',origin:'original'}];}));
    for(const [root,s] of RB.bank)entries.set(root,{root,buffer:s.b,file:'Recovered Bayan · MIDI '+root,origin:'original'});
    return [...entries.values()];
  },`);
function write(name,value){
  if(process.argv.includes('--check'))assert(readFileSync(path(name),'utf8')===value,name+' is out of date');
  else writeFileSync(path(name),value);
}
// Stage VI and VI.1 share a public URL, so fetch their script and style revisions together.
html=html.replace(/(stage-06\/[a-z][\w.-]*\.(?:js|css))(?=")/g,'$1?v=6.3');
write('index.html',html);
const sandbox={window:{},structuredClone};
for(const script of ['model','instruments','flagships','mechanisms','ecosystem'])runInNewContext(readFileSync(path(script+'.js'),'utf8'),sandbox);
if(!process.argv.includes('--check'))mkdirSync(path('instruments/'),{recursive:true});
for(const item of sandbox.window.ApexShowcase.instruments)
  write('instruments/'+item.id+'.json',JSON.stringify(sandbox.window.ApexStudioModel.compile(item.patch,()=>false).data,null,2)+'\n');
