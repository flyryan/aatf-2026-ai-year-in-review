"""October location sound. All position marks are seconds from ignition.

Preserve one independent seed per shot. Picture changes can move a shot
without changing the performance of the one that follows it.
"""
from functools import lru_cache
import json
from pathlib import Path
import runpy
import subprocess
from types import SimpleNamespace

import numpy as np
from scipy import signal

sep = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("september-foley.py"))))
sr, tau, sec, band, ease, hz = sep.sr, sep.tau, sep.sec, sep.band, sep.ease, sep.hz
take, sample, seat, pass_by = sep.take, sep.sample, sep.seat, sep.pass_by
bloom, luster = sep.bloom, sep.luster
library = sep.library.parents[1]/"october"/"foley"
sheet = json.loads((library.parent/"cues.json").read_text())
genie_start = next(r["start"] for r in sheet["shots"] if r["id"] == "genie")


def small_switch(f, at, db, pan, rate=1):
    f.add(at-.023/rate, sample("switch", rate, end=.153, band=(180, 6900)),
          db, pan, .001, .035, .09)


def paper(f, at, db, side, rate=1):
    # The leading edge meets the table first. Keep the weight underneath
    # the high slap even on very small speakers.
    f.add(at-.135/rate, take("file", rate, 95, 7100, .592, .938), db, side, .004, .073)
    seat(f, at, db-1.4, side, 153*rate, .046, .22)


def current(f, at, span, db, side, lo, hi, crest=.48, tremolo=0):
    t = sec(span)
    u = t/span
    swell = ease(u/crest)*ease((1-u)/(1-crest))
    flow = f.air(t, lo, hi) * (1 + .18*np.sin(tau*t*tremolo))
    f.add(at, flow*swell, db, side, .026, .047, .24)


def sweep(f, at, span, db, side, start, stop, release=.23):
    # Follow a continuous path. Integrate instantaneous frequency before
    # adding the overtones so no discontinuities travel with the line.
    t = sec(span)
    n = start+(stop-start)*ease(t/span)
    phase = tau*np.cumsum(hz(n))/sr
    tone = np.sin(phase)+.34*np.sin(2.006*phase)+.13*np.sin(3.04*phase)
    f.add(at, tone*(.66+.34*np.sin(np.pi*t/span)), db, side, min(span/3, .18), release, .28)


def grains(f, at, span, count, db, side, source, width, rates, curve=1):
    # Sample a different patch for each object. Overlapping raised-cosine
    # windows let thin edges flutter independently of the mass beneath.
    cloud = np.zeros(round(sr*span))
    indices = np.arange(len(source))
    for u in f.rng.random(count)**curve:
        length = round(sr * f.rng.uniform(*width))
        rate = f.rng.uniform(*rates)
        a = round((len(cloud)-length)*u)
        idx = np.arange(length)*rate
        idx += f.rng.uniform(0, len(source)-idx[-1]-1)
        x = np.interp(idx, indices, source)
        cloud[a:a+length] += np.hanning(length) * x * f.rng.uniform(.47, 1)
    f.add(at, cloud, db, side, min(.41, span*.18), min(.21, span*.17), .17)


def points(f, at, span, count, db, side, keys):
    # Exactly one light per object. Give the last few time to decay.
    n = round(sr*span)
    tail = round(sr*min(span*.32, .39))
    t = np.arange(tail)/sr
    cloud = np.zeros(n+tail)
    for i in range(count):
        pos = (i+f.rng.random())/count
        ix = round(n*pos)
        key = keys[int(np.clip(pos+f.rng.normal(0, .16), 0, .999)*len(keys))]
        phase = tau*t*hz(key)*f.rng.uniform(.998, 1.002)
        x = np.sin(phase)+.21*np.sin(phase*2.033)
        x *= (ease(t/.009) * np.exp(-t/f.rng.uniform(.029, .101)))
        cloud[ix:ix+tail] += x * f.rng.uniform(.35, 1)
    f.add(at, cloud, db, side, .032, .22, .33)


def satellite(f):
    # Lower cloud first. The reflection catches the ignition .28 s in.
    current(f, -.34, 3.09, -24, (.22, -.18), 42, 166, .49, 2.2)
    f.thump(.28, 62, -21.8, .06, .22)
    f.add(.23, sample("spark", .54, band=(160, 3980)), -29, -.26, .053, .65)
    current(f, .23, 2.39, -23.6, (-.46, .24), 109, 2360, .39, 8.2)
    pass_by(f, 1.16, 2.77, -23.8, (-.44, .47), 1620, 57)
    f.gust(2.62, -25.1, (.55, -.46), .79, (198, 5750))
    sweep(f, 2.52, .73, -32.3, (.39, -.14), 69, 76)
    f.add(3.18, take("reach", .96, 275, 6900), -27.6, (.11, -.29))
    f.add(3.19, sample("sheet", 1.58, band=(380, 6700)), -30.8, (-.32, .37))
    seat(f, 3.8, -27.6, .21, 330, hard=.92)
    f.ring(4.18, 88, -25.6, .27)
    f.gleam(4.04, 1.08, -30.3, (.24, -.16), 81)
    # A continuous band of light travels across the board. The four
    # edges brighten within that sound, without restarting it each time.
    marks = cues()
    open_at, clear, close_at, shut = marks.scan
    bloom(f, 4.91, 2.36, -28.4, (.04, .36), [50, 57, 66, 74, 81], .49)
    f.gleam(open_at, clear-open_at, -27.8, (-.23, .46), 74)
    glints = sorted((at+f.rng.uniform(-.49, .16), 0) for at in marks.charges for _ in range(23))
    flecks(f, glints, -28.5, (.27, -.08), [62, 66, 71, 74, 78, 79, 83, 86, 90], .38)
    for at, key, pan in zip(marks.charges, [66, 67, 71, 76], [.31, .49, .19, -.16]):
        f.gleam(at-.33, .81, -34.6, (pan, .18), key)
    bloom(f, close_at-.3, 2.42, -30.1, (.1, -.3), [40, 47, 55, 62, 66, 69], .47)
    f.gleam(close_at, shut-close_at, -29.1, (.48, -.12), 76)
    current(f, 11.18, 1.82, -28.7, (.26, -.23), 146, 2170, .59)
    f.ring(12.49, 81, -27, .12, .73)


def firefly(f):
    # Follow the near and far passes *inside* the bell. The wing beat
    # is sampled from the same hinge as the drawing. At the back, only
    # its filtered reflection in the glass carries through the room.
    marks = cues()
    x, z, phase = np.transpose(marks.wings)
    t = sec(6.64)
    near = .5+.5*trace(t, 6.64, z)/23.4
    turn = trace(t, 6.64, phase)
    sides = .23+.013*trace(t, 6.64, x)
    stroke = (.5+.5*np.cos(turn-.22))**3
    down = (.5+.5*np.cos(turn-3.27))**3
    sweep = (.32+.68*near)*(.19+.81*stroke+.47*down)
    wing = 1.79*f.air(t, 249, 1260)+near*f.air(t, 1830, 5430)
    f.add(5, wing*sweep, -32.2, sides, .48, .78)
    # Excite the jar's resonances with the flutter; no open-air buzz.
    air = f.air(t, 85, 1870)*sweep
    tone = np.zeros(len(t))
    for key, weight, width in [(62, 1, 49), (69, .67, 64), (81, .21, 93)]:
        b, a = signal.iirpeak(hz(key), width, fs=sr)
        glass = signal.lfilter(b, a, air)
        tone += weight*glass/np.std(glass)
    f.add(5, tone, -34.4, sides*.61, .33, .64, .136)
    for (at, pos), key in zip(marks.gleams, [86, 81, 86]):
        side = .24+.0019*(pos-500)
        f.gleam(at-.217, .504, -31.4, side, key)
    bloom(f, 5.038, 1.4, -28, (.09, .33), [47, 54, 62, 71, 78], .26)
    f.ring(5.26, 78, -31.1, .24, .89)
    # Seven saved web pages orbit one another. They catch the same
    # moving band of light. The last window expands into the library.
    luster(f, 5.39, 1.38, -33.1, (-.12, .38), [74, 78, 81, 86, 90], 14)
    for i in range(6):
        center = 10.9-(5-i)*tau/(7*1.01)
        f.gleam(center-.49, .98, -36.4, (-.03, .39), (81, 74, 86, 83, 81, 76)[i])
    f.gust(11.53, -30.1, (.39, -.07), .68, (119, 2580))
    pass_by(f, 11.813, 1.34, -26.9, (.19, -.12), 1470)
    f.gleam(10.48, 1.74, -32.8, (.38, .03), 81)


@lru_cache(maxsize=1)
def cues():
    # The player and the mix must agree even if we change the arrangement
    # of the shelves later. Keep the animation as the only clock.
    script = Path(__file__).with_name("october-cues.mjs")
    return SimpleNamespace(**json.loads(subprocess.check_output(
        ["node", "--experimental-strip-types", str(script)])))


