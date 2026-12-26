"""What the room, the paper, the water and the glass do. Seconds on the ending's
clock. The fireworks are a recording of their own, art/ending/foley. Every
other one is in the film already, and credited.
"""
from contextlib import contextmanager
from functools import lru_cache
from importlib.util import module_from_spec, spec_from_file_location

import numpy as np
from scipy import ndimage, signal

from stage import art, at, covers, flights, halt, lasts, scene, beat, read, frames, gain, hz, pre, put, ramp, root, sr, time, total, unit, fade, band
from acoustics import air, bend, cut, field, tape
import foley
import players
from foley import loud, mix, noise, part, stroke, tame


def astra(name):
    spec = spec_from_file_location("astra_"+name, root/f"tools/astra/{name}.py")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@lru_cache(maxsize=None)
def rims():
    return astra("room")


@lru_cache(maxsize=200)
def rim(turn, note, body=.9):
    return rims().rim(turn, note, body)


@lru_cache(maxsize=200)
def pluck(name, note):
    from pit import player
    return unit(player(name, note, .4, .2, False, 0, 0., 0.)[1].mean(axis=1))


def wood(i, rate=1., top=7000):
    return foley.knock(i, rate, top)


@lru_cache(maxsize=None)
def overture():
    spec = spec_from_file_location("overture", root/"tools/overture-score.py")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def played(length, seed, play, rooms):
    """The film's first minute on its own instruments: `play` gets that program."""
    o = overture()
    o.FRAMES, o.RNG = frames(length), np.random.default_rng(seed)
    o.uniform = o.RNG.uniform
    o.mix, o.room, o.hall = (np.zeros((o.FRAMES, 2)) for _ in range(3))
    play(o)
    for bus, *size in rooms:
        o.reverb(getattr(o, bus), *size)
    return o.band(o.mix, 32, 16000)


@lru_cache(maxsize=None)
def first(note):
    return loud(played(5.5, note, lambda o: o.piano(.02, note, -20, 0., 3.65, .45), (("room", .51, .008, .55), ("hall", 2.83, .028, .46))))


@lru_cache(maxsize=None)
def first_strings(note, length):
    return loud(played(length+3, note, lambda o: o.strings(.03, length, note, -20, -.1, attack=1.03, release=1.2), (("room", .51, .008, .55), ("hall", 2.83, .028, .46))))


def carried(length, upright):
    """The leaf of 0:43, but his paw carries it: slowly at first, loudest where it
    stands upright (`upright` of the way), and laid down, not dropped. The recording
    is read in short grains, so it gets longer and keeps its pitch."""
    rng, take = np.random.default_rng(1030), band(foley.recording("leaf"), 160, 5600)
    d, size = length+.1, frames(.07)
    out, bow = np.zeros(frames(d)+2*size), np.hanning(size)
    for t in np.arange(0, d, .0175):
        at_ = np.interp(t/length, (0, upright, .9, 1.1), (.02, .36, .74, .98))+rng.uniform(-.012, .012)
        grain = take[max(0, frames(at_)):][:size]
        out[frames(t):][:len(grain)] += grain/(np.sqrt((grain**2).mean())+.0008)*bow[:len(grain)]
    t = time(d)
    level = np.interp(t/length, (0, .12, .22, upright, .62, .8, .93, 1.05), (-16, -12, -8, 0, -2, -7, -10, -20))
    return unit(out[:len(t)])*gain(level)*fade(t, .05, .12)


class Effects:
    def __init__(self):
        n = frames(total)
        self.dry, self.near, self.far = (np.zeros((n, 2), "f4") for _ in range(3))
        self.rng = np.random.default_rng(2027)
        self.log = []
        self.later = None                                   # (t, d): from t on everything comes d seconds later
        self.stem, self.puts = "", []                       # so that a sound can be taken out and another one put in

    def put(self, t, x, db, pan=0., near=.3, far=0., name=None, level=True):
        if self.later and t >= self.later[0]:
            t = t+self.later[1]
        self.puts.append((self.stem, name, t, x, db, pan, near, far, level))
        x = loud(x) if level else x
        put(self.dry, pre+t, x, gain(db), pan)
        put(self.near, pre+t, x, gain(db)*near, .6*np.asarray(pan))
        if far:
            put(self.far, pre+t, x, gain(db)*far, .5*np.asarray(pan))
        if name:
            self.log.append(dict(t=round(float(t), 3), name=name, db=db))

    def finish(self):
        return self.dry+.8*air(self.near, "studio")+.55*air(self.far, "stage")


def pink(rng, length, lo, hi):
    n = frames(length)
    f = np.fft.rfftfreq(n, 1/sr)
    a = np.fft.rfft(rng.normal(size=n))/np.sqrt(np.maximum(f, 20))
    return unit(band(np.fft.irfft(a, n), lo, hi, 2))


