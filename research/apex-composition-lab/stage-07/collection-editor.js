(() => {
  'use strict';
  const api=window.ApexCollections;
  const ops=window.ApexOperations;
  function element(tag,text) {
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function button(text,action){
    const node=element('button',text);
    node.type='button';node.onclick=action;
    return node;
  }
  function select(entries,value,name){
    const node=element('select');
    node.setAttribute('aria-label',name);
    for(const [id,label] of Object.entries(entries))node.add(new Option(label,id));
    node.value=value;
    return node;
  }
  function label(parent,title,control){
    const field=element('label',title+' ');
    field.append(control);parent.append(field);
  }
  function descriptor(parent,value,name){
    const row=element('div');row.className='collection-editor-row';
    const units=select(ops.unitOptions,value.unit,name+' unit');
    const roles=element('select');
    roles.setAttribute('aria-label',name+' quantity');
    function sync(preferred) {
      roles.replaceChildren();
      for(const role of ops.quantityOptions(units.value))roles.add(new Option(role,role));
      if(ops.quantityOptions(units.value).includes(preferred))roles.value=preferred;
    }
    sync(value.quantity);
    label(row,name+' unit',units);label(row,name+' quantity',roles);
    parent.append(row);
    units.onchange=()=>sync();
    return {unit:units,read:()=>({unit:units.value,quantity:roles.value})};
  }
  const scalarControl=(value,name)=>{
    if(typeof value==='boolean'){
      const input=select({true:'True',false:'False'},String(value),name);
      return {input,read:()=>input.value==='true'};
    }
    const input=element('input');
    input.type='number';input.step='any';input.value=value;
    input.setAttribute('aria-label',name);
    return {input,read:()=>input.valueAsNumber};
  };
  function parseValues(text,boolean){
    const tokens=text.trim()?text.trim().split(/[\s,;]+/u):[];
    if(tokens.length>api.max)throw Error('Maximum table length is 128.');
    if(boolean){
      if(!tokens.every(token=>token==='true'||token==='false'))throw Error('Boolean rows accept true and false.');
      return tokens.map(token=>token==='true');
    }
    const values=tokens.map(Number);
    if(values.some(v=>!Number.isFinite(v)))throw Error('Every row must be a finite number.');
    return values;
  }
  function tableEditor(container,source,destination,status) {
    const description=element('p','Edit one typed column. Paste comma-separated values or a line per row. Apply commits the table through Studio history.');
    const type=descriptor(container,source.element,'Element');
    let values=source.values.slice(), controls=[];
    const rows=element('div');rows.className='collection-editor-grid';
    const pack=element('textarea');pack.rows=3;
    pack.setAttribute('aria-label','Table values to paste or copy');
    const toolbar=element('div');toolbar.className='collection-editor-row';
    const notify=action=>()=>{try{action();status.textContent='';}catch(error){status.textContent=error.message;}};
    function readRows(){
      const current=controls.map(c=>c.read());
      if(current.some(v=>v!==true&&v!==false&&!Number.isFinite(v)))throw Error('Repair the invalid row first.');
      return current;
    }
    function draw(){
      rows.replaceChildren();controls=[];
      values.forEach((value,index)=>{
        const row=element('div');
        const control=scalarControl(value,'Row '+(index+1)+' value');controls.push(control);
        row.append(element('span',String(index+1)), control.input);
        function act(name,fn){
          const btn=button(name,notify(()=>{values=readRows();fn();draw();}));
          btn.setAttribute('aria-label',name+' row '+(index+1));
          row.append(btn);return btn;
        }
        act('↑',()=>{[values[index-1],values[index]]=[values[index],values[index-1]];}).disabled=index===0;
        act('↓',()=>{[values[index+1],values[index]]=[values[index],values[index+1]];}).disabled=index===values.length-1;
        act('Copy',()=>{if(values.length>=api.max)throw Error('Table is full.');values.splice(index,0,values[index]);});
        act('Remove',()=>values.splice(index,1));
        rows.append(row);
      });
      if(!values.length)rows.append(element('p','Empty table'));
      rows.setAttribute('aria-label',values.length+' editable rows');
    }
    const apply=button('Apply table',notify(()=>{
      const config=api.compile('editableTable',{version:1,element:type.read(),values:readRows()}).config;
      destination(config);
    }));
    toolbar.append(
      button('Add row',notify(()=>{
        values=readRows();
        if(values.length>=api.max)throw Error('Table is full.');
        values.push(type.unit.value==='bool'?false:0);draw();
      })),
      button('Import pasted values',notify(()=>{values=parseValues(pack.value,type.unit.value==='bool');draw();})),
      button('Export values to text',notify(()=>{pack.value=readRows().join(', ');pack.focus();pack.select();})),
      apply
    );
    const originalChange=type.unit.onchange;
    type.unit.onchange=()=>{originalChange();values=readRows().map(v=>type.unit.value==='bool'?Boolean(v):Number(v));draw();};
    container.prepend(description);
    container.append(rows,pack,toolbar);
    draw();
  }

  function operationEditor(container,node,source,destination,status){
    const choices=node.kind==='collection'?api.arrayKinds:api.valueKinds;
    const selector=select(choices,source.op,'Collection operation');
    label(container,'Operation',selector);
    let current=structuredClone(source), readDraft;
    const form=element('div');
    const apply=button('Apply collection',()=>{
      try {
        const normalized=api.compile(node.kind,readDraft()).config;
        destination(normalized);
        status.textContent='Collection applied';
      } catch(error){status.textContent=error.message;}
    });
    container.append(form,apply);
    function draw(){
      form.replaceChildren();
      const type=descriptor(form,current.element,'Element');
      const result=['lookup','interpolate'].includes(current.op)?descriptor(form,current.result??current.element,'Result element'):null;
      let kernel=current.kernel;
      const defaults={};
      if(kernel){
        const advanced=element('details');
        advanced.className='collection-editor-kernel';
        advanced.append(element('summary','Loop body · typed operation'));
        const fields=element('div');
        advanced.append(fields);form.append(advanced);
        function drawKernel(){
          fields.replaceChildren();
          window.ApexFoundationEditor.render(fields,ops.compile(kernel),next=>{
            try{
              kernel=next;
              const nextConfig=readDraft();
              const plan=api.compile(node.kind,nextConfig);
              current=structuredClone(plan.config);
              status.textContent='Body staged. Apply collection to commit.';
              draw();
            }catch(error){status.textContent=error.message;return false;}
          });
        }
        drawKernel();
      }
      let plan;
      try{plan=api.compile(node.kind,current);}catch(error){status.textContent=error.message;}
      if(plan)for(const [key,value] of Object.entries(plan.config.defaults)){
        const control=scalarControl(value,plan.inputs[key].name+' default');
        defaults[key]=control.read;
        label(form,plan.inputs[key].name+' default',control.input);
      }
      readDraft=()=>{
        const element=type.read();
        const next={...current,element,...(result?{result:result.read()}:{}),
          defaults:Object.fromEntries(Object.entries(defaults).map(([k,get])=>[k,get()]))};
        if(kernel)next.kernel=kernel;
        return next;
      };
    }
    selector.onchange=()=>{
      current=selector.value===source.op?structuredClone(source):api.configure(node.kind,selector.value);
      draw();
    };
    draw();
  }
  function render(container,node,commit){
    const source=node.collectionPlan.config;
    const area=element('section');area.className='collection-editor';
    const status=element('output');status.setAttribute('role','status');
    if(node.kind==='editableTable')tableEditor(area,source,commit,status);
    else operationEditor(area,node,source,commit,status);
    area.append(status);container.append(area);
  }
  window.ApexCollectionEditor=Object.freeze({render});
})();
