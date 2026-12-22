# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The towers catch the light and send each note back above the city."""
import numpy as np

from pulse import frames, hits, pitches, hz, sr, bus
from positions import positions
from skylight import castle, shoot

for cue, key, play, octave in (("crown","towers",castle,0), ("song","stars",shoot,12)):
    points = positions()[key]
    assert len(points) == 5
    direct = bus()
    play(direct, bus())
    for i, (at, note, path) in enumerate(zip(hits[cue], pitches[cue], points)):
        assert path[0][0] == at
        section = direct[frames(at):frames(at+.152)].mean(axis=1)
        power = abs(np.fft.rfft(section*np.hanning(len(section)), sr))
        assert abs(np.argmax(power) - hz(note+octave)) < 10, (at, np.argmax(power))
        if cue == "song":
            # No echo builds before the launch. Every star crosses
            # towards its own side of the room and recedes from the eye.
            assert np.linalg.norm(section[:sr//30]) > .44
            assert path[-1][1] * (-1)**(1+i) > .32
            assert path[-1][2] > 2*path[0][2]
    if cue == "song":
        assert not np.any(direct[:frames(hits[cue][0])])
    print(f"Five {key} in time with the lead.")