def flecks(f, marks, db, side, keys, tail=.142, material=None):
    """One glint or brush of fabric per animated object, down to a sample."""
    start, stop = marks[0][0], marks[-1][0]
    cloud = np.zeros(round(sr*(stop-start+tail+.01)))
    t = sec(tail)
    if material is not None:
        indices = np.arange(len(material))
    for at, _ in marks:
        age = (at-start)/(stop-start)
        if material is not None:
            speed = f.rng.uniform(.52, 1.06)
            offset = f.rng.uniform(0, len(material)-sr*tail*speed)
            sound = np.interp(offset+t*sr*speed, indices, material)
            sound *= np.sin(np.pi*t/tail)**2
        else:
            # This is one continuous wash of overtones. No attack clicks
            # or individual note changes interrupt the musicians.
            index = round(np.clip(age+f.rng.normal(0, .144), 0, 1)*(len(keys)-1))
            phase = tau*t*hz(keys[index])*f.rng.uniform(.997, 1.003) + f.rng.random()*tau
            sound = np.sin(phase) + .13*np.sin(phase*2.003)
            sound *= ease(t/.014)*ease((tail-t)/.067)*np.exp(-2.97*t/tail)
        i = round((at-start)*sr)
        cloud[i:i+len(t)] += f.rng.uniform(.36, 1)*sound
    # Finish the move when the last object lights, letting its tail
    # decay in place instead of dragging the whole pass out of sync.
    pan = np.interp(np.arange(len(cloud))/sr, [0, stop-start], side)
    f.add(start, cloud, db, pan, .031, tail*.51, .29)


def swell(f, at, note, db, reflection=-6.3):
    """A deep arrival with a warm edge on phone speakers and a long tail."""
    t = sec(2.37)
    phase = tau*hz(note)*(t+.011*(1-np.exp(-t/.033)))
    felt = np.sin(phase)+.71*np.sin(2*phase+.31)+.39*np.sin(3.002*phase)
    felt += (.31*np.sin(4*phase)+.19*np.sin(6*phase))*np.exp(-4.3*t)
    f.add(at, felt*np.exp(-2.64*t), db, 0, .012, .46, .094)
    for sign in (1, -1):
        # High, fast initial reflection off the glass. The lower response
        # travels the full width of the hall before reaching the listener.
        side = (.08*sign, .83*sign)
        air = f.air(t, 130, 5480)*np.exp(-7*t)+1.7*f.air(t, 64, 471)*np.exp(-1.98*t)
        f.add(at+.009, air, db+reflection, side, .021, .39, .24)


def trace(t, span, values):
    return np.interp(t, np.linspace(0, span, len(values)), values)


def library_shot(f):
    # The ten August lights leave in a spiral. Their pale upper harmonics
    # follow the camera; the melody belongs to the solo piano.
    marks = cues()
    touches = [(at, x[0]) for at, _, _, x in marks.lights]
    flecks(f, touches, -34.8, (.29, .43), [78, 81, 83, 86, 90, 93], .487)
    grains(f, 22.62, 2.23, 57, -34.4, (.36, .21),
           take("fibre", 1, 296, 3300), (.078, .239), (.41, .93))
    for i, (_, start, end, path) in enumerate(marks.lights):
        t = sec(end-start)
        pan = trace(t, end-start, path)
        v = abs(np.gradient(pan))*sr
        bow = f.air(t, 12, 37)
        key = [74, 81, 83, 86, 88, 93, 81, 86, 90, 93][i]
        tone = np.sin(tau*hz(key)*t+.22*np.sin(9*t+i))
        sound = bow * tone * (.31+np.minimum(.97, v)) * np.sin(np.pi*t/(end-start))
        f.add(start, sound, -41.1, pan, .129, .314, .32)
    pass_by(f, 25.89, 2.34, -32.6, (.37, -.23), 2070, 128)
    bloom(f, 24.96, 2.93, -31.8, (.29, -.12), [45, 50, 57, 62, 69, 74])
    # The iris unlocks. A low cast-metal response moves out through the
    # room under the much lighter individual leaves of the mechanism.
    start, stop = marks.openAt, marks.clearAt
    f.add(start-.352, sample("bolts", .54, .873, 1.42, (146, 3290)), -29, .05, .172, .37)
    seat(f, start, -24.6, .05, 123, .143, .43)
    f.thump(start, hz(30), -22.4, .04, .224)
    span = stop-start
    for sign in (-1, 1):
        side = (.02*sign, .65*sign)
        grains(f, start+.11, span, 140, -30.8, side, take("spring", 1, 77, 1593),
               (.17, .365), (.23, .57))
        current(f, start+.1, span, -30.1, side, 53, 218, .46)
    f.add(start+.36, take("metal", -.491, 395, 2082, end=1.24),
          -36.3, (.01, .38), .432, .44, .36)
    bloom(f, start+.52, span-.34, -31.9, (.18, -.27), [50, 57, 62, 66, 74], .39)
    seat(f, stop, -27.7, 0, 146, .12, .29)


def deluge(f):
    """A falling column tips into a breaker. Let paper be the loudest
    material; avoid either a cut to surf or a sequence of office noises."""
    marks = cues()
    vellum = take("fibre", 1, 263, 5040)
    newsprint = sample("sheet", band=(220, 6300))
    for i, (at, x) in enumerate(marks.manuscript):
        # The three leading proofs fly right past the lens.
        side = (.1*x, (-.62, .51, -.56)[i])
        nearest = 30.946+.19*i
        f.add(at, sample("sheet", .67+.08*i, .03, .485, (213, 4280)), -30.1,
              (0, side[0]), .087, .139)
        pass_by(f, nearest, .69-.073*i, -24.9, side, 3200, 142)
        f.add(nearest-.22, take(("file", "stack", "card")[i], .68+.083*i, 196, 5330,
                               .063, .481), -27-.28*i, side, .061, .177)
    # One real rustle at each release, with longer strokes around the
    # near face of the wave. Work in perspective and retain a deep floor
    # for a small number of echoes off the far side of the building.
    for sign in (-1, 1):
        front = [p for p in marks.lift if (p[1] < 0) == (sign < 0)]
        flecks(f, front, -28.4, (.08*sign, .74*sign), (), .156, newsprint)
        current(f, 29.24, 4.38, -29.3, (.19*sign, .71*sign), 74, 1244, .52)
        current(f, 31.82, 6.93, -28.9, (.51*sign, -.44*sign), 77, 638, .465, .68)
        grains(f, 32.56, 6.12, 310, -28.8, (.27*sign, .86*sign), vellum,
               (.141, .43), (.37, 1.19), 1.26)
        grains(f, 33.73, 4.84, 154, -29.1, (-.78, .79), newsprint,
               (.151, .411), (.69, 1.47), .75)
    for at, x, distance in marks.crest:
        if distance >= 5:
            continue
        duration = .49-.048*distance
        t = sec(duration)
        rate = f.rng.uniform(.72, 1.37)
        ix = f.rng.uniform(.149, 2.08)+t*rate
        a = np.interp(ix, np.arange(len(vellum))/sr, vellum)
        pan = np.clip(.62*x+.37*(t/duration-.5), -.89, .89)
        f.add(at-duration/2, a*np.hanning(len(a)), -29-3.8*(distance-2.4),
              pan, .042, .084, .113)
    # Pressure reaches the floor before the spray bends over the camera.
    swell(f, 31, 35, -21.1, -8.9)
    pass_by(f, 32.717, 1.68, -25.6, (.58, -.56), 1830, 79)
    bloom(f, 32.8, 2.95, -30.4, (-.4, .31), [43, 50, 57, 62, 74], .63)
    swell(f, 34.68, 26, -22.1, -9.1)
    pass_by(f, 35.31, 2.92, -24.7, (-.62, .71), 2860, 131)
    luster(f, 34.26, 2.39, -31.9, (-.84, .41), [69, 74, 78, 81, 83, 88, 93], 24)
    current(f, 35.48, 3.25, -27.1, (-.77, .41), 282, 3248, .61)
    pass_by(f, 37.366, 1.72, -24.1, (.53, -.17), 2440, 116)
    current(f, 37.74, 1.065, -28.3, (.42, .03), 85, 851, .76)
    f.ring(38.8, 81, -35.8, .06, 1.24, reverse=True)

    # Leave an intake of breath. First light crosses the seven precisely
    # as the downbeat arrives. Three figures resolve to a single D.
    swell(f, 39, 26, -19.3, -6.3)
    flecks(f, marks.count, -25.3, (-.72, .77), [69, 74, 76, 78, 81, 86, 90, 93], .319)
    current(f, 38.964, 1.68, -30.2, (-.72, .74), 770, 8380, .63)
    bloom(f, 39, 2.71, -27.2, (-.26, .24), [38, 50, 57, 62, 69, 76], .16)
    f.ring(40.5, 86, -35.2, .54, 1.97)
    current(f, 39.28, 5.72, -35.4, (-.24, .17), 82, 524, .37)
    # Now the leaves of the figures blow into orbit round the clock.
    flecks(f, marks.escape, -31.9, (-.76, .69), (), .245, vellum)
    for sign in (-1, 1):
        side = (.77*sign, -.27*sign)
        current(f, 43.94, 2.76, -28.1, side, 74, 1317, .52)
        grains(f, 44.08, 2.69, 93, -31.7, side, newsprint, (.112, .358), (.41, .89))
    pass_by(f, 45.084, 1.75, -25.9, (.48, -.29), 2640, 127)
