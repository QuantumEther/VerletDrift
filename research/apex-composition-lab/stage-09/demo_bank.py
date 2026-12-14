"""Generate distinct, deterministic test timbres. No recorded audio."""
from pathlib import Path
import math
import struct
import sys
import wave

NOTES = (
    ('C0 low.wav', 12, 0), ('Bb1 bass.wav', 34, 1),
    ('C2 flute.wav', 36, 2), ('E2 reed.wav', 40, 3), ('C3 bright.wav', 48, 4)
)

def tone(path, midi, flavor, seconds=1.4, rate=12000):
    root = 440 * 2**((midi-69)/12)
    chords = ([1,.15], [1,.44,.12], [1,.13,.12], [1,.12,.58], [1,.44,.2,.17,.58])
    weights = chords[flavor % len(chords)]
    n = round(seconds*rate)
    pcm = bytearray(n*4)
    for i in range(n):
        phase = 2*math.pi*root*i/rate
        fade = min(1,i/(.018*rate),(n-1-i)/(.035*rate))
        x = sum(a*math.sin(phase*(j+1)+j*.16) for j,a in enumerate(weights))
        y = x + .08*math.sin(5*phase+.3)
        struct.pack_into('<hh',pcm,4*i,round(2500*fade*x),round(2100*fade*y))
    with wave.open(str(path),'wb') as out:
        out.setparams((2,2,rate,0,'NONE','NONE'))
        out.writeframes(pcm)

def create(folder):
    folder.mkdir(parents=True,exist_ok=True)
    for name,midi,flavor in NOTES:
        tone(folder/name,midi,flavor)

if __name__ == '__main__':
    create(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('demo-bank'))
