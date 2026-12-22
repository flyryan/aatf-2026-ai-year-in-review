"""Place the recorded musicians already used by the film. VSCO 2 CE, CC0."""
from functools import lru_cache
import re
import warnings

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

from acoustics import tape
from pulse import sr, root, frames, fade, unit, hz

july = root / "working/july/orchestra/samples"
seating = {
    # The KS harp has middle C labelled C4, the percussion uses C3.
    "harp": (july / "Strings/Harp", "", 1),
    "glock": (july / "Percussion/Glock", "", 2),
    "bars": (july / "Percussion/Marimba", "", 2),
}


@lru_cache(maxsize=None)
def register(name):
    directory, dynamic, octave = seating[name]
    bank = {}
    for wav in sorted(directory.glob("*.wav")):
        if dynamic and f"_{dynamic}_" not in wav.stem+"_":
            continue
        match = re.search(r"_([A-G])(#?)(\d)(?:_|$)", wav.stem)
        if match:
            pitch = "C D EF G A B".index(match[1]) + len(match[2]) + 12*(int(match[3])+octave)
            bank.setdefault(pitch, []).append(wav)
    if not bank:
        raise FileNotFoundError(f"Missing {name}. See art/astra/music.md for the recording libraries.")
    return bank


@lru_cache(maxsize=96)
def load(wav):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", wavfile.WavFileWarning)
        rate, x = wavfile.read(wav)
    a = x.astype(float)
    if a.ndim == 1:
        a = np.column_stack((a, a))
    if rate != sr:
        a = signal.resample_poly(a, sr, rate, axis=0)
    a = signal.sosfilt(signal.butter(2, 30, fs=sr, btype="highpass", output="sos"), a, axis=0)
    ref = np.mean(a*a, axis=1)
    magn = ndimage.uniform_filter1d(ref, frames(.031))
    power = magn.max()
    # Distinguish the start of an attack from the centre of a bow change.
    start = np.argmax(ndimage.uniform_filter1d(ref, frames(.001)) > power*.003)
    lead = max(0, start - frames(.0006))
    centre = max(0, np.argmax(magn > power*.16) - lead)
    return a[lead:] / np.sqrt(power), centre


def sample(name, pitch, variant=0):
    keys = register(name)
    key = min(keys, key=lambda k: abs(k-pitch))
    choice = keys[key]
    file = choice[variant % len(choice)]
    a, centre = load(file)
    return key, a, centre


@lru_cache(maxsize=64)
def tune(name, key):
    # The steel bars are deliberately tuned sharp in the sample library.
    # Here the five tones need to match those heard in the glass.
    if name not in ("bars", "glock"):
        return hz(key)
    _, x, _ = sample(name, key)
    window = x[frames(.012):frames(.314)].mean(axis=1)
    f = np.abs(np.fft.rfft(window*np.hanning(len(window)), sr*4))
    lo, hi = (int(hz(key)*4*k) for k in (.976, 1.029))
    return (lo+np.argmax(f[lo:hi]))/4


def strike(name, pitch, span, tail=.18, cents=0.):
    key, original, _ = sample(name, pitch)
    speed = hz(pitch+.01*cents)/tune(name, key)
    x = tape(original[:frames((span+tail+.012)*speed)].mean(axis=1), speed)[:frames(span+tail)]
    t = np.arange(len(x))/sr
    return unit(x*fade(t, .0008, min(tail, .5*t[-1])))
