# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check the splash, five currents and stereo rush against the flight."""
import numpy as np
from pulse import bus, frames, sr, hits
from positions import positions
from tide import plunge, streams, sweep

p = positions()
splash = bus()
plunge(splash)
at = frames(hits["plunge"][0])
assert not np.any(splash[:at])
assert abs(splash[at:at+sr//30]).max() > .10
ribbons = bus()
streams(ribbons, bus())
assert len(p["currents"]) == 5
assert len(set(tuple(trace[-1]) for trace in p["currents"])) == 1
assert p["currents"][0][-1][0] == hits["breach"][0]
assert abs(ribbons[frames(33):frames(34.7)]).max() > .08
assert not np.any(ribbons[frames(hits["breach"][0]+.3):])

# Listen from the virtual camera, including the closer of the two tips.
fin = min([min(tr, key=lambda x: x[2]) for tr in p["fins"]], key=lambda x: x[2])
assert fin[1] < 0 and fin[2] < 4
rush = bus()
sweep(rush)
window = rush[frames(fin[0]-.8):frames(fin[0]+.8)]
peak = np.mean(window.reshape(-1, sr//20, 2)**2, axis=(1, 2))
assert abs(np.argmax(peak)/20+.025-.8) < .18
assert (window[:,0]**2).sum() > 1.6*(window[:,1]**2).sum()
assert np.corrcoef(window.T)[0,1] > .4
print("In time with the bead, the five converging currents and the near flipper.")
