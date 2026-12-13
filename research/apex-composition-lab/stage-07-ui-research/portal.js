const $=id=>document.getElementById(id);
const designs={
  current:['Deployed Stage 07'],
  A:['Unified workstation','A fixed driving rail connects Session, Mixer, Gallery and Patch Studio. The large waterfall leaves room for fine detail. Listener edits take a trip to Mixer.','86'],
  B:['Driver’s console','The mix, seat map and drive share one view. Expand the lower tool tray to inspect a cable. A large patch may need more space than the tray can give.','89'],
  C:['Trace desk','Mark a transient and compare the stored balance with a later one. The trace stays put. Detailed pedal feedback leaves view when you inspect a signal.','80.25']
};
const tasks={startup:'Startup',library:'Library recovery',cockpit:'Cockpit',drive:'Under throttle',collapsed:'Collapsed spectrum',mix:'Balance',listener:'Listener',frozen:'Frozen history',gallery:'Gallery',studio:'Patch Studio',inspector:'Signal inspector',diagnostics:'Diagnostics',resources:'Resource settings'};
const sizes=['1280x800','1440x960','1920x1080','2560x1600'];
function label(n){return n==='current'?designs[n][0]:n+' · '+designs[n][0]}
function shot(name,size,view){return 'screenshots/'+name+'/'+size+'/'+view+'.jpg'}
for(const n of ['A','B','C']){
  const [title,desc,score]=designs[n];
  $('cards').insertAdjacentHTML('beforeend','<article class="'+(n==='B'?'chosen':'')+'"><a href="proposals/'+n+'/index.html"><img src="'+shot(n,'1280x800','drive')+'" alt="Open '+title+'"></a><div class="body"><h3><span>'+n+'</span>'+title+'</h3><p>'+desc+'</p><div class="row"><a class="button" href="proposals/'+n+'/index.html">Open '+n+' →</a><button data-doc="'+n+'">Walkthrough</button><span class="score">'+score+' / 100</span></div></div></article>');
}
for(const [id,title] of Object.entries(tasks))$('task').add(new Option(title,id));
for(const size of sizes)$('size').add(new Option(size.replace('x',' × '),size));
for(const n in designs)for(const side of ['left','right'])$(side).add(new Option(label(n),n));
$('task').value='drive';$('right').value='B';
function compare(){
 const view=$('task').value,size=$('size').value;
 $('pair').replaceChildren();
 for(const side of ['left','right']){
   const n=$(side).value;
   const missing=n==='current'?view==='collapsed':view==='resources';
   const fig=document.createElement('figure');
   const title=label(n)+' · '+tasks[view]+' · '+size;
   fig.innerHTML='<figcaption>'+label(n)+' <small>'+size+'</small></figcaption>';
   if(missing){
     const note=document.createElement('p');note.className='shot';
     note.textContent=n==='current'?'No equivalent collapsed view in this build.':'Resource settings are mapped in the audit only.';
     fig.append(note);
   }else{
     const button=document.createElement('button');button.className='shot';
     const img=new Image();img.src=shot(n,size,view);img.alt=title;button.append(img);
     button.onclick=()=>{
       $('zoom').src=img.src;$('zoom').alt=title;$('zoomname').textContent=title;
       $('zoom').className='';$('scale').textContent='Actual pixels';$('light').showModal();$('light').scrollTo(0,0);
     };
     fig.append(button);
   }
   $('pair').append(fig);
 }
 $('caption').textContent='Current uses the Sound Library build with a generated recording. The proposals use synthetic telemetry. Compare visibility and interaction states. Signal levels and capture times differ.';
}
for(const id of ['task','size','left','right'])$(id).onchange=compare;
function step(direction){const t=$('task');t.selectedIndex=(t.selectedIndex+t.length+direction)%t.length;compare()}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('scale').onclick=()=>{$('scale').textContent=$('zoom').classList.toggle('full')?'Fit image':'Actual pixels'};
function read(key){
 $('content').innerHTML=documents[key].html;
 if(!$('reading').open)$('reading').showModal();
 $('reading').scrollTo(0,0);
}
for(const [key,item] of Object.entries(documents)){
 const button=document.createElement('button');button.textContent=item.name;button.dataset.doc=key;$('docs').append(button);
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-doc]');
 if(button){e.preventDefault();read(button.dataset.doc)}
});
compare();
if(location.hash==='#compare')requestAnimationFrame(()=>$('compare').scrollIntoView());