# ---------------------------------------------------------------- landing
def endless(x, length, rng, join=1.1):
    """A quiet recording that goes on, from other places of the same take."""
    n, j = frames(length), frames(join)
    out, at_ = np.zeros(n+len(x)), 0
    up = np.sin(np.linspace(0, np.pi/2, j))
    while at_ < n:
        first = int(rng.integers(0, max(1, len(x)//3)))
        piece = x[first:].copy()
        piece[:j] *= up
        piece[-j:] *= up[::-1]
        out[at_:at_+len(piece)] += piece
        at_ += len(piece)-j
    return out[:n]/np.sqrt((out[j:n-j]**2).mean())


def breath(rng, d, inward):
    """Through a small nose, close by. In is brighter and stops, out is lower
    and runs dry."""
    t, u = time(d), time(d)/d
    colours = ((620, .5, 1.), (1300, .4, .5), (2300, .35, .12)) if inward else ((380, .6, 1.), (820, .5, .55), (1500, .45, .12))
    white = np.fft.rfft(rng.normal(size=len(t)))
    f = np.maximum(np.fft.rfftfreq(len(t), 1/sr), 20)
    x = np.fft.irfft(white*sum(g*np.exp(-(np.log2(f/c)/w)**2) for c, w, g in colours), len(t))
    env = np.sin(np.pi*u**.75)**1.6*(1-.25*u) if inward else np.sin(np.pi*u**.5)**1.5
    return unit(x*env)


def cloth(rng, d, top=2400):
    """A sleeve."""
    name, a, b = (("twill", 0., 2.1), ("twill", 0., 2.1), ("ribbon", .2, 2.8))[int(rng.integers(3))]
    rate = float(rng.uniform(.62, .8))
    d_ = min(d*rate, b-a)
    first = a+rng.uniform(0, max(0., b-a-d_))
    x = part(name, first, first+d_, rate, (.12*d_, .4*d_), (180, top))
    return tame(np.column_stack((x, x)), 6.).mean(axis=1)


# Ten bangs of one recording, each with the echo it had in that street: where in
# art/ending/foley/fireworks.flac, and how long.
BANGS = {"clean": (0., 1.0977), "street": (1.1977, 1.7612), "plain": (3.0589, .9952), "wide": (4.1541, 1.4447), "hard": (5.6988, 1.4445),
         "double": (7.2433, 1.3521), "deep": (8.6954, .8346), "crackle": (9.63, 1.655), "sizzle": (11.385, 2.0453), "last": (13.5304, 2.5949)}
CRACK = .005                                                # each begins this long before its crack
# Which one is which burst of the landing. No two are the same.
SKY = ("street", "hard", "sizzle", "clean", "plain", "crackle")


@lru_cache(maxsize=None)
def bang(name):
    a, d = BANGS[name]
    x = read(root/"art/ending/foley/fireworks.flac", 2).astype(float)[frames(a):][:frames(d)]
    x = loud(x)
    # The recorder stood in the open and the crack is over in a moment. Bring the
    # street's own echo closer, and take the point off the crack: it is as loud to
    # the ear, and leaves room for more.
    env = np.sqrt(np.maximum(ndimage.maximum_filter1d(ndimage.uniform_filter1d((x**2).mean(axis=1), frames(.02)), frames(.03)), 0))
    env = ndimage.uniform_filter1d(env, frames(.03))/env.max()
    x = x*np.maximum(env, 10**(-46/20))[:, None]**-.42
    x = np.tanh(loud(x))
    # Late in that echo people cheer in the street, and nobody is in the picture: the
    # recording leaves after half a second, and the built roll goes on without it.
    t = time(len(x)/sr)
    return (x*(fade(t, .001, .12)*(1-ramp(t, .4, .8)))[:, None])[:frames(.8)]


def moment(x):
    """The loudest .4 s, LUFS, as a loudness meter shows them."""
    y = signal.sosfilt(EAR, x, axis=0)
    p = np.concatenate(([0.], np.cumsum((y*y).sum(axis=1))))
    n = min(len(x), frames(.4))
    return -.691+10*np.log10((p[n:]-p[:-n]).max()/frames(.4)+1e-12)


def aloud(x, lufs, peak=.55):
    """As loud as asked, and never above `peak`. What stands out is rounded, so
    the loudness lies in the body of the bang and not in a point nobody hears."""
    x = x/np.abs(x).max()
    lo, hi = .05, 60.
    for _ in range(30):
        k = np.sqrt(lo*hi)
        lo, hi = (k, hi) if moment(peak*np.tanh(k*x)) < lufs else (lo, k)
    return peak*np.tanh(k*x), k


# From the same evening: rockets on their way up. Where in art/ending/foley/sky.flac,
# and how long.
SKYLINE = {"rocket 1": (0., .783), "rocket 3": (.883, 1.64), "rocket 4": (2.623, 1.34)}


@lru_cache(maxsize=None)
def skyline(name):
    a, d = SKYLINE[name]
    return read(root/"art/ending/foley/sky.flac", 2).astype(float)[frames(a):][:frames(d)]


@lru_cache(maxsize=None)
def rocket(name):
    """One whistle out of the crowd of them. Its falling tone is followed and
    lifted out, with the air around it, and the bangs of the others stay behind."""
    x = skyline(name).mean(axis=1)
    f, t, z = signal.stft(x, sr, "hann", 2048, 2048-240)
    a, on = np.abs(z), (f > 2300) & (f < 5400)
    tone = f[on][np.argmax(ndimage.uniform_filter(a[on]/ndimage.uniform_filter1d(a[on], 41, axis=0), (3, 9)), axis=0)]
    tone = ndimage.gaussian_filter1d(ndimage.median_filter(tone, 41, mode="nearest"), 8)
    keeps = sum(g*np.exp(-((f[:, None]-k*tone)/(w*k))**2) for k, g, w in ((1, 1., 130), (2, .8, 150)))
    level = (a*keeps).sum(axis=0)
    calm = ndimage.percentile_filter(level, 35, 61)
    _, y = signal.istft(z*keeps*np.minimum(1, 1.25*calm/np.maximum(level, 1e-9)), sr, "hann", 2048, 2048-240)
    return y[:len(x)]


def sparks(e, t, db, x, turns, name=None):
    """What is left of a star crackles on its way down, softly, ever less: many tiny
    dry pops, each at its own place in the sky. (In the recording there are people
    shouting between them, and nobody is in this picture.)"""
    rng = e.rng
    for later, d, dense, more in turns:
        n = frames(d+.1)
        out = np.zeros((n, 2))
        for long, share, lo, hi in ((.0009, .5, 1500, 8000), (.0022, .35, 900, 5000), (.005, .15, 500, 3000)):
            when = rng.beta(1.5, 2.6, round(dense*d*share))*d   # they swell, and thin out
            loudly = rng.lognormal(0, .7, len(when))*(1-.5*when/d)
            where = rng.uniform(-.8, .8, len(when))
            pops = np.zeros((n, 2))
            for side, g in ((0, np.sqrt(.5-.5*where)), (1, np.sqrt(.5+.5*where))):
                np.add.at(pops[:, side], (when*sr).astype(int), loudly*g)
            grain = band(rng.normal(size=frames(.05)), lo, hi, 1)*np.exp(-time(.05)/long)
            out += signal.fftconvolve(pops, grain[:, None]/np.sqrt((grain**2).sum()), axes=0)[:n]
        out += .12*np.column_stack([pink(rng, d+.1, 900, 5000)[:n] for _ in range(2)])*unit(ndimage.uniform_filter1d(np.abs(out).mean(axis=1), frames(.12)))[:, None]*np.abs(out).max()**.5
        y = window(tame(out, 9.), 3.)
        e.put(t+later, y*fade(time(n/sr), .15, .5*d)[:, None], db+more, .5*x, .12, .25, name=name)
        name = None


# How each one comes and goes: the whistle, how fast, how loud; and its sparks: how
# much later, how many seconds, how many a second, how loud.
RISES = (("rocket 1", .74, -31), ("rocket 3", .68, -33), ("rocket 4", .62, -34.5), ("rocket 4", .7, -34.5), ("rocket 1", .68, -33), ("rocket 3", .6, -32.5))
FALLS = (((.14, 1.9, 190, 2),), ((.12, 2.1, 210, 1),), ((.15, 2.6, 190, 1), (1.2, 2.7, 110, -1)), ((.12, 1.4, 170, 0),), ((.1, 1.7, 190, 0),), ((.12, 2.6, 260, 1), (1.1, 2., 90, -2)))
SPARKS, HISS, OPEN, THUMP = -24, 0, 1.9, .3


def firework(e, f, name, rise, falls, first=False, called=("firework", "a rocket goes up")):
    """A rocket goes up, whistling, and bursts: light and bang are one moment.
    Then its sparks crackle down. Whistle and bang are one recording of one evening,
    the hiss, the crackle and the ground's soft answer are built."""
    x = bang(name)
    far = f.get("outside", False)                           # he hears this one before he has turned round
    x = window(band(x, 120, 12000, 2) if far else x, OPEN)
    x = x*(FRONT+(1-FRONT)*ramp(time(len(x)/sr), CRACK, CRACK+.03))[:, None]     # round, as from high above
    size = 10*np.log10(f["size"])
    thud, _ = players.load(players.july/"Percussion/BDrumNewhit_v7_rr1_Sum.wav")
    low = band(loud(tape(thud[:frames(1.4)].mean(axis=1), .72)), 50, 420, 2)
    n = min(len(x), len(low))
    x[:n] += (0 if far else THUMP)*loud(low[:n])[:, None]                     # first of all it is a thump
    x, _ = aloud(x, FIRST if first else SHOT+.35*size-(1 if far else 0))
    e.put(f["at"]-CRACK, x, 3, .7*f["x"], .06, .3, name=called[0], level=False)   # 3 dB: a panned stereo picture loses them
    if rise:
        take, rate, db = rise
        y = window(tape(rocket(take), rate)[:, None], 1.5 if far else 3.)[:, 0]
        y = y[-frames(f["at"]-f["whistle"]+.01):]
        n = len(y)/sr
        start = f["at"]-.07-n
        side = np.linspace(.2, .5, len(y))*f["x"]
        way = (ramp(time(n), 0, .7*n)**1.3*.92+.08)*fade(time(n), .05, .05)
        e.put(start, y*way, db, side, .05, .4, name=called[1])
        # A thin high whistle is a bird, whoever listens. So it is played slower and
        # deeper than it was, and it burns: it hisses all the way up.
        hiss = window(pink(e.rng, n, 900, 7000)[:, None], 3.)[:, 0][:len(way)]
        e.put(start, hiss*way[:len(hiss)]**1.4, db+HISS, side[:len(hiss)], .05, .3)
        e.put(start-.12, band(loud(tape(thud[:frames(.5)].mean(axis=1), 1.15)), 70, 420, 2)*fade(time(.5/1.15), .002, .25), db-6, .2*f["x"], 0., .5, name="it leaves the ground")
    sparks(e, f["at"], SPARKS+.8*size, f["x"], falls, "sparks")
    d = 3.4
    t = time(d)
    rolls = pink(e.rng, d, 90, ROLL[0])*np.exp(-t/ROLL[1])*ramp(t, .08, .6)
    e.put(f["at"], rolls, -33+.6*size-(2 if first else 12 if far else 4), .3*f["x"], .05, .4)


def window(x, open_=1.):
    """What a closed window leaves of the street: all of the thump, the whistle and
    the crackle softly, and next to nothing above 4 kHz."""
    n = len(x)+4096
    f = np.maximum(np.fft.rfftfreq(n, 1/sr), 1)
    g = 1/np.sqrt(1+(f/(1000*open_))**2)/(1+(f/4000)**6)
    return np.fft.irfft(np.fft.rfft(x, n, axis=0)*g[:, None], n, axis=0)[:len(x)]


# How loud, in LUFS over .4 s: well above the strings, which play on under them. The
# first one he sees is loud, and only the big one at the end is louder. They burst high over the
# city and behind glass: with treble and a hard front a bang is a gun in a room.
FIRST, SHOT = -17.2, -17.6
FRONT, ROLL = .16, (600, 1.1)
EAR = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]])


@contextmanager
def aside(e, seed):
    """Something new, with a stream of its own. The common one stands still."""
    rng, e.rng = e.rng, np.random.default_rng(seed)
    yield e.rng
    e.rng = rng


@contextmanager
def apart(e, seed, n):
    """A stream of its own for what is played inside. The common one goes on by the n
    steps it always did here, so a new length or a new sound changes no noise after it."""
    rng, e.rng = e.rng, np.random.default_rng(seed)
    yield e.rng
    e.rng, old = rng, rng.bit_generator.state
    rng.bit_generator.advance(n)
    rng.bit_generator.state = dict(rng.bit_generator.state, has_uint32=old["has_uint32"], uinteger=old["uinteger"])


def pace(t, top, end):
    """How fast it goes, 0 to 1: from rest at 0, fastest at top, at rest again at end."""
    return np.where(t < top, np.sin(np.pi/2*np.clip(t/top, 0, 1)), np.cos(np.pi/2*np.clip((t-top)/(end-top), 0, 1)))**2


def drag(e, a, fast, b, db, pan, name, knocks=4, pitch=1., pushes=None, near=.4, far=.15, top=4200):
    """A small wooden stool skids over floorboards, as loud as it is fast. Its legs hum
    in the wood and knock at a few of the gaps. An even hum that swells and fades is a
    zipper, and an even crackle is a firework: so it chatters over the boards, or, where
    he pushes more than once, it is loud after each push and light before the next."""
    d, rng = b-a, e.rng
    t = time(d)
    speed = pace(t, fast-a, d)
    slow = lambda n, x: np.interp(t, np.linspace(0, d, n), x)      # noqa: E731
    hum = pitch*(255+105*speed if pushes else 230+20*speed)*(1+(.03 if pushes else .16)*slow(30 if pushes else 60, rng.normal(size=30 if pushes else 60)))
    phase = np.cumsum(hum)/sr
    slips = np.flatnonzero(np.diff(np.floor(phase)) > 0)
    x = np.zeros(len(t))
    x[slips] = rng.uniform(.75, 1, len(slips))
    legs = np.zeros(len(t))
    for f, q, level in ((330, 7, 1.), (590, 9, .8), (1130, 9, .5), (1900, 7, .22)):
        legs += level*unit(signal.lfilter(*signal.iirpeak(f*pitch**.5, q, fs=sr), x))
    if pushes:
        one, two = (max(p-a, 0) for p in pushes)
        load = np.interp(t, (one, one+.05, two-.02, two+.02, two+.12, two+.3, d), (0, 1, .5, .12, 1, .45, .2))*np.minimum(1, speed*3)
        grain = pink(rng, d, 500, 4200)[:len(t)]*(.35+.65*np.abs(unit(ndimage.uniform_filter1d(np.abs(legs), frames(.002)))))
        skid = band((.36*unit(legs)+.17*grain)*load, 240, top)
    else:
        n = int(d/.018)+2
        load = (.5+.5*np.abs(slow(n, rng.normal(size=n))))*speed**.8
        skid = band((.2*unit(legs)+.2*pink(rng, d, 700, 3200)[:len(t)])*load, 240, 5000)
    way = np.cumsum(speed)
    x = mix(d+.2, (0, loud(skid), .3), *((float(np.interp((k+.5)/knocks*way[-1], way, t)), loud(band(wood((3*k) % 7, 1.05-.05*(k % 2), top), 260, top)), 1.05*(1, .7)[k % 2]*(1-.08*k)) for k in range(knocks)))
    u = np.linspace(0, 1, len(x))
    e.put(a, x, db, np.interp(u, (0, .15, 1), (pan[0], pan[0], pan[1])), near, far, name=name)


