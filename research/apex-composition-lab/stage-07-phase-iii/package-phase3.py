"""Render the technical report and export an offline, repository-shaped research package."""
from pathlib import Path
import re
import subprocess
import zipfile

project = Path(__file__).resolve().parent
root = project.parent
base = "https://quantumether.github.io/VerletDrift/research/apex-composition-lab/"
chapter_specs = [
    ("ARCHITECTURE.md", "architecture", "Architecture and roadmap"),
    ("BASELINE.md", "baseline", "Baseline"),
    ("runtime-integrity.md", "ownership", "Runtime integrity"),
    ("operations.md", "operations", "Typed operations"),
    ("timing.md", "timing", "Derivative and gesture"),
    ("examples/README.md", "examples", "Native examples"),
    ("execution.md", "execution", "Execution benchmarks"),
    ("iteration.md", "iteration", "State and iteration"),
    ("coverage-and-inventory.md", "coverage", "Coverage and individual controls"),
    ("independent-review.md", "review", "Independent review"),
    ("VERIFICATION.md", "verification", "Final verification"),
]
zipname = "APEX-Stage-07-Phase-III.zip"
parts = []
nav = []
for name, section, caption in chapter_specs:
    file = project / name
    if not file.is_file():
        raise SystemExit(f"Missing report chapter {file.name}")
    text = file.read_text(encoding="utf-8")
    if name.startswith("examples/"):
        text = re.sub(r"\]\((?!https?:|#|\.\./)([^)]+)\)", r"](examples/\1)", text)
        text = text.replace("](../", "](")
    html = subprocess.run(
        ["pandoc","-f","gfm","-t","html","--wrap=none"],
        input=text, text=True, capture_output=True, check=True,
    ).stdout
    parts.append(f'<article id="{section}">{html}</article>')
    nav.append(f'<a href="#{section}">{caption}</a>')
report = (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>APEX Phase III · Technical report</title><link rel="stylesheet" href="phase.css"></head><body>'
    '<header><strong>APEX / Stage 07</strong><a href="index.html">Phase III dashboard</a></header>'
    '<main class="report"><h1>Technical report</h1><nav class="actions">' + "\n".join(nav) + '</nav>'
    '<section><h2>Regression evidence</h2><p><a href="baseline-results.json">Baseline suite results</a> · '
    '<a href="final-results.json">Candidate suite results</a> · <a href="studio-results.json">Studio browser and Maqam pitch checks</a></p></section>'
    + "\n".join(parts) + '</main></body></html>\n'
)
(project / "report.html").write_text(report, encoding="utf-8")
suffixes = {".html",".css",".js",".json",".csv",".md",".cjs",".py",".png",".jpg",".txt"}
portable_root = "research/apex-composition-lab/"
rewrite = re.compile(r'(href=")(?:\.\./)+(stage-07(?:-modularity-audit)?)/(?!quantities\.js|operations\.(?:js|cjs))')
with zipfile.ZipFile(project / zipname, "w", zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
    archive.writestr("index.html", f'''<!doctype html><html lang="en"><meta charset="utf-8"><title>APEX Phase III</title><h1>APEX Stage 07 · Phase III</h1><p><a href="{portable_root}stage-07-phase-iii/index.html">Open the offline research dashboard</a></p></html>''')
    for path in sorted(project.rglob("*")):
        if not path.is_file() or path.suffix not in suffixes or any(part.startswith(".") for part in path.relative_to(project).parts):
            continue
        dest = portable_root + path.relative_to(root).as_posix()
        if path.suffix == ".html":
            content = path.read_text(encoding="utf-8")
            archive.writestr(dest, rewrite.sub(lambda match: match[1] + base + match[2] + "/", content))
        else:
            archive.write(path,dest)
    for file in ["quantities.js","operations.js","operations.cjs"]:
        archive.write(root / "stage-07" / file, portable_root + "stage-07/" + file)
