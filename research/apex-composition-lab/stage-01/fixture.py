import array
import hashlib
import json
import math
import os
import re
import sys
import wave
from pathlib import Path

lab = Path(__file__).resolve().parent
repo = Path(os.environ.get("APEX_REPO", lab.parent / "VerletDrift"))
entry = next(repo.glob("research/scientific-rebuild/fast-vehicle-poc/variable-terrain/*z1-unified-library.html"))
source = entry.read_bytes()
assert hashlib.sha256(source).hexdigest() == "941de0b432c07abd46eccf63d16c84b6803d914ec09c7f3d227cc2f7d78005fd"
recipe = json.loads((lab / "corpus.json").read_text())
sr, seconds = recipe["sample_rate"], recipe["seconds"]
definitions = source.decode().split("const bankDefs={", 1)[1].split("};", 1)[0]
knots = sorted((float(t), float(r)) for r, t in re.findall(r'\[(\d+),([\d.]+)\]', definitions))
knots = [(0, 930), *knots, (seconds, 930)]
phase = 0.0
pcm = array.array("h")
j = 0
for frame in range(round(seconds * sr)):
    t = frame / sr
    while t > knots[j+1][0]:
        j += 1
    a, b = knots[j:j+2]
    rpm = a[1] + (b[1] - a[1]) * (t-a[0])/(b[0]-a[0])
    pcm.append(round(32767 * (.1 * math.sin(phase) + .02 * math.sin(2*phase))))
    phase = (phase + math.tau * rpm / (30 * sr)) % math.tau
if sys.byteorder != "little":
    pcm.byteswap()
dest = lab / "fixture/base.wav"
dest.parent.mkdir(exist_ok=True)
with wave.open(str(dest), "wb") as w:
    w.setparams((1, 2, sr, 0, "NONE", "not compressed"))
    w.writeframes(pcm.tobytes())
data = dict(knots=knots, frames=len(pcm), sha256=hashlib.sha256(dest.read_bytes()).hexdigest())
(lab/"fixture-id.json").write_text(json.dumps(data, indent=2))
print(data["sha256"])
