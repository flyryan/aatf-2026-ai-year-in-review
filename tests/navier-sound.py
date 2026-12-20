# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check the chamber foley against the projected insects and moving lights."""
import json
from pathlib import Path
import runpy
import subprocess
from types import SimpleNamespace

import numpy as np

root = Path(__file__).resolve().parents[1]
fx = SimpleNamespace(**runpy.run_path(str(root/"tools/july-foley.py")))
sound = SimpleNamespace(**runpy.run_path(str(root/"tools/navier-sound.py")))
cues = json.loads(subprocess.check_output(["node","--experimental-strip-types",
    str(root/"tools/navier-paths.mjs"),"--export"]))
sr = fx.sr


def track():
    return fx.Track(np.zeros((32*sr, 2)), 9260)


def energy(audio, t, end):
    block = audio[round((2+t)*sr):round((2+end)*sr)]
    return np.mean(block**2)


for wing in cues["wings"]:
    f = track()
    # Preserve the couriers' individual pitches while muting the other.
    other = cues["wings"][0]
    sound.couriers(f, fx, [wing] if wing is other else [other,wing])
    if other is not wing:
        f.bus -= leading
    else:
        leading = f.bus.copy()
    start = wing["start"]
    assert not np.any(f.bus[:round((2+start)*sr)])
    # A flap is heard as the wing crosses the horizontal, with much
    # less energy at the two turning points. Measure independent strokes.
    strong, weak = [], []
    for i, (x,y,k,phase) in enumerate(wing["steps"]):
        if k < .28:
            continue
        at = start+i/120
        value = energy(f.bus,at+.004,at+.024)
        if np.cos(phase)<-.97:
            strong.append(value)
        if abs(np.cos(phase))<.14:
            weak.append(value)
    print("Wing", round(start,2), "downstroke advantage", round(10*np.log10(np.mean(strong)/np.mean(weak)),2), "dB")
    assert np.mean(strong)>np.mean(weak)*2.6

f = track()
lamps = np.asarray(cues["lamps"])
assert len(lamps)>3000
sound.galleries(f, fx, lamps)
first, last = lamps[0,0],lamps[-1,0]
assert not np.any(f.bus[:round((2+first)*sr)])
assert energy(f.bus,first+.12,first+.44)>1e-6
assert energy(f.bus,last-.36,last)>1e-6

f = track()
routes = cues["tracks"]
sound.messages(f, fx, routes)
assert len(routes)>=6
treble = fx.filter_band(f.bus.mean(axis=1),900,3500)
# The final stream descends an octave as it reaches the water.
lower = fx.filter_band(f.bus.mean(axis=1),360,1750)
for route in routes:
    x, y, d, visible = np.asarray(route["steps"]).T
    near = np.argmin(np.where(visible,d,np.inf))/(len(x)-1)
    at = route["start"]+route["duration"]*near
    band = lower if route is routes[-1] else treble
    assert energy(band,at-.102,at+.16)>1e-6,at
    print("Light crossing",round(at,3))
assert np.all(np.isfinite(f.bus)) and np.max(np.abs(f.bus))<.4
