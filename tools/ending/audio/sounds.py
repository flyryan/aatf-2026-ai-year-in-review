"""What the room, the paper, the water and the glass do. Seconds on the ending's
clock. Every recording is one the film already uses and credits.
"""
from functools import lru_cache
from importlib.util import module_from_spec, spec_from_file_location
import json
import sys

import numpy as np
from scipy import signal

from stage import art, at, picture, scene, beat, frames, gain, hz, pre, put, ramp, root, sr, time, total, unit, fade, band
from acoustics import air, bend, cut, field, tape
import foley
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


def landing(e):
    cues = json.loads((root/"art/ending/landing/cues.json").read_text())
    rng = e.rng
    end = at["open"]+6
    t = time(end)
    off, on = cues["lampOff"], cues["lampOn"]
    # The room is there from the moment the news turns out to be a screen: a real
    # room, and far below it the city. As he turns to the window it comes closer.
    room = np.column_stack([endless(band(foley.recording("office"), 45, 5000, 2), end, rng) for _ in range(2)])
    env = np.interp(t, (0, 1.5, 7, off, off+.6, on, on+.6, 52, end), (0, 0, 1, 1, .8, .8, 1, 1, 0))
    e.put(0, room*env[:, None], -40, 0., .12, level=False, name="the room")
    town = lambda: endless(band(field(181801), 90, 520, 2), end, rng, 2.)      # noqa: E731
    env = np.interp(t, (0, 2, 8, off, 33, 35.2, 37, on-.5, on+1.5, 52, end), (0, 0, .75, .75, 1, 1.2, 1.25, 1.2, .8, .7, 0))
    e.put(0, np.column_stack((town(), town()))*env[:, None], -42, 0., .05, .2, level=False, name="wind over the city")
    for when, rate, side, db in ((3.5, .62, -.6, -40), (12.4, .72, .5, -41), (29.6, .62, .6, -40), (37.6, .7, -.5, -37), (44.5, .6, .3, -41)):
        car = tape(band(foley.recording("ev"), 110, 1500, 2), rate)
        car = car*fade(time(len(car)/sr), 3., 5.)
        e.put(when, car, db+2, side*np.linspace(1, -1, len(car)), .05, .45, name="a car, far below")
    hum = sum(a*np.sin(2*np.pi*f*t+p) for f, a, p in ((60, .5, 0), (120, 1, 1), (180, .5, 2), (240, .35, .4), (360, .15, 1.)))
    lamp = np.interp(t, (0, 4, 9, off-.01, off+.01, on-.01, on+.02, 50, 56), (0, 0, 1, 1, .3, .3, 1, .8, 0))
    e.put(0, hum*lamp, -53, -.3, .2, name="lamp and tube")
    # The pencil on the desk. Every beat, every second, every fourth.
    taps = [t for t in cues["wood"] if t not in cues["eraser"]]
    for j, when in enumerate(taps):
        slow = when > cues["paper"][0]-1.2
        db = float(np.interp(when, (2.4, 5.2, 7.2, 10.8, 12., 15., 19.2), (-34, -27, -22, -18.5, -18, -18.5, -20)))
        db += (0 if slow or j % 2 == 0 else -1.4)+rng.normal(0, .5)
        x = wood(j % 7, .94+.02*(j*3 % 5), 8500)
        late = rng.normal(0, .003) if not slow else 0
        e.put(when+late-.001, x, db, .16, .4, .12, name="tap")
        if when > 5:                                            # his sleeve goes up and down with it
            e.put(when+.07, cloth(rng, .3), db-19+rng.normal(0, 1), .22, .25, name="sleeve")
        if when > 7:                                            # a crumb of red lead rolls away
            crumb = np.diff(rng.normal(size=frames(.05)), prepend=0)*np.exp(-time(.05)/.006)
            e.put(when+rng.uniform(.02, .06), crumb, db-23, .2, .2)
    # He sets the point down and does not write. He lifts it again.
    for when in cues["paper"]:
        e.put(when, mix(.3, (0, loud(wood(3, .8, 3200)), .7), (.01, stroke(rng, .7, .05), .3)), -29, .08, .35, .1, name="point on paper")
        e.put(when+.15, stroke(rng, .55, .16), -41, .08, .3, name="the point rests")
        e.put(when+1., stroke(rng, 1., .06), -38, .08, .3, name="lifts")
    # The pencil turns round in his fingers, both ways.
    for a, d in ((a, b-a) for a, b in cues["turn"]):
        e.put(a, part("ribbon", 1.1, 1.1+d, .8, (.15, .25), (300, 2600)), -41, .1, .25, name="pencil turns")
        for k in range(4):
            e.put(a+.1+k*d/4.6, wood((k*2) % 7, 1.5, 6000), -36-2*(k % 2), .1, .3, name="pencil turns")
    # Two taps with the rubber end.
    for k, when in enumerate(cues["eraser"]):
        e.put(when, band(loud(wood(5+k, .55, 1500)), 70, 1300, 2), -18.5-k, .14, .45, .1, name="rubber tap")
    # His arm on the desk, his hand on the page, his weight on the stool.
    lean, digit, dots, point, hover = cues["lean"], cues["digit"], cues["dots"], cues["paper"][0], cues["hover"]
    # While the willow hangs and the word stands he holds his breath, and nothing moves.
    willow = next(f for f in cues["flashes"] if "hold" in f)
    burning = willow["at"], willow["at"]+willow["hold"]
    page = lambda a, d: part("fibre", a, a+d*.8, .8, (.2*d, .35*d), (200, 3000))      # noqa: E731
    for when, d, db in ((point-1.2, 1.1, -34), (point+1.1, .5, -37), (lean["start"]+.05, 1.2, -33), (hover[0], 1.3, -33), (dots[0]+.5, .8, -36), (dots[1]+.5, .8, -36), (off-.85, .85, -32),
                        (off+.4, 1.1, -37), (34.9, 1.8, -33), (cues["looksUp"]-.1, .9, -38), (on-1.1, 1.1, -32), (on+.5, 1., -35), (cues["looksDown"], 1.4, -36), (50., 1.4, -38)):
        e.put(when, cloth(rng, d), db+1.5, .1, .3, .05, name="sleeve")
    for when, a, d, db in ((point-.9, .1, .9, -35), (hover[0]+.3, .7, 1.4, -33), (dots[0]+.4, 1.2, .7, -37), (dots[1]+.4, .3, .7, -37), (33.2, .9, 1.2, -38), (48.3, .4, 1.6, -36)):
        e.put(when, page(a, d), db+1.5, .05, .25, name="his hand on the page")
    for when, d, db in ((lean["start"]+.1, 1.4, -42), (35.3, 1.1, -42), (on-1.2, .9, -44)):
        creak = foley.creaking(rng, d, [(0, 11), (d, 19)], [(240, 160, 7, 1.), (610, 320, 6, .45)])
        e.put(when, creak*fade(time(d), .3*d, .4*d), db, -.1, .4, .1, name="the stool")
    # He breathes. Held while he looks, let go when he has decided.
    for when, d, inward, db in ((5.0, 1.4, 0, -40), (6.9, 1.2, 1, -39), (8.4, 1.7, 0, -36), (10.4, 1.2, 1, -38), (11.9, 1.5, 0, -35), (point+.5, 1.0, 1, -37), (point+1.8, 1.4, 0, -35),
                                (lean["breathIn"]-.15, 1.0, 1, -33), (lean["breathOut"]+.02, 1.3, 0, -31), (dots[0]-1.1, 1., 1, -35), (dots[0]+.6, 1.1, 0, -36), (dots[1]+.65, .8, 1, -38), (dots[2]+.5, 1.5, 0, -34),
                                (burning[0]-.95, .9, 1, -37), (burning[1]+.9, 1.9, 0, -34), (cues["looksUp"]-.2, 1.5, 1, -34), (38.9, 2., 0, -35), (41.4, 1.1, 1, -37), (43.2, 1.8, 0, -36),
                                (45.1, 1.1, 1, -37), (47.2, 2., 0, -34), (49.9, 1.3, 1, -37), (51.5, 1.8, 0, -37)):
        e.put(when, breath(rng, d, inward), db+1.5, .05, .2, name="breath")
    for j, when in enumerate(cues["dots"]):
        x = mix(.5, (0, loud(wood(2+j, .74, 3600)), .8), (0, loud(part("press", .07, .26, .9, (.001, .1), (120, 4200))), .7),
                (.045, stroke(rng, .8, .05), .35))
        e.put(when-.001, x, -20.5-.5*j, .06, .35, .15, name="dot")
    # The lamp's brass button.
    for when in (off, on):
        click = mix(.3, (0, loud(part("switch", .022, .16, .9, (.001, .05), (180, 8000))), 1), (.004, loud(wood(4, 1.6, 5000)), .1))
        e.put(when-.003, click, -23, -.45, .35, .05, name="lamp")
    # Fireworks a kilometre away. The light is there three seconds before.
    thud, _ = __import__("players").load(__import__("players").july/"Percussion/BDrumNewhit_v7_rr1_Sum.wav")
    for j, f in enumerate(cues["flashes"]):
        d = 4.2
        t = time(d)
        low = tape(thud[:frames(1.6)].mean(axis=1), .55+.05*(j % 3))
        body = pink(rng, d, 45, 900)*np.exp(-t/.30)*ramp(t, 0, .010)
        roll_ = pink(rng, d, 60, 480)*np.exp(-t/1.25)*ramp(t, .05, .4)
        x = mix(d, (0, loud(low), .8), (0, loud(body), .9), (.05, loud(roll_), .5), (.36+.05*(j % 2), loud(body), .34), (.93, loud(body), .18))
        x = band(x, 40, 950, 2)
        if f["color"] == "gold":                                # it crackles, and the pane takes most of that away
            crack = np.zeros(frames(d))
            for k in range(70):
                i = frames(.5+rng.exponential(.55))
                if i < len(crack)-frames(.01):
                    crack[i:i+frames(.008)] += rng.uniform(.2, 1)*rng.normal(size=frames(.008))*np.exp(-time(.008)/.0015)
            x = x+.09*loud(band(crack, 500, 3000, 2))
        shy = -5 if abs(f["at"]+3-on) < .5 else 0                # the lamp's click comes first
        if burning[0] < f["at"]+3 < burning[1]:                # only just there
            x, shy = band(x, 40, 380, 2), -7
        e.put(f["at"]+3.+(.14 if shy == -5 else 0), x, -25+shy+9*np.log10(f["size"])*1.6, .75*f["x"], .1, .8, name="firework")
    # People and bells somewhere below.
    crowd = band(foley.recording("stands")[frames(1.2):frames(6.8)], 220, 1300, 2)
    crowd = crowd*fade(time(len(crowd)/sr), 1.8, 2.4)
    e.put(33.2, crowd, -40, .3, .1, .9, name="people")
    e.put(36.0, tape(crowd, .97), -39, -.1, .1, .9, name="people")
    e.put(39.2, tape(crowd, .93), -40, -.3, .1, .9, name="people")
    e.put(42.8, tape(crowd, .95), -44, .2, .1, .9, name="people")
    for k, when in enumerate((35.6, 37.2, 38.8, 40.4, 42.0, 43.6, 45.2)):
        bell = band(field(611469)[frames(.05):frames(3.4)], 120, 2200, 2)
        e.put(when, bell*fade(time(len(bell)/sr), .01, 1.6), -36-1.1*k, -.5, .1, 1., name="bell")
    # The last digit rolls over.
    a, b = digit["start"], digit["lands"]
    whirr = part("dial", .1, .8, 1., (.05, .1), (250, 3200))
    e.put(a, whirr, -33, -.12, .25, name="digit rolls")
    e.put(b-.004, mix(.4, (0, loud(part("flap", .05, .3, .7, (.001, .15), (120, 3600))), 1), (0, loud(wood(5, .8)), .4)), -23, -.12, .3, .1, name="digit lands")


