# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Verify all 68 impacts in the audible parts of the city."""
import numpy as np
from scipy import signal

import carillon
import viaduct
from positions import positions
from pulse import duration, frames, hits, hz, pitches, sr

for part, key, perform in [("bells", "bronze", carillon.performance),
                           ("train", "keys", viaduct.keyboard), ("harp", "cables", viaduct.harp)]:
    path = positions()[key]
    assert len(path) == len(hits[part])
    track = perform()
    assert track.shape == (frames(duration), 2)
    assert np.max(np.abs(track[:frames(hits[part][0])])) < 1e-7
    assert np.max(np.abs(track)) < 1
    mono = track.mean(axis=1)
    for (t, pitch, position) in zip(hits[part], pitches[part], path):
        assert position[0][0] == t
        # Even in the final run the speaking note should be distinct in
        # the interval from this hit to the next. Listen for its octave
        # when the metal component is louder than the resonator.
        section = mono[frames(t):frames(t+.098)]
        assert max(abs(section[:sr//60])) > .095, (part, t)
        spec = abs(np.fft.rfft(section*np.hanning(len(section)), sr))
        peaks = signal.find_peaks(spec, prominence=.04*spec.max(), distance=26)[0]
        assert any(np.min(abs(peaks-hz(pitch+j))) < 14 for j in (0, 12)), (part, t)
    print(f"{len(path)} {part} contacts in time and on pitch")
