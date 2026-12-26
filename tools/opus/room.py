# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The companion's sound: the film's own mix, taken apart word by word.

    uv run --python 3.10 --offline tools/opus/room.py

Needs working/opus/audio from tools/opus/score.py, to check that the parts still
add up to the film, and Arrival.wav from tools/opus/arrival.py: the bar before the
poem and the plane's landing, which the band's bed has as the film does. Writes public/opus/room/{taps,bed,words}.m4a, and where each
sound is in them to art/opus/room.json. src/breakdown/sound.ts plays them.

A word that is folded away takes its own notes and its own paper with it. The
band stays, so the harmony never has a hole in it and the tune has a rest where
the word was. "Stop" is the odd one out: it is a cut and not a sound, so it has
a layer for when it is kept (the choke) and one for when it isn't (the ring).
"""
from concurrent.futures import ProcessPoolExecutor
import json
from subprocess import run
import sys
from tempfile import TemporaryDirectory
import time as clock
from pathlib import Path

import numpy as np

from desk import STOP, beat, frames, gain, onset, out, pre, ramp, root, span, sr, strike, syllables, time, tine, total, wavfile
import foley  # noqa: E402, desk.py knows where the rest lives
import lead
import score
from foley import FOLDS, knock, loud, mix, noise, part
from pulse import band, fade, put

room = root/"public/opus/room"
sheet = root/"art/opus/room.json"

# The beats of the tune that go with each word, and the events in foley.json. The
# house lands on "top", the lamp comes on at "window", and the smoke is the hearth's.
NOTES = {"hill": (10,), "house": (13, 14), "light": (16, 17, 17.5), "rain": (26,), "stop": (30,), "road": (34,),
         "bridge": (40,), "school": (42,), "shop": (44,), "tree": (48,), "moon": (56, 56.5, 57), "snow": (66, 70)}
PAPER = {"hill": ("hill",), "house": ("drop", "house", "puff"), "light": ("lamp",), "rain": ("rain",), "road": ("road",),
         "bridge": ("planks",), "school": ("bell",), "shop": ("shutters", "oven"), "tree": ("tree", "leaves"),
         "moon": ("pulley", "swing"), "snow": ("snow", "flakes"),
         "drip": ("patter",)}       # rain that was stopped in the air lands. It needs both words.
SAID = {"hill": "hill.", "house": "house top,", "light": "light window, window,", "rain": "rain.", "stop": "stop.", "road": "road,",
        "bridge": "bridge.", "school": "school.", "shop": "shop", "tree": "tree", "moon": "paper paper moon", "snow": "snow. snow"}
LEAD = 4        # beats before the poem, src/breakdown/copy.ts
OWNER = {q: k for k, qs in NOTES.items() for q in qs}
text = {r[0]: r[3] for r in syllables()}
for k, qs in NOTES.items():
    assert " ".join(text[q] for q in qs) == SAID[k], k


# ------------------------------------------------------------- the poem
class Solo(lead.Lead):
    """The lead as the film plays it, with a separate track for each word."""
    def __init__(self, seed):
        super().__init__(seed)
        self.tracks = {}

    def arm(self, q):
        name = OWNER.get(q, "bed")
        if name not in self.tracks:
            self.tracks[name] = np.zeros_like(self.hammers), np.zeros_like(self.hammers)
        self.dry, self.room = self.tracks[name]

    def key(self, q, *a, **kw):
        self.arm(q)
        super().key(q, *a, **kw)

    def play(self, q, *a, **kw):
        self.arm(q)
        super().play(q, *a, **kw)


def crop(x):
    on = np.flatnonzero(np.abs(x).max(axis=1) > 1e-9)
    return (on[0], x[on[0]:on[-1]+1].copy()) if len(on) else None


def lay(piece, x=None):
    """Put a cropped piece back where it was on the full length."""
    x = np.zeros((frames(total), 2)) if x is None else x
    if piece:
        x[piece[0]:piece[0]+len(piece[1])] += piece[1]
    return x


def job(name):
    """Play one part in its own process. A dictionary of layers."""
    if name in score.tune:
        p = Solo(score.tune[name])
        getattr(lead, name)(p)
        takes = {}
        for k, (p.dry, p.room) in p.tracks.items():
            takes[k] = crop(p.dry if name == "choke" else p.hall(level=.40))
        return takes
    if name == "bed":
        mine = {e for names in PAPER.values() for e in names}
        return [crop(x) for x in foley.perform({e["name"] for e in foley.events()}-mine)]
    if name in PAPER:
        return [crop(x) for x in foley.perform(PAPER[name])]
    return score.job(name)


def shower(level):
    """Four and four fifths of a second of the same rain, joined to itself."""
    length, join = 12*beat, .6
    rng = np.random.default_rng(2612)
    n, j = frames(length), frames(join)
    sky = band(foley.recording("rain", 2)[frames(5.2):frames(5.2)+n+j], 330, 14500, 2)
    a = np.sin(np.linspace(0, np.pi/2, j))[:, None]
    sky[:j] = sky[:j]*a+sky[n:]*a[::-1]
    sky = sky[:n]
    taps = np.zeros((n+frames(.05), 2))
    for q in np.sort(rng.uniform(0, length, round(235*length))):
        put(taps, q, foley.splash(rng), .3*np.exp(rng.normal(0, .7)), float(rng.uniform(-.95, .95)))
    taps[:len(taps)-n] += taps[n:]
    taps = taps[:n]
    x = sky/np.sqrt((sky**2).mean())+1.15*taps/np.sqrt((taps**2).mean())
    x = foley.tame(np.tile(x, (3, 1)))[n:2*n]
    return x*level/np.sqrt((x**2).mean())


# -------------------------------------------------------------- the taps
class Mirror(foley.Sheet):
    """The same sheet played from the end. Paper is turned round as well. Things
    that knock and ring keep their attack and only change places."""
    def __init__(self, middle, knocks):
        super().__init__()
        self.middle, self.knocks = middle, knocks

    def put(self, q, x, db, pan=0., near=.3, far=0., anchor=0., level=True):
        start = 2*self.middle*beat-(q*beat-anchor)
        if not self.knocks:
            start -= len(x)/sr
            x = x[::-1].copy()
            pan = pan if np.ndim(pan) == 0 else np.asarray(pan)[::-1]
        super().put(start/beat, x, db, pan, near, far, 0., level)


def lift(s, e):
    """A building coming away from the page: a corner, then the rest, and air under it."""
    t = time(.56)
    peel = part("crease", 3.15, 3.42, .92, (.01, .1))
    loose = part("crease", *FOLDS[0][:2], 1.12, (.02, .08), (700, 14000))
    under = noise(s.rng, .56, 160, 1500)*np.sin(np.pi*np.clip(t/.54, 0, 1))**2
    x = mix(.6, (0, loud(peel), .8), (.17, loud(loose), .6), (0, loud(under), .4))
    s.put(e["beat"], x, e["gain"], e["pan"], .35, .05)


def flat(s, e):
    """Every fold opening in turn, as fast as the picture opens them, and the
    sheet lying down. The picture takes 1.7 seconds and eases in and out."""
    length = 1.7
    u = np.linspace(0, 1, 400)
    at = np.interp(np.linspace(.06, .88, 7), ramp(u, 0, 1), u)*length
    for j, when in enumerate(at):
        a, b, peak = FOLDS[(j+1) % 4]
        rate = 1.02+.07*(j*3 % 5)
        k = (peak-a)/rate
        s.put(e["beat"]+when/beat, part("crease", a, b, rate, (.008, .07)), e["gain"]-(3, 1, 0, .5, 1.5, 3, 4.5)[j],
              .35*(-1)**j*(1-j/9), .35, .05, anchor=min(k, .3))
    t = time(length)
    slide = foley.bend(band(foley.recording("sheet"), 300, 8000, 2), .06+.8*ramp(t, 0, length))
    s.put(e["beat"], slide*np.sin(np.pi*t/length)**1.5, e["gain"]-9, 0., .3)
    s.put(e["beat"]+1.62/beat, part("press", .07, .28, .78, (.002, .12), (90, 5200)), e["gain"]-1, 0., .4)


def back(s, e):
    """The folds shut one after another and it stands on the page again. The
    picture gives it .8 seconds."""
    for j, when in enumerate((.02, .2, .36, .5)):
        a, b, peak = FOLDS[(3, 0, 2, 1)[j]]
        x = part("crease", max(a, peak-.09), b, 1.2+.1*j, (.02, .06))
        s.put(e["beat"]+when/beat, x, e["gain"]-(3, 2, 1, 1)[j], .2*(-1)**j, .35, .05)
    x = mix(.5, (0, loud(knock(1, .68, 3800)), .9), (0, loud(part("press", .07, .28, .78, (.002, .12), (90, 3600))), .5))
    s.put(e["beat"]+.74/beat, x, e["gain"]+1, 0., .45, .08)


STROKES = (1, 28, 3, 13, 31, 4, 33, 10)     # the ones that scratch more than they click


def pencil(s, e):
    """One stroke of one letter."""
    x = foley.tape(foley.strokes()[STROKES[e["take"]]], round(.86+.04*(e["take"]*5 % 8), 2))[:frames(.13)]
    s.put(e["beat"], x*fade(time(len(x)/sr), .002, .05), e["gain"], .1, .25)


def lens(s, e):
    """A reading glass picked up off the desk. Its rim leaves the wood and rings."""
    slide = part("fibre", 2.42, 2.66, 1.15, (.03, .1), (300, 9000))
    x = mix(1.3, (0, loud(slide), .5), (.075, loud(knock(5, 1.45, 5200)), .55),
            (.08, loud(strike("glock", 98, .8, .4)), .2), (.08, loud(strike("glock", 105, .5, .35)), .09))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, .35)


def pop(s, e):
    """Something new folds up out of the page: a crease, a card standing, its foot."""
    a, b, peak = FOLDS[0]
    t = time(.3)
    push = noise(s.rng, .3, 100, 600)*ramp(t, 0, .1)*np.exp(-np.clip(t-.1, 0, None)/.05)
    x = mix(.7, (0, loud(part("crease", max(a, peak-.02), b, 1.1, (.003, .08))), .9), (0, loud(push), .55),
            (.12, loud(part("crease", FOLDS[2][2]-.03, FOLDS[2][1], 1.2, (.006, .08))), .7),
            (.25, loud(knock(3, .95, 4600)), .45), (.25, loud(part("press", .07, .24, .9, (.002, .1), (90, 4200))), .35))
    s.put(e["beat"], x, e["gain"], e["pan"], .42, .08)


foley.PLAY.update({f.__name__: f for f in (lift, flat, back, pencil, lens, pop)})


def cue(name, q, db, to=None, pan=0., **kw):
    return dict(name=name, beat=q, gain=db, pan=pan, **({"to": to} if to else {}), **kw)


# Each word going up, then away. Beats from the tap, and the notes the word has in
# the tune. The first note is the tap itself. The paper follows the picture, which
# starts a little before the word's own beat: see marks in src/breakdown/clocks.ts.
# A word goes away with its notes in the other order, under felt, and `turn` is the
# middle of the sound it is turned round about. Whatever stood on the page puts its
# foot down at `foot`.
WIDE = [-.6, .6]
TAPS = {
    "hill": (dict(notes=[(0, 81)], paper=[cue("hill", .6, -23, pan=-.1)], ease=.06),
             dict(notes=[(0, 81)], paper=[cue("hill", .8, -30, pan=-.1)], turn=.86)),
    "house": (dict(notes=[(0, 83), (1.4, 86)], paper=[cue("drop", .4, -36, 1.4, [.1, -.02]), cue("house", 1.4, -24)]),
              dict(notes=[(0, 86), (.5, 83)], paper=[cue("drop", 0, -43, 1., [.1, -.02])], turn=.5, foot=.9)),
    "light": (dict(notes=[(0, 78), (.5, 76)], paper=[cue("lamp", .1, -23)]),
              dict(notes=[(0, 76)], paper=[cue("lamp", 0, -30)], stop=1.8)),
    # One shower the length of the picture's: it falls, it hangs in the air, it lands.
    "rain": (dict(notes=[(0, 76)], paper=[cue("rain", .8, -25, 4.8), cue("patter", 6.75, -32, 7.7)]),
             dict(notes=[(0, 76)], paper=[cue("patter", 0, -35, 1.2)])),
    "stop": (dict(choke=True),
             dict(notes=[(0, 73)], ring=3.4)),
    "road": (dict(notes=[(0, 81)], paper=[cue("road", .3, -30, 7.2, WIDE)]),
             dict(notes=[(0, 81)], paper=[cue("road", 0, -36, 2.9, WIDE)], turn=1.45)),
    "bridge": (dict(notes=[(0, 74)], paper=[cue("planks", .6, -27, 2., [-.5, .35])]),
               dict(notes=[(0, 74)], paper=[cue("planks", 0, -33, 1.6, [-.5, .35])], turn=.8, knocks=True, foot=1.6)),
    "school": (dict(notes=[(0, 76)], paper=[cue("bell", .4, -27, pan=.3, note=93), cue("bell", .9, -28, pan=.3, note=90)]),
               dict(notes=[(0, 76)], paper=[cue("bell", 0, -36, pan=.3, note=90)], foot=.8)),
    "shop": (dict(notes=[(0, 78)], paper=[cue("shutters", .4, -26, pan=-.25), cue("oven", 2.4, -31, pan=-.25)]),
             dict(notes=[(0, 78)], paper=[cue("shutters", .08, -32, pan=-.25)], foot=.9)),
    "tree": (dict(notes=[(0, 74)], paper=[cue("tree", .3, -25, 6.3, [.3, .05]), cue("leaves", 6.3, -30, pan=.1)]),
             dict(notes=[(0, 74)], paper=[cue("tree", 0, -32, 2.8, [.3, .05])], turn=1.4, foot=2.7)),
    "moon": (dict(notes=[(0, 79), (.5, 83), (1, 88)], felt=1., paper=[cue("pulley", .75, -38, 3.75, .25)]),
             dict(notes=[(0, 88), (.5, 83), (1, 79)], paper=[cue("pulley", 0, -43, 2.8, .25)], turn=1.25, knocks=True)),
    # The flakes are written out in beats of the film, so this one is played there.
    "snow": (dict(at=65.4, notes=[(0, 88)], felt=1., paper=[cue("flakes", .3, -34, 2.4)]),
             dict(at=65.4, notes=[(0, 78)], paper=[cue("flakes", .3, -42, 2.4)], stop=2.6)),
}
CUES = {
    # The start of a rain that doesn't stop, and what lands when somebody stops it.
    "pour": [dict(notes=[(0, 76)], paper=[cue("patter", 0, -31, .9)])],
    "drip": [dict(paper=[cue("patter", 0, -32, .95)])],
    "lift": [dict(paper=[cue("lift", 0, -26)])],
    "flat": [dict(paper=[cue("flat", 0, -27)])],
    "back": [dict(paper=[cue("back", 0, -26)])],
    "pencil": [dict(paper=[cue("pencil", 0, -30, take=i)]) for i in range(len(STROKES))],
    "lens": [dict(paper=[cue("lens", 0, -28, pan=.1)])],
    "pop": [dict(paper=[cue("pop", 0, -25)])],
    "away": [dict(paper=[cue("pop", 0, -31)], turn=.5, foot=.6)],
}
# The film's faders where the town is built, so a tap has the balance of the film.
HANDS = {"Lead": -7., "Effects": 3.4}
AWAY = -5.5
# How loud each one is at its loudest, in LUFS over .4 s. The film is at -16. A hand
# on the paper is quieter than a performance, and a pencil than a hand.
LOUD = {"up": -21, "away": -26, "stop": -27, "pour": -23, "drip": -30, "lift": -25, "flat": -25, "back": -26,
        "pencil": -36, "lens": -30, "pop": -24}


def tap(kind, i, notes=(), paper=(), at=80, felt=None, ring=None, turn=None, knocks=False, foot=None, stop=None,
        ease=0., choke=False):
    """One short sound, from the moment of the tap until nobody can hear it."""
    down = i and kind in TAPS
    felt = (.75 if down else 0.) if felt is None else felt
    p = lead.Lead(5700+7*i+sum(map(ord, kind)))
    if choke:
        lead.choke(p)
        at = STOP
        music = p.dry
    else:
        for j, (q, n) in enumerate(notes):
            db = -12.4-.6*j+(AWAY if down else 0)
            wave = tine(n, (ring or (1.6 if down else 2.6))*beat, n, felt)
            p.play(at+q, wave, db, -.03, .5+.4*felt, onset(wave)/sr)
            p.note("violin-pizz", at+q, n, db-9.5, .7, release=.17, seat=-.2, space=.7)
        music = p.hall(level=.40)
    effects = np.zeros_like(music)
    if paper:
        cues = [dict(e, beat=at+e["beat"], **({"to": at+e["to"]} if "to" in e else {})) for e in paper]
        effects += foley.perform(cues=cues, sheet=None if turn is None else Mirror(at+turn, knocks))[1]
    if ease or turn is not None and not knocks:
        # Part of a swell is before the tap. Come in on it gently.
        j = frames(pre+at*beat)
        effects[:j] = 0
        effects[j:j+frames(ease or .02)] *= ramp(time(ease or .02), 0, ease or .02)[:, None]
    if foot:
        effects += foley.perform(cues=[cue("settle", at+foot, -35)])[1]
    effects = strip(effects, HANDS["Effects"])
    x = (strip(music, HANDS["Lead"])+effects*score.soften(effects))*gain(score.LEVEL)
    x = x[frames(pre+at*beat-.0015):]
    if stop:
        t = time(len(x)/sr)
        x = x*ramp(t, stop*beat, stop*beat*.45)[:, None]
    want = LOUD["away"] if down else LOUD.get(kind, LOUD["up"])
    x *= gain(want-score.loudness(np.concatenate((np.zeros((frames(.4), 2)), x[:frames(8)])))[1].max())
    live = np.flatnonzero(np.abs(x).max(axis=1) > gain(-64))
    x = x[:live[-1]+1]
    return x*edges(len(x), .0012, min(.12, .2*len(x)/sr))


def strip(x, db):
    low = score.signal.butter(2, 30, fs=sr, btype="highpass", output="sos")
    return score.signal.sosfilt(low, x, axis=0)*gain(db)


def small(name):
    kind, i = name
    return tap(kind, i, **(TAPS.get(kind) or CUES[kind])[i])


# -------------------------------------------------------------- the print
def edges(n, up, down):
    g = np.ones(n)
    a, b = min(n//2, frames(up)), min(n//2, frames(down))
    g[:a] = np.linspace(0, 1, a, endpoint=False)
    g[n-b:] = np.linspace(1, 0, b)
    return g[:, None]


class Reel:
    """Clips end to end in one file, so the browser asks once and decodes once.
    It starts with a click. Browsers disagree about the silence an AAC encoder
    puts in front, and the click says where the reel really begins."""
    slate = 2400

    def __init__(self, name, rate):
        self.name, self.rate, self.tape, self.end = name, rate, [], 9600
        head = np.zeros((self.end, 2))
        head[self.slate] = .5
        self.tape.append(head)

    def add(self, x, around=0):
        """Returns where it starts and how long it is, in samples. A loop goes on
        into itself for a moment at both ends, so its join is encoded like the rest."""
        start = self.end+around
        self.tape += [x[len(x)-around:], x, x[:around], np.zeros((frames(.08), 2))]
        self.end += sum(map(len, self.tape[-4:]))
        return [start, len(x)]

    def print(self, folder):
        x = np.concatenate(self.tape)
        assert np.isfinite(x).all() and np.abs(x).max() < 1
        wav, draft = Path(folder)/f"{self.name}.wav", Path(folder)/f"{self.name}.m4a"
        wavfile.write(wav, sr, x.astype("<f4"))
        # The Mac's own encoder. FFmpeg's leaves about 2 dB more noise at the same size.
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(wav), "-c:a", "aac_at", "-b:a", f"{self.rate}k", "-map_metadata", "-1", "-movflags", "+faststart", str(draft)], check=True)
        room.mkdir(parents=True, exist_ok=True)
        # In one step, for anybody who is reading the old one.
        fresh = room/f"{self.name}.part"
        fresh.write_bytes(draft.read_bytes())
        fresh.replace(room/f"{self.name}.m4a")
        return (room/f"{self.name}.m4a").stat().st_size, len(x)/sr


def spans(x, floor=-80, gap=.35):
    """The stretches of a layer that aren't silent."""
    hop = frames(.01)
    n = len(x)//hop
    on = np.flatnonzero(np.abs(x[:n*hop]).max(axis=1).reshape(n, hop).max(axis=1) > gain(floor))
    if not len(on):
        return []
    ends = np.flatnonzero(np.diff(on) > gap/.01)
    return [(max(0, int(a-1)*hop), min(len(x), int(b+4)*hop)) for a, b in
            zip(on[np.concatenate(([0], ends+1))], on[np.concatenate((ends, [len(on)-1]))])]


