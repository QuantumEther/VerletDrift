'use strict';
const $=id=>document.getElementById(id);
const element=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const grades={A:'Direct draft',B:'Representation conversion',C:'Explicit map',D:'Configured rate',
  E:'Reverse routing boundary',F:'Incorrect rejection',G:'Incorrect acceptance',H:'Intentional restriction',
  I:'Incorrect transfer',J:'Unusable',U:'Unresolved'};
const fmt=n=>n.toLocaleString('en');
async function read(name){
  const response=await fetch(name+'.json');
  if(!response.ok)throw Error('Cannot load '+name);
  return response.json();
}
async function main(){
  const [inventory,base,changes,before,after,menu08,examples]=await Promise.all(['inventory','matrix','successor','sockets-07','sockets-08','menu-08','examples'].map(read));
  const {nodes,inputs,outputs}=inventory;
  const alias=new Map(menu08);
  for(const [key,value] of menu08){
    if(key.startsWith('Instrument math:'))alias.set('Studio Control:foundation@'+key.split(':')[1],value);
  }
  const altered=new Map(changes);
  const input=i=>inputs[i%inputs.length],output=i=>outputs[Math.floor(i/inputs.length)];
  const evidence=new Map();
  for(const [stage,rows] of [['07',before],['08',after]])for(const row of rows){
    const source=outputs.findIndex(p=>nodes[p.node].id===row.from);
    const dest=inputs.findIndex(p=>nodes[p.node].id===row.to&&p.key===row.key);
    const idx=source*inputs.length+dest;
    if(!evidence.has(idx))evidence.set(idx,{});
    evidence.get(idx)[stage]=row;
  }
  const summary=Object.entries(grades).map(([g,name])=>g+' · '+name+' '+fmt(base.counts[g]||0));
  $('grades').textContent=summary.join(' / ');
  $('summary').textContent=fmt(base.total)+' port pairs · '+inventory.menu.length+' → '+menu08.length+' Add Node choices · '+nodes.length+' node configurations including detector variants · '+fmt(changes.length)+' changes in canvas eligibility.';
  const controls={};
  function filter(id,title,values){
    const label=element('label',title),input=values?document.createElement('select'):document.createElement('input');
    if(values){
      input.add(new Option('All',''));
      for(const [value,text] of values)input.add(new Option(text,value));
    }else{
      input.type='search';
      const list=element('datalist','');
      list.id=id+'-list';
      const ports=id==='from'?outputs:inputs;
      for(const n of new Set(ports.map(p=>nodes[p.node]))){
        list.append(new Option(alias.get(n.id)??n.label,n.id));
      }
      input.setAttribute('list',list.id);
      label.append(list);
    }
    input.id=id;label.append(input);$('filters').append(label);controls[id]=input;
    input.oninput=search;
  }
  const all=[...outputs,...inputs];
  const options=(ports,key)=>[...new Set(ports.map(p=>p[key]||'Unknown'))].sort().map(s=>[s,s]);
  filter('from','Source name or ID');filter('out','Source port',options(outputs,'key'));
  filter('to','Destination name or ID');filter('in','Input socket',options(inputs,'key'));
  for(const [key,label] of [['quantity','Quantity'],['unit','Unit'],['signalClass','Signal class']])filter(key,label,options(all,key));
  filter('engine','Evaluator',options(nodes,'engine'));
  filter('grade','Stage 07 classification',Object.entries(grades));
  filter('test','Show',[['changed','Changed eligibility'],['pedal','Original throttle cases'],['verified','Rendered socket trials'],['accepted','Compiled drafts'],['declined','Rejected drafts']]);
  let page=0,selected=-1,indices=[];
  const size=16;
  function search(){
    const f=Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,c.value.trim()]));
    const exact=new Set(nodes.map(n=>n.id));
    const matches=(p,query,key)=>{
      const n=nodes[p.node];
      const aliases=[n.label,n.id,p.name,alias.get(n.id)].join(' ').toLowerCase();
      return (!key||p.key===key)&&(!query||(exact.has(query)?n.id===query:aliases.includes(query.toLowerCase())));
    };
    const origins=outputs.map(p=>matches(p,f.from,f.out)),targets=inputs.map(p=>matches(p,f.to,f.in));
    const active=['unit','quantity','signalClass'].filter(key=>f[key]);
    indices=[];
    let eligible=0,successor=0;
    for(let i=0;i<base.cells.length;i++){
      const r=base.records[base.cells[i]];
      if(!r||!origins[Math.floor(i/inputs.length)]||!targets[i%inputs.length]||f.grade&&r.grade!==f.grade)continue;
      if(f.test==='pedal'&&(!evidence.has(i)||input(i).id.includes('@')))continue;
      if(f.test==='changed'&&!altered.has(i)||f.test==='verified'&&!evidence.has(i)||f.test==='accepted'&&!r.accepted||f.test==='declined'&&r.accepted)continue;
      const a=output(i),b=input(i);
      if(f.engine&&nodes[a.node].engine!==f.engine&&nodes[b.node].engine!==f.engine)continue;
      if(active.some(k=>(a[k]||'Unknown')!==f[k]&&(b[k]||'Unknown')!==f[k]))continue;
      indices.push(i);
      if(r.eligible)eligible++;
      if(altered.get(i)??r.eligible)successor++;
    }
    $('counts').textContent=fmt(indices.length)+' pairs · '+fmt(eligible)+' offered in Stage 07 · '+fmt(successor)+' offered in Stage 08';
    page=0;show();
  }
  function preset(values){
    for(const [k,c] of Object.entries(controls))c.value=values[k]||'';
    search();
  }
  $('pedal').onclick=()=>preset({from:'throttle',to:'map',test:'pedal'});
  $('changed').onclick=()=>preset({test:'changed'});$('verified').onclick=()=>preset({test:'verified'});
  $('reset').onclick=()=>preset({});
  $('prev').onclick=()=>{page--;show();};$('next').onclick=()=>{page++;show();};
  function show(){
    const start=page*size;
    $('rows').replaceChildren();
    $('number').textContent=indices.length?(start+1)+'–'+Math.min(indices.length,start+size)+' / '+fmt(indices.length):'No matches';
    $('prev').disabled=!page;$('next').disabled=start+size>=indices.length;
    for(const i of indices.slice(start,start+size)){
      const row=document.createElement('tr'),a=output(i),b=input(i),r=base.records[base.cells[i]];
      const source=document.createElement('td'),link=element('button',nodes[a.node].label);
      source.append(link,element('small',nodes[a.node].engine+' · '+a.key));
      const destination=element('td',nodes[b.node].label);
      destination.append(element('small',nodes[b.node].engine+' · '+b.key));
      row.append(source,destination,element('td',r.grade),element('td',(altered.get(i)??r.eligible?'Yes':'No')+(evidence.has(i)?' ✓':'')));
      row.onclick=()=>pick(i,row);$('rows').append(row);
    }
    pick(indices[start],$('rows').firstChild);
  }
  function pick(i,row){
    const detail=$('detail');detail.replaceChildren();
    if(!row){detail.textContent='Try a broader filter.';return;}
    if(selected!==-1)selected.classList.remove('picked');
    row.classList.add('picked');selected=row;
    const a=output(i),b=input(i),from=nodes[a.node],to=nodes[b.node],r=base.records[base.cells[i]];
    detail.append(element('h2',from.label+' → '+to.label),element('strong',r.grade+' · '+grades[r.grade]),
      element('p',a.name+' → '+b.name+' · '+r.quantity+(r.saturation?' · check clamping':'')));
    if(r.error)detail.append(element('p',r.error));
    if(r.compileError)detail.append(element('p','Compiler · '+r.compileError));
    const trial=evidence.get(i);
    const path=trial?.['08']?.approval;
    let guide;
    if(path)guide=path+' · review the proposal and apply it. See the exact endpoints in the socket evidence.';
    else if(r.accepted)guide=({map:'Confirm the proposed Map Range endpoints.',units:'Use the automatic Map to units stage.',unit:'The saved unit binding converts '+a.unit+' to '+b.unit+'.',raw:'Direct numeric cable. Verify ranges and the intended meaning.',blip:'Select the source in the detector input menu.','inferred rate':'The free input adopts the source unit.'})[r.method]||'Connect the output directly to '+b.key+'.';
    else if(altered.get(i))guide='Review the Stage 08 proposal. The planner may configure the input, substitute a vehicle signal or insert a map. Apply validates the full graph.';
    else if(from.host==='boomQ'&&b.unit==='Q')guide='The global Q knob exposes a scalar socket. Use MagnitudeIn · instrument with Q as the reference.';
    else if(b.quantity==='Decibel level'&&r.quantity==='unknown')guide='Choose Typed constant → Decibel level in dB as the source.';
    else if(from.host&&from.host===to.host)guide='Self connection would create a cycle. Use a different source.';
    else if(r.quantity==='class')guide='Use a source of the matching data type and signal class.';
    else if(r.grade==='E'||from.engine==='Studio'&&to.engine==='WIRE19')guide='Keep downstream math inside the instrument or use an equivalent vehicle signal.';
    else if(b.signalClass==='collection')guide='Match element quantities and units in both inspectors.';
    else if(r.quantity==='unknown')guide='Choose a verified source. Check the source unit before using an explicit numeric map.';
    else guide='Match the declared input quantity or use an explicit mapping where the relationship is intentional.';
    detail.append(element('p',guide),element('small',r.saved?'Draft recompiled after JSON restoration.':'No restored draft.'));
    function fold(title,value){
      const box=document.createElement('details');
      box.append(element('summary',title),element('pre',JSON.stringify(value,null,2)));detail.append(box);
    }
    if(trial)fold('✓ Rendered socket evidence',trial);
    fold('Output · '+from.id,{port:a,node:from});
    fold('Input · '+to.id,{port:b,node:to});
    fold('Stage 08 menu', {source:alias.get(from.id)??from.label,destination:alias.get(to.id)??to.label});
    const boundary=from.engine==='Studio'&&to.engine==='WIRE19';
    const math=a.signalClass!==b.signalClass||a.dataType!==b.dataType?'Different signal or data types':
      a.dimension&&b.dimension?a.dimension===b.dimension?'Same dimension':'Different dimensions':
      a.signalClass==='control'?'Dimension unspecified':'Match the payload contract';
    const runtime=boundary?'Reverse direction requires substitution or local processing':
      from.engine===to.engine?'Within one evaluator':'Forward bridge, subject to matching input contract';
    fold('Connection expectations',{math,semantic:r.quantity,runtime});
    fold('Validator record',r);
    const sample=examples.stats[b.node].examples['in/'+b.key];
    if(sample)fold('Working input example',sample.draft);
  }
  $('pedal').click();
}
main().catch(error=>{$('summary').textContent=error.message+' · Serve the extracted repository over HTTP.';});
