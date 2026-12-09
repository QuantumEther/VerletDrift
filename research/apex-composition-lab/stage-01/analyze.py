"""Reduce immutable acquisition files. Time units are ms except where explicitly named."""
import json
import csv
from pathlib import Path
import numpy as np
from scipy.io import wavfile

lab = Path(__file__).resolve().parent
load = lambda p: json.loads(p.read_text())
g1 = load(lab/"g1.json")
rules = load(lab/"corpus.json")["observation_gate"]
def write(p, obj): p.write_text(json.dumps(obj, indent=2, allow_nan=False))
def stats(x):
    return dict(zip(["p50","p95","p99","max"],map(float,np.percentile(x,[50,95,99,100])))) if len(x) else {}
def clock_fit(r):
    pairs=np.vstack([r["preClock"],r["clocks"],r["postClock"]])
    h=(pairs[:,0]+pairs[:,2])/2
    a=pairs[:,1]*1000
    # Segment on host gaps above 60 ms. Fit within each observed epoch only.
    cuts=np.r_[0,np.nonzero(np.diff(h)>60)[0]+1,len(h)]
    segments=[]
    for lo,hi in zip(cuts[:-1],cuts[1:]):
        x,y=h[lo:hi],a[lo:hi]
        if len(x)<8: continue
        train=np.arange(len(x))%2==0
        slope,intercept=np.polyfit(x[train],y[train],1)
        resid=y[~train]-(slope*x[~train]+intercept)
        width=(pairs[lo:hi,2]-pairs[lo:hi,0]).max()/2
        # Fast neighboring host polls reveal grouped currentTime advances.
        jumps=np.diff(a)[(np.diff(h)<5)&(np.diff(a)>0)]
        quantum=1000*128/r["rate"]
        gran=float(max(quantum,jumps.max() if len(jumps) else quantum))
        bound=float(abs(resid).max()+width+gran+r["resolution"])
        segments.append(dict(host=[float(x[0]),float(x[-1])],n=len(x),slope=slope,intercept=intercept,
            bracketHalf=width,resolution=r["resolution"],quantum=quantum,groupAdvance=gran,
            validationMax=float(abs(resid).max()),edgeResidual=[float(resid[0]),float(resid[-1])],uncertainty=bound))
    def mapped(t):
        for s in segments:
            if s["host"][0]-.001<=t<=s["host"][1]+.001:
                return s["slope"]*t+s["intercept"]
        return np.nan
    return segments,mapped

