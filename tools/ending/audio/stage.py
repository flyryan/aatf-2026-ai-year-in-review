"""The clock and the hall for the ending.

Every section is written in beats from its own first frame (0.4 s each). Every
file in working/ending/build/score starts `pre` seconds before the ending does.
The musicians, the room and the seating are those of The City That Answered and
Fourteen Lines.
"""
from pathlib import Path
import json
import subprocess
from functools import lru_cache
import re
import sys

import numpy as np

root = Path(__file__).resolve().parents[3]
for folder in ("tools/astra", "tools/opus"):
    if str(root/folder) not in sys.path:
        sys.path.insert(1, str(root/folder))
sys.dont_write_bytecode = True

import desk                                                         # noqa: E402
from desk import tine, kit_hand, timpani, roll, onset               # noqa: E402,F401
from pit import Pit, gain                                           # noqa: E402
import players                                                      # noqa: E402
from players import strike                                          # noqa: E402,F401
from pulse import band, curve, fade, frames, hz, put, ramp, sr, time, unit, wavfile, read  # noqa: E402,F401
from acoustics import air                                           # noqa: E402

work = root/"working/ending/build/score"
parts = work/"parts"
art = root/"art/ending/score"
beat = .4
pre, post = 2., 4.


def clock():
    """Read the table the pictures use. Nothing here is typed twice."""
    text = (root/"src/ending/timing.ts").read_text()
    assert "beat=.4,bar=3.2" in text
    landing = float(re.search(r"landing=([\d.]+)", text)[1])
    at, now = {"landing": 0.}, landing
    lasts = {"landing": landing}
    for name, bars in re.findall(r"\['(\w+)',(\d+)\]", text):
        at[name], lasts[name] = round(now, 3), round(int(bars)*3.2, 3)
        now += int(bars)*3.2
    return at, lasts, round(now, 3)


at, lasts, duration = clock()
total = pre+duration+post


def ask(*tables):
    """Exported tables of the pictures' own files, through node."""
    names = ",".join(f"import('./src/ending/{p}')" for p, _ in tables)
    row = ",".join(f"m[{k}].{t}" for k, (_, t) in enumerate(tables))
    code = f"Promise.all([{names}]).then(m=>console.log(JSON.stringify([{row}])))"
    return json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--no-warnings", "-e", code], cwd=root, text=True))


@lru_cache(maxsize=None)
def scene(name):
    """The times of a station, in its own seconds, from the files that draw it."""
    if name == "landing":
        return json.loads((root/"art/ending/landing/cues.json").read_text())
    if name == "snow":
        # Its table is the first cut's. `more` seconds stand in it now, and all from `line` on is that much later.
        own, more, wished = ask(*(("snow/times.ts", t) for t in ("at", "more", "wished")))
        own |= dict(more=more, wished=wished)
    elif name == "dawn":
        own = json.loads((root/"art/ending/dawn/dawn.json").read_text())
    elif name == "open":
        table = re.search(r"const when=\{([^}]*)\}", (root/"src/ending/open/index.ts").read_text())[1]
        own = {k: float(v) for k, v in re.findall(r"(\w+):(-?[\d.]+)", table)}
    elif name == "names":
        cards, = ask(("names/cards.ts", "cards"))
        own = {c["id"]: c["from"] for c in cards}
    elif name == "films":
        tables = "cuts", "whale", "windows", "fold", "scene", "town"
        *rest, town = ask(*(("films/clock.ts", t) for t in tables))
        own = dict(zip(tables, rest), **town)
        # When the spark of the pool reaches the glass of the first picture.
        own["arrives"] = float(re.search(r"arrives=\{wide:(-?[\d.]+)", (root/"src/ending/films/place.ts").read_text())[1])
    else:
        own, = ask({"lamp": ("lamp/cues.ts", "cues"), "pool": ("pool/clock.ts", "beats"), "swirl": ("swirl/place.ts", "cues"), "year": ("year/time.ts", "cue")}[name])
    return {k: v for k, v in own.items() if v is not None}


def flakes():
    """Snow that comes to rest on five strings: (seconds of `snow`, note)."""
    return [(f["t"], f["midi"]) for f in json.loads((art/"flakes.json").read_text())]


def covers():
    """Every day the film has a cover for, as "MM-DD"."""
    return json.loads((root/"art/ending/year/windows.json").read_text())["days"]


def flights():
    """Beats of `pool` on which four golden frames go past the lens. They keep
    time. The film's picture comes when the camera is there."""
    last = round(scene("pool")["film"]/beat-1.6)
    return [last-3, last-2, last-1, last]


