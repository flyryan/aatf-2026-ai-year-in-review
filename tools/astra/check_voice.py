# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Measure the soloist's actual recorded pitches at all five cue points."""
import json

import numpy as np

from pulse import duration, frames, hits, hz, pitches, root, sr
from voice import performance, soundprint

track = performance()
lights = soundprint(track)
assert lights == json.loads((root / "art/astra/voice.json").read_text())
for block in lights["blocks"]:
    # Independent 300 ms measurements avoid chasing individual cycles.
    # Check the envelope and colour, including the glide into the octave.
    rate = lights["rate"]
    start = hits[block["cue"]][0]
    for i in range(3, len(block["rms"])-3):
        at = start + i / rate
        audio = track[frames(at-.15):frames(at+.15)]
        level = np.sqrt(np.mean(audio**2))
        assert abs(level - block["rms"][i]/1000) < .032, (at, level, block["rms"][i])
        if level > .045:
            power = np.abs(np.fft.rfft(audio.mean(axis=1) * np.hanning(len(audio))))**2
            centroid = np.dot(np.fft.rfftfreq(len(audio), 1/sr), power) / power.sum()
            assert abs(centroid - block["centroid"][i]) < 64, (at, centroid, block["centroid"][i])
print("The throat light follows the two calls and falls silent between them.")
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