def hours(f):
    marks = cues()
    start, stop = marks.hours[0], marks.hours[-1]
    # The clockwork turns, with neither an independent click track nor
    # a note for every tooth. Compute speed and azimuth from the hands.
    t = sec(stop-start)
    turns = trace(t, stop-start, marks.hoursPath)
    rate = np.gradient(turns)*sr
    motion = rate/rate.max()
    pan = .24+.42*np.sin(tau*turns)
    gear = sample("board", .38, band=(110, 1830))
    idx = sr*2.26*turns
    rolled = np.interp(idx, np.arange(len(gear)), gear)
    f.add(start, rolled*motion, -32.3, pan*.66, .14, .071)
    sweep = f.air(t, 127, 1790)*(.18+.82*np.sin(np.pi*turns)**4)
    f.add(start, sweep*motion, -30.3, pan, .11, .09)
    for i, at in enumerate(marks.hours):
        last = i == 3
        seat(f, at, -23.9 if last else -29.1, .24, 185 if last else 238, .069, .53)
        if last:
            f.add(at-.059, sample("catch", .79, .017, .318, (109, 3740)), -27.9, .23)
        else:
            f.add(at-.034, sample("switch", .61+.034*i, end=.104, band=(156, 2410)),
                  -33.4, .23, .005, .065)
    f.gleam(stop-.09, 1.35, -31.2, (.18, -.1), 81)
    # One heavy pivot. The teeth wind into the lighter enamel mosaic.
    flip, end = marks.turnover
    pass_by(f, (flip+end)/2, end-flip, -25.2, (.41, -.26), 1890, 83)
    f.add(flip, sample("bolts", .6, .58, 1.985, (117, 2370)), -30.7, (.19, -.11), .4, .27)
    current(f, flip+.08, end-flip-.08, -29.4, (.34, -.22), 63, 312, .56)
    seat(f, end, -28.1, .21, 185, .08, .26)


def colors(f):
    marks = cues()
    flecks(f, marks.enamel, -29.1, (-.61, .68), (), .113, take("tiles", 1, 360, 5270))
    flecks(f, marks.enamel, -32.7, (-.58, .7), [74, 78, 81, 86], .264)
    at = marks.contact
    seat(f, 55.84, -27.1, .04, 273, .062, .52)
    current(f, 55.84, .93, -33.1, (-.03, .32), 210, 3160, .43)
    seat(f, 56.77, -29.3, .32, 346, .061, .44)
    # A fine tool drawing an arc. Let the sound ease back when it turns
    # around, then hear the two pins meet their matching teal tiles.
    t = sec(at-56.77)
    arc = trace(t, at-56.77, marks.compass)
    rate = np.abs(np.gradient(arc))
    side = .04+.44*np.cos(arc)
    rail = f.air(t, 230, 1430)+.28*f.air(t, 2700, 5540)
    f.add(56.77, rail*(rate/rate.max())**.71, -32.1, side, .13, .034)
    f.gleam(57.38, 1.5, -33.6, (.27, .43), 74)
    f.add(at-.041, sample("marble", .92, 0, .157, (166, 3605)), -27.9, .39, .004, .049)
    seat(f, at, -24.9, .37, 294, .074, .47)
    bloom(f, at, 1.78, -31.2, (.38, .01), [50, 57, 62, 71, 74], .16)
    f.ring(at, 86, -32.8, .04, 1.41)
    # Continue the orbit beyond the puzzle, not a static held chord.
    current(f, 60.34, 4.59, -37.4, (.38, -.22), 104, 740, .64)
    grains(f, 62.76, 2.82, 58, -34.1, (-.54, .3), take("fibre", .91, 191, 3730),
           (.086, .33), (.61, 1.1))
    pass_by(f, 64.66, 1.98, -26.1, (.32, -.38), 1640, 96)


def witness(f):
    for i, at in enumerate(cues().recognize):
        side = [-.26, .22, .54][i]
        pass_by(f, at-.325, 1.124, -31.7, (-side, side), 2130, 173)
        f.add(at-.284, take(["card", "stack", "file"][i], .79+.073*i, 159, 4710, .183, .847),
              -27.8, (-side, side), .147, .16)
        f.gleam(at, 1.96, -34.2, side, [74, 83, 86][i])
    # The third paper comes to rest. Keep a quiet pocket for the quote.
    current(f, 67.82, 4.61, -39, (-.25, .26), 94, 436, .37)
    bloom(f, 68.2, 2.26, -35.4, (.13, 0), [45, 50, 57, 62], .31)
    for i, at in enumerate((73.1, 73.4, 73.7)):
        side = (-.33+i*.37, .05)
        f.add(at-.34, sample("sheet", -.97+i*.11, .05, .541, (187, 3660)), -32.8, side, .16, .24)
        pass_by(f, at, .759, -29.9, side, 2910, 151)


def moonrise(f):
    end = cues().conjunction
    for sign in (-1, 1):
        side = (.58*sign, -.19*sign)
        current(f, 72.907, 3.82, -28.7, side, 67, 382, .54)
        grains(f, 73.14, 2.52, 139, -31.8, side, sample("sheet", band=(194, 4580)),
               (.113, .284), (.63, 1.14))
        luster(f, 74.1, 3.493, -32.7, side, [69, 74, 78, 81, 83, 86, 90], 21)
    bloom(f, 74.29, 4.05, -29.8, (.34, -.06), [43, 50, 57, 62, 69], .77)
    # Falling light over the far limb, then all the filaments align.
    f.gleam(77.31, 2.763, -33.7, (-.37, .19), 81)
    current(f, 78.81, end-78.81, -29.6, (.42, -.17), 73, 521, .62)
    for sign in (-1, 1):
        f.gleam(end-1.27, 1.47, -33, (.72*sign, .11), 74+5*(sign == 1))
    swell(f, end, 26, -24.3, -9.7)
    f.ring(end, 86, -32.4, .14, 1.416)


def strip(f):
    marks = cues()
    stop, gap = marks.closing, marks.remaining
    bloom(f, 81.927, 2.15, -29.4, (-.07, .15), [50, 57, 62, 66, 74], .41)
    f.gleam(82.22, 1.54, -32.3, (.24, .03), 81)
    # Two crystal edges close by one eighth each as the bound tightens.
    # Track the actual speed of the carriages. When both stop, the open
    # space rings out from the centre to the glass and back again.
    t = sec(stop-84)
    bound = trace(t, stop-84, marks.bound)
    speed = np.maximum(0, -np.gradient(bound))
    for sign in (-1, 1):
        side = (.81*sign, .27*sign)
        key = 74 if sign < 0 else 81
        air = f.air(t, 166, 1300)+.19*f.air(t, 1640, 3900)
        f.add(84, air*(.14+.86*speed/speed.max()), -32.7,
              (.76-.43*(1-bound)*4)*sign, .19, .081)
        f.gleam(84, stop-84, -35.8, side, key)
        seat(f, stop, -29.4, sign*.32, hz(key-24), .092, .16)
        f.gleam(gap-.09, 1.13, -34.1, (0, .51*sign), 76)
        f.gleam(gap+1.04, 1.43, -35.1, (.51*sign, .06), 81)
    f.ring(stop, 86, -32, 0, 1.48)
    bloom(f, stop, 1.74, -30.2, (.21, -.06), [47, 54, 59, 62, 66], .17)
    f.gleam(94.67, 1.73, -34.8, (.05, -.07), 74)
    bloom(f, 96.391, 1.39, -32.3, (.12, .24), [50, 57, 62, 69], .22)
    # One upstroke for each illuminated number. Run the bow across
    # four strings in the changing D and G chords, with overlapping tails.
    bowing = [(69, -28.7), (74, -30.1), (78, -33.2), (83, -31.9)]
    for (at, x), (key, db) in zip(marks.primeLights, bowing, strict=True):
        t = sec(.92)
        phase = tau*hz(key)*t
        bow = f.air(t, 5, 27)
        tone = ((.96+.21*bow)*np.sin(phase)+.52*np.sin(2.002*phase)
                +.3*bow*np.sin(3.007*phase)+.19*np.sin(4.01*phase)*np.exp(-14*t))
        f.add(at-.024, tone*np.exp(-5.24*t), db, .5*x+.1, .056, .17, .34)


def impression(f, at, name, hit, rate, db, side, hi):
    # Choose one contact per take. The high point of the sound belongs
    # to the frame of impact, after a few milliseconds of the approach.
    onset = .048
    x = take(name, rate, 100, hi, hit-onset, hit+.127)
    f.add(at-onset/rate, x, db, side, .012, .079, .09)


