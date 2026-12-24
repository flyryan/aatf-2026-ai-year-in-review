"""What the room, the paper, the water and the glass do. Seconds on the ending's
clock. The fireworks are a recording of their own, art/ending/foley. Every
other one is in the film already, and credited.
"""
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


class Effects:
    def __init__(self):
        n = frames(total)
        self.dry, self.near, self.far = (np.zeros((n, 2), "f4") for _ in range(3))
        self.rng = np.random.default_rng(2027)
        self.log = []

    def put(self, t, x, db, pan=0., near=.3, far=0., name=None, level=True):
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
SKY = ("street", "hard", "sizzle", "clean", "plain", "crackle", "last")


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
    return x*fade(time(len(x)/sr), .001, .12)[:, None]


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


# From the same evening: rockets on their way up, falling sparks, and the people
# down in the street. Where in art/ending/foley/sky.flac, and how long.
SKYLINE = {"rocket 1": (0., .783), "rocket 2": (.883, 1.07), "rocket 3": (2.053, 1.64), "rocket 4": (3.793, 1.34),
           "sparks 1": (5.233, 1.995), "sparks 2": (7.328, 1.595), "people": (9.023, 8.54)}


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


def sparks(e, t, db, x, turns, name=None, top=11000):
    """What is left of a star crackles on its way down: bright, dry, ever less."""
    for later, take, rate, more in turns:
        y = band(tape(skyline(take), rate), 2200, top, 2)
        more_ = frames(.137)                                # twice, so that it is rain and not single stones
        y = np.concatenate((y, np.zeros((more_, 2))))+.8*np.concatenate((np.zeros((more_, 2)), y[:, ::-1]))
        y = tame(y, 8.)
        n = len(y)/sr
        e.put(t+later, y*fade(time(n), .12, .55*n)[:, None], db+more, .5*x, .12, .2, name=name)
        name = None


# How each one comes and goes: the whistle, how fast, how loud; and its sparks.
RISES = (("rocket 4", .9, -34), ("rocket 2", .84, -25.5), ("rocket 4", 1., -26.5), ("rocket 1", .8, -29), ("rocket 2", 1.1, -27.5), ("rocket 3", .93, -24), ("rocket 4", 1.15, -30))
FALLS = (((.16, "sparks 2", 1.05, -5),), ((.10, "sparks 2", 1., 0),), ((.12, "sparks 1", .8, 3), (1.35, "sparks 2", .72, 2)), ((.12, "sparks 2", 1.15, -1),), ((.1, "sparks 2", .88, 0),),
         ((.12, "sparks 1", .95, 3), (1.1, "sparks 2", .85, 1)), ((.15, "sparks 2", 1.25, -3),))
SPARKS = -25


def firework(e, f, name, rise, falls, first=False):
    """A rocket goes up, whistling, and bursts: light and bang are one moment.
    Then its sparks crackle down. All of it is one recording of one evening, only
    the ground's soft answer is built."""
    x = bang(name)
    far = f.get("outside", False)                           # he hears this one before he has turned round
    x = band(x, 60, .55*AIR, 1) if far else band(x, 45, AIR, 1)
    x = x*(FRONT+(1-FRONT)*ramp(time(len(x)/sr), CRACK, CRACK+.022))[:, None]     # round, as from high above
    size = 10*np.log10(f["size"])
    x, _ = aloud(x, FIRST if first else SHOT+.6*size-(1 if far else 0))
    e.put(f["at"]-CRACK, x, 3, .5*f["x"], .06, .3, name="firework", level=False)   # 3 dB: a panned stereo picture loses them
    if rise:
        take, rate, db = rise
        y = tape(rocket(take), rate)
        y = band(y, 200, 3300, 2) if far else y
        n = len(y)/sr
        start = f["at"]-.07-n
        side = np.linspace(.2, .5, len(y))*f["x"]
        e.put(start, y*(ramp(time(n), 0, .7*n)**1.3*.92+.08)*fade(time(n), .05, .05), db, side, .05, .4, name="a rocket goes up")
        thump, _ = players.load(players.july/"Percussion/BDrumNewhit_v7_rr1_Sum.wav")
        e.put(start-.12, band(loud(tape(thump[:frames(.5)].mean(axis=1), 1.15)), 70, 420, 2)*fade(time(.5/1.15), .002, .25), db-6, .2*f["x"], 0., .5, name="it leaves the ground")
    sparks(e, f["at"], SPARKS+.8*size, f["x"], falls, "sparks", 4200 if far else 11000)
    d = 3.4
    t = time(d)
    thud, _ = players.load(players.july/"Percussion/BDrumNewhit_v7_rr1_Sum.wav")
    low = band(loud(tape(thud[:frames(1.4)].mean(axis=1), .58)), 38, 210, 2)
    rolls = pink(e.rng, d, 90, ROLL[0])*np.exp(-t/ROLL[1])*ramp(t, .08, .6)
    e.put(f["at"], mix(d, (0, loud(low), .9), (0, loud(rolls), ROLL[2])), -14+size-(3 if first else 6), .3*f["x"], .05, .4)


