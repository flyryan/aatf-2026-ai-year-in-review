"""What the pencil and the paper do. Every event is a line in art/opus/foley.json.

The recordings are the CC0 takes the film already uses (credited in
art/opus/credit.txt). `gain` is the level of the loudest 30 ms in dBFS before
the master, `pan` runs from -1 to 1, and a sweep takes two pans and a `to` beat.
"""
from functools import lru_cache

import numpy as np
from scipy import ndimage, signal

from acoustics import air, bend, cut, tape
from desk import (STOP, beat, events, fade, frames, gain, hz, pre, put, ramp, root, sr, strike,
                  sonnet, time, total, unit)
from pulse import band, curve, read

BEFORE, AFTER = 0, 1


@lru_cache(maxsize=None)
def recording(name, channels=1):
    match, = (root/"art").glob(f"*/foley/{name}.flac")
    return read(match, channels)


def part(name, start=0., end=None, rate=1., edges=(.001, .03), eq=(120, 15000)):
    a = recording(name)[frames(start):frames(end) if end else None]
    a = tape(band(a, *eq, 2), rate)
    return a*fade(time(len(a)/sr), *edges)


def loud(x):
    """Set the loudest 30 ms to 0 dB. A click may stand 14 dB above that."""
    m = x*x if x.ndim == 1 else (x*x).mean(axis=1)
    n = min(len(m), frames(.03))
    rms = np.sqrt(signal.oaconvolve(m, np.ones(n)/n, "same").max())
    return x/max(rms, np.abs(x).max()/5., 1e-9)


def tame(x, crest=9.):
    """Hold the few biggest drops of a texture to `crest` dB over its average."""
    ceiling = np.sqrt((x**2).mean())*gain(crest)
    peak = ndimage.maximum_filter1d(np.abs(x).max(axis=1), frames(.004))
    g = np.minimum(1, ceiling/np.maximum(peak, 1e-9))
    return x*ndimage.uniform_filter1d(g, frames(.003))[:, None]


def mix(length, *layers):
    """Layers of (seconds, sound, level)."""
    out = np.zeros(frames(length))
    for at, x, level in layers:
        i = frames(at)
        n = min(len(x), len(out)-i)
        if n > 0:
            out[i:i+n] += level*x[:n]
    return out


class Sheet:
    def __init__(self):
        size = (frames(total), 2)
        self.dry = [np.zeros(size), np.zeros(size)]
        self.near = [np.zeros(size), np.zeros(size)]
        self.far = [np.zeros(size), np.zeros(size)]
        self.rng = np.random.default_rng(0)

    def put(self, q, x, db, pan=0., near=.3, far=0., anchor=0., level=True):
        t = pre+q*beat-anchor
        x = loud(x) if level else x
        side = BEFORE if q < STOP else AFTER
        put(self.dry[side], t, x, gain(db), pan)
        put(self.near[side], t, x, gain(db)*near, .6*np.asarray(pan))
        if far:
            put(self.far[side], t, x, gain(db)*far, .5*np.asarray(pan))

    def finish(self):
        return [d+.8*air(n, "studio")+.5*air(f, "stage") for d, n, f in zip(self.dry, self.near, self.far)]


def sweep(e, n):
    a = e["pan"]
    if isinstance(a, list):
        return a[0]+(a[1]-a[0])*ramp(np.arange(n), 0, n-1)
    return a


def noise(rng, length, lo, hi, poles=2):
    return band(rng.normal(size=frames(length)), lo, hi, poles)


# ---------------------------------------------------------------- pencils
# On and off times of single strokes in Pencil #4 and Signing_Pen.
GRAPHITE = [(.262, .40), (.43, .55), (.83, .95), (1.02, 1.12), (1.63, 1.72), (1.87, 1.99), (2.30, 2.42),
            (2.465, 2.56), (2.625, 2.70), (2.80, 2.87), (2.945, 3.02), (3.04, 3.12), (3.145, 3.22), (3.27, 3.36)]
PEN = [(.115, .185), (.21, .365), (.41, .52), (.53, .64), (.65, .79), (.92, .985), (1.14, 1.36), (1.42, 1.60)]


@lru_cache(maxsize=None)
def strokes():
    """Single strokes with the desk rumble taken out, each at the same level."""
    bank = []
    for name, cuts in (("graphite", GRAPHITE), ("graphite", GRAPHITE), ("sign", PEN)):
        for a, b in cuts:
            x = band(recording(name)[frames(a-.004):frames(b)], 420, 15500, 2)
            bank.append(loud(x*fade(time(len(x)/sr), .003, .022)))
    return bank


def stroke(rng, rate=None, length=None):
    x = strokes()[int(rng.integers(len(strokes())))]
    x = tape(x, round(float(rate or rng.uniform(.82, 1.22)), 2))
    if length:
        x = x[:frames(length)]
        x = x*fade(time(len(x)/sr), .002, .4*len(x)/sr)
    return x


