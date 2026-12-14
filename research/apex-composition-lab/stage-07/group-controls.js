(() => {
  'use strict';
  const STORAGE_KEY = 'apex.stage07.groups.v1';
  const CAPACITY = 12;
  const MAX_SIZE = 1024 * 1024;
  const element = (tag, text) => {
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    return node;
  };

  function entries(){
    try{
      const data=JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"version":1,"groups":[]}');
      return data.version===1&&Array.isArray(data.groups)&&data.groups.length<=CAPACITY?data.groups:[];
    }catch{return [];}
  }
  function write(groups){
    const serialized=JSON.stringify({version:1,groups});
    if(serialized.length>MAX_SIZE)throw Error('Group library exceeds 1 MiB. Export or remove a group.');
    try{localStorage.setItem(STORAGE_KEY,serialized);}
    catch{throw Error('Browser storage is unavailable. Export the group as JSON.');}
  }
  const library={
    list:()=>entries().map(({id,name})=>({id,name})),
    get(id){
      const row=entries().find(item=>item.id===id);
      if(!row)throw Error('Choose a saved group');
      return row.patch; // Studio compile verifies the complete package before insertion.
    },
    save(name,patch){
      const groups=entries();
      if(groups.length>=CAPACITY)throw Error('The local library holds 12 groups. Export or remove one.');
      const id=crypto.randomUUID();
      write([...groups,{id,name,patch}]);
      return id;
    },
    remove(id){
      if(!entries().some(item=>item.id===id))throw Error('Choose a saved group');
      write(entries().filter(item=>item.id!==id));
    }
  };
  function appearance(parameter){
    const value=Number.isFinite(parameter.effective)?new Intl.NumberFormat('en',{maximumSignificantDigits:7}).format(parameter.effective):'Unavailable';
    return 'Effective '+value+(parameter.unit?' '+parameter.unit:'')+(parameter.writer?' · graph override':'');
  }
  function dock(api){
    const details=element('details');details.className='phase4-group-dock';
    details.hidden=true;
    const title=element('summary','Exposed instrument controls');
    const rows=element('div');rows.className='phase4-group-control-list';
    const status=element('p');status.setAttribute('role','status');
    details.append(title,rows,status);
    let signature='', timer=null;
    const displays=new Map();
    const update=()=>{
      const values=api.read().filter(parameter=>parameter.main);
      details.hidden=!values.length;
      if(!values.length){details.open=false;return;}
      title.textContent='Exposed instrument controls · '+values.length;
      const stamp=JSON.stringify(values.map(({base,effective,writer,...metadata})=>metadata));
      if(stamp!==signature){
        signature=stamp;displays.clear();
        rows.replaceChildren(...values.map(p=>{
          const row=element('div');row.className='phase4-exposed-row';
          const description=element('small',[p.group,p.category,p.description].filter(Boolean).join(' · '));
          const label=element('label',p.name);
          const input=element('input');
          input.setAttribute('aria-label',p.name);
          input.type=p.control==='slider'?'range':'number';
          input.min=p.range[0];input.max=p.range[1];
          input.step=p.step??'any';input.value=p.base;
          input.title=p.quantity||'Manual value';
          input.onchange=()=>{
            try{
              api.write(p.id,input.valueAsNumber);
              status.textContent=p.name+' base updated';
            }catch(error){status.textContent=error.message;}
            update();
          };
          label.append(input);
          const output=element('output',appearance(p));
          const locate=element('button','Open node');locate.type='button';
          locate.onclick=()=>api.reveal(p.nodeId);
          displays.set(p.id,{input,output});
          row.append(description,label,output,locate);
          return row;
        }));
      }
      for(const p of values){
        const record=displays.get(p.id);
        if(document.activeElement!==record.input)record.input.value=p.base;
        const text=appearance(p);
        if(record.output.textContent!==text)record.output.textContent=text;
      }
    };
    details.addEventListener('toggle',()=>{
      if(timer!==null){clearInterval(timer);timer=null;}
      if(details.open&&!details.hidden){
        update();
        timer=setInterval(()=>{if(!document.hidden)update();},250);
      }
    });
    return { element:details, update };
  }
  window.ApexGroupControls={dock,library};
})();
