"""Generate two public-domain QA tones, no user recordings."""
import math
import struct
import wave
from pathlib import Path

target = Path("EXAMPLE-PROJECTS/qa-bank")
target.mkdir(parents=True, exist_ok=True)
for label, freq in [("A3", 220), ("A4", 440)]:
    path = target / f"{label}.wav"
    with wave.open(str(path), "wb") as file:
        file.setparams((1, 2, 22050, 0, "NONE", "not compressed"))
        samples = []
        for i in range(22050 * 3):
            phase = 2 * math.pi * freq * i / 22050
            samples.append(round(4800 * (math.sin(phase) + .25 * math.sin(phase * 2))))
        file.writeframes(struct.pack(f"<{len(samples)}h", *samples))
