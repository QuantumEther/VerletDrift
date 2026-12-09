/* E03 adds typed event connections to the isolated z1 cockpit. */
(() => {
  'use strict';
  const types = {
    gear: {label:'Gear engagement', group:'events', out:'event'},
    redline: {label:'Redline crossing', group:'events', out:'event'},
    clutch: {label:'Clutch release', group:'events', out:'event'},
    midi: {label:'MIDI notes', group:'events', out:'event'},
    manual: {label:'Manual trigger', group:'events', out:'event'},
    rpm: {label:'Engine RPM', unit:'rpm', range:[930, 6500], group:'signals', out:'number'},
    torque: {label:'Engine torque', unit:'N·m', range:[0, 300], group:'signals', out:'number'},
    throttle: {label:'Throttle', unit:'ratio', range:[0, 1], group:'signals', out:'number'},
    load: {label:'Engine load', unit:'ratio', range:[0, 1], group:'signals', out:'number'},
    speed: {label:'Vehicle speed', unit:'km/h', range:[0, 120], group:'signals', out:'number'},
    map: {label:'Map Range', group:'signals', out:'number', inputs:{value:'number'}},
    sample: {label:'Sample playback', group:'voices', inputs:{trigger:'event', intensity:'number', pitch:'number', attack:'number', decay:'number'}},
    resonator: {label:'Modal resonator', group:'voices', inputs:{trigger:'event', intensity:'number', pitch:'number', attack:'number', decay:'number'}}
  };
  const numberFields = {
    intensity:['Intensity', 0, 1, .01, .55],
    attack:['Attack (s)', .003, 1, .001, .008],
    decay:['Decay (s)', .025, 10, .025, 1.5],
    pitch:['Pitch (semitones)', -36, 36, 1, 0],
    min:['Input low', -20000, 20000, 'any', 0],
    max:['Input high', -20000, 20000, 'any', 1],
    low:['Output low', -20000, 20000, 'any', .15],
    high:['Output high', -20000, 20000, 'any', .95]
  };
  const choices = {
    sample:{felt:'Felt strike', air:'Air tick', local:'Local sample'},
    resonator:{bell:'Church bell', plate:'Steel plate', glass:'Glass'},
    note:{fixed:'Fixed pitch', follow:'Follow MIDI notes'}
  };
  const profiles = {
    bell:{fundamental:196, ratios:[.5,1,1.195,1.498,2.002,2.515,2.99], levels:[.23,.31,.18,.10,.085,.059,.025], rings:[1,.83,.67,.5,.34,.2,.14]},
    plate:{fundamental:280, ratios:[1,1.42,1.89,2.48,3.72], levels:[.28,.26,.22,.14,.08], rings:[1,.78,.45,.30,.19]},
    glass:{fundamental:349.23, ratios:[1,2.32,3.27,4.54], levels:[.57,.24,.12,.07], rings:[1,.64,.36,.18]}
  };
  const defaults = kind => kind === 'map' ? {min:0,max:1,low:.15,high:.95} :
    types[kind].group === 'voices' ? {intensity:.55,attack:.008,decay:kind==='sample'?.42:2.8,pitch:0,
      sound:kind==='sample'?'felt':'bell',note:'fixed'} : {};
  const node = (id,kind,params={}) => ({id,kind,params:{...defaults(kind),...params}});
  const cable = (from,to,port) => ({from,to,port});
  const patch = (name,nodes,links) => ({version:1,name,nodes,links});
  const demos = [
    {hint:'Start the fixture and request gear 1. To compare torque, return to N, turn off Assisted clutch, then hold A and press 1 with and without W. Strike auditions the bell while parked.',
      patch:patch('Torque bell', [node('gear','gear'),node('strike','manual'),node('torque','torque'),
        node('strength','map',{min:0,max:320,low:.22,high:1}),node('bell','resonator',{decay:4.5})],
        [cable('gear','bell','trigger'),cable('strike','bell','trigger'),cable('torque','strength','value'),cable('strength','bell','intensity')])},
    {hint:'Start the fixture, stay in neutral, enable Extended rev and hold W. The first upward crossing of 6,500 RPM strikes the plate and plays an air tick.',
      patch:patch('Redline shimmer',[node('limit','redline'),node('strike','manual'),node('pedal','throttle'),
        node('strength','map',{low:.26,high:.9}),node('plate','resonator',{sound:'plate',decay:1.3,pitch:7}),
        node('air','sample',{sound:'air',intensity:.55,decay:.22})],
        [cable('limit','plate','trigger'),cable('limit','air','trigger'),cable('strike','plate','trigger'),
          cable('strike','air','trigger'),cable('pedal','strength','value'),cable('strength','plate','intensity')])},
    {hint:'Start the fixture. Hold A until the clutch opens, then release it. Vehicle speed raises the pitch of the sample.',
      patch:patch('Clutch percussion',[node('clutch','clutch'),node('strike','manual'),node('speed','speed'),
        node('bend','map',{max:80,low:-8,high:18}),node('felt','sample',{sound:'felt',decay:.48,intensity:.8})],
        [cable('clutch','felt','trigger'),cable('strike','felt','trigger'),cable('speed','bend','value'),cable('bend','felt','pitch')])},
    {hint:'Play the built-in phrase, tap the note keys or load a MIDI file. Each note starts an independent glass tail.',
      patch:patch('MIDI glass',[node('notes','midi'),node('glass','resonator',{sound:'glass',note:'follow',decay:2.4,intensity:.8}),
        node('felt','sample',{sound:'felt',note:'follow',decay:.12,intensity:.22})],
        [cable('notes','glass','trigger'),cable('notes','felt','trigger')])}
  ];

  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  const own = (obj,key) => Object.hasOwn(obj,key);
  const object = x => x && typeof x === 'object' && !Array.isArray(x);

  function compile(raw) {
    if (!object(raw) || raw.version!==1 || typeof raw.name!=='string' || !raw.name.trim() || raw.name.length>64 ||
        !Array.isArray(raw.nodes) || raw.nodes.length>40 || !Array.isArray(raw.links) || raw.links.length>100) {
      throw Error('Expected an Event Patch v1 with at most 40 nodes and 100 cables');
    }
    const nodes = new Map();
    for (const item of raw.nodes) {
      if (!object(item) || typeof item.id!=='string' || !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(item.id) ||
          nodes.has(item.id) || !own(types,item.kind) || !object(item.params)) throw Error('Invalid or duplicate node');
      const params = defaults(item.kind);
      for (const [key,value] of Object.entries(item.params)) {
        if (!own(params,key)) throw Error('Unknown parameter: '+key);
        if (own(numberFields,key)) {
          const [,min,max] = numberFields[key];
          if (!Number.isFinite(value) || value<min || value>max) throw Error('Out-of-range parameter: '+key);
        } else if (!own(choices[key==='sound'?item.kind:key],value)) throw Error('Unknown sound or MIDI mode');
        params[key] = value;
      }
      if (item.kind==='map' && params.min===params.max) throw Error('Map endpoints must differ');
      nodes.set(item.id,node(item.id,item.kind,params));
    }
    const numeric = new Map(), routes = new Map(), unique = new Set(), links = [];
    for (const item of raw.links) {
      if (!object(item)) throw Error('Invalid cable');
      const {from,to,port} = item;
      const a = nodes.get(from), b = nodes.get(to);
      const out = a && types[a.kind].out, input = b && types[b.kind].inputs?.[port];
      if (!out || out!==input || from===to) throw Error('Cable needs compatible output and input sockets');
      const key = [from,to,port].join(':');
      if (unique.has(key)) throw Error('Duplicate cable');
      unique.add(key);
      if (out==='number') {
        const inputKey = to+':'+port;
        if (numeric.has(inputKey)) throw Error('A modulation inlet accepts one cable');
        numeric.set(inputKey,from);
      } else {
        if (!routes.has(a.kind)) routes.set(a.kind,[]);
        routes.get(a.kind).push({from,target:b});
      }
      links.push(cable(from,to,port));
    }
    for (const n of nodes.values()) {
      const visited = new Set();
      for (let cursor=n.id; cursor; cursor=numeric.get(cursor+':value')) {
        if (visited.has(cursor)) throw Error('Modulation feedback is not allowed');
        visited.add(cursor);
      }
    }
    return {data:patch(raw.name,[...nodes.values()],links),nodes,numeric,routes};
  }

  function valueAt(graph,nodeId,port,snapshot,fallback,map) {
    const upstream = graph.nodes.get(graph.numeric.get(nodeId+':'+port));
    if (!upstream) return fallback;
    if (upstream.kind!=='map') return snapshot[upstream.kind];
    const p=upstream.params;
    const x=valueAt(graph,upstream.id,'value',snapshot,p.min,map);
    return map({fromLow:p.min,fromHigh:p.max,toLow:p.low,toHigh:p.high},x);
  }

  class Voices {
    constructor(context,mixer) {
      this.context=context;
      this.bus=context.createGain();
      this.bus.gain.value=.85;
      this.meter=context.createAnalyser();
      this.meter.fftSize=1024;
      this.bus.connect(this.meter).connect(mixer);
      this.wave=new Float32Array(this.meter.fftSize);
      this.active=new Set();
      this.samples=new Map();
    }

    buffer(sound) {
      if (this.samples.has(sound)) return this.samples.get(sound);
      if (sound==='local') return null;
      const rate=this.context.sampleRate, length=Math.round(rate*(sound==='air'?.33:.65));
      const buffer=this.context.createBuffer(1,length,rate);
      const pcm=buffer.getChannelData(0);
      let seed=1941;
      for (let i=0;i<length;i++) {
        const t=i/rate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2**31-1;
        pcm[i]=sound==='air' ? noise*.64*Math.exp(-t*26) :
          .65*Math.sin(2*Math.PI*(138*t+3*(1-Math.exp(-t*34))))*Math.exp(-t*15)+.21*noise*Math.exp(-t*125);
      }
      this.samples.set(sound,buffer);
      return buffer;
    }

    strike(kind,p,velocity,note) {
      const context=this.context, now=context.currentTime;
      const buffer=kind==='sample'?this.buffer(p.sound):null;
      if (kind==='sample'&&!buffer) return 'Load a local sample for this node';
      if (p.intensity===0) return 'Intensity is zero';
      if (this.active.size>=12) return 'Voice limit reached (12)';
      const spread=p.note==='follow'&&Number.isFinite(note)?note-60:0;
      const ratio=2**(clamp(p.pitch+spread,-48,48)/12);
      const strength=p.intensity*clamp(velocity,0,1);
      const voice={sources:[],nodes:[],remaining:0};
      const start=now+.004;
      const add=(source,level,release,natural=Infinity)=>{
        const length=Math.min(p.attack+release,natural);
        if(length<.002){source.disconnect();return;}
        const rise=Math.min(p.attack,length*.5);
        const gain=context.createGain(), peak=Math.max(.00012,level);
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(peak,start+rise);
        gain.gain.exponentialRampToValueAtTime(.0001,start+length-.001);
        gain.gain.linearRampToValueAtTime(0,start+length);
        source.connect(gain).connect(this.bus);
        voice.sources.push(source);
        voice.nodes.push(source,gain);
        voice.remaining++;
        source.onended=()=>{
          source.disconnect();gain.disconnect();
          if (--voice.remaining===0) this.active.delete(voice);
        };
        source.start(start);
        source.stop(start+length);
      };
      if (kind==='sample') {
        const source=context.createBufferSource();
        source.buffer=buffer;
        source.playbackRate.value=ratio;
        add(source,.10*strength,p.decay,buffer.duration/ratio);
      } else {
        const body=profiles[p.sound];
        body.ratios.forEach((harmonic,i)=>{
          const hz=body.fundamental*harmonic*ratio;
          if(hz>=context.sampleRate*.45)return;
          const source=context.createOscillator();
          source.frequency.value=hz;
          add(source,.21*strength*body.levels[i]*(i<3?1:.6+.4*strength),p.decay*body.rings[i]);
        });
      }
      if(!voice.remaining)return 'No playable frequencies at this pitch';
      this.active.add(voice);
      return '';
    }

    silence() {
      for(const voice of this.active){
        for(const source of voice.sources){source.onended=null;try{source.stop();}catch{}}
        for(const n of voice.nodes)n.disconnect();
      }
      this.active.clear();
    }

    dispose() {
      this.silence();
      this.bus.disconnect();
      this.meter.disconnect();
      this.samples.clear();
    }

    peak() {
      this.meter.getFloatTimeDomainData(this.wave);
      let peak=0;
      for(const x of this.wave)peak=Math.max(peak,Math.abs(x));
      return peak;
    }
  }

  const element = (tag,text,props={}) => Object.assign(document.createElement(tag),props,text===undefined?{}:{textContent:text});
  const button = (text,run) => element('button',text,{type:'button',onclick:run});
  const fill = (select,entries) => select.replaceChildren(...entries.map(([value,label])=>new Option(label,value)));
  const score = [
    [0,60,.86],[.36,67,.72],[.72,72,.85],[1.08,76,.68],[1.44,74,.74],[1.8,67,.64],[2.18,60,.8],[2.18,72,.61]
  ].map(([start,n,vel])=>({start,n,vel}));
  const storageKey = 'APEX_E03_EVENT_PATCH_1';

  function install(host) {
    let graph=compile(demos[0].patch), hint=demos[0].hint, armed=null, voices=null, opening=null, loadingDrive=false;
    let selectedScore=score, timer=0, lastPaint=-Infinity, gearEvent=null, redlineArmed=false, clutchArmed=false;
    let disposed=false, resize, frameRequest=0, triggerCount=0;
    try {
      const saved=localStorage.getItem(storageKey);
      if(saved){graph=compile(JSON.parse(saved));hint='Your last edited patch.';}
    } catch { /* Keep the initial demo when storage is unavailable or stale. */ }
    const ports=new Map(), readouts=new Map(), flashes=new Map();
    const panel=element('section',undefined,{id:'eventPatch',hidden:true});
    panel.setAttribute('aria-label','Event Patch');
    panel.innerHTML=`
      <header><div><small>APEX DYNO / ELECTROBAYAN</small><h2>Event Patch</h2></div>
      <div class="e03-tools"><button type="button" data-ui="arm">Enable audio</button>
      <button type="button" data-ui="panic">Stop tails</button><button type="button" data-ui="close">Hide panel</button></div></header>
      <div class="e03-tools e03-drive">
        <button type="button" data-ui="drive">Start fixture engine</button><button type="button" data-ui="neutral">N</button>
        <button type="button" data-ui="down">Gear −</button><button type="button" data-ui="up">Gear +</button>
        <button type="button" id="e03Throttle">Hold throttle</button><button type="button" id="e03Clutch">Hold clutch</button>
        <label><input data-ui="extended" type="checkbox"> Extended rev</label>
        <label><input data-ui="assist" type="checkbox"> Assisted clutch</label>
        <output data-ui="driveState"></output><small>Hold W for throttle · A for clutch · 1–6 for gear</small>
      </div>
      <div class="e03-tools e03-patch">
        <label>Demo <select data-ui="demos"></select></label><button type="button" data-ui="openDemo">Load demo</button>
        <button type="button" data-ui="new">New patch</button>
        <label>Patch name <input data-ui="name" maxlength="64" size="14"></label>
        <button type="button" data-ui="save">Export patch</button><button type="button" data-ui="load">Import patch</button>
        <input data-ui="patchFile" type="file" accept=".json,application/json" hidden>
      </div>
      <p data-ui="hint"></p>
      <div class="e03-tools">
        <label>Add node <select data-ui="kind"></select></label><button type="button" data-ui="add">Add</button>
        <button type="button" data-ui="sample">Load local sample</button><input data-ui="sampleFile" type="file" accept="audio/*" hidden>
        <small data-ui="sampleName"></small>
      </div>
      <div class="e03-midi e03-tools" data-ui="midi" hidden>
        <button type="button" data-ui="phrase">Play phrase</button><button type="button" data-ui="loadMIDI">Load MIDI</button>
        <input data-ui="midiFile" type="file" accept=".mid,.midi,.rmi,.kar" hidden>
        <span data-ui="keys"></span><small data-ui="scoreName"></small>
      </div>
      <p class="e03-help">Select an output, then an input. Select a connection to disconnect it. Modulation is sampled when a voice starts.</p>
      <footer class="e03-tools"><label>Connection <select data-ui="links"></select></label>
        <button type="button" data-ui="disconnect">Disconnect</button>
        <label>Event level <meter min="0" max=".3" value="0" data-ui="meter"></meter></label>
        <output data-ui="voices">0 active voices</output>
      </footer>
      <div data-ui="status" role="status"></div>
      <div class="e03-scroll"><div class="e03-board" data-ui="board">
        <canvas data-ui="cables" aria-hidden="true"></canvas><div class="e03-grid" data-ui="grid"></div>
      </div></div>
      `;
    document.body.append(panel);
    const ui=Object.fromEntries([...panel.querySelectorAll('[data-ui]')].map(e=>[e.dataset.ui,e]));
    const say = message => {if(ui.status.textContent!==message)ui.status.textContent=message;};
    const safe = action => async event=>{try{await action(event);}catch(e){say(e.message);}};
    const mainLaunch=button('Event Patch',open);
    mainLaunch.id='eventPatchOpen';
    mainLaunch.setAttribute('aria-controls',panel.id);
    host.nodes.header.prepend(mainLaunch);
    host.nodes.editor.querySelector('header').append(button('Event Patch',open));
    const welcomeLaunch=button('Open Event Patch',open);
    welcomeLaunch.id='eventPatchWelcome';
    host.nodes.explore.after(welcomeLaunch);

    function open() {
      if(host.nodes.welcome.open)host.nodes.explore.click();
      if(host.nodes.editor.open)host.nodes.editor.close();
      panel.hidden=false;
      ui.arm.focus();
      drawSoon();
    }
    function close() {panel.hidden=true;mainLaunch.focus();}
    async function enable() {
      if(disposed) throw Error('Event Patch is closed');
      if(!opening)opening=host.audio().then(({context,mixer})=>{
        if(disposed)throw Error('Event Patch is closed');
        return voices??=new Voices(context,mixer);
      }).finally(()=>{opening=null;});
      const engine=await opening;
      ui.arm.textContent='Audio enabled';
      return engine;
    }

    function emit(kind,payload={},origin=null) {
      const routes=graph.routes.get(kind);
      if (!voices || voices.context.state!=='running' || !routes?.length) return;
      const snap=host.snapshot(), hit=new Set();
      for (const {from,target} of routes) {
        if(origin&&origin!==from)continue;
        flashes.set(from,performance.now()+320);
        if(hit.has(target.id))continue;
        hit.add(target.id);
        const params={...target.params};
        for(const key of ['intensity','pitch','attack','decay']){
          const [,low,high]=numberFields[key];
          params[key]=clamp(valueAt(graph,target.id,key,snap,params[key],host.map),low,high);
        }
        const result=voices.strike(target.kind,params,payload.velocity??1,payload.note);
        if(!result)flashes.set(target.id,performance.now()+380);
        const context=kind==='gear'?' '+payload.gear+' · '+Math.round(snap.torque)+' N·m':
          kind==='midi'?' '+payload.note:'';
        const message=types[kind].label+context+' → '+types[target.kind].label+
          (result?' · '+result:' · intensity '+params.intensity.toFixed(2));
        say(message);
        ui.status.dataset.trigger=String(++triggerCount);
      }
    }

    function apply(data,{rerender=true}={}) {
      graph=compile(data);
      try{localStorage.setItem(storageKey,JSON.stringify(graph.data));}catch{/* file export remains available */}
      if(rerender){armed=null;flashes.clear();render();}
    }
    function mutate(change,options) {
      const data=structuredClone(graph.data);
      change(data);
      apply(data,options);
    }
    function replace(data,message) {
      const next=compile(data);
      stopMIDI();
      hint=message;
      apply(next.data);
      say('Loaded '+next.data.name);
    }

    function plug(n,port,type,output) {
      const socket=button((output?'○→ ':'→○ ')+(output?{event:'Event',number:'Value'}[type]:{value:'Value',trigger:'Trigger',intensity:'Intensity',attack:'Attack',decay:'Decay',pitch:'Pitch'}[port]),
        safe(()=>{
          if(output){armed=armed===n.id?null:n.id;refreshArming();return;}
          if(!armed)throw Error('Select an output first');
          mutate(data=>{
            if(type==='number')data.links=data.links.filter(c=>c.to!==n.id||c.port!==port);
            if(!data.links.some(c=>c.from===armed&&c.to===n.id&&c.port===port))data.links.push(cable(armed,n.id,port));
          });
          say('Connected '+socket.textContent.trim());
        }));
      socket.dataset.type=type;
      socket.dataset.direction=output?'out':'in';
      socket.setAttribute('aria-label',types[n.kind].label+' '+(output?'output '+type+' '+n.id:'input '+port+' '+n.id));
      ports.set(n.id+':'+port,socket);
      return socket;
    }

    function refreshArming() {
      const type=armed?types[graph.nodes.get(armed).kind].out:null;
      for(const [key,port] of ports){
        const out=port.dataset.direction==='out';
        port.classList.toggle('armed',key===armed+':out');
        port.classList.toggle('compatible',!out&&type===port.dataset.type);
        if(out)port.setAttribute('aria-pressed',String(key===armed+':out'));
      }
      if(armed)say('Choose a '+type+' input');
    }

    function paramField(n,key){
      const label=element('label');
      const editValue=control=>{
        control.onchange=safe(()=>{
          const value=control.type==='number'?control.valueAsNumber:control.value;
          try{
            mutate(data=>{data.nodes.find(x=>x.id===n.id).params[key]=value;},{rerender:false});
            say('Updated '+types[n.kind].label);
          }catch(e){control.value=graph.nodes.get(n.id).params[key];throw e;}
        });
        return control;
      };
      if(own(numberFields,key)){
        const [name,min,max,step]=numberFields[key];
        label.append(name,editValue(element('input',undefined,{type:'number',min,max,step,value:n.params[key]})));
      }else{
        const select=element('select');
        fill(select,Object.entries(choices[key==='sound'?n.kind:key]));
        select.value=n.params[key];
        label.append(key==='note'?'MIDI pitch':'Sound',editValue(select));
      }
      return label;
    }

    function card(n) {
      const def=types[n.kind], article=element('article');
      article.className='e03-card';article.dataset.node=n.id;
      const title=element('header');
      const remove=button('×',()=>mutate(data=>{
        data.nodes=data.nodes.filter(x=>x.id!==n.id);
        data.links=data.links.filter(x=>x.from!==n.id&&x.to!==n.id);
      }));
      remove.setAttribute('aria-label','Remove '+def.label+' '+n.id);
      title.append(element('h3',def.label),remove);article.append(title);
      if(n.kind==='manual')article.append(button('Strike',safe(async()=>{await enable();emit('manual',{},n.id);})));
      if(def.out==='number') {
        const value=element('output','—');
        readouts.set(n.id,value);article.append(value);
      }
      const sockets=element('div',undefined,{className:'e03-sockets'});
      for(const [port,type] of Object.entries(def.inputs??{}))sockets.append(plug(n,port,type,false));
      if(def.out)sockets.append(plug(n,'out',def.out,true));
      article.append(sockets);
      if(Object.keys(n.params).length){
        const params=element('div',undefined,{className:'e03-params'});
        for(const key of Object.keys(n.params))params.append(paramField(n,key));
        article.append(params);
      }
      return article;
    }

    function render() {
      ports.clear();readouts.clear();resize?.disconnect();
      const lanes=[['events','Event sources'],['signals','Modulation'],['voices','Acoustic voices']].map(([group,name])=>{
        const lane=element('section');
        lane.append(element('h3',name));
        for(const n of graph.nodes.values())if(types[n.kind].group===group)lane.append(card(n));
        return lane;
      });
      ui.grid.replaceChildren(...lanes);
      resize?.observe(ui.board);
      const hasMidi=[...graph.nodes.values()].some(n=>n.kind==='midi');
      ui.midi.hidden=!hasMidi;
      if(!hasMidi)stopMIDI();
      ui.name.value=graph.data.name;
      ui.hint.textContent=hint;
      fill(ui.links,graph.data.links.map((x,i)=>[i,types[graph.nodes.get(x.from).kind].label+' '+x.from+' → '+x.to+' / '+x.port]));
      ui.disconnect.disabled=!graph.data.links.length;
      refreshArming();
      drawSoon();
    }

    function drawSoon() {
      if(!frameRequest)frameRequest=requestAnimationFrame(()=>{
        frameRequest=0;
        if(panel.hidden)return;
        const rect=ui.board.getBoundingClientRect(), dpr=Math.min(2,devicePixelRatio);
        const canvas=ui.cables;
        canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;
        const ctx=canvas.getContext('2d');
        ctx.scale(dpr,dpr);
        for(const link of graph.data.links){
          const source=ports.get(link.from+':out'), target=ports.get(link.to+':'+link.port);
          const a=source.getBoundingClientRect(), b=target.getBoundingClientRect();
          const x=a.right-rect.left,y=(a.top+a.bottom)/2-rect.top;
          const u=b.left-rect.left,v=(b.top+b.bottom)/2-rect.top;
          const bend=Math.max(18,Math.min(80,Math.abs(x-u)*.55));
          ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+bend,y,u-bend,v,u,v);
          ctx.strokeStyle=source.dataset.type==='event'?'#ffab6c':'#64d9e8';
          ctx.lineWidth=2;ctx.stroke();
        }
      });
    }

    function stopMIDI() {
      clearTimeout(timer);timer=0;
      ui.phrase.textContent='Play phrase';
    }
    function playMIDI() {
      stopMIDI();
      let index=0;
      const start=performance.now();
      ui.phrase.textContent='Stop phrase';
      function next() {
        if(disposed){stopMIDI();return;}
        const elapsed=(performance.now()-start)/1000;
        let budget=16;
        while(budget--&&index<selectedScore.length&&selectedScore[index].start<=elapsed+.001){
          const n=selectedScore[index++];
          emit('midi',{note:n.n,velocity:n.vel});
        }
        if(index===selectedScore.length){stopMIDI();return;}
        timer=setTimeout(next,Math.max(4,(selectedScore[index].start-elapsed)*1000));
      }
      next();
    }

    ui.close.onclick=close;
    ui.arm.onclick=safe(enable);
    ui.panic.onclick=()=>{stopMIDI();voices?.silence();gearEvent=null;ui.meter.value=0;say('Event voices cleared');};
    ui.drive.onclick=safe(async()=>{
      if(loadingDrive)return;
      if(host.snapshot().mode!=='off'){host.stop();return;}
      loadingDrive=true;ui.drive.disabled=true;
      try{await enable();await host.drive();}
      finally{loadingDrive=false;ui.drive.disabled=false;}
    });
    host.bindHeld('e03Throttle',host.throttle);
    host.bindHeld('e03Clutch',host.clutch);
    ui.neutral.onclick=()=>host.gear(0);
    ui.down.onclick=()=>host.shift(-1);
    ui.up.onclick=()=>host.shift(1);
    ui.extended.onchange=()=>{host.extended(ui.extended.checked);ui.drive.focus({preventScroll:true});};
    ui.assist.onchange=()=>{host.assist(ui.assist.checked);ui.drive.focus({preventScroll:true});};
    ui.openDemo.onclick=safe(()=>{const demo=demos[Number(ui.demos.value)];replace(demo.patch,demo.hint);});
    ui.demos.onchange=()=>{ui.hint.textContent=demos[Number(ui.demos.value)].hint;};
    ui.new.onclick=()=>replace(patch('Untitled patch',[],[]),'Add an event source and a voice, then connect them.');
    ui.name.onchange=safe(()=>mutate(data=>{data.name=ui.name.value.trim()||'Untitled patch';},{rerender:false}));
    ui.add.onclick=safe(()=>mutate(data=>{
      const kind=ui.kind.value;
      let index=1;while(graph.nodes.has(kind+index))index++;
      const n=node(kind+index,kind);
      if(kind==='map'&&armed&&types[graph.nodes.get(armed).kind].range) [n.params.min,n.params.max]=types[graph.nodes.get(armed).kind].range;
      data.nodes.push(n);
    }));
    ui.disconnect.onclick=safe(()=>mutate(data=>{if(ui.links.value!=='')data.links.splice(Number(ui.links.value),1);}));
    ui.save.onclick=()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(graph.data,null,2)+'\n'],{type:'application/json'}));
      const a=element('a',undefined,{href:url,download:graph.data.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.e03.json'});
      a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    };
    ui.load.onclick=()=>ui.patchFile.click();
    ui.patchFile.onchange=safe(async()=>{
      const file=ui.patchFile.files[0];ui.patchFile.value='';
      if(!file)return;
      if(file.size>128*1024)throw Error('Patch exceeds 128 KiB');
      replace(JSON.parse(await file.text()),'Imported event patch.');
    });
    ui.sample.onclick=()=>ui.sampleFile.click();
    ui.sampleFile.onchange=safe(async()=>{
      const file=ui.sampleFile.files[0];ui.sampleFile.value='';
      if(!file)return;
      if(file.size>8*1024*1024)throw Error('Choose audio under 8 MiB');
      const engine=await enable(), b=await engine.context.decodeAudioData(await file.arrayBuffer());
      if(b.duration>12||b.numberOfChannels>2)throw Error('Choose mono or stereo audio up to 12 seconds');
      if(disposed)return;
      engine.samples.set('local',b);
      ui.sampleName.textContent='Local: '+file.name;say('Choose Local sample in a playback node');
    });
    ui.phrase.onclick=safe(async()=>{if(timer){stopMIDI();return;}await enable();if(!timer)playMIDI();});
    ui.loadMIDI.onclick=()=>ui.midiFile.click();
    ui.midiFile.onchange=safe(async()=>{
      const file=ui.midiFile.files[0];ui.midiFile.value='';
      if(!file)return;
      if(file.size>1024*1024)throw Error('MIDI file exceeds 1 MiB');
      const {notes}=host.parseMIDI(await file.arrayBuffer());
      if(notes.length>4096)throw Error('MIDI file exceeds 4,096 playable notes');
      stopMIDI();selectedScore=notes.map(n=>({...n,vel:n.vel/127}));ui.scoreName.textContent=file.name;say(notes.length+' MIDI notes ready');
    });
    for(const [name,pitch] of [['C',60],['D',62],['E',64],['G',67],['A',69],['C′',72]]){
      ui.keys.append(button(name,safe(async()=>{await enable();emit('midi',{note:pitch,velocity:.86});})));
    }
    fill(ui.kind,Object.entries(types).map(([kind,def])=>[kind,def.label]));
    fill(ui.demos,demos.map(({patch:p},i)=>[i,p.name]));
    resize=new ResizeObserver(drawSoon);
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){if(armed){armed=null;refreshArming();}else close();}});
    window.addEventListener('pagehide',e=>{
      stopMIDI();voices?.silence();
      if(e.persisted)return;
      disposed=true;resize.disconnect();voices?.dispose();voices=null;
      cancelAnimationFrame(frameRequest);
    });
    render();
    return {
      engaged(gear,previous){gearEvent={gear,previous};},
      frame(ts){
        const state=host.snapshot();
        if(state.running){
          if(gearEvent)emit('gear',gearEvent);
          if(state.rpm<state.redline-120)redlineArmed=true;
          if(redlineArmed&&state.rpm>=state.redline){redlineArmed=false;emit('redline');}
          if(state.clutch<.22)clutchArmed=true;
          if(clutchArmed&&state.clutch>=.70){clutchArmed=false;emit('clutch');}
        }else{redlineArmed=false;clutchArmed=false;}
        gearEvent=null;
        if(panel.hidden||ts-lastPaint<65)return;
        lastPaint=ts;
        ui.drive.textContent=loadingDrive?'Loading fixture…':state.mode==='off'?'Start fixture engine':'Stop engine';
        ui.extended.checked=state.extended;
        ui.assist.checked=state.assist;
        ui.driveState.textContent=Math.round(state.rpm)+' RPM · gear '+(state.gear||'N');
        ui.voices.textContent=(voices?.active.size??0)+' active voices';
        ui.meter.value=voices?.peak()??0;
        for(const [id,out] of readouts){
          const n=graph.nodes.get(id), def=types[n.kind];
          const p=n.params;
          const value=n.kind==='map'?host.map({fromLow:p.min,fromHigh:p.max,toLow:p.low,toHigh:p.high},valueAt(graph,id,'value',state,p.min,host.map)):state[n.kind];
          out.textContent=value.toLocaleString(undefined,{maximumFractionDigits:2})+(def.unit?' '+def.unit:'');
        }
        for(const card of ui.grid.querySelectorAll('.e03-card'))card.classList.toggle('firing',(flashes.get(card.dataset.node)??0)>ts);
      }
    };
  }

  window.ApexEventPatch={install};
})();
