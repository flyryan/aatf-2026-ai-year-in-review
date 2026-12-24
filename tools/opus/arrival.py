# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The bar before the poem, for the film.

    uv run --python 3.10 --offline tools/opus/arrival.py

The strings hold the band's last chord over the cut and let it fall. The red
plane glides in under it, and three notes of the music box lead from that chord
to beat 0, where the plane lands and the poem's own violins take over.
The poem isn't played again. Arrival.wav is a layer over Handles.wav that takes
the old, later landing out and puts the new one in, so everything from the first
fold on stays as it was. The town people can walk round keeps the old landing.

Arrival.wav starts at beat -8, one bar before the cut.
"""
from argparse import ArgumentParser
from pathlib import Path
import sys

import numpy as np

import foley
import score
from desk import Chairs, beat, events, fade, frames, gain, onset, out, sr, time, tine
from pulse import band, curve
from acoustics import air

BARS = 2                    # from beat -8 to beat 0
SPAN = 12.8                 # seconds
EARLY = 4                   # beats that the sheet of effects is moved by
CHORD = -6.                 # decibels, set against the band's last bar

# Beats, from cue and path in src/opus/opening.ts.
GLIDE, TOUCH, HOP, REST = -4.7, 0., .7, 1.3


class Sheet(foley.Sheet):
    """The poem's effects sheet with a bar more in front."""
    def __init__(self):
        size = (frames(SPAN), 2)
        self.dry, self.near, self.far = ([np.zeros(size), np.zeros(size)] for _ in range(3))

    def put(self, q, *args, **kw):
        super().put(q+EARLY, *args, **kw)


def strip(x):
    """The strip, the soft corner and the master of score.py, at this end of the poem."""
    q = np.arange(len(x))/sr/beat-2*4
    x = score.signal.sosfilt(score.signal.butter(2, 30, fs=sr, btype="highpass", output="sos"), x, axis=0)
    x = x*gain(curve(q, score.faders["Effects"]))[:, None]
    peak = score.ndimage.maximum_filter1d(np.abs(x).max(axis=1), frames(.004))
    g = np.minimum(1., (np.maximum(peak, 1e-9)/gain(curve(q, score.corners)))**(-2/3))
    return x*score.ndimage.uniform_filter1d(g, frames(.003))[:, None]*gain(score.LEVEL)


def paper(cues):
    return strip(foley.perform(cues=cues, sheet=Sheet())[foley.BEFORE])


def glide(s):
    """It is nearest to us when it comes in, over the left shoulder, and then sinks away."""
    length = (TOUCH-GLIDE)*beat
    t = time(length+.05)
    u = np.clip(t/length, 0, 1)
    wind = foley.cut(181801, 5, 5+length*1.5+.4, filters=(140, 7000), stereo=False)
    wind = foley.bend(wind, np.cumsum(1.25-.5*u)/sr)
    wind = wind[:len(t)]
    flutter = foley.noise(s.rng, length+.05, 420, 2600)[:len(t)]*(.65+.35*np.sin(2*np.pi*np.cumsum(24-11*u)/sr))
    shape = curve(u, [(0, 0), (.15, .3), (.36, 1), (.6, .62), (.85, .4), (.97, .22), (1, 0)])
    x = (foley.loud(wind)+.5*foley.loud(flutter))*shape
    s.put(GLIDE, x, -29.5, np.interp(u, [0, .3, 1], [-.85, -.5, .02]), .35)


def landing(s):
    part, mix, loud = foley.part, foley.mix, foley.loud
    scuff = loud(part("fibre", 2.42, 2.68, .9, (.004, .1)))
    slide = loud(part("sheet", .6, .93, .82, (.02, .2)))
    body = loud(part("press", .07, .3, .7, (.002, .1), (90, 2400)))
    s.put(TOUCH, mix(.6, (0, scuff, 1), (0, body, .5)), -24, .01, .4, anchor=.012)
    s.put(HOP, mix(.5, (0, loud(part("fibre", 2.42, 2.62, 1.12, (.003, .09))), 1), (0, body, .3)), -29.5, .03, .4, anchor=.010)
    slide = slide[:frames((REST-.06)*beat)]
    s.put(TOUCH+.06, slide*fade(time(len(slide)/sr), .04, .2), -31, .03, .35)
    # The wings give, and stop.
    t = time(1.5*beat)
    tremble = foley.noise(s.rng, 1.5*beat, 900, 5200)*np.maximum(0, np.sin(9*t/beat))**2*np.exp(-t/.17)
    s.put(TOUCH+.1, tremble*fade(t, .01, .1), -38, .02, .3)


