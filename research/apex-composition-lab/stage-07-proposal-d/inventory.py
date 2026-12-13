"""Run after observe.cjs and extract-gallery.cjs from this directory."""
import json,re,csv,collections,pathlib
from pathlib import Path
s=json.load(open('/tmp/surveyD.json'))
reg=s['registry']
mix=json.loads(Path('catalog.js').read_text().split('=',1)[1].strip().rstrip(';'))
prior=[None]+list(csv.DictReader(open('../stage-07-ui-research/research/feature-inventory.csv')))
files={str(p.relative_to('..')):p.read_text() for stage in ['stage-06','stage-07'] for p in Path('../'+stage).glob('*.js')}
host='stage-07/index.html'
files[host]=Path('../'+host).read_text()
radio='scientific-rebuild/fast-vehicle-poc/variable-terrain/apex-radio.js'
files[radio]=Path('../../'+radio).read_text()
def ref(key):
 for fn in [host,'stage-07/sound-library.js','stage-07/studio.js','stage-07/editor.js',radio,'stage-06/music.js','stage-06/workspace.js']:
  text=files[fn]
  for x in ['id="'+key+'"',".id='"+key+"'","'"+key+"'",'"'+key+'"']:
   pos=text.find(x)
   if pos>=0 and not (fn==host and text.count('\n',0,pos)==7740):return fn+':'+str(text.count('\n',0,pos)+1)
 for patt,line in [('eb2Voice',2595),('eb6Voice',3142),('eb4',2839),('eb7',3170),('sp',7017),('acoustic',7095),('r16',7795),('wire',5672),('seq',8659),('ratio',1)]:
  if key.startswith(patt) and line>1:return host+':'+str(line)
 return host+'#'+key
V='Visually represented with documented behavior'
S='Interactive with simulated runtime'
F='Fully interactive'
U='Unresolved'
rows=[]
def add(id,p,key,name,source,status=V,view='',owner='',location='',unit='',bounds='',value='',shortcut='',relation='',persist='',interaction='',uncertainty='',disposition='',category='',priorNote=''):
 a=prior[p]
 view=view or ('library' if 2<=p<=18 or p in [81,92] else 'cockpit' if p<=29 or p in [48,49,89] else 'analysis' if p==30 or 65<=p<=78 or p in [116,124] else 'gallery' if p in [85,86,111] else 'studio' if 87<=p<=110 or p==115 else 'mixer')
 if not disposition:disposition='Unresolved — investigation required' if status==U else 'Legacy compatibility' if p in [56,121,122,123] else 'Experimental' if p==103 else 'Advanced configuration' if p in [40,46,47,69,75,82,115,116,120,124] else 'Retained' if view=='cockpit' else 'Contextually exposed' if view=='studio' else 'Relocated'
 rows.append(dict(id=id,category=category or a['Area'],name=name,location=location or a['Current location'],source=source,key=key,owner=owner or a['Owner'],unit=unit or '—',range=bounds or '—',default=str(value) if value!='' else '—',dependencies=a['Dependencies'],availability=a['Current location']+' · '+a['Dependencies'],shortcut=shortcut or '—',persistence=persist or 'No preset field established',relationship=relation or a['Equivalence or distinction'],view=view,destination=view.title()+' › '+a['Feature'],interaction=interaction or a['Function'],disposition=disposition,status=status,verification='Chromium DOM + source' if id.startswith(('param-','r4-')) else 'Registry + source' if id.startswith(('studio-','wire-','signal-')) else 'Source review',uncertainty=uncertainty or {V:'Review card only. Native operation remains in Stage 07.',S:'Representative state only. Runtime effects and persistence not certified.',U:'Integrated behavior requires verification.',F:'Prototype navigation only.'}[status],prior=f'{p:03} · '+a['Feature'],evidence=priorNote or 'Family detail'))
