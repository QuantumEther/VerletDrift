"""Generate a standalone HTML report, embedding the captured evidence used in the view."""
import base64
import csv
import html
import json
import statistics
from pathlib import Path

def read(path):
    return json.loads(Path(path).read_text())

def embedded(value):
    return json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")

with open("COMPATIBILITY-MATRIX.csv") as f:
    matrix = list(csv.DictReader(f))

profiles = read("EVIDENCE/profile.json")
def chart_row(profile):
    measurements = [row for session in profiles for row in session if row["layers"] == profile]
    flat = [sample for row in measurements for sample in row["elapsed"]]
    return (measurements[0]["nodes"], statistics.median(x["install"] for x in flat),
            statistics.median(x["reconcile"] for x in flat))

chart = []
for layers in (4, 6, 8, 9):
    nodes, whole, state = chart_row(layers)
    whole_width = min(100, whole / 260 * 100)
    state_width = min(100, state / 260 * 100)
    chart.append(f'<div class="bar-row"><span>{nodes} nodes</span>'
                 f'<div class="bar" style="--width:{whole_width:.1f}%;--state:{state_width:.1f}%"></div>'
                 f'<span>{whole:.1f} ms total · {state:.1f} ms state</span></div>')
shots = []
for file, caption in [
    ("initial.png", "First launch shows the semantic overview and an idle generated engine."),
    ("expanded-trace.png", "ElectroBayan inline and the published Mix trace. The dependency list shows the audio path."),
    ("inside-trace.png", "Following the published Pitch focuses the inline input panel."),
    ("single-register.png", "First generated register constructed and put into playback from an empty patch."),
    ("map-bypass.png", "Map Bypass leaves the sampler's wired pitch unavailable."),
    ("publish-failure.png", "The invalid allocator fixture opens, then fails on publication."),
]:
    encoded = base64.b64encode(Path("EVIDENCE", file).read_bytes()).decode()
    shots.append(f'<figure><a href="#evidence-{file}"><img id="evidence-{file}" src="data:image/png;base64,{encoded}" alt="{html.escape(caption)}" loading="lazy"></a>'
                 f'<figcaption>{html.escape(caption)}</figcaption></figure>')
