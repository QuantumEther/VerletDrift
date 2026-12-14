'use strict';
const field = id => document.getElementById(id);
const milestones = ['Application ready', 'Instrument found', 'Sound heard', 'Throttle located',
  'Throttle added', 'Mapping created', 'Cutoff connected', 'Constructed effect heard at two throttle positions',
  'Signal inspected', 'Instrument saved', 'Reloaded', 'Mapping changed'];
const counts = ['Interactions','Navigation depth','Modal transitions','Failed connections','Unexpected parameter changes',
  'Lost selections','Lost edits','Search seconds','Return to performance seconds'];
const inputs = [];
const records = {};
let startTime;
let endTime;
const elapsed = () => Math.round(((endTime ?? performance.now()) - startTime)/100)/10;
for(const item of milestones) {
  const button = document.createElement('button');
  button.textContent = item;
  button.disabled = true;
  button.onclick = () => {
    records[item] = elapsed();
    button.textContent = item + ' · ' + records[item] + ' s';
    button.disabled = true;
  };
  field('milestones').append(button);
  inputs.push(button);
}
for(const name of counts) {
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'number';
  box.min = '0';
  box.step = 'any';
  box.name = name;
  label.append(box,name);
  field('counts').append(label,document.createElement('br'));
}
field('start').onclick = () => {
  for (const node of document.querySelectorAll('#start,select')) node.disabled = true;
  for (const node of [...inputs,field('stop')]) node.disabled = false;
  startTime = performance.now();
  window.open('../../stage-'+field('stage').value+'/', '_blank','noopener');
  const timer = setInterval(() => {
    field('timer').textContent = elapsed() + ' s' + (elapsed()>=300 ? ' · First-use deadline reached' : '');
    if (endTime !== undefined) clearInterval(timer);
  },200);
};
field('stop').onclick = () => {
  endTime = performance.now();
  for(const node of [...inputs,field('stop')]) node.disabled = true;
  field('save').disabled = false;
};
field('save').onclick = () => {
  const trial = {stage:field('stage').value,run:field('sequence').value,viewport:field('size').value,
    elapsedSeconds:elapsed(),milestonesSeconds:records,notes:field('notes').value,
    measures:Object.fromEntries(Array.from(document.querySelectorAll('input'),n=>[n.name,n.valueAsNumber]))};
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(trial,null,2)],{type:'application/json'}));
  link.download = 'operator-stage-'+trial.stage+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