# ------------------------------------------------------------------- open
def opening(e):
    o, when_, rng = at["open"], scene("open"), e.rng
    ring = field(179354)[frames(11.49):frames(13.6)]
    e.put(o+when_["edge"]-.4, band(tape(ring, .33), 90, 3000, 2)*fade(time(len(tape(ring, .33))/sr), .4, 1.5), -40, .2, .3, .8, name="the edge lights up")
    whoosh = band(field(449990)[:frames(5)], 60, 1500, 2)
    e.put(o+2.6, whoosh*fade(time(len(whoosh)/sr), 1.6, 1.8), -40, np.linspace(-.5, .5, len(whoosh)), .2, .4, name="camera")
    # The line comes off the desk, runs round before our feet, nearest at 4.95, and goes back past the painting.
    t = time(5.2)
    run = band(endless(band(foley.recording("leads"), 300, 6000, 2), 5.2, rng, .4), 300, 5000, 2)
    near = np.interp(t, (0, 1, 2.1, 2.65, 3.2, 4.3, 5.2), (0, .12, .5, 1, .5, .15, 0))
    e.put(o+when_["edge"], run*near, -30, np.interp(t, (0, 1, 2.65, 4.2, 5.2), (0, .5, .1, -.7, -.5)), .25, .3, name="the line runs past us")
    # The camera passes the glass, very near.
    for j, when in enumerate((12.55, 12.8, 13.1)):
        w = band(field(449990)[frames(1+.4*j):frames(1.8+.4*j)], 120, 3500, 2)
        w = w*np.exp(-((time(len(w)/sr)-.35)/.16)**2)
        e.put(o+when-.35, w, -40, np.linspace(.1, .9, len(w)), .2, .2, name="glass passes")
    for j, when in enumerate(when_["open"]+.1+.4*k for k in range(6)):
        x = mix(.8, (0, loud(rim(j % 5, 90+(j*5) % 9, .4)), .3), (0, loud(wood(j % 7, .62, 2600)), .7))
        e.put(o+when, x, -40, (-1)**j*.4, .3, .5, name="layer")
    pencil(e, o+12, 2.4, -38, (-.5, .1))                    # behind the painting it waits, then it runs on ahead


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
    dive, prints = now["under"], now["prints"]
    for j, when in enumerate((prints[0]+.7, .9, 1.7, 2.5)):
        n, a, b = drops[j % 3]
        e.put(o+when, cut(n, a, b, .7 if j == 0 else 1.+.1*j, (.001, .3), (120, 9000)), -30 if j == 0 else -35, (-.2, .4, -.5, .2)[j], .3, .6, name="ring")
    for j, when in enumerate(prints):
        rise = part("river", 1.+.7*j, 2.3+.7*j, .8, (.2, .7), (150, 7000))
        brass = band(tape(field(179354)[frames(4.84):frames(5.7)], .42+.03*j), 120, 4000, 2)
        x = mix(1.7, (0, loud(rise), .45), (.05, loud(brass*fade(time(len(brass)/sr), .002, .6)), .5), (0, loud(wood(j, .5, 1500)), .5))
        e.put(o+when-.05, x, -35+.4*j, -.6+.3*j, .3, .5, name="frame rises")
        for k in range(7):
            e.put(o+when+.4+rng.exponential(.5), foley.droplet(rng, rng.uniform(700, 2200), 1.2), -44, -.6+.3*j+rng.uniform(-.1, .1), .3, .4)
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
    t = time(22.6-dive)
    bed = bed[:len(t)]
    e.put(o+dive, bed*np.interp(t[:len(bed)], (0, .5, 5, 20.4-dive, 22.2-dive, 22.6-dive), (0, .7, .6, 1., .5, 0)), -31, 0., .1, name="under water")
    # The small wooden camera on the plan: a ratchet, and its rail.
    for k in range(9):
        e.put(o+now["plan"]+.2+.19*k, wood(k % 7, 1.25+.05*(k % 3), 4200), -37, -.4+.1*k, .4, .2, name="small camera")
    fall = band(field(449990)[frames(.6):frames(2.4)], 50, 1500, 2)
    e.put(o+now["fly"]-.75, fall*fade(time(len(fall)/sr), .7, .5), -30, 0., .2, .2, name="fall")
    for j, when in enumerate((17.6, 18., 18.4, 18.8, now["film"])):   # frames past the lens, left and right
        w = band(field(449990)[frames(1+.4*j):frames(1.7+.4*j)], 80, 2400, 2)
        w = w*np.exp(-((time(len(w)/sr)-.3)/.15)**2)
        side = .8*(-1)**j
        e.put(o+when-.3, w, -33+(4 if j == 4 else 0), np.linspace(0, side, len(w)) if j < 4 else 0., .2, .2, name="frame passes")
    rush = band(field(635918, True)[frames(8):frames(10.6)], 60, 2600, 2)
    e.put(o+20.3, rush*np.interp(time(len(rush)/sr), (0, .6, 1.4, 1.95, 2.1), (0, .8, 1, .4, 0))[:, None], -26, 0., .1, name="shaft")
    # The waterline, in slow motion: the same splash at a third of its speed.
    slow = cut(389987, .0, 1.1, .36, (.15, 1.2), (40, 1800))
    e.put(o+22.4, slow, -28, 0., .2, .4, name="the surface, slowly")
    lens = band(field(635918, True)[frames(12):frames(15)], 200, 3200, 2)
    e.put(o+22.5, lens*np.interp(time(len(lens)/sr), (0, 1.3, 2.4, 2.7), (0, 1, .5, 0))[:, None], -36, 0., .2, .2, name="water runs down the glass")
    for k in range(7):
        e.put(o+23.3+.22*k+rng.uniform(0, .1), foley.droplet(rng, rng.uniform(300, 700), 1.6), -38, float(rng.uniform(-.5, .5)), .3, .5, name="slow drop")
    # Air. Everything that hung there comes down.
    burst = mix(2.6, (0, loud(cut(389987, .0, 1.8, 1., (.002, .8), (60, 14000))), .8), (.0, loud(cut(436792, .02, 1.9, 1.05, (.001, .9), (90, 15000))), .7))
    e.put(o+25.2-.03, burst, -22, 0., .3, .4, name="air")
    for k in range(46):
        e.put(o+25.3+rng.exponential(.45), foley.droplet(rng, rng.uniform(900, 3600), rng.uniform(.8, 1.5)), -36-rng.uniform(0, 7), float(rng.uniform(-.9, .9)), .3, .2)
    lap = band(field(635918, True)[frames(12):frames(18)], 150, 5000, 2)
    e.put(o+26, lap*fade(time(len(lap)/sr), 1.5, 3)[:, None], -43, 0., .2, .3, name="water laps")