def withdrawal(f):
    marks = cues()
    pass_by(f, 98.31, 1.08, -31.6, (.37, .13), 2850, 127)
    f.add(97.73, take("card", .88, 162, 3610, .24, 1.13), -29.7, (.27, .05), .19, .17)
    start, end = marks.strike
    left, right = marks.revise
    for at, span, pan in [(start, end-start, .12), (left, .119, .22), (left+.15, right-left-.15, .25)]:
        t = sec(span)
        speed = np.sin(np.pi*t/span)
        f.add(at, nib(f, t, speed)*speed**.69, -29.5, (pan, pan+.08), .014, .031, .038)
    # The mistaken proof is stamped first, then its left and right
    # neighbours. Each takes a different path to the same red cover.
    takes = [("card", .11, .058, 3160), ("file", .305, .155, 2150),
             ("fibre", 1.183, .227, 1760)]
    for i, cue in enumerate(marks.returns):
        begin, end = cue["fall"], cue["arrive"]
        t = sec(end-begin)
        u = t/(end-begin)
        x = np.interp(u, np.linspace(0, 1, len(cue["path"])), cue["path"])
        pan = (x-515)*.00257
        impression(f, cue["seal"], "press", (.086, .378, .695)[i],
                   (.84, .78, .72)[i], -30.6, pan[0], 2060)
        seat(f, cue["seal"], -28.1, pan[0], 136-12*i, .038, .27)

        name, pos, delay, hi = takes[i]
        rustle = take(name, 1, 340, hi, pos, pos+.34)
        tip = np.interp(t, np.arange(len(rustle))/sr+delay, rustle, left=0, right=0)
        tip *= ease((t-delay)/.097)*ease((delay+.34-t)/.115)
        body = f.air(t, 165, 919-97*i)
        crease = np.exp(-((u-.549)/.16)**2)+.58*np.exp(-((u-.813)/.09)**2)
        flutter = tip + crease*1.36*np.std(tip)*body/np.std(body)
        f.add(begin, flutter, -34-.62*i, pan, .049, .075, .1)
        impression(f, end, ("stack", "press", "file")[i], (.133, 1.02, .735)[i],
                   (1.11, 1.07, 1.24)[i], -29.8-.35*i, pan[-1], 2260)
    lift, rest = marks.coverTurn
    pass_by(f, (lift+rest)*.5, rest-lift, -35.9, (-.42, -.18), 1230, 125)
    impression(f, rest, "press", .695, .64, -29.2, -.19, 1590)
    seat(f, rest, -27.1, -.19, 118, .087, .26)
    current(f, rest-.11, 2.43, -31.6, (-.21, .24), 130, 1180, .72)


def storm(f):
    for sign in (-1, 1):
        current(f, 34.85, 8.7, -28.8, (.71*sign, -.32*sign), 74, 684, .5, .76)
        current(f, 35.2, 7.55, -31.4, (.45*sign, -.59*sign), 529, 4210, .62, 1.43)
        sweep(f, 36, 1.58, -32, (0, .67*sign), 69, 66+5*sign)
    f.add(35.14, take("river", 1.18, 171, 4580), -27.6, (.26, -.16), 1.04, 1.24)
    sweep(f, 38.6, 2.84, -29.7, (-.39, .14), 78, 71)
    f.thump(41.44, 57, -24.3, .14, .19)
    f.add(41.37, take("spray", .93, 108, 3170, end=1.44), -25, (.14, .39), .092, .62)
    f.gust(43.55, -27.9, (-.22, .52), .57, (156, 2310))


def ultraviolet(f):
    f.ring(44.24, 78, -25.4, -.23, 1.62)
    f.gleam(43.58, 2.5, -28.4, (-.61, .29), 74)
    for sign in (-1, 1):
        side = (.11*sign, .77*sign)
        luster(f, 46.58, 3.57, -27.4, side, [74, 78, 79, 83, 86, 90, 93], 32)
        bloom(f, 45.55, 5.95, -30, side, [50, 57, 62, 66, 69], .51)
    f.add(51.52, take("metal", -.64, 330, 4110, end=.55), -29.9, (.49, -.26))
    pass_by(f, 52.32, 1.46, -24.7, (.64, -.51))
    f.add(52.18, sample("bolts", 1.4, .29, 1.21, (247, 5550)), -29, (-.48, .26))


def monitor(f):
    m = SimpleNamespace(**cues().monitor)
    # Light winds down from the telescope and lands in the first dome.
    luster(f, 51.74, 1.5, -31.8, (.52, .16), [93, 90, 86, 83, 78, 74], 21)
    for i, at in enumerate(m.passes):
        # Model, tool, model. The gear between the two notes catches once.
        watched = at < m.screws[0]["at"]-.2
        for j, (delay, key) in enumerate(((0, 74), (m.passLength, 81))):
            f.ring(at+delay, key, -31.4-.55*max(0, i-1), m.domes[2*j], .72)
        f.add(at+.33, take("tiles", 1.31, 420, 6100, end=.11), -34.6, m.domes[1], .002, .04, .11)
        f.gleam(at+.02, m.passLength, -37.6, (m.domes[0], m.domes[2]), 86)
        # A dry tick from the monitor answers each arrival, until it is gone.
        for delay in (0, .33, m.passLength)*watched:
            small_switch(f, at+delay+.055, -33.8, .4, 1.9)

    # The wings follow the insect across the desk and up to the shelf.
    x, near, phase = np.transpose(m.wings)
    span = (len(x)-1)*.01
    t = sec(span)
    turn = trace(t, span, phase)
    stroke = (.5+.5*np.cos(turn-.22))**3+.52*(.5+.5*np.cos(turn-3.27))**3
    closer = trace(t, span, near)
    level = closer**1.6*ease(t/.5)*ease((span-t)/.34)
    wing = 1.79*f.air(t, 249, 1260)+closer*f.air(t, 1830, 5430)
    f.add(53.7, wing*(.17+.83*stroke)*level, -35.4, .97*np.tanh(trace(t, span, x)), .18, .22, .1)

    # Each screw turns, clears its thread, clips the plinth and lands.
    for i, screw in enumerate(m.screws):
        at, side = screw["at"], screw["x"]
        f.add(at-.205, sample("dial", 1.7+.09*i, .1, .46, (640, 7600)), -31.2, side, .02, .03, .07)
        small_switch(f, at, -28.6, side, 1.5+.06*i)
        for when, db, key in ((screw["clip"], -31.4, 1710), (screw["land"], -29.3, 1290)):
            pan = np.interp(when, [at, screw["land"]], [side, screw["rest"]])
            seat(f, when, db, pan, key*(1+.09*i), .031, .83)
    pass_by(f, m.swing+.24, .46, -31.8, (.41, .32), 1540, 120)

    # Heavy brass meets the desk, hops twice and rolls to rest.
    pass_by(f, m.hit-.13, .37, -28.4, (.37, .72), 2310, 96)
    side = m.roll[0]
    seat(f, m.hit, -21.7, side, 131, .098, .46)
    f.add(m.hit-.012, take("metal", .81, 240, 5200, .01, .72), -27.9, side, .004, .3, .16)
    for at, db in zip(m.bounces, (-27, -31)):
        seat(f, at, db, np.interp(at, [m.hit, m.rest], [side, m.roll[-1]]), 167, .057, .5)
    span = m.rest-m.hit
    t = sec(span)
    speed = abs(np.gradient(trace(t, span, m.roll)))*sr
    grind = f.air(t, 170, 1480)*(1+.45*np.sin(tau*np.cumsum(speed)/sr*31))
    f.add(m.hit, grind*(speed/np.max(speed))**.8*ease(t/.12), -31.3, trace(t, span, m.roll), .05, .1, .12)
    # Its light runs down before the question arrives.
    sweep(f, m.hit+.02, .68, -33.6, (.72, .8), 74, 50, .31)

    # The signs snap up on their hinges. The answer is the heavier one.
    for at, db, pan, rate, note in ((m.asked, -26.2, .13, 1.12, 78), (m.answered, -23.7, .68, .83, 62)):
        f.add(at-.02, take("spring", rate, 160, 5200, end=.42), db-6.4, pan, .003, .16, .13)
        seat(f, at+.035, db, pan, 236*rate, .052, .52)
        # The brass edge has to be heard over the strings.
        small_switch(f, at+.035, db+.9, pan, .92*rate)
        f.add(at+.03, take("metal", 1.52*rate, 1150, 8800, .01, .42), db-.9, pan, .002, .13, .15)
        f.ring(at+.035, note, db-3.6, pan, 1.2)
    f.thump(m.answered+.035, 73, -26.8, .5, .13)
    for i, pan in enumerate((.13, .68)):
        seat(f, m.folded+.23+.12*i, -31.6, pan, 262-31*i, .036, .4)

    # A cloth spine slides out between its neighbours. The same book
    # swings forward and seats before its cover opens.
    f.add(m.pulled, take("card", .86, 180, 3900, .24, .82), -31.4, (.79, .8), .08, .16, .13)
    f.add(61.29, sample("sheet", 1.24), -24.7, (.62, .38))
    seat(f, m.seated, -25.7, .5, 187, hard=.37)


