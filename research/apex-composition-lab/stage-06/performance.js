(() => {
  'use strict';
  const profiles={
    Conservative:{sample:34,tail:14,resonator:14,bodySample:96,transient:24,decodedMiB:320,bodyTail:24,bodyModal:96,motor:24,bodyNode:12,persistent:false},
    Balanced:{sample:64,tail:24,resonator:24,bodySample:128,transient:32,decodedMiB:320,bodyTail:32,bodyModal:128,motor:32,bodyNode:24,persistent:false},
    Extended:{sample:128,tail:48,resonator:48,bodySample:256,transient:64,decodedMiB:448,bodyTail:64,bodyModal:256,motor:48,bodyNode:48,persistent:false}
  };
  const limits={sample:512,tail:256,resonator:256,bodySample:512,transient:256,decodedMiB:768,bodyTail:256,bodyModal:512,motor:96,bodyNode:96};
  function read(){
    try{
      const saved=JSON.parse(localStorage.getItem('apex-vi3-performance'));
      const result={...profiles.Balanced};
      for(const [key,max] of Object.entries(limits))if(Number.isInteger(saved?.[key])&&saved[key]>=1&&saved[key]<=max)result[key]=saved[key];
      result.persistent=saved?.persistent===true;
      return result;
    }catch{return {...profiles.Balanced};}
  }
  const budget=read();
  function install({panel,element,button,labeled,audio}){
    const dialog=element('dialog',undefined,{className:'v63-performance',ariaLabel:'APEX performance'});
    const summary=element('pre');
    const controls=element('div',undefined,{className:'v63-budget'});
    const inputs={};
    const save=()=>{try{localStorage.setItem('apex-vi3-performance',JSON.stringify(budget));}catch{}};
    const labels={sample:'General sample voices',tail:'General natural tails',resonator:'General resonator voices',
      bodySample:'Sustained mechanism samples',transient:'Transient mechanism samples',decodedMiB:'Decoded local PCM · MiB',bodyTail:'Mechanism bell tails',bodyModal:'Mechanism modal sources',motor:'Continuous mechanical sources',bodyNode:'Sources per body per pool'};
    for(const [key,max] of Object.entries(limits)){
      const input=inputs[key]=element('input',undefined,{type:'number',min:1,max,value:budget[key],step:1});
      input.onchange=()=>{if(input.validity.valid&&Number.isInteger(input.valueAsNumber))budget[key]=input.valueAsNumber;input.value=budget[key];save();};
      controls.append(labeled(labels[key],input));
    }
    const persistent=element('input',undefined,{type:'checkbox',checked:budget.persistent});
    persistent.onchange=()=>{budget.persistent=persistent.checked;save();};
    const presets=element('select',undefined,{ariaLabel:'Polyphony profile'});
    presets.add(new Option('Choose budget profile',''));
    for(const name of Object.keys(profiles))presets.add(new Option(name,name));
    presets.onchange=()=>{
      if(!profiles[presets.value])return;
      Object.assign(budget,profiles[presets.value]);
      for(const [key,input] of Object.entries(inputs))input.value=budget[key];
      persistent.checked=budget.persistent;save();
    };
    const link=element('a','Open hardware benchmark',{target:'_blank',rel:'noopener'});
    link.href=new URL('benchmark.html',document.querySelector('script[src*="stage-06/performance.js"]').src);
    const close=button('Close',()=>dialog.close());
    const graphTime=[],frameTime=[];let prev=0,last=0;
    const record=(samples,ms)=>{samples.push(ms);if(samples.length>180)samples.shift();};
    function paint(ts){
      if(prev&&ts-prev<500)record(frameTime,ts-prev);
      prev=ts;
      if(ts-last<300)return;last=ts;
      const engine=audio();
      if(!engine){summary.textContent='Enable studio audio to see live voice and sample statistics.';return;}
      const q=list=>list.length?[...list].sort((a,b)=>a-b)[Math.floor((list.length-1)*.95)].toFixed(2)+' ms':'—';
      const data=engine.performanceSnapshot();
      const body=Object.entries(data.body).map(([name,count])=>labels[name]+' '+count+'/'+budget[name]).join(' · ');
      const general=Object.entries(data.general).map(([name,count])=>labels[name]+' '+count+'/'+budget[name]).join(' · ');
      summary.textContent=[
        'AudioContext '+engine.context.sampleRate+' Hz · '+engine.context.state,
        'Mechanism sources · '+body,
        'General voices · '+general,
        'Oscillators · '+data.modal+' independent · '+data.persistent+' persistent modes',
        'Releasing · '+data.releasing+' · stolen '+engine.stats.stolen,
        'Rejected events · '+engine.stats.rejected+' · partially served '+engine.stats.partial,
        'Allocation pressure · '+(Object.entries(engine.stats.reasons).map(([key,count])=>key+' '+count).join(' · ')||'none'),
        'Incompatible excitations · '+engine.stats.incompatible+' · deferred mechanical starts '+engine.stats.mechanicalDeferred,
        'Unique decoded PCM referenced by studio · '+(data.bytes/1048576).toFixed(1)+' MiB',
        'Analysis worker jobs · '+window.ApexModalAnalysis.stats.completed+' finished · '+window.ApexModalAnalysis.stats.busy+' active · '+Math.round(window.ApexModalAnalysis.stats.cpuMs)+' ms worker compute',
        'Foreground animation frame p95 · '+q(frameTime)+' · graph audio update p95 · '+q(graphTime),
        'Browser exposes no live render deadline, underrun or DSP headroom counter.'
      ].join('\n');
    }
    const reset=button('Reset counters',()=>{
      const stats=audio()?.stats;
      if(stats)Object.assign(stats,{rejected:0,partial:0,incompatible:0,mechanicalDeferred:0,stolen:0,reasons:{}});
      last=-Infinity;paint(performance.now());
    });
    dialog.append(element('header'),element('h3','Performance & polyphony'),close,presets,reset,controls,labeled('Experimental persistent musical modes',persistent),
      element('p','Persistent modes keep phase between nearby excitations and can sound different during repeated notes. The reference renderer remains the default. Limits apply to new starts.'),link,summary);
    dialog.querySelector('header').append(dialog.querySelector('h3'),close);
    document.body.append(dialog);
    const opener=button('Performance',()=>{graphTime.length=frameTime.length=0;prev=last=0;dialog.showModal();paint(performance.now());});
    panel.querySelector('.ac-nav').append(opener);
    dialog.addEventListener('close',()=>opener.focus());
    return {frame(ts){if(dialog.open)paint(ts);},update(ms){if(dialog.open)record(graphTime,ms);},observed:()=>dialog.open};
  }
  window.ApexPerformance={budget,profiles,install};
})();