patterns='''1 exploreApex|studioWelcome
2 libraryOpen|libraryOverlay
3 libraryFolder|soundFolder
6 sourceFile|loadOther
7 soundBundled
8 highFile|loadHigh.*
9 knobFile|loadKnob.*
10 ebFile
11 rbFolder
12 coastFile
13 eb9File
15 r16File|r16OpenBank
16 startBtn|soundStart
17 presetFile|presetOpen|soundPreset
18 presetSave
19 undoBtn|redoBtn
21 powerBtn
22 gauge
23 pedal
24 engine
25 clutchPedal
26 brakePedal
27 neutralBtn|autoBtn
28 downBtn|upBtn
30 scope|r2cycles|r2scope
31 carPreset|hpPower|mass|engineInertia|finalDrive|torquePlot
32 applyCar|revertCar
33 ratio.*|applyRatios
34 tractionAssist|assist|autoLaunch
35 human|syncEase|gearProfile
36 gear.*
37 previewKnob|clip.*|knobLevel
38 extendedRev
39 v15Backend|v15State
40 v15(Open|Close|Expand)
41 v15Blips
43 labourBass|boom.*
42 labour.*|rough|resetLabour
44 fxBypass|bass|mid|treble|hp|lp|wet|decay|resetFx
45 phaseOn|env.*|resetEnv
47 startupReplay|seqCancel|seqAudition.*|seqReset|seqImportPreset|seqExportPreset|seqPresetFile
46 seq.*|key.*|crank.*|catchMs|idleFade
48 vol
49 ebEnabled|ebLevel
50 rbOn|rbLevel
51 unifiedFill
52 v12.*
53 rb.*
54 ebRatio|ebMode|ebFold|ebPressure|ebDetune|limiterStrength|ebCyl
55 coast.*
56 eb7Engine|eb7Primary|eb7Legacy|eb7Room|eb7Harmony
57 cabin.*
58 acListen|acHear
59 acousticOpen|acousticEnabled
60 acousticMap|acousticCoord_(x|z|height|yaw)|acousticDriver|acousticPassenger|acousticBay
61 acousticReceiver|acousticPattern
62 acoustic.*
64 sp(Width|Pan|Dist)_.*
63 spOutput|spImmersion|spDepth|spDiffuse|spReflections
65 specSource
66 specOn
68 specFFT|specRefresh|specSeconds|specSmooth
69 r2fps
70 specRegion|specMin|specMax|r2axis|r2omin|r2omax|r2harm|r2dual|r2cross|r2wrap|r2cut
71 specBlack|specWhite|specGamma|specShadow|specMid|specHigh|specTilt|specPalette|specCustom|specReset|specWeak|specContrast|specCurve
72 specFull|specZoomReset|specClear
74 rpmMap.*
75 specCalc.*|calcCanvas
76 specExport
77 r2record
78 retroSave
67 spec.*
79 eb9(Play|Pause|Stop|Seek)|shared(Play|Pause|Stop)
81 sharedMIDI|sharedRecording
82 af.*
83 eb9.*
84 eb10.*
85 wire19Open
87 studioDemos|studioLoadDemo|studioImportFile
88 studioExport
89 studioDrive|studioGear|studioNeutral|e4Throttle|e4Clutch
90 studioSilence|studioAudio
91 studioPhrase|studioMIDI
92 studioBank.*
93 wireFit|wireZoom.*|wireCanvasClearFocus
94 wireToolbarAdd|wireQuick.*|wire19Kind|wire19AddNode|wireCancelOperation
104 wireMixer.*|wireControlGroup
110 wireRecipe.*|wireCleanup.*|wireBulkConnect|wire19.*Example|wireDistanceExample|wire19Lugging
95 wire.*
119 r16(HumLead|Door.*|Start.*|Tail.*|Backlash|Stop.*|Relay|Settle|Recharge|Cooldown)
118 r16(On_.*|Gain_.*|Mix_.*|PitchSource|Order|Fade|Hyst|RollRef|HumType|HissType|Regulate|BrakeHiss)
117 r16.*
120 rad.*
121 eb[345].*
122 eb[26].*
123 eb[78].*
124 audit.*'''
rules=[(int(n),re.compile(r)) for n,r in (x.split() for x in patterns.splitlines())]
hot=dict(powerBtn='R when off',engine='Space / W / D / ↑',clutchPedal='A',brakePedal='S / ↓',neutralBtn='N',autoBtn='7 / Num7',downBtn='Q',upBtn='E',undoBtn='Ctrl/Cmd Z',redoBtn='Ctrl/Cmd Shift Z',wireSelectAll='A',wireClearSelection='Alt A',wireBoxSelect='B',wireDeleteSelection='X / Delete / Backspace',wireMuteSelection='M',wireBulkConnect='Backslash',wireFit='Home',wireFrameSelection='Num decimal',wireToolbarAdd='Shift A',wireDuplicateSelection='Shift D',wireSwap='Alt S',wireCleanup='Alt X',wireDetach='Alt Shift D',wireMerge='Ctrl Shift Num */+-')
sim=set('libraryOpen libraryFolder soundFolder soundBundled soundStart soundPreset presetFile presetSave presetOpen sourceFile highFile knobFile ebFile rbFolder coastFile eb9File r16File studioBankName studioBankFiles powerBtn gauge pedal engine neutralBtn autoBtn clutchPedal brakePedal downBtn upBtn undoBtn redoBtn acousticMap retroSave wireMuteSelection studioDemos studioLoadDemo specSource specMode specFFT specOn specRefresh specSeconds specRegion specCanvas specBlack specWhite specGamma specShadow specMid specHigh specTilt specSmooth specPalette specCustom specMin specMax specReset specWeak specContrast specZoomReset specClear specFull specExport r2fps r2axis r2omin r2omax r2harm rpmMapAxis rpmMapDraw rpmMapCanvas'.split())
full=set('wireFit wireZoomOut wireZoomIn wireZoomReset wire19Open'.split())
alias={'soundFolder':'libraryFolder','soundPreset':'presetOpen','libraryOverlay':'libraryOpen','loadOther':'sourceFile','loadKnob':'knobFile','loadKnobOverlay':'knobFile','loadHigh':'highFile','loadHighOverlay':'highFile','startBtn':'powerBtn','studioNeutral':'neutralBtn','e4Throttle':'pedal','e4Clutch':'clutchPedal','r16OpenBank':'r16File','seqImportPreset':'seqPresetFile'}
def space(k):return re.sub(r'([a-z])([A-Z])',r'\1 \2',k.replace('_',' ')).capitalize()
def limits(t):
 if t.get('options'):return ' | '.join(t['options']) if len(t['options'])<40 else str(len(t['options']))+' dynamic choices'
 if t.get('type')=='checkbox':return 'false | true'
 return str(t['min'])+' … '+str(t['max']) if t.get('min')!='' and 'min'in t else ''
