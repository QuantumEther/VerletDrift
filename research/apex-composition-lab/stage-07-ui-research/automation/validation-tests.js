// Executed inside Chromium. Report geometry warnings separately from required visibility.
function inspect(){
  const nodes=selector=>Array.from(document.querySelectorAll(selector));
  const rect=el=>el.getBoundingClientRect();
  const shown=el=>el.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})&&rect(el).width>0&&rect(el).height>0;
  const label=el=>(el.id||el.getAttribute('aria-label')||el.innerText||el.tagName).trim().slice(0,42);
  function visible(el){
    const r=rect(el);
    if(!shown(el)||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)return false;
    for(let p=el.parentElement;p;p=p.parentElement){
      const b=rect(p),style=getComputedStyle(p);
      if(style.overflowX!=='visible'&&(r.left<b.left-1||r.right>b.right+1))return false;
      if(style.overflowY!=='visible'&&(r.top<b.top-1||r.bottom>b.bottom+1))return false;
    }
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return hit&&(el.contains(hit)||hit.contains(el)||hit.closest('label')?.contains(el))||false;
  }
  const essential='rpm tach gear gears neutral throttle key clutch brake engine bayan master spectrum'.split(' ');
  const missing=essential.filter(k=>!nodes('[data-essential="'+k+'"]').some(visible));
  const controls=nodes('button,select,input:not([type=hidden])').filter(shown);
  const clipped=controls.filter(el=>el.tagName==='BUTTON'&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)).map(label);
  const labels=nodes('button,label,output,span,small,p,select').filter(shown).filter(el=>el.innerText.trim()||el.tagName==='SELECT');
  const overlap=[];
  const dialog=document.querySelector('dialog[open]');
  const interactive=controls.filter(el=>!dialog||dialog.contains(el)).map(el=>[el,rect(el)]);
  interactive.forEach(([a,r],i)=>{
    for(const [b,t] of interactive.slice(i+1)){
      if(Math.min(r.right,t.right)-Math.max(r.left,t.left)>2&&Math.min(r.bottom,t.bottom)-Math.max(r.top,t.top)>2)
        overlap.push([label(a),label(b)]);
    }
  });
  const canvas=nodes('canvas[data-spectrum],#specCanvas').filter(shown).sort((a,b)=>rect(b).width-rect(a).width)[0];
  return {missing,clipped,overlap,minFont:Math.min(...labels.map(el=>parseFloat(getComputedStyle(el).fontSize))),
    spectrum:canvas?[canvas.clientWidth,canvas.clientHeight,visible(canvas)]:null,
    page:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight]};
}
module.exports=inspect;
if(require.main===module)require('./capture-screenshots.js').run(false);