def main():
    start = clock.time()
    band_ = ["Town", "Doors", "Answer", "First"]
    names = band_+list(score.tune)+["bed", *PAPER]
    tricks = [(k, i) for book in (TAPS, CUES) for k, v in book.items() for i in range(len(v))]
    with ProcessPoolExecutor(4) as pool:
        small_ = pool.map(small, tricks, chunksize=3)
        take = dict(zip(names, pool.map(job, names)))
        clips = dict(zip(tricks, small_))
    print(f"Performed in {clock.time()-start:.0f} s", flush=True)

    # The film's own desk, for the gain of the whole mix at every moment.
    shut = score.silence()
    sides = ("bed", *PAPER)
    stems = {"Band": take["First"]*shut+take["Town"]+take["Answer"]+take["Doors"]}
    early, late, stop = np.zeros_like(stems["Band"]), np.zeros_like(stems["Band"]), lay(take["choke"]["stop"])
    for x in take["before"].values():
        lay(x, early)
    for x in take["after"].values():
        lay(x, late)
    stems["Lead"] = early*shut+stop+late
    early, late = early*0, late*0
    for k in sides:
        lay(take[k][0], early)
        lay(take[k][1], late)
    stems["Effects"] = early*shut+late
    del early, late, stop
    stems = {k: score.channel(k, x) for k, x in stems.items()}
    round_off = score.soften(stems["Effects"])
    raw = stems["Lead"]+stems["Band"]+stems["Effects"]*round_off
    master = score.limiter(raw*gain(score.LEVEL))*gain(score.LEVEL)
    del raw

    def layer(name, hand=shut):
        """One word through the same desk, with the gain it had in the whole mix."""
        tune = lay(take["before"].get(name))*hand+lay(take["after"].get(name) if hand is shut else None)
        if name == "stop":
            tune = lay(take["choke"]["stop"])
        x = score.channel("Lead", tune)
        if name in sides:
            paper = lay(take[name][0])*hand+(lay(take[name][1]) if hand is shut else 0)
            x += score.channel("Effects", paper)*round_off
        return x*master

    layers = {k: crop(layer(k)) for k in (*NOTES, "drip")}
    bed = layer("bed")+stems["Band"]*master
    # What the hand at the end of "stop" takes away.
    layers["ring"] = crop(layer("bed", 1-shut)+score.channel("Band", take["First"]*(1-shut))*master)
    del stems

    # Do they add up to the film?
    film = score.wavfile.read(out/"Handles.wav")[1].astype(float)
    whole = bed.copy()
    for k in layers:
        if k != "ring":
            lay(layers[k], whole)
    print(f"All kept against the film: at most {20*np.log10(np.abs(whole-film).max()+1e-15):.0f} dB apart")
    assert np.abs(whole-film).max() < 1e-5, "Run tools/opus/score.py first"

    reels = {"taps": Reel("taps", 80), "bed": Reel("bed", 128), "words": Reel("words", 112)}
    origin = frames(pre)
    cues = {"about": "Made by tools/opus/room.py. All numbers are samples at 48 kHz: in the poem, when, where on the reel and how long. "
                     "For the rest, where and how long.", "slate": Reel.slate}

    def poem(name, x, stretches):
        rows = []
        for a, b in stretches:
            rows.append([int(a)-origin, *reels["bed" if name == "bed" else "words"].add(x[a:b]*edges(b-a, .002, .02))])
        return rows
    # The plane comes in on the bar before the poem and lands on its first beat. That is
    # a layer over the finished poem, here as in the film. It starts at beat -8.
    arrival = score.wavfile.read(out/"Arrival.wav")[1].astype(float)
    late = frames(8*beat)-origin
    assert late >= 0
    bed[:len(arrival)-late] += arrival[late:]
    # From there up to the last chord, and a little further so it can ring.
    cues["bed"] = poem("bed", bed, [(origin-frames(LEAD*beat), origin+frames(span+1.8))])
    cues["words"] = {k: poem(k, lay(x), spans(lay(x))) for k, x in layers.items()}
    # Rain that carries on. It begins as loud as the film's was at the end.
    last = lay(layers["rain"])[frames(pre+28.5*beat):frames(pre+29.9*beat)]
    loop = shower(np.sqrt((last**2).mean()))
    cues["pour"] = reels["words"].add(loop, frames(.1))
    cues["taps"] = {k: [reels["taps"].add(clips[k, i]) for i in range(2)] for k in TAPS}
    cues["cues"] = {k: [reels["taps"].add(clips[k, i]) for i in range(len(v))] for k, v in CUES.items()}

    with TemporaryDirectory() as folder:
        sizes = {k: r.print(folder) for k, r in reels.items()}
    rows = [f'"about":{json.dumps(cues["about"])}', f'"slate":{cues["slate"]}', f'"bed":{json.dumps(cues["bed"])}', f'"pour":{json.dumps(cues["pour"])}']
    for k in ("words", "taps", "cues"):
        rows.append(f'"{k}":{{\n  '+",\n  ".join(f'"{n}":{json.dumps(v)}' for n, v in cues[k].items())+"\n }")
    sheet.write_text("{\n "+",\n ".join(rows)+"\n}\n")
    for k, (size, long) in sizes.items():
        print(f"{k}.m4a {size:,} bytes, {long:.1f} s")
    print(f"{sum(s for s, _ in sizes.values()):,} bytes in all")

    print("\npoem without        LUFS   peak dB")
    for gone in [(), ("all",), *((k,) for k in NOTES)]:
        off = set(NOTES) if gone == ("all",) else set(gone)
        x = bed.copy()
        for k in layers:
            if ("stop" in off) if k == "ring" else not off & {"rain", "stop"} if k == "drip" else k not in off:
                lay(layers[k], x)
        print(f"{' '.join(gone) or 'nothing':18s} {score.loudness(score.cutout(x))[0]:6.2f} {20*np.log10(np.abs(x).max()):8.2f}")
    print("\ntap          LUFS(m) max   peak dB   seconds")
    for (k, i), x in clips.items():
        y = np.concatenate((np.zeros((frames(.4), 2)), x, np.zeros((frames(.4), 2))))
        print(f"{k+(' away' if i and k in TAPS else f' {i}' if i else ''):14s} {score.loudness(y)[1].max():8.1f} {20*np.log10(np.abs(x).max()):9.1f} {len(x)/sr:8.2f}")
    print(f"{clock.time()-start:.0f} s")


if __name__ == "__main__":
    sys.exit(main())