def whir(rng, top, d):
    """The seat turns on its bearing: a soft rush, louder the faster it turns. No ticks,
    those are a zipper, and no hum: a small one that slides is a cough or a cat."""
    t = time(d)
    return loud(pink(rng, d, 700, 2600)[:len(t)]*pace(t, top, d))


def pat(e, t, db, pan, name):
    """A furry paw, flat on wood. Nothing low in it: a thud here is thunder far away."""
    e.put(t-.004, mix(.3, (0, loud(band(wood(3, .75, 1500), 240, 1500)), .7), (0, loud(part("press", .07, .26, .7, (.004, .1), (240, 1500))), .8)), db, pan, .35, .05, name=name)


def stands(e, h, pan, db):
    """The stool comes to a halt, and his quiff arrives a moment later."""
    x = mix(.3, (0, loud(band(wood(2, .98, 4000), 220, 4000)), 1), (.06, loud(band(wood(5, 1.15, 4200), 260, 4200)), .55))
    e.put(h["end"]-.001, x, db-2, pan, .25, .08, name="the stool stands")
    e.put(h["end"]+.05, breath(e.rng, .26, False), db-10, pan, .2, name="hff")
    # A small seat, and it goes up at the end.
    seat = foley.creaking(e.rng, .24, [(0, 70), (.24, 150)], [(520, 760, 9, 1.), (1080, 1490, 8, .4)])
    e.put(h["sits"], seat*fade(time(.24), .05, .1), db-7, pan, .4, .1, name="he sits")


def slide(e, h, pan, db=-28):
    """To the page. His feet hang free, so his paw does it: it takes the edge of the
    desk and pulls."""
    e.put(h["takes"]-.2, cloth(e.rng, .45), db-9, pan[0], .3, name="sleeve")
    pat(e, h["takes"], db-3, pan[0], "his paw takes the edge")
    drag(e, h["start"], h["fastest"], h["end"], db, pan, "the stool slides", 4, 1.32)
    e.put(h["end"]+.03, cloth(e.rng, .6, 1900), db-9, pan[1], .3, .05, name="his tail follows")
    pat(e, h["home"], db-2, pan[1], "his paw lands on the desk")
    stands(e, h, pan[1], db)


def spin(e, h, pushes, sill, pan, db=-29.4):
    """To the window. He pushes off twice, the stool runs over the floor, and the seat
    turns on a little longer than it runs. Then his paws are on the sill. The strings
    are full here, and only the top of the stool would come through them, as metal: it
    has none."""
    turn = h["turn"]
    e.put(h["start"]-.15, cloth(e.rng, .45), db-9, pan[0], .3, name="sleeve")
    for when, less in zip(pushes, (1, 5), strict=True):
        pat(e, when, db-less, pan[0], "his paw pushes off")
    drag(e, h["start"], h["fastest"], h["end"], db-2, pan, "the stool slides", 4, 1.2, pushes, top=1500)
    x = whir(e.rng, turn["fastest"]-turn["start"], turn["end"]-turn["start"])
    e.put(turn["start"], x, db-13, np.linspace(*pan, len(x)), .3, .05, name="the seat turns")
    e.put(h["fastest"]-.25, cloth(e.rng, .6, 1900), db-9, pan[1], .3, .05, name="his tail follows")
    stands(e, h, pan[1], db)
    for when, side, less in zip(sill, (-.06, .06), (4, 5), strict=True):
        pat(e, when, db-less, pan[1]+side, "his paw on the sill")


def circles(e, rng, a, b, turns, db, ring, pan=.06, name="the dot grows"):
    """First the ring, `ring` seconds, one round line. Then he fills it, round and
    round: a stroke down and across, which is loud, and one back up, which is light."""
    x = stroke(rng, 1.05, ring*.95)
    e.put(a, band(x, 1700, 14000, 2), db+.5, pan+.03*np.sin(np.linspace(0, 2*np.pi, len(x))), .3, .05)
    a_, d = a+ring, b-a-ring
    n = max(2, round(2*(turns-1)))
    for k in range(n):
        u = (k+rng.uniform(-.06, .06)*(k > 0))/n
        long = d/n*rng.uniform(.8, .95)
        x = band(stroke(rng, rng.uniform(.95, 1.15), long), 1700, 14000, 2)
        e.put(a_+d*u, x, db+(0 if k % 2 == 0 else -5)+rng.uniform(-1, 1), pan+(.03 if k % 2 else -.03), .3, .05)
    e.log.append(dict(t=round(float(a), 3), name=name, db=db))


def click(e, t, db, pan=0., rate=1.25, name="click", held=.078):
    """A mouse button: down, and up again, `held` seconds later."""
    down, up = (loud(part("switch", .022, .11, r, (.0008, .03), (350, 9000))) for r in (rate, rate*1.3))
    e.put(t-.002, mix(held+.15, (0, down, 1), (held, up, .45), (0, loud(wood(4, 1.1, 2600)), .25)), db, pan, .3, .06, name=name)


def flip():
    """The lamp's lever goes over: one dry knock, loudest .003 s in. `switch` was recorded
    with two, .03 s apart, and both together are a button. Here is only its second."""
    def one(x, d):
        lead = frames(.003)
        x = np.pad(x, (lead, 0))[int(np.abs(x).argmax()):]
        t = time(len(x)/sr)[:len(x)]
        return loud(x*np.minimum(1, t/.0015)*np.where(t < .003, 1, np.exp(-(t-.003)/d)))
    return mix(.2, (0, one(part("switch", .0535, .115, .8, (.0006, .02), (160, 11000)), .03), .8), (0, one(part("pickup", .099, .16, .8, (.0006, .02), (500, 13000)), .025), 1),
               (0, one(part("bolts", 1.4285, 1.475, 1.1, (.0006, .015), (300, 10000)), .02), .5), (0, one(wood(5, .75, 1200), .025), .3))


def asleep():
    """The old set goes off, .36 s: dry static, ever less and ever darker as the line of
    light falls into a dot. Nothing in it hums or slides down in pitch: alone that is a
    cough, a cat or worse. It comes in over a tenth of a second: ticks right behind the
    lamp's lever make several clicks of its one."""
    d, rng = .36, np.random.default_rng(22)
    t = time(d)
    ticks, u = np.zeros(len(t)), 0.
    while (u := u+rng.exponential(1/(140*max(.05, 1-u/.33)))) < .33:
        x = rng.normal(size=frames(.0009))
        ticks[frames(u):][:len(x)] += x*np.linspace(1, 0, len(x))*rng.uniform(.3, 1)*(1-.6*u/.33)
    f, when, z = signal.stft(pink(rng, d, 500, 12000)[:len(t)], sr, "hann", 512, 448)
    _, x = signal.istft(z/(1+(f[:, None]/(1500+5500*np.exp(-when/.1)))**4), sr, "hann", 512, 448)
    static = np.pad(x, (0, len(t)))[:len(t)]*np.exp(-t/.09)
    return mix(d, (0, loud(band(ticks, 1800, 11000)), .8), (0, loud(static), .45))*np.minimum(1, t/.1)**1.5*fade(t, .003, .08)


