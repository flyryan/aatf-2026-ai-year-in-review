# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The locomotive enters from the left and falls back on the bridge."""
import numpy as np
from pulse import frames, beat
from positions import positions
from rail import performance

train = performance()
assert np.max(np.abs(train[:frames(12)])) < 1e-7
assert np.max(np.abs(train[frames(34.8):])) < 1e-7
assert len(positions()["axles"]) == 7
assert abs(4*positions()["wheel"] - 3*beat) < 1e-10
assert positions()["valve"] == 15.87


def meter(t):
    section = train[frames(t):frames(t+.38)]
    return 10*np.log10(np.mean(section**2, axis=0))


for at, side in [(14.6, 0), (18.2, 1), (21.82, 1), (27.95, 0)]:
    db = meter(at)
    assert db[side] > db[1-side], (at, db)
assert np.mean(meter(21.82)) > np.mean(meter(25.8)) + 7
assert np.mean(meter(27.95)) > np.mean(meter(25.8)) + 7
print("The two passes follow the train through the frame.")
