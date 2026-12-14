"""Populate the browseable audit from the previous crosswalk and the fresh Stage 07 probe."""
import collections
import csv
import json
import os
import pathlib
import re

here = pathlib.Path(__file__).resolve().parent
lab = here.parent
stage = lab / 'stage-07'
host = stage / 'index.html'
probe = json.loads(pathlib.Path(os.getenv('CONTROL_PROBE_OUTPUT','/tmp/apex-stage07-control-probe.json')).read_text())
registry = probe['registry']
prefix = 'window.features='
previous = (lab / 'stage-07-proposal-d/matrix.js').read_text()
prior = json.JSONDecoder().raw_decode(previous.split(prefix, 1)[1])[0]
paths = json.loads((here / 'control-paths.json').read_text())
refs = {}
for p in [host, *stage.glob('*.js'), * (lab / 'stage-06').glob('*.js')]:
    refs[str(p.relative_to(lab))] = p.read_text().splitlines()

def relevant_lines(key, source):
    """Literal references are navigation aids, not a dataflow proof."""
    try:
        filename = source.split(':',1)[0].split('#',1)[0]
        candidates = list(dict.fromkeys([filename,'stage-07/index.html','stage-07/studio.js','stage-07/editor.js','stage-07/sound-library.js']))
        literal = re.compile(r"""(['"`])"""+re.escape(key)+r'\1')
        hits = [f'{f}:{i}' for f in candidates for i,line in enumerate(refs.get(f,[]),1)
                if key in line and len(line)<8000 and literal.search(line)]
        return ' · '.join(hits[:8])
    except ValueError:
        return ''

def consumer_evidence(key, reference_string):
    if not reference_string:
        return ''
    out = []
    for ref in reference_string.split(' · '):
        file,line = ref.rsplit(':',1)
        source = refs[file][int(line)-1]
        if len(source)>8000 or not re.search(r'wireRead|addEventListener|\.value|\.checked|oninput|onchange|onclick', source):
            continue
        i=source.find(key)
        excerpt = source[max(0,i-85):i+178].strip()
        out.append(ref+' '+excerpt)
    return '\n'.join(out[:4])

def family(key, name, number, category, identifier):
    if identifier.startswith('r4-'):
        return 'r4'
    if identifier.startswith('studio-') or 85<=number<=100 or number in [111,112,113,114,115]:
        return 'studio'
    if identifier.startswith(('wire-','signal-')) or 101<=number<=110:
        return 'wire'
    if re.match(r'^eb8',key):
        return 'drone'
    if re.match(r'^eb7',key):
        return 'maqam'
    if number in [17,18,19,20]:
        return 'preset'
    if number in range(2,17) or number in [81,92]:
        return 'library'
    if number in [21,46,47]:
        return 'startup'
    if number in [22,23,24,25,26,29,31,32,33,34,35]:
        return 'powertrain'
    if number in [27,28,36,37]:
        return 'gear'
    if number==38:
        return 'carrier-blend'
    if number in [39,41]:
        return 'duration-sandbox'
    if number==40:
        return 'r4'
    if number==1:
        return 'navigation'
    if number in [116,124]:
        return 'diagnostic'
    if number==120:
        return 'radio'
    if number==121:
        return 'legacy-morph'
    if number==122:
        return 'legacy-voice'
    if number in [42,43]:
        return 'labour'
    if number==44:
        return 'fx'
    if number==45:
        return 'environment'
    if number in [49,51,54]:
        return 'manual'
    if number in [50,52,53]:
        return 'right'
    if number==55:
        return 'road'
    if 57<=number<=64:
        return 'space'
    if number==30 or 65<=number<=78:
        return 'spectrum'
    if 79<=number<=83:
        return 'midi'
    if number==84:
        return 'cathedral'
    if 117<=number<=119:
        return 'rail'
    if key in registry['controls']:
        return 'wire'
    if re.match(r'^(loadHigh|highFile)',key):
        return 'carrier-blend'
    if re.match(r'^(load|library|sound|startBtn)',key):
        return 'library'
    if re.match(r'^(ratio|gear|clutch|brake|ec)',key):
        return 'gear'
    if re.match(r'^v15',key):
        return 'r4'
    if re.match(r'^r16',key):
        return 'rail'
    if re.match(r'^(spec|r2|rad)',key):
        return 'spectrum'
    return ''

