import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const sourcePath = '../../scientific-rebuild/fast-vehicle-poc/variable-terrain/';
const stagePath = '../../../apex-composition-lab/stage-02/';
const original = new URL(sourcePath + 'engine-sim-recorded-v9-electrobayan-z1-unified-library.html', import.meta.url);
const source = readFileSync(original, 'utf8');
assert.equal(createHash('sha256').update(source).digest('hex'),
  '941de0b432c07abd46eccf63d16c84b6803d914ec09c7f3d227cc2f7d78005fd', 'z1 reference bytes changed');
let html = source;
function edit(anchor, replacement) {
  assert.equal(html.split(anchor).length, 2, 'Missing or duplicate z1 seam: ' + anchor);
  html = html.replace(anchor, () => replacement);
}
edit('<head>', '<head>\n<base href="' + sourcePath + '">\n<link rel="stylesheet" href="' + stagePath + 'events.css">');
edit('<script src="apex-radio.js?v=z1-trace"></script>',
  '<script src="apex-radio.js?v=z1-trace"></script>\n<script src="' + stagePath + 'events.js"></script>');
edit('const apexSessionKey=\'APEX_V21_PATCH_SESSION\';', "const apexSessionKey='APEX_E03_COCKPIT_SESSION';");
edit("indexedDB.open('apex-acoustic-field-1',1)", "indexedDB.open('apex-e03-acoustic-field-1',1)");
html = html.replaceAll('APEX_V17_AUDIT_LEDGER_1', 'APEX_E03_AUDIT_LEDGER_1');
edit('if(z.to!==0&&z.old!==z.to)rbShift();', 'if(z.to!==0&&z.old!==z.to){rbShift();eventPatch?.engaged(z.to,z.old);}');
edit('wireFrame(dt,ts,elapsed);RADIO?.tick();', 'wireFrame(dt,ts,elapsed);eventPatch?.frame(ts);RADIO?.tick();');
edit('function init(){', 'let eventPatch;\nfunction init(){');
edit('apexSessionSetup();apexWelcome();})();', `apexSessionSetup();apexWelcome();
eventPatch=window.ApexEventPatch.install({
  nodes: {header:$('historyBar'), editor:WIRE19.panel.dialog, welcome:$('overlay'), explore:$('exploreApex')},
  audio:async()=>{await ensureAudio();return {context:AC,mixer:MASTER};},
  snapshot:()=>({rpm:wireSignals.get('rpmRaw').read(), torque:engineNetTorque,
    throttle:wireSignals.get('throttle').read(), load:wireSignals.get('engineLoad').read(),
    speed:wireSignals.get('speedPhysical').read()*3.6, gear:STATE.gear,
    clutch:STATE.gear?wireSignals.get('clutch').read():1-clutch, running:STATE.mode==='running',
    mode:STATE.mode, redline:REDLINE, extended:$('extendedRev').checked, assist:$('assist').checked}),
  drive:async()=>{
    await ensureAudio();
    if(!raw){
      const result=await fetch('../../../apex-composition-lab/stage-01/fixture/base.wav');
      if(!result.ok)throw Error('Could not load the generated engine fixture');
      await loadFile(await result.blob());
    }
    if(STATE.mode==='off')await startEngine();
  },
  stop:()=>stopEngine(), gear:requestGear, shift:relativeGear, bindHeld,
  throttle:down=>{if(down)keys.add('E03Throttle');else keys.delete('E03Throttle');throttleState();},
  clutch:down=>{clutchHeld=down;},
  extended:on=>{$('extendedRev').checked=on;$('extendedRev').dispatchEvent(new Event('input',{bubbles:true}));},
  assist:on=>{$('assist').checked=on;$('assist').dispatchEvent(new Event('input',{bubbles:true}));},
  map:wireMapValue, parseMIDI:eb9Parse
});})();`);
html = html.replace(/<title>[^<]+<\/title>/, '<title>APEX DYNO · Event Composition Lab</title>');
const output = new URL('./index.html', import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(output, 'utf8'), html);
else writeFileSync(output, html);
