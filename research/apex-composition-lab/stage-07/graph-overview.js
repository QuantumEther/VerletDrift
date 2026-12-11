(() => {
  'use strict';

  function project({stockNodes,controls,signals,studioNodes,groups,stockLinks,studioLinks,label,ports}){
    const parents=new Map();
    for(const group of groups)for(const member of group.members)parents.set(member,group);
    const endpoint=id=>{
      const owner=studioNodes.has(id)?'studio':stockNodes.has(id)?'wire19':
        controls.has(id)?'cockpit':signals.has(id)?'signal':null;
      if(!owner)return null;
      const path=[];
      for(let group=parents.get(id);group;group=parents.get(group.id))path.unshift({id:group.id,name:group.name});
      return {id,key:owner+':'+id,owner,label:label(id),path,
        muted:Boolean((studioNodes.get(id)??stockNodes.get(id))?.muted)};
    };
    const nodes=new Map();
    const add=id=>{
      if(!nodes.has(id))nodes.set(id,endpoint(id));
      return nodes.get(id);
    };
    for(const id of stockNodes.keys())add(id);
    for(const id of studioNodes.keys())add(id);
    const routes=[];
    for(const [owner,links] of [['wire19',stockLinks],['studio',studioLinks]]){
      for(const link of links){
        const source=add(link.source),target=add(link.target);
        if(!source||!target)continue;
        const inlet=ports(link.target).find(port=>port.key===link.port);
        routes.push({key:owner+':'+link.id,id:link.id,owner,
          source,target,port:link.port,inlet:inlet?.name??link.port,
          type:link.type??'control',bridge:owner==='studio'&&source.owner!=='studio',
          muted:Boolean(link.muted)||source.muted,
          targetMuted:target.muted,
          binding:link.binding?{...link.binding}:null,legacy:Boolean(link.legacyUnit)});
      }
    }
    return {nodes:[...nodes.values()].filter(Boolean),routes};
  }

  function upstream(routes,target){
    const incoming=new Map();
    for(const route of routes){
      if(!incoming.has(route.target.key))incoming.set(route.target.key,[]);
      incoming.get(route.target.key).push(route);
    }
    const seen=new Set(),matches=new Set(),pending=[target];
    while(pending.length){
      const key=pending.pop();
      if(seen.has(key))continue;
      seen.add(key);
      for(const route of incoming.get(key)??[]){
        matches.add(route.key);
        pending.push(route.source.key);
      }
    }
    return matches;
  }

  function install({panel,snapshot,choices,connect,reveal}){
    const element=(tag,text)=>{
      const node=document.createElement(tag);
      if(text!==undefined)node.textContent=text;
      return node;
    };
    const dialog=element('dialog');
    dialog.className='apex-graph-overview';
    dialog.setAttribute('aria-labelledby','apexGraphOverviewTitle');
    const title=element('h2','Graph overview');title.id='apexGraphOverviewTitle';
    const close=element('button','Close');
    const header=element('header');header.append(title,close);
    const settings=element('div');settings.className='apex-overview-filters';
    const field=(name,control,container=settings)=>{
      const label=element('label',name);
      label.append(control);container.append(label);
    };
    const search=element('input');search.type='search';search.placeholder='Node, socket or group';
    const scope=element('select');
    const kinds=[['all','All routes'],['bridge','WIRE19 → Studio bridges'],['wire19','WIRE19 routes'],['studio','Studio routes'],
      ['control','Control'],['audio','Audio'],['event','Event'],['spectrum','Spectrum']];
    for(const [value,name] of kinds)scope.add(new Option(name,value));
    const target=element('select');
    field('Search',search);field('Show',scope);field('Trace upstream to',target);
    const count=element('p');count.setAttribute('role','status');
    const results=element('ul');results.className='apex-overview-routes';
    const trial=element('details');
    trial.className='apex-overview-trial';
    trial.append(element('summary','Connect ports'));
    const controls=element('div');controls.className='apex-overview-filters';
    const from=element('select'),to=element('select');
    field('Source output',from,controls);field('Destination input',to,controls);
    const feedback=element('p');feedback.setAttribute('role','status');
    const apply=element('button','Connect');apply.disabled=true;
    trial.append(controls,feedback,apply);
    dialog.append(header,trial,settings,count,results);
    document.body.append(dialog);
    const opener=element('button','Graph overview');
    panel.querySelector('.wire-navigation').append(opener);

    const domain={wire19:'WIRE19',studio:'Studio',cockpit:'Cockpit',signal:'Vehicle signal'};
    const context=end=>[domain[end.owner],...end.path.map(group=>group.name)].join(' / ');
    const describe=route=>{
      const binding=route.binding;
      if(binding?.kind==='unit')return binding.from+' → '+binding.to;
      if(binding?.kind==='magnitude')return 'MagnitudeIn('+binding.referenceUnit+')';
      if(route.legacy)return 'Legacy numeric mapping';
      if(binding?.kind==='raw')return 'Raw numeric transfer';
      return '';
    };
    let graph;
    function render(){
      const trace=target.value?upstream(graph.routes,target.value):null;
      const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const matches=route=>{
        if(trace&&!trace.has(route.key))return false;
        if(scope.value!=='all'&&(scope.value==='bridge'?!route.bridge:
          scope.value!==route.owner&&scope.value!==route.type))return false;
        if(!terms.length)return true;
        const text=[route.source.label,route.target.label,context(route.source),context(route.target),
          route.inlet,route.port,route.type,describe(route)].join(' ').toLowerCase();
        return terms.every(term=>text.includes(term));
      };
      const visible=graph.routes.filter(matches);
      const bridges=graph.routes.filter(route=>route.bridge).length;
      count.textContent=visible.length+' of '+graph.routes.length+' cables · '+bridges+' WIRE19 → Studio bridges'+
        (trace?' · Structural upstream trace':'');
      results.replaceChildren();
      if(!visible.length){results.append(element('li','No cables match this view.'));return;}
      for(const route of visible){
        const row=element('li'),action=element('button');
        action.dataset.route=route.key;
        action.append(element('strong',route.source.label+' → '+route.target.label+' · '+route.inlet));
        action.append(element('span',[route.type,context(route.source)+' → '+context(route.target),
          describe(route),route.muted?'Muted':route.targetMuted?'Target muted':''].filter(Boolean).join(' · ')));
        action.onclick=()=>{dialog.close('reveal');reveal(route);};
        row.append(action);results.append(row);
      }
    }
    function refreshRoutes(){
      graph=project(snapshot());
      const last=target.value;
      target.replaceChildren(new Option('Any destination',''));
      const destinations=new Set(graph.routes.map(route=>route.target.key));
      for(const end of graph.nodes.filter(node=>destinations.has(node.key)).sort((a,b)=>a.label.localeCompare(b.label)))
        target.add(new Option(end.label+' · '+context(end),end.key));
      if(destinations.has(last))target.value=last;
      render();
    }
    function addOptions(select,rows){
      const groups=new Map();
      for(const row of rows){
        if(!groups.has(row.group)){
          const group=element('optgroup');group.label=row.group;
          groups.set(row.group,group);select.append(group);
        }
        groups.get(row.group).append(new Option(row.label,row.value));
      }
    }
    const selected=()=>[from.value,...to.value.split('|')];
    function preview(){
      apply.disabled=true;
      const [source,destination,port]=selected();
      if(!source||!destination){feedback.textContent='Choose an output and an input.';return;}
      try{
        const result=connect(source,destination,port);
        if(result.existing){feedback.textContent='These ports are already connected.';return;}
        apply.disabled=false;
        feedback.textContent=[result.replace?'Replaces the cable on this input.':'Ready to connect.',
          result.conversion?'Unit adapter '+result.conversion+'.':null].filter(Boolean).join(' ');
      }catch(error){feedback.textContent=error.message;}
    }
    trial.addEventListener('toggle',()=>{
      if(!trial.open||from.options.length)return;
      const paths=new Map(graph.nodes.map(node=>[node.id,node.path.map(group=>group.name)]));
      const endpoints=choices().map(end=>({...end,label:[...(paths.get(end.id)??[]),end.label].join(' / ')}))
        .sort((a,b)=>a.label.localeCompare(b.label));
      from.add(new Option('Choose an output',''));
      to.add(new Option('Choose an input',''));
      addOptions(from,endpoints.filter(end=>end.output).map(end=>({...end,value:end.id})));
      addOptions(to,endpoints.flatMap(end=>end.ports.map(port=>({
        group:end.group,value:end.id+'|'+port.key,label:end.label+' · '+port.name
      }))));
      preview();
    });
    from.onchange=to.onchange=preview;
    apply.onclick=()=>{
      try{
        const result=connect(...selected(),true);
        refreshRoutes();preview();
        feedback.textContent=result.existing?'These ports are already connected.':'Cable connected.';
      }catch(error){apply.disabled=true;feedback.textContent=error.message;}
    };
    opener.onclick=()=>{
      search.value='';scope.value='all';target.value='';
      trial.open=false;from.replaceChildren();to.replaceChildren();
      refreshRoutes();dialog.showModal();search.focus();
    };
    close.onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      graph=null;
      results.replaceChildren();
      if(dialog.returnValue!=='reveal')opener.focus();
      dialog.returnValue='';
    });
    search.oninput=scope.onchange=target.onchange=render;
  }

  window.ApexGraphOverview={project,upstream,install};
})();