# Exact per-control and hidden behaviour audit. Values here override family associations.
exact = {
 'vol':dict(
   inputs='Manual vol range (ratio), optional WIRE19 effective value, active MASTER node',
   outputs='MASTER.gain (linear coefficient) and final mix; readout uses manual slider',
   operation='Input handler renders readout from manual v, schedules wireRead("vol") × .65, and wireAudioGroups reapplies at changes in receiving state or receiving value. Both target .025 s smoothing.',
   consequence='Sets level after the principal audio mix. Audible change depends on current signal and route.',
   execution='Input event or WIRE19 frame when effective route changes; Web Audio scheduling in AudioContext seconds.',
   equivalent='WIRE19 can set the host target. Studio Gain inside a patch does not own the host master.',
   conflict='Input handler reads wireRead, which can return the cached computed value. With vol used only as a source in an outgoing graph, MASTER can lag the slider by an edit. Incoming drivers replace effective value but preserve the base.',
   implementationRecommendation='Retain as fundamental infrastructure',
   verification='Chromium input event measured gain target at .4 ⇒ .26 and .025 s constant. WIRE19 reapply branch source-traced.',
   source='stage-07/index.html:2127',behavior='master'),
 'ebLevel':dict(
   inputs='Manual ebLevel control, optional WIRE19 binding, left bank and engine state',
   outputs='Primary Bayan gain in foundation path; used by alternate primary algorithms',
   operation='Controls primary layer level through wireRead("ebLevel"). This value is distinct from the EB7 bus return and right-manual RB gain.',
   consequence='Changes left/primary contribution when active. It cannot replace right-manual balance or body gain.',
   conflict='A WIRE19 replace connection can mask slider changes. EB7 mixer and independent right-hand layers offer additional gain stages.',
   verification='Chromium startup/default snapshot and WIRE19 registry; source consumer references. No PCM equivalence asserted.',
   behavior='bayan-left'),
 'rbLevel':dict(
   inputs='RB pressure, rbLevel (manual or WIRE19), right bank loaded and running enabled',
   outputs='RB.bus.gain',
   operation='Set bus gain to pressure × rbLevel × .9 when active, else 0. This is not an imprint or resonance trim.',
   execution='rbUpdate() at ≥30 ms spacing; default target smooth .045 s.',
   conflict='WIRE19 replace input can override manual base. The host pressure and normalization still feed the rendered voices.',
   source='stage-07/index.html:6777',behavior='bayan-right'),
 'rbResonance':dict(
   inputs='RB pressure, rbResonance (manual or WIRE19), rbOn, bank state',
   outputs='RB.res.gain',
   operation='Resonance return gain = pressure × rbResonance × .65 when active, else 0.',
   conflict='Coupling macro updates this base. WIRE19 can route an effective value above the base. Imprint is a distinct return.',
   source='stage-07/index.html:6777',behavior='bayan-right'),
 'rbImprint':dict(
   inputs='RB pressure, rbImprint (manual or WIRE19), rbOn, bank state',
   outputs='RB.imprint.gain',
   operation='Imprint return gain = pressure × rbImprint × .48 when active, else 0.',
   conflict='Coupling macro can set it to zero at startup even though markup has a nonzero default. WIRE19 can replace the resulting manual setting.',
   source='stage-07/index.html:6777',behavior='bayan-right'),
 'v12Couple':dict(
   inputs='Coupling selector and v12Coupling amount',
   outputs='rbResonance and rbImprint manual settings',
   operation='writes full amount to selected branch, splits half each for Combined, zeros the other branch in single-branch mode.',
   conflict='Individual edits can diverge until next macro write. Preset restore dispatches selector actions before replaying stored numerical settings.',
   source='stage-07/index.html:6902',behavior='bayan-right'),
 'labourDrive':dict(
   inputs='Manual drive ratio, hardcoded labour target and optional routed WIRE19 effective drive',
   outputs='updateLabour() trigger → labourSmooth',
   operation='When a WIRE19 route actively drives this field, trigger=drive. Otherwise trigger=max(manualDrive, computed strain).',
   conflict='An active graph replaces the learned source rule for this specific destination. A zero manual value cannot defeat auto strain.',
   source='stage-07/index.html:1896',behavior='load-lug'),
 'envDistance':dict(
   inputs='Manual or wire metres, ENV_PRESETS and audio sample rate',
   outputs='Environment low-pass cutoff and distance gain',
   operation='Clamp distance [1,20]; cutoff=max(1200,presetCut/(1+.045*(distance−1))) then cap at .48×sampleRate; gain=distance^−.85.',
   conflict='WIRE19 replace target overrides the manual base when present. Acoustic scene coordinates are a different distance calculation.',
   source='stage-07/index.html:1833',behavior='environment'),
 'acousticTarget':dict(
   inputs='Current selected source/receiver and Acoustic Editor navigation',
   outputs='Editor target; determines the coordinates subsequent edits write',
   operation='Changes editing scope, not the coordinate values by itself.',
   conflict='Same coordinate fields act on different model objects as target changes.',
   source='stage-07/index.html:7153',behavior='space-geometry'),
 'key':dict(
   operation='The startup scheduler consumes the key clip and its placement from the startup configuration.',
   limitations='Scope association only. Specific key control needs individual verification.'
 )
}
exact.update(json.loads((here/'control-specifics.json').read_text()))
strong = {'vol'} if probe['checks'].get('masterAudioTarget',{}).get('value') == .26 else set()
if 'vol' not in strong:
    exact['vol']['verification'] = 'Specific source trace; see conflict measurements for graph-aware slider edge cases.'