css = """
:root{color-scheme:light;--text:#142830;--muted:#48616b;--line:#c8d6db;--accent:#086769;--soft:#ecf5f4}
*{box-sizing:border-box}body{margin:0;color:var(--text);background:#f8fbfb;font:16px/1.55 system-ui,sans-serif}
header{background:#123942;color:#f5fbfb;padding:3rem max(1.25rem,calc((100vw - 1060px)/2)) 2rem}
header p{max-width:70ch}h1{font-size:clamp(2rem,4vw,3rem);line-height:1.04;margin:.25rem 0 1rem}
nav{display:flex;flex-wrap:wrap;gap:1rem}a{color:var(--accent)}header a{color:#c4f6ed}
main{width:min(1060px,100%);margin:auto;padding:1.5rem 1.25rem 4rem}section{margin:1rem 0 2.4rem;scroll-margin-top:1rem}
h2{border-bottom:1px solid var(--line);padding-bottom:.35rem}h3{margin:.5rem 0}dl{margin:0}dt{font-weight:650}dd{margin:0 0 .6rem}
label{display:inline-flex;flex-direction:column;gap:.2rem;margin:.25rem .75rem .4rem 0;font-weight:600}
select,input{font:inherit;min-height:2.2rem;padding:.27rem .5rem;border:1px solid var(--line);border-radius:.32rem;background:white;color:var(--text)}
details{background:#fff;border:1px solid var(--line);border-radius:.45rem;padding:.85rem 1rem;margin:.55rem 0}summary{cursor:pointer;font-weight:650}
small,figcaption,.muted{color:var(--muted)}.numbers{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.65rem}
.numbers div{padding:.75rem;background:var(--soft);border:1px solid var(--line);border-radius:.4rem}.numbers strong{display:block;font-size:1.55rem}
.table{max-height:26rem;overflow:auto;border:1px solid var(--line);background:white}table{width:100%;border-collapse:collapse;font-size:.94rem}
th{position:sticky;top:0;background:#e5efee;text-align:left}th,td{padding:.48rem .6rem;border-bottom:1px solid var(--line)}
.bar-row{display:grid;grid-template-columns:6rem minmax(100px,1fr) minmax(9rem,12rem);align-items:center;gap:.7rem;margin:.65rem 0}
.bar{height:1.2rem;background:linear-gradient(to right,#136b71 var(--state),#80bdba var(--state),#80bdba var(--width),#e8eeed var(--width))}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1rem}figure{padding:.6rem;margin:0;background:white;border:1px solid var(--line)}
img{display:block;width:100%;height:auto}figcaption{padding:.5rem .3rem}
.outputs{display:flex;flex-wrap:wrap;gap:.35rem;margin:.6rem 0}.outputs span{padding:.18rem .4rem;background:var(--soft);border-radius:.25rem}
"""
doc = """<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>APEX Investigation 05</title><style>CSS_HERE</style>
<header><p>STAGE 09 / M4.4 SMARTCG-1</p><h1>APEX Investigation 05</h1>
<p>Generated instruments and small patches are viable. Predictable state reconciliation, fallback behavior, and resource visibility are the immediate prerequisites for larger instruments.</p>
<nav aria-label="Report sections"><a href="#summary">Summary</a><a href="#findings">Findings</a><a href="#compat">Sockets</a><a href="#performance">Performance</a><a href="#evidence">Evidence</a></nav>
</header><main>
<section id="summary"><h2>Assessment and coverage</h2>
<p>Local Chromium 156 on Debian 13, using a pinned archive at <code>3b7a7ab</code>. The deployed page was inaccessible from Cloud. The investigation authored up to three generated registers and reconstructed the 23-node default signal flow from empty. Measured analyser buffers supported distinct 220 Hz and 329.63 Hz targets.</p>
<div class="numbers"><div><strong>41</strong>node kinds</div><div><strong>1,845</strong>socket cases</div><div><strong>800</strong>candidate edits</div><div><strong>80</strong>math vectors passed</div></div>
<p class="muted">Socket enumeration and candidate sequences used production functions in disposable pages. Representative audio, connection, group, resource and project checks used the actual unmodified editor. Physical audio, private recordings, the full history and gesture matrix, and long-runtime behavior remain outside verified coverage.</p></section>
<section id="findings"><h2>Findings and reproduction</h2>
<label>Severity<select id="severity"><option value="">All severities</option></select></label>
<label>Confidence<select id="confidence"><option value="">All confidence levels</option></select></label>
<p id="finding-count" aria-live="polite"></p><div id="defects"></div></section>
<section id="compat"><h2>Socket compatibility</h2>
<p>Filter ordered port pairs. Rules and transactions were tested in isolated default-node graphs. The outcomes describe candidate execution and compile validation.</p>
<label>Source node<select id="source"><option value="">All sources</option></select></label>
<label>Destination node<select id="destination"><option value="">All destinations</option></select></label>
<label>Outcome<select id="outcome"><option value="">All outcomes</option><option>Direct</option><option>Adapter</option><option>Rejected</option><option>Invalid fixture</option></select></label>
<div class="outputs" id="compat-counts" aria-live="polite"></div>
<div class="table" tabindex="0"><table><thead><tr><th>Output</th><th>Input</th><th>Result</th><th>Detail</th></tr></thead><tbody id="matrix"></tbody></table></div></section>
<section id="performance"><h2>Composition edit cost</h2>
<p>Median of 12 installs per reconvergent graph in the instrumented runner. Dark bars show time in temporal state reconciliation. These batches leave playback stopped.</p>CHART_HERE
<p>With nine shared ancestry stages, reconciliation dominates install time. In the unmodified benchmark the same 12-node shape took 252–450 ms to install. Compilation of a separate 96-node series typically took 0.2 ms.</p></section>
<section id="evidence"><h2>Captured evidence</h2><div class="grid">SHOTS_HERE</div></section>
</main><script type="application/json" id="data">DATA_HERE</script>
<script>
const data=JSON.parse(document.getElementById('data').textContent);
const get=id=>document.getElementById(id);
function make(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
function fill(select,values){for(const [id,label] of values)select.append(new Option(label,id));}
fill(get('severity'),Array.from(new Set(data.defects.map(x=>x.severity))).sort().map(v=>[v,v]));
fill(get('confidence'),Array.from(new Set(data.defects.map(x=>x.confidence))).sort().map(v=>[v,v]));
const names=new Map(data.catalog.map(v=>[v.kind,v.name]));
for(const id of ['source','destination'])fill(get(id),data.catalog.map(v=>[v.kind,v.name]).sort((a,b)=>a[1].localeCompare(b[1])));
const screenshots=new Set(data.screenshots);
function findings(){
 const selected=data.defects.filter(d=>(!get('severity').value||d.severity===get('severity').value)&&(!get('confidence').value||d.confidence===get('confidence').value));
 get('finding-count').textContent=selected.length+' findings';
 get('defects').replaceChildren(...selected.map(d=>{
   const details=make('details','');details.id=d.id;
   details.append(make('summary',d.id+' · '+d.title+' · '+d.severity+' · '+d.confidence));
   const dl=make('dl','');
   for(const [label,key] of [['Starting state','initial'],['Reproduction','steps'],['Expected','expected'],['Observed','actual'],['Frequency','frequency'],['Cause','cause'],['Recovery','recovery'],['Acceptance test','acceptance']]){
    dl.append(make('dt',label),make('dd',d[key]));
   }
   const ul=make('ul','');
   for(const path of d.evidence){
    const file=path.split('/').pop(), li=make('li','');
    if(screenshots.has(file)){
     const a=make('a',file);a.href='#evidence-'+file;li.append(a);
    }else{
     li.append(make('span',path+' (archive evidence)'));
    }
    ul.append(li);
   }
   details.append(dl,ul);return details;
 }));
}
const outcome=r=>r.setupError?'Invalid fixture':r.execution==='direct'?'Direct':r.execution==='adapter'?'Adapter':'Rejected';
function matrix(){
 const all=data.matrix.filter(r=>(!get('source').value||r.source===get('source').value)&&(!get('destination').value||r.destination===get('destination').value));
 const counts=new Map();
 for(const r of all){const type=outcome(r);counts.set(type,1+(counts.get(type)||0));}
 const filtered=all.filter(r=>!get('outcome').value||outcome(r)===get('outcome').value);
 get('compat-counts').replaceChildren(make('span',filtered.length+' matched'),...Array.from(counts,([k,v])=>make('span',k+' '+v)));
 get('matrix').replaceChildren(...filtered.map(r=>{
  const tr=make('tr','');
  for(const s of [names.get(r.source)+' / '+r.output+' · '+r.sourceUnit,names.get(r.destination)+' / '+r.input+' · '+r.destinationUnit,
    outcome(r),r.setupError||(outcome(r)==='Rejected'?r.execution:r.links+' committed candidate link(s)')])tr.append(make('td',s));
  return tr;
 }));
}
for(const v of ['severity','confidence'])get(v).addEventListener('change',findings);
for(const v of ['source','destination','outcome'])get(v).addEventListener('change',matrix);
findings();matrix();
</script></html>"""
files = [file for file in ("initial.png","expanded-trace.png","inside-trace.png","single-register.png","map-bypass.png","publish-failure.png")]
data = dict(defects=read("DEFECT-REGISTER.json"), catalog=read("NODE-CATALOG.json"), matrix=matrix, screenshots=files)
for key,val in {"CSS_HERE":css,"CHART_HERE":"".join(chart),"SHOTS_HERE":"".join(shots),"DATA_HERE":embedded(data)}.items():
    doc=doc.replace(key,val)
Path("INTERACTIVE-REPORT.html").write_text(doc)
