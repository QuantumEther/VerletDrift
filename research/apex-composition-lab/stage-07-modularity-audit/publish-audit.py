"""Render the report and package the portable audit."""
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
baseline = "1006137db33cfe8f8b694c0972a69c9e77cccd0a"
upstream = f"https://github.com/QuantumEther/VerletDrift/blob/{baseline}/research/apex-composition-lab/"
chapters = [
    ("README", "summary", "Executive summary"),
    ("architecture", "architecture", "Architecture and roadmap"),
    ("controls", "controls", "Control inventory"),
    ("behaviors", "behaviours", "Behaviour reconstruction"),
    ("nodes", "nodes", "Production operators"),
    ("node-capabilities", "missing", "Missing capabilities"),
    ("conflicts", "conflicts", "Parameter ownership"),
    ("maqam", "maqam", "Maqam reconstruction"),
    ("recon", "trials", "Native graph trials"),
    ("verification", "verification", "Verification summary"),
    ("independent-review", "review", "Independent review"),
]
sections = []
for basename, key, caption in chapters:
    markdown = (root / (basename + ".md")).read_text(encoding="utf-8")
    markdown = re.sub(r"\]\(\.\./(stage-0[67]/)", lambda m: "](" + upstream + m[1], markdown)
    contents = subprocess.run(
        ["pandoc", "-f", "gfm", "-t", "html", "--wrap=none"],
        input=markdown, text=True, capture_output=True, check=True,
    ).stdout
    sections.append(f'<article id="{key}">{contents}</article>')
navigation = " · ".join(f'<a href="#{key}">{caption}</a>' for _, key, caption in chapters)
overview = json.loads((root / "coverage.json").read_text(encoding="utf-8"))
summary = overview["counts"]
result_rows = "".join(
    f"<tr><td>{key}</td><td class=numeral>{count}</td></tr>" for key, count in summary["classes"].items()
)
stats = (
    f'<p>{summary["audited"]} audited behaviours; {summary["eligible"]} eligible scoped residuals in the projection. '
    "See the capability matrix for prerequisites and assumptions.</p>"
    f"<table><thead><tr><th>Class</th><th>Records</th></tr></thead><tbody>{result_rows}</tbody></table>"
)
(root / "report.html").write_text(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>APEX · Technical report</title><link rel="stylesheet" href="audit.css">'
    '<header><a class=brand href="index.html">APEX <span>Modularity audit</span></a>'
    '<a href="index.html#controls">Control explorer</a><a href="index.html#matrix">Coverage</a>'
    '<a href="index.html#lab">Lab</a></header>'
    '<main class=report><h1>Stage 07 technical report</h1><div class=row>' + navigation + "</div>" +
    stats + "".join(sections) + "</main></html>",
    encoding="utf-8",
)
allowed_suffixes = {".html", ".css", ".js", ".json", ".csv", ".tsv", ".md", ".py", ".cjs", ".wav", ".jpg", ".png", ".template"}
with ZipFile(root / "APEX-Stage-07-Modularity-Audit.zip", "w", ZIP_DEFLATED, compresslevel=7) as archive:
    for path in sorted(root.rglob("*")):
        relative = path.relative_to(root)
        if path.is_file() and path.suffix in allowed_suffixes and not any(part.startswith(".") for part in relative.parts):
            archive.write(path, relative)