if 'maqam' in probe['checks']:
    exact['eb7Play']['verification'] = 'Chromium live fixed 220 Hz/Rast/chord/sine, voice cents changed to 137, target matched 220 × 2^(137/1200) within 1e−9 Hz. Actual sound quality untested.'
    strong.add('eb7Play')

def implementation(path, identifier, old):
    if path in ['library','preset','powertrain','gear','spectrum']:
        return 'Retain as fundamental infrastructure'
    if path in ['r4','']:
        return 'Requires further investigation'
    if identifier.startswith(('studio-','wire-','signal-')):
        return 'Retain as a reusable processing primitive'
    if path in ['right','rail','cathedral','manual','fx','space','midi','startup','labour']:
        return 'Retain as a reusable processing primitive'
    return 'Reconstruct after extending the node system'

def placement(number, path, identifier):
    if number in [21,22,23,24,25,26,27,28,48,49]:
        return 'Retain on Main'
    if 2<=number<=20 or number in [29,30,50,55,57,58,59,65,66,74,78]:
        return 'Make optionally visible on Main'
    if identifier.startswith(('studio-','wire-')) or path in ['studio','wire']:
        return 'Move to a node inspector'
    if path in ['maqam','drone'] and number not in [56]:
        return 'Replace with an exposed node-group parameter'
    if path in ['manual','right','rail','cathedral'] and number not in [50,52]:
        return 'Replace with an exposed node-group parameter'
    if path in ['r4','']:
        return 'Requires user decision'
    return 'Move to an advanced configuration area'

def browser_for(row):
    if row['id'].startswith('r4-'):
        return probe['r4'].get(row['key'])
    if row['id'].startswith('param-'):
        return probe['host'].get(row['key'])
    return None

def present(value):
    if value is None or value=='':
        return '—'
    if isinstance(value,(dict,list,bool)):
        return json.dumps(value,ensure_ascii=False,separators=(',',':'))
    return str(value)