def units(t,name):
 m=re.search(r'\((ms|s|m|dB|Hz|rpm|°|%)\)',name)
 return m[1] if m else ''
for k,t in s['ids'].items():
 if k in alias or k.endswith('Close') or k=='wire19Heading':continue
 p=next(n for n,rule in rules if rule.fullmatch(k))
 a=prior[p];w=reg['controls'].get(k,{})
 name=w.get('name') or t['name'] or space(k)
 if k.startswith('acousticCoord_'):name='Position · '+k[14:]
 if k=='auditFilter':name='Audit filter'
 st=F if k in full else S if k in sim or k in mix and k!='r16PreviewFile' else V
 loc=t.get('section') or t.get('parent') or a['Current location']
 unit=w.get('unit') or units(t,name) or ('m' if k.startswith('acousticCoord_') and k!='acousticCoord_yaw' else '')
 relation=a['Equivalence or distinction']+(' · WIRE19 '+('source and destination' if w['target'] else 'source only') if w else '')
 if k=='rbLevel':relation+=' · right-hand reed amplitude (manual level)'
 if k=='rbResonance':relation+=' · independent resonance'
 if k=='retroSave':relation+=' · D exports telemetry only, no retrospective audio'
 others=[x for x,v in alias.items() if v==k]
 if others:relation+=' · shared operation with '+', '.join(others)
 add('param-'+k,p,k,name,ref(k),st,'mixer' if k in mix and p not in [48,49] else '',location=loc,unit=unit,bounds=limits(t),value=t.get('value','') if t['tag'] in ['SELECT','INPUT','TEXTAREA'] else '',shortcut=hot.get(k),relation=relation,persist='presetSnapshot.settings' if k in reg['settings'] else 'presetSnapshot.analysis' if k in reg['analysis'] else 'Files require re-selection' if t.get('type')=='file' else '',interaction=a['Function']+' · '+t.get('type',t['tag']).replace('select-one','choice'),disposition='Consolidated' if others else '',priorNote='Named anchor' if k in re.split('[, ]+',a['State or code anchor']) else 'Family detail')