def analyze(p):
    m=load(p/"manifest.json");r=load(p/"replay.json");cap=load(p/"capture.json")
    sr=r["rate"];begin=r["begin"]*1000
    seg,mp=clock_fit(r);unc=max(s["uncertainty"] for s in seg)
    frames=np.array(r["frames"]); dt=np.diff(frames[:,0]); faults=r["faults"]
    result=dict(id=p.name,mode=m["mode"],stratum=m["stratum"],nominalStall=m["stall"],clock=seg,
        settings=m["settings"],prepared=m["prepared"],faultMs=[b-a for a,b in faults],
        frameMs=stats(dt),intervalMedian=float(np.median(dt)),inputLate=stats([i["dispatch"]-i["intended"] for i in r["inputs"]]),
        inputHandler=stats([i["returned"]-i["dispatch"] for i in r["inputs"]]),
        simElapsedMs=1000*(r["final"]["time"]-r["initial"]["time"]),audioElapsedMs=(r["finish"]-r["begin"])*1000,
        clockUncertainty=unc)
    series={}
    def trace(name,x,y):
        series[name]=[[round(float(t),3),round(float(v),7)] for t,v in zip(x,y) if np.isfinite(t) and np.isfinite(v)]
    def horizontal(host): return np.array([mp(v)-begin for v in host])
    trace("host frame · ms",horizontal(frames[1:,1]),dt)
    if m["stratum"]=="vehicle":trace("physical RPM",horizontal(frames[:,1]),frames[:,4])
    else:
        t=np.array(r["targets"]);trace("fixture request · RPM",horizontal(t[:,0]),t[:,1])
        deadlines=set(t[:,2])
        result["analyticalMissedGrid"]=int(round(t[-1,2]/30))+1-len(deadlines)
        result["analyticalRepeatedDeadline"]=len(t)-len(deadlines)
    result["audio"]={}
    for tap in ["engine_pre_fx","final"]:
        rate,x=wavfile.read(p/(tap+".wav"));assert rate==sr and np.isfinite(x).all()
        y=x[:,0].astype(float);win=y[int(.1*sr):int(.6*sr)]
        db=lambda z:float(10*np.log10(max(np.mean(z*z),1e-30)))
        peak=float(np.max(abs(x)));assert 1e-4<peak<1
        result["audio"][tap]=dict(steadyDb=db(win),steadyHz=float(np.argmax(abs(np.fft.rfft(win*np.hanning(len(win)))))*sr/len(win)),
            rmsDb=db(x),peak=peak,maxStep=float(abs(np.diff(x,axis=0)).max()),
            firstAboveFrame=cap["start"]+int(np.where(np.max(abs(x),axis=1)>1e-4)[0][0]))
        size=round(.12*sr);hop=round(.025*sr);hann=np.hanning(size);times=[];peaks=[];levels=[];bands=[]
        for i in range(0,len(y)-size,hop):
            z=y[i:i+size];amp=abs(np.fft.rfft(z*hann, 4*size))
            times.append((i+size/2)/sr*1000);peaks.append(np.argmax(amp)*sr/(4*size));levels.append(db(z))
            power=amp**2;freq=np.fft.rfftfreq(4*size,1/sr)
            bands.append([float(10*np.log10(max(1e-30,power[(freq>=a)&(freq<b)].sum()/(len(hann)*(hann@hann)*2)))) for a,b in [(20,60),(60,120),(120,500),(500,4000)]])
        if tap=="engine_pre_fx" and m["stratum"]=="analytical":
            crossings=np.where((y[:-1]<0)&(y[1:]>=0))[0]
            t=(crossings-y[crossings]/(y[crossings+1]-y[crossings]))/sr
            times_cross=(t[:-1]+t[1:])*500
            hz=1/np.diff(t)
            selected=hz[(times_cross>=1420)&(times_cross<=1600)]
            result["audio"][tap]["reversalCycleHz"]=[float(selected.min()),float(selected.max())]
            trace("pre-FX cycle frequency · Hz",times_cross,hz)
        result["audio"][tap]["windows"]={"centerMs":times,"dominantHz":peaks,"rmsDb":levels,"bandsDb":bands}
        trace(tap+" · Hz", times,peaks)
        trace(tap+" · dBFS",times,levels)
    o=p/"observation.json"
    if o.exists():
        raw=load(o); b=np.array(raw["blocks"]);s=np.array(raw["sends"]);rc=np.array(raw["receipts"]);prod=np.array(raw["producer"])
        assert np.allclose(b[:,6],b[:,0]/sr,rtol=0,atol=1e-10)
        rows={int(row[0]):row for row in s}; source={int(row[0]):row[1] for row in prod}
        rec={int(row[0]):row[1]/sr*1000 for row in rc}
        use={}; ages=[];agedFrames=[]; graphAge=[]; upper=[]; lower=[];hold=[]; blockStart=[];sendLatency=[];useDelay=[];errors=[]
        blockElapsed=b[:,0]/sr*1000
        for row in b:
            frame,n,seq,target,startRpm,startPhase,t,voices,endRpm,endPhase,*_=row
            if seq not in rows:continue
            send=rows[seq]; producer=source.get(int(send[1]),send[2])
            if m["stratum"]=="analytical":
                # A measurement of the request before the stock port send.
                index=int(seq)-1
                if index<len(r["targets"]):producer=r["targets"][index][0]
            age=(frame/sr*1000)-mp(producer)
            if seq not in use:
                use[seq]=frame
                if seq in rec and np.isfinite(mp(send[9])):
                    sendLatency.append(rec[seq]-mp(send[9]));useDelay.append((frame/sr*1000)-rec[seq])
            if frame < cap["start"] or frame+n>cap["end"]:continue
            held=(frame-use[seq])*1000/sr;hold.append(held+n*1000/sr)
            blockStart.append(frame/sr*1000-begin);graphAge.append(age)
            if np.isfinite(age):ages.append(age);agedFrames.append(n);lower.append(age-unc);upper.append(age+unc)
            if m["stratum"]=="analytical":
                elapsed=frame/sr*1000-mp(r["start"])
                oracle=930+970*max(0,min(1,(elapsed-650)/800,(2250-elapsed)/800))
                errors.append(abs(endRpm-oracle))
        q=np.exp(-1/(.018*sr))
        expected=b[:,3]+(b[:,4]-b[:,3])*q**b[:,1]
        integral=(b[:,1]*b[:,3]+(b[:,4]-b[:,3])*q*(1-q**b[:,1])/(1-q))/(120*sr)
        matched=(b[:-1,0]+b[:-1,1]==b[1:,0]); ids=set(rows);received=set(rec)-{0};used=set(use)
        # Determine overwritten only when a later receipt precedes first use, including
        # multiple receives at the same quantum. Treat end-of-acquisition as censored.
        receiptIds=[int(z[0]) for z in rc if int(z[0]) in ids]
        over=[k for k in receiptIds[:-1] if k not in used]
        w=np.array(agedFrames);a=np.array(ages)
        def fraction(mask):return float(np.average(mask,weights=w)) if len(w) else None
        _,pre_pcm=wavfile.read(p/"engine_pre_fx.wav")
        sample_ix=b[:,0].astype(int)-cap["start"];inside=(sample_ix>=0)&(sample_ix+b[:,1]<=len(pre_pcm))
        sample_ix=sample_ix[inside];last_ix=sample_ix+b[inside,1].astype(int)-1
        boundary_error=max(np.max(abs(pre_pcm[sample_ix,0]-b[inside,10])),np.max(abs(pre_pcm[last_ix,0]-b[inside,11])))
        starts=np.r_[0,np.flatnonzero(np.diff(b[:,2]))+1];ends=np.r_[starts[1:]-1,len(b)-1]
        durations=b[ends,0]+b[ends,1]-b[starts,0]
        j=np.argmax(durations); first,last=starts[j],ends[j]
        longest=dict(seq=int(b[first,2]),startFrame=int(b[first,0]),endFrame=int(b[last,0]+b[last,1]),targetRpm=b[first,3],endRpm=b[last,8],cycles=b[last,9]-b[first,5])
        scored=((b[:,0]>=cap["start"])&(b[:,0]+b[:,1]<=cap["end"]))
        held_lb=sum((row[0]-use.get(row[2],row[0]))/sr*1000>rules["stale_ms"] for row in b[scored])/sum(scored)
        result["observer"]=dict(pcmBoundaryMaxError=float(boundary_error),pcmBoundariesChecked=int(sum(inside)*2),
            longestSegment=longest,staleLowerAllFromHold=float(held_lb),sent=len(ids),received=len(received),used=len(used),overwritten=over,
            unreceived=sorted(ids-received),censored=sorted(received-used-set(over)),drops=raw["drops"],
            blockSizes={str(int(n)):int(np.sum(b[:,1]==n)) for n in set(b[:,1])},maxHoldMs=max(hold,default=0),
            targetAge=stats(a),knownAgeBlocks=len(a),scoredBlocks=int(((b[:,0]>=cap["start"])&(b[:,0]+b[:,1]<=cap["end"])).sum()),
            staleFraction=fraction(a>rules["stale_ms"]),staleFractionLower=fraction(np.array(lower)>rules["stale_ms"]),staleFractionUpper=fraction(np.array(upper)>rules["stale_ms"]),
            receiptMinusSendMs=stats(sendLatency),useMinusReceiptMs=stats(useDelay),
            rpmResidual=float(max(abs(expected-b[:,8]))),phaseResidual=float(max(abs(b[:,9]-b[:,5]-integral))),
            phaseJumps=float(max(abs(b[:-1,9][matched]-b[1:,5][matched]),default=0)),discontinuousBlocks=int(np.sum(~matched)),
            sendProbeMs=stats(s[:,9]-s[:,2]),oracleTrackingRpm=stats(errors),
            physicalSnapshots=len(prod),eligibleFrames=int(sum(prod[:,8])) if len(prod) else None,
            discardedSimMs=float(np.sum(prod[:,4]-prod[:,5])*1000) if len(prod) else None,
            workletMaxVoices=int(max(b[:,7])),rawFirstUseFrame={str(int(k)):int(v) for k,v in use.items()})
        # Keep an inspectable row for every captured render quantum, including warm-up
        # and tail. A non-calibrated production timestamp has no point age. Causality
        # still gives a lower bound using consecutive frames with the same target.
        first_ages=[]; all_transport=[]
        clockrows=sorted(r["preClock"]+r["clocks"]+r["postClock"])
        with (p/"blocks.csv").open("w", newline="") as stream:
            writer=csv.writer(stream)
            writer.writerow(["frame","count","seq","receiptFrame","firstUseFrame","targetRPM","startRPM","endRPM","startCycles","endCycles","sourceHostMs","sendHostMs","heldAtBlockStartMs","ageEstimateMs","ageLowerMs","ageUpperMs"])
            for row in b:
                frame,n,seq,target,rpm,phase,_,_,endrpm,endphase,*_=row
                send=rows.get(seq); origin=None; age=None; low=None; high=None
                if send is not None:
                    origin=source.get(int(send[1]),send[2])
                    if m["stratum"]=="analytical" and 0<int(seq)<=len(r["targets"]):
                        origin=r["targets"][int(seq)-1][0]
                    point=mp(origin)
                    held=(frame-use[seq])*1000/sr
                    low=held
                    if np.isfinite(point):
                        age=frame/sr*1000-point;low=max(low,age-unc);high=max(low,age+unc)
                        if frame==use[seq]:first_ages.append(age)
                    else:
                        preceding=[v for v in clockrows if v[2]<=origin]
                        if preceding:high=max(low,frame/sr*1000-preceding[-1][1]*1000+unc)
                writer.writerow([int(frame),int(n),int(seq),round(rec[seq]*sr/1000) if seq in rec else None,use.get(seq),target,rpm,endrpm,phase,endphase,origin,
                    send[9] if send is not None else None,(frame-use[seq])*1000/sr if seq in use else None,age,low,high])
        for row in s:
            mapped=mp(row[9])
            if row[0] in rec and np.isfinite(mapped):all_transport.append(rec[row[0]]-mapped)
        result["observer"]["firstUseAgeMs"]=stats(first_ages)
        result["observer"]["allMappedReceiptsMinusSendMs"]=stats(all_transport)
        if len(prod):
            trace("physical RPM",horizontal(prod[:,1]),prod[:,7])
            trace("discarded simulation · ms",horizontal(prod[:,1]),(prod[:,4]-prod[:,5])*1000)
        trace("transmitted RPM",horizontal(s[:,9]),s[:,3]); trace("consumed RPM",blockElapsed-begin,b[:,3])
        trace("smoothed RPM",blockElapsed+b[:,1]/sr*1000-begin,b[:,8]);trace("unwrapped phase · cycles",blockElapsed-begin,b[:,5])
        trace("target age · ms",blockStart,graphAge)
        trace("target held · ms",blockStart,hold)
    # Host stalls have no internal clock pairs. Map measured endpoints with nearest
    # adjacent segment and label the projection using the reported uncertainty.
    def edge(t):
        ss=min(seg,key=lambda v:min(abs(t-v["host"][0]),abs(t-v["host"][1])))
        return ss["slope"]*t+ss["intercept"]-begin
    return result,dict(series=series,frame=cap["start"],rate=sr,duration=(cap["end"]-cap["start"])*1000/sr,faults=[[edge(a),edge(b)] for a,b in faults],uncertainty=unc)

