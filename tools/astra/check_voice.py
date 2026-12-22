# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Measure the soloist's actual recorded pitches at all five cue points."""
import numpy as np

from pulse import duration, frames, hits, hz, pitches, sr
from voice import performance

track = performance()
assert track.shape == (frames(duration), 2)
assert np.max(np.abs(track)) < 1
assert not np.any(track[:frames(hits["breach"][0])])
assert not np.any(track[frames(41):frames(hits["song"][0])])
assert not np.any(track[frames(51.5):])
for at, midi in zip(hits["song"], pitches["song"]):
    # Observe the sustained portion after the pitch bend, before the next cue.
    a = track[frames(at+.155):frames(at+.345)].mean(axis=1)
    spectrum = np.abs(np.fft.rfft(a*np.hanning(len(a)), n=sr*4))
    fundamental = np.argmax(spectrum) / 4
    cents = 1200*np.log2(fundamental/hz(midi-12))
    assert abs(cents) < 32, (midi, fundamental, cents)
    print(f"{at:.1f}s  {fundamental:.2f} Hz  {cents:+.1f} cents")
