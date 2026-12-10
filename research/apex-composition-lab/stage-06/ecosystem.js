(() => {
  'use strict';
  const api=window.ApexBodies,{make,link,empty}=window.ApexStudioModel;
  const sets={bayan:['titan','left','right'],rail:['hum','traction','overrun','bogie','rolling','metal','suspension','friction','grind','ringing','air'],bells:['bells']};
  const names={bayan:'Unified Bayan',rail:'Rail Mechanism',bells:'TITAN Church Bells'};
  api.catalog=Object.keys(sets).map(id=>({id:'mechanism-'+id,label:names[id],type:'Studio mechanisms'}));
  function insert(p,kind,parent){
    const key=kind.replace('mechanism-','');
    let i=1;while(p.groups.some(g=>g.id==='grp-'+key+i)||p.nodes.some(n=>n.id.startsWith('e3-'+key+i+'-')))i++;
    const tag=key+i,group={id:'grp-'+tag,name:names[key],description:'Open to edit constituent playback, physical coupling and modal response.',
      members:[],inputs:[],outputs:[],parameters:[]};
    function add(k,type,params,title){
      const n=make('e3-'+tag+'-'+k,type,params);n.title=title;p.nodes.push(n);group.members.push(n.id);return n.id;
    }
    const sum=add('sum','mixer',{gain:.76},names[key]+' sum');
    for(const body of sets[key]){
      const bass=body==='titan',reed=key==='bayan',metal=['metal','suspension','friction','grind','ringing','bells'].includes(body),air=body==='air';
      const part=add(body,'body',{body,amplitude:bass?.78:reed?.69:.56,direct:reed?.75:metal||body==='overrun'?0:air?.21:.15,
        sympathy:metal?.92:.48,mechanical:.68,cutoff:bass?580:body==='left'?2400:7600,
        damping:metal?4.7:1.35,pan:body==='left'?-.18:body==='right'?.18:0},api.bodies[body][2]);
      const notes=add(body+'-notes','midi',bass?{interpretation:'bass'}:
        air?{interpretation:'toll',accent:.64,interval:2.8}:
        {noteLow:body==='right'?52:body==='metal'?48:0,noteHigh:body==='left'?69:body==='hum'?55:body==='rolling'?59:127},bass?'Fold shared bass line':'Score · '+api.bodies[body][2]);
      p.links.push(link(notes,part,'trigger'),link(part,sum,'audio'));
      if(body==='bells'){const hand=add('hand','manual',{},'Manual bell strike');p.links.push(link(hand,part,'trigger'));}
      if(metal||air){
        const ev=add(body+'-event',air?'clutch':'gear',{},air?'Clutch release':'Gear impact');
        p.links.push(link(ev,part,'trigger'));
      }
      group.inputs.push({id:part,port:'audio'},{id:part,port:'trigger'});
      group.outputs.push(part);group.parameters.push({id:part,key:'sympathy'},{id:part,key:'mechanical'});
    }
    group.outputs.push(sum);group.parameters.push({id:sum,key:'gain'});p.groups.push(group);
    p.groups.find(g=>g.id===parent)?.members.push(group.id);return group.id;
  }
  api.insert=insert;
  const scenes=[
    ['triad','ElectroBayan Titan · Three manuals',['bayan'],'Overlapping reed registers follow one score. Under load, the pedal swells first and the right hand opens as the engine climbs.'],
    ['metro','Metropolitan Colossus',['rail'],'An electrical drone carries traction and overrun textures. Gear changes strike metal while the score colours its ringing.'],
    ['towers','Titan Cathedral · Resonant towers',['bayan','bells'],'A held reed chord feeds the bronze body. The bell responds to matching partials and sends its decay into a chamber.'],
    ['hull','Mechanical Leviathan · Traction hull',['rail','bayan'],'Engine audio excites the bogie metal. Electric hum feeds the left-hand reeds while traction and overrun trade places.'],
    ['procession','Requiem of Machines · Night procession',['bayan','rail','bells'],'Low reeds carry the procession, air releases mark clutch transitions, and ringing metal opens the bell chamber.'],
    ['transfer','Resonant Ecosystem',['bayan','bells'],'Only the Bayan receives musical notes. Its recorded audio drives the tuned modes of a silent bell. Solo the bell return to hear the transfer.']
  ];
  for(const [id,name,keys,description] of scenes){
    const patch={...empty(),name,score:structuredClone(window.ApexShowcase.instruments.find(x=>x.id==='sanctuary').patch.score)};
    const controls=[],root={id:'grp-'+id,name,description,members:[],inputs:[],outputs:[],parameters:[]};
    const add=(k,kind,params)=>{const n=make('e3-'+id+'-'+k,kind,params);patch.nodes.push(n);root.members.push(n.id);return n.id;};
    const connect=(a,b,port='audio',level=1)=>patch.links.push({...link(a,b,port),level});
    const sum=add('sum','mixer',{gain:.8}),out=make('e3-'+id+'-out','output',{gain:.86});
    patch.nodes.push(out);connect(sum,out.id);root.outputs.push(sum);
    const groups={};
    for(const key of keys){
      const gid=insert(patch,key),g=patch.groups.find(x=>x.id===gid);groups[key]=g;
      root.members.push(gid);const mix=g.outputs.at(-1);connect(mix,sum);
      controls.push({id:mix,key:'gain',label:names[key],tip:'Constituent mix level'});root.parameters.push({id:mix,key:'gain'});
    }
    const body=key=>patch.nodes.find(n=>n.params.body===key).id;
    if(groups.bells&&groups.bayan){
      const bell=body('bells');connect(groups.rail?body('ringing'):groups.bayan.outputs.at(-1),bell,'audio',.85);
      const chamber=add('chamber','cathedralRoom',{});connect(bell,chamber);connect(chamber,sum,'audio',.26);
      if(id==='transfer')patch.links=patch.links.filter(l=>l.target!==bell||l.port!=='trigger');
    }
    if(groups.rail){
      const engine=add('engine','pre',{});connect(engine,body('metal'),'audio',.58);
      if(groups.bayan)connect(body('hum'),body('left'),'audio',.72);
    }
    patch.groups.push(root);
    const item={id,name,description,badge:keys.map(k=>names[k]).join(' · '),tip:'Press Hear this patch or play an imported score. Open Acoustic library for recordings, meters and isolation. Enter a mechanism in Patch Studio to edit its connections.',mode:id==='hull'||id==='metro'?'parallel':'patch',group:root.id,controls,patch};
    window.ApexShowcase.instruments.splice(scenes.findIndex(row=>row[0]===id),0,item);
  }
})();
