// Instrument the preserved browser test without editing it or writing test artifacts.
const path = require('node:path');
const fs = require('node:fs');
const { Module } = require('node:module');
const filename = path.resolve(__dirname,'../stage-07/typed-rate-browser.test.cjs');
const original = fs.readFileSync(filename,'utf8');
const check = 'await live.waitForFunction(()=>liveSamples.some(s=>s.raw< -1));';
if (!original.includes(check)) throw Error('The baseline release check changed.');
const diagnostic = `await live.waitForFunction(()=>liveSamples.some(s=>s.raw< -1), null, {timeout:3000}).catch(async error=>{
  const result=await live.evaluate(()=>{
    const rows=window.liveSamples;
    const rate=rows.map(r=>r.raw).filter(Number.isFinite);
    const elapsed=rows.map(r=>r.elapsed).filter(Number.isFinite);
    return {frames:rows.length,minRaw:Math.min(...rate),maxRaw:Math.max(...rate),
      minGapMs:1000*Math.min(...elapsed),maxGapMs:1000*Math.max(...elapsed),samples:rows};
  });
  console.error(JSON.stringify({failed:'live release below -1 ratio/s',...result}));
  throw error;
});`;
const test = new Module(filename,module);
test.filename = filename;
test.paths = Module._nodeModulePaths(path.dirname(filename));
delete process.env.APEX_RATE_ARTIFACTS;
test._compile(original.replace(check, diagnostic), filename);
