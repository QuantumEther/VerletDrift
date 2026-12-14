"""Render the Phase IV report and build a portable research-only ZIP."""
from pathlib import Path
import html
import re
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

folder = Path(__file__).resolve().parent
laboratory = folder.parent
pages = "https://quantumether.github.io/VerletDrift/research/apex-composition-lab/"
zip_name = "APEX-Stage-07-Phase-IV.zip"
prefix = "research/apex-composition-lab/"
chapters = [
    ("architecture", "ARCHITECTURE.md", "Architecture and roadmap"),
    ("baseline", "BASELINE.md", "Baseline"),
    ("temporal", "temporal.md", "Temporal contracts"),
    ("blip", "blip.md", "Recorded-blip experiment"),
    ("collections", "collections.md", "Collections and Maqam"),
    ("groups", "groups.md", "Reusable groups"),
    ("interface", "interface.md", "Application interface"),
    ("performance", "performance.md", "Prepared execution"),
    ("feedback", "feedback.md", "Feedback and publication"),
    ("ownership", "ownership-audit.md", "Parameter audit"),
    ("workflow", "WORKFLOW.md", "Local workflow"),
    ("review", "independent-review.md", "Independent review"),
    ("verification", "VERIFICATION.md", "Final verification"),
]
parts, navigation = [], []
for identifier, name, label in chapters:
    source = folder / name
    if not source.exists():
        raise SystemExit(f"Missing report chapter {name}")
    rendered = subprocess.run(["pandoc", "-f", "gfm", "-t", "html", "--wrap=none"],
        input=source.read_text(encoding="utf-8"), text=True, capture_output=True, check=True).stdout
    parts.append(f'<article id="{identifier}">{rendered}</article>')
    navigation.append(f'<a href="#{identifier}">{html.escape(label)}</a>')
report = (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>APEX Phase IV · Technical report</title><link rel="stylesheet" href="phase.css"></head>'
    '<body><header><strong>APEX / Phase IV</strong><a href="index.html">Dashboard</a>'
    '<a href="coverage.html">Coverage</a></header>'
    '<main class="report"><h1>Technical report</h1><nav class="actions">'
    + " ".join(navigation) + '</nav>' + "\n".join(parts) + '</main></body></html>\n'
)
(folder / "report.html").write_text(report, encoding="utf-8")
sibling_assets = {
    "stage-07": ["quantities.js", "operations.js", "collections.js", "temporal.js", "blip.js"],
    "stage-07-phase-iii": ["execution.js", "coverage-solver.js"],
}
extensions = {".html", ".css", ".js", ".json", ".csv", ".md", ".cjs", ".py", ".png", ".jpg", ".wav", ".txt"}
external = re.compile(r'(href=")\.\./(stage-07(?:-phase-iii|-modularity-audit|-proposal-d)?)/(?!quantities\.js|operations\.js|collections\.js|temporal\.js|blip\.js|execution\.js|coverage-solver\.js)')
with ZipFile(folder / zip_name, "w", ZIP_DEFLATED, compresslevel=8) as archive:
    archive.writestr("index.html",
        '<!doctype html><html lang="en"><meta charset="utf-8"><title>APEX Phase IV</title>'
        f'<h1>APEX Stage 07 · Phase IV</h1><p><a href="{prefix}{folder.name}/index.html">Open the research dashboard</a></p></html>')
    for item in sorted(folder.rglob("*")):
        if not item.is_file() or item.suffix not in extensions or any(part.startswith(".") for part in item.relative_to(folder).parts):
            continue
        dest = prefix + item.relative_to(laboratory).as_posix()
        if item.suffix == ".html":
            text = item.read_text(encoding="utf-8")
            text = external.sub(lambda match: match[1] + pages + match[2] + "/", text)
            text = text.replace('href="../../scientific-rebuild/',
                'href="https://github.com/QuantumEther/VerletDrift/blob/77e2a5ad50293e37884ce7c544a4866ca70501f2/research/scientific-rebuild/')
            archive.writestr(dest, text)
        else:
            archive.write(item, dest)
    for sibling, paths in sibling_assets.items():
        for name in paths:
            archive.write(laboratory / sibling / name, prefix + sibling + "/" + name)

# Check the exact output rather than paths that happened to exist in the checkout.
from html.parser import HTMLParser
from posixpath import dirname, join, normpath
from urllib.parse import unquote, urlsplit

class StaticLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = set()
        self.links = []

    def handle_starttag(self, tag, attributes):
        for attribute, value in attributes:
            if not value:
                continue
            if attribute == "id" or (tag == "a" and attribute == "name"):
                self.targets.add(value)
            elif attribute in ("href", "src", "data-src"):
                self.links.append(value)


with ZipFile(folder / zip_name) as archive:
    if archive.testzip() is not None:
        raise SystemExit("Invalid ZIP CRC")
    entries = set(archive.namelist())
    pages_by_name = {}
    for entry in sorted(entries):
        if entry.endswith(".html"):
            parser = StaticLinks()
            parser.feed(archive.read(entry).decode("utf-8"))
            pages_by_name[entry] = parser
    checked = 0
    for name, page in pages_by_name.items():
        for value in page.links:
            url = urlsplit(value)
            if url.scheme or url.netloc:
                continue
            target = normpath(join(dirname(name), unquote(url.path))) if url.path else name
            if target not in entries and target.rstrip("/") + "/index.html" in entries:
                target = target.rstrip("/") + "/index.html"
            if target not in entries:
                raise SystemExit(f"Missing packaged target {value} in {name}")
            if url.fragment and target in pages_by_name and unquote(url.fragment) not in pages_by_name[target].targets:
                raise SystemExit(f"Missing packaged anchor {value} in {name}")
            checked += 1
    print(f"Package validated: {len(entries)} entries, {len(pages_by_name)} HTML pages, {checked} relative links.")
