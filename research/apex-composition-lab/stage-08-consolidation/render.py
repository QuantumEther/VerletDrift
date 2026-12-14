"""Combine the Markdown chapters with links relative to the review portal."""
from pathlib import Path
from subprocess import run
from html import escape
import re
import posixpath
from urllib.parse import urlsplit

folder=Path(__file__).resolve().parent
chapters=[
    ('guide','Operator guide','README.md'),
    ('editor','Authoring','authoring/README.md'),
    ('instruments','Instruments and files','instruments/README.md'),
    ('connections','Connection audit','connectivity/README.md'),
    ('architecture','Architecture','ledger/architecture.md'),
    ('parameters','Parameter verification','ledger/verification.md'),
    ('design','Interface','DESIGN.md'),
    ('review','First use and scale','review/README.md'),
    ('continuity','Audio continuity','continuity/README.md'),
    ('delivery','Milestone register','PLAN.md')
]
head=['<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>Stage 08 · Operator guide and verification</title><link rel="stylesheet" href="review.css">',
      '</head><body><main id="top"><header><strong>APEX / STAGE 08</strong><a href="./">Review portal</a>',
      '<a href="../stage-08/">Open the instrument</a></header><nav>']
body=[]
for anchor,title,file in chapters:
    head.append(f'<a href="#{anchor}">{escape(title)}</a>')
    chapter=run(['pandoc','--from=gfm','--to=html','--wrap=none','--id-prefix='+anchor+'-',file],
                cwd=folder,capture_output=True,text=True,check=True).stdout
    def fix_link(match):
        attr,url=match.groups()
        if urlsplit(url).scheme or url.startswith(('#','/')):
            return match.group()
        if url.endswith('.md'):
            link=posixpath.normpath(posixpath.join(posixpath.dirname(file),url))
            for name,_,target in chapters:
                if link==target:
                    return f'{attr}="#{name}"'
        prefix=posixpath.dirname(file)
        path=posixpath.normpath(posixpath.join(prefix,url))
        if url.endswith('/'):
            path+='/'
        return f'{attr}="{path}"'
    chapter=re.sub(r'(href|src)="([^"]+)"',fix_link,chapter)
    body.append(f'<article id="{anchor}">'+chapter+'<a href="#top">Back to chapters ↑</a></article>')
(folder/'report.html').write_text('\n'.join(head+['</nav>']+body+['</main></body></html>\n']))