def physics(f):
    # The lead is in contact for 52 ms per check. Vary the pressure
    # with the angle of the two strokes and leave air between rows.
    moments = cues().ticks
    for i, at in enumerate(moments[:-1]):
        col = i % 10
        t = sec(.052)
        long = np.sin(np.pi*t/.052)**1.33
        stroke = long*(.47+.53*abs(np.cos(np.pi*(ease(t/.052)+.15))))
        pencil = nib(f, t, long)
        gain = f.rng.uniform(-1.8, 1.7)+1.2*np.cos(col*.55)
        f.add(at, pencil*stroke, -36.1+gain, .04+.047*col, .004, .006, .014)
    # Two diagonals, then the answer is circled.
    at = moments[-1]
    for start, span, db in [(at, .081, -30.1), (at+.098, .081, -30.1),
                            (at+.179, .361, -34.6), (68.61, .38, -31.8)]:
        t = sec(span)
        speed = np.sin(np.pi*t/span)
        f.add(start, nib(f, t, speed)*speed**.83, db, .41, .009, .025, .036)
    seat(f, 68.58, -28.8, .22, 226, .033, .24)
    f.add(70.28, take("card", 1.47, start=.67), -25, (.28, -.26))
    f.gust(70.45, -28, (.25, -.43), 1.26)


def tip(f):
    current(f, 62.84, 7.49, -36.8, (.23, -.17), 103, 713, .31, .23)
    for i, rate in enumerate((1.27, 1.16, 1.32)):
        seat(f, 63.63+i*.136, -31, -.17, 264*rate, .022, .53)
    small_switch(f, 64.9, -26.2, .17)
    f.add(65, take("card", 1.37, 223, 4700, .26, 1.03), -30.5, (.2, -.12))
    f.add(66.54, sample("sheet", .96, end=.69, band=(294, 6310)), -29.4, (-.2, .26))
    f.add(66.66, sample("catch", .83, band=(152, 4040)), -26.5, .28)
    seat(f, 66.8, -25, .29, 141, .045, .31)


def printer(f):
    voice = sample(str(library/"ready"), band=(175, 7140))
    f.add(70.15, voice, -18.4, -.08, .002, .009, .093)
    # The nozzle coasts into each reversal. Its motor speeds up again
    # through the middle of the next pass.
    t = sec(3.9)
    turn = tau*(.83*t+.058*t*t)
    pan = .4*np.cos(turn)
    speed = np.abs(np.sin(turn))
    phase = tau*np.cumsum(98+194*speed)/sr
    motor = np.sin(phase)+.42*np.sin(2.01*phase)+.19*np.sin(5.01*phase)
    f.add(71.8, motor*(.18+.82*speed) + .31*f.air(t, 312, 3390), -29, pan, .13, .17)
    for i, k in enumerate(np.flatnonzero(np.diff(np.floor(turn/np.pi)))):
        f.add(71.8+k/sr, take("wrist", 1.14+i*.033, 211, 4360, end=.325),
              -32.25, float(pan[k]), .013, .041)
    f.add(75.77, take("reach", 1.5, 194, 5790), -26.2, (-.27, .09))
    seat(f, 76.15, -23.4, .09, 176, .038)
    small_switch(f, 76.15, -27.2, .11, .91)


@lru_cache(maxsize=1)
def fibre():
    # Preserve the fine grain of a real writing sample, but suppress
    # knocks and hand lifts. Only the animation should control pressure.
    lead = sample("graphite", band=(1090, 7580))
    b = signal.windows.hann(round(sr*.018))
    level = np.sqrt(np.maximum(0, signal.fftconvolve(lead**2, b/b.sum(), mode="same")))
    return np.tanh(.71*lead/(level+.023*np.std(lead)))


def nib(f, t, rate):
    grain = fibre()
    offset = f.rng.uniform(0, len(grain)-1.3*len(t)-3)
    indices = offset+np.cumsum(.581+.691*rate)
    line = np.interp(indices, np.arange(len(grain)), grain)
    air = f.air(t, 950, 4580)
    return line*np.sqrt(.25+.75*rate) + .16*air/np.std(air)


def sign(f):
    # Quiet during the flights between strokes, including the short
    # space in the first and third signatures. A fast upstroke has a
    # different timbre from a slow downstroke with weight on the tip.
    for start, end, path in cues().pen:
        t = sec(end-start)
        x, y = np.transpose(path)
        v = np.hypot(np.gradient(x), np.gradient(y))
        speed = trace(t, end-start, v / v.max())
        down = trace(t, end-start, np.gradient(y)/(v+.001))
        pressure = (.78+.22*down)*(.27+.73*speed)
        pan = np.clip((trace(t, end-start, x)-618)/448+.15, -.42, .55)
        # A gold nib is smoother than the pencil in the physics book.
        # Its low, sliding resonance swells on a weighted downstroke.
        stroke = nib(f, t, speed)
        pen = band(stroke, 593, 3270)+.165*stroke
        glide = f.air(t, 431, 1120)
        pen += .645*np.std(pen)*glide*(.75+.25*down)/np.std(glide)
        f.add(start, pressure*pen, -31.3, pan, .011, .021, 0)


def letter(f):
    paper(f, 77.15, -28.3, -.27)
    sign(f)
    seat(f, cues().settle, -28.4, .42, 292, .037, .43)


def scion(f):
    small_switch(f, 84.45, -23.8, .22)
    for sign in (-1, 1):
        # Many joins still sound like one growing action. Each side
        # approaches the centre as the requests come together.
        grains(f, 85, 4.4, 61, -26.7, (.69*sign, .04*sign),
               take("tiles", 1, 172, 4980), (.055, .16), (.78, 1.45), .71)
        points(f, 85.06, 4.29, 27, -29.6, (.32*sign, 0), [69, 74, 78, 81, 86])
    # The two belts become one. A last parcel lands at the centre,
    # its weight briefly exciting the A in the hollow metal deck.
    parcel = take("stack",.96,116,2900,.807,.989)
    f.add(89.371,parcel,-30.3,.07,.012,.081,.087)
    seat(f,89.4,-29.3,.07,168,.046,.26)
    f.resonate(89.4,81,-27.2,.07,.89,parcel,
               [(1,1,.24),(.5,.72,.156),(.25,.59,.203),(2.022,.103,.075)],.009)


def sack(f, at, span, db, side, start, rate, cutoff=219):
    """Cotton moving under the hand or against the plywood."""
    t = sec(span)
    grain = sample(str(library/"twill"), band=(cutoff, 4510))
    # Slow the weave along the same quadratic path as the slide.
    v = 1-t/span
    u = start*sr+np.cumsum(rate*(.44+.76*v))
    fabric = np.interp(u, np.arange(len(grain)), grain)
    f.add(at, fabric*ease(v/.67), db, side, .026, .043, .12)


def filling(f, at, span, db, side, count, speed):
    """Many close, independently damped shifts of grain inside the bag."""
    t = sec(span)
    dust = np.zeros_like(t)
    for _ in range(count):
        j = round((len(t)-1) * f.rng.random()**1.75)
        r = t[:min(round(.023*sr), len(t)-j)]
        touch = f.rng.normal(size=len(r))
        tone = np.sin(tau * f.rng.uniform(980,4020) * speed * r)
        d = f.rng.uniform(.0018,.0049)
        dust[j:j+len(r)] += (tone+.38*touch)*ease(r/.0009)*np.exp(-r/d)
    layer = band(dust, 537, 4680*speed)
    f.add(at, layer, db, side, .009, .053, .094)