def words(s, e):
    """One quiet stroke for each word he writes, a hair behind the note."""
    for line in sonnet["lines"]:
        if line["voice"] != "you":
            continue
        for j, w in enumerate(w for row in line["rows"] for w in row):
            q = w["beats"][0]
            if q == STOP:
                continue
            a = stroke(s.rng, s.rng.uniform(.8, .98))
            b = stroke(s.rng, s.rng.uniform(.9, 1.1))
            x = mix(.34, (0, a, 1), (.085+.02*(j % 3), b, .62))
            if q < STOP:
                x = x[:max(frames(.02), frames((STOP-q)*beat))]
            s.put(q+.03, x, e["gain"]+s.rng.uniform(-1.5, 1.), e["pan"]+.03*(j-4), .25)


def hands(s, e):
    """Someone, then someone else, then many people."""
    q, n = e["beat"], 0
    while q < e["to"]:
        u = (q-e["beat"])/(e["to"]-e["beat"])
        pan = float(np.clip((-1)**n*s.rng.uniform(.15, .95), -.95, .95))
        near = s.rng.uniform(0, 1)
        rate = s.rng.uniform(.78, 1.2)
        x = mix(.5, (0, stroke(s.rng, rate), 1), (.1, stroke(s.rng, rate*1.1), .7*(s.rng.random() < .3+.6*u)))
        s.put(q, x, e["gain"]-5*near+1.5*u, pan, .25+.3*near, .15*near)
        q += 1.02*(1-u)**1.25+.1+s.rng.uniform(-.04, .04)
        n += 1


def match(x, target, strength=1., limit=20.):
    """A gentle equaliser that gives one texture the colour of another."""
    f = np.geomspace(150, 16000, 24)
    bands = []
    for y in (x, target):
        w, p = signal.welch(y.mean(axis=1), sr, nperseg=4096)
        bands.append(np.array([10*np.log10(p[(w > k/1.2) & (w < k*1.2)].mean()+1e-16) for k in f]))
    want = bands[1]-bands[0]
    want = np.clip(strength*(want-want.mean()), -limit, limit)
    grid = np.linspace(0, sr/2, 1025)
    curve_ = gain(np.interp(np.log(np.maximum(grid, 1)), np.log(f), want))
    curve_[grid < 90] *= .05
    fir = signal.firwin2(1025, grid, curve_, fs=sr)
    return np.column_stack([signal.oaconvolve(c, fir, "same") for c in x.T])


def scribble(s, e):
    """Rain made of handwriting. It starts as drops: the first 20 ms of a
    pencil touching paper, hundreds a second, in the gusts and the colour of
    the shower at beat 26. Then the lid comes off, the crowd thins, and the
    nearest drops turn out to be seven people writing."""
    rng = np.random.default_rng(1041)
    a, b = e["beat"], e["to"]
    length = (b-a)*beat+1.2
    wide, close = np.zeros((frames(length), 2)), np.zeros((frames(length), 2))
    knots = lambda *k: (lambda q: float(np.interp((q-a)/(b-a), *zip(*k))))
    fall = knots((0, .13), (.04, .18), (.17, .45), (.34, 1), (.6, 1), (.75, .55), (.97, .4), (1, 0))
    size = knots((0, .014), (.34, .022), (.66, .04), (1, .07))
    drops = [x[:frames(.12)] for x in strokes()[:28]]
    fast = {}
    q = a
    while q < b:
        density = 340*fall(q)**1.5+3
        q += rng.exponential(1/density)/beat
        if q >= b:
            break
        i, r = int(rng.integers(28)), int(rng.integers(5))
        if (i, r) not in fast:
            y = tape(drops[i], (.78, .9, 1., 1.14, 1.3)[r])
            k = int(np.argmax(np.abs(y) > .35*np.abs(y).max()))
            fast[i, r] = y[max(0, k-24):]
        n = frames(size(q)*rng.uniform(.6, 1.7))
        x = fast[i, r][:n]
        u = np.arange(len(x))/len(x)
        x = x*np.minimum(1, np.arange(len(x))/20)*(1-u)**1.4
        gust = 1+.22*np.sin(1.31*q)+.16*np.sin(2.93*q+1)
        # A few big drops close by, very many far away.
        level = .085*gust*np.exp(rng.normal(0, .62))*(.5+.5*fall(q))
        put(wide, (q-a)*beat, x, level, float(rng.uniform(-1, 1)))
    # The writers. Each keeps one seat, one pencil and one hand.
    near = (.12, -.62, .7, -.25, .42, -.9, .95)
    for w in range(40):
        lead = w < len(near)
        seat = near[w] if lead else float(np.clip(((w*.618) % 1)*2-1, -1, 1))
        distance = .05*w if lead else rng.uniform(.45, 1.)
        rate, speed = rng.uniform(.82, 1.2), rng.uniform(.095, .15)
        q = a+(b-a)*((.40+.055*w) if lead else (.24+.42*rng.beta(1.6, 1.4)))
        stop = b-(.12+.2*w if lead else rng.uniform(.3, 1.4))
        while q < stop:
            for k in range(int(rng.integers(3, 7))):           # one word
                x = stroke(rng, rate*(1.07 if k % 2 else .96), rng.uniform(.07, .14))
                u = np.clip((q-a)/(b-a), 0, 1)
                level = (.44*ramp(u, .36, .68) if lead else .10*(1.3-distance)*ramp(u, .22, .6))
                if q >= stop:
                    break
                put(close, (q-a)*beat, x, level*np.exp(rng.normal(0, .22)), seat+.05*np.sin(k))
                q += speed/beat*rng.uniform(.8, 1.25)
            q += (rng.uniform(.28, .62) if lead else rng.uniform(.12, .42))/beat
    u = (time(length)/((b-a)*beat))[:, None]
    shower = band(recording("rain", 2)[frames(5.2):frames(8.2)], 330, 14500, 2)
    roof = match(wide, shower)
    roof *= np.sqrt((wide**2).mean()/(roof**2).mean())
    bare = match(wide+close, shower, .55, 9.)
    bare *= np.sqrt(((wide+close)**2).mean()/(bare**2).mean())
    lean = ramp(u, .36, .74)
    both = roof*(1-lean)+bare*lean
    both *= gain(curve(np.clip(u[:, 0], 0, 1), [(0, 5), (.34, 2.5), (.58, 1), (.7, 4), (.96, 4), (1, 3)]))[:, None]
    ref = np.sqrt((both[frames(.4*length):frames(.85*length)]**2).mean())
    s.put(a, tame(both/ref, 13), e["gain"]-3, 0., .32, .1, level=False)