# ------------------------------------------------------------------ swirl
def swirl(e):
    o, rng = at["swirl"], e.rng
    writing(e, o+2.4, o+6., -34, (-.5, .5))
    pencil(e, o+6.95, .45, -24, (-.7, .7), "stroke")
    heavy = mix(1.4, (0, loud(part("shut", .02, 1.2, .55, (.001, .7), (40, 3000))), 1), (0, loud(part("metal", .0, 1.2, .5, (.001, .7), (100, 5000))), .5))
    e.put(o+7.2, heavy, -20, 0., .3, .5, name="through the model")
    for j in range(22):
        e.put(o+7.5+2.0*(j/22)**.8+rng.uniform(0, .05), part("metal", .0, .4, rng.uniform(.9, 1.9), (.001, .2), (400, 9000)), -33-rng.uniform(0, 6), float(rng.uniform(-.7, .7)), .3, .4)
    e.log.append(dict(t=o+7.5, to=o+9.6, name="gold falls", db=-33))
    for j in range(8):                                      # the last one waits a moment
        x = mix(.25, (0, loud(part("switch", .0, .19, .55, (.001, .06), (80, 4500))), 1), (0, loud(wood(j % 7, .5, 1500)), .5))
        e.put(o+(9.6+.4*j if j < 7 else 12.95), x, -27, .6-.17*j, .35, .3 if j < 7 else .38, name="street goes dark")
    lift = band(field(449990)[frames(.5):frames(5.5)], 60, 4000, 2)
    e.put(o+17., lift*fade(time(len(lift)/sr), .8, 2.6), -30, .7*np.sin(np.linspace(0, 9, len(lift))), .2, .4, name="lift-off")


