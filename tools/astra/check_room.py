# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check the taps and drops after the sound has travelled through the studio."""
import numpy as np

from pulse import duration, frames, hits, hz, pitches, sr
from room import performance

track = performance()
assert track.shape == (frames(duration), 2)
assert np.max(np.abs(track)) < .75
assert np.max(np.abs(track[:frames(hits["desk"][0])])) < 1e-7
assert np.max(np.abs(track[frames(11):frames(hits["return"][0])])) < 1e-7
for name in ("desk", "glass", "reply", "return", "nose", "film"):
    for i, at in enumerate(hits[name]):
        if name == "film" and i:
            break
        # One frame after the visible contact, the transient must have spoken.
        a = track[frames(at):frames(at+.166)].mean(axis=1)
        assert np.max(np.abs(a[:sr//60])) > .052, (name, at)
        if name in ("glass", "reply", "return"):
            heard = a[frames(.0096):]
            spec = np.abs(np.fft.rfft(heard*np.hanning(len(heard)), n=sr*4))
            cents = 1200*np.log2(np.argmax(spec)/4/hz(pitches["reply"][i]))
            assert abs(cents) < 24, (name, at, cents)
    print(name, "matches picture")
