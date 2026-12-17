import csv
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
prior = json.loads(Path('/workspace/Investigation05/DEFECT-REGISTER.json').read_text())
common = {
    'revision':'3b7a7abeda45cc0736f001659c142f5f2c1eae36',
    'environment':'Debian 13, Chromium 156 headless, local isolated application, viewport 1440 × 1000',
    'prior_status':'Independently discovered in Pass 02. Earlier external knowledge is unverified.',
}
new = [
 dict(common, id='INV05-007',title='Octave fold shows both output sockets as connected when only one is wired',
      category='Graph presentation',severity='S3',confidence='CONFIRMED',
      initial='Empty graph with Octave fold and Transpose pitch.',
      steps='Connect only Folded to Transpose Pitch. Inspect both socket circles. Save and reopen. Repeat in a clean session using only Unfolded.',
      expected='Only the output socket supplying a cable displays the used indicator.',
      actual='Both sockets display the used class and filled circle while the graph has one link identifying the correct source port.',
      evidence=['evidence/dual-socket.json','evidence/dual-out.png','evidence/dual-unfolded.png','projects/dual-out.json','projects/dual-unfolded.json'],
      frequency='Both alternative outputs in separate clean sessions and after reopening.',
      impact='An unused branch can be mistaken for an active path while debugging a two-register instrument.',
      recovery='Inspect the individual cable or serialized source port.',
      cause='jack marks output used for any link with the node ID and does not compare the link source port.',
      source='m42/index.html, jack and sourcePort',
      acceptance='For both outputs separately and together, assert each visual indicator exactly matches links for that source port, including after reload and inside a group.',
      correction='Compare sourcePort(link) to the current output port when computing connected state.',
      related='INV05-003'),
 dict(common, id='INV05-008',title='Fitting a Map to Absolute slip uses signed rather than magnitude bounds',
      category='Suggested range and musical semantics',severity='S2',confidence='CONFIRMED',
      initial='slip-expression.json running, signed manual slip transformed through Absolute slip and Map into multiplied oscillator gain.',
      steps='Set Slip test to zero. Inspect Map input bounds and use Fit to source. Change From to zero. Repeat at +0.5 and -0.5, then save and reopen.',
      expected='The source-specific fit should represent the nonnegative output of Absolute slip, or communicate that the suggested input range is the entire signed type domain.',
      actual='Fit suggests and installs -1 to 1. Zero slip maps to 0.5, yielding gain 0.2 with a 0.4 multiplier and an audible oscillator. Changing From to zero gives zero gain and silence.',
      evidence=['evidence/slip-expression.json','evidence/slip-fit-control.json','evidence/range-family.json','projects/slip-expression.json','projects/slip-expression-corrected.json'],
      frequency='Two independent clean UI sessions with a manually corrected control and saved reopen.',
      impact='A user accepting the source-fit suggestion can construct a zero-slip expression mapping with unintended nonzero volume and reduced control range.',
      recovery='Set the input bounds manually to 0 and 1, or to the intended narrower physical magnitude range.',
      cause='rangeOf uses a generic Slip ratio type domain of -1 to 1 for the output of absoluteSlip, despite Math.abs producing nonnegative values.',
      source='m42/index.html, rangeOf, fitMapInput, eval42; runtime.js',
      acceptance='Fit source bounds for Absolute slip, verify zero and positive/negative half-slip output, and preserve manual overrides after save/reopen.',
      correction='Provide source-specific suggested output ranges and clearly distinguish recommendations from guaranteed bounds.',
      related='INV05-002')
]
(root/'TERRA-05-P2-NEW-FINDINGS.json').write_text(json.dumps(new,ensure_ascii=False,indent=2)+'\n')
status={
 'INV05-001':'Retained; scope expanded with 14-node UI test and audio-thread control.',
 'INV05-002':'Retained; scope expanded to Transpose and downstream reed, with additional evaluator targets.',
 'INV05-003':'Retained; no additional defect reproduction in this pass.',
 'INV05-004':'Retained; no additional defect reproduction in this pass.',
 'INV05-005':'Retained; expanded to a Roots-linked bank in a duplicated group.',
 'INV05-006':'Retained with qualification: group tests establish independent copies, and bounded numerical addition is possible by repurposing cents and Map Range.',
}
expanded={
 'INV05-001':['evidence/deep-ui.json','evidence/deep-cost-10.json','evidence/deep-cost-11.json','evidence/deep-audio.json','evidence/deep-live-control.json'],
 'INV05-002':['evidence/bypass-family.json','evidence/bypass-transpose.json'],
 'INV05-005':['evidence/shared.json','evidence/resource-replacement-live.json'],
 'INV05-006':['evidence/sum-workaround.json','evidence/sum-reopen.json','projects/sum-via-cents.json']
}
rows=[]
for item in prior:
 row=dict(item)
 row['evidence']=' | '.join('ORIGINAL-INVESTIGATION-05/'+x for x in item['evidence'])
 extra=expanded.get(item['id'],[])
 if extra: row['evidence']+=' | '+' | '.join('TERRA-INVESTIGATION-05-PASS-02/'+x for x in extra)
 row['pass02_status']=status[item['id']]
 rows.append(row)
for item in new:
 row=dict(item)
 row['evidence']=' | '.join('TERRA-INVESTIGATION-05-PASS-02/'+x for x in item['evidence'])
 row['pass02_status']='New finding in Pass 02.'
 rows.append(row)
fields=list(prior[0])+['pass02_status']
with (root/'TERRA-05-P2-CUMULATIVE-DEFECT-REGISTER.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)