def road(s, e):
    """One pencil line, drawn fast around the page. Speed makes the sound."""
    length = (e["to"]-e["beat"])*beat
    t = time(length)
    v = curve(t/length, [(0, .15), (.08, .8), (.2, .55), (.33, 1), (.46, .5), (.58, .95), (.72, .6), (.86, 1), (1, .1)])
    src = recording("leads")
    body = band(src, 700, 13000, 2)
    path = .05+np.cumsum(.55+.9*v)/sr
    path = .05+(path-path[0])*min(1, (len(src)/sr-.2)/(path[-1]-path[0]))
    line = unit(bend(body, path))
    grain = noise(s.rng, length, 1500, 7000)*(.4+.6*np.abs(noise(s.rng, length, 20, 90, 1))/.05)
    x = (loud(line)+.22*loud(grain))*v**1.3*fade(t, .02, .05)
    low, high = e["pan"]
    pan = low+(high-low)*(t/length)+.42*np.sin(2*np.pi*t/length*1.6)
    s.put(e["beat"], x, e["gain"], np.clip(pan, -.9, .9), .25)
    s.put(e["beat"], stroke(s.rng, .8), e["gain"], low, .3)


# ------------------------------------------------------------------ paper
def plane(s, e):
    length = (e["to"]-e["beat"])*beat
    t = time(length+.12)
    u = t/length
    wind = cut(181801, 5, 5+length*1.5+.4, filters=(140, 7000), stereo=False)
    wind = bend(wind, np.cumsum(.8+.6*np.sin(np.pi*np.clip(u, 0, 1)))/sr)
    # The folded wing hums and flutters as it banks.
    flutter = noise(s.rng, length+.12, 420, 2600)*(.65+.35*np.sin(2*np.pi*np.cumsum(17+9*u)/sr))
    env = curve(np.clip(u, 0, 1), [(0, 0), (.35, .28), (.72, 1), (.9, .75), (1, 0)])
    x = (loud(wind[:len(t)])+.55*loud(flutter))*env
    s.put(e["beat"], x, e["gain"], sweep(e, len(x)), .3)


def touch(s, e):
    scuff = part("fibre", 2.42, 2.68, .9, (.004, .1))
    slide = part("sheet", .6, .93, 1.05, (.02, .16))
    x = mix(.6, (0, loud(scuff), 1), (.012, loud(slide), .42), (.0, loud(part("press", .07, .3, .7, (.002, .1), (90, 2400))), .55))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, anchor=.012)


def handle(s, e):
    length = (e["to"]-e["beat"])*beat
    a = part("crease", 1.62, 2.40, .92, (.05, .2))
    b = part("crease", .42, 1.02, 1., (.08, .2))
    x = mix(length, (.0, a, 1), (.62, b, 1.1))*fade(time(length), .15, .2)
    s.put(e["beat"], x, e["gain"], sweep(e, len(x)), .3)


FOLDS = [(4.50, 4.74, 4.535), (3.15, 3.42, 3.29), (5.26, 5.60, 5.34), (6.62, 7.22, 6.955)]


def unfold(s, e):
    """A crease opening, then the flat of the sheet meeting the desk."""
    a, b, peak = FOLDS[s.count % 4]
    s.count += 1
    snap = part("crease", a, b, 1., (.012, .08))
    flat = part("press", .07, .28, .78, (.002, .12), (90, 5200))
    x = mix(.75, (0, loud(snap), 1), (peak-a, loud(flat), .3))
    s.put(e["beat"], x, e["gain"], e["pan"], .42, anchor=peak-a)


