"""Regenerate behavior data views from the reviewed source ledger."""
import csv
import json
from pathlib import Path
root = Path(__file__).resolve().parent
with (root / 'behaviors.tsv').open() as handle:
    rows = list(csv.DictReader(handle, delimiter='|'))
assert len({row['id'] for row in rows}) == len(rows)
for row in rows:
    assert all(isinstance(value, str) and value.strip() for key,value in row.items() if key != 'missing'), row
    row['missing'] = row['missing'].strip().split(',') if row['missing'].strip() else []
    row['projectable'] = row['class'] in {'C','D'} and bool(row['missing'])
    row['authorability'] = {
        'A': 'Existing editor; native graph with existing sources',
        'B': 'Existing editor for bounded equivalent named in record',
        'C': 'Existing editor can reproduce parts; complete graph needs additions',
        'D': 'Isolated extension or additional programming required',
        'E': 'Specialized implementation/processor required; a related node may exist',
        'F': 'Host service or execution substrate',
        'G': 'Candidate for consolidation after verification',
        'U': 'Requires further investigation',
    }[row['class']]
# List preserves ordered requirements for display and dependency modelling.
payload = json.dumps(rows, ensure_ascii=False, indent=2) + '\n'
(root / 'behaviors.json').write_text(payload)
(root / 'behaviors.js').write_text('window.auditBehaviors = ' + payload.rstrip() + ';\n')
with (root / 'behaviors.csv').open('w') as f:
    out = csv.DictWriter(f, fieldnames=rows[0].keys(), lineterminator='\n')
    out.writeheader()
    for row in rows:
        out.writerow({**row, 'missing': ','.join(row['missing'])})
