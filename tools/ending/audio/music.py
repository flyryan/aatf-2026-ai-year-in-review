"""The credits' composition, section by section. Beats count from each section.

The five notes are D E F sharp A D. The red line's voice starts on the last of
them and is always one note short of the end. Gold answers it.
"""
import json

import numpy as np

from chorale import line as sing
from stage import Stage, beat, picture, scene, chord, kit_hand, lasts, red, ripple, roll, root as project, sing_line, strike, timpani, unit
import sounds

THEME = (74, 76, 78, 81, 86)


def glass(p, q, n, db, x=0., space=.75, turn=0, body=.9, name="glass"):
    """Skunky's pencil on the rim: the recording from Astra's film."""
    p.hit(q, sounds.rim(turn, n, body), db, x, space, name, n, .8)


# ---------------------------------------------------------------- landing
def landing(s):
    g, r, p = s("gold", 11), s("red", 12), s("band", 10)
    b = lambda t: t/.4                                       # noqa: E731

    def held(name, a, z, n, db, shape, space=.9):
        """One note, as many bows as it needs. `shape` is its loudness by the second."""
        bows = max(1, round((z-a)/3.9))
        for k in range(bows):
            u, v = (a+(z-a)*j/bows for j in (k, k+1))
            x, y = (float(np.interp(w, *zip(*shape))) for w in (u+.3, v-.2))
            p.note(name, b(u), n, db+x, b(v-u)+(.4 if k < bows-1 else 0), slope=y-x, slur=k > 0, release=.5 if k < bows-1 else 1.1, space=space)
    cues = json.loads((project/"art/ending/landing/cues.json").read_text())
    lean, dots, off, on = cues["lean"], cues["dots"], cues["lampOff"], cues["lampOn"]
    # December ends on A. Its last two notes stay in the room when the speaker is
    # gone, never more than two, and wait for their D until he makes the first dot.
    point = cues["paper"][0]
    held("violin-p", 3.6, point+.6, 64, -28.5, ((3.6, -7), (5.8, 1), (11, 0), (point+.6, -10)))
    held("viola-p", 3.4, dots[1]+.1, 57, -25.5, ((3.4, -7), (5.8, 1), (10, 0), (13, 1), (15, 0), (lean["breathIn"]+.1, 3), (lean["breathOut"], 2), (dots[0]-.8, -5), (dots[1], -4)))
    held("cello-p", dots[0]-.2, off+1., 50, -26, ((dots[0], -3), (dots[2], 1), (off+1., -5)))
    held("viola-p", dots[1], off+1.4, 57, -28.5, ((dots[1], -3), (dots[2], 1), (off+1.4, -6)))
    # In the dark, G and D. Nothing else while the willow hangs and the word stands.
    gold = next(f for f in cues["flashes"] if "hold" in f)
    a, z = gold["at"], gold["at"]+gold["hold"]
    held("cello-p", off, 37.4, 43, -25.5, ((off, -4), (a, 0), (z, -.5), (z+1.5, .5), (35, 0), (37.4, -6)))
    held("viola-p", off+.8, 37.2, 62, -27.5, ((off+.8, -5), (a+.4, 0), (z, 0), (z+1.5, .5), (35, 0), (37.2, -5)))
    up = cues["looksUp"]
    held("cello-p", up-.2, on+1., 54, -28.5, ((up-.2, -4), (39, 1), (on-.9, 0), (on+1., -7)))
    held("viola-p", up+.2, on+.8, 62, -29.5, ((up+.2, -3), (39, 1), (on-.9, 0), (on+.8, -6)))
    lands = cues["digit"]["lands"]
    held("cello-p", on-.4, lands+.8, 45, -27.5, ((on-.4, -5), (lands-1., 1), (lands+.8, -5)))
    held("viola-p", on-.2, lands+.6, 64, -29., ((on-.2, -5), (lands-1., 1), (lands+.6, -5)))
    held("cello-p", lands-.2, 53.8, 50, -27.5, ((lands-.2, -3), (lands+1., 1), (50, 0), (53.8, -8)))
    held("viola-p", lands-.1, 53.4, 57, -29., ((lands-.1, -3), (lands+1., 1), (50, 0), (53.4, -8)))
    # Three taps on paper. The note is inside the tap: wood, glass and one key.
    for j, (t, n) in enumerate(zip(dots, (74, 76, 78))):
        glass(g, b(t), n, -31-.4*j, .06, .5, j)
        g.felt(b(t), n-12, -25.5-.3*j, 5.5, space=.6)
        g.box(b(t), n, -29-.4*j, 1., 5., .02, .8)
    # A, when he looks up. Farther away, warmer.
    q = b(up)
    glass(g, q, 81, -31, -.05, .9, 3)
    g.felt(q, 69, -26.5, 9, space=.7)
    g.box(q, 81, -28.5, 1., 7., 0., .95)
    # The fifth note is the digit's. Everybody who is still up plays it.
    q = b(lands)
    glass(g, q, 86, -27.5, .1, .95, 4)
    g.felt(q, 74, -24, 12, space=.75)
    g.felt(q, 38, -31, 12, space=.6)
    g.box(q, 86, -25.5, 1., 8., .03, 1.)
    g.note("harp", q, 62, -30, 8, seat=.3, space=.9)
    g.note("harp", q+.1, 69, -33, 8, seat=.3, space=.9)
    # The dot starts to glow. A bow is already on the string.
    q = b(cues["glow"])
    red(r, [(q, 62, b(cues["end"])-q+6.4)], -29, arc=((q, -7), (q+6, 1)), loud=.42)


# ------------------------------------------------------------------- open
def opening(s):
    p, g, r = s("band", 20), s("gold", 21), s("red", 22)
    # First breath of the long phrase. It climbs, turns and stays on E.
    # It starts low, on the violin's warm strings. In the course of the credits it
    # will climb two octaves, and come back.
    red(r, [(6, 64, 2), (8, 66, 5), (13, 64, 1), (14, 62, 2), (16, 69, 6), (22, 67, 2),
            (24, 66, 3), (27, 64, 1), (28, 62, 2), (30, 59, 2), (32, 64, 7.6)], -25.5,
        arc=((0, -2), (16, 1.5), (24, .5), (38, 2)))
    r.felt(0, 74, -28, 6, space=.7)
    chords = [(0, 8, (38, 50, 57), -38, 2), (8, 8, (43, 50, 59), -36.5, 1.5),
              (16, 8, (42, 54, 57, 62), -35, 1), (24, 8, (40, 52, 59), -34.5, 0),
              (32, 8, (45, 52, 59, 62), -33.5, 3)]
    for q, d, notes, db, slope in chords:
        chord(p, q, notes, db, d+.1, slope, late=.05, release=.6, space=.9)
    # The edge lights up, then the layers of the picture come apart one by one.
    for q, n, db in ((2, 62, -27), (3, 69, -29), (4, 74, -30)):
        g.box(q, n+12, db, 1., 5., .25, .9)
    when = scene("open")
    glass(g, when["edge"]/beat, 86, -33, .3, 1., 1)
    first = round(when["open"]/beat)
    # Twelve panes light up along the hall, .17 s apart.
    for j, n in enumerate((62, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 90)):
        q = (4.4+.17*j)/beat
        g.box(q, n, -31+.2*j, 1., 5., (.15+.05*j)*(-1)**j, .9)
        g.note("harp", q, n-12, -34+.2*j, 3, seat=(.15+.05*j)*(-1)**j, space=.9)
    layers = [(10, 59, 0), (16, 74, .2)]+[(first+j, n, x) for j, (n, x) in enumerate(((66, .4), (69, -.4), (74, .2), (78, -.2), (81, .5), (86, -.5)))]
    for q, n, x in layers:
        g.note("harp", q, n, -28.5, 4, seat=x, space=.8)
        g.box(q+.02, n+12 if n < 74 else n, -31, 1., 4., -x, .9)
    ripple(g, "harp", 24, (52, 59, 62, 67, 71, 74, 71, 67), 1, -30, 0, 3)
    ripple(g, "harp", 32, (45, 52, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88), .5, -31, .22, 2.4)
    for j, (q, n) in enumerate(((0, 38), (8, 43), (16, 42), (24, 40), (32, 45))):
        p.felt(q, n, -28+.5*j, 7.5, space=.5)
    p.swell(40, -40, .8)


# ------------------------------------------------------------------- snow
TYPE = (0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6)       # M a k e _ i t _ s n o w .
KEYS = (67, 71, 74, 71, 62, 76, 74, 62, 79, 78, 76, 74, 71)