def hill(s, e):
    """Paper swelling from underneath: a low breath and slow, bending creases."""
    t = time(1.25)
    f = 46+52*ramp(t, 0, .42)-22*ramp(t, .5, 1.1)
    env = ramp(t, 0, .4)**1.6*np.exp(-np.clip(t-.42, 0, None)/.2)
    low = np.sin(2*np.pi*np.cumsum(f)/sr)*env
    breath = noise(s.rng, 1.25, 90, 520)*env
    bends = part("crease", 6.60, 7.2, .62, (.12, .3), (150, 5200))
    x = mix(1.3, (0, loud(low), .9), (0, loud(breath), .5), (.02, loud(bends), .34))
    s.put(e["beat"], x, e["gain"], e["pan"], .45, .12, anchor=.4)


def drop(s, e):
    """A small slide whistle, mostly breath."""
    length = (e["to"]-e["beat"])*beat
    t = time(length)
    u = t/length
    f = 1850*2**(-1.55*u**1.25)*(1+.006*np.sin(2*np.pi*6.5*t))
    tone = np.sin(2*np.pi*np.cumsum(f)/sr)+.12*np.sin(4*np.pi*np.cumsum(f)/sr)
    wind = noise(s.rng, length, 700, 4200)
    x = (loud(tone)+.35*loud(wind))*fade(t, .06, .03)*(.45+.55*u)
    s.put(e["beat"], x, e["gain"], sweep(e, len(x)), .5)


def knock(i, rate=1., top=6000):
    at = (1.66442, 3.83598, 5.19492, 7.56608, 2.91648, 4.90469, 8.21121)[i % 7]
    return cut(596550, at-.001, at+.162, rate, (.0006, .05), (108, top))


def house(s, e):
    wood = mix(.5, (0, loud(knock(1, .62, 4200)), 1), (.0, loud(part("lid", .09, .34, .85, (.002, .12), (90, 2600))), .55))
    t = time(.3)
    # The walls give a little and come back.
    squash = np.sin(2*np.pi*np.cumsum(210-90*np.exp(-t/.05)+16*np.sin(2*np.pi*11*t)*np.exp(-t/.08))/sr)*np.exp(-t/.07)
    fold = part("crease", 4.8, 4.98, 1.1, (.002, .07))
    x = mix(.7, (0, wood, 1), (.012, loud(squash*fade(t, .004, .1)), .32), (.02, loud(fold), .3), (.13, loud(knock(3, .8)), .16))
    s.put(e["beat"], x, e["gain"], e["pan"], .5, .1, anchor=.002)


def lamp(s, e):
    click = part("switch", .022, .16, .72, (.001, .05), (180, 5200))
    t = time(1.1)
    glow = sum(np.sin(2*np.pi*hz(n)*t+n)*a for n, a in ((59, 1), (66, .5), (71, .3)))*ramp(t, .02, .3)*np.exp(-t/.4)
    x = mix(1.1, (0, loud(click), 1), (.02, loud(glow), .3))
    s.put(e["beat"], x, e["gain"], e["pan"], .5, .15, anchor=.005)


def puff(s, e):
    for j, (late, level) in enumerate(((0, 0), (.95, -5), (1.8, -10))):
        steam = cut(125211, 46.506, 47.1, .62+.05*j, (.05, .4), (170, 2300))
        s.put(e["beat"]+late, steam, e["gain"]+level, e["pan"]+.06*j, .5, .3, anchor=.06)


def rain(s, e):
    """An ordinary shower on an ordinary sheet of paper. Cut, not faded."""
    length = (e["to"]-e["beat"])*beat
    n = frames(length)
    sky = band(recording("rain", 2)[frames(5.2):frames(5.2)+n], 330, 14500, 2)
    t = time(length)
    taps = np.zeros((n, 2))
    q = 0.
    while q < length:
        u = q/length
        q += s.rng.exponential(1/(60+190*u))
        k = frames(s.rng.uniform(.006, .022))
        f = s.rng.uniform(900, 3800)
        w = s.rng.normal(size=k)*np.exp(-np.arange(k)/(k*.25))
        r = np.arange(k)/sr
        x = .5*np.sin(2*np.pi*f*r)*np.exp(-r/.003)+.35*np.diff(w, prepend=0)+.4*np.sin(2*np.pi*f*.22*r)*np.exp(-r/.006)
        put(taps, q, x, .3*np.exp(s.rng.normal(0, .7)), float(s.rng.uniform(-.95, .95)))
    grow = curve(t/length, [(0, .5), (.25, .72), (.6, .9), (1, 1.15)])[:, None]
    x = (sky/np.sqrt((sky**2).mean())+1.15*taps/np.sqrt((taps**2).mean()))*grow
    x *= ramp(t, 0, .012)[:, None]
    s.put(e["beat"], tame(x/1.5), e["gain"], 0., .2, level=False)


