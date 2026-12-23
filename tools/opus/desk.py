"""The clock, the paths and the orchestra seating for Fourteen Lines.

One syllable, one note. Every time in this folder is in beats from the first
frame of the sequence, and the syllables are only ever read from the sonnet.
"""
from functools import lru_cache
import json
import sys
from pathlib import Path

import numpy as np

root = Path(__file__).resolve().parents[2]
sys.path.insert(1, str(root/"tools/astra"))
from pulse import sr, fade, frames, hz, ramp, time, unit, put, wavfile  # noqa: E402
from pit import Pit, gain, pan as chairs, player  # noqa: E402
import players  # noqa: E402
from players import sample, tune, strike  # noqa: E402,F401

# The whole sheet uses about 250 recordings. Keep every one of them open.
players.load = lru_cache(maxsize=420)(players.load.__wrapped__)

sonnet = json.loads((root/"art/opus/sonnet.json").read_text())
out = root/"working/opus/audio"
parts = out/"parts"
beat = 60/sonnet["bpm"]
beats = sonnet["bars"]*sonnet["beatsPerBar"]
pre, post = 1.6, 3.2
span = beats*beat
total = pre+span+post
assert beat == .4 and span == sonnet["duration"] == 56
STOP = 30.  # "stop." Everything is cut here.


def syllables():
    """Every syllable as (beat, note, line index, word, voice)."""
    rows = []
    for i, line in enumerate(sonnet["lines"]):
        for word in (w for row in line["rows"] for w in row):
            for q, n in zip(word["beats"], word["notes"]):
                rows.append((q, n, i, word["text"], line["voice"]))
    assert rows == sorted(rows, key=lambda r: r[0]) and len(rows) == sonnet["syllables"]
    return rows


def words():
    """The first beat of each word, for the taps under the instructions."""
    return [(w["beats"][0], i) for i, line in enumerate(sonnet["lines"])
            for row in line["rows"] for w in row]


def events():
    """The effects sheet. Edit art/opus/foley.json, then run score.py."""
    return json.loads((root/"art/opus/foley.json").read_text())


class Chairs(Pit):
    """The same players and hall as The City That Answered, on a new stand."""
    def __init__(self, seed):
        self.stop = np.inf
        self.dry = np.zeros((frames(total), 2))
        self.room = np.zeros_like(self.dry)
        self.rng = np.random.default_rng(seed)
        self.last = {}

    def pizz(self, q, notes, db, length=.62, space=.55):
        for n in np.atleast_1d(notes):
            low = n < 58
            self.note("cello-pizz" if low else "violin-pizz", q, int(n), db-(0 if low else 1.8),
                      length, release=.17, seat=.2 if low else -.16, space=space)

    def swell(self, q, db, rate=1., pitch=0.):
        """A soft roll on the suspended cymbal that crests on beat q."""
        crest, centre = 1.2, .714
        self.drum("susCymb1-cresc-Short_v1", q-(crest-centre)/(beat*rate), db, pitch=12*np.log2(rate),
                  seat=.28, damping=(crest+1.6)/rate, space=.8)

    def run(self, name, q, step, notes, db, to=None, length=None, **kw):
        to = db if to is None else to
        for i, n in enumerate(notes):
            if n:
                level = db+(to-db)*i/max(1, len(notes)-1)
                self.note(name, q+i*step, n, level, length or step*.9, **kw)

    def chord(self, q, notes, db, length, slope=0., soft=True, **kw):
        """Bass, celli, violas and violins take a chord from the bottom up."""
        for n in notes:
            name = ("bass" if n < 40 else "cello" if n < 55 else "viola" if n < 65 else "violin")
            trim = {"bass": 1.5, "cello": 0, "viola": -1.2, "violin": -3.2}[name]
            if soft or name == "bass" and db < -30:
                name += "-p"
            self.note(name, q, n, db+trim, length, slope=slope, lean=.012, space=.74, **kw)


kit = players.july.parent/"kit/Samples"
skins = {"foot": "kick_24/kick/kick/k", "upper": "tom_14/center/cl/t14", "lower": "tom_18/center/cl/t18"}


def kit_hand(p, q, name, db, v, x, turn, damping, space=.43):
    wave, centre = players.load(kit/f"{skins[name]}_vl{v}_rr{1+turn%4}.wav")
    take = wave[:round(damping*sr)]
    p.play(q, take*fade(np.arange(len(take))/sr, .0007, damping*.58)[:, None], db, x, space, centre/sr)


def timpani(p, q, key, db, turn, short=False):
    while key < 42:
        key += 12
    while key > 54:
        key -= 12
    kettle, pitch = min(enumerate((46.9, 49.65, 52.33), 2), key=lambda k: abs(k[1]-key))
    p.drum(f"Timpani/Timpani{kettle}_Hit_v{3 if db < -30 else 4}_rr{1+turn%2}_Sum", q, db, pitch=key-pitch,
           seat=.15, damping=.65 if short else 1.07, space=.7, lean=p.rng.normal(0, .004))


def roll(p, start, stop, key, soft, loud, step=.19):
    """Two sticks on one kettle."""
    n = round((stop-start)/step)
    for j in range(n):
        timpani(p, start+j*(stop-start)/n, key, soft+(loud-soft)*(j/n)**1.3, j, True)


# The lead. A comb of steel tines in a small wooden box, synthesised, because
# the film's library has no music box or celesta. The hammer is a real bar.
def tine(note, length, seed, felt=0.):
    """felt=0 is a plucked music-box tine, felt=1 a celesta's soft hammer."""
    t = time(length)
    f = float(hz(note))
    rng = np.random.default_rng(7000+seed)
    fall = (1.02+.62*felt)*(784/f)**.42
    modes = [(1, 1., fall), (1.0011, .34, fall*1.5), (2.003, .085+.03*felt, fall*.42),
             (3.98, .02+.105*felt, .19*(784/f)**.3), (6.267, .15*(1-.75*felt), .075), (10.1, .03, .028)]
    x = np.zeros_like(t)
    for ratio, level, decay in modes:
        if f*ratio < 17500:
            x += level*np.sin(2*np.pi*f*ratio*t+rng.uniform(0, .5))*np.exp(-t/decay)
    x *= 1-np.exp(-t/(.00042+.0011*felt))
    # The tine lets go of its pin and the lid of the box answers.
    snap = rng.normal(size=len(t))*np.exp(-t/.0016)
    snap = np.diff(snap, prepend=0)
    lid = np.sin(2*np.pi*(318+f*.05)*t)*np.exp(-t/.011)+.6*np.sin(2*np.pi*611*t)*np.exp(-t/.007)
    x += (1-.72*felt)*(.042*snap+.085*lid)
    bar = strike("glock", note, min(length, 1.3), .3)[:len(t)]
    x[:len(bar)] += (.15-.04*felt)*bar*np.exp(-t[:len(bar)]/.5)
    return unit(x)*ramp(t, length, length-min(.09, length*.4))


def onset(x):
    """The moment a plucked or hammered note reaches a tenth of its first peak."""
    e = np.abs(x if x.ndim == 1 else x.mean(axis=1))
    head = e[:frames(.11)]
    return int(np.argmax(head > .1*head.max()))
