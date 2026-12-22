# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The trackside keyboard gives the same line to the suspension bridge."""
import numpy as np

from pulse import sr, bus, hits, pitches, save, unit, band, ramp
from players import strike
from positions import stationary, positions
from acoustics import air


def mallet(i, pitch):
    # The steel caps play an octave above the wooden resonators. The
    # deeper note sustains after the plate physically springs back.
    v = [1.05, -1.24, 1.31, .682, -.58, .5, -1.09][i%7]
    span = .355 if i < 16 else .234
    base = strike("bars", pitch, span, .216, v)
    edge = strike("glock", pitch+12, span, .16, -v)
    upper = strike("bars", pitch+12, span, .102, v)
    keys = i // 4
    base[:len(edge)] += (.182+.026*keys) * edge
    base[:len(upper)] += (.24+.02*keys) * upper
    return base


def keyboard():
    keys = bus()
    positions_on_rail = positions()["keys"]
    strength = [
        .407, .313, .309, .354,  .41, .309, .295, .346,
        .413, .335, .378, .402, .391, .297, .315, .36,
        .394, .296, .302, .355, .413, .308, .315, .389,
    ]
    for j, (at, note, gain) in enumerate(zip(hits["train"], pitches["train"], strength)):
        stationary(keys, positions_on_rail[j], at, mallet(j, note), gain, rolloff=.94)
    return keys + .274*air(keys, "square")


def pluck(i, note):
    # High harmonics in the spun wire follow the vibration back to
    # the bridge towers. Let the fingers play right through the run.
    span = .85 if i < 8 else (.487 if i < 16 else .418)
    if i == 31:
        span = 1.38
    variation = .54*np.sin(3.721*i)
    x = strike("harp", note, span, .386, variation)
    edge = strike("harp", note+12, span*.75, .299, -variation)
    x[:len(edge)] += max(.08,.29-.007*i) * edge
    t = np.arange(len(x))/sr
    # The cable whistles briefly under tension. Its partials come from
    # the actual pluck played backwards through the sounding length.
    wire = strike("harp", note+19, .28, .12, .5 + i*.113)
    rub = unit(band(wire[::-1].copy(), 2100, 10100))
    x[:len(rub)] += .092*rub*ramp(t[:len(rub)], .03, .146)*ramp(t[:len(rub)],.394,.28)
    return x


def harp():
    bridge = bus()
    cables = positions()["cables"]
    pulses = [.389,.351,.327,.4,.448,.372,.363,.41, .44,.34,.32,.35,.43,.34,.36,.403,
              .46,.376,.387,.367,.386,.353,.348,.358, .359,.385,.352,.364,.35,.38,.395,.49]
    for j, (at, note, gain) in enumerate(zip(hits["harp"], pitches["harp"], pulses)):
        stationary(bridge, cables[j], at, pluck(j, note), gain, width=.53, rolloff=.46)
    return bridge + .285*air(bridge, "river")


if __name__ == "__main__":
    save("Keys", keyboard())
    save("Bridge", harp())
