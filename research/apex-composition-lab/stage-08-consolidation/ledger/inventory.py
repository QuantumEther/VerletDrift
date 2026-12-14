"""Join the Phase IV record IDs to consumer evidence and mounted controls."""
import collections
import json
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
LAB = HERE.parents[1]

def read(name):
    return json.loads((HERE / name).read_text())

def write(name, data):
    (HERE / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')

previous = read('../../stage-07-phase-iv/updated-inventory.json')
observations = read('observations.json')['rows']
census = read('controls.json')
controls = {r['id']: r for r in census['controls']}
parity = read('parity.json')
assert parity['tested']==len(observations) and not parity['differences'] and not parity['errors']
measured = {r['id']: r for r in observations}
assert len(measured) == len(observations)
assert len(controls) == len(census['controls'])
# Keep historical records separate from new controls and the 64 cross-cutting behaviours.
adjustments = [r for r in previous if r['kind']=='adjustment']
assert len(adjustments) == 459
prior = {r['id'] for r in adjustments if r['confidence'].startswith('High')
         or r.get('phase3',{}).get('confidence','').startswith('High')}
assert len(prior) == 59
assert measured.keys() <= {r['key'] for r in adjustments if r['id'] not in prior}
assert len({r['id'] for r in previous}) == len(previous)
source_home = LAB/'stage-07'
source = (source_home/'index.html').read_text()
loaded = re.findall(r'<(?:script src|link rel="stylesheet" href)="([^"]+)"', source)
files = [source_home/'index.html']
for url in loaded:
    f=(LAB.parent/'scientific-rebuild/fast-vehicle-poc/variable-terrain'/url.split('?')[0]).resolve()
    if f.is_file():
        files.append(f)
files.extend(sorted(f for f in (LAB/'stage-08').rglob('*') if f.suffix in ['.js','.html','.css']))
patterns = {
    'keyboard':r'keydown|keyup|onkeypress',
    'surface':r'<dialog|createElement\([\x22\x27]dialog|role=[\x22\x27](?:dialog|menu)|showModal\(|\b(?:menu|overlay|modal|popover|popup|inspector)\b',
    'persistence':r'localStorage|indexedDB|presetImport\(|presetApply\(|presetSnapshot\(',
    'audio':r'AudioWorklet|registerProcessor|createScriptProcessor|new AudioContext|createBufferSource',
    'asset':r'decodeAudioData|showDirectoryPicker|showOpenFilePicker|\.arrayBuffer\(',
}
source_map = {}
for f in files:
    lines = f.read_text().splitlines()
    title = str(f.relative_to(LAB.parent))
    source_map[title] = {'lines':len(lines)}
    for group,pattern in patterns.items():
        hits=[n for n,line in enumerate(lines,1) if re.search(pattern,line,re.I)]
        if hits: source_map[title][group] = hits
write('source-map.json',source_map)

classic = 'Classic fallback'
shared = 'Shared service'
unverified = 'Unverified'
needs = 'Integration needed'
def placement(r):
    key = r['key']
    routes = {
      'vol':'Cockpit · Master gain', 'acListen':'Cockpit · Listen',
      'powerBtn':'Cockpit · Start engine', 'pedal':'Cockpit · Throttle',
      'brakePedal':'Cockpit · Brake', 'clutchPedal':'Cockpit · Clutch',
      'acHear':'Cockpit · Audition', 'studioSilence':'Cockpit · Stop voices',
      'soundFolder':'Library · Choose master folder', 'soundLibrary':'Library · Import details',
      'wire19Open':'Node Editor', 'undoBtn':'Undo', 'redoBtn':'Redo',
      'studioDemos':'Instruments · Demos', 'studioAudio':'Enable audio',
      'studioDrive':'Cockpit · Demo engine',
    }
    if key in routes:
        return shared,routes[key]+' or Classic'
    if key in measured:
        return shared,'Classic · '+r['location']
    if r['category'] in ['WIRE19','Studio nodes','Routing','Studio'] and r['kind'] in ['graph definition','editor operation']:
        return shared,'Node Editor · native graph service'
    if r['kind']=='implicit behavior':
        return shared,'Classic · runtime'
    if key in controls:
        return classic,'Classic · '+r['location']
    return unverified,'Stage 07 · '+r['location']

def compact(r):
    key = r['key']
    observation = measured.get(key) if r['kind']=='adjustment' else None
    prior_result = r.get('phase3',{})
    status,target = placement(r)
    confidence = prior_result.get('confidence') or r['confidence']
    evidence = r['verification']
    if prior_result:
        evidence = 'Phase III · '+prior_result['consumer']
    limitation = r['limitations']
    if observation:
        status = shared if observation['pass'] else needs
        confidence = 'Phase V pass' if observation['pass'] else 'Discrepancy'
        evidence = observation['consumer']+' · '+observation['scenario']
        limitation = 'Timing plan only. Clip playback needs real samples.' if observation['consumer'].startswith('seqPlan') else 'Web Audio command level only. Listening and real source loading remain separate.'
    attention=[]
    if r['kind']=='adjustment':
        if observation:
            attention.append('Matched consumer on both hosts')
        if not observation and r['id'] not in prior and not r['consumerEvidence']:
            attention.append('Missing individual source evidence')
        if re.search('recording|bank|score|sample|alert',r['availability'],re.I) or r['behavior'].startswith('rail-'):
            attention.append('Asset comparison needed')
        if r['key'].startswith('acousticCoord_'):
            attention.append('Hidden coordinate storage')
        if r['interfaceRecommendation']=='Move to an advanced configuration area':
            attention.append('Contextual presentation candidate')
    return dict(id=r['id'],name=r['name'],key=key,kind=r['kind'],family=r['category'],
                origin=r['location'],destination=target,status=status,owner=r['owner'],
                source=r['source'],preset=r['persistence'],evidence=evidence,confidence=confidence,
                limits=limitation,operation=r['operation'],conditions=r['availability'],attention=attention,presentation=r['interfaceRecommendation'],
                recovery='Use the Stage 07 reference and the original file. Reattach required banks.',
                mounted=key in controls,priorHigh=r['id'] in prior)
rows=[compact(r) for r in previous]
known={r['key'] for r in previous}
for key,el in controls.items():
    if key in known: continue
    rows.append(dict(id='mounted-'+key,name=key,key=key,kind='Additional DOM element',family='Mounted census',
      origin=el['owner'],destination='Classic · '+el['owner'],status=unverified,owner=el['owner'],
      source='stage-07/index.html#'+key,preset='Member of settingElements' if el['setting'] else 'Outside settingElements',
      evidence='Chromium · '+el['kind'],confidence='Mounted only',limits='No matching stable key in the Phase IV inventory.',
      operation='Check the parent feature and its panel.',presentation='Requires user decision',
      recovery='Trace the Stage 07 owner before moving this surface.',mounted=True,priorHigh=False))
for r in read('../../stage-07-phase-iv/coverage-results.json')['rows']:
    update=r.get('phaseIV') or {}
    rows.append(dict(id='behavior-'+r['id'],name=r['name'],key=r['id'],kind='Behaviour',family=r['category'],
      origin=r['category'],destination='Classic · '+r['category'],status=needs,owner=r['category']+' service',
      source=r['source'],preset='Consult parameters with matching behaviour in Phase IV inventory',
      evidence=update.get('boundary',r['evidence']),confidence='Phase IV · '+r['confidence'],
      limits=update.get('missing',r['limits']),operation=r['path'],presentation=r['interface'],
      recovery='Use the original subsystem in Stage 07.',mounted=False,priorHigh=False))

summary=dict(original=len(previous),adjustments=len(adjustments),priorHigh=len(prior),
    tested=len(observations),added=sum(r['pass'] for r in observations),
    overrides=sum(r.get('graph') is not None for r in observations),
    totalHigh=len(prior)+sum(r['pass'] for r in observations),
    plan=sum(r['consumer'].startswith('seqPlan') for r in observations),
    mounted=len(controls),settings=sum(r['setting'] for r in controls.values()),
    surfaces=len(census['surfaces']),unmatched=len(controls.keys()-known),
    sourceFiles=len(source_map),byStatus=dict(collections.Counter(r['status'] for r in rows)))
summary['attention']=dict(collections.Counter(k for r in rows for k in r.get('attention',[])))
print(summary)
write('inventory.json',dict(summary=summary,rows=rows))
