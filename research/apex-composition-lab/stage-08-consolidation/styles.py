"""Lexical inventory of the native host and external style families."""
from pathlib import Path
from collections import Counter,defaultdict
import json
import re

here=Path(__file__).resolve().parent
lab=here.parent
host=(lab/'stage-07/index.html').read_text()
files={'stage-07/index.html inline':'\n'.join(re.findall('<style[^>]*>(.*?)</style>',host,re.S))}
for directory in ['stage-03','stage-06','stage-07','stage-08']:
    for file in sorted((lab/directory).rglob('*.css')):
        if directory=='stage-08' or file.name in host:
            files[str(file.relative_to(lab))]=file.read_text()
selectors=defaultdict(list)
evidence={}
for file,css in files.items():
    css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
    rules=re.findall(r'([^{}]+)\{([^{}]*)\}',css)
    colours=Counter(re.findall(r'#[a-fA-F\d]{3,8}\b',css))
    families=Counter(re.findall(r'font-family\s*:\s*([^;}]+)',css))
    for selector,body in rules:
        selectors[' '.join(selector.split())].append([file,body.strip()])
    evidence[file]=dict(rules=len(rules),hexTokens=len(colours),frequentColours=colours.most_common(6),fontFamilies=families)
duplicates={k:v for k,v in selectors.items() if len(v)>1}
(here/'styles.json').write_text(json.dumps(dict(stylesheets=evidence,repeatedSelectors=duplicates),indent=2)+'\n')
print(len(files),len(selectors),len(duplicates))
