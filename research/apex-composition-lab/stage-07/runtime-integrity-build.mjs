// Generated host patches for consumer ownership and tuning persistence.
export function runtimeIntegrityBuild(html, replace) {
  const edit = (before, after) => { html = replace(html, before, after); };
  const assets = '../../../apex-composition-lab/stage-07/';
  edit('<link rel="stylesheet" href="'+assets+'quantity-inspector.css?v=7.3">',
    '<link rel="stylesheet" href="'+assets+'quantity-inspector.css?v=7.3">\n'+
    '<script src="'+assets+'runtime-inspector.js?v=7.6"></script>\n'+
    '<link rel="stylesheet" href="'+assets+'runtime-inspector.css?v=7.6">');
  edit('let startupGate, productionListen, studioReturn, recordingReturn;', `let startupGate, productionListen, studioReturn, recordingReturn;
let runtimeInspector;
const masterSchedule = {target: undefined, at: undefined, smoothing: undefined, writtenAt: undefined};
function writeMaster(initial = false) {
 if (!MASTER) return;
 const requested = wireRead('vol') * .65;
 if (!Number.isFinite(requested) || (!initial && masterSchedule.target === requested)) return;
 const at = AC.currentTime;
 if (initial) MASTER.gain.value = requested;
 else MASTER.gain.setTargetAtTime(requested, at, .025);
 masterSchedule.target = requested;
 masterSchedule.at = at;
 masterSchedule.smoothing = initial ? 0 : .025;
 masterSchedule.writtenAt = performance.now();
}`);
  edit("MASTER=AC.createGain();MASTER.gain.value=wireRead('vol')*.65;seqGateInit();",
    'MASTER=AC.createGain();writeMaster(true);seqGateInit();');
  edit("document.documentElement.style.setProperty('--vol',v*100+'%');if(MASTER)MASTER.gain.setTargetAtTime(wireRead('vol')*.65,AC.currentTime,.025);",
    "document.documentElement.style.setProperty('--vol',v*100+'%');");
  edit(",\n {ids:['vol'],apply:()=>{if(MASTER)MASTER.gain.setTargetAtTime(wireRead('vol')*.65,AC.currentTime,.025)}}", '');
  edit("if(ids.some((id,i)=>previous[index][i]!==(readings.get(id)?.receiving?values.get(id):undefined)))apply();\n }\n}",
    `if(ids.some((id,i)=>previous[index][i]!==(readings.get(id)?.receiving?values.get(id):undefined)))apply();
 }
 // Manual inputs and cable overrides reach this single consumer after evaluation.
 writeMaster();
 runtimeInspector?.evaluated();
}`);
  edit("$('eb7Apply').addEventListener('click',()=>{\n const a=$('eb7Degrees').value.split(',').map(x=>x.trim()),d=[...new Set(a.map(Number))].sort((x,y)=>x-y);\n if(a.some(x=>!x)||d.some(x=>!Number.isFinite(x)||x<0||x>=1200)||d[0]!==0||d.length<2||d.length>24){$('eb7Info').textContent='Enter 2–24 distinct cents values including 0, below 1200.';return;}\n EB7.custom=['custom','Custom',d,[0,d[1],d[Math.floor(d.length/2)],d.at(-1)],[...d,1200,...d.slice(1).reverse(),0]];[...EB7.custom[3],-1200].forEach((c,i)=>$('eb7Cents'+i).value=c);EB7.epoch=EB7.clock;$('eb7Info').textContent='Custom scale applied.';\n});",
    `function eb7NormalizeDegrees(input) {
 if (!Array.isArray(input) || input.some(x => !Number.isFinite(x) || x < 0 || x >= 1200)) return null;
 const degrees = [...new Set(input)].sort((a,b) => a - b);
 return degrees[0] === 0 && degrees.length >= 2 && degrees.length <= 24 ? degrees : null;
}
function eb7ParseDegrees(text) {
 if (typeof text !== 'string' || text.length > 512) return null;
 const terms = text.split(',').map(x => x.trim());
 return terms.every(Boolean) ? eb7NormalizeDegrees(terms.map(Number)) : null;
}
const eb7CustomChord = d => [0,d[1],d[Math.floor(d.length/2)],d.at(-1)];
function eb7SetCustom(degrees) {
 EB7.custom = ['custom','Custom',degrees,eb7CustomChord(degrees),
  [...degrees,1200,...degrees.slice(1).reverse(),0]];
 [...EB7.custom[3],-1200].forEach((c,i) => $('eb7Cents'+i).value = c);
 EB7.epoch = EB7.clock;
 $('eb7Info').textContent = 'Custom scale applied.';
}
$('eb7Apply').addEventListener('click',()=> {
 const degrees = eb7ParseDegrees($('eb7Degrees').value);
 if (!degrees) {
  $('eb7Info').textContent = 'Enter 2–24 distinct cents values including 0, below 1200.';
  return;
 }
 eb7SetCustom(degrees);
});`);

  edit("return {schema_version:1,version:'electrobayan-v17',app_version:'z1',wireGraph:wireExportGraph()",
    "return {schema_version:1,version:'electrobayan-v17',app_version:'z1',tuning:{version:1,v7Custom:EB7.custom?.[2].slice()??null},wireGraph:wireExportGraph()");
  edit('function presetTranslate(raw){', `// The ratio selector is the value consumed by V2/V6. Cents are its display.
const eb6RestoreRatio = (id,value) => /^eb2VoiceRatio[0-3]$/.test(id) &&
 typeof value === 'string' && value.trim() !== '' && Number(value) >= .25 && Number(value) <= 4;
function presetCustomDegrees(preset) {
 if (Object.hasOwn(preset,'tuning')) {
  const tuning = preset.tuning;
  if (tuning?.version !== 1) throw Error('Unsupported tuning state');
  if (tuning.v7Custom === null) return null;
  if (!Array.isArray(tuning.v7Custom) || tuning.v7Custom.length > 24) throw Error('Invalid committed custom degrees');
  const degrees = eb7NormalizeDegrees(tuning.v7Custom);
  if (!degrees || degrees.length !== tuning.v7Custom.length) throw Error('Invalid committed custom degrees');
  return degrees;
 }
 // Old presets stored only factory selection, draft text and voice offsets.
 // Infer the committed custom scale only when the generated chord is still present.
 const saved = preset.settings, factory = EB7_MAP.get(saved.eb7Scale);
 const degrees = eb7ParseDegrees(saved.eb7Degrees);
 if (!degrees || !factory || degrees.join(',') === factory[2].join(',')) return null;
 const chord = [...eb7CustomChord(degrees),-1200];
 return chord.every((c,i) => typeof saved['eb7Cents'+i] === 'string' &&
   saved['eb7Cents'+i].trim() !== '' && Number(saved['eb7Cents'+i]) === c) ? degrees : null;
}
function presetTranslate(raw){`);
  edit("else if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===val)){delete v[k];notes.push(k+' unavailable selection: '+val)}",
    "else if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===val)&&!eb6RestoreRatio(k,val)){delete v[k];notes.push(k+' unavailable selection: '+val)}");
  edit(' return {p,notes};\n}\nfunction presetImport',
    ` if (!Object.hasOwn(p,'tuning') && presetCustomDegrees(p)) notes.push('Recovered V7 custom scale from saved degrees and chord offsets');
 return {p,notes};
}
function presetImport`);
  edit("const patch=p.wireGraph===undefined?wirePrepareLegacy(p.wires,p.wireInputs):wirePrepareGraph(p.wireGraph);",
    "const v7Custom=presetCustomDegrees(p);\n const patch=p.wireGraph===undefined?wirePrepareLegacy(p.wires,p.wireInputs):wirePrepareGraph(p.wireGraph);");
  // Graph-only fast paths must not bypass a tuning change when the displayed draft is unchanged.
  html = html.replaceAll("['settings','analysis','vehicle'].every", "['settings','analysis','vehicle','tuning'].every");
  edit("  // Apply selector handlers first; they may modify related controls. Replay saved values afterwards.\n",
    `  // Apply selector handlers first; they may modify related controls. Replay saved values afterwards.
  for (const [e,val] of entries) if (eb6RestoreRatio(e.id,val)) eb6SetRatio(Number(e.id.at(-1)),Number(val));
`);
  // Canonicalize historical numeric strings such as "1.200" before using select membership.
  edit("const entries=settingElements().filter(e=>Object.hasOwn(p.settings,e.id)).map(e=>[e,p.settings[e.id]]);",
    "const entries=settingElements().filter(e=>Object.hasOwn(p.settings,e.id)).map(e=>{\n  const value=p.settings[e.id];\n  return [e,eb6RestoreRatio(e.id,value)?String(Number(value)):value];\n });");
  edit("  for(const [e,val] of entries)set(e,val);\n  for(const [e,val] of entries)if(!/^ratio",
    `  if (v7Custom) {
   eb7SetCustom(v7Custom);
   if (!Object.hasOwn(p.settings,'eb7Degrees')) $('eb7Degrees').value=v7Custom.join(',');
  } else if (Object.hasOwn(p,'tuning') && EB7.custom) eb7Choose();
  for(const [e,val] of entries)set(e,val);
  if (entries.some(([element])=>/^eb(2VoiceRatio|6VoiceCents)[0-3]$/.test(element.id))) eb6Sync();
  for(const [e,val] of entries)if(!/^ratio`);

  edit(" if(EB.bus&&AC)EB.bus.gain.setTargetAtTime(0,AC.currentTime,.035);",
    ` if(EB.bus&&AC){
  const now=AC.currentTime;
  EB.bus.gain.setTargetAtTime(0,now,.035);
  runtimeInspector?.scheduled('ebLevel',0,now,.035);
 }`);
  edit("  EB.bus.gain.setTargetAtTime(0,now,.035);ebRelease();",
    "  EB.bus.gain.setTargetAtTime(0,now,.035);runtimeInspector?.scheduled('ebLevel',0,now,.035);ebRelease();");
  edit(" EB.bus.gain.setTargetAtTime(wireRead('ebLevel')*expression,now,.04);",
    ` const target=wireRead('ebLevel')*expression;
 EB.bus.gain.setTargetAtTime(target,now,.04);
 runtimeInspector?.scheduled('ebLevel',target,now,.04);`);
  edit(" if(COAST.g&&AC)COAST.g.gain.setTargetAtTime(v*COAST.scale,AC.currentTime,.045);",
    ` if(COAST.g&&AC){
  const target=v*COAST.scale,now=AC.currentTime;
  COAST.g.gain.setTargetAtTime(target,now,.045);
  runtimeInspector?.scheduled('coastLevel',target,now,.045);
 }`);
  for (const [field, node, factor] of [['Level','bus','.9'],['Imprint','imprint','.48'],['Resonance','res','.65']]) {
    edit(` set(RB.${node}.gain,on?RB.pressure*rbV('${field}')*${factor}:0);`, ` const target${field}=on?RB.pressure*rbV('${field}')*${factor}:0;
 set(RB.${node}.gain,target${field});
 runtimeInspector?.scheduled('rb${field}',target${field},now,.045);`);
  }

  edit(' quantityInspector?.render(id,selected);',
    ` quantityInspector?.render(id,selected);
 const observed=selected?.target??id;
 if(runtimeInspector?.has(observed))ui.list.append(wireButton('Inspect parameter ownership',()=>runtimeInspector.open(observed)));
`.trimEnd());
  edit('histCommit();apexSessionSetup();apexWelcome();',
    `const runtimeConsumers = {
 vol:{name:'Master GainNode',sample:()=>MASTER?.gain.value,schedule:masterSchedule,
  describe:'Effective gain × 0.65. Web Audio follows the scheduled target with 25 ms time constant.'},
 ebLevel:{name:'Primary Bayan foundation bus',sample:()=>EB.bus?.gain.value,
  describe:'Effective gain × foundation expression. Legacy voices and the unified extension also use this control on separate paths.'},
 coastLevel:{name:'Road texture bus',sample:()=>COAST.g?.gain.value,
  describe:'Effective gain × smoothed blend × recording normalization. Inactive or missing audio can leave this bus silent or unavailable.'},
 rbLevel:{name:'Right-hand reed bus',sample:()=>RB.bus?.gain.value,
  describe:'Effective amount × pressure × 0.90, gated by layer and bank availability.'},
 rbImprint:{name:'Right-hand imprint bus',sample:()=>RB.imprint?.gain.value,
  describe:'Effective amount × pressure × 0.48, gated by layer and bank availability.'},
 rbResonance:{name:'Right-hand resonance bus',sample:()=>RB.res?.gain.value,
  describe:'Effective amount × pressure × 0.65, gated by layer and bank availability.'}
};
runtimeInspector=window.ApexRuntimeInspector.install({
 mount:$('wire19Open'), consumers:runtimeConsumers,
 controls:WIRE19.controls, label:wireLabel, quantity:wireQuantity, read:wireRead, manual:wireManual,
 reading:id=>WIRE19.readings.get(id),
 driver:id=>WIRE19.incoming.get(id)?.[0], candidate:id=>WIRE19.values.get(id),
 context:()=>AC?.state??'not initialized'
});
histCommit();apexSessionSetup();apexWelcome();
if(new URLSearchParams(location.search).get('phase3')==='diagnostics'){
 const exploreButton=$('exploreApex');
 exploreButton.textContent='Explore parameter ownership';
 exploreButton.addEventListener('click',()=>runtimeInspector.open('vol'),{once:true});
}`);
  return html;
}