# How loud, in LUFS over .4 s: well above the music, and part of the same evening.
# The first one he sees is the loudest thing in the landing.
FIRST, SHOT = -12.4, -14.8
CHEER = -27
# They burst high over the city and behind glass. With all its treble and its hard
# front the bang is a gun in a room; round and soft above, it is a firework.
AIR, FRONT, ROLL = 2600, .3, (600, 1.1, .3)
EAR = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]])


def hop(e, h, k, near=1.):
    """He moves with his stool: four wooden legs leave the floor, and land again
    with him on them."""
    rng, a, b = e.rng, h["start"], h["end"]
    db = -24.5+20*np.log10(near)
    scrape = foley.creaking(rng, .17, [(0, 95), (.17, 150)], [(310, 390, 5, 1.), (930, 1180, 5, .5), (2100, 2400, 4, .2)])
    e.put(a-.02, scrape*fade(time(.17), .03, .08), db-9, -.12, .35, .15, name="the stool lifts")
    e.put(a-.05, cloth(rng, .5), db-11, 0., .3, name="sleeve")
    legs = mix(.45, *((d, loud(wood((k*4+j) % 7, .46+.05*j, 1900)), (1, .7, .55, .4)[j]) for j, d in enumerate((0, .013, .024, .041))),
               (0, loud(part("desk", 0., .4, .74, (.001, .2), (45, 900))), .8))
    e.put(b-.001, legs, db, -.1, .4, .2, name="the stool lands")
    slide = foley.creaking(rng, .11, [(0, 170), (.11, 70)], [(350, 300, 5, 1.), (1050, 900, 5, .4)])
    e.put(b+.035, slide*fade(time(.11), .005, .07), db-10, -.1, .35, .1)
    e.put(b+.02, breath(rng, .32, False), db-15, .05, .2, name="hff")
    if "sits" in h:
        creak = foley.creaking(rng, .5, [(0, 22), (.5, 9)], [(250, 170, 7, 1.), (640, 380, 6, .45)])
        e.put(h["sits"]-.25, creak*fade(time(.5), .1, .25), db-15, -.1, .4, .1, name="the stool")


def circles(e, a, b, turns, db, pan=.06, name="the dot grows"):
    """The pencil goes round and round on one place: a stroke down and across,
    which is loud, and one back up, which is light."""
    d, n = b-a, round(2*turns)
    for k in range(n):
        u = (k+e.rng.uniform(-.06, .06)*(k > 0))/n
        long = d/n*e.rng.uniform(.8, .95)
        x = band(stroke(e.rng, e.rng.uniform(.95, 1.15), long), 1700, 14000, 2)
        e.put(a+d*u, x, db+(0 if k % 2 == 0 else -5)+e.rng.uniform(-1, 1), pan+(.03 if k % 2 else -.03), .3, .05)
    e.log.append(dict(t=round(float(a), 3), name=name, db=db))


def click(e, t, db, pan=0., rate=1.25, name="click", held=.078):
    """A mouse button: down, and up again, `held` seconds later."""
    down, up = (loud(part("switch", .022, .11, r, (.0008, .03), (350, 9000))) for r in (rate, rate*1.3))
    e.put(t-.002, mix(held+.15, (0, down, 1), (held, up, .45), (0, loud(wood(4, 1.1, 2600)), .25)), db, pan, .3, .06, name=name)