def droplet(rng, f, size=1.):
    """One bead of water on a taut sheet."""
    t = time(.05)
    x = np.sin(2*np.pi*f*(1+.35*np.exp(-t/.002))*t)*np.exp(-t/(.0045*size))
    x += .5*np.sin(2*np.pi*f*.31*t)*np.exp(-t/(.011*size))
    x += .5*np.diff(rng.normal(size=len(t)), prepend=0)*np.exp(-t/.0014)
    return x*fade(t, .0004, .012)


def patter(s, e):
    """The drops that were hanging in the air remember themselves."""
    n = 19
    for j in range(n):
        u = (j+s.rng.uniform(-.3, .3))/(n-1)
        q = e["beat"]+(e["to"]-e["beat"])*np.clip(.5+.5*np.sign(u-.5)*abs(2*u-1)**.8, 0, 1)
        x = loud(droplet(s.rng, s.rng.uniform(620, 1900), s.rng.uniform(.8, 1.6)))
        s.put(float(q), x, e["gain"]-7*abs(2*u-1)+s.rng.uniform(-5, 1), float(s.rng.uniform(-.8, .8)), .45, .05)


def flakes(s, e):
    """Drops open into paper snow, in mid-air: a tick of the fold and a glint."""
    times = [e["beat"], 66., 66.25, 66.5, 66.62, 66.9, 67.1, 67.45, e["to"]]
    notes = [93, 102, 97, 105, 100, 95, 102, 98, 93]
    for j, (q, n) in enumerate(zip(times, notes)):
        fold = part("crease", *FOLDS[j % 4][:2], 1.5+.1*(j % 3), (.004, .05), (1500, 15000))
        k = int(np.argmax(np.abs(fold)))
        fold = fold[max(0, k-frames(.006)):k+frames(.045)]
        fold = fold*fade(time(len(fold)/sr), .002, .03)
        x = mix(.9, (0, loud(strike("glock", n, .55, .3)), .55), (0, loud(fold), .5))
        big = 0 if q == 66 else -3-.55*j-(4 if j == 0 else 0)
        s.put(q, x, e["gain"]+big, (.0, -.1, .45, -.6, .2, .75, -.35, .5, -.75)[j], .3, .8, anchor=.002)


def leaves(s, e):
    """The crown has gone past the top of the frame. A few leaves come down."""
    x = mix(1.6, (0, loud(part("ribbon", 1.0, 1.5, 1.1, (.05, .2), (900, 14000))), 1),
            (.35, loud(part("ribbon", .1, .45, 1.2, (.05, .2), (900, 14000))), .5),
            (.8, loud(part("ribbon", 1.0, 1.4, 1.35, (.05, .2), (1200, 14000))), .3))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, .3)


def settle(s, e):
    x = mix(.9, (0, loud(part("leaf", .28, .58, .82, (.03, .14), (140, 9000))), 1), (.24, loud(part("press", .69, .9, .7, (.002, .12), (90, 3000))), .3))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, anchor=.05)


PAGES = [("card", .2, 1.02, .8), ("fibre", .36, 1.02, .8), ("fibre", 1.42, 2.16, .8)]


def page(s, e):
    """A sheet under the microphone. A palm smooths it flat."""
    name, a, b, rate = PAGES[s.count_page % 3]
    s.count_page += 1
    near = part(name, a, b, rate, (.12, .25), (170, 13000))
    t = time(len(near)/sr)
    palm = noise(s.rng, len(near)/sr, 260, 3400)*np.sin(np.pi*t/t[-1])**2
    s.put(e["beat"], loud(near)+.5*loud(palm), e["gain"], e["pan"]+.18*(t/t[-1]-.5), .12)


# -------------------------------------------------------------- the town
def planks(s, e):
    """Wooden boards folding down across the gap, each on a lower string."""
    notes = (81, 78, 76, 74, 71, 69, 66, 64, 62)
    n = len(notes)
    for j, note in enumerate(notes):
        u = j/(n-1)
        q = e["beat"]+(e["to"]-e["beat"])*u**.92
        wood = strike("bars", note-12, .16, .1)
        x = mix(.3, (0, loud(knock(j, .84+.03*(j % 4), 5200)), 1), (0, loud(wood), .55))
        pan = e["pan"][0]+(e["pan"][1]-e["pan"][0])*u
        s.put(q, x, e["gain"]-1.5+2*u, pan, .45, .1, anchor=.002)


def bell(s, e):
    """The ship's bell, turned down to the size of a teacher's hand."""
    rate = float(hz(e["note"]))/1823.5
    x = part("clapper", .118, 2.4, rate, (.0008, 1.1), (500, 15000))
    t = time(len(x)/sr)
    s.put(e["beat"], x*np.exp(-t/.42), e["gain"], e["pan"], .4, .35, anchor=.003)