def cornhole(f):
    # Cloth leaves the player's hand. In the prediction, the trace
    # travels from the release to the rim in just 1.25 s.
    sack(f, 90.39, .418, -28.2, (-.22,.09), .51, 1.16, 526)
    filling(f, 90.57, .205, -32.4, (-.08,.16), 215, 1.08)
    f.add(90.18, sample("stands", .93, end=6.1, band=(180, 3270)), -33.7,
          (-.14, .28), 1.18, 1.06)
    # A brush of high, airy harmonics follows the projected arc.
    t = sec(1.52)
    u = np.minimum(1,t/1.25)
    bright = np.sin(np.pi*np.minimum(1,u*1.55/1.2))
    trace = f.air(t, 614, 3560) * (.08+.14*bright)
    for i,key in enumerate((76,81,83)):
        motion = np.sin(tau*hz(key)*t+.17*np.sin(t*(12+i*3)))
        trace += motion * (.21-.014*i) * np.exp(-((t-.17-.335*i)/.317)**2)
    f.add(91.7, trace, -31.2, -.24+.75*np.clip(u*1.24,0,1), .09, .47, .28)
    # Servo under load, release rustle, then air travelling with the bag.
    t = sec(.71)
    motor = take("reach", .59, 125, 2370)
    f.add(93.66, motor[:len(t)]*np.sin(np.pi*t/.71)**2, -31.1, (-.28, -.14), .09, .12, .14)
    sack(f, 93.94, .427, -28.2, (-.28,.12), 1.154, 1.29, 302)
    filling(f, 94.086, .212, -31.4, (-.16,.04), 173, .93)
    t = sec(1.18)
    air = f.air(t, 109, 740) + .28*f.air(t, 1020, 2970)
    f.add(94.12, air*(.17+.83*(1-t/1.18)**2), -29.7, (-.16,.37), .069, .19, .13)

    # The bag lands twelve inches down the board, slides to the rim
    # and collapses through the hole. Let the deck ring very briefly.
    at = 95.30
    wood = sample(str(library/"desk"), 1.23, .043, .46, (68, 879))
    f.add(at-(.107-.043)/1.23, wood, -21.7, .29, .01, .18, .21)
    filling(f, at, .24, -28.8, (.29,.36), 338, .84)
    sack(f, at+.004, .35, -27.7, (.29,.43), .004, 1.39)
    f.add(at+.046, sample(str(library/"ribbon"), .72, 1.88, 2.12, (551, 3710)),
          -33.6, (.3,.41), .041, .085, .15)
    sack(f, 95.572, .211, -29.4, (.43,.405), 1.773, 1.431)
    filling(f, 95.637, .223, -30.4, .425, 139, .67)
    t = sec(.283)
    drop = f.air(t, 68, 381)*np.exp(-t/.06)
    drop += .11*np.sin(tau*119*t)*np.exp(-t/.054)
    f.add(95.65, drop, -23.6, .406, .015, .11, .073)
    # The applause follows the bag clearing the lip.
    f.add(95.67, sample("stands", 1.03, 1.24, 2.96, (178, 3890)), -27.4, .15, .16, .78)


def patient(f):
    f.add(114.19, sample("sheet", 1.36), -27.5, (.31, -.21))
    paper(f, 114.5, -26.1, -.21, .9)
    for at, key, side in ((120.25, 244, .42), (120.90, 176, -.42)):
        start = 118.2
        t = sec(at-start)
        turn = ease(t/(at-start))
        flow = f.air(t, 270, 1970)*(.48+.52*np.cos(np.pi*turn*2)**4)
        f.add(start, flow, -33.4, side+.147*np.sin(np.pi*turn), .13, .06)
        seat(f, at, -27.1, side, key, .043, .41)
    impression(f, 121.40, "card", .55, .86, -28.9, .14, 3700)


def hiring(f):
    # A quiet shuffle from each side of the room.
    for at, sign in ((122.6, -1), (124.9, 1)):
        side = (.43*sign, .16*sign)
        f.add(at-.26, take("card", 1.1-.13*sign, 147, 4340), -28.3, side, .08, .33)
        seat(f, at, -26.8, side[0], 192-18*sign, .055, .29)
        grains(f, at+.01, 1.32, 22, -31.3, side,
               take("fibre", 1, 110, 2260, end=2.15), (.078, .19), (.62, 1.15))
    current(f, 126.45, 3.14, -34.6, (.37, -.24), 81, 597)


def php(f):
    f.add(129.19, take("drawer", .83, 132, 1980), -30.1, (.24, -.23), .19, .23)
    f.add(130.76, sample("bolts", -.81, .73, 3.06, (93, 1570)),
          -34.9, (.32, -.31), .24, .17)
    # Only the left calendar moves. Each tick catches a different face
    # on this hinge, midway through a .494 s turn. Its much quieter
    # second contact is the panel settling against the lower half.
    for i, at in enumerate((131.3, 131.95, 132.6, 133.25)):
        side = -.174-.016*i
        rate = (.62,.65,.63,.68)[i]
        hit = (.133,.325,.421,.614)[i]
        flap = sample(str(library/"flap"),rate,hit-.019,hit+.071,(184,3510))
        f.add(at-.019/rate,flap,-30.4,side,.008,.051,.088)
        seat(f,at,-28.9,side,253-9*i,.037,.33)
        # Dry stock displaces a little air as it passes edge on.
        start = (.115,.572,.988,1.759)[i]
        turn = take("fibre",.97,231,3420,start,start+.361)
        f.add(at-.181,turn,-35.8,side,.103,.131,.064)
        seat(f,at+.237,-36.2,side,176+7*i,.026,.19)
    # The broad plaque rotates into view below both calendars.
    f.add(133.54,take("fibre",.96,126,2230,.215,.889),
          -33.1,(.042,-.021),.134,.161,.083)
    seat(f,134.2,-28.8,.02,153,.062,.26)
    current(f, 133.68, 4.14, -36.7, (-.19, .16), 102, 713, .32)


def diagnosis(f):
    f.add(138.27, take("stack", 1.19, 169, 4970), -26.1, (.33, -.21))
    paper(f, 138.5, -24.7, -.22)
    for i, at in enumerate((141.1, 142.4)):
        side = -.23+.47*i
        f.add(at-.23, take("card", .93+i*.19, start=.36, end=1.07), -29.8, (0, side))
        seat(f, at, -26, side, 248+41*i, .038, .47)
        f.gleam(at-.03, .69, -31.2, side, (71, 76)[i])
    f.add(144.37, take("file", 1.41), -28.6, .18)
    for i, at in enumerate((145.8, 147)):
        pan = -.17+.5*i
        impression(f, at, "card", .51, .87+.19*i, -31.6, pan, 2430)
        seat(f, at, -29.4, pan, 179+41*i, .054, .38)


def column(f, at, span, db, side, size):
    # Speed falls to zero when the section reaches its stop. A larger
    # sleeve has a lower starting resonance and a longer mechanical tail.
    t = sec(span)
    velocity = ease(t/.24)*ease((span-t)/.19)
    phase = tau*np.cumsum((114-48*size)+(186+124*t/span)*velocity)/sr
    drive = np.sin(phase)+.47*np.sin(phase*2.014)+.21*np.sin(phase*5.017)
    f.add(at, (drive+.73*f.air(t, 173, 4510))*velocity, db, side)
    f.add(at, sample("bolts", 1.05, .33, .33+span, (119, 2810)), db-1.36,
          (side*.38, side), .12, .18)
    f.add(at+span-.12, take("metal", 1.24-.44*size, 179, 4170, end=.69), db+.62, side, .031, .23)
    seat(f, at+span, db+2.5, side, 186-72*size, .069+.023*size, .77)


def feed(f, start, end, db, side):
    # A pawl drags the paper on tooth by tooth, as fast as the picture
    # moves it. The stock rustles more quietly behind it.
    span = end-start
    rustle = take("fibre", 1.12, 310, 5200, .22, .22+1.12*(span+.1))
    f.add(start-.02, rustle, db-2.5, side, .03, .08, .06)
    teeth = max(4, round(span/.055))
    for i in range(1, teeth):
        # Invert smoothstep: even spacing on the paper, uneven in time.
        u = .5-np.sin(np.arcsin(1-2*i/teeth)/3)
        f.add(start+span*u-.004, sample("switch", 1.42+.05*(i % 3), .01, .153, (900, 7600)),
              db-4.5, side, .001, .02, .04)


def filing(f):
    marks = cues()
    # The shot opens on the filing, so let its pages settle first.
    f.add(145.62, take("card", 1.04), -28.6, (-.2, -.08), .093, .13)
    # A separate stroke for every digit. The second figure is keyed in
    # faster. Each key bottoms out exactly when its cap does on screen.
    down = (.064, .318, .982, 1.686, 1.924, 2.372, 2.574, 2.670, 3.094)
    for i, ((at, pan), hit) in enumerate(zip(marks.keystrokes, down, strict=True)):
        rate = .87+f.rng.uniform(-.04, .05)
        cap = sample("typing", rate, hit-.015, hit+.09, (118, 5200))
        f.add(at-.015/rate, cap, -22.4 if i < 4 else -24.2, .04+pan, .003, .03, .11)
        f.thump(at, 148*rate, -32.5, .04+pan, .03)
    column(f, 148, 1, -27.5, -.29, 0)
    column(f, 149.5, 2.3, -26.4, .31, 1)
    f.thump(151.8, 68, -23.8, .27, .16)
    for start, end, _ in marks.feeds:
        feed(f, start, end, -31.5, .02)
        # The type bar strikes the line as the paper stops.
        small_switch(f, end, -30.5, .02, 1.15)
    # One stroke on a small desk bell for the answer.
    bell = marks.feeds[-1][1]
    f.resonate(bell, 88, -23.2, .05, 1.7, sample("spark", 1.31, .121, .241, (700, 7200)),
               [(1, 1, .52), (2.003, .34, .3), (2.76, .19, .2), (5.41, .08, .1)], .002)
    bloom(f, 150.67, 2.8, -31, (.21, -.21), [52, 59, 64, 69], .54)