for k,t in reg['r4'].items():
 if k in ['file','mapfile','g3canvas','m4scope']:continue
 name=t['name'] or reg['controls'].get(k,{}).get('name') or s['ids'].get(k,{}).get('name') or space(k)
 add('r4-'+k,40,'V15.frame.'+k,name,host+':7741',U if k in ['start','stop','rpm','state','open','vol'] else V,'analysis' if k.startswith(('spec','r2','m4','g3')) else 'mixer',owner='Embedded DG R4',location='Carrier laboratory › '+k,unit=units(t,name),bounds=limits(t),value=t.get('value',''),relation='Separate iframe state. Host synchronizes RPM, mode and transport. Confirm access in integrated mode.',interaction='R4 '+t['tag'].lower()+' · '+name,priorNote='Embedded detail')
graphs=json.loads(Path('graph-data.js').read_text().split('=',1)[1].strip().rstrip(';'))
nodes=[n for g in graphs['graphs']+[graphs['bridge']['studioPatch']] for n in g['nodes']]
for k,t in reg['types'].items():
 p=99 if t['group']=='Spectral' else 98 if t.get('event') or t.get('out')=='event' else 108 if k=='magnitude' else 97 if t.get('audio') or t.get('out')=='audio' else 94
 source='stage-06/mechanisms.js:26' if k in ['body','cathedralRoom'] else 'stage-07/model.js:'+str(next(i for i,l in enumerate(files['stage-07/model.js'].splitlines(),1) if re.search(r'\b'+k+r'\s*[:=]',l)))
 present=[n for n in nodes if n['kind']==k]
 name=t['label']
 attrs=dict(owner='Studio · '+t['group'],location='Studio › '+t['group']+' › '+name,persist='studioPatch.nodes',category='Studio nodes')
 add('studio-'+k,p,k,name,source,S if present else V,unit=t.get('unit') or t.get('out'),relation='Inputs: '+(', '.join(v['key'] for v in t['ports']) or 'none'),interaction='Inspect existing '+name+' node. Adding nodes remains in Stage 07.',**attrs)
 for key,val in t['defaults'].items():
  field=reg['fields'].get(key,{})
  opts=t.get('enums',{}).get(key,{})
  label=field.get('label',space(key))
  edit=(field or opts) and any(key in n['params'] for n in present)
  add('studio-'+k+'-'+key,p,k+'.'+key,name+' · '+label,source,S if edit else V,unit=label.split(' · ')[-1] if ' · ' in label and 'MIDI' not in label else '',bounds=limits(field) if field else ' | '.join(opts),value=val,relation='Live field' if field.get('live') else 'Node-specific setting or trigger value',interaction='Select '+name+' › '+label,**attrs)
for key,t in reg['wireSignals'].items():
 add('signal-'+key,104,key,t['name'],host+':3359',S if key in ['throttle','rpmRaw','speedPhysical'] else V,owner='WIRE19',unit=t.get('unit','ratio'),interaction='Monitor stock source',category='WIRE19')