def landing(e):
    cues, rng = scene("landing"), e.rng
    end = at["open"]+6
    t = time(end)
    off, down, over, leaf, up, home = cues["lampOff"], cues["page"]["over"]+.7, cues["room"]["overhead"], cues["leaf"], cues["looksUp"], cues["back"]
    digit, dots, keys = cues["digit"], cues["dots"], cues["keys"]
    push, turn = cues["scoot"]
    # The room is there from the moment the news turns out to be a screen: a real
    # room, and far below it the city. As he turns to the window it comes closer.
    room = np.column_stack([endless(band(foley.recording("office"), 45, 5000, 2), end, rng) for _ in range(2)])
    env = np.interp(t, (0, 1.5, 6, off, off+.6, keys, keys+.8, down, end), (0, 0, 1, 1, .8, .8, 1, 1, 0))
    e.put(0, room*env[:, None], -40, 0., .12, level=False, name="the room")
    town = lambda: endless(band(field(181801), 90, 520, 2), end, rng, 2.)      # noqa: E731
    env = np.interp(t, (0, 2, 6, off, turn["end"], turn["end"]+1.8, home, home+1.5, down, end), (0, 0, .75, .75, 1.2, 1.25, 1.2, .8, .7, 0))
    e.put(0, np.column_stack((town(), town()))*env[:, None], -42, .3, .05, .2, level=False, name="wind over the city")
    for when, rate, side, db in ((push["end"]+.9, .62, .6, -41), (leaf["settle"]-.9, .72, .7, -41), (cues["word"]["fading"]-3., .62, .6, -40), (home-.6, .7, .7, -38), (cues["looksDown"]-.4, .6, .5, -41)):
        car = tape(band(foley.recording("ev"), 110, 1500, 2), rate)
        car = car*fade(time(len(car)/sr), 3., 5.)
        e.put(when, car, db+2, side*np.linspace(1, .1, len(car)), .05, .45, name="a car, far below")
    # The lamp hums until he switches it off. Later only the old tube does.
    hum = lambda t: sum(a*np.sin(2*np.pi*f*t+p) for f, a, p in ((60, .5, 0), (120, 1, 1), (180, .5, 2), (240, .35, .4), (360, .15, 1.)))      # noqa: E731
    e.put(0, hum(t)*np.interp(t, (0, 3.5, 7, off-.01, off+.01), (0, 0, 1, 1, 0)), -53, -.1, .2, name="the lamp hums")
    # The pencil on the desk, on every beat, nearer and nearer.
    joint = read(root/"working/december/audio/Clack.wav", 1)
    first, last = cues["wood"][0], cues["wood"][-1]
    for j, when in enumerate(cues["wood"]):
        db = float(np.interp(when, (first, first+.8, last), (-32, -27, -21.5)))+(0 if j % 2 == 0 else -1.4)+rng.normal(0, .5)
        late = rng.normal(0, .003)-.001
        e.put(when+late, wood(j % 7, 1.3+.03*(j*3 % 5), 11000), db-1, .16, .3, .08, name="tap")
        if j < 2:                                               # the train's last joint is still in the first two
            e.put(when+late, band(joint, 250, 5200), db+1-5*j, .1, .3, .25)
    # To the page, and back to the keyboard.
    with apart(e, 25, 52504):
        slide(e, push, (.22, -.16))
    with apart(e, 23, 52392):
        spin(e, turn, cues["pushes"], cues["sill"], (-.16, .22))
    # Last year's leaf goes over, as the first page of the film did.
    page = lambda a, d: part("fibre", a, a+d*.8, .8, (.2*d, .35*d), (200, 3000))      # noqa: E731
    e.put(leaf["takes"]-.05, page(.1, .4), -34, .4, .25, name="his paw takes the corner")
    x = carried(leaf["settle"]-leaf["lift"], (leaf["upright"]-leaf["lift"])/(leaf["settle"]-leaf["lift"]))
    e.put(leaf["lift"], x, -25.5, np.linspace(.42, -.5, len(x)), .3, .1, name="the page turns")
    # It lies down on the left, and he smooths it with a flat paw along the fold.
    e.put(leaf["settle"]-.03, mix(.35, (0, loud(part("press", .07, .26, .62, (.012, .14), (200, 1500))), .6), (0, loud(page(.9, .22)), .5)), -33, -.45, .3, .08, name="the leaf lies")
    a, z = leaf["smooths"]
    x = part("sheet", .12, .12+(z-a)*.8, .8, (.3*(z-a), .45*(z-a)), (260, 2600))
    e.put(a, x, -35, np.linspace(-.4, -.05, len(x)), .35, name="he smooths it")
    # He sets the point down and does not write. He lifts it again.
    point, lifts = cues["paper"][0], cues["lifts"][0]
    e.put(point, mix(.3, (0, loud(wood(3, .8, 3200)), .7), (.01, stroke(rng, .7, .05), .3)), -28, .12, .35, .1, name="point on paper")
    e.put(point+.15, stroke(rng, .55, .16), -40, .12, .3, name="the point rests")
    e.put(lifts, stroke(rng, 1., .06), -37, .12, .3, name="lifts")
    # The right paw lies down on the corner, flat, and holds the pad.
    e.put(cues["paws"]["holds"][0], mix(.3, (0, loud(part("press", .07, .26, .66, (.008, .12), (220, 1300))), .8), (.01, loud(page(1.5, .16)), .3)), -36, .35, .3, .05, name="his paw holds the pad")
    # His arms and paws. While the willow hangs and the word stands nothing moves.
    willow = next(f for f in cues["flashes"] if "hold" in f)
    burning = willow["at"], willow["at"]+willow["hold"]
    big = max(cues["flashes"], key=lambda f: f["size"])["at"]
    lays, (reach, there) = cues["laid"], cues["reach"]             # his arm goes to the lamp without haste
    for when, d, db, side in ((cues["paws"]["right"][0]-.1, .7, -34, .5), (leaf["lift"]+.2, leaf["settle"]-leaf["lift"], -36, .2), (cues["paws"]["left"][0]-.1, 1., -34, .3), (lifts, .6, -37, .2), (lays[0]-.2, .9, -35, -.15),
                              (reach, there-reach, -35, .1), (up-.1, .8, -38, .1), (home, .9, -39, .1), (keys-.5, .5, -39, .1)):
        e.put(when, cloth(rng, d), db+1.5, side, .3, .05, name="sleeve")
    # At the end his paws lie still on the keys, and nothing is heard of him but his
    # breath. The common stream goes on as if he had moved twice more.
    for _ in range(2):
        cloth(rng, 1.4)
    e.put(point-.75, page(.1, .7), -34.5, .15, .25, name="his hand on the page")
    # He breathes. In when he hears something, out when it is over.
    for when, d, inward, db in ((cues["looksOver"]-.1, .7, 1, -37), (point-1., .8, 1, -36), (lifts+.05, .7, 0, -35), (dots[2]+1.25, 1.1, 0, -37), (cues["flashes"][0]["at"]+.15, .9, 1, -34),
                                (off+.1, .6, 1, -36), (burning[0]-.95, .9, 1, -37), (burning[1]+.25, .75, 0, -34), (up-.2, .9, 1, -34), (big-.9, .8, 1, -37), (big+.8, 1.6, 0, -33),
                                (keys-.35, 1.2, 0, -36), (digit["start"]-.5, 1.1, 1, -37), (digit["lands"]+.4, 1.4, 0, -34), (cues["page"]["leave"]+1.3, 1.3, 1, -38), (cues["page"]["over"]+.1, 1.7, 0, -38)):
        e.put(when, breath(rng, d, inward), db+1.5, .1, .2, name="breath")
    for j, when in enumerate(dots):
        x = mix(.5, (0, loud(wood(2+j, 1.5, 9000)), .5), (0, loud(part("press", .07, .26, .9, (.001, .1), (220, 5200))), .7),
                (.045, stroke(rng, .8, .05), .35))
        e.put(when-.001, x, -20.5-.5*j, .06, .35, .15, name="dot")
    for j, (a, b, turns) in enumerate(cues["circles"]):
        circles(e, np.random.default_rng(14+j), a, b, turns, -29.5-.4*j, cues["ring"])
    # The dots have streams of their own too, so here the common one also goes on as it did.
    rng.bit_generator.advance(70); rng.integers(9); rng.random(1)      # noqa: E702
    # He lays the pencil on last year's leaf: paper, and only a little wood under it.
    e.put(lays[1]-.001, mix(.3, (0, loud(band(wood(5, 1.5, 3200), 300, 3200)), .7), (0, loud(part("press", .07, .26, .9, (.003, .1), (260, 3000))), .6), (.055, loud(band(wood(3, 1.8, 3000), 400, 3000)), .22)), -27, -.2, .35, .08, name="pencil down")
    # The lamp's brass lever. His paw meets it, and it goes over. The touch stays under
    # the music: as soon as it can be heard, the lever clicks twice.
    n = frames(.012)
    e.put(cues["press"]["touches"], band(np.random.default_rng(6).normal(size=n), 700, 4500)*np.hanning(n), -62, -.05, .12, name="his paw meets the lever")
    e.put(off-.003, flip(), -21, -.05, .12, name="lamp")
    e.put(off+.012, asleep(), -36, -.12, .3, name="the set falls asleep")
    # The fireworks. Light and bang are one moment.
    seen = next(f for f in cues["flashes"] if f.get("seen"))
    for f, name, rise, falls in zip(cues["flashes"], SKY, RISES, FALLS, strict=True):
        firework(e, f, name, rise, falls, f is seen)
    # He pulls the stool up to the keys, and there it stands.
    (a, b), (takes, _) = cues["pulls"], cues["comes"]["edge"]
    with apart(e, 24, 24795):
        pat(e, takes, -38, .2, "his paw takes the edge again")
        drag(e, a, .55*a+.45*b, b, -35, (.2, .24), "he pulls the stool up", 2, 1.4, near=.1, far=0.)
    foley.creaking(rng, .6, [(0, 9), (.6, 20)], [(240, 170, 7, 1.), (610, 380, 6, .45)])      # only its draws: it doesn't creak any more
    # Bells, far below.
    for k in range(int((keys-.4-up-1.2)/1.6)+1):
        ring = band(field(611469)[frames(.05):frames(3.4)], 120, 2200, 2)
        e.put(up+1.2+1.6*k, ring*fade(time(len(ring)/sr), .01, 1.6), -36-1.1*k, .55, .1, 1., name="bell")
    # His paws come down on the keys, and the old monitor wakes.
    for j, (d, db) in enumerate(((0, 0), (.021, -3), (.047, -2), (.071, -5))):
        key(e, keys+d, j+2, -30+db, (.05, .2, .08, .22)[j], .92, "paws on the keys")
    e.put(keys+.14, part("switch", .022, .16, .62, (.002, .05), (140, 2200)), -34, .1, .4, .1, name="the monitor wakes")
    d = end-6-keys-.15
    t = time(d)
    e.put(keys+.15, hum(t)*np.interp(t, (0, .9, d-2, d), (0, 1, .8, 0)), -46, .1, .3, name="its tube")
    # The last digit rolls over.
    a, b = digit["start"], digit["lands"]
    whirr = part("dial", .1, .1+b-a-.1, 1., (.05, .1), (250, 3200))
    e.put(a, whirr, -33, .1, .25, name="digit rolls")
    e.put(b-.004, mix(.4, (0, loud(part("flap", .05, .3, .62, (.002, .15), (120, 2200))), 1), (0, loud(wood(5, .7, 2400)), .5)), -26, .1, .3, .1, name="digit lands")


