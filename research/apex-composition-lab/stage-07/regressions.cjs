'use strict';
// Run the unchanged Stage 06 test sources with only their candidate URL switched.
// Their historical reference builds and standalone benchmark keep the original URL.
const path=require('node:path');
const fs=require('node:fs');
const Module=require('node:module');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const cases={
  'test.cjs':["await open('stage-06');","await open('stage-07');"],
  'quality-test.cjs':['await page.goto(url);',"await page.goto(older?url:url.replace('stage-06/','stage-07/'));"],
  'performance-test.cjs':['await page.goto(url);',"await page.goto(old?url:url.replace('stage-06/','stage-07/'));"]
};
const requested=process.argv[2];
if(!requested){
  for(const name of Object.keys(cases)){
    const run=spawnSync(process.execPath,[__filename,name],{stdio:'inherit'});
    if(run.status!==0)process.exit(run.status??1);
  }
}else{
  assert(Object.hasOwn(cases,requested),'Unknown Stage 06 suite');
  const file=path.resolve(__dirname,'../stage-06',requested);
  const [before,after]=cases[requested];
  const source=fs.readFileSync(file,'utf8');
  assert.equal(source.split(before).length,2);
  const suite=new Module(file,module);
  suite.filename=file;
  suite.paths=Module._nodeModulePaths(path.dirname(file));
  suite._compile(source.replace(before,after),file);
}
