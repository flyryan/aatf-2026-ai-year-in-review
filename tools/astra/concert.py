# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Print four stems. Each has one bar before the shot and two on the far side."""
from pulse import frames, out, wavfile, sr
from pit import length
from lead import verify
from strings import performance as strings
from cantabile import performance as winds
from downbeats import performance as rhythm
from chorale import performance as choir

chairs = [
    ("Strings", strings, .48, "stage"),
    ("Soloists", winds, .51, "stage"),
    ("Downbeats", rhythm, .454, "stage"),
    ("Windows", choir, .766, "river"),
]


def check():
    import numpy as np

    for name, *_ in chairs:
        s, audio = wavfile.read(out / f"{name}-full.wav")
        assert s == sr and audio.shape == (frames(length),2)
        assert np.isfinite(audio).all() and .03 < abs(audio).max() < 1, name
        print(name, "printed", round(20*np.log10(abs(audio).max()),2), "dBFS",flush=True)


if __name__ == "__main__":
    verify()
    for name, play, level, room in chairs:
        print("Recording", name, flush=True)
        play().record(name,level=level,size=room)
    check()