def shutters(s, e):
    for late, i, db in ((0, 2, 0), (.27, 5, -2)):
        slat = part("flap", .06+.1*(i % 2), .3, .62, (.002, .1), (150, 5200))
        x = mix(.4, (0, loud(slat), .6), (.03, loud(knock(i, .7, 3800)), .9))
        s.put(e["beat"]+late, x, e["gain"]+db, e["pan"]+.2*late, .45, .1, anchor=.03)


def oven(s, e):
    door = part("shut", .74, 1.3, .66, (.03, .3), (70, 1900))
    t = time(1.2)
    warm = noise(s.rng, 1.2, 110, 620)*ramp(t, .05, .4)*np.exp(-t/.4)
    x = mix(1.3, (0, loud(door), 1), (.1, loud(warm), .42))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, anchor=.09)


def creaking(rng, length, rates, bodies, hard=.0025):
    """Stick and slip: wood lets go in little jumps and the timber rings."""
    n = frames(length)
    t = time(length)
    r = np.interp(t/length, *zip(*rates))
    phase = np.cumsum(r*(1+.25*np.interp(t, np.linspace(0, length, 40), rng.normal(size=40))))/sr
    slips = np.flatnonzero(np.diff(np.floor(phase)) > 0)
    x = np.zeros(n)
    x[slips] = rng.uniform(.5, 1, len(slips))
    x = signal.lfilter([1], [1, -np.exp(-1/(sr*hard))], x)
    x = np.diff(x, prepend=0)
    out = np.zeros(n)
    for f0, f1, q, level in bodies:
        a = signal.lfilter(*signal.iirpeak(f0, q, fs=sr), x)
        b = signal.lfilter(*signal.iirpeak(f1, q, fs=sr), x)
        u = ramp(t, 0, length)
        out += level*(a*(1-u)+b*u)
    return unit(out)


def tree(s, e):
    """It starts under the desk and leaves through the ceiling."""
    length = (e["to"]-e["beat"])*beat
    t = time(length)
    u = t/length
    wood = creaking(s.rng, length, [(0, 15), (.4, 24), (.8, 46), (1, 74)],
                    [(210, 420, 14, 1), (470, 910, 18, .8), (980, 1750, 22, .5), (2100, 3300, 20, .25)])
    leaf = np.zeros(frames(length))
    k = 0
    while k < 46:
        at = length*(k/46)**.62
        a = s.rng.uniform(1.5, 2.6)
        g = loud(part("ribbon", a, a+.16, s.rng.uniform(.9, 1.4), (.03, .07), (700, 14500)))
        i = frames(at)
        g = g[:len(leaf)-i]
        leaf[i:i+len(g)] += g*(.25+.75*at/length)*s.rng.uniform(.5, 1)
        k += 1
    lo = noise(s.rng, length, 180, 900)
    hi = noise(s.rng, length, 900, 6500)
    rush = loud(lo)*(1-u)*.6+loud(hi)*u**1.6
    x = .75*loud(wood)*(.35+.65*u)+.6*loud(leaf)*(.3+.7*u)+.8*rush*u**2
    x *= fade(t, .12, .09)
    s.put(e["beat"], x, e["gain"], sweep(e, len(x)), .4, .12)


def pulley(s, e):
    """A tiny dry wheel lets the moon down, a hand's width at a time."""
    n = 5
    for j in range(n):
        q = e["beat"]+(e["to"]-e["beat"])*(j+.12)/n
        d = .19-.012*j
        t = time(d)
        f = (1560+90*(j % 2)-45*j)*(1+.12*np.sin(np.pi*t/d)+.01*np.sin(2*np.pi*31*t))
        ph = 2*np.pi*np.cumsum(f)/sr
        squeak = (np.sin(ph)+.45*np.sin(2*ph+.4)+.2*np.sin(3*ph))*(.75+.25*np.sin(2*np.pi*58*t))
        x = loud(squeak*fade(t, .05, .09))+.25*loud(noise(s.rng, d, 1500, 6000)*fade(t, .05, .09))
        s.put(q, x, e["gain"]-.8*j, e["pan"], .5, .5)


def swing(s, e):
    thread = creaking(s.rng, .8, [(0, 38), (.5, 62), (1, 30)], [(620, 760, 20, 1), (1430, 1600, 24, .6), (2500, 2300, 20, .3)])
    t = time(.8)
    x = loud(thread)*np.sin(np.pi*t/.8)**2+.4*loud(noise(s.rng, .8, 250, 1500))*np.sin(np.pi*t/.8)**2
    s.put(e["beat"], x, e["gain"], sweep(e, len(x)), .4, .5)
    s.put(e["beat"]+2.6, x[::-1].copy(), e["gain"]-6, sweep({"pan": e["pan"][::-1]}, len(x)), .4, .5)


