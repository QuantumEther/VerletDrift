(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const {source,result}=window.ApexPhase4Coverage;
  const model=window.ApexCoverage.makeModel(source);
  const add=(body,values)=>{
    const row=body.insertRow();
    for(const value of values){
      const cell=row.insertCell();
      if(value instanceof HTMLElement)cell.append(value);
      else cell.textContent=value;
    }
  };
  function estimate(){
    const bundle=model.solve({budget:Number(get('budget').value),metric:get('metric').value});
    get('optimum').textContent=bundle?bundle.count+' / '+result.after.eligible+' theoretically covered with '+bundle.cost+' budget units.':'No feasible bundle.';
    get('covered').textContent=bundle?.families.map(id=>source.capabilities.find(row=>row.id===id).name).join(' · ')??'';
  }
  function render(){
    const rows=get('records');
    rows.replaceChildren();
    for(const row of result.rows.filter(row=>get('showAll').checked||row.phaseIV)){
      const evidence=row.phaseIV;
      const link=evidence?Object.assign(document.createElement('a'),{href:evidence.file,textContent:evidence.boundary}):'No new equivalence claim';
      add(rows,[row.name,row.before,row.class,link,evidence?.missing??row.missing.join(', ')]);
    }
  }
  for(const capability of result.after.counts){
    const before=result.before.counts.find(row=>row.id===capability.id);
    add(get('frequencies'),[capability.id,before.direct+' → '+capability.direct,before.transitive+' → '+capability.transitive,
      capability.immediate,capability.bundled]);
  }
  document.querySelector('form').onsubmit=event=>{event.preventDefault();estimate();};
  get('showAll').onchange=render;
  render();estimate();
})();