def visual_reference(path):
    screenshot = {'wire':'inspector','studio':'studio','library':'library','space':'listener',
                  'spectrum':'frozen','powertrain':'drive','gear':'drive','manual':'mix',
                  'right':'mix','preset':'library','navigation':'startup'}.get(path)
    if not screenshot:
        return ''
    return ('https://quantumether.github.io/VerletDrift/research/apex-composition-lab/'
            f'stage-07-ui-research/screenshots/current/1440x960/{screenshot}.jpg')

def enrich(old):
    identifier,key,source = (old[k] for k in ('id','key','source'))
    number = int(re.match(r'^\d+',old['prior']).group()) if re.match(r'^\d+',old['prior']) else 0
    meta = browser_for(old)
    wire = registry['controls'].get(key)
    settings = registry['settings']
    analysis = registry['analysis']
    path = family(key,old['name'],number,old['category'],identifier)
    summary = paths.get(path, [])
    if not summary:
        summary = [
          old['dependencies'] or 'Not established',
          'Not established per control',
          'No independent execution trace yet. Prior label: '+old['interaction'],
          'Not verified at audio or simulation output',
          'Per-control execution unresolved',
          'No equivalent demonstrated',
          source,
          ''
        ]
    inputs,outputs,operation,consequence,execution,equivalent,path_anchor,behavior=summary
    prev_unit = old['unit']
    if wire:
        role = 'target and source' if wire.get('target') else 'source only'
        equivalent += ' Stock WIRE19 '+role+' '+key+' ('+present(wire.get('unit'))+').'
        if prev_unit == '—' and wire.get('unit'):
            prev_unit=wire['unit']
    conflict = 'Read/write conflicts not established for this specific row.'
    if wire and wire.get('target'):
        conflict = 'WIRE19 destination clamp and replace semantics can mask the manual base while the route supplies a value. Supporting node fan-in does not authorize multiple destination writers.'
    limits = 'Operation and consequence are at family level. Undo, assets and audio equivalence require per-control verification.'
    step = '—'
    current = '—'
    default = old['default']
    bounds = old['range']
    values = ''
    browser_states = ''
    source_refs = relevant_lines(key,source) if re.fullmatch(r'[\w-]+',key) else ''
    first_evidence = 'Inherited from Proposal D. Current source references indexed.'
    kind = 'editor operation'
    if meta:
        kind = 'view/monitor' if meta['tag']=='CANVAS' else 'adjustment' if meta['tag'] in ['INPUT','SELECT','TEXTAREA'] and meta['type']!='file' else 'user action'
        first_evidence = 'Chromium inspected live control metadata. Runtime effects are unverified unless explicitly identified.'
        if meta.get('min') or meta.get('max'):
            bounds = present(meta.get('min'))+'…'+present(meta.get('max'))
        step = present(meta.get('step'))
        if meta['type']=='range' and step=='—':
            step = '1 (browser default)'
        values = ' | '.join(o['value']+' = '+o['label'] for o in meta.get('options') or [])
        current = present(meta.get('value'))
        if current!='—':
            default = current if meta.get('observedIn')=='startup' else old['default']
        browser_states = ', '.join(meta['visible'])
        if not meta['visible']:
            limits += ' Present in DOM, but not CSS-visible during snapshots. Applicability unverified.'
    elif identifier.startswith(('studio-','wire-','signal-')):
        kind = 'graph definition'
        first_evidence = 'Published model/registry and source. Connection and rendering capability varies by node.'
    if key in settings:
        persist = 'Host preset settings.'+key+'; opening preset replays selectors then saved values.'
        default = present(settings[key])
    elif key in analysis:
        persist = 'Host preset analysis.'+key
        default = present(analysis[key])
    elif meta and meta['type']=='file':
        persist = 'Session asset/file handle; file bytes excluded from global settings snapshot.'
    elif identifier.startswith('studio-'):
        persist = 'Studio patch node type and serialized params; applies to fields within declared type.'
    elif identifier.startswith('wire-'):
        persist = 'WIRE19 graph schema: node configuration; runtime history is not part of a preset.'
    else:
        persist = old['persistence']
    if path=='r4':
        limits = 'Embedded or host R4 integration. A field can be present, locked or delegated; per-field consumer and active effect require an eligible R4 pack.'
    if not path:
        limits = 'Requires a fresh per-feature implementation trace. Definition or presence alone cannot establish use.'
    recommendation = implementation(path,identifier,old)
    row = dict(
        id=identifier,name=old['name'],category=old['category'],kind=kind,location=old['location'],
        source=source,links=source_refs,downstreamSource=path_anchor,key=key,owner=old['owner'],
        unit=prev_unit,range=bounds,step=step,default=default,observed=current,options=values,
        availability=old['availability'],visibleIn=browser_states,shortcut=old['shortcut'],inputs=inputs,outputs=outputs,
        consumerEvidence=consumer_evidence(key,source_refs),
        operation=operation,consequence=consequence,execution=execution,persistence=persist,equivalent=equivalent,
        conflict=conflict,interfaceRecommendation=placement(number,path,identifier),
        implementationRecommendation=recommendation,verification=first_evidence,
        confidence='Medium (family trace)' if path and path!='r4' else 'Low (investigate)',limitations=limits,
        behavior=behavior,prior=old['prior'],
        visual=visual_reference(path),
        handlers='\n'.join(event+': '+fn for event,fn in (meta or {}).get('handlers',[])[:3]))
    if meta and meta['name'] and (row['name']==key or len(row['name'])<=4):
        row['name']=meta['name']
    if identifier in ('studio-gain','studio-gain-gain'):
        row['behavior']='studio-gain-staging'
    behavior_exact = {
      'engine':'pedal-demand','pedal':'pedal-demand','powerBtn':'engine-startup',
      'vol':'master','coastFile':'sound-library','knobFile':'sound-library',
      'sourceFile':'engine-decode','loadOther':'engine-decode','highFile':'engine-banks',
      'ebFile':'sound-library','rbFolder':'sound-library','eb9File':'score-transport',
      'labourDrive':'load-lug','v12Couple':'bayan-coupling','v12Coupling':'bayan-coupling',
      'v15Blips':'transient-blip','v15Backend':'legacy-backend-toggle','retroSave':'audio-capture',
      'specExport':'audio-capture','eb7Capture':'bayan-harmonic-resynthesis',
      'eb3Donor':'bayan-spectral-eq','eb4Preset':'bayan-harmonic-resynthesis',
      'eb5Length':'bayan-texture','rbLevel':'bayan-right','cabinMix':'cabin-route',
      'v15State':'engine-r4','acousticOpen':'space-geometry','specSource':'spectral-monitor',
      'specOn':'spectral-monitor','specSmooth':'spectral-monitor',
    }
    if row['behavior']=='maqam-voice':
        if re.match(r'^eb7(?:Tonic|Ratio|Register|RootMode|Scale|Apply|Degrees)$',key):
            row['behavior']='maqam-root'
        elif re.match(r'^eb7(?:Play|Tempo|Spread)$',key):
            row['behavior']='maqam-score'
    elif key in ('clutchPedal','throttle-lag','autoLaunch'):
        row['behavior']='clutch-solver'
    if key in exact:
        row.update(exact[key])
        row['verification']=exact[key].get('verification','Specific source trace. Browser metadata corroborates the field when mounted. No output equivalence claim.')
        row['confidence'] = 'High (observed numerical output)' if key in strong else 'High (specific source trace)'
        row['limitations'] = 'Per-control source trace. Device playback and musical equivalence unverified.'
    if number in [17,18,19,20]:
        row['behavior']='host-preset'
    if number in [79,80,81]:
        row['behavior']='score-transport'
    if number==75:
        row['behavior']='analysis-calculus'
    if path=='wire' and identifier.startswith('param-'):
        row['behavior']='wire-destination'
    if path=='library':
        row['behavior']='sound-library'
    if path=='spectrum' and number not in [75,76,77,78]:
        row['behavior']='spectral-monitor'
    if number==107:
        row['behavior']='typed-derivative'
    if path=='radio':
        row['behavior']='dispatcher'
    if number==36 or number==37:
        row['behavior']='shift-sounds'
    if path=='cabin' or number==57:
        row['behavior']='cabin-route'
    if path=='space' and number in [63,64]:
        row['behavior']='spatial-output'
    if number==120:
        row['behavior']='dispatcher'
    if identifier.startswith('signal-'):
        formula={
          'rpmRaw':('STATE.rpm while running; zero otherwise.','RPM','engine-loop'),
          'rpm':('Clamp running RPM / 10000 to [0,1]. This ratio is tied to 10,000 RPM and is not a generic unit conversion.','ratio','engine-loop'),
          'engineLoad':('Read engineDriveLoad while running, else zero. Combines torque/fullTorque, gearing, clutch and throttle gates.','ratio','load-lug'),
          'speedPhysical':('Read absolute STATE.speed. Direction is discarded.','m/s','powertrain'),
          'speed':('Clamp abs(speed) × 3.6 / 200 to [0,1]. Saturates above 200 km/h.','ratio','powertrain'),
          'throttle':('Read smoothed STATE.throttle while running, else zero. Not the raw key/pointer demand.','ratio','pedal-smoothing'),
          'clutch':('Read 1−clutch only while running and in gear, else zero. Engagement is not raw pedal travel.','ratio','clutch-solver'),
          'upshift':('Boolean as a number. Running and pending shift context indicates forward ratio step, with both old and target forward.','ratio','gearbox-shift'),
        }.get(key)
        if formula:
            operation,unit,behavior=formula
            row.update(operation=operation,unit=unit,behavior=behavior,source='stage-07/index.html:3358',
                downstreamSource='stage-07/index.html:3775',inputs='Runtime host state',
                outputs='WIRE19.values stock source; Studio can read through an explicit bridge.',
                consequence='Changes the observed scalar for downstream controls.',
                confidence='High (specific source trace)',
                verification='Direct stock reader and evaluator source, plus runtime registry survey.',
                persistence='Stock source definition only. Current values are transient.',
                execution='Sampled during WIRE19 wireEvaluate() when graph or panel is active.',
                limitations='No hardware-level sampling or independent render comparison for this stock signal.')
    if key in behavior_exact:
        row['behavior']=behavior_exact[key]
    return row