def snow(s, e):
    """Nearly nothing. Air, and a glint when a flake turns over."""
    length = (e["to"]-e["beat"])*beat
    t = time(length)
    hush = cut(181801, 6, 6+length, filters=(300, 5200), stereo=True)
    hush = hush*fade(t[:len(hush)], 1.2, 1.4)[:, None]
    s.put(e["beat"], hush/np.sqrt((hush**2).mean()), e["gain"]-5, 0., .1, .3, level=False)
    q, j = 68.4, 0
    while q < e["to"]-1.6:
        u = (q-e["beat"])/length*beat
        pool = (93, 98, 90, 102) if q < 68 else (93, 95, 100, 88) if q < 72 else (90, 95, 97, 102)
        x = strike("glock", int(s.rng.choice(pool)), .5, .35)
        s.put(q, x, e["gain"]+2.5-3*u+s.rng.uniform(-3, 1), float(s.rng.uniform(-.9, .9)), .3, .9)
        q += .45+1.1*u+s.rng.uniform(0, .5)
        j += 1


# --------------------------------------------------------- inside the page
STEPS = [(.482, .70), (1.135, 1.33), (1.70, 1.92), (3.04, 3.2), (3.558, 3.78), (4.13, 4.3), (4.65, 4.88)]


def steps(s, e):
    """Somebody small, running, with wet shoes."""
    n = int(round((e["to"]-e["beat"])*2))+1
    for j in range(n):
        q = e["beat"]+.5*j
        u = j/max(1, n-1)
        a, b = STEPS[j % 7]
        shoe = part("steps", a, b, 1.42+.05*(j % 3), (.001, .06), (160, 7000))
        w = s.rng.uniform(0, .28)
        splash = cut(436792, .04+w, .30+w, 1.75+.2*(j % 3), (.004, .09), (420, 12500))
        drip = part("pipette", *((3.735, 3.86), (4.19, 4.27), (2.27, 2.40))[j % 3], 1.1+.1*(j % 4), (.001, .05), (300, 13000))
        x = mix(.32, (0, loud(shoe), .8), (.008, loud(splash), .62 if j % 2 == 0 else .4), (.07, loud(drip), .16))
        near = e["gain"]-7*(1-u)**1.5-(1.5 if j % 2 else 0)
        s.put(q+s.rng.normal(0, .012), x, near, e["pan"][0]+(e["pan"][1]-e["pan"][0])*u, .3, .12, anchor=.004)


def door(s, e):
    """In out of the rain. The latch, the frame, and it is quieter."""
    latch = part("catch", .022, .22, .92, (.001, .08), (200, 6500))
    slam = part("desk", .055, .5, .86, (.002, .25), (60, 3400))
    x = mix(.8, (0, loud(slam), 1), (.055, loud(latch), .34))
    s.put(e["beat"], x, e["gain"], e["pan"], .5, .25, anchor=.012)
    swing_in = creaking(s.rng, .26, [(0, 46), (1, 90)], [(420, 610, 14, 1), (1150, 1500, 20, .7), (2300, 2800, 18, .3)])
    s.put(e["beat"], swing_in*fade(time(.26), .06, .05), e["gain"]-13, e["pan"], .4, .1, anchor=.27)


def open_door(s, e):
    """A finger-high wooden door: the latch lifts, the hinge says its note."""
    j = s.count_open
    s.count_open += 1
    note = e["note"]
    latch = part("catch", .108, .2, 1.5+.07*(j % 4), (.001, .05), (500, 9000))
    wood = strike("bars", note, .3, .2, cents=float(s.rng.uniform(-6, 6)))
    f = float(hz(note))
    hinge = creaking(s.rng, .16, [(0, 52+4*j), (1, 104+7*j)], [(f*2, f*2.12, 26, 1), (f*3.98, f*4.2, 26, .5), (1900, 2300, 12, .25)])
    x = mix(.75, (0, loud(latch), .34), (.004, loud(wood), .8), (.0, loud(knock(j, 1.05+.04*(j % 5), 5600)), .5),
            (.03, loud(hinge*fade(time(.16), .02, .06)), .16))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, .3, anchor=.003)


# -------------------------------------------------------------- the desk
def offer(s, e):
    """He turns the pencil round and holds it out, blunt end first."""
    turn = part("roll", .4, .66, 1.7, (.06, .12), (260, 5200))
    x = mix(.42, (0, loud(turn), .3), (.045, loud(knock(4, 1.16, 4200)), .8), (.135, loud(knock(0, 1.3, 3600)), .4))
    s.put(e["beat"], x, e["gain"], e["pan"], .4, .06, anchor=.047)


def caret(s, e):
    """A felt fingertip on the desk. Slower than a heart."""
    t = time(.28)
    low = np.sin(2*np.pi*np.cumsum(110+34*np.exp(-t/.010))/sr)*np.exp(-t/.045)*ramp(t, 0, .005)
    skin = noise(s.rng, .28, 200, 1100)*np.exp(-t/.012)*ramp(t, 0, .004)
    s.put(e["beat"], loud(low)+.3*loud(skin), e["gain"], e["pan"], .4)