def halt():
    """When somebody presses pause in `swirl`, and when play: seconds of the ending."""
    s = scene("swirl")
    gap = (s["play"]-s["pause"])/beat
    assert abs(gap-round(gap)) < 1e-6, "the music can only go on in time after whole beats"
    return at["swirl"]+s["pause"], at["swirl"]+s["play"]


class Stage(Pit):
    """One group of players for one section. Beats are counted from the section."""
    def __init__(self, section, seed, before=4., after=9.):
        self.section = section
        self.before = before
        self.stop = np.inf
        self.dry = np.zeros((frames(before+lasts[section]+after), 2))
        self.room = np.zeros_like(self.dry)
        self.rng = np.random.default_rng(seed)
        self.last = {}
        self.narrow = None
        self.later = None                                   # (q, d): from beat q on everybody plays the same, d beats later
        self.log = []

    def play(self, q, sound, db, x=0., space=.63, start=0.):
        if q >= self.stop:
            return
        if self.narrow is not None:
            centre = sound.mean(axis=1, keepdims=True) if sound.ndim == 2 else sound[:, None]
            sound = centre+self.narrow*(sound-centre)
        q = self.moved(q)
        t = self.before+beat*q-start
        put(self.dry, t, sound, gain(db), x)
        put(self.room, t, sound, space*gain(db), .63*np.asarray(x))

    def moved(self, q):
        return q+self.later[1] if self.later and q >= self.later[0]-.25 else q

    def sway(self, q):
        """Everybody follows one conductor, who isn't a clock: a few milliseconds,
        never more than half a frame of film."""
        a = 2*np.pi*q
        k = 1.7*sum(map(ord, self.section))
        return (.0075*np.sin(a/11.3+k)+.0055*np.sin(a/6.1+2.3*k)+.003*np.sin(a/2.9+.7*k))/beat

    def note(self, name, q, pitch, db, beats, **kw):
        self.log.append((round(q*beat, 4), name, int(pitch), round(beats*beat, 3), round(float(db), 1)))
        short = beats*beat < .5
        q += self.sway(q)+self.rng.normal(0, .0065 if short else .009)/beat
        db += self.rng.normal(0, .8 if short else .35)
        super().note(name, q, pitch, db, beats, **kw)

    def hit(self, q, wave, db, x=0., space=.5, name=None, pitch=None, length=None):
        """A struck sound whose audible start lands exactly on its beat."""
        if name:
            self.log.append((round(q*beat, 4), name, pitch, length or 0, round(float(db), 1)))
        self.play(q, wave, db, x, space, onset(wave)/sr)

    def box(self, q, n, db, felt=1., ring=3., x=-.03, space=.6, name=None):
        self.hit(q, tine(n, ring*beat, int(n)*7+int(q*10) % 97, felt), db, x, space,
                 name or ("celesta" if felt > .5 else "musicbox"), n, ring*beat)

    def felt(self, q, n, db, d, x=-.06, space=.45, name="felt"):
        from pit import player
        _, wave = player(name, n, d*beat, .34, False, int(self.rng.integers(4)), 0., 0.)
        centre = wave.mean(axis=1, keepdims=True)
        self.hit(q+self.rng.normal(0, .008), centre+.5*(wave-centre), db+self.rng.uniform(-.6, .4), x, space, name, n, d*beat)

    def gong(self, q, db, pitch=0., damping=6., seat=-.1, space=.9):
        a, delay = players.load(players.concert/"Percussion/gongHit_p.wav")
        speed = 2**(pitch/12)
        n = min(frames(damping), int((len(a)-4)/speed))
        t = np.arange(n)*speed
        j = t.astype(int)
        x = a[j]+(a[j+1]-a[j])*(t-j)[:, None]
        x = x*fade(np.arange(n)/sr, .001, damping*.5)[:, None]
        self.play(q, x, db, seat, space, delay/sr/speed)

    def swell(self, q, db, rate=1., seat=.28):
        crest, centre = 1.2, .714
        self.drum("susCymb1-cresc-Short_v1", q-(crest-centre)/(beat*rate), db, pitch=12*np.log2(rate),
                  seat=seat, damping=(crest+1.6)/rate, space=.8)

    def crash(self, q, db, force="mf", pitch=-.4, seat=-.2, damping=2.6):
        self.drum(f"cymbal-crash1_{force}_rr{1+int(q) % 2}", q, db, pitch=pitch, seat=seat, damping=damping, space=.8)

    def boom(self, q, db, v=6, pitch=-2.3, damping=1., space=.6):
        self.drum(f"BDrumNewhit_v{v}_rr{1+int(q) % 2}_Sum", q, db, pitch=pitch, damping=damping, space=space)

    def print(self, level=.48, size="stage"):
        """Room and players together, on the whole ending's length."""
        x = self.hall(level=level, size=size)
        out = np.zeros((frames(total), 2), "f4")
        put(out, pre+at[self.section]-self.before, x)
        return out


