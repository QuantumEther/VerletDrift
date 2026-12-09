(() => {
  'use strict';

  const {empty,link,make}=window.ApexStudioModel;
  const instruments=[];
  const titles={
    titan:{hand:'Strike',gear:'Gear strike',bass:'Sub bell',bronze:'Bronze toll',rim:'Plate rim',metal:'Bell body',dry:'Dry body',reflection:'Predelay',room:'Chamber',tail:'Chamber gain',side:'Reflection pan',sum:'Cathedral mix',out:'Patch output'},
    leviathan:{engine:'Engine pre-FX',throttle:'Throttle',hand:'Steel strike',gear:'Gear impact','body-filter':'Hull filter',growl:'Hull drive',body:'Hull level',throat:'Exhaust throat',echo:'Exhaust delay',room:'Machine room',tail:'Exhaust return',side:'Exhaust pan',steel:'Steel impact',mouth:'Exhaust sweep',sum:'Leviathan mix',safe:'Bus compressor',out:'Patch output'},
    imperial:{midi:'Keyboard MIDI',rpm:'Engine RPM',bass:'16 ft rank',rank:'8 ft rank',treble:'4 ft rank',ranks:'Pipe mix',shade:'Swell filter',swell:'RPM swell',room:'Nave','space-level':'Nave return',spread:'Nave pan',sum:'Organ mix',out:'Patch output'},
    prometheus:{engine:'Recorded engine',rpm:'Engine RPM',hand:'Ignition',clutch:'Clutch pulse',red:'Redline accent',core:'Thrust filter','engine-level':'Thrust level',alloy:'Ion resonance',sub:'Pulse body',merge:'Thrust mix',echo:'Wake delay',bright:'Wake filter',return:'Wake level',spread:'Wake pan',sum:'Drive mix',lift:'Pitch climb','thrust-curve':'Thrust sweep',follow:'Wake sweep',out:'Patch output'},
    requiem:{hand:'Procession cue',notes:'Choir MIDI',gear:'Gear accent',clutch:'Clutch accent',toll:'Processional toll',glass:'Glass choir',plate:'Steel accents',cantor:'Choir pan',striker:'Machine pan','space-in':'Chamber send',shadow:'Chamber predelay',room:'Distant chamber',tail:'Chamber return',sum:'Requiem mix',out:'Patch output'},
    atelier:{notes:'Phrase MIDI',throttle:'Throttle',primary:'Sampled reeds',key:'Key action noise','sum-in':'Reed mix',formant:'Bellows filter',limiter:'Reed compressor',room:'Reed room',tail:'Room send',sum:'Atelier mix',bellows:'Throttle brightness',out:'Patch output'}
  };
  const chord=(start,duration,notes)=>notes.map((n,i)=>({start,end:start+duration,n,vel:.82-.065*i}));
  const phrases={
    imperial:[
      ...chord(.06,1.08,[48,55,63]),...chord(1.36,1.06,[44,56,60]),...chord(2.63,1.09,[41,53,68]),
      ...chord(3.94,.92,[43,55,59]),...chord(5.12,1.14,[48,55,63])
    ],
    requiem:[
      ...chord(.47,.45,[55]),...chord(1.22,.45,[63]),...chord(2.03,.63,[62]),...chord(3.18,.74,[58,67]),
      ...chord(4.43,.57,[63]),...chord(5.48,.89,[55,60])
    ],
    atelier:[
      ...chord(.1,.64,[55,63]),...chord(.8,.42,[65]),...chord(1.27,.54,[67]),
      ...chord(1.89,.38,[68]),...chord(2.35,.49,[67,60]),...chord(2.96,.85,[55,63])
    ]
  };

  function instrument({id,name,badge,description,tip,controls},build){
    const patch={...empty(),name};
    const nodeId=k=>'e3-'+id+'-'+k;
    const groupId=k=>'grp-'+id+'-'+k;
    const nodes=new Set();

    function add(key,kind,params){
      if(nodes.has(key))throw Error('Repeated instrument node: '+key);
      nodes.add(key);
      patch.nodes.push({...make(nodeId(key),kind,params),title:titles[id][key]});
    }
    function wire(source,target,port,level=1){
      patch.links.push({...link(nodeId(source),nodeId(target),port),level});
    }
    function trigger(sources,targets){
      for(const source of sources)for(const target of targets)wire(source,target,'trigger');
    }
    function sound(source,target,level=1){wire(source,target,'audio',level);}
    function chain(...keys){for(let i=1;i<keys.length;i++)sound(keys[i-1],keys[i]);}
    function shape(name,source,target,port,params){
      add(name,'curve',params);wire(source,name,'value');wire(name,target,port);
    }
    function group(key,name,description,members,parameters=[]){
      const ids=members.map(k=>k.startsWith('@')?groupId(k.slice(1)):nodeId(k));
      const descendants=new Set();
      function visit(id){
        descendants.add(id);
        patch.groups.find(g=>g.id===id)?.members.forEach(visit);
      }
      ids.forEach(visit);
      const outside=(source,target)=>!descendants.has(source)&&descendants.has(target);
      const inputs=new Map(),outputs=new Set();
      for(const {source,target,port} of patch.links){
        if(outside(source,target))inputs.set(target+':'+port,{id:target,port});
        if(outside(target,source))outputs.add(source);
      }
      patch.groups.push({id:groupId(key),name,description,members:ids,inputs:[...inputs.values()],outputs:[...outputs],
        parameters:parameters.map(([owner,param])=>({id:nodeId(owner),key:param}))});
    }

    build({add,trigger,sound,chain,shape,group});
    const focus=groupId('instrument');
    const performance=controls.map(([owner,key,label,tip,min,max,step])=>({id:nodeId(owner),key,label,tip,min,max,step}));
    const selected=patch.groups.find(g=>g.id===focus);
    if(!selected)throw Error('Missing performance group: '+id);
    selected.parameters.push(...performance.map(({id,key})=>({id,key})));
    instruments.push({id,name,badge,description,tip,patch,group:focus,controls:performance,mode:'patch',phrase:phrases[id]});
  }

  instrument({
    id:'titan',name:'Titan Cathedral',badge:'Modal percussion',
    description:'A subterranean toll blooms into bronze and scattered reflections.',
    tip:'Audition a toll. For a drive performance, start the engine and engage a gear to strike again. Lower Bronze and raise Chamber to hear the return.',
    controls:[
      ['bass','amplitude','Weight','Level of the subharmonic bell.',0,1,.01],
      ['bronze','amplitude','Bronze','Level of the brighter strike.',0,.87,.01],
      ['bronze','tailScale','Ring','Natural tail retention for the recorded bell.',0,1,.01],
      ['tail','gain','Chamber','Level of the delayed room branch.',0,.82,.01]]
  },({add,trigger,sound,chain,group})=>{
    add('hand','manual');add('gear','gear');
    add('bass','resonator',{sound:'bell',pitch:-17,attack:.037,decay:8.2,intensity:.96,amplitude:.78});
    add('bronze','sample',{sound:'local',bank:'TITAN Church Bells',play:'natural',tuning:'native',attack:.005,intensity:.84,amplitude:.77});
    add('rim','resonator',{sound:'plate',pitch:9,attack:.003,decay:1.3,intensity:.67,amplitude:.29});
    add('metal','mixer',{gain:.72});add('dry','panner',{pan:-.17});
    add('reflection','delay',{time:.115});add('room','verb');add('tail','gain',{gain:.42});add('side','panner',{pan:.36});
    add('sum','mixer',{gain:.82});add('out','output',{gain:.85});
    trigger(['hand','gear'],['bass','bronze','rim']);
    sound('bass','metal');sound('bronze','metal');sound('rim','metal',.77);
    chain('metal','dry','sum');chain('metal','reflection','room','tail','side','sum');sound('sum','out');
    group('body','Foundry body','A low bell, a bronze strike and a brief plate edge sum before spatial processing.',
      ['gear','bass','bronze','rim','metal'],[['bronze','pitch'],['rim','decay']]);
    group('space','Vault reflections','A bounded predelay and a wet room return with independent stereo position.',
      ['reflection','room','tail','side'],[['reflection','time'],['tail','gain']]);
    group('instrument','Titan Cathedral','Separate strike layers and a wet return share a single output.',
      ['@body','@space','dry','sum']);
  });

  instrument({
    id:'leviathan',name:'Mechanical Leviathan',badge:'Recorded engine',
    description:'The actual engine becomes a dense, breathing body with a metallic exhaust tail.',
    tip:'Audition to start the fixture. Hold throttle to open the resonant exhaust, and engage a gear to excite the steel strike. Solo Body or Exhaust in the graph.',
    controls:[
      ['body','gain','Hull','Low filtered output before the mix.',0,.76,.01],
      ['growl','drive','Drive','Soft-saturation drive on the hull.',1,7,.1],
      ['throat','q','Resonance','Bandwidth of the exhaust filter.',.35,4.3,.05],
      ['tail','gain','Exhaust','Level of the delayed exhaust return.',0,.65,.01]]
  },({add,trigger,sound,chain,shape,group})=>{
    add('engine','pre');add('throttle','throttle');add('hand','manual');add('gear','gear');
    add('body-filter','filter',{mode:'lowpass',cutoff:530,q:1.35});
    add('growl','saturate',{drive:2.6});add('body','gain',{gain:.47});
    add('throat','filter',{mode:'bandpass',cutoff:570,q:2.3});
    add('echo','delay',{time:.143});add('room','verb');add('tail','gain',{gain:.38});add('side','panner',{pan:.4});
    add('steel','resonator',{sound:'plate',pitch:-9,attack:.006,decay:2.6,intensity:.87,amplitude:.61});
    add('sum','mixer',{gain:.65});add('safe','dynamics',{threshold:-15});add('out','output',{gain:.82});
    shape('mouth','throttle','throat','cutoff',{low:260,high:2450,points:[[0,0],[.38,.18],[1,1]]});
    chain('engine','body-filter','growl','body','sum');
    chain('engine','throat','echo','room');sound('echo','tail',.78);sound('room','tail',.72);chain('tail','side','sum');
    chain('steel','sum','safe','out');trigger(['hand','gear'],['steel']);
    group('hull','Hull','A low-pass and controlled drive shape the original engine carrier.',
      ['body-filter','growl','body'],[['body-filter','cutoff'],['growl','drive']]);
    group('exhaust','Exhaust','Throttle sweeps the narrow band feeding the reflected branch.',
      ['throat','mouth','echo','room','tail','side'],[['mouth','high'],['echo','time']]);
    group('instrument','Mechanical Leviathan','A parallel engine hull and exhaust with independent steel excitation.',
      ['@hull','@exhaust','gear','steel','sum','safe']);
  });

  instrument({
    id:'imperial',name:'Imperial Organ',badge:'Sampled harmonics',
    description:'Three registrations rise together, from a deep pipe foundation to a bright octave rank.',
    tip:'Audition the phrase or load your own MIDI file. Start the fixture and hold throttle to brighten the sounding stops with engine RPM.',
    controls:[
      ['bass','amplitude','Sub octave','Level of the lower pipe rank.',0,.8,.01],
      ['treble','amplitude','Upper rank','Level of the octave brilliance.',0,.66,.01],
      ['swell','high','Swell ceiling · Hz','Maximum filter opening at high RPM.',450,8500,25],
      ['space-level','gain','Nave','Level of the room return.',0,.68,.01]]
  },({add,trigger,sound,chain,shape,group})=>{
    add('midi','midi');add('rpm','rpm');
    const pipes={sound:'local',bank:'Foundry pipes',note:'follow',play:'hold',loop:'off',transpose:30,release:.16};
    add('bass','sample',{...pipes,pitch:-12,attack:.048,intensity:.89,amplitude:.67});
    add('rank','sample',{...pipes,pitch:0,attack:.019,intensity:.82,amplitude:.73});
    add('treble','sample',{...pipes,pitch:12,attack:.033,intensity:.65,amplitude:.34,release:.12});
    add('ranks','mixer',{gain:.77});add('shade','filter',{mode:'lowpass',cutoff:1600,q:.83});
    add('room','verb');add('space-level','gain',{gain:.42});add('spread','panner',{pan:.28});
    add('sum','mixer',{gain:.78});add('out','output',{gain:.84});
    trigger(['midi'],['bass','rank','treble']);
    sound('bass','ranks');sound('rank','ranks');sound('treble','ranks');
    shape('swell','rpm','shade','cutoff',{min:900,max:6450,low:1320,high:6200,points:[[0,0],[.32,.14],[.75,.72],[1,1]]});
    chain('ranks','shade','sum');chain('shade','room','space-level','spread','sum');sound('sum','out');
    group('ranks','Pipe chest','The same playable generated sample bank feeds three separately voiced octave layers.',
      ['bass','rank','treble','ranks'],[['rank','attack'],['rank','release']]);
    group('swell-gate','Swell and space','Engine RPM opens the shade. The wet nave can be auditioned independently.',
      ['swell','shade','room','space-level','spread','sum'],[['shade','q'],['swell','high']]);
    group('instrument','Imperial Organ','Three real pitch-tracked sample voices feed a physical swell curve.',
      ['@ranks','@swell-gate']);
  });

  instrument({
    id:'prometheus',name:'Prometheus Drive',badge:'Physical modulation',
    description:'A mechanical carrier accelerates under a rising alloy tone and a wide delayed return.',
    tip:'Audition to start the fixture and fire the tone. Hold throttle through the RPM window, then release the clutch to add a pulse. RPM bends the tone while it rings.',
    controls:[
      ['engine-level','gain','Thrust','Level of the filtered recorded carrier.',0,.8,.01],
      ['lift','high','Pitch climb · st','Upper limit of the live RPM bend.',2,18,.1],
      ['alloy','decay','Ion tail · s','Decay of the high alloy layer.',.2,6,.05],
      ['return','gain','Trail','Level of the wide delayed return.',0,.65,.01]]
  },({add,trigger,sound,chain,shape,group})=>{
    add('engine','recorded');add('rpm','rpm');add('hand','manual');add('clutch','clutch');add('red','redline');
    add('core','filter',{mode:'lowpass',cutoff:560,q:1.7});add('engine-level','gain',{gain:.51});
    add('alloy','resonator',{sound:'glass',pitch:4,attack:.08,decay:3.5,intensity:.69,amplitude:.61});
    add('sub','resonator',{sound:'bell',pitch:-12,attack:.036,decay:4.8,intensity:.74,amplitude:.67});
    add('merge','mixer',{gain:.66});add('echo','delay',{time:.28});add('bright','filter',{mode:'bandpass',cutoff:940,q:1.1});
    add('return','gain',{gain:.42});add('spread','panner',{pan:.61});add('sum','mixer',{gain:.69});
    add('out','output',{gain:.82});
    shape('lift','rpm','alloy','bend',{min:930,max:6100,low:-4,high:12,points:[[0,0],[.29,.16],[.63,.7],[1,1]]});
    shape('thrust-curve','rpm','core','cutoff',{min:930,max:6100,low:290,high:2900,points:[[0,0],[.44,.06],[.72,.66],[1,1]]});
    shape('follow','rpm','bright','cutoff',{min:930,max:6100,low:410,high:1620});
    trigger(['hand','clutch'],['sub']);trigger(['hand','red'],['alloy']);
    chain('engine','core','engine-level','merge');sound('alloy','merge');sound('sub','merge');
    sound('merge','sum');chain('merge','echo','bright','return','spread','sum');sound('sum','out');
    group('propulsion','Propulsion','Measured RPM bends an already-ringing alloy layer and opens the acoustic carrier.',
      ['clutch','red','core','engine-level','alloy','sub','merge','lift','thrust-curve'],[['lift','high'],['core','q']]);
    group('trail','Trailing wake','A delayed, independently filtered stereo return follows the same RPM signal.',
      ['echo','bright','follow','return','spread'],[['echo','time'],['return','gain']]);
    group('instrument','Prometheus Drive','Recorded mechanical energy and a resonant synthetic layer accelerate together.',
      ['@propulsion','@trail','sum']);
  });

  instrument({
    id:'requiem',name:'Mechanical Requiem',badge:'Event composition',
    description:'A slow toll under a moving line of glass and distant steel.',
    tip:'Audition to start the toll and melody preview. While it plays, drive and shift to add steel accents. Use a MIDI file to give the glass line a new melody.',
    controls:[
      ['toll','amplitude','Procession','Level of the slow, low toll.',0,1,.01],
      ['glass','amplitude','Glass choir','Level of the MIDI voice.',0,.86,.01],
      ['plate','amplitude','Machinery','Level of the gear and clutch accents.',0,.75,.01],
      ['tail','gain','Distance','Level of the delayed chamber response.',0,.82,.01]]
  },({add,trigger,sound,chain,group})=>{
    add('hand','manual');add('notes','midi');add('gear','gear');add('clutch','clutch');
    add('toll','sample',{sound:'local',bank:'TITAN Church Bells',play:'natural',tuning:'native',attack:.005,intensity:.87,amplitude:.76});
    add('glass','resonator',{sound:'glass',note:'follow',pitch:-12,decay:1.8,attack:.026,intensity:.76,amplitude:.61});
    add('plate','resonator',{sound:'plate',pitch:-5,decay:4.1,attack:.007,intensity:.7,amplitude:.46});
    add('cantor','panner',{pan:-.45});add('striker','panner',{pan:.36});add('space-in','mixer',{gain:.8});
    add('shadow','delay',{time:.37});add('room','verb');add('tail','gain',{gain:.47});
    add('sum','mixer',{gain:.8});add('out','output',{gain:.88});
    trigger(['hand'],['toll']);trigger(['notes'],['glass']);trigger(['gear','clutch'],['plate']);
    chain('glass','cantor','sum');chain('plate','striker','sum');sound('toll','sum');
    sound('toll','space-in',.83);sound('cantor','space-in',.57);sound('striker','space-in',.75);
    chain('space-in','shadow','room','tail','sum','out');
    group('voices','Processional voices','Manual, musical and vehicle events excite distinct resonant bodies.',
      ['gear','clutch','toll','glass','plate','cantor','striker'],[['glass','decay'],['toll','tailScale']]);
    group('echo-field','Chamber response','Each voice feeds an explicitly weighted delayed send.',
      ['space-in','shadow','room','tail'],[['shadow','time'],['tail','gain']]);
    group('instrument','Mechanical Requiem','Independent acoustic voices form a composition from human, MIDI and cockpit actions.',
      ['@voices','@echo-field','sum']);
  });

  instrument({
    id:'atelier',name:'ElectroBayan Atelier',badge:'Local sample instrument',
    description:'An editable sampled-reed instrument with staged breath, body and presence.',
    tip:'Play the reed instrument. Loading Original Bayan automatically supplies the reed voice. Hold throttle to open the tone. Playback leaves looping off.',
    controls:[
      ['primary','bank','Reed bank','Assign the same name as your loaded local sample bank. The default is a generated reed surrogate.'],
      ['primary','attack','Bellows attack · s','Attack ramp on the sampled reeds.',.005,.19,.001],
      ['primary','release','Release · s','Release after a MIDI note ends.',.04,.6,.01],
      ['bellows','high','Brightness · Hz','Filter ceiling at full throttle.',750,8100,25],
      ['tail','gain','Room','Level of the convolution return.',0,.58,.01]]
  },({add,trigger,sound,chain,shape,group})=>{
    add('notes','midi');add('throttle','throttle');
    add('primary','sample',{sound:'local',bank:'Atelier reeds',note:'follow',play:'hold',loop:'off',
      attack:.022,release:.19,intensity:.95,amplitude:.88});
    add('key','sample',{sound:'felt',note:'fixed',attack:.004,decay:.14,pitch:3,intensity:.26,amplitude:.32});
    add('sum-in','mixer',{gain:.82});add('formant','filter',{mode:'lowpass',cutoff:2400,q:.85});
    add('limiter','dynamics',{threshold:-17});add('room','verb');add('tail','gain',{gain:.29});
    add('sum','mixer',{gain:.85});add('out','output',{gain:.95});
    trigger(['notes'],['primary','key']);sound('primary','sum-in');sound('key','sum-in',.63);
    shape('bellows','throttle','formant','cutoff',{low:1440,high:5400,points:[[0,0],[.3,.11],[1,1]]});
    chain('sum-in','formant','limiter','sum');chain('limiter','room','tail','sum');sound('sum','out');
    group('reeds','Reed rack','Transposed nearest-root samples follow note gates. Swap this bank for your own local folder.',
      ['primary','key','sum-in'],[['primary','bank'],['primary','attack'],['primary','release']]);
    group('instrument','ElectroBayan Atelier','A sampled polyphonic reed instrument with an editable mapping from throttle to timbre.',
      ['@reeds','bellows','formant','limiter','room','tail','sum']);
  });

  for(const item of instruments)if(item.phrase)item.patch.score=item.phrase;

  const builtInBanks=['Foundry pipes','Atelier reeds'];
  function factoryBank(context,name){
    if(!builtInBanks.includes(name))return null;
    const reeds=name==='Atelier reeds';
    const rate=context.sampleRate;
    const length=Math.round(rate*2.6);
    const roots=reeds?[43,55,67,79]:[48,60,72];
    const entries=roots.map(root=>{
      const frequency=440*2**((root-69)/12);
      const partials=reeds?[1,.6,.37,.35,.2,.18,.11,.09,.055,.04]:
        [1,.16,.32,.07,.13,.052,.075,.034];
      const spectrum=partials.map((level,i)=>({level,ratio:i+1})).filter(p=>p.ratio*frequency<rate*.2);
      const buffer=context.createBuffer(1,length,rate);
      const pcm=buffer.getChannelData(0);
      for(let i=0;i<length;i++){
        const t=i/rate, phase=2*Math.PI*frequency*t;
        const onset=Math.min(1,t/(reeds?.028:.044));
        const release=Math.min(1,(length-i)/(.055*rate));
        const trem=1-(reeds?.085:.03)*(1-Math.cos(2*Math.PI*(reeds?4.8:3.6)*t));
        let value=0;
        for(const {level,ratio} of spectrum){
          const rise=Math.min(1,t/(ratio===1?.018:.036));
          value+=rise*level*(Math.sin(phase*ratio+ratio*.11)+
            (reeds?.18:.1)*Math.sin(phase*ratio*(reeds?1.0038:1.0012)+ratio*.22));
        }
        pcm[i]=.26*value*onset*release*trem;
      }
      return {root,file:(reeds?'Generated reed ':'Generated pipe ')+root,buffer};
    });
    return entries;
  }

  window.ApexShowcase={instruments,builtInBanks,factoryBank};
})();