def music(e):
    o = at["music"]
    writing(e, o+.2, o+2.9, -34, (-.4, .4))


# ------------------------------------------------------------------ films
def films(e):
    o, rng = at["films"], e.rng
    deep = cut(789889, .0, 2.4, .45, (.02, 1.4), (35, 700))
    e.put(o+15.15, deep, -26, .2, .1, .6, name="the whale goes into the floor")
    for j, when in enumerate((14.6, 15., 15.4, 15.8)):
        a, b, peak = foley.FOLDS[j % 4]
        x = mix(.75, (0, loud(part("crease", a, b, 1., (.012, .08))), 1), (peak-a, loud(part("press", .07, .28, .78, (.002, .12), (90, 5200))), .4))
        e.put(o+when-(peak-a), x, -24+.5*j, (-.2, .2, -.3, .1)[j], .42, .1, name="fold")
    writing(e, o+16., o+17.2, -33, (-.3, .3))
    pop = lambda k, rate: mix(.6, (0, loud(part("crease", *foley.FOLDS[k % 4][:2], rate, (.004, .08))), .8), (.12, loud(wood(k % 7, .8, 4500)), .5))   # noqa: E731
    e.put(o+16.2, part("crease", 6.60, 7.2, .62, (.12, .3), (150, 5200)), -31, -.1, .4, .1, name="hill")
    e.put(o+17.6, mix(.6, (0, loud(wood(1, .62, 4200)), 1), (0, loud(part("lid", .09, .34, .85, (.002, .12), (90, 2600))), .5)), -23, -.03, .45, .1, name="house")
    for j, (when, name) in enumerate(((18.4, "road"), (18.8, "school"), (19.2, "bakery"), (19.6, "cottage"), (19.8, "cottage"), (20., "cottage"), (20.2, "cottage"), (20.4, "tree"))):
        e.put(o+when-.02, pop(j, 1.+.06*(j % 4)), -28, (-.6, .4, -.4, .2, .35, .5, .65, .1)[j], .4, .1, name=name)
    grow = foley.creaking(rng, 1.2, [(0, 18), (1, 60)], [(420, 260, 6, 1.), (1100, 700, 5, .5)])
    e.put(o+20.4, grow*fade(time(1.2), .1, .3), -41, .1, .4, .1, name="tree grows")
    for k in range(9):
        e.put(o+20.8+.13*k, part("spring", .2, .26, 2.2+.1*(k % 3), (.001, .03), (900, 9000)), -46, .25, .3)
    # Close to the pencils inside the hill.
    for w in range(5):
        writing(e, o+22+.1*w, o+24.7, -43+2*(w == 0), (-.7+.35*w, -.5+.35*w), "handwriting inside the hill")
    e.put(o+25.1, part("switch", .022, .16, .72, (.001, .05), (180, 5200)), -34, -.05, .4, .1, name="window")