def keep(name, x):
    """A take, without the silence around it: the Mac's disk is nearly full."""
    on = np.flatnonzero(np.abs(x).max(axis=1) > 1e-7)
    a, b = (on[0], on[-1]+1) if len(on) else (0, 1)
    parts.mkdir(parents=True, exist_ok=True)
    np.savez(parts/f"{name}.npz", at=a, x=x[a:b].astype("f4"))


def fetch(name):
    with np.load(parts/f"{name}.npz") as f:
        out = np.zeros((frames(total), 2), "f4")
        out[int(f["at"]):int(f["at"])+len(f["x"])] = f["x"]
    return out


def loudness(x):
    from score import loudness as meter
    return meter(x)


def save(name, x, folder=work):
    folder.mkdir(parents=True, exist_ok=True)
    assert np.isfinite(x).all(), name
    draft = folder/(name+".part")
    wavfile.write(draft, sr, x.astype("<f4"))
    draft.replace(folder/(name+".wav"))


def load(name, folder=work):
    if not (folder/(name+".wav")).exists():                 # printed on another machine, brought here small
        return read(folder/(name+".flac"), 2)
    rate, x = wavfile.read(folder/(name+".wav"))
    assert rate == sr
    return x


# ------------------------------------------------------------------ gestures
def red(p, notes, db, loud=.62, space=.62, seat=-.04, arc=(), slides=(), seed=None):
    """The red line's voice: one violin, one phrase. `db` is where it sits in the
    room, `loud` how hard it plays, and `arc` moves both, in decibels."""
    import solo
    bend = [float(np.interp(q+.3*d, *zip(*arc))) if arc else 0. for q, _, d in notes]
    force = [float(np.clip(loud+b/20+(.05 if d >= 3 else -.04 if d < 1 else 0), .05, 1.)) for b, (_, _, d) in zip(bend, notes)]
    seconds = [(q*beat, n, d*beat) for q, n, d in notes]
    x, before = solo.sing(seconds, force, seed or 7000+int(p.rng.integers(1000)), slides)
    for (q, n, d), f in zip(notes, force):
        p.log.append((round(q*beat, 4), "violin solo", int(n), round(d*beat, 3), round(db+20*(f-.62), 1)))
    p.play(0, np.column_stack((x, x)), db, seat, space, before)


def sing_line(p, name, notes, db, space=.7, octave=0, arc=(), **kw):
    """A melody for a section. Steps are slurred and leaps take a new bow."""
    before = None
    for q, n, d in notes:
        near = before is not None and abs(before[0]+before[1]-q) < .06 and 0 < abs(before[2]-n) <= 4
        level = db+(float(np.interp(q, *zip(*arc))) if arc else 0)+(.6 if d >= 3 else -.4 if d <= 1 else 0)
        p.note(name, q, n+octave, level, d*(.98 if d > 1 else .95), release=.1 if d < .6 else .22, slur=near,
               glide=float(np.clip(7*(before[2]-n), -24, 24)) if near else 0., slope=1.8 if d >= 2 else 0., space=space, **kw)
        before = (q, d, n)


def chord(p, q, notes, db, d, slope=0., soft=True, late=.0, release=.35, slur=False, space=.76):
    trim = {"bass": 1.2, "cello": 0., "viola": -1., "violin": -2.8}
    for j, n in enumerate(notes):
        if n:
            chair = "bass" if n <= 40 else "cello" if n <= 54 else "viola" if n <= 65 else "violin"
            p.note(chair+("-p" if soft else ""), q+late*j, n, db+trim[chair], d-late*j, slope=slope, space=space,
                   lean=(.02, -.006, .012, -.014, .008, -.01)[j % 6], release=release, slur=slur)


def ripple(p, name, q, notes, step, db, rise=0., ring=2., seat=.33, space=.68, **kw):
    """A hand across the strings. It leans on the first note, hurries through the
    middle and settles, and the fingers are not equally strong."""
    count = max(1, len(notes)-1)
    for j, n in enumerate(notes):
        if n:
            u = j/count
            push = .16*step*np.sin(2*np.pi*u) if count > 2 else 0.
            weight = 1.3 if j == 0 else (-.9 if j % 2 else -.1)+1.1*np.sin(np.pi*u)+p.rng.normal(0, .7)
            p.note(name, q+j*step+push+p.rng.normal(0, .018), n, db+rise*j+weight, ring, seat=seat, space=space, **kw)
