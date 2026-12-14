export function phase4IntegrityBuild(html,edit){
  const before='   const n=WIRE19.nodes.get(id),signal=wireSignals.get(id),reading=WIRE19.readings.get(id);';
  html=edit(html,before,before+`
   // A graph replacement can leave old cards mounted until the next layout pass.
   if(!n&&!signal&&!WIRE19.controls.has(id))continue;`);
  return edit(html,'     if(document.activeElement!==p.input)p.input.value=n[key]*p.scale;',
    '     if(document.activeElement!==p.input&&Number.isFinite(n?.[key]))p.input.value=n[key]*p.scale;');
}