def landing(e):
    cues, rng = scene("landing"), e.rng
    end = at["open"]+6
    t = time(end)
    off, on, down = cues["lampOff"], cues["lampOn"], cues["page"]["over"]+.7
    # The room is there from the moment the news turns out to be a screen: a real
    # room, and far below it the city. As he turns to the window it comes closer.
    room = np.column_stack([endless(band(foley.recording("office"), 45, 5000, 2), end, rng) for _ in range(2)])
    env = np.interp(t, (0, 1.5, 7, off, off+.6, on, on+.6, down, end), (0, 0, 1, 1, .8, .8, 1, 1, 0))
    e.put(0, room*env[:, None], -40, 0., .12, level=False, name="the room")
    town = lambda: endless(band(field(181801), 90, 520, 2), end, rng, 2.)      # noqa: E731
    look = cues["window"]
    env = np.interp(t, (0, 2, 8, off, look-2, look, look+1.8, on-.5, on+1.5, down, end), (0, 0, .75, .75, 1, 1.2, 1.25, 1.2, .8, .7, 0))
    e.put(0, np.column_stack((town(), town()))*env[:, None], -42, 0., .05, .2, level=False, name="wind over the city")
    for when, rate, side, db in ((3.5, .62, -.6, -40), (12.4, .72, .5, -41), (26.2, .62, .6, -40), (40.9, .7, -.5, -38), (47.6, .6, .3, -41)):
        car = tape(band(foley.recording("ev"), 110, 1500, 2), rate)
        car = car*fade(time(len(car)/sr), 3., 5.)
        e.put(when, car, db+2, side*np.linspace(1, -1, len(car)), .05, .45, name="a car, far below")
    hum = lambda t: sum(a*np.sin(2*np.pi*f*t+p) for f, a, p in ((60, .5, 0), (120, 1, 1), (180, .5, 2), (240, .35, .4), (360, .15, 1.)))      # noqa: E731
    lamp = np.interp(t, (0, 4, 9, off-.01, off+.01, on-.01, on+.02, down, end-6), (0, 0, 1, 1, .3, .3, 1, .8, 0))
    e.put(0, hum(t)*lamp, -53, -.3, .2, name="lamp and tube")
    # The pencil on the desk. Every beat, every second, every fourth.
    point = cues["paper"][0]
    joint = read(root/"working/december/audio/Clack.wav", 1)
    for j, when in enumerate(cues["wood"]):
        slow = when > point-1.2
        db = float(np.interp(when, (2.4, 5.2, 7.2, 10.8, 12., 15., 19.2), (-34, -27, -22, -18.5, -18, -18.5, -20)))
        db += (0 if slow or j % 2 == 0 else -1.4)+rng.normal(0, .5)
        x = wood(j % 7, .94+.02*(j*3 % 5), 8500)
        late = rng.normal(0, .003) if not slow else 0
        e.put(when+late-.001, x, db, .16, .4, .12, name="tap")
        if j < 2:                                               # the train's last joint is still in the first two
            e.put(when+late-.001, band(joint, 250, 5200), db+1-5*j, .1, .3, .25)
        if when > 5:                                            # his sleeve goes up and down with it
            e.put(when+.07, cloth(rng, .3), db-19+rng.normal(0, 1), .22, .25, name="sleeve")
        if when > 7:                                            # a crumb of red lead rolls away
            crumb = np.diff(rng.normal(size=frames(.05)), prepend=0)*np.exp(-time(.05)/.006)
            e.put(when+rng.uniform(.02, .06), crumb, db-23, .2, .2)
    # To the page, to the window, back to the page, to the keyboard. The first
    # hop to the window is only heard: we are still over the page.
    for k, h in enumerate(cues["scoot"]):
        hop(e, h, k, 1. if k < 2 else .75)
    # He sets the point down and does not write. He lifts it again.
    for when in cues["paper"]:
        e.put(when, mix(.3, (0, loud(wood(3, .8, 3200)), .7), (.01, stroke(rng, .7, .05), .3)), -29, .08, .35, .1, name="point on paper")
        e.put(when+.15, stroke(rng, .55, .16), -41, .08, .3, name="the point rests")
        e.put(when+.95, stroke(rng, 1., .06), -38, .08, .3, name="lifts")
    # His arm on the desk, his hand on the page. While the willow hangs and the
    # word stands he holds his breath, and nothing moves.
    lean, digit, dots, hover, reach, keys = (cues[k] for k in ("lean", "digit", "dots", "hover", "reach", "keys"))
    willow = next(f for f in cues["flashes"] if "hold" in f)
    burning = willow["at"], willow["at"]+willow["hold"]
    page = lambda a, d: part("fibre", a, a+d*.8, .8, (.2*d, .35*d), (200, 3000))      # noqa: E731
    for when, d, db in ((point-1., .9, -34), (point+1.1, .5, -37), (lean["start"]+.05, 1.2, -33), (hover[0], 1.2, -33), (reach[0], off-reach[0]-.05, -32),
                        (off+.4, 1.1, -37), (cues["looksUp"]-.1, .9, -38), (reach[1]-.15, on-reach[1]+.1, -33), (on+.3, .5, -37), (keys-.5, .5, -34), (cues["looksDown"], 1.4, -36), (cues["page"]["leave"]+.8, 1.4, -38)):
        e.put(when, cloth(rng, d), db+1.5, .1, .3, .05, name="sleeve")
    for when, a, d, db in ((point-.8, .1, .8, -35), (hover[0]+.3, .7, 1., -33), (burning[1]+.4, .9, .6, -38)):
        e.put(when, page(a, d), db+1.5, .05, .25, name="his hand on the page")
    creak = foley.creaking(rng, 1.4, [(0, 11), (1.4, 19)], [(240, 160, 7, 1.), (610, 320, 6, .45)])
    e.put(lean["start"]+.1, creak*fade(time(1.4), .42, .56), -42, -.1, .4, .1, name="the stool")
    # He breathes. Held while he looks, let go when he has decided.
    big = max(cues["flashes"], key=lambda f: f["size"])["at"]
    for when, d, inward, db in ((5.0, 1.4, 0, -40), (6.75, .8, 1, -39), (9.6, 1.6, 0, -36), (11.9, 1.1, 1, -38), (point+.4, .9, 1, -37),
                                (lean["breathIn"]-.15, 1.0, 1, -33), (lean["breathOut"]+.02, .95, 0, -31), (dots[2]+1.25, 1.2, 0, -37),
                                (cues["flashes"][0]["at"]+.15, .9, 1, -35), (off+.7, 1.7, 0, -35), (burning[0]-.95, .9, 1, -37), (burning[1]+.25, .75, 0, -34),
                                (cues["looksUp"]-.2, 1., 1, -34), (cues["looksUp"]+1.3, 1.5, 0, -36), (big-.9, .8, 1, -37), (big+.8, 1.9, 0, -33), (on+.1, .6, 1, -38),
                                (keys-.35, 1.2, 0, -36), (digit["start"]-.5, 1.1, 1, -37), (digit["lands"]+.4, 1.8, 0, -34), (52.3, 1.3, 1, -38), (53.9, 1.7, 0, -38)):
        e.put(when, breath(rng, d, inward), db+1.5, .05, .2, name="breath")
    for j, when in enumerate(dots):
        x = mix(.5, (0, loud(wood(2+j, .74, 3600)), .8), (0, loud(part("press", .07, .26, .9, (.001, .1), (120, 4200))), .7),
                (.045, stroke(rng, .8, .05), .35))
        e.put(when-.001, x, -20.5-.5*j, .06, .35, .15, name="dot")
    for j, (a, b, turns) in enumerate(cues["circles"]):
        circles(e, a, b, turns, -30-.4*j)
    # He lays the pencil on the wood.
    e.put(cues["laid"][1]-.001, mix(.3, (0, loud(wood(5, 1.7, 7000)), 1), (.05, loud(wood(3, 2., 7000)), .35), (.085, loud(wood(1, 2.1, 7000)), .15)), -25, .2, .4, .1, name="pencil down")
    # The lamp's brass button.
    for when in (off, on):
        button = mix(.3, (0, loud(part("switch", .022, .16, .9, (.001, .05), (180, 8000))), 1), (.004, loud(wood(4, 1.6, 5000)), .1))
        e.put(when-.003, button, -23, -.45, .35, .05, name="lamp")
    # The fireworks. Light and bang are one moment.
    seen = next(f for f in cues["flashes"] if f.get("seen"))
    for f, name, rise, falls in zip(cues["flashes"], SKY, RISES, FALLS, strict=True):
        firework(e, f, name, rise, falls, f is seen)
    # People and bells somewhere below, in the gaps.
    crowd = band(foley.recording("stands")[frames(1.2):frames(6.8)], 220, 1300, 2)
    crowd = crowd*fade(time(len(crowd)/sr), 1.8, 2.4)
    for when, rate, db, side in ((look+.6, 1., -40, .3), (look+2.8, .97, -40, -.1)):
        e.put(when, tape(crowd, rate), db, side, .1, .9, name="people")
    # They cheer and clap, down in the street: at the first one, and at the big one.
    glad = tame(band(skyline("people"), 260, 3600, 2), 4.)
    first = seen["at"]
    for when, a, long, db in ((first+.55, .55, 2.6, CHEER-4), (big+.45, .55, on+.9-big-.45, CHEER)):
        x = glad[frames(a):][:frames(long)]
        e.put(when, x*fade(time(len(x)/sr), .35, .45*long)[:, None], db, -.25, .05, .45, name="they cheer")
    for k in range(7):
        ring = band(field(611469)[frames(.05):frames(3.4)], 120, 2200, 2)
        e.put(look+1.2+1.6*k, ring*fade(time(len(ring)/sr), .01, 1.6), -36-1.1*k, -.5, .1, 1., name="bell")
    # His paws come down on the keys, and the old monitor wakes.
    for j, (d, db) in enumerate(((0, 0), (.021, -3), (.047, -2), (.071, -5))):
        key(e, keys+d, j+2, -27+db, (-.1, .1, -.05, .12)[j], .92, "paws on the keys")
    e.put(keys+.14, part("switch", .022, .16, .8, (.001, .05), (180, 5200)), -31, -.15, .4, .1, name="the monitor wakes")
    d = end-6-keys-.15
    t = time(d)
    e.put(keys+.15, hum(t)*np.interp(t, (0, .9, d-2, d), (0, 1, .8, 0)), -46, -.12, .3, name="its tube")
    # The last digit rolls over.
    a, b = digit["start"], digit["lands"]
    whirr = part("dial", .1, .1+b-a-.1, 1., (.05, .1), (250, 3200))
    e.put(a, whirr, -33, -.12, .25, name="digit rolls")
    e.put(b-.004, mix(.4, (0, loud(part("flap", .05, .3, .7, (.001, .15), (120, 3600))), 1), (0, loud(wood(5, .8)), .4)), -23, -.12, .3, .1, name="digit lands")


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