def pandoc(f):
    f.add(153.75, sample("sheet", 1.16), -24, (-.31, .29))
    f.gust(154, -25, (.23, -.4), .83)
    for sign in (-1, 1):
        side = (.09*sign, .68*sign)
        points(f, 154, 3.47, 512, -27, side, [66, 69, 74, 78, 81, 86, 90])
        current(f, 153.82, 4.1, -28.7, side, 110, 1670, .49)
    # A narrow point of light passes the others, then expands into an
    # open octave. Keep the D on the frame where it reaches the front.
    # The star follows a curve across the chart. Let the air carry
    # the upward slide, with a little of the chord coming into focus.
    current(f,157.52,.69,-29.6,(-.54,.11),157,2866,.59)
    f.gleam(157.61,.59,-36.2,(-.54,.08),71,15)
    point = sample("spark",1.31,.121,.241,(403,5750))
    f.resonate(158.2,86,-23.3,.08,1.31,point,
               [(1,1,.29),(2.002,.31,.171),(.501,.24,.284),(3.007,.14,.097)],.013)
    f.gleam(158.13, 1.91, -29.7, (.09, .18), 86)
    for sign in (-1, 1):
        points(f, 160, 1.8, 16, -26.2, (.11*sign, .71*sign), [71, 74, 78, 79, 86, 90])
    bloom(f, 160.02, 3.51, -26.5, (.22, -.29), [50, 55, 59, 62, 67], .65)


def bindings(f, at):
    # A close recording of a stack of paper supplies both the initial
    # crack and the long, much lower rumble of the shelves behind it.
    x = take("stack", .43, 51, 3880, .819, 1.127)
    f.add(at, x, -23.6, .08, .003, .17, .11)
    t = sec(2.86)
    for sign in (-1, 1):
        wall = f.air(t, 31, 148)+.39*f.air(t, 152, 511)+.17*f.air(t, 534, 1540)
        impulse = wall*ease(t/.11)*np.exp(-1.88*t)
        echo = signal.fftconvolve(x, impulse)
        f.add(at+.027, echo, -25.3, (.14*sign, .79*sign), .07, .47, .05)


def out_of_shelf(f, start, clear, side, db):
    # The same leather binding twice. Scale the drag so the book clears
    # the shelf just as its front cover comes into view.
    span = clear-start
    slide = sample(str(library/"book"), .492/span, .027, .626, (84, 3110))
    # Keep the grain audible above the brass on small speakers.
    slide += 1.36*band(slide, 740, 2970)
    f.add(start, slide, db, side, .026, .081, .113)
    current(f, start, span+.06, db-1.9, side, 93, 651, .68)


def eth(f):
    marks = cues()
    pull = marks.pull
    out_of_shelf(f, pull["start"], pull["clear"], (.24, .11), -26.2)
    # Only the cover turns here. All the pages are still bound shut.
    pass_by(f, (pull["clear"]+pull["face"])/2, .94, -28.8, (.34, -.17), 1470, 121)
    f.gleam(pull["face"]-.2, 1.19, -33.1, .03, 71)
    for sign in (-1, 1):
        lights = [p for p in marks.flares if (p[1] < 0) == (sign < 0)]
        flecks(f, lights, -31.8, (.02*sign, .68*sign), [74, 79, 83, 86, 90], .266)
    bloom(f, 165.312, 2.51, -28.3, (-.21, .18), [50, 54, 57, 62, 69, 74], .76)
    current(f, 166.096, 1.89, -28.4, (.27, 0), 79, 1150, .81)

    # One downbeat throws the covers apart. The response spreads through
    # the bindings at the speed of the pressure front in the painting.
    at = marks.release
    swell(f, at, 35, -18.6, -11.4)
    bindings(f, at)
    for sign in (-1, 1):
        side = (.02*sign, .83*sign)
        volumes = [p for p in marks.wave if (p[1] < 0) == (sign < 0)]
        flecks(f, volumes, -30.3, side, [62, 66, 71, 74, 78, 79, 83, 86], .327)
        current(f, at+.091, 2.63, -29.9, side, 62, 717, .19)
        current(f, at+.107, 1.71, -31.9, side, 230, 7510, .22)
        # Airborne paper catches the light well after the first impact.
        luster(f, at+.457, 2.91, -33.7, (.83*sign, .19*sign), [83, 86, 90, 93], 11)
    bloom(f, at+.04, 2.861, -28.2, (.12, -.09), [47, 54, 59, 62, 69], .19)

    current(f, 171.51, 5.64, -30.9, (-.36, .23), 73, 940, .59)
    for i, time in enumerate((172.51, 174.16, 175.73)):
        side = (.57-.39*i, -.39+.32*i)
        pass_by(f, time, 1.16, -30.9, side, 1490, 108)
    bookmarks(f)
    f.gleam(184.27, .97, -34.7, (.12, .39), 81)
    # One page of this book turns edge-on, then its landscape fills the frame.
    # The air takes over from the paper as the camera clears the edge.
    f.add(marks.departure, sample("sheet", .57, .19, .471, (217, 2330)),
          -36.9, (.26, .07), .072, .129)
    pass_by(f, marks.edgeOn, 1.42, -29.6, (.29, -.25), 2410, 109)
    f.add(marks.edgeOn-.323, sample("sheet", .74, .06, .561, (235, 3870)),
          -34.1, (.16, -.25), .129, .182)


def crunch(f, at, side, weight):
    # The heel compresses a deep layer. Small cracks travel towards the
    # toes before the boot lifts loose snow.
    t = sec(.47)
    coat = np.exp(-((t-.12)/.084)**2)+.52*np.exp(-((t-.29)/.09)**2)
    ice = band(f.rng.standard_normal(len(t))**3, 273, 5110)
    body = f.air(t, 93, 640)*(1+.46*np.cos(61*t))
    f.add(at, coat*(body+.127*ice), -28.2+weight, side, .004, .065, .04)
    grains(f, at+.02, .37, 19, -27.3+weight, side,
           take("fibre", 1, 520, 6980, end=2.31), (.028, .087), (.51, 1.42))
    f.thump(at+.05, 97, -27.1+weight, side, .066)


def under_fox(bus, db, start=genie_start):
    # Both stems have a two-second pickup. The voice enters 4.1 s into the scene.
    offset = (2+start+3)*sr
    part = bus[offset:offset+3*sr]
    t = sec(3)-1.1
    phrase = np.interp(t, [-.39, .02, 1.1, 1.68], [0, 1, 1, 0])
    part *= 10**(db*phrase[:, None]/20)


def genie(f):
    current(f, 172.68, 4.14, -27.4, (-.52, .24), 72, 1290, .38, .76)
    for at in (173.16, 173.97, 174.82, 175.71):
        f.gust(at, -28.6, (.4, -.38), .77, (112, 1830))
        f.add(at-.09, sample("roll", .69, .28, .62, (96, 1630)), -34.4, .16)
    for sign in (-1, 1):
        current(f, 175.2, 4.95, -30, (sign*.47, -sign*.53), 317, 4010, .29)
        f.gleam(175.31, 1.75, -32.4, (.23*sign, .53*sign), 76+5*sign, 4)
    for i, at in enumerate((176.67, 177.32, 178.01, 178.62, 179.31)):
        crunch(f, at, -.32+i*.16, (-.2, .82, 0, 1.1, -1.11)[i])
    under_fox(f.bus, -4.4, 173)
    voice = sample(str(library/"fox"), band=(102, 9530))
    f.add(177.1, voice, -14.67, -.075, .008, .067, .128)


def coin(f):
    # One flick, then only the air moving over the face of the coin.
    # The pitch changes with each of the six turns. The second contact is a soft rebound.
    x, angle, height = np.transpose(cues().flip)
    t = sec(1.65)
    side = (trace(t, 1.65, x)-425)*.003
    rise = trace(t, 1.65, height)
    tilt = trace(t, 1.65, angle)
    f.add(180.8, take("coin", 1.16, 381, 6580, end=.205), -27.4, side[0], .002, .081)
    air = f.air(t, 220, 1150)*(.62+.38*tilt**2)
    sheen = f.air(t, 1520, 3610)*(.24+.76*(1-tilt**2)**2)
    f.add(180.8, air*(1.18-.77*rise), -32.8, side, .046, .112)
    f.add(180.8, sheen*(1-.41*rise), -37.2, side, .089, .119)
    f.add(182.441, take("coin", .83, 275, 5760, end=.251),
          -28.1, side[-1], .002, .117)
    seat(f, 182.45, -23.9, side[-1], 179, .063, .48)
    seat(f, 182.531, -31.7, side[-1], 237, .033, .34)
    for i, at in enumerate((183.13, 183.79, 184.47, 185.14, 185.89)):
        side = -.41+.2*i
        f.add(at-.13, sample("board", .88+.06*i, .23, .59, (114, 3110)),
              -29.7, (side-.1, side))
        seat(f, at, -25.4, side, 147+13*i, .039, .45)
    # The two halves open, then the pointer crosses the fixed 50% mark.
    pass_by(f, 186.77, 1.22, -32.7, (.02, .46), 1920, 126)
    seat(f, 187.38, -30.6, .16, 134, .058, .38)
    t = sec(1.91)
    pos = trace(t, 1.91, cues().dial)
    slide = f.air(t, 169, 2120)
    f.add(187.57, slide*np.sin(np.pi*t/1.91), -30.6, -.47*np.cos(pos*np.pi), .12, .1)
    f.gleam(188.628, 1.37, -34.3, (.12, .46), 74)
    seat(f, 189.48, -26.8, .43, 244, .069, .41)
    current(f, 191.24, 1.41, -30.8, (.39, -.26), 116, 1630, .54)


