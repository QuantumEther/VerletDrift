import json
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.io import wavfile

lab=Path(__file__).resolve().parent
data=json.loads((lab/"series.js").read_text().removeprefix("window.series=").strip().removesuffix(";"))
names=["quiet-vehicle-obs","quiet-analytical-obs","stall-200-analytical-obs"]
titles=["Vehicle · normal","Analytical · normal","Analytical · 200 ms host stall"]
colors=["#245783","#a15520","#167065","#694a7f"]
fig,ax=plt.subplots(5,3,figsize=(14,10),sharex=True,layout="constrained")
for col,(name,title) in enumerate(zip(names,titles)):
    v=data[name]; series=v["series"]
    def line(i,key,color,label=None):
        if key not in series:return
        arr=np.array(series[key]);xx,yy=arr.T
        gaps=np.flatnonzero(np.diff(xx)>60)+1
        ax[i,col].plot(np.insert(xx,gaps,np.nan),np.insert(yy,gaps,np.nan),color=color,lw=1.25,label=label)
    line(0,"physical RPM",colors[0],"physical");line(0,"fixture request · RPM",colors[0],"request")
    line(0,"consumed RPM",colors[1],"target");line(0,"smoothed RPM",colors[2],"smoothed")
    line(1,"target age · ms",colors[0],"mapped age");line(1,"target held · ms",colors[1],"held")
    line(2,"host frame · ms",colors[3],"host");line(2,"discarded simulation · ms",colors[1],"discarded")
    line(3,"unwrapped phase · cycles",colors[2]);line(4,"engine_pre_fx · Hz",colors[0],"pre-FX")
    line(4,"final · Hz",colors[1],"final")
    for i in range(5):
        axis=ax[i,col];axis.grid(True,alpha=.15)
        for a,b in v["faults"]:axis.axvspan(a,b,color="#e7b27d",alpha=.35)
        axis.set_xlim(0,3000)
        if i!=3:axis.legend(fontsize=7,loc="upper left",ncol=3)
    ax[0,col].set_title(title,loc="left");ax[-1,col].set_xlabel("Captured audio time (ms)")
for i,label in enumerate(["Speed (RPM)","Target age / hold (ms)","Host frame / discarded (ms)","Unwrapped phase (cycles)","Dominant PCM peak (Hz)"]):
    ax[i,0].set_ylabel(label)
fig.suptitle("APEX Stage I   |   Measured RPM delivery and fixture audio",fontsize=17)
fig.savefig(lab/"overview.png",dpi=160);plt.close(fig)