for key,t in reg['wireKinds'].items():
 p={'typedRate':107,'rate':106,'magnitude':108}.get(key,105)
 add('wire-'+key,p,key,t['name'],host+':3369',S if key in ['typedRate','magnitude'] else V,owner='WIRE19',interaction=t['formula'],category='WIRE19',disposition='Legacy compatibility' if key=='legacy' else '')
for key,items in dict(divide='unit a b',constant='unit quantity value',units='unit low high',rate='inputUnit mode slew',typedRate='profile',magnitude='referenceUnit',map='inputUnit unit inputQuantity quantity fromLow fromHigh toLow toHigh',shape='depth shape reverse low high curve hysteresis slew',smooth='attack release',legacy='attack release',subtract='a b',multiply='a b',multiplyAdd='a b c').items():
 p={'typedRate':107,'rate':106,'magnitude':108}.get(key,105)
 for field in items.split():
  timing=field in ('slew','attack','release')
  bounds={'shape':'linear | range | curve | deadzone | window | threshold','depth':'−1 … 1','reverse':'false | true','curve':'0.25 … 4','hysteresis':'0 … 0.5','mode':'signed | magnitude','slew':'0 … 1000' if key=='shape' else '0 … 2000','release':'0 … 2000','attack':'0 … 2000'}.get(field,'unit or profile dependent')
  val={'mode':'signed','shape':'linear','curve':1,'reverse':'false','hysteresis':.04,'slew':80 if key=='rate' else 0,'depth':1,'profile':'throttle-ratio','unit':'rpm' if key=='divide' else 'ratio','inputUnit':'rpm' if key=='rate' else 'ratio','attack':40 if key=='smooth' else 0,'release':240 if key=='smooth' else 0,'a':0,'b':10000 if key=='divide' else 0,'c':0,'value':0,'low':.25 if key=='shape' else 0,'high':.75 if key=='shape' else 1,'fromLow':0,'toLow':0,'fromHigh':1,'toHigh':1}.get(field,'')
  add('wire-'+key+'-'+field,p,key+'.'+field,reg['wireKinds'][key]['name']+' · '+space(field),host+':3472',owner='WIRE19',location='Node inspector · '+key,persist='wireGraph.nodes',unit='ms' if timing else '',bounds=bounds,value=val,category='WIRE19',interaction='Node setting · '+field,disposition='Legacy compatibility' if key=='legacy' else '')
for p,line,group,items in [(112,147,'mechanism','gain:Intensity mechanical:Mechanical_coupling direct:Direct_musical_playback sympathy:Sympathetic_response harmony:Harmonic_bandwidth ring:Resonant_sustain brightness:Spectral_brightness pan:Stereo_position'),(113,160,'member','gain:Monitor_trim mute:Mute solo:Solo_in_mechanism'),(114,96,'layer','on:Enable volume:Volume solo:Solo synthetic:Compare_generated_fallback take:Sample audition:Audition'),(114,101,'bells','variant:Recording_version response:Musical_responsiveness density:Seconds_between_tolls decay:Tail_retention resonance:Resonance'),(114,105,'bass','reinforce:Bass_reinforcement harmony:Complementary_fifth register:Musical_register presence:Harmonic_presence')]:
 for item in items.split():
  k,name=item.split(':')
  add(group+'-'+k,p,group+'.'+k,group.title()+' · '+name.replace('_',' '),'stage-06/quality.js:'+str(line),S if k not in ["take","audition"] else V,unit='s' if k=='density' else '',bounds={'pan':'−1 … 1','brightness':'0 … 2','density':'0.2 … 12','variant':'all | native | titan','register':'12 | 24','take':'local samples','audition':'—'}.get(k,'0 … 1'),value=({'pan':0,'mute':0,'solo':0}.get(k,1) if p in [112,113] else {'variant':'all','response':.72,'density':2.4,'decay':1,'resonance':.7,'reinforce':.85,'harmony':0,'register':12,'presence':.55,'volume':'bells .71 / bass .72'}.get(k,'')),persist='studioPatch.mechanisms' if p==112 else 'Session only',interaction='Select '+group+' › '+name.replace('_',' '))
