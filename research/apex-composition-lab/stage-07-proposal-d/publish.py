"""Generate offline review pages and a self-contained download from the study directory."""
import json,shutil,re,subprocess,zipfile,html
from pathlib import Path
v=json.loads(Path('validation.json').read_text())
docs={'README':'Decision & validation','audit':'Functional audit','architecture':'Session architecture','ownership':'Parameter ownership','assets':'Library and recovery','studio':'Graph trials','monitoring':'Measurement and scheduling','independent':'Independent challenge'}
root='https://quantumether.github.io/VerletDrift/research/apex-composition-lab/'
source='https://github.com/QuantumEther/VerletDrift/blob/baffe8d277432f5865037209ff779cd06879fc73/research/apex-composition-lab/'
zipname='APEX-Stage-07-Proposal-D.zip'
def page(title,body):
 return f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>APEX D · {title}</title><link rel="stylesheet" href="style.css"><link rel="stylesheet" href="review.css"><body>
 <header><a class="brand" href="index.html">APEX <code>D</code></a><a href="app.html">Instrument</a><a href="explorer.html">Feature explorer</a><a href="compare.html">Compare</a><a href="report.html">Research</a></header>{body}</body></html>"""
nav=''.join(f'<a href="report.html#{k}">{n}</a>' for k,n in docs.items())
sections=''
for k,n in docs.items():
 md=Path(k+'.md').read_text().replace('](../stage-',']('+source+'stage-')
 content=subprocess.run(['pandoc','-f','gfm','-t','html','--wrap=none'],input=md,text=True,capture_output=True,check=True).stdout
 sections+=f'<section id="{k}">{content}</section>'
Path('report.html').write_text(page('Research','<main class="report"><aside>'+nav+'<a href="components.html">Components</a></aside><article>'+sections+'</article></main>'))
gallery=links=''
for i,s in enumerate(v['screens']):
 title=s['title']+' · '+str(s['width'])
 links+=f'<a href="#s{i}">{title}</a>'
 def shot(file,label):
  return f'<figure><figcaption>{label}</figcaption><a href="shots/{file}"><img loading="lazy" alt="{label}" src="shots/{file}"></a></figure>'
 prev=''
 if s.get('reference'):
  path=Path('../stage-07-ui-research/screenshots/current')/f"{s['width']}x{s['height']}"/(s['reference']+'.jpg')
  dest='reference-'+s['reference']+'-'+str(s['width'])+'.jpg'
  if path.exists():shutil.copyfile(path,Path('shots')/dest)
  prev=shot(dest,'Stage 07 · '+s['reference'])
 gallery+=f'<section id="s{i}"><h2>{title}</h2><div class="pair">'+prev+shot(s['file'],'Proposal D · '+s['title'])+'</div></section>'
Path('compare.html').write_text(page('Compare',f'<main><h1>Same viewport, related tasks</h1><p>Phase I reference on the left. D uses richer fixtures and synthetic monitoring. These are layout comparisons. Audio, selected graph and elapsed time vary. Select a frame for native pixels.</p><div class="links">{links}</div>{gallery}</main>'))
tests=''.join(f'<a href="{name}">{name}</a>' for name in ['validation.json','library-results.json','studio-results.json','gallery-results.json','explorer-results.json','monitor-results.txt','matrix.csv','components.html'])
sessions=''.join(f'<a class="panel" href="app.html?session={s}"><code>{s} /</code> {name}</a>' for s,name in zip('ABCDE',['Minimal engine','Drive & listen','Dense session','Repair assets','Bowed array']))
Path('index.html').write_text(page('Review',f"""<main><div class="intro"><div><div class="eyebrow">Stage 07 &nbsp; / &nbsp; Phase II &nbsp; / &nbsp; Interface research</div>
<h1>Drive, trace, edit.</h1><p>Try a second-gear blip while watching the waterfall. Follow a reed from the listening mix into a patch. Repair an incomplete library without losing the previous take.</p>
<div class="links"><a class="btn primary" href="app.html">Launch Proposal D →</a><a class="btn" href="{root}stage-07-proposal-d/{zipname}" download>Download ZIP</a></div>
<p class="muted">Synthetic audio and assets. Start engine, enable Sound, then hold W. Use ? for keys. Each launch starts fresh.</p></div>
<a href="app.html"><img alt="Driving in Proposal D" src="shots/drive-1440.jpg"></a></div>
<h2>Five starting points</h2><div class="links sessions">{sessions}</div>
<div class="bottom"><section><h2>Coverage ≠ implementation</h2><p>1,019 records across 124 prior workflow families. 11 interactive, 623 simulated, 379 documented only and 6 unresolved.</p><div class="links"><a href="explorer.html">Find any indexed operation →</a><a href="compare.html">Before / after →</a></div>
<h2>Bench evidence</h2><div class="links">{tests}</div></section>
<section><h2>Recommendation · Operator trial</h2><p>Graph navigation and control ownership need hands-on testing before any production change.</p><div class="links">{nav}</div></section></div>
<footer>Earlier studies online &nbsp; <a href="{root}stage-07-ui-research/">A / B / C &amp; original audit</a> &nbsp; · &nbsp; <a href="{root}stage-07/">Production Stage 07</a></footer></main>"""))
with zipfile.ZipFile(zipname,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sorted(Path('.').glob('*'))+sorted(Path('shots').glob('*.jpg')):
  if p.is_file() and p.suffix in {'.css','.html','.js','.cjs','.py','.csv','.json','.md','.txt','.jpg'}:z.write(p)