# ------------------------------------------------------------------- open
def opening(e):
    o, when_, rng = at["open"], scene("open"), e.rng
    # The third dot is ink now. It bleeds into the paper, finds the veins, and they find the way out.
    d = when_["finds"]-when_["glows"]+.5
    t = time(d)
    wet = band(endless(band(foley.recording("river"), 300, 5000, 2), d, rng, .5), 260, 4200, 2)
    e.put(o+when_["glows"], wet*np.interp(t, (0, when_["melts"], when_["veins"], when_["finds"], d), (0, .5, 1, .7, 0)), -39, .06, .3, .1, name="ink bleeds")
    e.put(o+when_["melts"], foley.droplet(rng, 620, 1.7), -33, .06, .35, .2, name="a drop of ink")
    for k in range(16):                                     # fibre by fibre
        u = (k/15)**.8
        e.put(o+when_["bleeds"]+(when_["finds"]-when_["bleeds"])*u, part("fibre", .1+.05*k, .16+.05*k, 1.5, (.004, .04), (900, 9000)), -45+4*u, float((-1)**k*.5*u), .3, .1, name="ink in the veins" if k == 0 else None)
    ring = field(179354)[frames(11.49):frames(13.6)]
    e.put(o+when_["edge"]-.4, band(tape(ring, .33), 90, 3000, 2)*fade(time(len(tape(ring, .33))/sr), .4, 1.5), -40, .2, .3, .8, name="the edge lights up")
    whoosh = band(field(449990)[:frames(5)], 60, 1500, 2)
    e.put(o+3.5, whoosh*fade(time(len(whoosh)/sr), 1.6, 1.8), -40, np.linspace(-.5, .5, len(whoosh)), .2, .4, name="camera")
    # The line comes off the desk, runs round before our feet, nearest at 4.95, and goes back past the painting.
    t = time(5.2)
    run = band(endless(band(foley.recording("leads"), 300, 6000, 2), 5.2, rng, .4), 300, 5000, 2)
    near = np.interp(t, (0, 1, 2.1, 2.65, 3.2, 4.3, 5.2), (0, .12, .5, 1, .5, .15, 0))
    e.put(o+when_["edge"], run*near, -30, np.interp(t, (0, 1, 2.65, 4.2, 5.2), (0, .5, .1, -.7, -.5)), .25, .3, name="the line runs past us")
    # The camera passes the glass, very near.
    for j, when in enumerate(when_["pass"]+d for d in (.05, .3, .6)):
        w = band(field(449990)[frames(1+.4*j):frames(1.8+.4*j)], 120, 3500, 2)
        w = w*np.exp(-((time(len(w)/sr)-.35)/.16)**2)
        e.put(o+when-.35, w, -40, np.linspace(.1, .9, len(w)), .2, .2, name="glass passes")
    for j, when in enumerate(when_["open"]+.1+.4*k for k in range(6)):
        x = mix(.8, (0, loud(rim(j % 5, 90+(j*5) % 9, .4)), .3), (0, loud(wood(j % 7, .62, 2600)), .7))
        e.put(o+when, x, -40, (-1)**j*.4, .3, .5, name="layer")
    pencil(e, o+when_["pass"]-.5, 2.4, -38, (-.5, .1))                    # behind the painting it waits, then it runs on ahead


def pencil(e, t, length, db, pan=(-.4, .4), name="red line", soft=False):
    """One long stroke. Speed makes the sound. `soft`: a waxy lead, heard from further off."""
    u = time(length)/length
    v = np.interp(u, np.linspace(0, 1, 9), e.rng.uniform(.45, 1, 9))*np.sin(np.pi*np.clip(u, .02, .98))**.5
    src = band(foley.recording("leads"), *((350, 3000) if soft else (600, 12000)), 2)
    path = np.cumsum(.55+.8*v)/sr
    path = .05+path%(len(src)/sr-.2) if path[-1] > len(src)/sr-.2 else .05+path
    x = loud(bend(src, np.clip(path, 0, len(src)/sr-.05)))*v**1.2*fade(time(length), .03, .08)
    e.put(t, x, db, np.interp(u, (0, 1), pan), .25, .1, name=name)


def writing(e, a, b, db, pan=(-.4, .4), name="writing", hurry=0.):
    """Handwriting: short strokes with the rhythm of words. With `hurry` 1 the
    last ones come twice as fast as the first."""
    t = a
    while t < b:
        for _ in range(int(e.rng.integers(3, 7))):
            if t >= b:
                break
            u = (t-a)/(b-a)
            e.put(t, stroke(e.rng, e.rng.uniform(.8, 1.05), e.rng.uniform(.06, .13)), db-4+e.rng.uniform(-3, 1), pan[0]+(pan[1]-pan[0])*u, .25)
            t += e.rng.uniform(.07, .12)/(1+hurry*u)
        t += e.rng.uniform(.08, .16)/(1+hurry*u)
    e.log.append(dict(t=a, to=b, name=name, db=db))


# ------------------------------------------------------------------- snow
def key(e, t, i, db, pan=0., rate=1., name="key"):
    presses = (.155, 1.135, 1.920, 2.240, .980, 3.080, 3.760)
    a = presses[i % len(presses)]
    rate *= 1+.03*np.sin(i*2.7)
    down = loud(part("typing", a-.006, a+.12, rate, (.001, .05), (90, 9000)))
    up = loud(part("typing", a+.004, a+.06, rate*1.22, (.002, .03), (700, 9000)))      # and the key comes back
    e.put(t-.006/rate, mix(.34, (0, down, 1), (0, loud(wood(i % 7, .5, 1100)), .35), (.085+.02*(i % 3), up, .2)), db, pan, .35, .08, level=False, name=name)


def snow(e):
    o, rng, now = at["snow"], e.rng, scene("snow")
    # Two bars more for his second note: the sticks type on.
    with aside(e, 341):
        writing(e, o+now["wished"]["from"], o+now["wished"]["done"]-.1, -33, (-.5, .3), hurry=1.)
        for j, when in enumerate((3.3, 3.86, 4.12, 4.9, 5.3, 6.08, 6.3, 7.02, 7.5, 8.1, 8.34, 9.0)):
            e.put(o+when, mix(.4, (0, loud(wood((2*j+1) % 7, .74+.08*(j % 3), 4200)), 1), (.03, loud(wood((j+5) % 7, 1.2, 5200)), .35)), -27.5, (-.25, .25)[j % 2], .4, .1, name="stick")
    e.later = o+3.2, now["more"]
    writing(e, o+now["note"], o+now["noted"]-.1, -33, (-.5, .3), hurry=1.)
    for j, when in enumerate((.8, 1.24, 1.84, 2.02, 2.76, 3.24, 3.74, 4.04, 4.64)):      # two awkward sticks
        x = mix(.4, (0, loud(wood(j % 7, .72+.08*(j % 3), 4200)), 1), (.03, loud(wood((j+3) % 7, 1.2, 5200)), .35))
        e.put(o+when, x, -27, (-.25, .25)[j % 2], .4, .1, name="stick")
    pencil(e, o+4.4, 1.2, -37, (.2, .3), "circle")
    papers = [("card", .2, 1.02), ("fibre", .36, 1.02), ("leaf", .1, .8), ("sheet", .1, .9), ("file", .1, .8)]
    for j in range(10):
        name, a, b = papers[j % 5]
        e.put(o+6.4+.64*j-.08, part(name, a, b, .9+.04*(j % 4), (.05, .25), (200, 9000)), -35, -.6+.13*j, .35, .1, name="print")
    joints = [("catch", .0, .2), ("bolts", 1.1, 1.3), ("switch", .0, .18), ("dial", .55, .7), ("metal", .0, .2)]
    for j in range(16):
        name, a, b = joints[j % 5]
        x = mix(.35, (0, loud(part(name, a, b, 1.1+.05*(j % 5), (.001, .08), (300, 9000))), .8), (0, loud(wood(j % 7, 1.35, 6500)), .5))
        e.put(o+12.8+.2*j, x, -34, .35*(-1)**j, .35, .1, name="joint")
    for start, db, rate in ((16., -30, 1.12), (22.4, -25, 1.)):
        for j in range(13):
            key(e, o+start+.2*j, j, db+(1.5 if j in (0, 5, 8) else -1 if j in (4, 7) else 0), .05*(-1)**j, rate*(.86 if j in (4, 7) else 1.))
    pencil(e, o+now["draw"], now["drawn"]-now["draw"], -41, (-.3, .3), "his outline")
    # The fur grows from the paws over the whole of him, in one stroke.
    d = now["furred"]-now["paint"]+.3
    u = time(d)/d
    low, high = (endless(band(foley.recording("ribbon"), *eq, 2), d, rng, .5) for eq in ((250, 1100), (900, 3200)))
    e.put(o+now["paint"], (low*(1-.7*u)+high*.6*u)*np.sin(np.pi*u**.8)**1.2, -33.5, np.linspace(.25, -.25, len(u)), .3, .1, name="fur")
    for j, when in enumerate((21.3, 21.4, 21.55)):          # sheets of glass land: wall and desk, keyboard, monitor
        e.put(o+when, mix(.9, (0, loud(rim(j, 86+j, .4)), .3), (0, loud(wood(j, .6, 2400)), .7)), -41, (-.4, .1, .4)[j], .3, .4, name="sheet lands")
    e.put(o+22.05, pink(rng, .5, 400, 3000)*np.sin(np.pi*time(.5)/.5), -46, 0., .2, name="breath")
    enter = mix(.8, (0, loud(part("typing", 3.074, 3.3, .72, (.001, .1), (70, 9000))), 1), (0, loud(wood(1, .55, 2400)), .7))
    e.put(o+25.6-.006, enter, -18, .08, .4, .25, name="enter")
    hush = np.column_stack([pink(rng, 11, 1800, 9000) for _ in range(2)])
    t = time(11)
    e.put(o+26, hush*np.interp(t, (0, 2.8, 6, 11), (0, 1, .8, 0))[:, None], -50, 0., .2, .4, name="snow")
    e.later = None