rows = [enrich(x) for x in prior]
existing = {(r['kind'],r['key']) for r in rows}
ids = {r['id'] for r in rows}
for doc,tag in [('host','param'),('r4','r4')]:
    for key, meta in probe[doc].items():
        identifier = tag+'-'+key
        if identifier in ids or meta['type']=='hidden' or any(r['key']==key and r['kind']!='graph definition' for r in rows):
            continue
        if meta['tag'] not in ['INPUT','SELECT','BUTTON','TEXTAREA','CANVAS','SUMMARY'] and meta['type'] not in ['checkbox','range']:
            continue
        if not re.fullmatch(r'[\w-]+',key):
            continue
        source = 'stage-07/index.html#'+key if doc=='host' else 'stage-07/index.html:7741'
        anchor = re.compile(r'id=["\']'+re.escape(key)+r'["\']')
        for f,lines in refs.items():
            match = next((i for i,line in enumerate(lines,1) if len(line)<12000 and anchor.search(line)), None)
            if match and doc=='host':
                source = f+':'+str(match)
                break
        rows.append(enrich(dict(id=identifier,name=meta['name'] or key,category='Advanced' if doc=='r4' else 'Fresh census',location=meta['section'],
            source=source,key=key,owner='DG R4 embedded frame' if doc=='r4' else 'Stage 07 host or integration module',
            unit='—',range='—',default='—',dependencies=meta['parent'] or 'Unresolved',availability='Discovered in '+meta['observedIn'],
            shortcut='—',persistence='Not established',interaction='Live DOM '+meta['type'],prior='Fresh census')))
        ids.add(identifier)
