"""Plot one synchronized trace without combining inputs from different trials."""
import json
from pathlib import Path
import sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

source=Path(sys.argv[1])
rows=json.loads(source.read_text())['traces']['throttle']
time=[r['ms'] for r in rows]
fig, axes=plt.subplots(4,1,figsize=(9,7),sharex=True,layout='constrained')
fig.suptitle('APEX M3.2 · One synchronized throttle trace',x=.10,ha='left',fontsize=16)
axes[0].plot(time,[r['pedal'] for r in rows],'o-',color='#205ba0')
axes[0].set_ylabel('Pedal ratio')
axes[1].step(time,[r['rate'] for r in rows],where='post',color='#63309b')
axes[1].axhline(0,color='.6',linewidth=.8)
axes[1].set_ylabel('Rate · ratio/s')
for key,label,color in [('signed','Signed','#9466ba'),('pressOnly','Press only','#156c51'),('releaseOnly','Release only','#bd6600')]:
    axes[2].step(time,[r[key] for r in rows],where='post',label=label,color=color)
axes[2].set_ylabel('Multiplier')
axes[2].legend(ncol=3,loc='lower left',fontsize=8)
axes[3].eventplot([[r['ms'] for r in rows if r['release']],[r['ms'] for r in rows if r['press']]],colors=['#bd6600','#156c51'])
axes[3].set_yticks([0,1],['Release','Press'])
axes[3].set_xlabel('Sample time · ms')
for ax in axes:
    ax.grid(axis='x',color='.87')
    ax.spines[['top','right']].set_visible(False)
fig.savefig(sys.argv[2],dpi=140)
