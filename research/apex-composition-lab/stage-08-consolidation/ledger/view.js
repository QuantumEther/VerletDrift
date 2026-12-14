'use strict';
async function load() {
  const [inventory,observations]=await Promise.all(['inventory.json','observations.json'].map(async name=>{
    const response=await fetch(name);
    if(!response.ok) throw Error('Cannot read '+name);
    return response.json();
  }));
  const probes=new Map(observations.rows.map(row=>[row.id,row]));
  const [search,kind,status]=document.querySelector('form').elements;
  const list=document.querySelector('main'), more=document.getElementById('more');
  const fields={key:'Key',kind:'Kind',owner:'Owner',origin:'Stage 07',destination:'Stage 08',source:'Original reference',
    conditions:'Conditions',attention:'Review',operation:'Operation',preset:'Preset',confidence:'Evidence grade',evidence:'Evidence',limits:'Limits',
    presentation:'Prior proposal',recovery:'Recovery'};
  for(const value of Object.keys(inventory.summary.byStatus))status.add(new Option(value,value));
  function create(tag,text) {
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    return el;
  }
  let result;
  function append(){
    const start=list.childElementCount;
    for(const row of result.slice(start,start+50)){
      const details=create('details'),summary=create('summary');
      summary.append(create('b',row.name),create('span',row.status+' · '+row.family));
      details.append(summary);
      details.addEventListener('toggle',()=>{
        if(!details.open||details.childElementCount>1)return;
        const dl=create('dl');
        for(const [key,name] of Object.entries(fields))if(row[key]?.length)dl.append(create('dt',name),create('dd',row[key]));
        details.append(dl);
        if(row.kind==='adjustment'&&probes.has(row.key)){
          details.append(create('pre',JSON.stringify(probes.get(row.key),null,2)));
        }
      });
      list.append(details);
    }
    more.hidden=list.childElementCount>=result.length;
    document.getElementById('status').textContent=list.childElementCount+' shown · '+result.length+' matches';
  }
  function refresh() {
    const term=search.value.trim().toLowerCase();
    result=inventory.rows.filter(row=>{
      if(status.value&&status.value!==row.status)return false;
      const subset=kind.value;
      if(subset==='prior'&&!row.priorHigh)return false;
      if(subset==='new'&&row.confidence!=='Phase V pass')return false;
      if(subset==='remaining'&&(row.kind!=='adjustment'||row.priorHigh||row.confidence==='Phase V pass'))return false;
      if(!['all','new','prior','remaining'].includes(subset)&&row.kind!==subset&&!row.attention?.includes(subset))return false;
      return [row.name,row.id,row.key,row.owner,row.family,row.evidence].join(' ').toLowerCase().includes(term);
    });
    list.replaceChildren();
    append();
  }
  more.onclick=append;
  document.querySelector('form').oninput=refresh;
  refresh();
}
load().catch(error=>document.getElementById('status').textContent=error.message);