def pencil(e, t, length, db, pan=(-.4, .4), name="red line"):
    """One long stroke. Speed makes the sound."""
    u = time(length)/length
    v = np.interp(u, np.linspace(0, 1, 9), e.rng.uniform(.45, 1, 9))*np.sin(np.pi*np.clip(u, .02, .98))**.5
    src = band(foley.recording("leads"), 600, 12000, 2)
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
    for when in (1.1, 5.4, 9.8, 13.2):                            # he sleeps
        e.put(o+when, breath(rng, 1.5, True), -40, .12, .2, name="breath asleep")
        e.put(o+when+1.75, band(breath(rng, 2.1, False), 250, 3000, 2), -40, .12, .2, name="breath asleep")
    wakes = cues["wakes"]
    e.put(o+wakes, part("switch", .022, .16, .8, (.001, .05), (180, 5200)), -31, -.15, .4, .1, name="the monitor wakes")
    t = time(3.4)
    warm = sum(a*np.sin(2*np.pi*float(hz(n))*t) for n, a in ((50, .5), (57, .6), (62, 1), (69, .5), (74, .2)))*ramp(t, 0, .25)*np.exp(-t/.9)
    e.put(o+wakes+.02, warm, -35, -.15, .5, .5, name="the monitor wakes")


SCENES = (landing, opening, snow, pool, swirl, music, films, year, names, dawn)


def perform():
    e = Effects()
    for scene in SCENES:
        scene(e)
        print("effects", scene.__name__, flush=True)
    return e.finish(), sorted(e.log, key=lambda r: r["t"])
