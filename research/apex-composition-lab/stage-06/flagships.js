(() => {
  'use strict';
  const model=window.ApexStudioModel;
  const showcase=window.ApexShowcase;
  const bellBank='TITAN Church Bells',bassBank='Bayan Titan';
  const original=showcase.factoryBank;
  showcase.builtInBanks.push(bellBank,bassBank);
  showcase.factoryBank=(context,name)=>{
    if(name!==bellBank&&name!==bassBank)return original(context,name);
    const bell=name===bellBank,roots=bell?[48,55,60]:[12,15,18,21,24,27,30,34];
    return roots.map((root,index)=>{
      const hz=440*2**((root-69)/12),rate=context.sampleRate,length=Math.floor(rate*(bell?9:3.4));
      const buffer=context.createBuffer(2,length,rate);
      for(let ch=0;ch<2;ch++){
        const pcm=buffer.getChannelData(ch),modes=bell?[.5,1,1.195,1.498,2.002,2.515,3.01]:[1,2,3,4,5,6,7,8];
        for(let i=0;i<length;i++){
          const t=i/rate,phase=2*Math.PI*hz*t;
          let value=0;
          for(const [k,mode] of modes.entries())
            value+=(bell?Math.exp(-t*(.52+k*.46)):1)*Math.sin(phase*mode+ch*.07*k)/(1+k*.65);
          pcm[i]=value*(bell?.29:.15)*Math.min(1,t/(bell?.004:.16))*Math.min(1,(length-i)/(rate*.3));
        }
      }
      return {file:bell?['Sanctuary surrogate','Bourdon surrogate','Last Toll surrogate'][index]:'Titan reed '+root,root,buffer};
    });
  };

  const score=[];
  for(const [bar,chord] of [[0,[48,55,63]],[2.5,[44,56,60]],[5,[41,53,68]],[7.5,[43,55,59]],[10,[48,55,63]]]){
    chord.forEach((n,i)=>score.push({n,start:bar,end:bar+1.73,vel:i===0?.9:.67}));
    score.push({n:chord[2]+12,start:bar+1.35,end:bar+2.2,vel:.59});
  }
  function make(id,name,badge,description,tip,assemble){
    const patch={...model.empty(),name,score:structuredClone(score)},prefix='e3-'+id+'-',groupId='grp-'+id;
    const key=x=>prefix+x;
    const add=(id,kind,title,params)=>{patch.nodes.push({...model.make(key(id),kind,params),title});};
    const join=(from,to,port='audio',level=1)=>patch.links.push({...model.link(key(from),key(to),port),level});
    const chain=(...ids)=>ids.slice(1).forEach((id,i)=>join(ids[i],id));
    const macros=[];
    const expose=(id,keyName,label,tip)=>macros.push({id:key(id),key:keyName,label,tip});
    add('out','output','Patch output',{gain:.87});
    assemble({add,join,chain,expose});
    const members=patch.nodes.filter(n=>n.id!==key('out')).map(n=>n.id);
    patch.groups.push({id:groupId,name,description,members,inputs:[],outputs:[...new Set(patch.links.filter(l=>l.target===key('out')).map(l=>l.source))],
      parameters:macros.map(({id,key})=>({id,key}))});
    return {id,name,badge,description,tip,patch,group:groupId,controls:macros,mode:'patch'};
  }
  const sanctuary=make('sanctuary','TITAN Cathedral · The Last Sanctuary','Bells and titan bass',
    'Sparse tolls, pedal-depth reeds and a moving glass choir share an original minor score.',
    'Hear the built-in score or load a MIDI song above and press Play score. Start the fixture to add gear strikes. Load the two labeled banks in Acoustic library to use your recordings.',
    ({add,join,chain,expose})=>{
    add('accent','midi','Structural bell accents',{interpretation:'toll',interval:2.1,accent:.83});
    add('shift','gear','Gear engagement');
    add('toll','sample','TITAN church bell',{sound:'local',bank:bellBank,play:'natural',tuning:'native',note:'follow',voices:4,amplitude:.76});
    add('low','midi','Fold to C0–B0',{interpretation:'bass',noteHigh:56});
    add('reed','sample','Bayan Titan foundation',{sound:'local',bank:bassBank,play:'hold',note:'follow',attack:.19,release:.43,amplitude:.82,transpose:3});
    add('keys','midi','Glass choir notes',{noteLow:59});
    add('choir','resonator','Glass choir',{sound:'glass',note:'follow',pitch:-4,decay:3.3,amplitude:.51});
    add('rpm','rpm','Engine RPM');
    add('lift','curve','Chamber brightness',{min:750,max:5200,low:1050,high:6200});
    add('stone','lowpass','Stone aperture',{cutoff:1800});
    add('room','verb','Stone reflections');add('wet','gain','Chamber gain',{gain:.36});add('sum','mixer','Choir and stone',{gain:.76});
    join('accent','toll','trigger');join('shift','toll','trigger');join('low','reed','trigger');join('keys','choir','trigger');
    join('toll','sum');join('reed','sum');join('choir','sum');chain('choir','stone','room','wet','sum');join('rpm','lift','value');join('lift','stone','cutoff');join('sum','out');
    expose('toll','bank','Bell bank','Use the generated bank or a local NATIVE/TITAN collection.');
    expose('reed','bank','Bayan bank','Relink a local Bayan Titan bank.');
    expose('toll','amplitude','Bell weight','Level of the full-length bell layer.');
    expose('reed','amplitude','Foundation','Level of the folded lower register.');
    expose('wet','gain','Stone depth','Level of the wet chamber return.');
  });
  const foundations=make('foundations','ElectroBayan Titan · Imperial Foundations','Complementary reeds',
    'Three sampled ranks rest above a long, low Bayan layer. The foundation follows only the low notes of the score.',
    'Play the score, then load a denser MIDI file. Lower the foundation to hear how the ranks sit above it.',
    ({add,join,chain,expose})=>{
    add('notes','midi','Polyphonic score');add('bass','midi','Folded fifth below',{interpretation:'bass',intervalSemitones:-5,noteHigh:54});
    add('pedal','sample','Titan pedal reeds',{sound:'local',bank:bassBank,play:'hold',note:'follow',attack:.22,release:.57,amplitude:.7});
    for(const [id,pitch,gain] of [['principal',0,.65],['bourdon',-12,.59],['octave',12,.24]]){
      add(id,'sample',id+' rank',{sound:'local',bank:'Foundry pipes',play:'hold',note:'follow',pitch,amplitude:gain});
      join('notes',id,'trigger');
    }
    add('ranks','mixer','Rank sum',{gain:.66});add('room','verb','Nave');add('wet','gain','Nave send',{gain:.26});add('sum','mixer','Main sum',{gain:.8});
    join('bass','pedal','trigger');join('pedal','sum');for(const id of ['principal','bourdon','octave'])join(id,'ranks');
    join('ranks','sum');chain('ranks','room','wet','sum','out');
    expose('pedal','bank','Bayan bank','Generated or local Bayan Titan recordings.');
    expose('pedal','amplitude','Pedal depth','Folded fifth level.');
    expose('principal','amplitude','Principal','Main organ rank.');
    expose('wet','gain','Nave depth','Organ reflection level.');
  });
  const alchemy=make('alchemy','Spectral Alchemy · Furnace Choir','Audio and band profiles',
    'The recorded engine supplies a live band-energy profile that carves the glass choir’s timbre.',
    'Hear the patch to start the fixture and score. Hold throttle while the choir rings, then sweep Imprint. Select the gold cable to inspect the measured bands.',
    ({add,join,chain,expose})=>{
    add('engine','pre','Recorded engine pre-FX');add('bands','analyzer','Engine band energy');add('tilt','mask','Profile tilt',{tilt:.1});
    add('notes','midi','Choir score');add('glass','resonator','Glass ensemble',{sound:'glass',note:'follow',pitch:-7,decay:3,amplitude:.67});
    add('imprint','imprint','Engine-shaped choir',{mix:.86});add('room','verb','Furnace reflection');add('return','gain','Reflection level',{gain:.27});add('sum','mixer','Choir sum',{gain:.79});
    join('engine','bands');join('bands','tilt','profile');join('tilt','imprint','profile');join('notes','glass','trigger');
    chain('glass','imprint','sum');chain('imprint','room','return','sum','out');
    expose('tilt','tilt','Band tilt','Change the balance between low and high profile bands.');
    expose('imprint','mix','Imprint','How strongly the live engine profile shapes the carrier.');
    expose('return','gain','Reflection','Level of the chamber return.');
  });
  showcase.instruments.unshift(sanctuary,foundations,alchemy);
})();