for k,label,mx,v in zip('sample tail resonator bodySample transient decodedMiB bodyTail bodyModal motor bodyNode'.split(),'General sample voices|General natural tails|General resonator voices|Sustained mechanism samples|Transient mechanism samples|Decoded local PCM|Mechanism bell tails|Mechanism modal sources|Continuous mechanical sources|Sources per body per pool'.split('|'),[512,256,256,512,256,768,256,512,96,96],[64,24,24,128,32,320,32,128,32,24]):
 add('budget-'+k,115,k,label,'stage-06/performance.js:25',value=v,bounds='1 … '+str(mx),unit='MiB' if k=='decodedMiB' else 'count',persist='Local storage',interaction='Edit resource cap')
for k in 'animation control event audio spectrum intensity reduced'.split():
 add('motion-'+k,93,k,'Cable motion · '+k,'stage-06/motion.js:124',value={'reduced':'system','intensity':.65}.get(k,'true'),bounds='system | reduce | full' if k=='reduced' else '0 … 1',persist='Local storage',interaction='Configure cable animation')
# Operations beyond fields with stable IDs. One row per action, independent of instance count.
def actions(p,fn,line,names,status=V,shortcut='',extra=False):
 for label in names.split('|'):
  key=re.sub('[^a-z0-9]+','-',label.lower()).strip('-')
  add('action-'+key,p,key,label,fn+':'+str(line),status,shortcut=shortcut,interaction=label+' · '+prior[p]['Function'],priorNote='Omitted workflow' if extra else 'Family detail')
ed='stage-07/editor.js';st='stage-07/studio.js';q='stage-06/quality.js'
actions(27,host,2140,'Forward gears',S,'1–6 / Num1–6')
actions(73,host,7632,'Restart analyser|Export monitor log')
actions(80,st,448,'Original recording|Patch instruments|Cathedral Field|Compare generated samples')
actions(87,st,390,'Clear acoustic graph')
actions(90,ed,425,'Release notes')
actions(92,st,509,'Assign MIDI root|Unload bank|Forget bank|Audition sample',S)
actions(93,ed,396,'Find node|Pan canvas|Select node|Select cable|Minimap navigation',F)
actions(93,st,422,'Dim unrelated cables|Auto layout')
actions(93,ed,397,'Remove intersecting frames|Align left|Distribute vertically|Bookmark view|Recall view',extra=True)
actions(93,ed,396,'Create visual frame')
actions(94,ed,407,'Find node in catalog',shortcut='Context menu')
actions(95,host,5307,'Cut crossing cables',shortcut='Ctrl + right drag',extra=True)
actions(95,host,5308,'Lazy connect',shortcut='Alt + right drag',extra=True)
actions(95,host,5308,'Choose sockets',shortcut='Alt Shift + right drag',extra=True)
actions(95,host,5309,'Insert on wire',shortcut='Drag node name onto cable',extra=True)
actions(95,host,5467,'Node Wrangler',shortcut='Shift W')
actions(96,ed,103,'Enter group',F)
actions(96,ed,103,'Group selection|Load group|New instance|Export group|Ungroup|Rename group|Group description|Expose group ports|Expose group parameters')
actions(97,ed,287,'Branch gain|Solo branch',S)
actions(98,st,288,'Fire event|Play note|Audition voice')
actions(97,st,278,'Rename node')
actions(97,ed,256,'Apply curve preset|Edit curve points')
actions(100,ed,304,'Pin monitor|Inspect signal',S)
actions(100,ed,307,'End inspection')
actions(100,ed,314,'Edit reroute point|Remove reroute point',extra=True)
actions(100,st,247,'Remove cable|Move source|Move destination')
actions(100,st,247,'Mute cable',S)
actions(101,'stage-07/quantity-inspector.js',1,'Compare another input')
actions(113,q,163,'Select constituent recording|Audition selected recording|Load prepared reeds|Load metro collections')
actions(114,q,129,'Load original Bayan long take|Load recovered Bayan instrument folder|Load custom bank folder')
actions(115,'stage-06/performance.js',32,'Polyphony profile|Experimental persistent musical modes|Reset counters')
for p,src,status in [(4,host+':8297',S),(5,'stage-07/sound-library.js:1',S),(14,host+':8297',S),(20,host+':7468',V),(29,host+':2056',V),(86,'stage-06/workspace.js:1',S),(101,'stage-07/quantity-inspector.js:1',S),(102,'stage-07/graph-overview.js:1',V),(103,'stage-07/graph-overview.js:1',V),(109,'stage-07/studio.js:1',S),(111,'stage-06/ecosystem.js:1',S),(116,'stage-06/performance.js:56',V)]:
 a=prior[p];add('op-%03d'%p,p,a['State or code anchor'],a['Feature'],src,status,priorNote='Named anchor')