# ------------------------------------------------------------------- pool
def pool(e):
    o, rng = at["pool"], e.rng
    drops = [(156907, .02, .7), (451126, .02, .8), (166321, .30, .75)]
    now = scene("pool")
    dive, prints, line, out = now["under"], now["prints"], now["line"], now["out"]
    for j, when in enumerate((0., .9, 1.7, 2.5)):
        n, a, b = drops[j % 3]
        e.put(o+when, cut(n, a, b, .7 if j == 0 else 1.+.1*j, (.001, .3), (120, 9000)), -30 if j == 0 else -35, (-.2, .4, -.5, .2)[j], .3, .6, name="ring")
    for j, when in enumerate(prints):
        rise = part("river", 1.+.7*j, 2.3+.7*j, .8, (.2, .7), (150, 7000))
        brass = band(tape(field(179354)[frames(4.84):frames(5.7)], .42+.03*j), 120, 4000, 2)
        x = mix(1.7, (0, loud(rise), .45), (.05, loud(brass*fade(time(len(brass)/sr), .002, .6)), .5), (0, loud(wood(j, .5, 1500)), .5))
        e.put(o+when-.05, x, -35+.4*j, (-.45, -.55, 0.)[j], .3, .5, name="frame rises")
        for k in range(7):
            e.put(o+when+.4+rng.exponential(.5), foley.droplet(rng, rng.uniform(700, 2200), 1.2), -44, (-.45, -.55, 0.)[j]+rng.uniform(-.1, .1), .3, .4)
    pencil(e, o+now["arrow"]-.2, .9, -32, (-.1, -.3), "arrow")
    writing(e, o+now["note"], o+now["noted"], -34, (-.5, .5))
    swell_ = band(field(635918, True)[frames(2):frames(5)], 70, 900, 2)
    e.put(o+dive-1.8, swell_*np.interp(time(len(swell_)/sr), (0, 1.8, 2.2), (0, 1, 0))[:, None], -30, 0., .2, .3, name="water leans")
    # Down through the surface.
    plunge = cut(436792, .0, 1.6, .85, (.004, .8), (90, 5000))
    e.put(o+dive-.02, plunge, -21, 0., .2, .4, name="dive")
    under = field(349884, True)
    bubbles = band(under[frames(2):frames(5.4)], 60, 2600, 2)
    e.put(o+dive+.1, bubbles*np.interp(time(len(bubbles)/sr), (0, .1, 1.2, 3.4), (0, 1, .5, 0))[:, None], -27, 0., .1, name="bubbles")
    bed = np.concatenate([part("current", .1, 5.7, .6, (.8, .8), (30, 700))]*2)
    t = time(line+.2-dive)
    bed = bed[:len(t)]
    e.put(o+dive, bed*np.interp(t[:len(bed)], (0, .5, min(5, line-2.4-dive), line-2-dive, line-.2-dive, line+.2-dive), (0, .7, .6, 1., .5, 0)), -31, 0., .1, name="under water")
    # The small wooden camera on the plan: a ratchet, and its rail.
    for k in range(9):
        e.put(o+now["plan"]+.2+.19*k, wood(k % 7, 1.25+.05*(k % 3), 4200), -37, -.4+.1*k, .4, .2, name="small camera")
    fall = band(field(449990)[frames(.6):frames(2.4)], 50, 1500, 2)
    e.put(o+now["fly"]-.75, fall*fade(time(len(fall)/sr), .7, .5), -30, 0., .2, .2, name="fall")
    for j, when in enumerate((*(beat*q for q in flights()), now["film"])):   # frames past the lens, left and right
        w = band(field(449990)[frames(1+.4*j):frames(1.7+.4*j)], 80, 2400, 2)
        w = w*np.exp(-((time(len(w)/sr)-.3)/.15)**2)
        side = .8*(-1)**j
        e.put(o+when-.3, w, -33+(4 if j == 4 else 0), np.linspace(0, side, len(w)) if j < 4 else 0., .2, .2, name="frame passes")
    rush = band(field(635918, True)[frames(8):frames(10.6)], 60, 2600, 2)
    e.put(o+line-2.1, rush*np.interp(time(len(rush)/sr), (0, .6, 1.4, 1.95, 2.1), (0, .8, 1, .4, 0))[:, None], -26, 0., .1, name="shaft")
    # The waterline, in slow motion: the same splash at a third of its speed.
    slow = cut(389987, .0, 1.1, .36, (.15, 1.2), (40, 1800))
    e.put(o+line, slow, -28, 0., .2, .4, name="the surface, slowly")
    lens = band(field(635918, True)[frames(12):frames(15)], 200, 3200, 2)
    e.put(o+line+.1, lens*np.interp(time(len(lens)/sr), (0, 1.3, 2.4, 2.7), (0, 1, .5, 0))[:, None], -36, 0., .2, .2, name="water runs down the glass")
    for k in range(7):
        e.put(o+line+.9+.22*k+rng.uniform(0, .1), foley.droplet(rng, rng.uniform(300, 700), 1.6), -38, float(rng.uniform(-.5, .5)), .3, .5, name="slow drop")
    # Air. Everything that hung there comes down.
    burst = mix(2.6, (0, loud(cut(389987, .0, 1.8, 1., (.002, .8), (60, 14000))), .8), (.0, loud(cut(436792, .02, 1.9, 1.05, (.001, .9), (90, 15000))), .7))
    e.put(o+out-.03, burst, -22, 0., .3, .4, name="air")
    for k in range(46):
        e.put(o+out+.1+rng.exponential(.45), foley.droplet(rng, rng.uniform(900, 3600), rng.uniform(.8, 1.5)), -36-rng.uniform(0, 7), float(rng.uniform(-.9, .9)), .3, .2)
    lap = band(field(635918, True)[frames(12):frames(18)], 150, 5000, 2)
    e.put(o+out+.8, lap*fade(time(len(lap)/sr), 1.5, 3)[:, None], -43, 0., .2, .3, name="water laps")


# ------------------------------------------------------------------ swirl
def swirl(e):
    o, rng, now = at["swirl"], e.rng, scene("swirl")
    # Evening. The windows come on.
    for k in range(34):
        u = k/33
        x = part("switch", .02, .08, 1.5+.06*(k % 7), (.0005, .02), (700, 10000)) if k % 2 else wood(k % 7, 1.7, 8000)
        e.put(o+now["lamps"]+(now["night"]-now["lamps"])*u**.8+rng.uniform(0, .04), x[:frames(.06)], -44+rng.uniform(-3, 1), float(rng.uniform(-.85, .85)), .3, .2, name="windows come on" if k == 0 else None)
    for k in range(9):                                      # the model draws itself, gold wire by gold wire
        e.put(o+now["model"]+.22*k, part("metal", .02, .4, 1.7+.09*k, (.004, .2), (900, 11000)), -43+.5*k, .35*(-1)**k, .35, .3, name="the model draws itself" if k == 0 else None)
    stream = band(field(449990)[frames(.5):frames(5.2)], 160, 5200, 2)
    e.put(o+now["into"], stream*fade(time(len(stream)/sr), 1.6, 1.4), -36, .5*np.sin(np.linspace(0, 7, len(stream))), .2, .3, name="lights stream into it")
    # Somebody presses pause. Only the room is left, a pencil, and what it writes.
    stop, go = halt()
    d = go-stop+.5
    t = time(d)
    room = np.column_stack([endless(band(foley.recording("office"), 45, 5000, 2), d, rng) for _ in range(2)])
    e.put(stop, room*np.interp(t, (0, .12, d-.5, d), (0, 1, 1, 0))[:, None], -37.5, 0., .12, level=False, name="the room")
    click(e, stop-.055, -18.5, .1, name="pause")
    pencil(e, o+now["circle"][0], now["circle"][1]-now["circle"][0], -28, (-.15, .15), "circle")
    writing(e, o+now["note"][0], o+now["note"][1], -29, (-.35, .35))
    click(e, go-.08, -18.5, .1, 1.32, "play")
    # One stroke, and the model comes down.
    stroke_, broken = now["stroke"], now["broken"]
    pencil(e, o+stroke_-.25, .45, -23, (-.7, .7), "stroke")
    heavy = mix(1.4, (0, loud(part("shut", .02, 1.2, .55, (.001, .7), (40, 3000))), 1), (0, loud(part("metal", .0, 1.2, .5, (.001, .7), (100, 5000))), .5))
    e.put(o+stroke_, heavy, -23.5, 0., .3, .5, name="through the model")
    for j in range(22):
        e.put(o+stroke_+.3+(broken-stroke_-.6)*(j/22)**.8+rng.uniform(0, .05), part("metal", .0, .4, rng.uniform(.9, 1.9), (.001, .2), (400, 9000)), -33-rng.uniform(0, 6), float(rng.uniform(-.7, .7)), .3, .4)
    e.log.append(dict(t=o+stroke_+.3, to=o+broken-.3, name="gold falls", db=-33))
    # Dark. One window. Ten. A hundred. All of them.
    lamp = lambda k: mix(.25, (0, loud(part("switch", .0, .19, .8+.05*(k % 5), (.001, .06), (120, 7000))), 1), (0, loud(wood(k % 7, .7, 2500)), .4))      # noqa: E731
    e.put(o+now["one"], lamp(0), -25, 0., .35, .4, name="one window")
    for k in range(10):
        e.put(o+now["ten"]+.08*k, lamp(k), -31, -.8+1.6*k/9, .35, .3, name="ten windows" if k == 0 else None)
    t, k = now["hundred"], 0
    while t < now["whirl"]:
        x = part("switch", .02, .07, 1.7+.05*(k % 7), (.0005, .02), (900, 12000)) if k % 3 else wood(k % 7, 1.8, 9000)
        e.put(o+t, x[:frames(.05)], -40-rng.uniform(0, 5), float(rng.uniform(-.9, .9)), .3, .15, name="a hundred, a thousand" if k == 0 else None)
        t += rng.exponential(np.interp(t, (now["hundred"], now["whirl"]), (.022, .006)))
        k += 1
    lift = band(field(449990)[frames(.5):frames(5.5)], 60, 4000, 2)
    e.put(o+now["whirl"]-.6, lift*fade(time(len(lift)/sr), .7, 2.6), -28.5, .7*np.sin(np.linspace(0, 9, len(lift))), .2, .4, name="all windows leave their walls")
    # After his note it turns three times as fast: two more gusts, and shorter.
    for k, (when, db) in enumerate(((now["quicker"][0]-.4, -30.5), (now["quicker"][1]-.3, -32))):
        gust = tape(band(field(449990)[frames(.6+.8*k):frames(4.6+.8*k)], 80, 4200, 2), 1.35)
        e.put(o+when, gust*fade(time(len(gust)/sr), .6, 1.6)[:len(gust)], db, .8*np.sin(np.linspace(k, 13+k, len(gust))), .2, .4, name="it turns faster" if k == 0 else None)
    # The whirl becomes water. It turns on over the join, and comes to rest in `pool`.
    calm = lasts["swirl"]-now["green"]+scene("pool")["calm"]+1.4
    d = calm+3.
    t = time(d)
    water = np.column_stack([endless(band(field(635918, True)[:, c], 110, 5200, 2), d, rng, 1.) for c in (0, 1)])
    turns = 1+.45*np.sin(2*np.pi*np.cumsum(np.interp(t, (0, 3, d-2, d), (.35, .5, .3, .12)))/sr)
    e.put(o+now["green"]-3, water*(np.interp(t, (0, 3, 5, calm, d), (0, .8, 1, .45, 0))*turns)[:, None], -30.5, 0., .2, .3, name="the whirl is water")