# ------------------------------------------------------------------- year
def year(e):
    o, rng = at["year"], e.rng
    cue, _ = picture()
    # 355 covers. Every one gets its own small click as its street comes on.
    days = (31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 21)
    for m, n in enumerate(days):
        for d in range(n):
            t = cue["light"]+cue["lightStep"]*m+.42*d/n
            x = part("switch", .02, .07, 1.7+.05*(d % 7), (.0005, .02), (900, 12000)) if d % 3 else wood(d % 7, 1.8, 9000)
            e.put(o+t, x[:frames(.05)], -46+2*(d == 0)*3, float(np.clip(.8*np.sin(m*np.pi/6)+.25*(d/n-.5), -.95, .95)), .3, .1)
    e.log.append(dict(t=o+cue["light"], to=o+cue["light"]+2.7, name="355 covers light up", db=-46))
    for k in range(6):
        e.put(o+cue["near"]+cue["beat"]*k, mix(.3, (0, loud(part("switch", .02, .17, 1.05+.06*k, (.001, .05), (300, 8000))), 1)), -35, .5*(-1)**k, .35, .1, name="cover lights up")
    for j in range(44):                                     # where a light passes, the windows beside it turn over
        e.put(o+cue["run"]+cue["runs"]*(j+rng.uniform(0, .8))/44, part("card", .3+.012*j, .37+.012*j, 1.9, (.002, .03), (1500, 9000)), -49, float(rng.uniform(-.8, .8)), .3, .2)
    e.log.append(dict(t=o+cue["run"], to=o+cue["run"]+cue["runs"], name="windows turn over where a light passes", db=-49))
    for j in range(52):
        e.put(o+cue["first"]+(cue["firstEnd"]-cue["first"])/52*j, part("card", .3+.01*j, .38+.01*j, 1.7, (.002, .03), (1200, 12000)), -41, float(np.sin(j*.9))*.8, .3, .1)
    e.log.append(dict(t=o+cue["first"], to=o+cue["firstEnd"], name="52 covers turn", db=-41))
    q, k = cue["lift"], 0
    while q < cue["full"]+.3:                                         # the first windows leave, one, two, many
        x = part("switch", .02, .12, 1.3+.09*(k % 6), (.0005, .04), (500, 9000)) if k % 2 else wood(k % 7, 1.5, 7000)
        e.put(o+q, x, -31-min(8, .35*k), float(.8*np.sin(k*2.1)), .35, .25, name="a window leaves" if k < 6 else None)
        q += max(.022, .21*.86**k)
        k += 1
    turn = band(field(449990)[frames(.3):frames(5.8)], 140, 3500, 2)
    e.put(o+22.9, turn*fade(time(len(turn)/sr), 1.1, 2.6), -32, .7*np.sin(np.linspace(0, 10, len(turn))), .2, .4, name="the windows leave")


def names(e):
    pass


def dawn(e):
    o, rng = at["dawn"], e.rng
    cues = json.loads((root/"art/ending/landing/dawn.json").read_text())
    # The same room, with snow outside: the city has gone quiet.
    d = 14.8
    t = time(d)
    env = np.interp(t, (0, 3, 12.8, d), (0, 1, 1, .6))[:, None]
    room = np.column_stack([endless(band(foley.recording("office"), 45, 4000, 2), d, rng) for _ in range(2)])
    e.put(o-2, room*env, -42, 0., .12, level=False, name="the room")
    hush = np.column_stack([endless(band(field(181801), 260, 900, 2), d, rng, 2.) for _ in range(2)])
    e.put(o-2, hush*env, -52, 0., .1, .2, level=False, name="snow outside")
    # The red line comes home. It is the third dot again.
    e.put(o+1.6, mix(.3, (0, loud(wood(4, .74, 2600)), .6), (.02, stroke(rng, .8, .05), .4)), -34, .06, .3, .15, name="the line is a dot again")
    for when in (1.1, 4.9, 8.8):                            # he sleeps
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