mix_groups=re.findall(r"\['([^']+)',/(.+?)/\]",Path('gallery.js').read_text().split('const groups=[')[1].split('];')[0])
for r in rows:
 k=r['key']
 if r['view']=='mixer' and k in mix:
  match=next((group for group,pattern in mix_groups if re.search(pattern,k)),None)
  if match:r['destination']='Mixer › '+match
 if r['id'].startswith('r4-'):
  x=r['id'][3:]
  if x in ['start','stop','cancel']:r['availability']='Hidden in integrated R4. Transport belongs to the host.'
  if x in ['rpm','state','limiter']:r['availability']='Disabled in integrated R4. Host writes this input on sync.'
  if x=='playevent':r['availability']='R4 ready, engine stopped'
  if x=='open':r['availability']='Delegates to parent APEX_V17.open with file fallback'
  if r['status']==U:r['uncertainty']='Independent R4 workflow unresolved. Preserve existing host authority.'
 if k=='wireMuteSelection':
  r.update(status=V,interaction='D supports single-node mute only. Bulk selection and M shortcut remain in Stage 07.',uncertainty='No multi-selection operation in D.')
 if k=='ebEnabled':
  r.update(view='mixer',destination='Mixer › ElectroBayan · manuals')
 if k=='wireFit':
  r['interaction']='Fit via Studio toolbar. Home keyboard shortcut absent in D.'
 if r['id']=='studio-body-amplitude':
  r['relationship']='Right-hand reed amplitude in a Studio body is independent of rbLevel, the host right manual level, and the per-member monitor trim.'
 if k=='wireZoomReset': r['interaction']='Focus returns to 100% and also centers selection.'
 if r['id']=='op-101':r['interaction']='Inspect source and effective destination values, unit conversion and saturation. Proposal D uses fixture values.'
 if r['id']=='op-109':r['interaction']='Inspect the existing WIRE19 → Studio control bridge on a typed rate example.'
 if k.startswith('acousticCoord_'):
  axis=k[14:]
  r['range']='−180 … 180' if axis=='yaw' else '−0.85 … 0.60' if axis=='height' or axis.endswith('Y') else '−1.82 … 0.85' if axis=='z' or axis.endswith('Z') else '−0.38 … 1.10'
  if axis=='yaw':r['unit']='°'
  r['source']=host+':7087'
 if k=='wire19Open':r['source']=host+':5979'
 if r['id'].startswith('studio-'):
  r['destination']=r['location']
 if r['key']=='wire19Open' :r['id']='op-085'
assert len(set(x['id'] for x in rows))==len(rows)
assert len(set(x['prior'] for x in rows))==124
with open('matrix.csv','w') as f:
 out=csv.DictWriter(f,fieldnames=rows[0]);out.writeheader();out.writerows(rows)
Path('matrix.js').write_text('window.features='+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\nwindow.crosswalk='+json.dumps(prior,ensure_ascii=False)+';\n')
for k in ['status','category','evidence','disposition']:print(k,collections.Counter(r[k] for r in rows))