def music(e):
    o = at["music"]
    writing(e, o+.2, o+2.9, -34, (-.4, .4))


# ------------------------------------------------------------------ films
def films(e):
    o, rng, now = at["films"], e.rng, scene("films")
    deep = cut(789889, .0, 2.4, .45, (.02, 1.4), (35, 700))
    e.put(o+now["whale"]["dive"]-.05, deep, -26, .2, .1, .6, name="the whale goes into the floor")
    for j in range(3):                                      # three leaves of glass unfold, very light
        e.put(o+now["windows"][0]+.1+.36*j, mix(.5, (0, loud(rim(j, 93+2*j, .3)), .5), (0, loud(part("switch", .022, .1, 1.7, (.0008, .03), (900, 9000))), .5)), -41, (-.5, .5, 0)[j], .3, .2, name="a leaf of glass")
    for j, when in enumerate(now["folds"][0]+.2+.4*k for k in range(4)):
        a, b, peak = foley.FOLDS[j % 4]
        x = mix(.75, (0, loud(part("crease", a, b, 1., (.012, .08))), 1), (peak-a, loud(part("press", .07, .28, .78, (.002, .12), (90, 5200))), .4))
        e.put(o+when-(peak-a), x, -24+.5*j, (-.2, .2, -.3, .1)[j], .42, .1, name="fold")
    writing(e, o+now["write"][0], o+now["write"][1], -33, (-.3, .3))
    pop = lambda k, rate: mix(.6, (0, loud(part("crease", *foley.FOLDS[k % 4][:2], rate, (.004, .08))), .8), (.12, loud(wood(k % 7, .8, 4500)), .5))   # noqa: E731
    e.put(o+now["hill"]-.2, part("crease", 6.60, 7.2, .62, (.12, .3), (150, 5200)), -31, -.1, .4, .1, name="hill")
    e.put(o+now["house"], mix(.6, (0, loud(wood(1, .62, 4200)), 1), (0, loud(part("lid", .09, .34, .85, (.002, .12), (90, 2600))), .5)), -23, -.03, .45, .1, name="house")
    for j, (when, name) in enumerate(((now["road"][0], "road"), (now["school"], "school"), (now["shop"], "bakery"), *((t, "cottage") for t in now["row"][:4]), (now["tree"][0], "tree"))):
        e.put(o+when-.02, pop(j, 1.+.06*(j % 4)), -28, (-.6, .4, -.4, .2, .35, .5, .65, .1)[j], .4, .1, name=name)
    e.put(o+now["light"], part("switch", .022, .16, .9, (.001, .05), (200, 6000)), -34, -.05, .4, .1, name="light in the house")
    e.put(o+now["bridge"]-.02, pop(3, .82), -28, -.25, .4, .1, name="bridge")
    # The hand, as in `swirl` but softer: it holds the playhead up to the bridge,
    # picks the whale's song, then Fold, the slider, and Set.
    harp, song = (c["from"] for c in now["cuts"][3:5])
    for when, long, side, name in ((harp-.62, .62, -.05, "takes the playhead"), (song, .078, -.3, "picks the song"), (now["fold"]["lift"]-.42, .078, .1, "picks Fold"),
                                   (now["fold"]["back"], now["fold"]["stands"]-now["fold"]["back"], .1, "takes the slider"), (now["scene"]["from"]-.12, .078, .15, "picks Set")):
        click(e, o+when, -27, side, name=name, held=long)
    # The house comes off its hill, lies flat, is folded up again and stands.
    fold = now["fold"]
    e.put(o+fold["lift"]-.04, part("lid", .09, .34, 1.25, (.01, .12), (160, 4200)), -30, 0., .4, .1, name="the house comes off")
    for j in range(3):
        c, d, _ = foley.FOLDS[(j*2) % 4]
        e.put(o+fold["lift"]+.2+.22*j, part("crease", c, d, .9+.1*j, (.01, .1), (200, 9000)), -30-.5*j, (-.15, .15, 0)[j], .4, .1, name="it unfolds")
    e.put(o+fold["flat"], mix(.5, (0, loud(part("press", .07, .28, .8, (.002, .12), (90, 4200))), 1), (0, loud(wood(2, .7, 2200)), .3)), -27, 0., .4, .1, name="flat")
    for j in range(5):
        c, d, peak = foley.FOLDS[j % 4]
        when = fold["back"]+(fold["stands"]-fold["back"])*j/4
        e.put(o+when-(peak-c), mix(.6, (0, loud(part("crease", c, d, 1.05+.04*j, (.012, .08))), 1), (peak-c, loud(wood(j, .9, 4500)), .35)), -27+.4*j, (.2, -.2, .15, -.1, 0)[j], .42, .1, name="a wall")
    e.put(o+fold["down"], mix(.6, (0, loud(wood(1, .62, 4200)), 1), (0, loud(part("lid", .09, .34, .85, (.002, .12), (90, 2600))), .5)), -25, 0., .45, .1, name="the house stands again")
    # The paper stage and its little camera.
    shot = now["scene"]
    for d in (0, .03, .055):
        e.put(o+shot["set"]+d, wood(int(d*100) % 7, 1.15+4*d, 5200), -29-60*d, .1-3*d, .45, .1, name="the camera is set down" if d == 0 else None)
    for j, when in enumerate(shot["moves"]):
        for k in range(8):                                  # a ratchet, and its rail
            u = .5-.5*np.cos(np.pi*(k+.5)/8)
            e.put(o+when+shot["takes"]*u, wood((k+j) % 7, 1.3+.05*(k % 3), 4600), -36.5, (-.3+.3*j)+.03*k, .42, .12, name=f"camera move {j+1}" if k == 0 else None)
    through = band(field(449990)[frames(.6):frames(2.6)], 60, 1800, 2)
    e.put(o+shot["become"][0]+.1, through*fade(time(len(through)/sr), .9, .7), -35, 0., .2, .2, name="into its lens")
    grow = foley.creaking(rng, 1.2, [(0, 18), (1, 60)], [(420, 260, 6, 1.), (1100, 700, 5, .5)])
    e.put(o+now["tree"][0], grow*fade(time(1.2), .1, .3), -41, .1, .4, .1, name="tree grows")
    for k in range(9):
        e.put(o+now["moon"][0]+.13*k, part("spring", .2, .26, 2.2+.1*(k % 3), (.001, .03), (900, 9000)), -46, .25, .3)
    # Close to the pencils inside the hill.
    for w in range(5):
        writing(e, o+now["street"]+.1*w, o+now["inside"][1]-.1, -43+2*(w == 0), (-.7+.35*w, -.5+.35*w), "handwriting inside the hill")
    for j, when in enumerate(now["lines"]):                 # the two lines we can read
        writing(e, o+when, o+when+.75, -37, (-.25+.1*j, .2+.1*j), "a line inside the hill")
    e.put(o+now["window"]+.2, part("switch", .022, .16, .72, (.001, .05), (180, 5200)), -34, -.05, .4, .1, name="window")


# ------------------------------------------------------------------- lamp
def lamp(e):
    """Only sounds the film already has. Every group is a stem of its own."""
    with aside(e, 2612) as rng:
        lamp_(e, rng)


