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
# The final two stars close different triangles under the passing train.
# Isolate their written pitches from the moving wheels and carriage.
assert len(cues["results"]) == 10
for at, note, side in zip(cues["results"][-2:], (76, 81), (0, 1), strict=True):
    frame = cut(at, .15)
    phase = 2j*np.pi * 440*2**((note-69)/12) * np.arange(len(frame)) / sr
    stereo = abs(np.mean(frame*np.exp(phase[:, None]), axis=0))
    assert stereo[side] > 10**(-51/20), at
    assert stereo[side] > 1.3*stereo[1-side], at

# Four actions share D6, but use wind, glass, harp and piano.
# Reject a repeated chime even if its gain or stereo position changes.
greeting = cues["greeting"]
last = greeting["start"] + greeting["strokes"][-1]/greeting["speed"] + greeting["recognition"]
notes = [cues["days"][1], cues["starlight"][1], last, cues["focus"]+.2]
attacks = [np.diff(cut(at,.19).mean(axis=1)) for at in notes]
assert np.max(abs(np.corrcoef(attacks)-np.eye(len(notes)))) < .8

# Twenty-two fans slow down. Leave three audible until the next scene.
steady = [level(t,.2) for t in np.arange(cues["pause"]+1.6,57.6,.2)]
assert min(steady) > -47 and max(steady) < level(cues["pause"]-.5,.2)-5

# The toe stays on the ground for the first 40% of each half beat.
for i in range(28):
    at = cues["foot"] + i*30/cues["tempo"]
    step = cut(at-.073,.146).mean(axis=1)
    assert abs(np.argmax(abs(step))/sr-.073) < .034, at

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
assert len(paths) == 95
first = min(p["start"] for p in paths)
last = max(p["start"]+1.46*p["travel"] for p in paths)
# The camera and static grid arrive two seconds ahead of the moving lights.
assert level(first-1.25, 1.25) < -80
assert level(first, .045) > -48
assert level(last+.36, .31) < -80
# Use the same bars as the string section. The strongest partial should
# remain on the chord through the build, including the change to red.
interval = 4*60/cues["tempo"]
for bar, chord in enumerate(((11,2,6,9),(7,11,2,6),(4,7,11,2,6),(9,2,4),(7,11,2,6)),44):
    for t in np.arange(bar*interval+.32, (bar+1)*interval-.18,.19):
        if t < first+.1 or t > last:
            continue
        f = spectrum(t,.19)
        hz = 160+np.argmax(f[160:2600])
        pitch = 69+12*np.log2(hz/440)
        assert round(pitch)%12 in chord and abs(round(pitch)-pitch)<.12, (t,pitch)
        assert f[6500:].sum()/f.sum() < .005
        assert np.all(np.mean(cut(t,.11)**2,axis=0)>1.e-6)
print(len(paths), "signals. The first arc starts at %.3fs. All moving lights follow the harmony." % first)