def carbon(f):
    for i, (at, span, key) in enumerate(((188.7, 1.7, 81), (190.9, 1.9, 86))):
        sign = 2*i-1
        side = (.11*sign, .51*sign)
        bloom(f, at-.12, span+.42, -27.6+i, side, [key-24, key-12, key-7, key], .71)
        points(f, at, span, 24+i*11, -28.3+i, side, [key-7, key-5, key, key+5, key+12])
        # A brass marker on the left, a smaller glass face on the
        # right. Each retains the pitch of its last moving star.
        edge = (take("metal",1.18,250,5740,.114,.222),
                take("crystal",.88,194,6400,.343,.435))[i]
        modes = ([(1,1,.23),(.498,.56,.215),(2.068,.166,.11),(3.124,.134,.07)],
                 [(1,1,.31),(1.004,.61,.21),(2.488,.092,.104),(3.027,.19,.148)])
        f.resonate(at+span,key,-24.8,side[1],1.31,edge,modes[i],.023)
        f.gleam(at+span-.12, 1.67, -28.7, (side[1], .07*sign), key)
    pass_by(f, 194.48, 1.66, -27.8, (.61, -.31), 1800, 74)


def silk(f, mark, brush, solo=False):
    # Follow the free end of each ribbon. Place one of five real fabric
    # movements at the fastest part of that particular ribbon’s pull.
    at, _, path = mark
    x, y, twist = np.transpose(path)
    t = sec(1)

    def motion(data):
        return np.interp(t, np.linspace(0, 1, len(x)), data)

    pan = np.clip(motion(x)/567, -.81, .81)
    speed = motion(np.hypot(np.gradient(x), np.gradient(y))*(len(x)-1))
    rush = speed/speed.max()
    crest = 1.596 if solo else f.rng.choice([.242, 1.128, 1.614, 2.061, 2.658])
    rate = .54 if solo else f.rng.uniform(.66, 1.14)
    ix = sr*(crest+(t-t[np.argmax(speed)])*rate)
    weave = np.interp(ix, np.arange(len(brush)), brush, left=0, right=0)
    nap = .63+.37*np.abs(motion(twist))
    sound = weave*nap*rush
    db = (-33.3 if solo else -42.4)+10*np.log10(speed.max()/420)
    f.add(at, sound, db, pan, .079, .21, .109)


def bookmarks(f):
    marks = cues()
    first, *rest = marks.silk
    # A single loose ribbon lifts. The wave from the red binding returns,
    # softer and lower, then reaches the other forty-nine points of silk.
    brush = sample(str(library/"ribbon"), band=(251, 5950))
    silk(f, first, brush, solo=True)
    swell(f, marks.answer, 35, -26.6, -16.4)
    for mark in rest:
        silk(f, mark, brush)
    for sign in (-1, 1):
        ribbons = [p[:2] for p in rest if (p[1] < 0) == (sign < 0)]
        side = (.1*sign, .61*sign)
        flecks(f, ribbons, -35.7, side, [59, 62, 66, 71, 74, 78], .374)
        current(f, marks.answer+.02, 2.23, -36.9, side, 121, 1378, .43)
    bloom(f, marks.answer, 2.972, -31.1, (-.09, .13), [35, 47, 54, 59], .39)
    current(f, 179.75, 3.1, -39.7, (.17, -.16), 112, 740, .35)
    # The same book leaves its shelf, sweeps past the camera and lands.
    out_of_shelf(f, marks.leave, marks.change-.285, (.13, .04), -29.6)
    pass_by(f, marks.change, .91, -29.1, (.31, -.19), 1390, 91)
    desk = sample(str(library/"desk"), band=(61, 3260))
    desk += 1.82*band(desk, 544, 2410)
    f.add(marks.landing-.107, desk, -23.4, .12, .036, .203, .12)
    # These are the four quieter leaves behind the opening cover.
    for i, page in enumerate(marks.leaves):
        middle = (page["from"]+page["to"])/2
        rate = .79+.11*i
        a = .055+.037*i
        sound = sample("sheet", rate, a, a+.32*rate, (181, 4170))
        f.add(middle-.16, sound, -38.1-.85*i, (.12, -.31), .096, .13, .107)
    cover = sample(str(library/"book"), 1.09, 2.103, 2.57, (91, 2670))
    f.add(marks.coverRest-.09, cover, -30.8, -.26, .029, .136, .12)


def aurora(f):
    current(f, 203.91, 1.57, -31.4, (-.46, .53), 126, 1780, .62)
    f.gust(204.76, -29.4, (.38, -.54), .53, (117, 3900))
    current(f, 204.69, 3.06, -27.2, (-.49, .45), 74, 1230, .24)
    bloom(f, 205.16, 3.91, -28.2, (-.27, .28), [50, 57, 62, 66, 69], .39)
    marks = cues()
    # Send one prompt up. A little energy in the middle register keeps
    # it audible on a phone without making the replies into alerts.
    send, receive = marks.prompt
    f.gleam(send, receive-send, -28.4, (.47, -.1), 74)
    # A warm reflection in the green light, then three replies on the
    # same notes as the waiting November haiku. Shape each one with a
    # different short breath. Leave room for the texture of the type.
    prompt = sample("air",.8,.279,.356,(297,3980))
    f.resonate(receive,81,-26.6,.09,.91,prompt,
               [(1,1,.27),(1.998,.27,.18),(3.011,.093,.08)],.009)
    bloom(f, receive-.05, 2.41, -30.7, (-.11, .27), [50, 57, 62, 66, 69], .39)
    for at, key, head in zip(marks.replies, [79, 81, 86], [.203,.348,.459]):
        start = at-marks.transit
        f.gleam(start, marks.transit, -33.2, (.08, .44), key-24)
        glow = sample("air",.84,head,head+.081,(320,4910))
        f.resonate(at,key,-24.9,(.36,.22),1.14,glow,
                   [(1,1,.3),(1.0028,.46,.34),(2.004,.29,.12),(3.006,.14,.09)],.014)
        # Let the glow travel along the type, starting only at contact.
        letters = [(at+.039+1.06*i/30, 0) for i in range(31)]
        flecks(f, letters, -31.6, (-.46, -.04), [key-12, key-5, key, key+7], .26)
    star = marks.replies[-1]+1.21
    luster(f, star, 1.66, -30.4, (-.14, .26), [74, 78, 81, 86, 90], 11)
    bloom(f, star+.28, 3.55, -27.8, (.34, -.31), [38, 50, 57, 62, 69, 74], .51)


def perform():
    events = {
        "satellite": (0, satellite), "firefly": (5, firefly),
        "library": (20, library_shot), "deluge": (29, deluge),
        "hours": (45, hours), "colors": (54, colors),
        "witness": (65, witness), "moonrise": (74, moonrise),
        "strip": (82, strip), "withdrawal": (98, withdrawal),
        "storm": (35, storm), "ultraviolet": (44, ultraviolet),
        "monitor": (53, monitor), "physics": (62, physics), "tip": (63, tip),
        "printer": (70, printer), "letter": (77, letter),
        "scion": (83, scion), "cornhole": (90, cornhole),
        "patient": (114, patient), "hiring": (122, hiring),
        "php": (129, php), "diagnosis": (138, diagnosis),
        "filing": (146, filing), "pandoc": (154, pandoc),
        "eth": (164, eth), "genie": (173, genie),
        "coin": (180, coin), "carbon": (188, carbon),
        "aurora": (205, aurora),
    }
    assert {name: mark for name, (mark, _) in events.items()} == {
        row["id"]: row.get("stage", row["start"]) for row in sheet["shots"]
    }
    # Each scene plays in its own stage coordinates, including effects
    # that cross a cut. Reserve enough pre-roll for the earliest shift.
    trim = max(row.get("stage", row["start"])-row["start"] for row in sheet["shots"])
    bus = np.zeros(((2+trim+sheet["duration"])*sr, 2), dtype=np.float32)
    for row in sheet["shots"]:
        mark, play = events[row["id"]]
        delay = trim + row["start"] - mark
        assert delay >= 0
        play(sep.july["Track"](bus[delay*sr:], 20261000+mark))
    bus[-sr:] *= ease((sec(1)[::-1]-.045)/.91)[:, None]
    assert np.isfinite(bus).all()
    return bus[trim*sr:]
