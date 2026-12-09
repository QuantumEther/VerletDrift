const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'), child=require('node:child_process');
const lab=__dirname, repo=path.resolve(process.env.APEX_REPO||path.join(lab,'../VerletDrift'));
const ref='research/scientific-rebuild/fast-vehicle-poc/variable-terrain/engine-sim-recorded-v9-electrobayan-z1-unified-library.html';
const src=fs.readFileSync(path.join(repo,ref),'utf8'),observed=require('./observe.cjs').transform(src);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'apex-review-'));
fs.writeFileSync(path.join(tmp,'REF.html'),src);fs.writeFileSync(path.join(tmp,'OBS.html'),observed);
const diff=child.spawnSync('diff',['-U','1','--label','REF.html','--label','OBS.html',path.join(tmp,'REF.html'),path.join(tmp,'OBS.html')]);
if(diff.status!==1)throw Error('Missing observer diff');
fs.writeFileSync(path.join(lab,'observer.diff'),diff.stdout);
for(const name of ['REF.html','OBS.html'])fs.unlinkSync(path.join(tmp,name));fs.rmdirSync(tmp);
const kernel=s=>s.slice(s.indexOf('class CycleRenderer {'),s.indexOf('function phaseDiag('));
const harness=Object.fromEntries(fs.readdirSync(lab).filter(f=>/\.(cjs|py|sh)$/.test(f)||f==='corpus.json').map(f=>[f,sha(fs.readFileSync(path.join(lab,f)))]));
const git=(...args)=>child.execFileSync('git',['-C',repo,...args],{encoding:'utf8'}).trim();
const data={remote:git('remote','get-url','origin'),branch:git('branch','--show-current'),head:git('rev-parse','HEAD'),tracking:git('rev-parse','@{u}'),
  refBlob:git('rev-parse','HEAD:'+ref),worktree:git('status','--porcelain'),REF:sha(src),OBS:sha(observed),rendererRef:sha(kernel(src)),rendererObs:sha(kernel(observed)),
  lockfile:sha(fs.readFileSync(path.join(repo,'package-lock.json'))),harness};
if(data.REF!==require('./runs/quiet-vehicle-ref/manifest.json').response||data.OBS!==require('./runs/quiet-vehicle-obs/manifest.json').response||data.rendererRef!==data.rendererObs)throw Error('Source identity mismatch');
fs.writeFileSync(path.join(lab,'identity.json'),JSON.stringify(data,null,2));