def key(s, e):
    """One key of a mechanical keyboard, pressed and let go."""
    presses = (.155, 1.135, 1.920, 2.240, .980, 3.080, 3.760)
    a = presses[s.count_key % len(presses)]
    s.count_key += 1
    x = part("typing", a-.006, a+.12, 1., (.001, .05), (110, 9000))
    s.put(e["beat"], x, e["gain"], e["pan"], .35, .05, anchor=.006)


# ------------------------------------------------------------- the train
def depot(s, e):
    """Two carriages and an engine snap up out of the page. Then sleepers run
    out ahead of them, as fast as the picture lays them."""
    for j in range(3):
        a, b, peak = FOLDS[j % 4]
        crease = part("crease", a, b, 1.25+.12*j, (.006, .05))
        x = mix(.5, (0, loud(crease), .8), ((peak-a)/(1.25+.12*j), loud(knock(j+2, 1.1-.12*j, 5200)), .7))
        s.put(e["beat"]+.12+.16*j, x, e["gain"]+1.5*j, e["pan"][0]+.12*j, .4, .08, anchor=(peak-a)/(1.25+.12*j))
    q = np.linspace(e["beat"], e["to"], 400)
    laid = ramp(q, e["beat"], e["to"])
    n = 26
    for j in range(1, n):
        u = j/n
        at = float(np.interp(u, laid, q))
        x = loud(knock(j, 1.9+.25*(j % 3)+.3*u, 6800))
        s.put(at, x, e["gain"]-9-7*u+float(s.rng.uniform(-2, 0)), e["pan"][0]+(e["pan"][1]-e["pan"][0])*u, .3, .1, anchor=.002)


def whistle(s, e):
    """B and F sharp, far off, the first two notes of the next chord."""
    for note, level in ((71, 0), (78, -4)):
        speed = float(hz(note))/409
        x = cut(71778, .39, .39+1.0*speed, speed, (.07, .55), (260, 5200))
        s.put(e["beat"], x, e["gain"]+level, e["pan"], .1, 1.4, anchor=.05)


def train(s, e):
    """A teal paper engine. Two puffs to the beat, wheels over every joint."""
    a, b = e["beat"], e["to"]
    pass_by = 139.75
    chuffs = [50.615, 51.20, 51.835, 52.415, 53.005]

    def near(q):
        x = (q-pass_by)*1.05
        return 1/(1+x*x)**.62, float(np.clip(e["pan"][1]*np.tanh(.55*x), -.95, .95))
    for i in range(int((b-a)*2)):
        q = a+.5*i
        g, pan = near(q)
        rate = 1.62-.10*np.tanh(q-pass_by)
        x = cut(125211, chuffs[i % 5]-.082, chuffs[i % 5]+.31, rate, (.03, .12), (150, 7600))
        db = 20*np.log10(g*ramp(q, a-.6, a+1.6)*ramp(q, b, b-3)+1e-6)
        if db > -50:
            s.put(q, x, e["gain"]+db-(0 if i % 2 == 0 else 2.5), pan, .15, .35, anchor=.05)
    joints = [9.110, 9.260, 9.410, 9.600, 9.710, 9.845, 10.295]
    for i in range(int(b-a)):
        for k, late in enumerate((0, .17, .5, .67)):
            q = a+i+late+.25
            g, pan = near(q)
            t0 = joints[(3*i+k) % 7]
            x = cut(69005, t0-.012, t0+.075, 1.5+.05*k, (.004, .04), (240, 6800))
            db = 20*np.log10(g**1.5*ramp(q, a, a+2)*ramp(q, b, b-3)+1e-6)
            if db > -50:
                s.put(q, x, e["gain"]-7+db-(1.5 if k % 2 else 0), pan, .15, .2, anchor=.01)
    # Air and iron pass close by the page.
    length = (b-a)*beat
    t = time(length)
    q = a+t/beat
    x = (q-pass_by)*1.05
    g = 1/(1+x*x)**1.1*ramp(q, a, a+2)*ramp(q, b, b-2.5)
    wash = cut(517390, 4., 4+length*1.35, 1.35, (.2, .3), (260, 7200))
    n = min(len(wash), len(t))
    s.put(a, loud(wash)[:n]*g[:n], e["gain"]-7, np.clip(e["pan"][1]*np.tanh(.55*x), -.95, .95)[:n], .1, .1, level=False)


PLAY = {f.__name__: f for f in (plane, touch, handle, unfold, words, hill, drop, house, lamp, puff, rain, road, planks,
                                patter, flakes, offer,
                                bell, shutters, oven, tree, leaves, pulley, swing, snow, page, hands, steps, door,
                                scribble, settle, caret, key, depot, whistle, train)}
PLAY["open"] = open_door


def perform(only=None):
    s = Sheet()
    s.count = s.count_page = s.count_open = s.count_key = 0
    for i, e in enumerate(events()):
        # Each event has its own dice, so one edit never changes another sound.
        s.rng = np.random.default_rng([5600, sum(map(ord, e["name"])), round(e["beat"]*100)+400])
        if only and e["name"] not in only:
            continue
        PLAY[e["name"]](s, e)
    return s.finish()
