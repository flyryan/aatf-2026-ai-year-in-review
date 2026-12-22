# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Twelve bells, one octave. Revoice the modes of a real tower bell."""
import numpy as np
from scipy import signal

from acoustics import field, air, tape
from pulse import bus, hits, pitches, hz, band, frames, ramp, fade, sr, unit, save
from players import strike
from positions import positions, stationary

# Hum, prime, tierce, quint, nominal, then higher partials. Preserve the
# changing amplitude, beating and breath of the original in each band.
modes = [
    (247, .5, .31, 1.6), (501, 1, .79, 1.74), (624, 1.244, .16, .365),
    (747, 1.50, .49, .91), (1028, 2.001, .89, .71), (1334, 2.664, .205, .35),
    (1661, 3.325, .20, .33), (2001, 4.011, .18, .39), (2705, 5.433, .162, .24),
]
strikes = [1.18, 5.735, 9.29, 14.29, 18.83, 22.085, 26.515, 31.83, 35.215, 39.455, 44.07, 50.315]


def hammer(i, note):
    at = strikes[i]
    x = field(611469)[frames(at-.008):frames(at+2.42)]
    t = np.arange(len(x))/sr
    chime = np.zeros_like(x)
    for f, ratio, strength, fall in modes:
        spread = 14 if f < 1600 else 23
        tone = band(x, f-spread, f+spread, 3)
        w = 2*np.pi*(500*ratio - f)
        shift = np.real(signal.hilbert(tone)*np.exp(1j*w*t))
        ref = np.max(np.abs(shift[:frames(.33)]))
        chime += shift * (strength / ref) * np.exp(-t/fall)
    # The high unpitched component of each clapper speaks first.
    transient = unit(band(x, 2000, 10500, 2)*np.exp(-t/.049))
    take = chime*fade(t, .012, .277) + .58*transient*fade(t, .004, .063)
    wave = tape(take, hz(note)/500)
    seconds = np.arange(len(wave))/sr
    # Vary the mechanical release on rapid notes to let the next prime speak.
    next_t = hits["bells"][i+1] if i<11 else 16
    d = next_t - hits["bells"][i]
    wave *= ramp(seconds, d+.39, .60*d) + .19*ramp(seconds, d+1.22, .76*d)
    # A close steel mallet supplies the early contact lost at the
    # original microphone distance. Damp it as the yoke rotates away.
    edge = strike("glock", note+12, min(1, d*.98), .26, (.7*i)%4-2)
    wave = unit(wave)
    wave[:len(edge)] += .41 * edge * np.exp(-seconds[:len(edge)]/.72)
    return wave


def performance():
    square = bus()
    mics = positions()["bronze"]
    strokes = [.465, .335, .373, .417, .446, .34, .316, .381, .389, .341, .372, .43]
    for i, (t, pitch, gain) in enumerate(zip(hits["bells"], pitches["bells"], strokes)):
        stationary(square, mics[i], t, hammer(i, pitch), gain)
    return square + .29*air(square, "square")


if __name__ == "__main__":
    save("Bronze", performance())
