'use strict';
const run=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {nodes,inputs,outputs}=require('./inventory.json');
const node=id=>nodes.findIndex(n=>n.id===id);
const stage=process.argv.includes('--successor')?'08':'07';
const successor=stage==='08';
const cases=[];
for(const source of ['Control:throttle','Studio Vehicle:throttle']){
  for(const [target,key] of [['Node:units','in'],['Node:map','in'],['WIRE19 operators:mapRange','a'],['Studio Control:map','value']]){
    const expected=successor||key==='value'||source==='Control:throttle'&&key==='in';
    cases.push([source,target,key,expected]);
  }
}
cases.push(
  ['Node:constant@ms','Node:map@seconds','in',true],
  ['Control:rpmRaw','Node:map','in',true],
  ['Control:throttle','WIRE19 operators:mapRange@pedal','a',true],
  ['Studio Vehicle:throttle','Studio Control:foundation@pedal','a',true],
  ['Studio Events:manual','Studio Voices:sample','trigger',true],
  ['Studio Voices:sample','Studio Audio:output','audio',true],
  ['Studio Spectral:analyzer','Studio Spectral:imprint','profile',true],
  ['Studio Audio:gain','Studio Control:map','value',false],
  ['Studio Collections:collection','Studio Collections:collectionValue','values',true],
  ['Studio Control:lfo','Node:units','in',false],
  ['Control:boomQ','Node:magnitude@Q','in',false],
  ['Control:boomQ','Studio Control:magnitude@Q','value',true],
  ['Node:constant@ms','Node:rate','in',true]
);
run(stage,async frame=>{
  if(successor){
    await frame.locator('#wireToolbarAdd').click();
    const menu=await frame.locator('#wireQuickResults').evaluate(el=>Array.from(el.options,o=>[o.value,o.textContent]));
    await frame.locator('#wireQuickCancel').click();
    fs.writeFileSync(__dirname+'/menu-08.json',JSON.stringify(menu)+'\n');
  }
  const rows=[];
  for(const [from,to,key,expected] of cases){
    const a=outputs.find(p=>p.node===node(from));
    const b=inputs.find(p=>p.node===node(to)&&p.key===key);
    assert(a&&b,from+' → '+to+' '+key);
    const {state,title,approval,result}=await frame.evaluate(async ({a,b,src,dst,key})=>{
      const wire=[],studio=[];
      for(const [port,n] of [[a,src],[b,dst]]){
        if(n.host)continue;
        const item={...n.config,id:port.endpoint};
        if(item.kind==='constant')item.value=250;
        (n.engine==='Studio'?studio:wire).push(item);
      }
      const m=ApexStudioModel;
      qa.studio.restore(qa.studio.prepare(m.empty()));
      qa.wireApply(qa.wirePrepareGraph({version:3,nodes:wire,links:[]}));
      qa.studio.restore(qa.studio.prepare({...m.empty(),nodes:studio}));
      for(const id of ['rpmRaw','throttle',src.host].filter(Boolean))qa.wirePinControl(id,true);
      qa.wireRender();
      document.querySelector('#wireFit').click();

      function press(p){
        const selector='#wireCanvasBoard [data-endpoint="'+p.endpoint+'"][data-jack="'+p.dir+'"]'+(p.dir==='in'?'[data-port="'+key+'"]':'');
        const socket=[...document.querySelectorAll(selector)].find(el=>el.getClientRects().length);
        if(!socket)throw Error('Missing visible socket '+selector);
        const info={state:socket.dataset.state,title:socket.title};
        socket.click();
        return info;
      }
      press(a);
      const {state,title}=press(b);
      const approval=(()=>{
      if(document.querySelector('#a8Planner[open]')){
        const text=document.querySelector('#a8Title').textContent;
        document.querySelector('#a8Apply').click();
        return text;
      }
      if(qa.WIRE19.panel.mapper.open){
        qa.WIRE19.panel.mapper.querySelector('[type=submit]').click();
        return 'Explicit map';
      }
      return null;
      })();

      const result=(target=>{
      const h=qa;
      const read=()=>[...h.WIRE19.routes,...h.studio.links()].map(e=>[e.source,e.target,e.port,e.binding?.kind]);
      const before=read();
      const snapshot=JSON.parse(JSON.stringify(h.presetSnapshot()));
      h.presetApply(snapshot);
      return {edges:read(),roundTrip:JSON.stringify(before)===JSON.stringify(read()),value:h.WIRE19.values.get(target)??null};

      })(b.endpoint);
      return {state,title,approval,result};
    },{a,b,src:nodes[a.node],dst:nodes[b.node],key});
    rows.push({from,to,key,state,title,approval,...result});
    console.log(from,to,state,approval,result.edges.length,result.value);
    assert.equal(result.edges.some(e=>e[1]===b.endpoint&&e[2]===key),expected,JSON.stringify(rows.at(-1)));
    assert(result.roundTrip);
    if(to==='Node:map@seconds')assert.equal(result.value,.25);
    if(!expected)await frame.locator('#wireCanvasBoard').press('Escape');
  }
  const configured=await frame.evaluate(()=>{
    const m=ApexStudioModel;
    const check=(unit,value,kind,params)=>{
      const h=qa,source='node-value',target='node-result';
      const constant={id:source,kind:'foundation',operation:{op:'constant',constant:{unit,value}}};
      const dst={id:target,kind,...params};
      h.studio.restore(h.studio.prepare(m.empty()));
      h.wireApply(h.wirePrepareGraph({version:3,nodes:[constant,dst],links:[]}));
      const port=kind==='foundation'?'a':'in';
      if(canvasProbe.eligible(source,target,port))throw Error('Configured input failed for '+unit);
      h.wireApply(h.wirePrepareGraph(canvasProbe.plan(source,target,port)));
      if(unit==='dB'){
        const op=m.make('e3-gain','foundation',{operation:{op:'dBToGain'}});
        h.studio.restore(h.studio.prepare({...m.empty(),nodes:[op]}));
        h.studio.connect(source,'e3-gain','a');
      }
      const data=JSON.parse(JSON.stringify(h.presetSnapshot()));
      h.presetApply(data);
      return {unit,value,result:h.WIRE19.values.get(target),studio:h.studio.links().length};
    };
    const notes=check('dB',-6,'foundation',{operation:{op:'dBToGain'}});
    const torque=check('N·m',125,'magnitude',{referenceUnit:'N·m'});
    const quality=check('Q',2,'magnitude',{referenceUnit:'Q'});
    const table=m.make('e3-notes','editableTable');
    const at=m.make('e3-degree','collectionValue',{collection:{...ApexCollections.configure('collectionValue'),element:table.params.collection.element}});
    qa.studio.restore(qa.studio.prepare({...m.empty(),nodes:[table,at]}));
    qa.studio.connect(table.id,at.id,'values');
    qa.presetApply(JSON.parse(JSON.stringify(qa.presetSnapshot())));
    return {notes,torque,quality,table:qa.studio.links()[0].binding};
  });
  assert.equal(configured.notes.studio,1);
  assert(Math.abs(configured.notes.result-10**(-6/20))<1e-9);
  assert.equal(configured.torque.result,125);
  assert.equal(configured.quality.result,2);
  assert.equal(configured.table.unit,'cents');
  const state=await frame.evaluate(()=>{
    const m=ApexStudioModel;
    const group=(id,members)=>({id,name:id,description:'',members,inputs:[{id:'e3-gain',port:'audio'}],outputs:['e3-gain'],parameters:[]});
    const patch={...m.empty(),nodes:[m.make('e3-test','sample'),m.make('e3-gain','gain'),m.make('e3-out','output'),m.make('e3-a','map'),m.make('e3-b','map')],
      groups:[group('grp-inner',['e3-gain']),group('grp-outer',['grp-inner'])]};
    const s=qa.studio;
    s.restore(s.prepare(patch));
    qa.wireApply(qa.wirePrepareGraph({version:3,nodes:[],links:[]}));
    const output=s.connect('e3-gain','e3-out','audio');
    s.connect('e3-test','e3-gain','audio');
    const hidden=s.portError('e3-a','e3-gain','gain');
    s.cut(new Set([output.id]));
    const cut=s.links().length;
    s.connect('e3-gain','e3-out','audio');
    s.connect('e3-a','e3-out','gain');
    s.connect('e3-b','e3-out','gain');
    const copy=JSON.parse(JSON.stringify(qa.presetSnapshot()));
    qa.presetApply(copy);
    return {groups:s.data().groups.length,hidden,cut,restored:s.links().map(e=>e.id)};
  });
  assert.equal(state.groups,2);
  assert.match(state.hidden,/Expose/);
  assert.equal(state.cut,1);
  assert.equal(state.restored.length,3);
  assert(state.restored.includes('e3-b>e3-out:gain'));
  fs.writeFileSync(__dirname+'/state-'+stage+'.json',JSON.stringify({state,configured},null,2)+'\n');
  fs.writeFileSync(__dirname+'/sockets-'+stage+'.json',JSON.stringify(rows,null,2)+'\n');
}).catch(error=>{console.error(error);process.exitCode=1;});