def typed(p, q, name, db, octave=0, only=None, **kw):
    for j, (d, n) in enumerate(zip(TYPE, KEYS)):
        if only and j not in only:
            continue
        weight = (1.5, -1, .5, -1, -3, 1.2, 0, -3, 1.5, -1, .5, -.5, 0)[j]
        if name == "box":
            p.box(q+d, n+octave, db+weight, .85, 2.2, .1*(-1)**j, .55)
        else:
            p.note(name, q+d, n+octave, db+weight, .42, release=.12, **kw)


def snow(s):
    p, g, r = s("band", 30), s("gold", 31), s("red", 32)
    top_ = s("lead", 33)
    # Two stiff sticks. A bassoon that can't find the beat, and a bass that can.
    for q, n in ((0, 43), (4, 50), (8, 43), (12, 47)):
        p.note("cello-pizz", q, n, -24.5, .8, release=.22, seat=.2)
    for q, n, d in ((2, 55, .4), (3.1, 50, .3), (4.6, 59, .5), (5.05, 57, .3), (6.9, 50, .4), (8.1, 55, .35), (9.35, 62, .6),
                    (10.1, 54, .3), (11.6, 47, .7)):
        p.note("bassoon", q, n, -26.5, d, release=.08)
    for q in (1, 3, 5, 7, 9):
        p.note("violin-pizz", q, 62, -31.5, .3, release=.12, seat=-.3)
        p.note("violin-pizz", q+.01, 67, -32.5, .3, release=.12, seat=-.22)
    red(r, [(0, 79, 1), (1, 78, .5), (1.5, 76, .5), (2, 74, 1.4), (4, 76, 1), (5, 74, .5), (5.5, 71, .5), (6, 69, 1.5)], -30, loud=.5, seed=31)
    red(r, [(11, 74, .45), (11.45, 76, .45), (11.9, 78, .4), (12.3, 79, .4), (12.7, 78, .4), (13.1, 76, .4), (13.5, 74, 2)], -29, loud=.55)
    # Ten prints in sixteen beats: five against four. The gold line learns the way.
    chord(p, 16, (36, 52, 59, 67), -37, 8, 1.5, late=.04, space=.85)
    chord(p, 24, (43, 50, 59, 66), -36, 8, 2, late=.04, space=.85)
    prints = (55, 59, 62, 64, 67, 71, 74, 76, 79, 83)
    for j, n in enumerate(prints):
        q = 16+1.6*j
        g.note("harp", q, n, -27+.2*j, 2.6, seat=-.5+.11*j, space=.75)
        p.note("violin-pizz" if n > 60 else "cello-pizz", q, n, -31, .5, release=.16, seat=-.5+.11*j)
    sing_line(p, "clarinet", [(16, 67, 3.2), (19.2, 71, 3.2), (22.4, 74, 1.6), (24, 76, 3.2), (27.2, 74, 1.6), (28.8, 78, 1.6), (30.4, 79, 1.6)], -31.5)
    for q in range(16, 32, 2):
        p.note("cello-pizz", q, (36, 43, 48, 43, 43, 50, 55, 50)[(q-16)//2], -28, .7, release=.2)
    # Joints click in, a step at a time.
    joints = (57, 60, 64, 67, 60, 64, 67, 71, 64, 67, 71, 74, 67, 71, 74, 78)
    for j, n in enumerate(joints):
        q = 32+.5*j
        p.hit(q, strike("bars", n, .5, .2), -27+.15*j, -.3+.04*j, .45, "marimba", n, .5)
        if j % 2 == 0:
            p.note("viola-sp", q, n, -33+.2*j, .3, release=.08)
    chord(p, 32, (45, 52, 60), -37, 7.9, 3)
    typed(g, 40, "box", -23.5)
    typed(p, 40, "violin-pizz", -28.5, seat=-.15)
    for q, n in ((40, 38), (42, 45), (44, 50), (46, 45)):
        p.note("cello-pizz", q, n, -25, .8, release=.2)
    chord(p, 40, (38, 50, 57, 60), -37, 7.6, 2)
    # Fur and sleeve. Nobody moves.
    now = scene("snow")
    grow, grown = now["paint"]/beat, now["furred"]/beat
    chord(p, 48, (43, 55, 59, 66, 74), -39.5, 8, 2.5, late=.1, space=1., release=.7)
    up = (43, 50, 55, 59, 62, 66, 67, 71, 74, 78, 79, 83, 86)
    for j, n in enumerate(up):                              # from the paws upwards
        g.note("harp", grow+(grown-grow)*j/(len(up)-1), n, -31+.25*j, 4, seat=.35-.05*j, space=.9)
    g.box(grow, 78, -30, 1., 6., .1, 1.)
    g.box(grown, 90, -29, 1., 5., -.1, 1.)
    # He breathes, and types it.
    typed(g, 56, "box", -21.5)
    typed(p, 56, "violin-pizz", -26, seat=-.18)
    typed(p, 56, "clarinet", -33, only=(0, 2, 5, 6, 8, 10, 12))
    typed(p, 56, "viola-sp", -33.5, -12)
    for j, n in enumerate((45, 0, 52, 45, 50, 0, 38, 42)):
        if n:
            p.note("cello-pizz", 56+j, n, -23.5, .7, release=.2)
    chord(p, 56, (45, 52, 57, 64), -37.5, 4, 4, release=.2)
    chord(p, 60, (38, 50, 60, 66), -35.5, 3.9, 7, release=.12)
    p.swell(64, -34, 1.)
    # Enter.
    q = 64
    p.boom(q, -25, 5, damping=.9)
    timpani(p, q, 43, -26, 0)
    for n in (31, 43):
        p.felt(q, n, -22, 8, space=.5)
    chord(p, q, (31, 43, 50, 59, 66, 74, 81), -29.5, 8.1, 1.5, soft=False, late=.015, space=.85, release=.5)
    chord(p, q+8, (40, 47, 55, 62, 66, 74, 79), -30.5, 4.1, 0, late=.02, space=.85, release=.4)
    chord(p, q+12, (42, 49, 57, 64, 69, 76, 81), -30.5, 4.3, 2, late=.02, space=.85, release=.6)
    sing(p, q, (0, 59, 66, 74), 7.9, -33, "oo", "mf", 2)
    sing(p, q+8, (0, 55, 62, 74), 3.9, -34, "oo", "p", 0, "S")
    sing(p, q+12, (0, 57, 64, 73), 4., -34, "oo", "p", -1)
    ripple(g, "harp", q, (55, 59, 62, 66, 69, 71, 74, 78, 81, 83, 86, 90), .22, -27, -.1, 3)
    # The words he typed, sung slowly: make it snow.
    sing_line(top_, "violin", [(64, 74, 2), (66, 76, 2), (68, 83, 4), (72, 81, 2), (74, 78, 2), (76, 76, 2.2), (78, 73, 2.2)], -22.5, space=.85)
    sing_line(top_, "flute", [(64, 74, 2), (66, 76, 2), (68, 83, 4), (72, 81, 2), (74, 78, 2)], -31, space=.9)
    p.note("horn", 68, 59, -33, 4, slope=1.5, space=.95)
    p.note("horn", 72, 57, -34, 4, slope=-1, space=.95)
    flakes = np.random.default_rng(530)
    t = 65.
    while t < 88:
        n = int(flakes.choice((79, 81, 83, 86, 88, 90, 93, 95)))
        thin = np.interp(t, (65, 68, 78, 88), (0, 2, 0, -8))
        if flakes.random() < .5:
            g.box(t, n, -32+thin+flakes.uniform(-3, 1), 1., 3., float(flakes.uniform(-.7, .7)), .95)
        else:
            g.hit(t, strike("glock", n, .9, .4), -36+thin+flakes.uniform(-3, 1), float(flakes.uniform(-.7, .7)), 1., "glock", n, .9)
        t += float(flakes.choice((.5, .5, 1, 1.5, 1.)))
    for j in range(8):
        p.note("cello-pizz", 64+2*j, (43, 50, 55, 50, 40, 47, 42, 49)[j], -26.5, 1., release=.25)


# ------------------------------------------------------------------- pool
def pool(s):
    p, g, r = s("band", 40), s("gold", 41), s("red", 42)
    top_ = s("lead", 43)
    # B minor, black water. Five frames rise, each a heavier note.
    chord(p, 0, (35, 47, 54), -36, 8, 1, late=.05, space=.9, release=.5)
    chord(p, 8, (31, 43, 50, 59), -35, 6, 1, late=.05, space=.9, release=.4)
    chord(p, 14, (40, 47, 55), -34.5, 6, 1, late=.05, space=.9, release=.4)
    chord(p, 20, (42, 49, 57), -34, 6.2, 1, late=.05, space=.9, release=.4)
    now = scene("pool")
    under, film, eyes = now["under"]/beat, now["film"]/beat, 24.1/beat
    chord(p, 26, (42, 46, 52), -33.5, under-25.8, 3, late=.03, space=.9, release=.3)
    for j, (q, n) in enumerate(zip([round(t/beat*4)/4 for t in now["prints"]], (47, 54, 59, 66))):
        g.note("harp", q, n, -26.5, 5, seat=-.5+.25*j, space=.85)
        p.note("cello-pizz", q, n-12, -26, 1.2, release=.3, seat=-.4+.2*j)
        p.felt(q, n-12, -29, 4, space=.6)
    red(r, [(1.5, 62, 1.5), (3, 64, .6), (3.6, 66, 4.)], -28, loud=.45, arc=((1, -2), (5, 0), (8, -4)), seed=425)
    red(r, [(12, 66, 1.6), (13.6, 62, .4), (14, 64, 2), (16, 66, 2), (18, 67, 2), (20, 69, 3), (23, 66, 1), (24, 64, 2), (26, 61, 2.2), (28.2, 58, under-28.4)], -26, loud=.55, arc=((12, -2), (20, 1.5), (30, 2)))
    # The bow of the camera: down, faster, into the surface.
    ripple(g, "harp", under-4, (90, 88, 85, 83, 82, 78, 76, 73, 71, 70, 66, 64, 61, 59, 58, 54), .25, -31, .35, 1.4, .1)
    p.note("bass", under, 35, -27, 9, slope=-3, release=1.)
    p.felt(under, 23+12, -21, 12, space=.7)
    p.gong(under, -30, -5, 7.)
    # Under water. The plan of the room lights up, small and close. A little
    # frame runs along its path.
    plan, whole, fly = now["plan"]/beat, now["whole"]/beat, now["fly"]/beat
    for q, n in ((plan, 59), (plan+1, 66), (plan+1.75, 71), (plan+2.5, 73), (plan+3.25, 74), (plan+4, 78)):
        g.box(q, n, -22, 1., 6., .3*(-1)**int(q), 1.)
        g.felt(q, n-12, -25.5, 5, space=.8)
    # Far back. The whole hourglass stands still, and the line looks at it.
    chord(p, whole-1.5, (43, 50, 59, 66), -34, 5., 1, late=.06, space=1., release=.5)
    red(r, [(whole-1., 81, 2.1), (whole+1.1, 78, .8), (whole+1.9, 76, 1.2)], -25, loud=.55, arc=((whole-1, -2), (whole+2, 1)), seed=427)
    # It falls into it.
    for j, n in enumerate((78, 74, 71, 69, 66, 62, 59, 57, 54, 50, 47, 45, 43, 42, 40, 38)):
        q = fly-1.5+1.95*(j/16)**.82
        p.note("violin-sp" if n >= 62 else "viola-sp" if n >= 54 else "cello-sp", q, n, -31+.35*j, .25, release=.07, seat=.5-.06*j)
    # Four golden frames go past the lens, and through the fifth the world is
    # there. They are the five notes.
    flight = [(44, (31, 43, 50, 59), 62), (45, (33, 45, 52, 61), 64), (46, (35, 47, 54, 62), 66), (47, (37, 49, 57, 64), 69), (film, (38, 50, 57, 66), 74)]
    for q, notes, n in flight:
        big = q == film
        # The fourth waits until we are through the picture.
        d = 51.2-film if big else film-47.3 if q == 47 else 1.06
        chord(p, q, notes, -29.5+(q-44)*.5, d, 1, soft=False, slur=44 < q < film, late=.01, space=.85, release=.3 if q != 47 else .1)
        for name, octave, db in (("horn-f", 0, -22), ("violin", 12, -24), ("trombone", -12, -28)):
            top_.note(name, q, n+octave, db+(2.5 if big else 0), d, slur=44 < q < film, release=.4 if big else .12, space=.85)
        glass(g, q, min(88, n+12), -24, .6*(-1)**int(q), .9, int(q))
        timpani(p, q, notes[0]+(12 if notes[0] < 35 else 0), -27+(q-44), int(q), q > 44)
        kit_hand(p, q, "foot", -25+.6*(q-44), 10, 0., int(q), .4)
    for j in range(44):
        q = 44+.25*j*(1 if j < 28 else 1)
        if q >= 55:
            break
        root = flight[4 if q >= film else min(3, int(q)-44)][1]
        n = (root[1], root[2], root[3], root[2]+12, root[3]+(0 if j % 2 else 12), root[2])[j % 6]
        db = np.interp(q, (44, 48, 51, 55), (-33, -31, -34, -27))
        p.note("viola-sp" if n >= 54 else "cello-sp", q, n if q < 51 else n+(0, 2, 5, 7)[min(3, int(q-51))], db+(1.2 if j % 4 == 0 else 0), .24, release=.07, seat=.3*np.sin(j*.8))
    # A breath, and we are through the picture.
    roll(p, 47.2, film-.15, 45, -37, -26, .1)
    p.swell(film, -31, .9)
    p.boom(film, -23, 4, damping=1.2)
    ripple(g, "harp", film, (50, 57, 62, 66, 69, 74, 78, 81, 86, 90), .1, -27, -.2, 3)
    sing(p, film, (50, 57, 66, 74), 50.9-film, -29, "oo", "mf", 1)
    # Up the shaft. The water turns to gold.
    chord(p, 51, (45, 52, 59, 62, 67), -31, 2.3, 4, soft=False, release=.25)
    chord(p, 53.2, (45, 52, 57, 62, 67, 71), -28.5, 2.7, 5, soft=False, slur=True, release=.12)
    top_.note("horn-f", 51.2, 69, -26, 2, slope=2, release=.15, space=.9)
    top_.note("horn-f", 53.2, 71, -24.5, 2.6, slur=True, slope=3, release=.12, space=.9)
    roll(p, 53, 55.8, 45, -36, -25, .16)
    p.swell(56, -30, .8)
    # The waterline passes down over his face. Nobody breathes.
    q = 56
    chord(p, q, (45, 57, 64, 69, 74), -35, 6.5, 0, late=.03, space=1.1, release=.2)
    p.note("violin-p", q, 86, -37, 6.4, slope=2, release=.2, space=1.1, seat=-.5)
    p.note("violin-p", q, 81, -37, 6.4, slope=2, release=.2, space=1.1, seat=.2)
    sing(p, q, (0, 57, 64, 74), 6.2, -36, "oo", "p", 2)
    glass(g, 56, 81, -27, -.2, 1., 1)
    glass(g, eyes, 86, -24, .05, 1., 2)
    g.box(eyes, 86, -26, 1., 7., 0., 1.)
    for j, n in enumerate((69, 74, 76, 79, 81)):
        g.note("harp", 57+j*.62, n, -33, 4, seat=.3-.1*j, space=1.)
    red(r, [(57.6, 81, eyes-57.6), (eyes, 86, 62.6-eyes)], -26, loud=.45, arc=((57, -2), (62, 2)), slides=(1,), seed=428)
    # Air.
    q = 63
    p.boom(q, -19.5, 7, damping=1.5)
    timpani(p, q, 43, -20, 1)
    p.crash(q, -26, "ff", damping=3.6)
    p.gong(q, -30, 3, 5.)
    p.swell(q, -28, 1.)
    top = (31, 43, 50, 57, 62, 66, 71, 74)
    chord(p, q, top, -25.5, 4.1, 0, soft=False, late=.006, space=.95, release=.4)
    chord(p, 67, (42, 54, 57, 62, 66, 69, 74), -27, 5., -3, soft=False, slur=True, late=.01, space=.95, release=.8)
    for name, n, n2, db in (("trombone", 50, 50, -29), ("trombone", 57, 57, -30), ("horn-f", 59, 57, -28), ("horn-f", 55, 54, -29), ("tuba", 43, 42, -28)):
        p.note(name, q, n, db, 4.05, slope=0, release=.2, space=.95)
        p.note(name, 67, n2, db-1.5, 4.4, slope=-4, slur=True, release=.7, space=.95)
    sing(p, q, (43, 59, 66, 74), 3.95, -27.5, "ah", "f", 0)
    sing(p, 67, (42, 57, 62, 74), 4.4, -29, "ah", "mf", -4, "TAS")
    ripple(g, "harp", q, (43, 50, 55, 59, 62, 66, 69, 71, 74, 78, 81, 83, 86, 90, 93), .12, -25, -.1, 4)
    # The sweep round the rail, and the tune over it.
    air_line = [(63, 78, 1.5), (64.5, 81, .5), (65, 83, 2), (67, 86, 3.4), (70.4, 83, .8), (71.2, 81, .8)]
    sing_line(top_, "violin", air_line, -22.5, space=.9, arc=((63, 0), (67, 1), (72, -4)))
    sing_line(top_, "violin", air_line, -26, octave=-12, space=.9, arc=((63, 0), (67, 1), (72, -4)), seat=-.2)
    sing_line(top_, "trumpet", air_line[:4], -31, octave=-12, space=.95)
    red(r, air_line, -23, loud=.8, arc=((63, 0), (67, 1), (72, -4)), seed=429)
    # Ten thousand lamps come up out of the water in a slow spiral.
    chord(p, 72, (40, 52, 59, 62, 66), -33.5, 8.4, 2, late=.05, space=.95, release=1.)
    spiral = (52, 59, 64, 66, 71, 74, 76, 78, 83, 86, 88, 90)
    for j in range(40):
        q = 72+.2*j+.004*j*(j % 3)
        n = spiral[(j*5) % 12]
        name = ("box", "harp")[j % 2]
        db = -31+.1*j
        x = float(.7*np.sin(j*.55))
        if name == "box":
            g.box(q, n+(12 if n < 72 else 0), db, 1., 3.5, x, .95)
        else:
            g.note("harp", q, n, db+1, 2.5, seat=x, space=.85)
    red(r, [(73, 79, 1.6), (74.6, 78, 1.6), (76.2, 76, 4.4)], -28, arc=((72, 0), (80, 1)), loud=.42)


# ------------------------------------------------------------------ swirl
def swirl(s):
    p, g, r = s("band", 50), s("gold", 51), s("red", 52)
    chord(p, 0, (40, 52, 59, 62, 66), -35, 8.2, 0, late=.05, release=.5, space=.9)
    chord(p, 8, (36, 48, 55, 59, 66), -34.5, 8.2, 0, late=.05, release=.4, space=.9)
    red(r, [(6, 76, 2), (8, 78, 2), (10, 79, 1), (11, 78, 1), (12, 76, 1.5), (13.5, 74, .5), (14, 71, 1)], -28.5)
    for j, n in enumerate((64, 71, 74, 78, 76, 74, 71, 66)*2):
        g.box(j, n+12, -31-(1 if j % 2 else 0), 1., 3., .4*np.sin(j), .9)
    chord(p, 16, (35, 47, 54, 57, 62), -34, 2.05, 5, release=.06)
    # One stroke through the gold model.
    q = 18
    p.boom(q, -21, 7, -4, 1.2)
    kit_hand(p, q, "lower", -22, 5, .1, 1, .6)
    p.gong(q, -27, -4, 4.)
    for n, name, db in ((28, "bass", -25), (40, "cello", -27), (41, "cello", -30), (34, "trombone", -29), (40, "tuba", -28)):
        p.note(name, q, n, db, 3., slope=-6, release=.5)
    red(r, [(17.7, 86, .3), (18, 83, .25), (18.25, 78, .25), (18.5, 71, .25), (18.75, 64, .6)], -23, loud=.95)
    for j, n in enumerate((79, 76, 73, 70, 67, 64, 61, 58, 55, 52, 49, 46)):      # it comes down
        p.note("viola-sp" if n > 57 else "cello-sp", 19+.42*j, n, -29-.35*j, .3, release=.08, seat=.4-.07*j)
    # Eight streets. One player puts the instrument down on every beat.
    # From the outside in, so that the last one is a voice and not a rumble.
    lights = [(59, "viola-p"), (64, "violin-p"), (52, "cello-p"), (55, "viola-p"), (47, "cello-p"), (67, "violin-p"), (40, "bass-p"), (71, "violin-p")]
    for j, (n, name) in enumerate(reversed(lights)):
        out = 24+j if j < 7 else 32.4                        # the last one waits a moment
        p.note(name, 19.5, n, -34.5, out-19.5+.02, slope=0, release=.05, space=.55, lean=.1)
        last = j == 7
        p.note("harp", out, n, -29.5 if last else -29, 1.7 if last else .9, release=.7 if last else .12, seat=.5-.14*j, space=.9 if last else .45)
        p.note("cello-pizz" if n < 60 else "violin-pizz", out, n, -30, .4, release=.09, seat=-.5+.14*j, space=.4)


def windows(s):
    """Out of the last ring: one, ten, a hundred, ten thousand."""
    p, g, r, top_ = s("band2", 55), s("gold2", 56), s("red", 52), s("lead", 57)
    glass(g, 34.5, 86, -21, 0., .8, 1)
    g.box(34.5, 86, -22, 1., 8., 0., 1.)
    ten = (74, 78, 81, 86, 83, 90, 88, 93, 81, 95)
    for k, n in enumerate(ten):
        q = 38+.2*k
        x = -.8+1.6*k/9
        (glass if k % 3 == 0 else lambda p, q, n, db, x, *a: p.box(q, n, db, 1., 3., x, .95))(g, q, min(n, 88) if k % 3 == 0 else n, -26, x)
    rng = np.random.default_rng(10000)
    pools = ((74, 78, 81, 83, 86, 88, 90, 93), (71, 74, 78, 79, 83, 86, 90, 91), (69, 73, 76, 81, 83, 85, 88, 93), (71, 74, 78, 81, 83, 86, 90, 93))
    waves = {}

    def spark(n, kind):
        if (n, kind) not in waves:
            if kind == 0:
                waves[n, kind] = unit(strike("glock", n, .5, .3))
            elif kind == 1:
                from desk import tine
                waves[n, kind] = tine(n, .9, n, 1.)
            else:
                from pit import player
                waves[n, kind] = player("harp" if kind == 2 else "violin-pizz", n, .5, .2, False, 0, 0., 0.)[1].mean(axis=1)
                waves[n, kind] = unit(waves[n, kind])
        return waves[n, kind]
    from stage import onset, sr
    q, count = 40., 0
    while q < 63:
        # notes a second: twenty at first, four hundred when it turns
        rate = np.interp(q, (40, 42, 44, 48, 56, 60, 63), (25, 90, 300, 420, 420, 120, 6))
        # They stay above the tune and out of its way.
        aside = float(np.interp(q, (43, 45, 58, 60), (0, -4, -4, 0)))
        q += rng.exponential(1/rate)/.4
        pool_ = pools[int(np.clip((q-44)//4, 0, 3))]
        n = int(rng.choice(pool_))-(12 if q < 44 and rng.random() < .25 else 0)
        kind = int(rng.choice(4, p=(.22, .38, .28, .12)))
        w = spark(n, kind)
        turn = .85*np.sin(2*np.pi*(q-44)/np.interp(q, (44, 50, 60), (9, 4, 4))+rng.normal(0, .5))
        db = -26-10*np.log10(max(rate, 25)/25)*.8+rng.normal(0, 2.4)+aside
        g.play(q, w, db, float(np.clip(turn, -.95, .95)), .8, onset(w)/sr)
        count += 1
    print("whirl", count, "notes")
    # The wave underneath: G, A, B minor, G, and back to a single line.
    walls = [(44, 4, (31, 43, 50, 59), -30, 5), (48, 4, (33, 45, 52, 61), -27.5, 1), (52, 4, (35, 47, 54, 62), -27, 1),
             (56, 7.5, (31, 43, 50, 59), -27.5, -15)]
    for q, d, notes, db, slope in walls:
        chord(p, q, notes, db, d+.1, slope, soft=False, late=.01, space=.9, release=.35, slur=q > 44)
    for q, v, d in ((44, (0, 55, 62, 0), 3.9), (48, (45, 57, 64, 0), 3.9), (52, (47, 59, 66, 0), 3.9), (56, (43, 59, 66, 0), 6.5)):
        sing(p, q, v, d, -32+(2.5 if q > 44 else 0), "ah", "mf" if q < 52 else "f", 3 if q < 52 else -3, "TAS" if q > 44 else "")
    run = (62, 66, 69, 74, 78, 81, 78, 74)
    for j in range(72):                                     # strings turn round a centre, three to the beat
        q = 44+j*2/9 if j < 0 else 45+j*.2083
        shift = (0, 0, 2, 0, 0)[min(4, int((q-44)//4))]
        n = run[j % 8]+(0 if 48 > q or q >= 52 else (-1, -2, 0, -1, -2, 0, -2, -1)[j % 8])+0*shift
        db = np.interp(q, (45, 49, 58, 60), (-38, -34, -34, -40))
        p.note("violin-sp", q, n+12 if n < 74 else n, db+(1.5 if j % 8 == 0 else 0), .24, release=.07, seat=float(.6*np.sin(j*.785)))
        if j % 2 == 0:
            p.note("viola-sp", q, n-12, db-1, .3, release=.08, seat=float(-.6*np.sin(j*.785)))
    for j, (q, n) in enumerate(((44, 43), (48, 45), (50, 45), (52, 47), (54, 47), (56, 43))):
        timpani(p, q, n, -26+.4*j, j)
        p.boom(q, -24, 6)
    p.crash(48, -30, "mf")
    p.swell(48, -31, 1.)
    turn_ = [(44, 74, 1.5), (45.5, 76, .5), (46, 78, 2), (48, 81, 3), (51, 83, 1), (52, 86, 3), (55, 85, 1), (56, 83, 2), (58, 81, 1.4)]
    sing_line(top_, "horn-f", turn_, -22, octave=-12, space=.9, arc=((44, -.5), (48, 0), (52, 1), (59, -3)))
    sing_line(top_, "violin", turn_, -23.5, space=.88, arc=((44, -.5), (48, 0), (52, 1), (59, -3)))
    sing_line(top_, "violin", turn_, -28, octave=-12, space=.88, seat=-.2, arc=((44, -.5), (48, 0), (52, 1), (59, -3)))
    # Everything that is left lies down in one line.
    red(r, [(59, 81, 5.6)], -25.5, arc=((59, 2), (64, -4)), loud=.6)


# ------------------------------------------------------------------ music
def music(s):
    """The three recordings are laid in by the mix, untouched, at their own 132
    beats a minute. The credits' players only bring them in and take them out."""
    from july import END, START, beat as pulse
    p, g, r = s("band", 60), s("gold", 61), s("red", 62)
    b = lambda t: t/.4                                       # noqa: E731
    red(r, [(0, 69, 1.8), (1.8, 66, 1.), (2.8, 64, 1.), (3.8, 62, 4.6)], -27, loud=.5, arc=((0, 1), (8, -5)))
    chord(p, 0, (0, 50, 57, 62), -40, b(START)-.3, -5, late=.05, space=.95, release=.5)
    for k in range(7, 0, -1):                                # somebody is already counting, in the other tempo
        t = START-k*pulse
        p.note("cello-pizz", b(t), 38, -31+.8*(7-k), .5, release=.15)
        if k < 4:
            p.note("violin-pizz", b(t+pulse/2), 69, -35+.8*(4-k), .3, release=.1)
    # The film's own phrase stops on E. The hall keeps it.
    q = b(END)
    chord(p, q-.25, (40, 52, 59, 64), -33, b(28.8-END)+.6, -7, late=.02, space=1.1, release=.9)
    for j, (n, d) in enumerate(((76, 0), (71, .9), (66, 1.9), (64, 3.1))):
        g.note("harp", q+.4+d, n, -30-1.2*j, 4, seat=.3, space=1.)
    p.note("horn-p", q, 59, -35, 5, slope=-5, release=.8, space=1.)


# ------------------------------------------------------------------ films
def films(s):
    """Astra's own recording carries the first half. This is what stands
    around it, and all of Claude's half."""
    from desk import sonnet
    p, g, r = s("band", 70), s("gold", 71), s("red", 72)
    # Under Astra's cuts, one quiet row of strings with the harmony of the
    # recording itself, so that the bars from five places become one sentence.
    under = [(0, 6, (38, 50, 57)), (6, 4, (43, 50, 59)), (10, 4, (47, 54, 59)), (14, 3, (45, 50, 57)), (17, 3, (42, 54, 57)), (20, 4, (47, 54, 59)),
             (24, 4, (45, 52, 57)), (28, 4, (38, 50, 57)), (32, 4, (47, 54, 59)), (36, 4, (43, 50, 59)), (40, 4.2, (38, 50, 57))]
    for q, d, notes in under:
        chord(p, q, notes, -37, d+.15, 0 if q < 40 else -4, late=.03, space=.95, release=.35, slur=q > 0)
    # The paper town. One note for a word, as in the film.
    rows = [(q, n) for line in sonnet["lines"][12:] for row in line["rows"] for w in row for q, n in zip(w["beats"], w["notes"])]
    where = lambda q: 40+q-116                              # noqa: E731
    for q, n in rows:
        x = where(q)
        g.box(x, n, -20.5+(.8 if q == int(q) else -.8), .3, 3.4 if q in (122, 126, 130) else 2.4, -.03, .6, "musicbox")
        if q < 122.5:
            p.note("violin-pizz", x, n, -29.5, .5, release=.15, seat=-.2)
    walk = [(36, 38), (37, 45), (38, 42), (39, 45), (40, 43), (41, 45), (42, 38), (43, 45), (44, 47), (45, 42), (46, 43), (47, 47), (48, 40), (49, 45)]
    for q, n in walk:
        p.note("cello-pizz", q+4, n, -25.5, .8, release=.2)
    for q, a in ((36.5, (62, 66)), (37.5, (62, 66)), (38.5, (62, 69)), (39.5, (62, 69)), (40.5, (62, 67)), (41.5, (61, 67)), (42.5, (62, 66)), (43.5, (62, 66)),
                 (44.5, (62, 66)), (45.5, (62, 69)), (46.5, (62, 67)), (47.5, (62, 67)), (48.5, (59, 67)), (49.5, (61, 67))):
        for k, n in enumerate(a):
            p.note("violin-pizz", q+4+.02*k, n, -32, .35, release=.13, seat=-.27+.07*k)
    chord(p, 44, (43, 50, 59, 62), -37, 2.1, 1, release=.25)
    chord(p, 46, (38, 50, 57, 66), -35.5, 4.1, 0, release=.25)
    chord(p, 50, (43, 55, 59, 66), -37, 4.6, 0, release=.4)
    for q, n, d in ((42.5, 74, .5), (43, 78, .5), (43.5, 81, .8), (49, 78, .5), (49.5, 74, .5)):
        p.note("clarinet", q+4, n, -33, d, release=.1, space=.75)
    # Inside the hill. Only handwriting: the tune under its breath.
    for q, n, d in ((55, 62, 2), (57, 64, 2), (59, 66, 1.4), (60.4, 69, 1.6)):
        g.felt(q, n, -26, d+1.5, space=.3)
        g.note("cello-p", q, n-12, -34, d, slope=1, slur=q > 55, space=.4)
    chord(p, 55, (35, 47, 54), -38, 6.6, 1, late=.05, space=.5, release=.4)
    # Out again. Both tunes at once: glass from Astra, box from Claude.
    chord(p, 62, (43, 50, 59, 66), -34.5, 4.1, 2, late=.03, space=.95, release=.4)
    chord(p, 66, (45, 52, 57, 64), -34, 6.1, 3, late=.03, space=.95, release=.5)
    for q, n, k in ((62, 74, 0), (63, 76, 1), (63.5, 78, 2), (65, 81, 3)):
        glass(g, q, n, -23, .35, .9, k)
        g.note("violin-p", q, n, -35, 1.4, slur=q > 62, space=.95)
    for q, n in ((66.5, 74), (67, 76), (68, 78), (70, 76)):         # "The next is yours."
        g.box(q, n, -18.5, .4, 5. if q == 70 else 2.6, -.2, .85, "musicbox")
    red(r, [(66, 64, 6.5)], -33, arc=((66, -2), (72, 1)), loud=.42)
    for j, n in enumerate((57, 59, 62, 64, 69, 71, 74, 76)):
        g.note("harp", 68+.5*j, n-12, -38+.3*j, 2, seat=.35, space=.9)


# ------------------------------------------------------------------- year
def year(s):
    p, g, top_ = s("band", 80), s("gold", 81), s("lead", 83)
    # Six covers at the entrance, one on every beat. Day after day.
    r = s("red", 82)
    p.note("bass-p", 0, 38, -30, 8, slope=0, release=.4)
    p.note("bass-p", 8, 38, -31, 8, slope=6, release=.2)
    p.note("cello-p", 0, 50, -30, 8, slope=0, release=.4)
    p.note("viola-p", 0, 57, -31, 7, slope=-2, release=.6)
    p.note("cello", 8, 50, -33, 8, slope=6, release=.15)
    chord(p, 8, (0, 0, 57, 62), -36, 8, 6, release=.15)
    steps = (50, 57, 62, 64, 66, 69)
    for k, n in enumerate(steps):
        x = .5*(-1)**k*(1-k/7)
        g.felt(k, n, -21+.4*k, 3.4, space=.5)
        g.box(k, n+12, -25+.4*k, 1., 4., x, .85)
        p.note("cello-pizz" if n < 60 else "violin-pizz", k, n, -26, .6, release=.2, seat=x)
        kit_hand(p, k, "foot", -32+.8*k, 7, 0., k, .35)
        # What has once begun goes on. A sixth voice every beat, until the city stands.
        chair = ("cello-sp", "viola-sp", "violin-sp", "violin-pizz", "viola-sp", "violin-sp")[k]
        home = {"cello-sp": 50, "viola-sp": 57, "violin-sp": 69, "violin-pizz": 74}[chair]
        for j in range(2*(16-k)-2):
            q = k+1+.5*j
            if q >= 16 or (j+k) % 3 == 2:
                continue
            pick = home+(0, 7, 4, 12, 7, 14, 12, 16)[(j+k) % 8]
            p.note(chair, q+(.25 if k in (3, 5) else 0), pick if pick < 90 else home, -41+.55*q+(1 if j % 2 == 0 else 0), .3, release=.08, seat=float(.75*np.sin(k*np.pi/3)))
    # Then the line takes the twelve streets in one run, a month for a note.
    months = (62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88)
    red(r, [(-3, 69, 3.), (0, 66, 2.), (2, 64, 2.), (4, 62, 3.4)], -29, loud=.42, arc=((-3, -3), (0, 0), (7, -2)), seed=821)
    red(r, [(8+.5*m, n, .5) for m, n in enumerate(months)]+[(14, 90, 1.7)], -23.5, loud=.62, arc=((8, -2), (14, 3)), seed=822)
    for m, n in enumerate(months):
        g.note("harp", 8+.5*m, n, -29+.4*m, 2, seat=float(.7*np.sin(m*np.pi/6)), space=.75)
        g.box(8+.5*m, n, -28+.4*m, 1., 3., float(.7*np.sin(m*np.pi/6)), .85)
    for q in range(8, 16):
        kit_hand(p, q, "foot", -29+.6*(q-8), 7, 0., q, .35)
    sing(p, 8, (0, 57, 62, 0), 7.9, -36, "oo", "p", 6)
    p.swell(16, -31, 1.)
    roll(p, 13.5, 16, 50, -38, -28)
    cue = picture()[0]
    # The city stands. The five notes, wide and calm.
    q = 16
    p.boom(q, -21.5, 7, damping=1.4)
    timpani(p, q, 38, -22.5, 0)
    p.crash(q, -30, "mf", damping=3.)
    walls = [(16, 4, (38, 50, 57, 62, 66, 69)), (20, 4, (42, 50, 57, 62, 66, 69)), (24, 4, (43, 50, 59, 62, 66, 69)), (28, 4, (35, 47, 54, 62, 66, 74)),
             (32, 4, (40, 52, 55, 59, 64, 71)), (36, 4, (33, 45, 52, 57, 62, 69))]
    for q, d, notes in walls:
        chord(p, q, notes, -30.5+(.8 if q >= 32 else 0), d+.1, 1.5 if q < 32 else 3.5, soft=False, late=.012, slur=q > 16, space=.88, release=.35)
        p.note("trombone", q, notes[1], -33.5, d, slur=q > 16, slope=1, space=.9)
        p.note("tuba", q, notes[0]+(12 if notes[0] < 36 else 0), -34, d, slope=-1, space=.85)
    first = [(16, 74, 3), (19, 76, 1), (20, 78, 3), (23, 81, 5), (28, 86, 4), (32, 83, 3), (35, 81, 1), (36, 81, 2), (38, 79, 1), (39, 76, 1)]
    sing_line(top_, "horn-f", [(q, n-12, d) for q, n, d in first if n < 86]+[(28, 62, 4)], -26.5, space=.95)
    sing_line(top_, "violin", first, -26.5, space=.9)
    sing_line(top_, "violin", first, -30, octave=-12, space=.9, seat=-.2)
    sing_line(top_, "flute", first, -34.5, space=.95)
    for q, v, d in ((16, (50, 57, 66, 74), 7.8), (24, (43, 59, 66, 74), 3.9), (28, (47, 54, 66, 78), 3.9), (32, (40, 55, 64, 71), 3.9), (36, (45, 57, 62, 76), 3.9)):
        sing(p, q, v, d, -31.5, "ah", "mf", 2, "TAS" if q > 16 else "")
    for q in range(16, 40, 2):
        kit_hand(p, q, "foot", -25+(2 if q % 4 == 0 else 0), 10, 0., q, .4)
        if q % 4 == 2:
            kit_hand(p, q, "lower", -29, 5, .12, q//4, .4)
    for q in (20, 24, 28, 32, 36, 38):
        timpani(p, q, {20: 42, 24: 43, 28: 47, 32: 40, 36: 45, 38: 45}[q], -26, q//2)
    for b, notes in ((16, (50, 57, 62, 66, 69, 74, 69, 66)), (20, (54, 57, 62, 66, 69, 74, 69, 66)), (24, (55, 59, 62, 66, 69, 74, 69, 66)), (28, (54, 59, 62, 66, 71, 74, 71, 66)),
                     (32, (52, 55, 59, 64, 67, 71, 67, 64)), (36, (52, 57, 62, 64, 69, 74, 76, 81))):
        ripple(g, "harp", b, notes, .5, -29, 0, 1.4)
        for j, n in enumerate(notes):
            lights = cue["run"] <= (b+.5*j)*beat < cue["run"]+cue["runs"]        # four small lights run through the streets
            p.note("violin-pizz" if lights else "viola-sp", b+.5*j, n if n > 54 else n+12, -34+(1 if j % 4 == 0 else 0), .3, release=.08,
                   **(dict(seat=float(.7*np.sin(j*.785+b))) if lights else {}))
            if b >= 24:
                p.note("violin-sp", b+.5*j+.25, notes[(j+2) % 8]+12, -35+(b-24)*.12, .25, release=.07, seat=-.5)
    # 52 small windows open over the street, one every twentieth of a second.
    scale = (74, 76, 78, 81, 83, 86, 88, 90, 93)
    turns, step = cue["first"]/beat, (cue["firstEnd"]-cue["first"])/beat/52
    for j in range(52):
        n = scale[(j*2+j//9) % 9]
        g.hit(turns+j*step, strike("glock", n, .35, .2) if j % 2 else sounds.pluck("violin-pizz", n-12), -34+.05*j, float(np.sin(j*.9))*.8, .8,
              "glock" if j % 2 else "pizz", n, .3)
    roll(p, 37, 40, 45, -34, -22, .16)
    p.swell(40, -26, 1.)
    p.swell(39.9, -29, .75, -.45)
    # Every cover opens into the film. The summit.
    q = 40
    p.boom(q, -17, 7, damping=1.6)
    timpani(p, q, 38, -18, 1)
    p.crash(q, -23.5, "ff", damping=3.6)
    p.gong(q, -28, 0, 6.)
    summit = [(40, 4, (38, 50, 57, 62, 69, 74, 78, 81)), (44, 4, (42, 54, 57, 62, 69, 74, 78, 81)), (48, 4, (34, 46, 53, 62, 65, 69, 77, 81)),
              (52, 3, (36, 48, 55, 62, 64, 67, 76, 79))]
    for q, d, notes in summit:
        chord(p, q, notes, -25.5, d+(.08 if q < 52 else 0), 1.5, soft=False, late=.004, slur=q > 40, space=.85, release=.3 if q < 52 else .12)
        for j, n in enumerate(notes[1:3]):
            p.note("trombone", q, n, -27-j, d, slur=q > 40, slope=1, space=.85, release=.12)
        p.note("tuba", q, notes[1], -28, d, slope=0, space=.8, release=.12)
        p.boom(q+2, -22.5, 7, -3.5)
        for k in (1.5, 3, 3.5):
            if q+k < 55:
                timpani(p, q+k, (notes[0]+12 if notes[0] < 42 else notes[0])+(7 if k == 3 else 0), -26.5, int(k), True)
        if q > 40:
            p.boom(q, -19.5, 7)
            timpani(p, q, notes[0]+12 if notes[0] < 42 else notes[0], -21.5, q//4)
            p.crash(q, -28, "mf")
    top = [(40, 74, 3), (43, 76, 1), (44, 78, 3), (47, 81, 5), (52, 86, 3)]
    sing_line(top_, "horn-f", [(q, n-12, d) for q, n, d in top], -22.5, space=.9)
    sing_line(top_, "trumpet", top, -26.5, space=.9)
    sing_line(top_, "violin", top, -23.5, space=.85)
    sing_line(top_, "violin", top, -26, octave=12, space=.85, seat=-.5)
    sing_line(top_, "flute", top, -31, octave=0, space=.9)
    sing_line(top_, "oboe", top, -32, space=.9)
    for q, v, d, vow in ((40, (50, 57, 69, 78), 3.9, "ah"), (44, (54, 62, 69, 78), 3.9, "ah"), (48, (46, 58, 69, 77), 3.9, "ah"), (52, (48, 60, 67, 79), 2.9, "ah")):
        sing(p, q, v, d, -25.5, vow, "f", 1.5, "TAS" if q > 40 else "")
    figure = ((62, 69, 74, 78), (62, 69, 74, 78), (58, 65, 69, 74), (60, 64, 67, 74))
    for j in range(60):
        q = 40+.25*j
        f = figure[min(3, int((q-40)//4))]
        n = f[(0, 1, 2, 3, 2, 1)[j % 6]]
        p.note("viola-sp", q, n, -30+(1.5 if j % 4 == 0 else -.6), .24, release=.06, seat=.2)
        p.note("violin-sp", q, n+12, -31+(1.5 if j % 4 == 0 else -.6), .22, release=.06, seat=-.55)
        if j % 2 == 0:
            p.note("cello-sp", q, f[0]-12, -28+(1.5 if j % 4 == 0 else 0), .4, release=.09)
    for q in range(40, 55):
        kit_hand(p, q, "foot" if q % 2 == 0 else "lower", -20.5 if q % 4 == 0 else -24, 10 if q % 2 == 0 else 5, .1*(q % 2), q, .4)
        if q % 2:
            kit_hand(p, q+.5, "upper", -26.5, 5, -.2, q, .32)
    for k, n in enumerate((62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88)):       # a street every .36 s
        q = 40+.9*k
        g.box(q, n, -23, .8, 3., float(.7*np.sin(k*np.pi/6)), .8)
        g.note("harp", q, n, -26, 2, seat=float(.7*np.sin(k*np.pi/6)), space=.8)
    # Everybody stops. One voice is still there: the line, on its way home.
    red(r, [(52, 86, 2.2), (54.2, 81, .8), (55, 79, 3.)], -22.5, loud=.72, arc=((52, 0), (54.5, -2), (57.5, -6)), seed=823)


def whirl(s):
    """After the breath: the windows leave the houses once more. The swirl has an
    empty eye, draws itself up to full height and lets go."""
    p, g, r, top_ = s("band2", 85), s("gold2", 86), s("red", 82), s("lead", 83)
    chord(p, 57, (0, 50, 57, 62, 69), -36, 3.05, 8, soft=True, late=.05, release=.2)
    ripple(g, "harp", 57, (50, 54, 57, 62, 66, 69, 74, 78, 81, 86, 90, 93), .25, -31, .5, 2.)
    p.swell(60, -28, .8)
    p.boom(60, -20.5, 7)
    timpani(p, 60, 38, -21.5, 0)
    p.crash(60, -28, "mf")
    turns = [(60, 3.5, (38, 50, 57, 62, 69, 74), 0), (63.5, 2.5, (43, 50, 59, 66, 74), 3), (66, 2.5, (45, 52, 57, 64, 73, 76), 5), (68.5, 3.8, (45, 52, 57, 62, 71), -8)]
    for q, d, notes, slope in turns:
        last = q == 68.5
        chord(p, q, notes, -28.5+(1 if q == 66 else -4 if last else 0), d+.1, slope, soft=last, late=.01, slur=q > 60, space=.9, release=.5)
        sing(p, q, (0, notes[2], notes[3], notes[4]), d-.1, -31-(4 if last else 0), "oo" if last else "ah", "p" if last else "mf", slope, "TAS" if q > 60 else "")
    roll(p, 65.5, 68.4, 45, -36, -26, .16)
    p.swell(68.4, -31, .9)
    ring = ((62, 66, 69, 74, 78, 81, 86, 81, 78, 74, 69, 66), (62, 67, 71, 74, 79, 83, 86, 83, 79, 74, 71, 67), (61, 64, 69, 73, 76, 81, 85, 81, 76, 73, 69, 64), (62, 64, 69, 71, 76, 81, 83, 81, 76, 71, 69, 64))
    for j in range(66):
        q = 60+j/6
        f = ring[0 if q < 63.5 else 1 if q < 66 else 2 if q < 68.5 else 3]
        n = f[j % 12]
        db = np.interp(q, (60, 63.5, 68.3, 68.6, 71), (-29.5, -31.5, -28, -34, -43))
        p.note("violin-sp", q, n, db+(1.5 if j % 6 == 0 else 0), .22, release=.06, seat=float(.8*np.sin(j*np.pi/6)))
        g.note("harp", q, f[(j+6) % 12], db, 1., seat=float(-.8*np.sin(j*np.pi/6)), space=.8)
        if j % 2 == 0:
            g.box(q, n if n > 70 else n+12, db+3, 1., 2., float(.8*np.cos(j*np.pi/6)), .9)
    sing_line(top_, "horn-f", [(60, 62, 1.5), (61.5, 64, .5), (62, 66, 1.5), (63.5, 69, 2.5), (66, 73, 1), (67, 76, 1.5)], -24.5, space=.95, arc=((60, 0), (67, 2)))
    sing_line(top_, "violin", [(60, 74, 1.5), (61.5, 76, .5), (62, 78, 1.5), (63.5, 81, 2.5), (66, 85, 1), (67, 88, 1.5)], -26, space=.9, arc=((60, 0), (67, 2)))
    # It lets go, and the line comes down out of it.
    red(r, [(68.5, 86, 1.5), (70, 83, .8), (70.8, 81, .8), (71.6, 78, .8), (72.4, 74, 1.)], -24, loud=.62, arc=((68, 1), (73, -4)), seed=824)


# ------------------------------------------------------------------ names
def names(s):
    p, g, r, top_ = s("band", 90), s("gold", 91), s("red", 92), s("lead", 93)
    harmony = [(38, 50, 57, 62, 66), (42, 50, 57, 62, 69), (43, 50, 59, 62, 66), (45, 52, 57, 62, 64),
               (35, 47, 54, 62, 69), (43, 50, 59, 66, 69), (40, 52, 59, 62, 67), (45, 52, 57, 61, 67),
               (42, 54, 57, 62, 69), (43, 50, 59, 62, 69), (40, 47, 55, 62, 66), (45, 52, 57, 62, 64)]
    level = [-38.5, -37.5, -36.5, -35.5, -33.5, -33, -32, -31.5, -32, -34, -39, -41]
    flow = [(50, 57, 62, 66, 69, 66, 62, 57), (54, 57, 62, 69, 74, 69, 62, 57), (55, 59, 62, 66, 71, 66, 62, 59), (52, 57, 62, 64, 69, 64, 62, 57),
            (54, 59, 62, 69, 74, 69, 62, 59), (55, 59, 66, 69, 74, 69, 66, 59), (52, 59, 62, 67, 71, 67, 62, 59), (52, 57, 61, 67, 73, 67, 61, 57),
            (54, 57, 62, 69, 74, 69, 62, 57), (55, 59, 62, 69, 71, 69, 62, 59), (52, 55, 62, 66, 71, 66, 62, 55), (52, 57, 62, 64, 69, 64, 62, 0)]
    for b, notes in enumerate(harmony):
        q = 8*b
        chord(p, q, notes[:4] if b < 4 else notes, level[b], 8.1, (level[min(11, b+1)]-level[b])*1.2, soft=b < 4 or b > 8, late=.03, slur=b > 0, space=.9, release=.5)
        root = notes[0]
        p.note("bass" if 4 <= b < 9 else "bass-p", q, root if root < 48 else root-12, level[b]+4.5, 8.1, slope=1, slur=b > 0, release=.5, space=.7)
        p.note("cello" if 4 <= b < 9 else "cello-p", q+.05, root+12 if root < 40 else root, level[b]+3.5, 8., slope=1, slur=b > 0, release=.5, space=.8)
        p.note("viola" if 4 <= b < 9 else "viola-p", q+.05, notes[2], level[b]+2.5, 8., slope=1.5, slur=b > 0, release=.5, space=.85)
        # The piano keeps the time to itself at first: a left hand, two answers.
        if b < 4 or b >= 9:
            soft = -2 if b >= 10 else 0
            for off, n, d, db in ((0, notes[0], 6, 0), (2, flow[b][2], 3, -4), (3, flow[b][3], 4, -2.5), (5, flow[b][4], 3, -1.5), (6, flow[b][5], 2.5, -4)):
                if n and not (b == 11 and off > 4):
                    g.felt(q+off+(.03 if off else 0), n, -25.5+db+soft, d, space=.5)
        else:                                                    # then it flows, harp and piano hand in hand
            for j, n in enumerate(flow[b]):
                arch = 1.5*np.sin(np.pi*(j+.5)/8)+(1.2 if j == 0 else 0)-(1.2 if j % 2 else 0)
                (g.note("harp", q+j+.02*np.sin(j*2.1+b), n, -32+arch, 1.9, seat=.35, space=.65) if (j+b) % 2 or b >= 6 else None)
                (g.felt(q+j, n, -28.5+arch, 2.2, space=.45) if (j+b) % 2 == 0 or b >= 7 else None)
        if 2 <= b < 10:
            for off, n, d in ((0, notes[0], 1.5), (3, notes[1], .8), (4, notes[1], 1.2), (6, notes[0]+(12 if notes[0] < 38 else 0), 1.)):
                if b >= 4 or off in (0, 4):
                    p.note("cello-pizz", q+off, n if n >= 36 else n+12, -27.5-(2 if off else 0)+(1 if 4 <= b < 9 else 0), d, release=.25)
        if 3 <= b < 10:
            v = 1. if 4 <= b < 9 else -2
            kit_hand(p, q, "foot", -28+v, 7, 0., b, .4)
            if b >= 4:
                kit_hand(p, q+3, "foot", -32+v, 7, 0., b+1, .35)
                kit_hand(p, q+4, "lower", -32+v, 5, .1, b, .4)
        if 6 <= b < 9:
            for j in range(8):
                p.note("viola-sp", q+j+.5, flow[b][j]+(12 if flow[b][j] < 55 else 0), -37+(1 if j % 2 else 0), .3, release=.09)
    # A tune with room for a name in every bar. The line has it first, alone.
    A = [(0, 66, 3), (3, 67, 1), (4, 69, 4), (8, 74, 3), (11, 73, 1), (12, 71, 2), (14, 69, 2),
         (16, 71, 3), (19, 69, 1), (20, 67, 2), (22, 62, 2), (24, 64, 5), (29, 66, 1), (30, 67, 1.7)]
    B = [(32, 69, 3), (35, 71, 1), (36, 74, 4), (40, 78, 3), (43, 76, 1), (44, 74, 2), (46, 71, 2),
         (48, 79, 3), (51, 78, 1), (52, 76, 2), (54, 74, 2), (56, 76, 4), (60, 73, 2), (62, 76, 1.8)]
    C = [(64, 78, 5), (69, 76, 1), (70, 74, 2), (72, 83, 4), (76, 81, 3), (79, 78, max(3.2, picture()[1]["source"]/beat-80.2))]
    red(r, A, -24, loud=.58, arc=((0, -1), (9, 1), (20, 0), (31, 1.5)), seed=921)
    red(r, B, -24.5, loud=.7, arc=((32, 0), (41, 1), (48, 2.5), (63, 2)), slides=(7,), seed=922)
    red(r, C, -25, loud=.75, arc=((64, 1), (72, 2.5), (82, -5)), seed=923)
    sing_line(top_, "cello", [(q, n, d) for q, n, d in A if q >= 16], -31, octave=-12, space=.85, arc=((16, -4), (31, 1)))
    for name, octave, db in (("violin", 0, -26), ("violin", -12, -29), ("flute", 0, -35)):
        sing_line(top_, name, B, db, octave=octave, space=.86, arc=((32, -1.5), (48, 1.), (63, 1.5)), **({"seat": -.2} if octave else {}))
    for name, octave, db in (("violin", 0, -24.5), ("violin", -12, -27.5), ("flute", 0, -34), ("oboe", 0, -34)):
        sing_line(top_, name, C, db, octave=octave, space=.88, arc=((64, 0), (72, .5), (76, -2), (82, -9)), **({"seat": -.2} if octave == -12 else {}))
    # Each of the two films is remembered on its maker's card: a finger on a
    # glass, and a music box. They answer in the bars where the tune holds still.
    for k, (q, n) in enumerate(((21.5, 74), (22.5, 76), (23, 78), (25.5, 81), (27, 86))):
        glass(g, q, n, -30, .4, .95, k)
    for q, n in ((37, 74), (37.5, 76), (38, 78), (39, 81), (45.5, 78), (46, 76), (47, 74)):
        g.box(q, n+12 if q > 45 else n, -28, .4, 2.6, -.3, .85, "musicbox")
    # Under it the five notes go on in the horns.
    sing_line(p, "horn-f", [(32, 50, 3), (35, 52, 1), (36, 54, 3), (39, 57, 5), (44, 62, 4), (48, 59, 4), (52, 55, 4), (56, 57, 4), (60, 61, 4),
                            (64, 62, 8), (72, 59, 7)], -30.5, space=.95)
    for q, v, d in ((48, (0, 55, 67, 79), 7.9), (56, (0, 57, 67, 76), 7.9), (64, (0, 57, 69, 78), 7.9), (72, (0, 59, 66, 74), 7.4)):
        sing(p, q, v, d, -31.5 if q < 72 else -34, "oo" if q in (48, 72) else "ah", "p" if q in (48, 72) else "mf", 2 if q < 64 else -3, "TAS" if q > 48 else "")
    timpani(p, 32, 47, -30, 0)
    timpani(p, 64, 42, -27, 1)
    roll(p, 61.5, 64, 45, -39, -31)
    p.swell(32, -39, .9)
    p.swell(64, -34, .9)
    # The address. One violin and a piano, and the phrase that is never finished:
    # its E is still there when the next morning begins, until the line is
    # back on the page.
    address = picture()[1]["source"]/beat
    turn = 86 if address < 84.5 else 87
    red(r, [(address, 67, turn-address), (turn, 66, 88.-turn), (88, 62, 3.), (91, 64, 5.), (96, 64, 4.)], -24, loud=.56, arc=((83, 1), (90, 0), (95, -4), (97, -7), (100, -17)), seed=924)
    # December's twenty-one covers climb into the address, one after another.
    out = (66, 71, 69, 74, 71, 76, 74, 78, 76, 81, 78, 83, 81, 86, 83, 88, 90, 86, 88, 90, 93)
    for k, n in enumerate(out):
        g.box(87+.325*k, n, -36-.22*k+g.rng.normal(0, .8), 1., 2.6, float(.6*np.sin(k*1.9)), 1.)


# ------------------------------------------------------------------- dawn
def dawn(s):
    p, g = s("band", 100), s("gold", 101)
    chord(p, 0, (43, 50, 59, 66), -39, 8, 0, late=.15, space=1.1, release=1.2)
    chord(p, 8, (38, 50, 57, 64), -39, 8.4, -1, late=.15, space=1.1, release=1.6)
    chord(p, 16, (38, 50, 57), -39, 13, -7, late=.1, space=1.1, release=2.6, slur=True)
    for q, n, db in ((0, 43, -30), (.06, 59, -31), (1, 66, -30), (8, 38, -31), (8.06, 57, -32), (9, 64, -31)):
        g.felt(q, n, db, 7, space=.6)
    # The first sun reaches the three dots.
    dots = json.loads((project/"art/ending/landing/dawn.json").read_text())["dots"]
    for t, n in zip(dots, (74, 76, 78)):
        g.box(t/beat, n, -21, 1., 12., .02, 1.)
        g.felt(t/beat, n-12, -23, 10, space=.8)


PARTS = {"landing": (landing,), "open": (opening,), "snow": (snow,), "pool": (pool,), "swirl": (swirl, windows), "music": (music,), "films": (films,),
         "year": (year, whirl), "names": (names,), "dawn": (dawn,)}


def perform(section):
    """Play one section. A stem for each group of players, and the note list."""
    stages = {}

    def seat(group, seed):
        if group not in stages:
            stages[group] = Stage(section, 9000+seed)
        return stages[group]
    for scene in PARTS[section]:
        scene(seat)
    level = {"red": .50, "gold": .52, "gold2": .55}
    stems = {k: v.print(level.get(k, .46)) for k, v in stages.items()}
    notes = [dict(group=k, t=t, name=n, note=m, hold=d, db=db) for k, v in stages.items() for t, n, m, d, db in v.log]
    return stems, sorted(notes, key=lambda e: e["t"])
