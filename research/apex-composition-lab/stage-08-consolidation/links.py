"""Verify all local references in Stage 08 HTML, including the combined review."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from sys import argv

lab = Path(argv[1]).resolve() if len(argv) > 1 else Path(__file__).resolve().parent.parent

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        for k, v in attrs:
            if k in ('src','href') and v:
                self.links.append(urlsplit(v))
            if k == 'id':
                self.ids.add(v)

checked = 0
errors = []
for directory in ('stage-08','stage-08-consolidation'):
    for file in (lab / directory).rglob('*.html'):
        scan = Links()
        scan.feed(file.read_text())
        for link in scan.links:
            if link.scheme or link.netloc:
                continue
            target = (file.parent / unquote(link.path)).resolve() if link.path else file
            if target.is_dir():
                target = target / 'index.html'
            if len(argv) > 1 and target.name == 'APEX-Stage-08.zip':
                continue
            if not target.is_file() or (target == file and link.fragment and link.fragment not in scan.ids):
                errors.append((file.name,link.geturl()))
            checked += 1
print(checked, 'references checked', errors)
if errors:
    raise SystemExit(1)