def lamp_(e, rng):
    o, now = at["lamp"], scene("lamp")

    def group(name):
        e.stem = "lamp-"+name
    group("writing")
    notes = [now[f"ask{k}"] for k in range(1, 8)]
    for a, z, _ in notes:
        writing(e, o+a, o+z, -32.5 if a < now["click"] else -35.5, (-.2, .4))
    # Leaves of glass swing open.
    group("leaves")
    for j, when in enumerate((.5, now["figure"], now["painting"], now["film"])):
        e.put(o+when, mix(.6, (0, loud(rim(j, 91+2*j, .35)), .5), (0, loud(part("switch", .022, .1, 1.6, (.0008, .03), (900, 9000))), .5)), -38, (-.3, -.1, .1, .3)[j], .35, .2, name="a leaf of glass")
        swing = band(field(449990)[frames(.6+.3*j):frames(1.9+.3*j)], 200, 3200, 2)
        e.put(o+when, swing*fade(time(len(swing)/sr), .5, .6), -41, np.linspace(-.3, .4, len(swing)), .25, .2)
    for k in range(14):                                     # the study: one picture, and the next
        e.put(o+now["study"]+.4*k, part("card", .3+.03*k, .4+.03*k, 1.4, (.001, .05), (600, 8000)), -39+(k % 2), -.2, .35, .1, name="the next single picture" if k == 0 else None)
    for k in range(6):
        e.put(o+8.2+.13*k, part("metal", .02, .3, 1.8+.1*k, (.004, .15), (1200, 11000)), -45, -.3+.12*k, .35, .3, name="a gold thread" if k == 0 else None)
    # In the painting he pushes the lever the wrong way. It only creaks: the click is still to come.
    for when in (15.4, 18.1):
        e.put(o+when, foley.creaking(rng, 1.2, [(0, 22), (1.2, 55)], [(760, 900, 8, 1.), (1650, 1900, 8, .5)])*fade(time(1.2), .1, .4), -42, .1, .35, .1, name="he pushes the lever")
    away = band(field(449990)[frames(.4):frames(3.)], 70, 2600, 2)
    t = time(len(away)/sr)
    e.put(o+now["click"]-len(away)/sr, away*(t/t[-1])[:, None]**2 if away.ndim == 2 else away*(t/t[-1])**2, -33, 0., .2, .2, name="back, faster and faster")
    # The switch. One lever, one click, and four lamps are out.
    group("click")
    e.put(o+now["click"]-.003, flip(), -18, -.02, .2, .3, name="the lamps go out")
    group("sheets")
    ahead = band(field(449990)[frames(1.):frames(2.6)], 300, 4500, 2)
    e.put(o+now["sets"], ahead*fade(time(len(ahead)/sr), .5, .7), -41, np.linspace(-.5, .3, len(ahead)), .2, .3, name="a small light flies ahead")
    for k, when in enumerate(now["rows"]):
        for j in range(3):
            e.put(o+when+now["row"]*(j+.3)/3-.02, part(("sheet", "leaf", "fibre")[(j+k) % 3], .1+.1*k, .42+.1*k, .9+.05*j, (.03, .15), (260, 5000)), -36.5, -.5+.5*j, .35, .12, name="light on a sheet")
    a, z = now["circle"]
    group("circle")
    pencil(e, o+a, z-a, -38, (-.2, .2), "the red circle", soft=True)
    pencil(e, o+36.85, .65, -45, (.2, -.1), "the circle is rubbed out", soft=True)
    group("page")
    a = now["page"][0]
    down = band(field(449990)[frames(.6):frames(3.2)], 70, 1800, 2)
    e.put(o+a-.2, down*fade(time(len(down)/sr), 1.3, 1.1), -41, 0., .2, .2, name="down to the page")
    x = part("fibre", .1, 1.4, .8, (.6, .6), (200, 1800))
    e.put(o+a+.3, x, -42, 0., .3, .1, name="the piece becomes the page")
    for k, (a, z) in enumerate((now["up"], now["down"])):   # the light on its bow
        d = z-a+.4
        t = time(d)
        arm = band(endless(band(foley.recording("ribbon"), 700, 5000, 2), d, rng, .4), 700, 5000, 2)
        e.put(o+a-.2, arm[:len(t)]*np.sin(np.pi*t/d)**1.5, -43, np.linspace(-.2, .3, len(t))*(-1)**k, .3, .2, name=("the light climbs", "the light sinks")[k])
    a, z = now["goes"]
    leaves = band(field(449990)[frames(1.):frames(3.)], 250, 3800, 2)
    e.put(o+a-.2, leaves*fade(time(len(leaves)/sr), .8, .9), -37, np.linspace(0, .7, len(leaves)), .2, .4, name="the light leaves through the window")
    # The hall in the dark, with the city far below, until the bang.
    group("night")
    d = now["window"]-a+3
    t = time(d)
    hush = np.column_stack([endless(band(field(181801), 90, 520, 2), d, rng, 2.) for _ in range(2)])
    e.put(o+a, hush[:len(t)]*np.interp(t, (0, 2, d-3, d), (0, 1, .8, 0))[:, None], -42, .3, .05, .2, level=False, name="wind over the city")
    # The closing's own gold rocket, with its whistle and its sparks.
    group("firework")
    j, f = next((j, f) for j, f in enumerate(scene("landing")["flashes"]) if "hold" in f)
    f = dict(f, at=o+now["burst"], whistle=o+now["rocket"])
    firework(e, f, SKY[j], RISES[j], FALLS[j], False, ("the firework", "the rocket"))
    group("window")
    e.put(o+now["window"]+.7, breath(rng, .9, True), -37, -.1, .2, name="breath")
    group("line")
    pencil(e, o+now["leaves"], 1.5, -36, (-.5, .1), "red line")
    for k in range(12):
        e.put(o+now["leaves"]+.1*k, part("metal", .02, .25, 1.9+.07*(k % 5), (.002, .12), (1200, 11000)), -45-.3*k, .6-.08*k, .3, .3, name="gold sparks fly ahead" if k == 0 else None)


# ------------------------------------------------------------------- year
def year(e):
    o, rng = at["year"], e.rng
    cue = scene("year")
    # Every cover gets its own small click as its street comes on.
    days = [sum(d.startswith(f"{m:02d}") for d in covers()) for m in range(1, 13)]
    for m, n in enumerate(days):
        for d in range(n):
            t = cue["light"]+cue["lightStep"]*m+.42*d/n
            x = part("switch", .02, .07, 1.7+.05*(d % 7), (.0005, .02), (900, 12000)) if d % 3 else wood(d % 7, 1.8, 9000)
            e.put(o+t, x[:frames(.05)], -46+2*(d == 0)*3, float(np.clip(.8*np.sin(m*np.pi/6)+.25*(d/n-.5), -.95, .95)), .3, .1)
    e.log.append(dict(t=o+cue["light"], to=o+cue["light"]+2.7, name="all covers light up", db=-46))
    for k in range(6):
        e.put(o+cue["near"]+cue["beat"]*k, mix(.3, (0, loud(part("switch", .02, .17, 1.05+.06*k, (.001, .05), (300, 8000))), 1)), -35, .5*(-1)**k, .35, .1, name="cover lights up")
    for j in range(44):                                     # where a light passes, the windows beside it turn over
        e.put(o+cue["run"]+cue["runs"]*(j+rng.uniform(0, .8))/44, part("card", .3+.012*j, .37+.012*j, 1.9, (.002, .03), (1500, 9000)), -49, float(rng.uniform(-.8, .8)), .3, .2)
    e.log.append(dict(t=o+cue["run"], to=o+cue["run"]+cue["runs"], name="windows turn over where a light passes", db=-49))
    # Eight days. The line passes, and what the film was longer by that day stacks up.
    for k, when in enumerate(cue["days"]):
        x = .75*(-1)**k*(1-k/9)
        pencil(e, o+when-.3, .5, -36+.5*k, (x-.3, x+.2), "the line passes a day")
        e.put(o+when, mix(.6, (0, loud(wood(k % 7, .5, 1800)), 1), (0, loud(part("press", .07, .28, .7, (.002, .12), (70, 2600))), .6)), -31+.6*k, x, .35, .25, name=f"day {k+1}")
        for j in range(5+k):
            u = (j+1)/(5+k)
            e.put(o+when+cue["day"]*.92*u**.85, mix(.12, (0, loud(part("card", .3+.01*j, .38+.01*j, 1.3+.7*u, (.001, .03), (700, 10000))), 1), (0, loud(wood((j+k) % 7, 1.+.6*u, 6000)), .5)), -39+.5*k, x+.1*u, .3, .15)
    q, k = cue["lift"], 0
    while q < cue["full"]+.3:                                         # the first windows leave, one, two, many
        x = part("switch", .02, .12, 1.3+.09*(k % 6), (.0005, .04), (500, 9000)) if k % 2 else wood(k % 7, 1.5, 7000)
        e.put(o+q, x, -31-min(8, .35*k), float(.8*np.sin(k*2.1)), .35, .25, name="a window leaves" if k < 6 else None)
        q += max(.022, .21*.86**k)
        k += 1
    turn = band(field(449990)[frames(.3):frames(5.8)], 140, 3500, 2)
    e.put(o+cue["lift"]+.1, turn*fade(time(len(turn)/sr), 1.1, 2.6), -32, .7*np.sin(np.linspace(0, 10, len(turn))), .2, .4, name="the windows leave")


def names(e):
    pass


def dawn(e):
    o, rng = at["dawn"], e.rng
    cues = scene("dawn")
    # The same room, with snow outside: the city has gone quiet.
    d = lasts["dawn"]+2
    t = time(d)
    env = np.interp(t, (0, 3, d-2, d), (0, 1, 1, .6))[:, None]
    room = np.column_stack([endless(band(foley.recording("office"), 45, 4000, 2), d, rng) for _ in range(2)])
    e.put(o-2, room*env, -42, 0., .12, level=False, name="the room")
    hush = np.column_stack([endless(band(field(181801), 260, 900, 2), d, rng, 2.) for _ in range(2)])
    e.put(o-2, hush*env, -52, 0., .1, .2, level=False, name="snow outside")
    # The red line comes home. It is the third dot again.
    e.put(o+1.6, mix(.3, (0, loud(wood(4, .74, 2600)), .6), (.02, stroke(rng, .8, .05), .4)), -34, .06, .3, .15, name="the line is a dot again")
    for when, out, d in ((1.1, 2.85, 2.1), (5.2, 6.4, 1.5)):       # he sleeps. From the first dot on the phrase is alone
        e.put(o+when, breath(rng, 1.5, True), -40, .12, .2, name="breath asleep")
        e.put(o+out, band(breath(rng, d, False), 250, 3000, 2), -40, .12, .2, name="breath asleep")
    wakes = cues["wakes"]
    e.put(o+wakes, part("switch", .022, .16, .8, (.001, .05), (180, 5200)), -31, -.15, .4, .1, name="the monitor wakes")
    t = time(3.4)
    warm = sum(a*np.sin(2*np.pi*float(hz(n))*t) for n, a in ((50, .5), (57, .6), (62, 1), (69, .5), (74, .2)))*ramp(t, 0, .25)*np.exp(-t/.9)
    e.put(o+wakes+.02, warm, -35, -.15, .5, .5, name="the monitor wakes")


SCENES = (landing, opening, snow, pool, swirl, music, films, lamp, year, names, dawn)


def perform():
    e = Effects()
    for scene in SCENES:
        e.stem = scene.__name__
        scene(e)
        print("effects", scene.__name__, flush=True)
    return e, sorted(e.log, key=lambda r: r["t"])


def stems(e):
    """The same sounds once more, each scene by itself, and in `lamp` each group. They
    add up to the whole. Gives a name, the sample it begins at, and the sound."""
    for name in dict.fromkeys(p[0] for p in e.puts):
        mine = [p for p in e.puts if p[0] == name]
        a = max(0, frames(pre+min(float(p[2]) for p in mine))-1)
        z = min(frames(total), max(frames(pre+float(p[2]))+len(p[3]) for p in mine)+frames(8))
        one = Effects.__new__(Effects)
        one.dry, one.near, one.far = (np.zeros((z-a, 2), "f4") for _ in range(3))
        one.log, one.later, one.stem, one.puts = [], None, name, []
        for _, _, t, x, db, pan, near, far, level in mine:
            one.put(t-a/sr, x, db, pan, near, far, level=level)
        yield name, a, one.finish()
