# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6"]
# ///
"""Check timing and spectrum on the rendered August effects stem."""
import json
import subprocess
from pathlib import Path

import numpy as np

root = Path(__file__).resolve().parents[1]
cues = json.loads((root/"art/august/cues.json").read_text())
samples = subprocess.check_output(["ffmpeg", "-v", "error", "-i",
    str(root/"working/august/mix/Foley.wav"), "-f", "f32le", "-"])
sound = np.frombuffer(samples, "<f4").reshape(-1, 2)
sr = 48000


def cut(start, duration):
    return sound[round(start*sr):round((start+duration)*sr)]


def spectrum(t, duration=.14):
    x = cut(t-duration/2, duration).mean(axis=1)
    return np.abs(np.fft.rfft(x*np.hanning(len(x)), sr))**2


def level(at, span=.08):
    x = cut(at, span)
    return 10*np.log10(np.mean(x*x)+1.e-14)


assert sound.shape == (93*sr, 2)
for at, direction in zip(cues["compare"], (1, -1)):
    start, stop = (at+d for d in cues["lineRise"])
    peaks = []
    for t in np.linspace(start+.28, stop-.28, 7):
        f = spectrum(t)
        assert f[3000:].sum()/f.sum() < .01
        peaks.append(165+np.argmax(f[165:410]))
    assert np.min(np.diff(peaks)*direction) > 0, peaks
    assert level(stop) > level(stop-.14)+5
    assert level(stop+.41) < -54
    print("Dot stops at", round(stop,2), "s. Fundamental frequencies", np.array(peaks))

paths = json.loads(subprocess.check_output(["node","--experimental-strip-types",
    str(root/"tools/august-paths.mjs"),"--export"]))
assert paths[0]["start"] >= cues["contact"] and paths[-1]["start"] > cues["joined"]
for p in paths:
    t = p["start"]
    # No broadband welding spikes. Each pass has energy in both speakers.
    for position in (0, .4, .7, 1):
        at = t+position*p["travel"]
        f = spectrum(at)
        # Leave room for the second harmonic of the 1110 Hz pickup.
        assert f[3000:].sum()/f.sum() < .01
        assert np.all(np.mean(cut(at,.1)**2,axis=0) > 1.e-6)
assert level(cues["joined"]+.42) > level(cues["joined"]-.21)+2
print(len(paths), "foreground signals and the low reveal passed")
