(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const c=window.ApexCollections;
  const pitch={unit:'cents',quantity:'Pitch interval'};
  const ratio={unit:'factor',quantity:'Frequency ratio'};
  const Hz={unit:'Hz',quantity:'Frequency'};
  const tunes={custom:[0,117,471,690],rast:[0,200,350,500,700,900,1050],hijaz:[0,100,400,500,700,800,1000]};
  const values={...tunes};
  const plan=(kind,config)=>c.compile(kind,{version:1,...config});
  const nearest=plan('collectionValue',{op:'nearest',element:pitch,defaults:{period:1200}});
  const ratios=plan('collection',{op:'map',element:pitch,kernel:{op:'centsToRatio'}});
  const frequencies=plan('collection',{op:'map',element:ratio,kernel:{op:'multiply',ports:{a:ratio,b:Hz}}});
  const fmt=x=>x.toLocaleString(undefined,{maximumFractionDigits:5});
  let table=plan('editableTable',{element:pitch,values:values.custom});
  function assertValid(field){
    if(!field.checkValidity()||!Number.isFinite(field.valueAsNumber))throw Error(field.parentElement.textContent.trim()+' is out of range.');
    return field.valueAsNumber;
  }
  function show(){
    try{
      const fixed=assertValid(get('fixed')),rpm=assertValid(get('rpm')),register=assertValid(get('register'));
      const track=Math.max(10,rpm/60),mode=get('mode').value, list=table.run();
      const snapped=nearest.run({values:list,query:1200*Math.log2(track/fixed)});
      const raw=mode==='fixed'?fixed:mode==='track'?track:fixed*2**(snapped/1200);
      const tonic=raw*2**register;
      const mapped=ratios.run({values:list}),hz=frequencies.run({values:mapped,b:tonic});
      if(!hz)throw Error(frequencies.error);
      const rows=[];
      for(let i=0;i<hz.length;i++){
        const tr=document.createElement('tr');
        for(const value of [i,fmt(list.array[i]),fmt(mapped.array[i]),fmt(hz.array[i])]){
          const td=document.createElement('td');td.textContent=value;tr.append(td);
        }
        rows.push(tr);
      }
      get('pitches').replaceChildren(...rows);
      get('state').textContent=fmt(tonic)+' Hz tonic · '+hz.length+' degrees · '+(nearest.steps+ratios.steps+frequencies.steps)+' bounded steps';
    }catch(error){get('state').textContent=error.message;}
  }
  get('tuning').onchange=()=>{
    const next=values[get('tuning').value];
    get('degrees').value=next.join(', ');
    table=plan('editableTable',{element:pitch,values:next});show();
  };
  get('apply').onclick=()=>{
    try{
      const tokens=get('degrees').value.trim().split(/[,\s]+/u).filter(Boolean);
      const next=tokens.map(Number);
      if(next.length<2||next.length>128||next.some(x=>!Number.isFinite(x)||x<0||x>=1200))
        throw Error('Enter 2–128 finite degrees from 0 through less than 1200 cents.');
      table=plan('editableTable',{element:pitch,values:next});
      values[get('tuning').value]=next;
      show();
    }catch(error){get('state').textContent=error.message;}
  };
  get('form').onsubmit=event=>{event.preventDefault();show();};
  for(const field of ['mode','fixed','rpm','register'])get(field).oninput=show;
  show();
})();
