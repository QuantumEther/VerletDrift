import json
from pathlib import Path
import numpy as np
from scipy.io import wavfile

lab = Path(__file__).resolve().parent
def load(p): return json.loads(p.read_text())
recipe = load(lab/"corpus.json")
gate = recipe["reference_gate"]
runs = []
for i in range(gate["repeats"]):
    p = lab/"runs"/f"g1-{i+1}"
    m = load(p/"manifest.json")
    state = m["active"]
    c = load(p/"capture.json")
    life = load(p/"lifecycle.json")
    events = [e for e in life["events"] if e.get("scope")=="startup"]
    catches = [e for e in events if e["type"]=="catch"]
    assert catches and m["after"]["vehicle"]["mode"]=="off"
    assert state["liveRPM"]>0 and state["gate"]>.99 and state["phaseEnabled"]
    assert state["backend"]=="worklet" and state["node"]=="AudioWorkletNode" and not state["r4"] and not state["independent"]
    assert m["cleanup"]["audio"]=="closed" and m["cleanup"]["browserClosed"] and not m["errors"]
    assert state["count"]==len(load(p/"prepared.json"))==31
    observed = {}
    for tap in ["engine_pre_fx","final"]:
        sr, x = wavfile.read(p/(tap+".wav"))
        assert x.shape==(c["end"]-c["start"],2) and np.all(np.isfinite(x))
        a,b=[round(sr*t/1000) for t in gate["steady_interval_ms"]]
        y=x[a:b,0]
        peak=float(np.max(np.abs(x)))
        spectrum=np.abs(np.fft.rfft(y*np.hanning(len(y))))
        assert gate["minimum_peak"]<peak<gate["maximum_peak"]
        _,full=wavfile.read(p/("lifecycle-"+tap+".wav"))
        active=np.nonzero(np.max(np.abs(full),axis=1)>gate["minimum_peak"])[0]
        observed[tap]={"steady_db":float(10*np.log10(np.mean(y**2))),"peak":peak,
                       "dominant_hz":float(np.argmax(spectrum)*sr/len(y)),
                       "first_above_threshold_frame":int(life["start"]+active[0]),
                       "catch_frame":round(catches[0]["actual"]*sr)}
    runs.append({"id":m["id"],"banks":m["prepared"],"settings":m["settings"],**observed})
assert len(set(r["banks"] for r in runs))==1 and len(set(r["settings"] for r in runs))==1
spread={}
for tap in ["engine_pre_fx","final"]:
    spread[tap]={k:float(np.ptp([r[tap][k] for r in runs])) for k in ["steady_db","dominant_hz"]}
passed=all(s["steady_db"]<=gate["max_steady_rms_spread_db"] and s["dominant_hz"]<=gate["max_dominant_frequency_spread_hz"] for s in spread.values())
output={"passed":passed,"runs":runs,"spread":spread,"steady_margin_db":{tap:min(1,max(.25,s["steady_db"]+.1)) for tap,s in spread.items()}}
(lab/"g1.json").write_text(json.dumps(output,indent=2))
print(json.dumps(output,indent=2))
if not passed: raise SystemExit("G1 failed")