def pair(ref,obs):
    o=obs["observer"]
    audio={}
    for tap in ["engine_pre_fx","final"]:
        a,b=ref["audio"][tap],obs["audio"][tap];n=min(len(a["windows"]["rmsDb"]),len(b["windows"]["rmsDb"]))
        audio[tap]={"steadyDbDelta":b["steadyDb"]-a["steadyDb"],"steadyHzDelta":b["steadyHz"]-a["steadyHz"],
             "windowLevelAbsP95":float(np.percentile(abs(np.array(b["windows"]["rmsDb"][:n])-a["windows"]["rmsDb"][:n]),95)),
             "windowPeakHzAbsP95":float(np.percentile(abs(np.array(b["windows"]["dominantHz"][:n])-a["windows"]["dominantHz"][:n]),95))}
    delta=obs["frameMs"]["p95"]-ref["frameMs"]["p95"]
    checks={"identities":ref["settings"]==obs["settings"] and ref["prepared"]==obs["prepared"],
      "host":delta<=rules["max_extra_frame_p95_fraction"]*ref["intervalMedian"],
      "acoustic":all(abs(v["steadyDbDelta"])<=g1["steady_margin_db"][k] and abs(v["steadyHzDelta"])<=rules["frequency_margin_hz"] for k,v in audio.items()),
      "clock":max(ref["clockUncertainty"],obs["clockUncertainty"])<=rules["max_clock_uncertainty_ms"],
      "arithmetic":o["rpmResidual"]<=rules["rpm_oracle"] and o["phaseResidual"]<=rules["phase_oracle_cycles"] and o["phaseJumps"]==0,
      "loss":not any(o["drops"].values()) and not o["discontinuousBlocks"] and not o["unreceived"]}
    return dict(ref=ref["id"],obs=obs["id"],checks=checks,deltaHostP95=delta,audio=audio)

if __name__=="__main__":
    results={};viewer={};pairs=[]
    for p in sorted((lab/"runs").iterdir()):
        if not (p/"manifest.json").exists() or not (p.name.startswith(("quiet-","stall-","loss-"))):continue
        results[p.name],viewer[p.name]=analyze(p)
    for k,v in results.items():
        if k.endswith("-obs") and k[:-3]+"ref" in results:pairs.append(pair(results[k[:-3]+"ref"],v))
    write(lab/"comparison.json",dict(runs=results,pairs=pairs))
    (lab/"series.js").write_text("window.series="+json.dumps(viewer,separators=(',',':'),allow_nan=False)+";\n")
    for a in pairs: print(a["obs"],a["checks"],"host p95 delta",round(a["deltaHostP95"],2))
