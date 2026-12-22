# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Verify measured projector frequency, engagement and extra handle."""
import numpy as np

from projector import sprockets, performance, rack
from pulse import duration, frames, hits

track = performance()
assert len(track) == frames(duration+1.6)
assert not np.any(track[:frames(rack)])
assert np.max(np.abs(track[frames(rack):frames(rack+.16)])) > .14
assert np.allclose(sprockets(hits["film"]), [0,4,12,20,28,36])

# Find the mechanical frequency from the actual, mono-compatible mix.
wave = track[frames(56.1):frames(58.9)].mean(axis=1)
pressure = np.mean(np.reshape(wave*wave, (-1,48)),axis=1)**.5
spectrum = abs(np.fft.rfft(pressure*np.hanning(len(pressure)), n=10000))
rate = 10 + np.argmax(spectrum[100:900])/10
assert abs(rate-20) <= .2
print(f"{rate:.1f} perforations/sec, eight per frame through the cut.")
