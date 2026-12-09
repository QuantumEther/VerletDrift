(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {fields,types}=window.ApexStudioModel;
  const kindColor={Events:'#e6a875',Vehicle:'#79c4d3',Voices:'#d3acf0',Audio:'#cdbdea','Engine taps':'#baa9d6',Control:'#78bfb4',Spectral:'#e5d67e'};
  function diagram(instrument,element){
    const canvas=element('canvas',undefined,{width:336,height:72,className:'v-showcase-diagram'});
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d'),{nodes,links}=instrument.patch;
    const depth=new Map(nodes.map(n=>[n.id,0]));
    for(let i=0;i<nodes.length;i++)for(const l of links)depth.set(l.target,Math.max(depth.get(l.target),depth.get(l.source)+1));
    const columns=Array.from({length:Math.max(...depth.values())+1},()=>[]);
    for(const n of nodes)columns[depth.get(n.id)].push(n);
    const positions=new Map();
    columns.forEach((list,x)=>list.forEach((n,y)=>positions.set(n.id,[12+x*310/Math.max(columns.length-1,1),(y+1)*72/(list.length+1),kindColor[types[n.kind].group]])));
    ctx.lineWidth=1;
    for(const l of links){
      const [ax,ay,color]=positions.get(l.source),[bx,by]=positions.get(l.target);
      ctx.strokeStyle=color+'80';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo((ax+bx)/2,ay);ctx.lineTo((ax+bx)/2,by);ctx.lineTo(bx,by);ctx.stroke();
    }
    for(const [x,y,color] of positions.values()){ctx.fillStyle=color;ctx.fillRect(x-2.5,y-2.5,5,5);}
    return canvas;
  }
  function install({host,panel,ui,desk,graph,mutate,previewMacro,element,button,handle,labeled,load}){
    const instruments=window.ApexShowcase?.instruments??[];
    const tools=panel.querySelector('.studio-tools');
    const [top,transport,assets]=tools.querySelectorAll('.studio-toolbar');
    const header=panel.querySelector('header'),nav=panel.querySelector('.ac-nav'),bench=panel.querySelector('.ac-bench');
    const inspect=$('wireInspector'),work=panel.querySelector('.wire-workspace'),scroller=work.querySelector('.wire-canvas-scroll');
    const right=element('aside',undefined,{className:'v-inspector',ariaLabel:'Patch inspector'});
    inspect.before(right);right.append(inspect);
    const splitter=element('div',undefined,{className:'v-splitter',tabIndex:0});
    splitter.setAttribute('role','separator');splitter.setAttribute('aria-orientation','vertical');
    splitter.setAttribute('aria-label','Inspector width');work.append(splitter);
    function resizeInspector(size){
      const low=Math.min(215,Math.round(work.clientWidth*.32)),high=Math.round(work.clientWidth*.60);
      const width=Math.min(high,Math.max(low,Math.round(size)));
      work.style.setProperty('--v-inspector-width',width+'px');
      splitter.setAttribute('aria-valuemin',String(low));splitter.setAttribute('aria-valuemax',String(high));splitter.setAttribute('aria-valuenow',String(width));
    }
    splitter.onpointerdown=e=>{if(e.button===0)splitter.setPointerCapture(e.pointerId);};
    splitter.onpointermove=e=>{if(splitter.hasPointerCapture(e.pointerId))resizeInspector(work.getBoundingClientRect().right-e.clientX);};
    splitter.ondblclick=()=>{work.style.removeProperty('--v-inspector-width');splitter.setAttribute('aria-valuenow',String(right.clientWidth));};
    splitter.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();resizeInspector(right.clientWidth+(e.key==='ArrowLeft'?24:-24));
      }
    };
    splitter.onfocus=()=>splitter.setAttribute('aria-valuenow',String(right.clientWidth));
    const macros=element('section',undefined,{className:'v-macros'});
    right.prepend(desk.monitor,macros);
    const performance=element('section',undefined,{className:'v-performance'});
    const gallery=element('section',undefined,{className:'v-gallery',ariaLabel:'Instrument gallery'});
    work.after(performance,gallery);
    const libraryGrid=element('div',undefined,{className:'v-instrument-grid'});
    gallery.append(element('h2','Instrument Gallery'),libraryGrid);

    function setView(view,shiftFocus=false){
      if(view!=='lab'&&view!=='patch')desk.suspend();
      previewMacro();
      panel.dataset.view=view;
      if(view==='lab'){panel.dataset.inspector='on';inspectToggle.setAttribute('aria-pressed','true');}
      for(const item of nav.querySelectorAll('[data-view]'))item.setAttribute('aria-pressed',String(item.dataset.view===view));
      if(view==='lab')inspect.open=true;
      if(view==='patch'||view==='lab'){host.invalidate();host.render();host.fit();}
      changed();
      if(shiftFocus){
        const target=view==='patch'||view==='lab'?$('wireCanvasBoard'):
          view==='performance'?$('acHear'):gallery.querySelector('button');
        target?.focus({preventScroll:true});
      }
    }
    function openInstrument(item,view,hear){
      load(item);
      setView(view,true);
      if(hear)$('acHear').click();
    }
    for(const item of instruments){
      const card=element('article',undefined,{className:'v-instrument'});
      const actions=element('div',undefined,{className:'v-instrument-actions'});
      actions.append(button('Play',()=>openInstrument(item,'performance',true)),button('Open patch',()=>openInstrument(item,'patch',false)));
      card.append(element('small',item.badge),element('h3',item.name),element('p',item.description),diagram(item,element),actions);
      libraryGrid.append(card);
    }

    const stage=element('small','APEX COMPOSITION LAB',{className:'v-brand'});
    $('wire19Title').textContent='Spectral & Musical Studio';
    $('wire19Title').before(stage);
    const title=element('div',undefined,{className:'v-title'});stage.before(title);title.append(stage,$('wire19Title'));
    nav.replaceChildren();
    for(const [key,name] of [['gallery','Gallery'],['performance','Perform'],['patch','Patch Studio'],['lab','Acoustic Lab']]){
      const tab=button(name,()=>setView(key));tab.dataset.view=key;nav.append(tab);
    }
    nav.append(button('Cockpit',()=>panel.close()));
    const settings=element('details',undefined,{className:'v-pop v-settings'});
    settings.append(element('summary','Patch & assets'),top,assets,tools.querySelector('.studio-guide'));
    const legacyClose=header.querySelector('form');legacyClose.before(settings);legacyClose.remove();
    const listen=bench.querySelector('label'),release=bench.lastElementChild;
    transport.prepend(ui.name,$('acHear'));
    transport.append(listen);
    const advancedDrive=element('details',undefined,{className:'v-pop v-drive-options'});
    advancedDrive.append(element('summary','Drive options'));
    for(const flag of [ui.extra,ui.assist])advancedDrive.append(flag.closest('label'));
    advancedDrive.append(ui.audio,release);transport.append(advancedDrive);
    const toolbar=panel.querySelector('.wire-toolbar');
    toolbar.prepend(bench.querySelector('.ac-crumb'));
    const graphNav=toolbar.querySelector('.wire-navigation');
    const more=element('details',undefined,{className:'v-pop v-more'});
    more.append(element('summary','Graph tools'),bench, panel.querySelector('.ac-tools'),panel.querySelector(':scope > .ac-tools:last-of-type'));
    // Keep the original tool controls mounted so their bindings and undo scope stay shared.
    graphNav.append(more);
    toolbar.after($('wireCanvasHelp'));
    const inspectToggle=button('Inspector',()=>{
      panel.dataset.inspector=panel.dataset.inspector==='off'?'on':'off';
      inspectToggle.setAttribute('aria-pressed',String(panel.dataset.inspector!=='off'));
      if(panel.dataset.inspector==='off')desk.suspend();
      host.invalidate();host.render();
    });
    inspectToggle.setAttribute('aria-pressed','true');
    graphNav.append(inspectToggle);
    const depth=button('Compact',()=>{
      const board=$('wireCanvasBoard'),compact=board.dataset.density!=='compact';
      board.dataset.density=compact?'compact':'auto';
      depth.setAttribute('aria-pressed',String(compact));
    });
    graphNav.append(depth);
    const focus=button('Focus',()=>{
      const board=$('wireCanvasBoard'),focused=board.dataset.focusMode!=='true';
      board.dataset.focusMode=String(focused);focus.setAttribute('aria-pressed',String(focused));
    });
    graphNav.append(focus);
    const minimap=bench.querySelector('.ac-map');scroller.after(minimap);minimap.classList.add('v-minimap');

    const toolbarPrimary=$('wireToolbarAdd');
    toolbarPrimary.textContent='Add node';
    $('wireCanvasClearFocus').textContent='Clear focus';
    const help=$('wireCanvasHelp');help.setAttribute('aria-live','off');
    const status=ui.status;status.classList.add('v-status');
    const compare=button('Hear original',handle(async()=>{
      const original=desk.mode()==='dry';
      await desk.setMode(original?'patch':'dry');
      refreshCompare();
    }));
    function refreshCompare(){
      const caption=desk.mode()==='dry'?'Hear patch':'Hear original';
      if(compare.textContent!==caption)compare.textContent=caption;
    }
    transport.insertBefore(compare,listen);
    panel.addEventListener('apex-listen-change',refreshCompare);
    const playbackTitle=element('h2');
    const playbackTip=element('p');
    const controls=element('div',undefined,{className:'v-performance-controls'});
    performance.append(playbackTitle,playbackTip,controls);
    const stat=element('div',undefined,{className:'v-performance-actions'});
    stat.append(button('Edit instrument',()=>setView('patch',true)),button('Browse instruments',()=>setView('gallery',true)));
    performance.append(stat);
    const performanceDiagram=element('div',undefined,{className:'v-performance-diagram'});
    performance.append(performanceDiagram);

    function populate(box,instrument,range,restoreFocus){
      const focused=restoreFocus?document.activeElement?.dataset.macro:undefined;
      box.replaceChildren();
      if(!instrument)return;
      const state=graph().data;
      const group=state.groups.find(g=>g.id===instrument.group);
      if(!group)return;
      for(const macro of instrument.controls){
        const n=state.nodes.find(n=>n.id===macro.id),spec=fields[macro.key];
        if(!n||(!spec&&macro.key!=='bank')||!group.parameters.some(x=>x.id===n.id&&x.key===macro.key))continue;
        if(macro.key==='bank'){
          const input=element('input',undefined,{type:'text',value:n.params.bank,maxLength:64,onchange:handle(e=>{
            mutate(d=>{d.nodes.find(node=>node.id===n.id).params.bank=e.target.value.trim();});
          })});
          const row=labeled(macro.label,input);row.className='v-macro';row.append(element('small',macro.tip));box.append(row);continue;
        }
        const min=macro.min??spec.min,max=macro.max??spec.max,step=macro.step??spec.step;
        const id=n.id+'-'+macro.key;
        const input=element('input',undefined,{type:range?'range':'number',min,max,step:range?step:'any',value:n.params[macro.key],title:macro.tip});
        input.dataset.macro=id;
        input.classList.add('v-native-range');
        const value=element('output',String(n.params[macro.key]));
        input.oninput=()=>{value.value=input.value;if(range)previewMacro(n.id,macro.key,input.valueAsNumber);};
        input.onpointercancel=()=>{previewMacro();input.value=n.params[macro.key];value.value=input.value;};
        input.onchange=handle(()=>{
          const v=input.valueAsNumber;
          try{
            if(!Number.isFinite(v)||v<min||v>max)throw Error('Choose a value within the macro range');
            mutate(d=>{d.nodes.find(node=>node.id===n.id).params[macro.key]=v;});
          }catch(error){previewMacro();input.value=n.params[macro.key];value.value=input.value;throw error;}
        });
        const row=labeled(macro.label,input);row.className='v-macro';
        if(range)row.append(value);
        row.append(element('small',macro.tip??spec.label));
        box.append(row);
      }
      if(focused)box.querySelector('[data-macro="'+focused+'"]')?.focus({preventScroll:true});
    }
    let previous=null;
    function changed(){
      const name=graph().data.name,item=instruments.find(x=>x.patch.name===name);
      const group=item&&graph().data.groups.some(g=>g.id===item.group);
      const drawing=group?item:null;
      macros.hidden=!drawing||panel.dataset.view==='lab';
      if(!macros.hidden){
        macros.replaceChildren(element('h3','Performance controls'));
        const container=element('div');populate(container,drawing,false,false);
        macros.append(container,button('Open instrument group',()=>desk.enter(drawing.group)));
      }
      playbackTitle.textContent=name;
      playbackTip.textContent=item?.tip??ui.guide.textContent;
      if(panel.dataset.view==='performance')populate(controls,drawing,true,true);
      if(previous!==item){performanceDiagram.replaceChildren();if(item)performanceDiagram.append(diagram(item,element));previous=item;}
    }
    panel.addEventListener('pointerdown',e=>{
      for(const menu of [settings,more,advancedDrive])if(menu.open&&!menu.contains(e.target))menu.open=false;
    });
    panel.addEventListener('close',()=>previewMacro());
    setView('patch');
    return {changed};
  }
  window.ApexWorkspace={install};
})();
