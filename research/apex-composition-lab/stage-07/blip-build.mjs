/* Adds the optional recorded one-shot graph without changing the default trigger. */
export function blipBuild(html,replace){
 const edit=(before,after)=>{html=replace(html,before,after);};
 const base='../../../apex-composition-lab/stage-07/';
 const anchor='<link rel="stylesheet" href="../../../apex-composition-lab/stage-06/motion.css?v=6.3">';
 edit(anchor,anchor+'\n<script src="'+base+'blip.js?v=7.7"></script>'+
  '\n<script src="'+base+'blip-editor.js?v=7.7"></script>\n<link rel="stylesheet" href="'+base+'blip.css?v=7.7">');
 edit('let blipBuffers=[],blipVoice=null,blipSerial=0,lastBlipAt=-Infinity;',
  'let blipBuffers=[],blipVoice=null,blipSerial=0,lastBlipAt=-Infinity,blipGraph;\nlet blipOrigin="No base WAV loaded";');
 edit('if(demand>=.55&&lastDemand<.55&&(!v15Using()||$(\'v15Blips\').checked))triggerBlip(STATE.rpm,demand);',
  'if((!blipGraph?.enabled()||v15Using())&&demand>=.55&&lastDemand<.55&&(!v15Using()||$(\'v15Blips\').checked))triggerBlip(STATE.rpm,demand);');
 edit('async function loadFile(file){','async function loadFile(file,{fixture=false}={}){');
 edit(' await decode(await file.arrayBuffer());\n}\nasync function loadDefault',
  " await decode(await file.arrayBuffer());\n blipOrigin=fixture?'Generated engine fixture · fixed-time cuts':'Loaded local engine WAV · source identity unverified';\n}\nasync function loadDefault");
 edit("await decode(await response.arrayBuffer());return true;}","await decode(await response.arrayBuffer());blipOrigin='Bundled engine WAV · historical cuts';return true;}");
 edit('await loadFile(await response.blob());','await loadFile(await response.blob(),{fixture:true});');
 edit(' wireFrame(dt,ts,elapsed);', ' blipGraph?.tick(ts);\n wireFrame(dt,ts,elapsed);');
 edit('histCommit();apexSessionSetup();apexWelcome();', `
blipGraph=window.ApexBlipEditor.mount({
 mount:$('wire19Open'),
 events:()=>window.apexInputEvents,
 audio:()=>AC?{context:AC,loop:LOOP_BUS,destination:FX_INPUT}:null,
 stopLegacy:()=>stopBlip(),
 origin:()=>raw?blipOrigin:'No base WAV loaded',
 bank:()=>raw?blipBuffers:[],
 snapshot:()=>({rpm:STATE.rpm,demand:throttleDemand(),throttle:STATE.throttle,
  gear:STATE.gear,load:wireSignals.get('engineLoad').read(),clutch:1-clutch,shifting:Boolean(shift),
  running:STATE.mode==='running',stopping:stopPending,r4:v15Using()}),
 async fixtureEngine(){
  if(STATE.mode!=='off')throw Error('Stop the engine first');
  await ensureAudio();
  if(!raw){
   const response=await fetch('../../../apex-composition-lab/stage-01/fixture/base.wav');
   if(!response.ok)throw Error('Generated engine fixture not found');
   await loadFile(await response.blob(),{fixture:true});
  }
  await startEngine();
 }
});
addEventListener('pagehide',()=>blipGraph.dispose());
histCommit();apexSessionSetup();apexWelcome();
if(new URLSearchParams(location.search).get('phase4')==='blip'){
 const button=$('exploreApex');button.textContent='Explore recorded blip';
 button.addEventListener('click',()=>blipGraph.open(),{once:true});
}
`.trimStart());
 return html;
}