for key,name,profile,fact,anchor in [
 ('throttle-lag','Raw demand to simulated throttle','powertrain','Smooths raw target by 45 ms attack or 25 ms release. Shift assist can scale the target before smoothing.','stage-07/index.html:2069'),
 ('load-gate','Engine load gating','labour','Returns zero if neutral, clutch disengagement ≥.995 or throttle ≤.03. Otherwise normalized torque and a half-throttle window multiply.','stage-07/index.html:1869'),
 ('room-tail','Generated room kernel','fx','makeRoom() allocates two channels at round(sampleRate×seconds) samples, fixed seed 74291, noise multiplied by .30×(1−u)^3.','stage-07/index.html:1847'),
 ('mixer-priority','WIRE19 destination precedence','wire','Unmuted connected output replaces manual value and is clamped; no valid value falls back to manual. Legacy branch contains distinct manual-plus-envelope term.','stage-07/index.html:3775'),
 ('right-voice-hold','Right reed voice hold and release','right','Rank boost .045 for existing voices. Keep top 12 with weight >.025, release nonselected voices after .35 s unless count >24; maximum 24 active records.','stage-07/index.html:6777'),
 ('retune-window','Sampled V7 note pitch eligibility','maqam','V7 sample playback requires ratio .28…3 against selected anchor. Sample mode picks from ≥75% purity. Reed fallback applies when no eligible buffer.','stage-07/index.html:3233'),
 ('cabin-route-gate','Cabin route state','space','Original mode bypasses model geometry. Insert switches and coordinate paths are host routing policy.','stage-07/index.html:7200'),
 ('analysis-capture-gate','Analysis refresh and hidden rendering','spectrum','Capture checks visibility/context and enabled slider. Raster path has a 65 ms minimum separation; FPS selector is not an audio scheduler.','stage-07/index.html:7630')
]:
    spec=paths[profile]
    row=enrich(dict(id='implicit-'+key,name=name,category='Hidden behavior',location='Runtime without separate control',
        source=anchor,key=key,owner='Host / '+profile,unit='—',range='—',default='—',dependencies=spec[0],
        availability='When host path active',shortcut='—',persistence='Algorithm constants; no separate persisted field',interaction=fact,prior='Source tracing'))
    row.update(kind='implicit behavior', inputs=spec[0],outputs=spec[1],operation=fact,consequence=spec[3],execution=spec[4],
               equivalent=spec[5],downstreamSource=anchor,behavior=spec[-1],confidence='High (specific source trace)',
               verification='Read source. Output equivalence untested.',limitations='No dedicated control. Manual parameter dependencies may still be exposed.')
    rows.append(row)

assert len({r['id'] for r in rows}) == len(rows)
compact=json.dumps(rows,ensure_ascii=False,separators=(',',':'))
(here/'controls.js').write_text('window.auditControls='+compact+';\n')
(here/'controls.json').write_text(compact+'\n')
with (here/'controls.csv').open('w',encoding='utf-8',newline='') as out:
    writer=csv.DictWriter(out, fieldnames=list(rows[0]),lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
totals=lambda k:dict(collections.Counter(r[k] for r in rows))
results = dict(
    browser=probe['chromium'],verifiedRevision=probe['revision'],visits=probe['visits'],checks=probe['checks'],errors=probe['errors'],
    prior=len(prior),total=len(rows),added=len(rows)-len(prior),sourceTraces=sum(r['confidence'].startswith('High') for r in rows),
    hostIDs=len(probe['host']),r4IDs=len(probe['r4']),distinctActionSignatures=len(probe['actions']),byKind=totals('kind'),
    byConfidence=totals('confidence'),byImplementation=totals('implementationRecommendation'),byInterface=totals('interfaceRecommendation'))
(here/'control-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in results.items() if k not in ('visits','checks')},ensure_ascii=False))