def chord():
    """The band stops on A with an E and a B over it, which wants to go to D. The
    strings are already on it when the band stops, so nobody hears them come in."""
    p = Chairs(5650)
    p.dry, p.room = np.zeros((2, frames(SPAN), 2))
    def hold(name, n, db, stop, seat):
        p.note(name, -7+EARLY, n, db, stop+7, slope=0, lean=.02, space=.95, release=.7, seat=seat)
    # The bass and the B leave with the first word of the poem's harmony. A and E stay.
    for row in (("cello-p", 45, -24.5, -.15, .22), ("cello-p", 52, -27, .1, .1), ("viola-p", 59, -28, -.1, .04),
                ("viola-p", 64, -26.5, 2.6, -.06), ("violin-p", 69, -28.5, 2.9, -.16), ("violin-p", 76, -28.5, 3.2, -.26)):
        hold(*row)
    # The harp puts down the last bar line, and its strings are left alone.
    for j, (n, db) in enumerate(((33, -25), (45, -25), (52, -27.5), (59, -29), (64, -28.5), (76, -31))):
        p.note("harp", -4+EARLY+.035*j, n, db, 4.6 if n < 60 else 6.5, seat=.3-.08*j, space=.95, release=.8)
    x = p.hall(level=.62, size="river")
    q = np.arange(len(x))/sr/beat-8
    x = x*gain(curve(q, [(-8, -70), (-6.6, -26), (-5.2, -7), (-4.2, 0), (-3, 0), (-1.5, -1.5), (0, -4.5), (2, -11), (4, -22), (6.2, -60), (7, -90)]))[:, None]
    return x*gain(CHORD)


def pickup():
    """The tune starts on D, with the first word. These three notes ask for it."""
    dry = np.zeros((frames(SPAN), 2))
    room = np.zeros_like(dry)
    for k, (q, n, db) in enumerate(((-1.5, 69, -19.5), (-1., 71, -19), (-.5, 73, -18.2))):
        x = tine(n, 1.5-.25*k, 40+k)
        at = BARS*4*beat+q*beat-onset(x)/sr
        foley.put(dry, at, x, gain(db), -.03)
        foley.put(room, at, x, gain(db)*.5, -.02)
    x = dry+.40*air(room, "stage")
    return x*gain(score.faders["Lead"][0][1]+score.LEVEL)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--print", type=Path, default=out, dest="folder")
    folder = parser.parse_args().folder
    folder.mkdir(parents=True, exist_ok=True)
    first = [e for e in events() if e["beat"] < 8]
    gone = [e for e in first if e["name"] in ("plane", "touch")]
    assert [(e["name"], e["beat"]) for e in gone] == [("plane", -1), ("touch", 2.5)]
    old = paper(first)
    s = Sheet()
    s.count = s.count_page = s.count_open = s.count_key = 0
    for i, play in enumerate((glide, landing)):
        s.rng = np.random.default_rng([5600, 132, i])
        play(s)
    for e in first:
        if e not in gone:
            s.rng = np.random.default_rng([5600, sum(map(ord, e["name"])), round(e["beat"]*100)+400])
            foley.PLAY[e["name"]](s, e)
    new = strip(s.finish()[foley.BEFORE])
    x = new-old+pickup()+chord()
    # The rest of the hall is far below hearing. End on nothing at all.
    n = np.flatnonzero(np.abs(x).max(axis=1) > 2e-6)[-1]+1
    x = x[:n]
    x[-frames(.02):] *= np.linspace(1, 0, frames(.02))[:, None]
    score.save(folder/"Arrival.wav", x)
    print(f"Arrival.wav runs from beat -8 to {len(x)/sr/beat-8:.2f}, peak {np.abs(x).max():.3f}")
    return old, new


if __name__ == "__main__":
    sys.exit(main() and 0)
