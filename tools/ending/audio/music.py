"""The credits' composition, section by section. Beats count from each section.

The five notes are D E F sharp A D. The red line's voice starts on the last of
them and is always one note short of the end. Gold answers it.
"""
import json

import numpy as np

from chorale import line as sing
from stage import Stage, beat, covers, flakes as fallen, flights, halt, scene, chord, kit_hand, lasts, red, ripple, roll, root as project, sing_line, strike, timpani, unit
import sounds

THEME = (74, 76, 78, 81, 86)


def glass(p, q, n, db, x=0., space=.75, turn=0, body=.9, name="glass"):
    """Skunky's pencil on the rim: the recording from Astra's film."""
    p.hit(q, sounds.rim(turn, n, body), db, x, space, name, n, .8)


# ---------------------------------------------------------------- landing
def landing(s):
    g, r, p = s("gold", 11), s("red", 12), s("band", 10)
    b = lambda t: t/.4                                       # noqa: E731

    def held(name, a, z, n, db, shape, space=.9, turn=None):
        """One note, as many bows as it needs. `shape` is its loudness by the second.
        With `turn` it has two, and the second starts there."""
        bows = max(1, round((z-a)/3.9)) if turn is None else 2
        for k in range(bows):
            u, v = (a+(z-a)*j/bows for j in (k, k+1)) if turn is None else ((a, turn), (turn, z))[k]
            x, y = (float(np.interp(w, *zip(*shape))) for w in (u+.3, v-.2))
            p.note(name, b(u), n, db+x, b(v-u)+(.4 if k < bows-1 else 0), slope=y-x, slur=k > 0, release=.5 if k < bows-1 else 1.1, space=space)
    cues = scene("landing")
    dots, off, over, leaf, home = cues["dots"], cues["lampOff"], cues["room"]["overhead"], cues["leaf"], cues["back"]
    point, push = cues["paper"][0], cues["scoot"][0]["start"]
    # December's train comes down the five notes, D A F sharp E, and the last one is
    # missing. Its A and E stay in the room when the speaker is gone, and wait for
    # their D until he makes the first dot. With his face comes C sharp: it is A major
    # from his first tap on, and it opens as he smiles.
    seen, smile, slid = cues["wood"][0], cues["looksOver"], cues["scoot"][0]["end"]
    held("violin-p", 2.2, dots[0]+.1, 64, -32, ((2.2, -7), (4., -2), (push, -2), (over-.6, -3), (over+.4, -6), (leaf["settle"], -5), (dots[0]-.6, -1), (dots[0]+.1, -6)))
    held("viola-p", 2.4, dots[1]+.1, 57, -28.5, ((2.4, -8), (4.2, -2), (push, -2), (over-.6, -2), (over+.4, -4), (leaf["settle"], -4), (point, -3), (dots[0]-.4, 1), (dots[0], -2), (dots[1], -4)))
    held("violin-p", seen, over+.5, 61, -28.5, ((seen, -4), (seen+.8, 0), (smile, 1), (slid, 1), (over+.5, -6)))
    # Plucked strings tap along with his pencil, and climb. The harp takes the ride.
    for j, (t, n) in enumerate(zip(cues["wood"], (57, 61, 64, 57, 61, 64, 69, 73), strict=True)):
        p.note("violin-pizz" if n > 60 else "cello-pizz", b(t), n, -26+.4*j, .7, release=.2, seat=.2*(-1)**j, space=.8)
    for j, n in enumerate((69, 73, 76, 81, 85)):
        g.note("harp", b(push+(slid-push)*(j/4)**1.35), n, -28+.4*j, 2.5, seat=.2-.08*j, space=.8)
    g.box(b(slid+.4), 88, -28, 1., 4., -.1, .9)
    # Last year's page, alone. For one breath it is the film's first minute again,
    # on its own piano: A, F sharp. Its D came when "faster." was written. Not now:
    # while the leaf turns the piano looks for it, G, A, C sharp, and the dot has it.
    for t, n, db in ((over, 69, -18.5), (over+1.2, 66, -20), (over+2.4, 67, -23), (over+3.6, 69, -22), (over+4.4, 73, -22.5)):
        g.hit(b(t), sounds.first(n), db, .06, .35, "the first piano", n, 3.6)
        g.box(b(t), n+12, db-11, 1., 4., .12, .9)
    for t, *low in ((over, 45, 52, 57), (over+2.4, 45, 52, 61), (over+4.4, 45, 55, 64)):
        for k, n in enumerate(low):
            g.note("harp", b(t+.05*k), n, -32-k, 6, seat=.25, space=.85)
    g.play(b(over-.6), sounds.first_strings(66, 3.6), -30, -.1, .5)
    # The lamp goes out, and with it D major.
    held("cello-p", dots[0]-.2, off+1., 50, -28, ((dots[0], -3), (dots[2], 1), (off+1., -5)))
    # The violas' A stays through the dark, and the first burst he sees covers its end.
    one = next(f["at"] for f in cues["flashes"] if f.get("seen"))
    held("viola-p", dots[1], one, 57, -28.5, ((dots[1], -3), (dots[2], 1), (one, -4)))
    # The third dot stays in the violins: with it the two others are D major.
    held("violin-p", dots[2]+.1, off+.7, 66, -29.5, ((dots[2], -3), (dots[2]+1.6, 1), (off+.7, -5)))
    # In the dark, G and D. We go down to the page with them and wait. With the gold
    # both take a new bow and it brings the B: light, bang and third are one moment.
    # Nothing else moves while the willow hangs and the word stands. The strings sing
    # on under every burst.
    up, end = cues["looksUp"], cues["end"]
    gold = next(f for f in cues["flashes"] if "hold" in f)
    big = max(cues["flashes"], key=lambda f: f["size"])["at"]
    a, z = gold["at"], gold["at"]+gold["hold"]
    held("cello-p", off, up+.6, 43, -26, ((off, -3), (one, 2.5), (a, 2), (a+.3, 1), (z, 0), (up-.6, .5), (up+.6, -6)), turn=a)
    held("viola-p", off+.8, up+.4, 62, -25.5, ((off+.8, -4), (one, 1.5), (a, 1), (a+.3, .5), (z, 0), (up-.6, .5), (up+.4, -5)), turn=a)
    held("viola-p", a+.1, up+.3, 59, -25.5, ((a, -3), (a+1.6, 1), (up-.6, .5), (up+.3, -5)))
    # He looks up, and the violins climb with the last three: A, and D with the big one.
    held("cello-p", up-.2, home+1., 54, -26, ((up-.2, -4), (up+2.2, 1), (home-.9, 0), (home+1., -7)))
    held("viola-p", up+.2, home+.8, 62, -26, ((up+.2, -3), (up+2.2, 1), (home-.9, 0), (home+.8, -6)))
    held("violin-p", up+.3, big+.5, 69, -26.5, ((up+.3, -4), (up+2.2, 0), (big, 2), (big+.5, -4)))
    held("violin-p", big-.1, home+1.6, 74, -26, ((big-.1, -2), (big+.8, 2), (home, 0), (home+1.6, -7)))
    # The sparks fall through celesta and harp, each burst in the colour of its chord.
    rng = np.random.default_rng(2027)
    for f in cues["flashes"]:
        tall = (95, 91, 86, 83, 79, 74, 71, 67) if off < f["at"] < up else (93, 90, 86, 81, 78, 74, 69, 66)
        count, last = (3, 1.1) if f.get("outside") else (8, f["hold"]-.2) if "hold" in f else (8, 2.) if f["at"] == big else (5, 1.3)
        for k, n in enumerate(tall[:count]):
            t = f["at"]+.22+last*(k/count)**1.15+rng.uniform(-.03, .03)
            soft = -29-.7*k-(5 if f.get("outside") else 0)
            g.box(b(t), n, soft, 1., 5., .7*f["x"]+.25*(-1)**k, 1.)
            if k % 2 == 0:
                g.note("harp", b(t), n-12, soft-1, 5, seat=.6*f["x"], space=.95)
    # Back at the keys: A major, waiting for the digit.
    lands = cues["digit"]["lands"]
    held("viola-p", home-.2, lands+.6, 57, -26.5, ((home-.2, -5), (lands-1., 1), (lands+.6, -5)))
    held("violin-p", home, lands+.5, 61, -27.5, ((home, -5), (lands-1., 1), (lands+.5, -5)))
    held("violin-p", home+.3, lands+.4, 64, -28, ((home+.3, -5), (lands-1., 1), (lands+.4, -5)))
    # 2027 is D major. Then the bass goes and takes the D with it. Two voices stay, up
    # in the light: A, and F sharp, which steps up to G when the piano hangs on its E.
    # That is a question, and only the credits' D answers it. They grow towards it.
    leave, waits = cues["page"]["leave"], cues["page"]["dot"]-.8
    turns = leave+2.2
    held("cello-p", lands-.2, turns, 50, -29, ((lands-.2, -3), (lands+1., 1), (turns, -6)))
    held("viola-p", lands-.1, turns+.4, 57, -28.5, ((lands-.1, -3), (lands+1., 0), (turns, 0), (turns+.4, -5)))
    held("violin-p", turns-.4, end+.5, 69, -29, ((turns-.4, -5), (waits, 0), (end, 5), (end+.5, 0)))
    held("viola-p", lands, waits+.2, 66, -28.5, ((lands, -3), (lands+1., 1), (turns, 0), (waits+.2, 0)))
    held("viola-p", waits, end+.4, 67, -28.5, ((waits, 0), (end, 5), (end+.4, 0)))
    # A harp walks along until the piano stops. Then three light notes wait: ". . ."
    walk = np.arange(lands+1.2, waits-.1, .4)
    for k, t in enumerate(walk):
        g.note("harp", b(t), (57, 66, 69, 74, 64, 69, 76, 78)[k % 8], -31+2.5*k/len(walk), 2, seat=.25*(-1)**k, space=.85)
    for k in range(3):
        g.box(b(waits+.4+.4*k), 88, -30+.8*k, 1., 3., .15*(k-1), .9)
        g.note("harp", b(waits+.4+.4*k), 76, -31+.8*k, 2, seat=.15*(k-1), space=.85)
    # "2027 will be": the first minute's piano says its five notes, D E F sharp A, and
    # where the high D should come it hangs on E. The D is the credits' first note, and
    # the same piano plays it.
    for j, (t, n, db) in enumerate(((leave, 62, -20.5), (leave+.8, 64, -20.1), (leave+1.6, 66, -19.7), (leave+2.6, 69, -19.5), (waits, 76, -19.5), (end, 74, -23.5))):
        g.hit(b(t), sounds.first(n), db, .04+.03*j, .4, "the first piano", n, 3.6)
    # Three taps on paper. The note is inside the tap: wood, glass and one key.
    for j, (t, n) in enumerate(zip(dots, (74, 76, 78))):
        glass(g, b(t), n, -31-.4*j, .06, .5, j)
        g.felt(b(t), n-12, -25.5-.3*j+(1.5 if j == 0 else 0), 5.5, space=.6)     # the first is the D that train and page left open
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
    g.felt(q, 50, -30, 10, space=.6)
    g.box(q, 86, -25.5, 1., 8., .03, 1.)
    g.note("harp", q, 62, -30, 8, seat=.3, space=.9)
    g.note("harp", q+.1, 69, -33, 8, seat=.3, space=.9)
    # The dot becomes ink, and only now a bow finds the D as well.
    q = b(end)
    red(r, [(q, 62, 6.4)], -29, arc=((q, -7), (q+4, 1)), loud=.42)


# ------------------------------------------------------------------- open
def opening(s):
    p, g, r = s("band", 20), s("gold", 21), s("red", 22)
    # First breath of the long phrase. It climbs, turns and stays on E.
    # It starts low, on the violin's warm strings. In the course of the credits it
    # will climb two octaves, and come back.
    now = scene("open")
    leaves = round(now["edge"]/beat)                        # the line leaves the page, on F sharp
    red(r, [(leaves-3, 64, 3), (leaves, 66, 13-leaves), (13, 64, 1), (14, 62, 2), (16, 69, 6), (22, 67, 2),
            (24, 66, 3), (27, 64, 1), (28, 62, 2), (30, 59, 2), (32, 64, 7.6)], -25.5,
        arc=((leaves-3, -4), (leaves, 0), (16, 1.5), (24, .5), (38, 2)))
    r.felt(0, 74, -28, 6, space=.7)
    # The ink finds its way through the paper: the open strings of the hall, far up.
    for j, n in enumerate((86, 93, 90, 98)):
        g.box((now["bleeds"]+(now["finds"]-now["bleeds"])*j/3)/beat, n if n < 96 else 95, -36+j, 1., 4., .15*(-1)**j*(j+1), 1.)
    chords = [(0, 8, (38, 50, 57), -38, 2), (8, 8, (43, 50, 59), -36.5, 1.5),
              (16, 8, (42, 54, 57, 62), -35, 1), (24, 8, (40, 52, 59), -34.5, 0),
              (32, 8, (45, 52, 59, 62), -33.5, 3)]
    for q, d, notes, db, slope in chords:
        chord(p, q, notes, db, d+.1, slope, late=.05, release=.6, space=.9)
    # The edge lights up, then the layers of the picture come apart one by one.
    for q, n, db in ((now["melts"]/beat, 62, -28), (now["finds"]/beat, 69, -29), (leaves, 74, -28)):
        g.box(q, n+12, db, 1., 5., .25, .9)
    when = scene("open")
    glass(g, when["edge"]/beat, 86, -33, .3, 1., 1)
    first = round(when["open"]/beat)
    # Twelve panes light up along the hall, .155 s apart.
    for j, n in enumerate((62, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 90)):
        q = (now["panes"]+.155*j)/beat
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
    # The beats here are the first cut's. Behind the second bar there are `more` now, for
    # his second note, and everybody goes on after them as they always did.
    first, more = 8, round(scene("snow")["more"]/beat)
    another(s, first, more)
    for player_ in (p, g, top_):
        player_.later = first, more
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
    red(r, [(more+q, n, d) for q, n, d in ((11, 74, .45), (11.45, 76, .45), (11.9, 78, .4), (12.3, 79, .4), (12.7, 78, .4), (13.1, 76, .4), (13.5, 74, 2))], -29, loud=.55)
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
    chord(p, q+12, (45, 52, 57, 62, 67, 74, 76), -30.5, 4.3, -3, late=.02, space=.85, release=1.1)
    sing(p, q, (0, 59, 66, 74), 7.9, -33, "oo", "mf", 2)
    sing(p, q+8, (0, 55, 62, 74), 3.9, -34, "oo", "p", 0, "S")
    sing(p, q+12, (0, 57, 62, 74), 4., -34, "oo", "p", -3)
    ripple(g, "harp", q, (55, 59, 62, 66, 69, 71, 74, 78, 81, 83, 86, 90), .22, -27, -.1, 3)
    # The words he typed, sung slowly: make it snow.
    sing_line(top_, "violin", [(64, 74, 2), (66, 76, 2), (68, 83, 4), (72, 81, 2), (74, 78, 2), (76, 76, 3.6)], -22.5, space=.85, arc=((64, 0), (76, 0), (80, -4)))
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
        p.note("cello-pizz", 64+2*j, (43, 50, 55, 50, 40, 47, 45, 45)[j], -26.5, 1., release=.25)
    # The last flakes come to rest on five strings, and there they are notes.
    for j, (t, n) in enumerate(fallen()):
        q, x = t/beat-more, .55*(-1)**j*(1-.06*j)
        p.hit(q, sounds.pluck("violin-pizz", n), -25+.35*j, x, .75, "violin-pizz", n, .6)
        g.note("harp", q, n, -26.5+.3*j, 3.5, seat=x, space=.85)
        g.box(q, n+12, -31, 1., 3., x, .95)


def another(s, a, more):
    """"You might want to do another video." The sticks type on, two rounds more. The
    bassoon tries it from the other side, and the line reads what he writes."""
    p, r = s("band2", 34), s("red", 32)
    assert more == 16
    for q, n in ((0, 45), (4, 40), (8, 36), (12, 38)):
        p.note("cello-pizz", a+q, n, -24.5, .8, release=.22, seat=.2)
    for q, n, d in ((.35, 60, .35), (1.1, 57, .3), (2.6, 52, .5), (3.7, 55, .3), (4.5, 59, .3), (4.9, 55, .3), (6.4, 52, .6), (8.1, 55, .4), (9.05, 60, .3), (9.6, 64, .5),
                    (11.2, 57, .3), (12.35, 54, .4), (13.4, 57, .3), (13.9, 60, .3), (15.1, 57, .5)):
        p.note("bassoon", a+q, n, -26.5, d, release=.08)
    for q in range(1, 16, 2):
        low, high = ((60, 64), (59, 64), (60, 67), (60, 66))[q//4]
        p.note("violin-pizz", a+q, low, -31.5, .3, release=.12, seat=-.3)
        p.note("violin-pizz", a+q+.01, high, -32.5, .3, release=.12, seat=-.22)
    pen = round(scene("snow")["wished"]["from"]/beat)
    red(r, [(pen, 71, .5), (pen+.5, 72, .5), (pen+1, 76, 1.5), (pen+2.5, 74, .5), (pen+3, 72, .5), (pen+3.5, 71, .5), (pen+4, 67, 1.5), (pen+5.5, 69, 2.2)], -29.5, loud=.5, seed=34)


# ------------------------------------------------------------------- pool
def pool(s):
    p, g, r = s("band", 40), s("gold", 41), s("red", 42)
    top_ = s("lead", 43)
    now, wheel = scene("pool"), scene("swirl")
    under, film, line, eyes, out = (now[k]/beat for k in ("under", "film", "line", "eyes", "out"))
    # The whirl turns on over the join, lower and slower to hear, until the water is calm.
    late = longer(wheel)
    turning(p, 0, now["calm"]/beat+.5, wheel, start=(wheel["whirl"]-wheel["end"])/beat+1+late, late=late)
    # B minor, black water. Four frames rise, each a heavier note.
    walls = [(0, (35, 47, 54), -36), (.25, (31, 43, 50, 59), -35), (.46, (40, 47, 55), -34.5), (.63, (42, 49, 57), -34), (.80, (42, 46, 52), -33.5)]
    grid = [round(u*under) for u, *_ in walls]+[under]
    for k, (_, notes, db) in enumerate(walls):
        chord(p, grid[k], notes, db, grid[k+1]-grid[k]+.15, 1 if k < 4 else 3, late=.05 if k < 4 else .03, space=.9, release=.5 if k < 3 else .3)
    for j, (q, n) in enumerate(zip([round(t/beat*4)/4 for t in now["prints"]], (47, 54, 66), strict=True)):
        g.note("harp", q, n, -26.5, 5, seat=(-.45, -.55, 0.)[j], space=.85)
        p.note("cello-pizz", q, n-12, -26, 1.2, release=.3, seat=(-.35, -.45, 0.)[j])
        p.felt(q, n-12, -29, 4, space=.6)
    # The line comes down out of the whirl and looks at its own reflection.
    red(r, [(0, 71, 2.6), (2.6, 69, .6), (3.2, 66, 2.6)], -27, loud=.45, arc=((0, 0), (5.8, -4)), seed=425)
    k = under-24
    red(r, [(6+k, 66, 1.6), (7.6+k, 62, .4), (8+k, 64, 1.5), (9.5+k, 66, 1.5), (11+k, 67, 2), (13+k, 69, 2.5), (15.5+k, 66, 1), (16.5+k, 64, 2), (18.5+k, 61, 2), (20.5+k, 58, 3.3)], -26, loud=.55,
        arc=((6+k, -2), (13+k, 1.5), (22+k, 2)), seed=426)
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
    first, _, _, last = flights()
    notes = (((31, 43, 50, 59), 62), ((33, 45, 52, 61), 64), ((35, 47, 54, 62), 66), ((37, 49, 57, 64), 69), ((38, 50, 57, 66), 74))
    flight = [(q, *n) for q, n in zip((*flights(), film), notes)]
    up = line-4.8                                           # the shaft
    for q, notes, n in flight:
        big = q == film
        # The fourth waits until we are through the picture.
        d = up-film if big else film-last-.3 if q == last else 1.06
        chord(p, q, notes, -29.5+min(q-first, 4)*.5, d, 1, soft=False, slur=first < q < film, late=.01, space=.85, release=.3 if q != last else .1)
        for name, octave, db in (("horn-f", 0, -22), ("violin", 12, -24), ("trombone", -12, -28)):
            top_.note(name, q, n+octave, db+(2.5 if big else 0), d, slur=first < q < film, release=.4 if big else .12, space=.85)
        glass(g, q, min(88, n+12), -24, .6*(-1)**int(q), .9, int(q))
        timpani(p, q, notes[0]+(12 if notes[0] < 35 else 0), -27+min(q-first, 4), int(q), q > first)
        kit_hand(p, q, "foot", -25+.6*min(q-first, 4), 10, 0., int(q), .4)
    for j in range(60):
        q = first+.25*j
        if q >= line-1:
            break
        root = flight[4 if q >= film else min(3, int(q-first))][1]
        n = (root[1], root[2], root[3], root[2]+12, root[3]+(0 if j % 2 else 12), root[2])[j % 6]
        db = np.interp(q, (first, first+4, line-5, line-1), (-33, -31, -34, -27))
        p.note("viola-sp" if n >= 54 else "cello-sp", q, n if q < line-5 else n+(0, 2, 5, 7)[int(np.clip(q-line+5, 0, 3))], db+(1.2 if j % 4 == 0 else 0), .24, release=.07, seat=float(.3*np.sin(j*.8)))
    # A breath, and we are through the picture.
    roll(p, last+.2, film-.15, 45, -37, -26, .1)
    p.swell(film, -31, .9)
    p.boom(film, -23, 4, damping=1.2)
    ripple(g, "harp", film, (50, 57, 62, 66, 69, 74, 78, 81, 86, 90), .1, -27, -.2, 3)
    sing(p, film, (50, 57, 66, 74), up-film-.3, -29, "oo", "mf", 1)
    # Up the shaft. The water turns to gold.
    chord(p, line-5, (45, 52, 59, 62, 67), -31, 2.3, 4, soft=False, release=.25)
    chord(p, line-2.8, (45, 52, 57, 62, 67, 71), -28.5, 2.7, 5, soft=False, slur=True, release=.12)
    top_.note("horn-f", line-4.8, 69, -26, 2, slope=2, release=.15, space=.9)
    top_.note("horn-f", line-2.8, 71, -24.5, 2.6, slur=True, slope=3, release=.12, space=.9)
    roll(p, line-3, line-.2, 45, -36, -25, .16)
    p.swell(line, -30, .8)
    # The waterline passes down over his face. Nobody breathes.
    q, d = line, out-line-.6
    chord(p, q, (45, 57, 64, 69, 74), -35, d+.1, 0, late=.03, space=1.1, release=.2)
    p.note("violin-p", q, 86, -37, d, slope=2, release=.2, space=1.1, seat=-.5)
    p.note("violin-p", q, 81, -37, d, slope=2, release=.2, space=1.1, seat=.2)
    sing(p, q, (0, 57, 64, 74), d-.2, -36, "oo", "p", 2)
    glass(g, line, 81, -27, -.2, 1., 1)
    glass(g, eyes, 86, -24, .05, 1., 2)
    g.box(eyes, 86, -26, 1., 7., 0., 1.)
    for j, n in enumerate((69, 74, 76, 79, 81)):
        g.note("harp", line+1+j*.62*(eyes-line)/4.25, n, -33, 4, seat=.3-.1*j, space=1.)
    red(r, [(line+1.6, 81, eyes-line-1.6), (eyes, 86, out-eyes-.4)], -26, loud=.45, arc=((line+1, -2), (out-1, 2)), slides=(1,), seed=428)
    # Air.
    q, turn = out, out+4
    p.boom(q, -19.5, 7, damping=1.5)
    timpani(p, q, 43, -20, 1)
    p.crash(q, -26, "ff", damping=3.6)
    p.gong(q, -30, 3, 5.)
    p.swell(q, -28, 1.)
    top = (31, 43, 50, 57, 62, 66, 71, 74)
    chord(p, q, top, -25.5, 4.1, 0, soft=False, late=.006, space=.95, release=.4)
    chord(p, turn, (42, 54, 57, 62, 66, 69, 74), -27, 5., -3, soft=False, slur=True, late=.01, space=.95, release=.8)
    for name, n, n2, db in (("trombone", 50, 50, -29), ("trombone", 57, 57, -30), ("horn-f", 59, 57, -28), ("horn-f", 55, 54, -29), ("tuba", 43, 42, -28)):
        p.note(name, q, n, db, 4.05, slope=0, release=.2, space=.95)
        p.note(name, turn, n2, db-1.5, 4.4, slope=-4, slur=True, release=.7, space=.95)
    sing(p, q, (43, 59, 66, 74), 3.95, -27.5, "ah", "f", 0)
    sing(p, turn, (42, 57, 62, 74), 4.4, -29, "ah", "mf", -4, "TAS")
    ripple(g, "harp", q, (43, 50, 55, 59, 62, 66, 69, 71, 74, 78, 81, 83, 86, 90, 93), .12, -25, -.1, 4)
    # The sweep round the rail, and the tune over it.
    air_line = [(q, 78, 1.5), (q+1.5, 81, .5), (q+2, 83, 2), (q+4, 86, 3.4), (q+7.4, 83, .8), (q+8.2, 81, .8)]
    arc = ((q, 0), (q+4, 1), (q+9, -4))
    sing_line(top_, "violin", air_line, -22.5, space=.9, arc=arc)
    sing_line(top_, "violin", air_line, -26, octave=-12, space=.9, arc=arc, seat=-.2)
    sing_line(top_, "trumpet", air_line[:4], -31, octave=-12, space=.95)
    red(r, air_line, -23, loud=.8, arc=arc, seed=429)
    # The spark on the black water drifts over to the first glass, and opens it.
    # It rings long enough for an upright picture, where the way is longer.
    glint = (lasts["pool"]+scene("films")["arrives"])/beat
    for j, (d, n) in enumerate(((-4, 81), (-2.5, 85), (-1.25, 88))):
        g.box(glint+d, n, -35+j, 1., 4., .35-.1*j, 1.)
    glass(g, glint, 93, -30, 0., 1., 3)
    g.box(glint, 93, -30, 1., 7., 0., 1.)
    # The water lies still. One long A that wants to go home: the next picture is in D.
    rest, end = out+9, lasts["pool"]/beat
    if end-rest > 2:
        chord(p, rest, (45, 52, 59, 62, 67), -33, (end-rest)/2+.1, 0, late=.05, space=1., release=.5)
        chord(p, (rest+end)/2, (45, 52, 57, 61, 67), -34, (end-rest)/2+.2, -3, slur=True, late=.05, space=1., release=.5)
        red(r, [(rest+.3, 79, 1.5), (rest+1.8, 78, 1.4), (rest+3.2, 76, end-rest-3.1)], -27.5, arc=((rest, 0), (end, -3)), loud=.42)
        for j, n in enumerate((81, 76, 74, 69, 67, 61)):
            t = rest+(end-rest)*(j/6)**1.15
            (g.box if j % 2 == 0 else lambda q, n, db, *a: g.note("harp", q, n, db+1, 4, seat=a[2], space=.95))(t, n, -30-.4*j, 1., 5., .5*(-1)**j, .95)


# ------------------------------------------------------------------ swirl
def clockwork(p, g, b, first, last, start):
    """Everything goes into the golden model. It is a machine: all notes are
    right, all are the same, there are more and more of them, and nobody
    breathes. The line's voice is missing."""
    bars = [(76, 79, 83, 86, 83, 79, 76, 71), (76, 79, 84, 88, 84, 79, 76, 72), (76, 81, 84, 88, 84, 81, 76, 72), (75, 78, 83, 87, 83, 78, 75, 71)]
    roots = (40, 36, 33, 35)
    steps = round((last-first)*4)
    for j in range(steps):
        q = first+.25*j
        full = (q-start)/14                                 # 0 at its first tick, about 1 when somebody has seen enough
        k = int((q-start)//4) % 4
        n = bars[k][j % 8]
        side = .5*(1 if j % 2 else -1)
        if j % 2 == 0 or full > .16:
            g.box(b(q), n, -31+5.5*full+(1.2 if j % 4 == 0 else 0), .35, 1.4, side, .5, "musicbox")
        if full > .3 and j % 2 == 0:
            g.hit(b(q), strike("glock", n+12 if n < 80 else n, .4, .3), -39+6*full, -side, .6, "glock", n, .4)
        if full > .12 and j % 2 == 0:
            p.hit(b(q), sounds.pluck("violin-pizz", n-12), -32+5*full, side, .4, "violin-pizz", n-12, .2)
        if full > .45:
            p.hit(b(q), sounds.pluck("cello-pizz", bars[k][(j+4) % 8]-24), -33+4.5*full, -side*.6, .4, "cello-pizz", bars[k][(j+4) % 8]-24, .2)
        if j % 4 == 0:
            kit_hand(p, b(q), "upper", -33+4*full, 5, .3, 0, .3)
            g.note("harp", b(q), roots[k]+12+(7 if j % 8 else 0), -27+3*full, .9, seat=.3, space=.6)
        if j % 8 == 0:
            p.hit(b(q), sounds.pluck("cello-pizz", roots[k]+(0 if roots[k] > 35 else 12)), -24+4*full, 0., .45, "cello-pizz", roots[k], .5)


def swirl(s):
    """One piece, played through as if nobody ever pressed pause. The mix stops it
    at the click and goes on at the next one, so everything after the pause is
    written `gap` beats earlier here: `b` takes a beat of the station to its
    place in the piece."""
    p, g, r = s("band", 50), s("gold", 51), s("red", 52)
    now, (stop, go) = scene("swirl"), halt()
    gap = round((go-stop)/beat)
    b = lambda q: q if q < now["pause"]/beat else q-gap      # noqa: E731
    into, stroke, broken = now["into"]/beat, now["stroke"]/beat, now["broken"]/beat
    # Evening goes on. The windows come on one by one, high and far apart.
    chord(p, 0, (40, 52, 59, 62, 66), -34.5, 8.2, 1, late=.05, release=.5, space=.9)
    red(r, [(.5, 71, 2.5), (3, 74, 1), (4, 76, 3.6)], -28, loud=.5, arc=((0, -1), (8, -4)), seed=521)
    for j, n in enumerate((83, 76, 90, 78, 86, 81, 88, 83, 93, 86)):
        g.box((now["lamps"]+(now["night"]-now["lamps"])*(j/9)**.8)/beat, n, -30-.3*(j % 3), 1., 4., .75*np.sin(2.4*j), .95)
    # The gold model stands, and its clockwork begins to turn.
    q = now["model"]/beat
    for k, n in enumerate((52, 59, 64, 71, 76, 83)):
        g.note("harp", q+.12*k, n, -28, 4, seat=.3, space=.85)
    clockwork(p, g, b, 8., now["pause"]/beat, 8.)
    clockwork(p, g, b, np.ceil(now["play"]/beat*4)/4, stroke, 8.+gap)
    # What streams into it: three groups that swell, one on top of the other.
    walls = [(into, 4., (40, 52, 59, 64), -35.5), (into+4, 4., (36, 48, 55, 64), -33.5), (into+8, stroke-gap-into-8, (35, 47, 54, 63), -31.5)]
    for q, d, notes, db in walls:                           # composed time: the last one goes on after the pause
        chord(p, q, notes, db, d+.1, 2, soft=False, late=.01, slur=q > into, space=.85, release=.12)
        p.note("trombone", q, notes[1], db+1, d, slur=q > into, slope=2, space=.85, release=.1)
        p.note("horn-f", q, notes[2], db+1.5, d, slur=q > into, slope=2, space=.9, release=.1)
        sing(p, q, (0, notes[1], notes[2], notes[3]), d-.1, db+1.5, "ah", "mf", 2)
    q = b(stroke)
    roll(p, q-2.6, q-.1, 47, -36, -24, .16)
    p.swell(q, -29, 1.)
    # One stroke through the gold model. The line's voice is back.
    p.boom(q, -20, 7, -4, 1.2)
    timpani(p, q, 40, -22, 0)
    kit_hand(p, q, "lower", -22, 5, .1, 1, .6)
    p.gong(q, -26, -4, 5.)
    for n, name, db in ((28, "bass", -25), (40, "cello", -27), (41, "cello", -30), (34, "trombone", -29), (40, "tuba", -28)):
        p.note(name, q, n, db, 3.4, slope=-6, release=.6)
    red(r, [(q-.3, 86, .3), (q, 83, .25), (q+.25, 78, .25), (q+.5, 71, .25), (q+.75, 64, 1.6)], -23, loud=.95, arc=((q, 0), (q+2.3, -5)), seed=522)
    fall = (79, 76, 73, 70, 67, 64, 61, 58, 55, 52, 49, 46)     # it comes down
    for j, n in enumerate(fall):
        t = q+1+(b(broken)-q-1.2)*j/11
        p.note("viola-sp" if n > 57 else "cello-sp", t, n, -29-.35*j, .3, release=.08, seat=.4-.07*j)
        if j % 2 == 0:
            g.box(t+.1, n+12, -31-.6*j, .4, 2., .6-.1*j, .8, "musicbox")     # a few of its teeth
    p.note("bass-p", q+2, 28, -33, b(broken)-q-2.6, slope=-8, release=.5)


def windows(s):
    """Out of the dark: one, ten, a hundred, ten thousand. They make it by themselves."""
    p, g, r, top_ = s("band2", 55), s("gold2", 56), s("red", 52), s("lead", 57)
    now, (stop, go) = scene("swirl"), halt()
    gap = round((go-stop)/beat)
    c = lambda name: now[name]/beat-gap                      # noqa: E731
    q = c("one")
    glass(g, q, 86, -21, 0., .8, 1)
    g.box(q, 86, -22, 1., 8., 0., 1.)
    ten = (74, 78, 81, 86, 83, 90, 88, 93, 81, 95)
    for k, n in enumerate(ten):
        q = c("ten")+.2*k
        x = -.8+1.6*k/9
        (glass if k % 3 == 0 else lambda p, q, n, db, x, *a: p.box(q, n, db, 1., 3., x, .95))(g, q, min(n, 88) if k % 3 == 0 else n, -26, x)
    # From here `z` is the beat at which all of them leave their walls.
    z, green, end = c("whirl"), c("green"), c("end")
    rng = np.random.default_rng(10000)
    pools = ((74, 78, 81, 83, 86, 88, 90, 93), (71, 74, 78, 79, 83, 86, 90, 91), (69, 73, 76, 81, 83, 85, 88, 93), (71, 74, 78, 81, 83, 86, 90, 93),
             (71, 74, 76, 79, 83, 86, 88, 91), (66, 71, 73, 76, 78, 83, 85, 88))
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
    # After his note it turns three times as fast.
    quick, quicker = ((t-now["whirl"])/beat+z for t in now["quicker"])
    grid = np.linspace(quick, end+2, 400)
    way = np.cumsum(np.interp(grid, (quick, quicker, green, green+6), (.25, .75, .6, .25)))*(grid[1]-grid[0])
    rounds = lambda q: (quick-z)/4+np.interp(q, grid, way)   # noqa: E731
    q, count = c("hundred"), 0
    while q < end+2:
        # notes a second: twenty at first, four hundred when it turns, a few when it is water
        rate = np.interp(q, (z-4, z-2, z, z+4, quick, quicker, green-2, green, green+5, end+2), (25, 90, 300, 420, 420, 640, 560, 260, 70, 5))
        # They stay above the tune and out of its way.
        aside = float(np.interp(q, (z-1, z+1, green-2, green+2, end), (0, -4, -4, -2, -7)))
        q += rng.exponential(1/rate)/.4
        pool_ = pools[min(3, max(0, int((q-z)//4))) if q < green else 4 if q < green+4 else 5]
        n = int(rng.choice(pool_))-(12 if (q < z or q > green+3) and rng.random() < .25 else 0)
        kind = int(rng.choice(4, p=(.22, .38, .28, .12) if q < green else (.06, .40, .46, .08)))
        w = spark(n, kind)
        turn = .85*np.sin(2*np.pi*(rounds(q) if q > quick else (q-z)/np.interp(q, (z, z+6), (9, 4)))+rng.normal(0, .5))
        db = -26-10*np.log10(max(rate, 25)/25)*.8+rng.normal(0, 2.4)+aside
        g.play(q, w, db, float(np.clip(turn, -.95, .95)), .8, onset(w)/sr)
        count += 1
    print("whirl", count, "notes")
    # The wave underneath: G, A, B minor, G. Then it turns green: E minor, F sharp, and the pool's B minor.
    late = longer(now)
    faster(s, z+16, late, now)
    walls = [(z, 4, (31, 43, 50, 59), -30, 5), (z+4, 4, (33, 45, 52, 61), -27.5, 1), (z+8, 4, (35, 47, 54, 62), -27, 1),
             (z+12, 4, (31, 43, 50, 59), -27.5, -3), (green, 5, (40, 52, 55, 62, 66), -30, -3), (green+5, end-green-5, (42, 49, 52, 57, 64), -32, -3)]
    for q, d, notes, db, slope in walls:
        chord(p, q, notes, db, d+.1, slope, soft=q >= green, late=.01, space=.9, release=.35, slur=q > z)
    for q, v, d, db, vow in ((z, (0, 55, 62, 0), 3.9, -32, "ah"), (z+4, (45, 57, 64, 0), 3.9, -29.5, "ah"), (z+8, (47, 59, 66, 0), 3.9, -29.5, "ah"),
                             (z+12, (43, 59, 66, 0), 3.9, -30, "ah"), (green, (40, 55, 62, 0), 4.9, -33, "oo"), (green+5, (42, 57, 64, 0), end-green-5.1, -34.5, "oo")):
        sing(p, q, v, d, db, vow, "mf" if q < z+8 or q >= green else "f", 3 if q < z+8 else -3, "TAS" if q > z else "")
    turning(p, z+1, z+16, now)
    turning(p, green, end, now, start=z+1+late, late=late)
    for j, (q, n) in enumerate(((z, 43), (z+4, 45), (z+6, 45), (z+8, 47), (z+10, 47), (z+12, 43))):
        timpani(p, q, n, -26+.4*j, j)
        p.boom(q, -24, 6)
    p.crash(z+4, -30, "mf")
    p.swell(z+4, -31, 1.)
    turn_ = [(0, 74, 1.5), (1.5, 76, .5), (2, 78, 2), (4, 81, 3), (7, 83, 1), (8, 86, 3), (11, 85, 1), (12, 83, 2), (14, 81, 1.4)]
    turn_ = [(z+q, n, d) for q, n, d in turn_]
    arc = ((z, -.5), (z+4, 0), (z+8, 1), (z+12, 0), (z+15, 0))
    sing_line(top_, "horn-f", turn_, -22, octave=-12, space=.9, arc=arc)
    sing_line(top_, "violin", turn_, -23.5, space=.88, arc=arc)
    sing_line(top_, "violin", turn_, -28, octave=-12, space=.88, seat=-.2, arc=arc)
    # The line goes on alone over it, higher than it has been, and comes down to the water.
    red(r, [(green-1, 81, 1.), (green, 83, 4.), (green+4, 81, 1.), (green+5, 78, 2.), (green+7, 76, 1.), (green+8, 73, 1.8)], -25.5,
        arc=((green-1, 1), (green+2, 1), (end, -4)), loud=.6, slides=(1,), seed=523)


def longer(now):
    """Beats the whirl turns on for his note: a bar of its own, behind the fourth."""
    return round((now["green"]-now["whirl"])/beat)-16


def faster(s, a, d, now):
    """"Maybe make the swirl a little faster?" The wheel spins up. Bows and harp
    go twice round where they went once, and the tune reaches the highest window."""
    p, g, top_ = s("band3", 58), s("gold3", 59), s("lead2", 57)
    assert d == 8
    walls = [(a, 4, (33, 45, 52, 61), -26, 2), (a+4, 3, (35, 47, 54, 62), -25.5, 0), (a+7, 1, (42, 50, 57, 62), -27, -4)]
    for q, n_, notes, db, slope in walls:
        chord(p, q, notes, db, n_+.1, slope, soft=False, late=.01, space=.9, release=.35, slur=q > a)
        p.note("trombone", q, notes[1], db-1.5, n_, slur=q > a, slope=slope, space=.88, release=.15)
        sing(p, q, (0, notes[1]+12, notes[2]+12, 0), n_-.1, db-2.5, "ah", "f" if q < a+7 else "mf", slope, "TAS" if q > a else "")
        timpani(p, q, notes[0]+12 if notes[0] < 42 else notes[0], -24.5 if q < a+7 else -29, int(q))
        p.boom(q, -23 if q < a+7 else -28, 6)
    p.crash(a, -28, "mf")
    p.swell(a, -29, 1.)
    # The pulse says it too: every beat, then every half beat.
    for j in range(2*d-1):
        q = a+.5*j
        if q < a+2 and j % 2:
            continue
        low = 45 if q < a+4 else 47 if q < a+7 else 42
        db = float(np.interp(q, (a, a+4, a+6.5, a+7.5), (-25, -23, -23.5, -31)))
        p.note("cello-sp", q, low if j % 4 < 2 else low+12, db-(0 if j % 2 == 0 else 2), .35, release=.08)
        p.note("viola-sp", q, low+19 if low != 42 else 62, db-3-(0 if j % 2 == 0 else 2), .3, release=.08)
        if q < a+7:
            kit_hand(p, q, "foot" if j % 2 == 0 else "upper", db-1-(0 if j % 2 == 0 else 5), 10 if j % 2 == 0 else 5, .1*(-1)**j, j, .32)
    ring = {0: (61, 64, 69, 73, 76, 81, 85, 88, 85, 81, 76, 73), 1: (62, 66, 71, 74, 78, 83, 86, 90, 86, 83, 78, 74)}
    q, j = a-.6, 0
    while q < a+d-.05:                                      # five to the beat, then ten
        n = ring[int(q >= a+4)][j % 12]
        db = float(np.interp(q, (a-.6, a+1, a+5, a+d), (-38, -31, -31, -37)))
        p.note("violin-sp" if n >= 62 else "viola-sp", q, n, db+(1.5 if j % 6 == 0 else 0), .16, release=.05, seat=float(.8*np.sin(j*np.pi/6)))
        if j % 2 == 0:
            g.note("harp", q, ring[int(q >= a+4)][(j+6) % 12], db, 1., seat=float(-.8*np.sin(j*np.pi/6)), space=.8)
        q += float(np.interp(q, (a-.6, a+2, a+5, a+d), (5/24, 1/9, 1/9, 5/24)))
        j += 1
    tune = [(a, 85, 3), (a+3, 88, 1), (a+4, 90, 2.5), (a+6.5, 86, .5), (a+7, 85, .9)]
    arc = ((a, 1), (a+4, 2), (a+8, -2))
    sing_line(top_, "horn-f", tune, -22, octave=-12, space=.9, arc=arc)
    sing_line(top_, "violin", tune, -23.5, space=.88, arc=arc)
    sing_line(top_, "violin", tune, -28, octave=-12, space=.88, seat=-.2, arc=arc)


def turning(p, a, b, now, start=None, dark=0., late=0):
    """Strings turn round a centre, almost five to the beat. The figure is counted
    from one place, so that it goes on over the join into `pool`. `late` beats of
    `faster` lie between that place and the water."""
    run = {"G": (62, 66, 69, 74, 78, 81, 78, 74), "A": (61, 64, 69, 73, 76, 81, 76, 73), "Bm": (62, 66, 71, 74, 78, 83, 78, 74),
           "Em": (59, 62, 66, 71, 74, 78, 74, 71), "F#m": (57, 61, 64, 69, 73, 76, 73, 69), "deep": (54, 59, 62, 66, 71, 74, 71, 66)}
    step = 5/24
    start = a if start is None else start
    whirl_, green, end = (now[k]/beat for k in ("whirl", "green", "end"))
    for j in range(int(np.ceil((a-start)/step-1e-6)), int((b-start)/step)):
        q = start+j*step
        since = q-start+1                                   # beats after they left the walls
        where = since+whirl_+late                           # a beat of the station `swirl`
        key = ("G" if since < 4 else "A" if since < 8 else "Bm" if since < 12 else "G" if where < green else "Em" if where < green+5 else "F#m" if where < end else "deep")
        n = run[key][j % 8]
        db = float(np.interp(where, (whirl_, whirl_+5, green-2, green+3, end, end+6), (-38, -34, -34, -35, -34, -40)))+dark
        high = where < green+2
        p.note("violin-sp" if n+(12 if high and n < 74 else 0) >= 62 else "viola-sp", q, n+(12 if high and n < 74 else 0), db+(1.5 if j % 8 == 0 else 0), .24, release=.07, seat=float(.6*np.sin(j*.785)))
        if j % 2 == 0:
            low = n-12
            p.note("viola-sp" if low >= 48 else "cello-sp", q, low, db-1, .3, release=.08, seat=float(-.6*np.sin(j*.785)))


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
    # The film's own phrase stops on E. The hall keeps it, and it is evening.
    q = b(END)
    chord(p, q-.25, (40, 52, 59, 64), -33, b(lasts["music"]-END)+1.2, -6, late=.02, space=1.1, release=1.2)
    for j, (n, d) in enumerate(((76, 0), (71, .9), (66, 1.9), (64, 3.1))):
        g.note("harp", q+.4+d, n, -30-1.2*j, 4, seat=.3, space=1.)
    p.note("horn-p", q, 59, -35, 5, slope=-5, release=.8, space=1.)


# ------------------------------------------------------------------ films
def films(s):
    """Astra's own recording carries the first half. This is what stands
    around it, and all of Claude's half."""
    from desk import sonnet
    p, g, r = s("band", 70), s("gold", 71), s("red", 72)
    now = scene("films")
    b = lambda t: t/beat                                    # noqa: E731
    # Under Astra's cuts, one quiet row of strings with the harmony of the
    # recording itself, so that the bars from five places become one sentence.
    under = [(0, 6, (38, 50, 57)), (6, 4, (43, 50, 59)), (10, 4, (47, 54, 59)), (14, 3, (45, 50, 57)), (17, 3, (42, 54, 57)), (20, 4, (47, 54, 59)), (24, 4, (43, 50, 59)),
             (28, 4, (45, 52, 57)), (32, 4, (38, 50, 57)), (36, 4, (47, 54, 59)), (40, 4, (43, 50, 59)), (44, 4.2, (38, 50, 57))]
    assert [round(b(c["from"])) for c in now["cuts"]] == [0, 14, 20, 28, 32], "Astra's cuts have moved, and the strings under them have not"
    for q, d, notes in under:
        chord(p, q, notes, -37, d+.15, 0 if q < 44 else -4, late=.03, space=.95, release=.35, slur=q > 0)
    # The paper town. One note for a word, as in the film. The last sentence,
    # "The next is yours.", is kept for the end.
    town = b(now["write"][0])
    rows = [(q, n) for line in sonnet["lines"][12:] for row in line["rows"] for w in row for q, n in zip(w["beats"], w["notes"]) if q < 127]
    for q, n in rows:
        x = town+q-116
        g.box(x, n, -20.5+(.8 if q == int(q) else -.8), .3, 3.4 if q in (122, 126) else 2.4, -.03, .6, "musicbox")
        if q < 122.5:
            p.note("violin-pizz", x, n, -29.5, .5, release=.15, seat=-.2)
    for q, n in ((-4, 38), (-3, 45), (-2, 42), (-1, 45), (0, 43), (1, 45), (2, 38), (3, 45), (4, 47), (5, 42), (6, 43), (7, 47), (8, 40), (9, 45), (10, 38)):
        p.note("cello-pizz", town+q, n, -25.5-(3 if q < 0 else 0), .8, release=.2)
    for q, a in ((.5, (62, 67)), (1.5, (61, 67)), (2.5, (62, 66)), (3.5, (62, 66)), (4.5, (62, 66)), (5.5, (62, 69)), (6.5, (62, 67)), (7.5, (62, 67)), (8.5, (59, 67)), (9.5, (61, 67))):
        for k, n in enumerate(a):
            p.note("violin-pizz", town+q+.02*k, n, -32, .35, release=.13, seat=-.27+.07*k)
    chord(p, town+4, (43, 50, 59, 62), -37, 2.1, 1, release=.25)
    chord(p, town+6, (38, 50, 57, 66), -35.5, 4.6, 0, release=.4)
    for q, n, d in ((2.5, 74, .5), (3, 78, .5), (3.5, 81, .8), (9, 78, .5), (9.5, 74, .5)):
        p.note("clarinet", town+q, n, -33, d, release=.1, space=.75)
    # The house comes off its hill and unfolds: the tune comes apart, downwards.
    # Flat on the table nothing sounds. Then wall by wall, one plucked note for each.
    f = {k: b(t) for k, t in now["fold"].items()}
    for k, n in enumerate((81, 78, 76, 74, 71, 69, 66, 62)):
        q = f["lift"]+(f["flat"]-f["lift"])*(k/8)**.9
        g.box(q, n, -24-.5*k, .3, 1.2, .1-.03*k, .6, "musicbox")
        if k % 2 == 0:
            p.note("violin-pizz", q, n, -31-.4*k, .3, release=.1, seat=-.2)
    walls = (50, 57, 62, 66, 69)
    for k, n in enumerate(walls):
        q = f["back"]+(f["stands"]-f["back"])*k/(len(walls)-1)
        p.note("cello-pizz" if n < 60 else "violin-pizz", q, n, -25+.4*k, .8, release=.25, seat=.3-.12*k)
        g.note("harp", q, n+12, -29+.4*k, 2.4, seat=.2, space=.6)
    g.box(f["stands"], 81, -23, .3, 3., .05, .65, "musicbox")
    p.note("cello-pizz", f["down"], 38, -24, 1.5, release=.4)
    chord(p, f["back"], (0, 50, 57, 62), -38, f["down"]-f["back"]+.2, 2, late=.04, space=.7, release=.4)
    # Through its window: the paper stage. The little camera makes three moves,
    # three beats apart, and the music goes in three with it.
    shot = now["scene"]
    a, z = b(shot["set"]), b(shot["become"][1])
    chord(p, f["down"], (43, 55, 59, 66), -36.5, b(shot["moves"][0])-f["down"]+.1, 1, late=.05, space=.6, release=.4)
    g.box(a, 86, -27, .4, 3., -.1, .6, "musicbox")
    phrases = (((35, 47, 54, 62), (66, 71, 74, 78)), ((43, 50, 59, 62), (67, 71, 74, 79)), ((40, 52, 59, 64), (67, 71, 76, 81)))
    for k, (t, (notes, run)) in enumerate(zip(shot["moves"], phrases)):
        q = b(t)
        chord(p, q, notes, -35+.7*k, 3.1, 1, late=.03, slur=k > 0, space=.65, release=.3)
        p.note("cello-pizz", q, notes[0] if notes[0] > 35 else 47, -25.5, 1., release=.3)
        for x in (1, 2):
            for i, n in enumerate(notes[2:]):
                p.note("violin-pizz" if n > 56 else "cello-pizz", q+x+.02*i, n, -31.5-x, .4, release=.13, seat=-.2+.1*i)
        for i, n in enumerate(run):                         # it is there .8 s later
            u = shot["takes"]/beat*(i/3)
            g.box(q+u, n, -23.5+.5*i, .4, 2.4 if i == 3 else 1.2, -.3+.2*i, .6, "musicbox")
            g.felt(q+u, n-12, -29, 1.6, space=.4)
        p.note("clarinet", q+2, run[3], -32, 1.1, slope=-3, release=.2, space=.7)
    # Our eye goes into the camera.
    q = b(shot["become"][0])
    chord(p, q, (45, 52, 59, 62, 67), -34, z-q+.05, 4, slur=True, late=.03, space=.7, release=.25)
    ripple(g, "harp", q, (57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83), .25, -32, .1, 1.6)
    # Inside the hill. Only handwriting: the tune under its breath.
    s_ = b(now["street"])
    for q, n, d in ((s_, 62, 2), (s_+2, 64, 2), (s_+4, 66, 1.4), (s_+5.4, 69, 1.6)):
        g.felt(q, n, -26, d+1.5, space=.3)
        g.note("cello-p", q, n-12, -34, d, slope=1, slur=q > s_, space=.4)
    chord(p, s_, (35, 47, 54), -38, 6.6, 1, late=.05, space=.5, release=.4)
    # Out again. Both tunes at once: glass from Astra, box from Claude.
    q = s_+7
    chord(p, q, (43, 50, 59, 66), -34.5, 4.1, 2, late=.03, space=.95, release=.4)
    chord(p, q+4, (45, 52, 57, 64), -34, 6.1, 3, late=.03, space=.95, release=.5)
    for d, n, k in ((0, 74, 0), (1, 76, 1), (1.5, 78, 2), (3, 81, 3)):
        glass(g, q+d, n, -23, .35, .9, k)
        g.note("violin-p", q+d, n, -35, 1.4, slur=d > 0, space=.95)
    for d, n in ((4.5, 74), (5, 76), (6, 78), (8, 76)):     # "The next is yours."
        g.box(q+d, n, -18.5, .4, 5. if d == 8 else 2.6, -.2, .85, "musicbox")
    red(r, [(q+4, 64, 6.5)], -33, arc=((q+4, -2), (q+10, 1)), loud=.42)
    for j, n in enumerate((57, 59, 62, 64, 69, 71, 74, 76)):
        g.note("harp", q+6+.5*j, n-12, -38+.3*j, 2, seat=.35, space=.9)
    assert abs(q+10-lasts["films"]/beat) < .01, "the station's last bar is not where the tune ends"


# ------------------------------------------------------------------- lamp
def lamp(s):
    """How the closing's click and its gold came about. The chord of the closing is G,
    and its third, B, is the light on the page. In the dark there are only G and D."""
    p, g, r, top_ = s("band", 90), s("gold", 91), s("red", 92), s("lead", 93)
    now = scene("lamp")
    b = lambda t: t/beat                                    # noqa: E731
    off, gold, end = round(b(now["click"])), round(b(now["burst"])), lasts["lamp"]/beat
    assert abs(off-b(now["click"])) < 1e-6 and gold % 8 == 0 and end-gold == 16, "click or burst has left the beat"
    # Four leaves, and on each the movement is a little more alive. The fifth note of
    # the theme never comes: the lamp is out before.
    # The last chord of `films` is still in the air. It sinks into the dark hall.
    chord(p, -.4, (45, 52, 57, 64), -32, 4.3, -6, late=.02, space=.95, release=.9)
    g.note("harp", 0, 45, -28, 5, seat=.2, space=.9)
    g.note("harp", .1, 57, -30, 5, seat=.2, space=.9)
    under = [(3.6, 4.4, (42, 54, 57, 62), -36.5), (8, 8, (43, 50, 59, 62), -38), (16, 8, (40, 52, 55, 62), -36.5), (24, 8, (45, 52, 57, 62), -35.5),
             (32, 8, (38, 50, 57, 66), -34.5), (40, 8, (35, 47, 57, 62), -33.5), (48, 4, (43, 50, 59, 66), -31.5), (52, 4, (42, 54, 57, 69), -30.5), (56, off-56, (45, 52, 61, 64), -29.5)]
    for q, d, notes, db in under:                           # and the leaves of glass come up under it
        last = q == 56
        chord(p, q, notes, db, d+(0 if last else .12), 5 if last else 1, soft=q < 48, late=.02, slur=q > 2, space=.8, release=.05 if last else .35)
    # The study: single pictures, one plucked note for each.
    q = round(b(now["study"]))
    for k, n in enumerate((62, 64, 66, 62, 62, 64, 66, 69, 67, 66, 64, 66, 64, 62)):
        p.note("violin-pizz", q+k, n, -26.5+(1 if k % 4 == 0 else 0), .5, release=.16, seat=-.2)
        if k % 4 != 3:
            g.felt(q+k, n-12, -27.5, .9, space=.4)
    g.box(q+7, 81, -28, .5, 3., .1, .7, "musicbox")
    # The figure: its joints turn, in eighths. A gold thread goes from paw to paw.
    q = b(now["figure"])
    g.box(q, 83, -27, .5, 3., -.1, .7, "musicbox")
    for j in range(2*(48-19)):
        z = 19+.5*j
        cell = (52, 59, 64, 67, 64, 59) if z < 24 else (57, 62, 64, 69, 64, 62) if z < 32 else (50, 57, 62, 66, 62, 57) if z < 40 else (54, 59, 62, 66, 62, 59)
        n = cell[j % 6]
        p.hit(z, strike("bars", n, .5, .2), -29.5+(1 if j % 2 == 0 else 0)-(1.5 if z > 33 else 0), -.3+.05*(j % 6), .45, "marimba", n, .5)
    for k, n in enumerate((64, 67, 71, 74, 76, 79)):
        g.note("harp", b(8.2)+2*k/5, n, -29+.3*k, 3, seat=-.3+.12*k, space=.75)
    for z, n in ((16, 40), (20, 47), (24, 45), (28, 40), (32, 38), (36, 45), (40, 47), (44, 42), (48, 43), (50, 38), (52, 42), (54, 45), (56, 45), (58, 40)):
        p.note("cello-pizz", z, n, -25.5+.05*(z-16), 1., release=.25, seat=.2)
    sing_line(top_, "clarinet", [(20, 71, 2), (22, 74, 2), (24, 76, 3), (27, 74, 1), (28, 71, 2), (30, 69, 2.4)], -28.5, space=.75)
    # The painting: now it is a line. He pushes the lever, and it is the wrong way, twice.
    q = b(now["painting"])
    ripple(g, "harp", q, (50, 57, 62, 66, 69, 74), .2, -29, .2, 3)
    sing_line(top_, "violin-p", [(33, 74, 2), (35, 76, 1), (36, 78, 3), (39, 81, 3), (42, 83, 1), (43, 81, 1), (44, 78, 2), (46, 76, 2)], -26, space=.8)
    sing_line(top_, "clarinet", [(34, 66, 2), (36, 69, 3), (39, 66, 3), (42, 62, 2), (44, 66, 2), (46, 69, 2)], -31, space=.8)
    for z in (15.4, 18.1):
        for k, n in enumerate((69, 73)):
            g.box(b(z)+1.75*k, n, -25+k, .4, 2., .2, .6, "musicbox")
    # The film. Then we go back and see all four, faster and faster.
    q = b(now["film"])
    ripple(g, "harp", q, (55, 59, 62, 66, 67, 71, 74, 78), .16, -27, .2, 3)
    for name, octave, db in (("violin", 0, -24.5), ("horn-f", -12, -25), ("viola", -12, -29)):
        sing_line(top_, name, [(48, 74, 3), (51, 76, 1), (52, 78, 3), (55, 81, off-55)], db, octave=octave, space=.85, arc=((48, -2), (55, 0), (off, 3.5)))
    z, j = b(now["back"][0]), 0
    run = (57, 61, 64, 69, 73, 76, 81, 85)
    while z < off-.1:
        u = (z-b(now["back"][0]))/(off-b(now["back"][0]))
        n = run[j % 4+int(4*u*.99)]
        p.note("viola-sp" if n < 62 else "violin-sp", z, n, -36+11*u+(1 if j % 2 == 0 else 0), .22, release=.05, seat=.25*(-1)**j)
        z, j = z+(.5 if u < .25 else .25), j+1
    roll(p, 56, off-.05, 45, -37, -25, .16)
    # Click. Cello and viola are still there, as in the closing: G and D.
    def dark(name, a, z, n, db, shape):
        bows = max(1, round((z-a)/10))
        for k in range(bows):
            u, v = (a+(z-a)*j/bows for j in (k, k+1))
            x, y = (float(np.interp(w, *zip(*shape))) for w in (u+.7, v-.5))
            p.note(name, u, n, db+x, v-u+(.4 if k < bows-1 else 0), slope=y-x, slur=k > 0, release=.5 if k < bows-1 else .9, space=.9)
    dark("cello-p", off, 86, 43, -29, ((off, -3), (off+6, 0), (86, 0)))
    dark("viola-p", off+2, 86, 62, -30, ((off+2, -4), (off+8, 0), (86, 0)))
    # One small light. It runs over nine sheets, a note for each, and the fifth is B.
    nine = (62, 64, 66, 69, 71, 74, 76, 78, 81)
    glass(g, b(now["sets"]), 81, -27, -.3, .95, 3)
    for k, t in enumerate(now["rows"]):
        for j in range(3):
            n, z = nine[3*k+j], b(t+now["row"]*(j+.3)/3)
            g.box(z, n+12 if n < 74 else n, -23.5, .8, 4., -.5+.5*j, .85)
            g.note("harp", z, n, -25, 4, seat=-.5+.5*j, space=.8)
    # We compare. Row by row, very lightly, and the harmony doesn't say yet.
    for k in range(3):
        for j in range(3):
            n = nine[3*k+j]
            p.note("violin-pizz" if n > 60 else "cello-pizz", 73+2*k+.5*j, n, -27.5, .4, release=.15, seat=-.3+.3*j)
            g.box(73+2*k+.5*j, n+12 if n < 74 else n, -31, .5, 2., -.3+.3*j, .8, "musicbox")
    chord(p, 72, (0, 50, 57, 64), -37, 6.1, 1, late=.05, space=.9, release=.5)
    chord(p, 78, (45, 52, 57, 62), -36.5, 6.8, 2, late=.05, slur=True, space=.9, release=.6)
    # Red pencil round the middle one. The violin goes round its note, and stays on it.
    a, z = (b(t) for t in now["circle"])
    turn_ = (z-a)/5
    red(r, [*((a+turn_*k, n, turn_) for k, n in enumerate((71, 74, 73, 69, 66))), (z, 71, 6.6)], -25, loud=.55, arc=((a, 0), (z, 1), (z+6, -4)), seed=921)
    glass(g, z, 83, -26, 0., .95, 4)
    g.box(z, 71, -26, 1., 6., 0., .9)
    chord(p, 86, (43, 50, 59, 62), -34, 6.4, 1, late=.05, space=.9, release=.7)
    # Down to it. The other eight go out one after the other, and it is left.
    a, z = (b(t) for t in now["page"])
    for k, n in enumerate((81, 62, 78, 64, 76, 66, 74, 69)):
        g.note("harp", a+.5*k, n, -28-.6*k, 2.5, seat=.6*(-1)**k*(1-k/9), space=.85)
    chord(p, a, (0, 47, 54, 0, 71), -35, 96-a+.1, 0, late=.04, slur=True, space=.9, release=.4)
    # The light study. It sways, and it grows: every four beats a little more to see.
    grid = [(96, 4, (43, 50, 59, 66)), (100, 4, (42, 50, 57, 66)), (104, 4, (40, 52, 59, 67)), (108, 4, (38, 50, 59, 66)), (112, 3, (43, 50, 59, 67))]
    rise, top, sink, low = b(now["up"][0]), b(now["up"][1]), b(now["down"][0]), b(now["down"][1])
    for k, (q, d, notes) in enumerate(grid):
        chord(p, q, notes, -35+1.1*k, d+.12, 1.5, soft=k < 3, late=.02, slur=k > 0, space=.88, release=.35)
        p.note("cello-pizz", q, notes[0]+(12 if notes[0] < 40 else 0), -26+.6*k, 1.2, release=.3)
        up = [n+12*o for o in (0, 1) for n in notes[1:]]
        for j in range(int(2*d)):
            n = up[(0, 2, 1, 3, 2, 4, 3, 5)[j % 8]]
            g.note("harp", q+.5*j, n, -31+.9*k+(1 if j % 4 == 0 else 0), 1.6, seat=.35*np.sin(j*.785), space=.75)
            if k > 1:
                p.note("violin-pizz" if n > 60 else "cello-pizz", q+.5*j, n, -34+.9*k, .35, release=.12, seat=-.2)
    sing_line(top_, "clarinet", [(97, 71, 3), (100, 74, 3), (103, 73, 1), (104, 71, 3), (107, 69, 1)], -28, space=.8)
    sing_line(top_, "violin", [(104, 71, 3), (107, 69, 1), (108, 66, 2), (110, 69, 2), (112, 71, rise-112)], -28.5, space=.85, arc=((104, -2), (rise, 2)))
    # The light climbs, and the word on the page fades: the B goes out of the chord. Up
    # there are only fifths. It sinks, and the B is back.
    chord(p, rise, (45, 52, 57, 64), -31, top-rise+.1, -2, soft=False, late=.02, slur=True, space=.9, release=.5)
    climb = (71, 74, 76, 78, 81, 83, 85, 88)
    for k, n in enumerate(climb):
        z = rise+(top-rise)*(k/7)**.9
        g.note("harp", z, n, -28-.2*k, 3, seat=-.4+.1*k, space=.85)
        g.box(z, n, -29-.3*k, .9, 3., .4-.1*k, .9)
    top_.note("violin-p", top-1.2, 88, -30, sink-top+1.6, slope=0, release=.8, space=.95)
    top_.note("violin-p", top-.6, 81, -32, sink-top+1.2, slope=0, release=.8, space=.95)
    chord(p, top, (0, 45, 52), -37, sink-top+.6, 0, late=.05, slur=True, space=.95, release=.6)
    for k, n in enumerate(climb[::-1]):
        z = sink+(low-sink)*(k/7)**.9
        g.note("harp", z, n, -30+.4*k, 3, seat=.3-.1*k, space=.85)
        g.box(z, n, -31+.4*k, .9, 3., -.3+.1*k, .9)
    chord(p, sink+.5, (40, 52, 57, 64), -35, low-sink-.4, 3, late=.05, space=.9, release=.4)
    q = b(now["goes"][0])
    chord(p, low, (43, 50, 59, 62, 71), -32, q-low+.6, -1, late=.03, slur=True, space=.9, release=.9)
    p.note("cello-pizz", low, 43, -26, 1.5, release=.4)
    for k, n in enumerate((74, 78, 81, 83, 85, 88)):         # it leaves through the window
        g.box(q+(b(now["goes"][1])-q)*k/5, n, -28-1.2*k, .9, 3., .1+.14*k, 1.)
    # The dark page again: G and D, and we wait with them.
    dark("cello-p", q+.6, gold, 43, -27.5, ((q, -3), (q+4, 0), (gold, 2)))
    dark("viola-p", q+1.4, gold, 62, -28.5, ((q, -4), (q+5, 0), (gold, 2)))
    # The gold. Light, bang, the B, and above it the high D that the click had cut off.
    q = gold
    p.boom(q, -18, 7, damping=1.5)
    timpani(p, q, 43, -20, 0)
    p.crash(q, -26, "mf", damping=3.2)
    walls = [(q, 4, (43, 50, 59, 62, 67, 74, 83), -26.5, 0), (q+4, 4, (42, 54, 57, 62, 66, 74), -28.5, -1), (q+8, 2, (40, 52, 59, 62, 67), -31, -2)]
    for z, d, notes, db, slope in walls:
        chord(p, z, notes, db, d+.12, slope, soft=z > q+4, late=.008, slur=z > q, space=.88, release=.35)
    for z, v, d, db, vow in ((q, (43, 59, 67, 74), 3.9, -28, "ah"), (q+4, (42, 57, 66, 74), 3.9, -30.5, "ah"), (q+8, (0, 59, 64, 0), 3.4, -35, "oo")):
        sing(p, z, v, d, db, vow, "mf" if vow == "ah" else "p", 0 if z == q else -3, "TAS" if z > q else "")
    p.note("trombone", q, 50, -30, 4, slope=-2, space=.88)
    timpani(p, q+4, 42, -27, 1)
    tune = [(q, 86, 3), (q+3, 83, 1), (q+4, 81, 3), (q+7, 78, 1), (q+8, 76, 3.6)]
    for name, octave, db in (("violin", 0, -22.5), ("violin", -12, -26.5), ("horn-f", -12, -23.5), ("flute", 0, -30)):
        sing_line(top_, name, tune, db, octave=octave, space=.9, arc=((q, 1), (q+5, -1), (q+9, -6), (q+12, -10)), **(dict(seat=-.3) if octave and name == "violin" else {}))
    for k, n in enumerate((95, 91, 86, 83, 79, 74, 71, 67)):  # the willow comes down, as in the closing
        z = q+.55+6.5*(k/8)**1.1
        g.box(z, n, -24-.6*k, 1., 5., .5+.25*(-1)**k*(1-k/9), 1.)
        g.note("harp", z, n-12, -26-.6*k, 4, seat=.4, space=.95)
    ripple(g, "harp", q, (43, 50, 55, 59, 62, 67, 71, 74, 79, 83, 86), .09, -26, .1, 5)
    for z, n in ((q+4, 62), (q+5, 66), (q+6, 69), (q+7, 74), (q+8, 59), (q+9, 64)):
        g.note("harp", z, n, -31, 3, seat=.3, space=.85)
    # He looks out, and it is the open A again that `films` ended on. `year` begins as it did.
    chord(p, end-6, (45, 52, 57, 64), -33, 6.3, 8, late=.03, slur=True, space=.95, release=1.)
    for d, n in ((-5.5, 74), (-5, 76), (-4, 78), (-2, 76)):
        g.box(end+d, n, -24.5, .4, 5. if d == -2 else 2.6, -.2, .85, "musicbox")
    for j, n in enumerate((57, 59, 62, 64, 69, 71, 74, 76)):
        g.note("harp", end-4+.5*j, n-12, -36+.9*j, 2, seat=.35, space=.9)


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
    cue = scene("year")
    days = [t/beat for t in cue["days"]]
    # The city stands. The five notes, wide and calm.
    q = 16
    p.boom(q, -21.5, 7, damping=1.4)
    timpani(p, q, 38, -22.5, 0)
    p.crash(q, -30, "mf", damping=3.)
    walls = [(16, 4, (38, 50, 57, 62, 66, 69)), (20, 4, (42, 50, 57, 62, 66, 69)), (24, 4, (43, 50, 59, 62, 66, 69)), (28, 4, (45, 52, 57, 62, 64, 69))]
    for q, d, notes in walls:
        last = q == 28
        chord(p, q, notes, -30.5-(1.5 if last else 0), d+.1, 1.5 if not last else -3, soft=False, late=.012, slur=q > 16, space=.88, release=.35)
        p.note("trombone", q, notes[1], -33.5, d, slur=q > 16, slope=1 if not last else -4, space=.9)
        p.note("tuba", q, notes[0]+(12 if notes[0] < 36 else 0), -34, d, slope=-1 if not last else -4, space=.85)
    first = [(16, 74, 3), (19, 76, 1), (20, 78, 3), (23, 81, 4), (27, 83, 1), (28, 81, 2), (30, 76, 1.7)]
    fall = ((16, 0), (26, .5), (32, -6))
    sing_line(top_, "horn-f", [(q, n-12, d) for q, n, d in first], -26.5, space=.95, arc=fall)
    sing_line(top_, "violin", first, -26.5, space=.9, arc=fall)
    sing_line(top_, "violin", first, -30, octave=-12, space=.9, seat=-.2, arc=fall)
    sing_line(top_, "flute", first, -34.5, space=.95, arc=fall)
    for q, v, d, slope in ((16, (50, 57, 66, 74), 7.8, 2), (24, (43, 59, 66, 74), 3.9, 0), (28, (45, 57, 62, 76), 3.7, -4)):
        sing(p, q, v, d, -31.5, "ah", "mf", slope, "TAS" if q > 16 else "")
    for q in range(16, 32, 2):
        kit_hand(p, q, "foot", -25+(2 if q % 4 == 0 else 0)-(3 if q >= 28 else 0), 10, 0., q, .4)
        if q % 4 == 2:
            kit_hand(p, q, "lower", -29-(3 if q >= 28 else 0), 5, .12, q//4, .4)
    for q, n in ((20, 42), (24, 43), (28, 45)):
        timpani(p, q, n, -26, q//2)
    for b, notes in ((16, (50, 57, 62, 66, 69, 74, 69, 66)), (20, (54, 57, 62, 66, 69, 74, 69, 66)), (24, (55, 59, 62, 66, 69, 74, 69, 66)), (28, (52, 57, 62, 64, 69, 74, 69, 64))):
        ripple(g, "harp", b, notes, .5, -29, 0, 1.4)
        for j, n in enumerate(notes):
            lights = cue["run"] <= (b+.5*j)*beat < cue["run"]+cue["runs"]        # four small lights run through the streets
            p.note("violin-pizz" if lights else "viola-sp", b+.5*j, n if n > 54 else n+12, -34+(1 if j % 4 == 0 else 0)-(3 if b == 28 else 0), .3, release=.08,
                   **(dict(seat=float(.7*np.sin(j*.785+b))) if lights else {}))
    # Eight days, one every three beats. The line climbs one step for each of them,
    # a whole octave up, and each day somebody else joins in.
    steps = (74, 76, 78, 79, 81, 83, 85, 86)
    under = ((38, 50, 57, 62, 66), (37, 49, 57, 64, 69), (35, 47, 54, 62, 66), (43, 50, 59, 62, 67), (42, 54, 57, 62, 69), (43, 55, 59, 62, 67), (45, 52, 57, 64, 69), (45, 52, 55, 62, 67))
    edge = [*days, cue["made"]/beat]
    red(r, [(q, n, edge[k+1]-q) for k, (q, n) in enumerate(zip(days, steps))], -25, loud=.7, arc=((days[0], -2.5), (edge[-1], 2.5)), slides=(3, 7), seed=825)
    for k, (q, n, notes) in enumerate(zip(days, steps, under)):
        d, more = edge[k+1]-q, .95*k                        # more: decibels, a little every day
        x = .75*(-1)**k*(1-k/9)
        chord(p, q, notes, -36+more, d+.08, 1.5, soft=k < 3, late=.012, slur=k > 0, space=.85, release=.3)
        p.boom(q, -31+1.1*k, 7, -3)
        kit_hand(p, q, "foot", -30+more, 7 if k < 4 else 10, 0., k, .38)
        p.note("cello-pizz", q, notes[0]+(12 if notes[0] < 38 else 0), -25+.5*k, 1.2, release=.25)
        for z in (1, 2):                                    # two and three
            for i_, m in enumerate(notes[2:4]):
                p.note("violin-pizz", q+z+.02*i_, m, -33+more, .35, release=.12, seat=-.25+.1*i_)
            if k > 1:
                kit_hand(p, q+z, "upper", -36+more, 5, -.15, k+z, .3)
        # Its tower stacks up. Every day it is a little higher.
        scale = [m for m in (62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93)][k//2:k//2+5+k]
        for i_, m in enumerate(scale):
            u = cue["day"]/beat*.92*(i_/len(scale))**.85
            g.box(q+u, min(m, 93), -29+.35*k+.2*i_, .6, 2., x, .75)
            if i_ % 2 == 0:
                g.note("harp", q+u, m, -31+.4*k, 1.6, seat=x, space=.75)
        if k > 1:                                           # strings in eighths, then in triplets of the bar
            for i_ in range(6 if k < 5 else 12):
                z = q+i_*d/(6 if k < 5 else 12)
                m = notes[2:][i_ % 3]
                p.note("viola-sp" if m < 62 else "violin-sp", z, m+(12 if i_ % 2 and k > 3 else 0), -40+1.4*k+(1.5 if i_ % (2 if k < 5 else 4) == 0 else 0), .25, release=.07, seat=float(.4*(-1)**i_))
        if k >= 3:
            top_.note("horn-f", q, n-12, -30+.9*k, d, slur=k > 3, slope=1, release=.2, space=.92)
        if k >= 4:
            top_.note("violin", q, n, -31.5+.8*k, d, slur=k > 4, slope=1, release=.2, space=.86)
            timpani(p, q, notes[0]+(12 if notes[0] < 42 else 0), -31+.9*k, k)
        if k >= 5:
            top_.note("trumpet", q, n-12, -37+.9*k, d, slur=k > 5, slope=2, release=.15, space=.92)
            sing(p, q, (0, notes[1]+(12 if notes[1] < 50 else 0), notes[3], n-12 if n < 84 else n-12), d-.1, -37+.9*k, "ah", "mf", 2, "TAS" if k > 5 else "")
    roll(p, days[-1], edge[-1]-.05, 45, -34, -22, .16)
    p.swell(edge[-1], -26, 1.)
    p.swell(edge[-1]-.1, -29, .75, -.45)
    # "Made in eight days." The summit. `o` is its first beat.
    o = round(cue["made"]/beat)
    q = o
    p.boom(q, -17, 7, damping=1.6)
    timpani(p, q, 38, -18, 1)
    p.crash(q, -23.5, "ff", damping=3.6)
    p.gong(q, -28, 0, 6.)
    summit = [(o, 4, (38, 50, 57, 62, 69, 74, 78, 81)), (o+4, 4, (42, 54, 57, 62, 69, 74, 78, 81)), (o+8, 4, (34, 46, 53, 62, 65, 69, 77, 81)),
              (o+12, 3, (36, 48, 55, 62, 64, 67, 76, 79))]
    for q, d, notes in summit:
        chord(p, q, notes, -25.5, d+(.08 if q < o+12 else 0), 1.5, soft=False, late=.004, slur=q > o, space=.85, release=.3 if q < o+12 else .12)
        for j, n in enumerate(notes[1:3]):
            p.note("trombone", q, n, -27-j, d, slur=q > o, slope=1, space=.85, release=.12)
        p.note("tuba", q, notes[1], -28, d, slope=0, space=.8, release=.12)
        p.boom(q+2, -22.5, 7, -3.5)
        for k in (1.5, 3, 3.5):
            if q+k < o+15:
                timpani(p, q+k, (notes[0]+12 if notes[0] < 42 else notes[0])+(7 if k == 3 else 0), -26.5, int(k), True)
        if q > o:
            p.boom(q, -19.5, 7)
            timpani(p, q, notes[0]+12 if notes[0] < 42 else notes[0], -21.5, q//4)
            p.crash(q, -28, "mf")
    top = [(o, 74, 3), (o+3, 76, 1), (o+4, 78, 3), (o+7, 81, 5), (o+12, 86, 3)]
    sing_line(top_, "horn-f", [(q, n-12, d) for q, n, d in top], -22.5, space=.9)
    sing_line(top_, "trumpet", top, -26.5, space=.9)
    sing_line(top_, "violin", top, -23.5, space=.85)
    sing_line(top_, "violin", top, -26, octave=12, space=.85, seat=-.5)
    sing_line(top_, "flute", top, -31, octave=0, space=.9)
    sing_line(top_, "oboe", top, -32, space=.9)
    for q, v, d, vow in ((o, (50, 57, 69, 78), 3.9, "ah"), (o+4, (54, 62, 69, 78), 3.9, "ah"), (o+8, (46, 58, 69, 77), 3.9, "ah"), (o+12, (48, 60, 67, 79), 2.9, "ah")):
        sing(p, q, v, d, -25.5, vow, "f", 1.5, "TAS" if q > o else "")
    figure = ((62, 69, 74, 78), (62, 69, 74, 78), (58, 65, 69, 74), (60, 64, 67, 74))
    for j in range(60):
        q = o+.25*j
        f = figure[min(3, int((q-o)//4))]
        n = f[(0, 1, 2, 3, 2, 1)[j % 6]]
        p.note("viola-sp", q, n, -30+(1.5 if j % 4 == 0 else -.6), .24, release=.06, seat=.2)
        p.note("violin-sp", q, n+12, -31+(1.5 if j % 4 == 0 else -.6), .22, release=.06, seat=-.55)
        if j % 2 == 0:
            p.note("cello-sp", q, f[0]-12, -28+(1.5 if j % 4 == 0 else 0), .4, release=.09)
    for q in range(o, o+15):
        kit_hand(p, q, "foot" if q % 2 == 0 else "lower", -20.5 if q % 4 == 0 else -24, 10 if q % 2 == 0 else 5, .1*(q % 2), q, .4)
        if q % 2:
            kit_hand(p, q+.5, "upper", -26.5, 5, -.2, q, .32)
    for k, n in enumerate((62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88)):
        q = o+.9*k
        g.box(q, n, -23, .8, 3., float(.7*np.sin(k*np.pi/6)), .8)
        g.note("harp", q, n, -26, 2, seat=float(.7*np.sin(k*np.pi/6)), space=.8)
    # Everybody stops. One voice is still there: the line, on its way home.
    red(r, [(o, 86, 4.), (o+4, 90, 4.), (o+8, 89, 4.), (o+12, 86, 2.2), (o+14.2, 81, .8), (o+15, 79, 3.)], -22.5, loud=.72, arc=((o, -2), (o+12, 0), (o+14.5, -2), (o+17.5, -6)), slides=(1,), seed=823)


def whirl(s):
    """After the breath: the windows leave the houses once more. The swirl has an
    empty eye, draws itself up to full height and lets go."""
    p, g, r, top_ = s("band2", 85), s("gold2", 86), s("red", 82), s("lead", 83)
    o = round(scene("year")["full"]/beat)                   # it stands at full height
    chord(p, o-3, (0, 50, 57, 62, 69), -36, 3.05, 8, soft=True, late=.05, release=.2)
    ripple(g, "harp", o-3, (50, 54, 57, 62, 66, 69, 74, 78, 81, 86, 90, 93), .25, -31, .5, 2.)
    p.swell(o, -28, .8)
    p.boom(o, -20.5, 7)
    timpani(p, o, 38, -21.5, 0)
    p.crash(o, -28, "mf")
    turns = [(o, 3.5, (38, 50, 57, 62, 69, 74), 0), (o+3.5, 2.5, (43, 50, 59, 66, 74), 3), (o+6, 2.5, (45, 52, 57, 64, 73, 76), 5), (o+8.5, 3.8, (45, 52, 57, 62, 71), -8)]
    for q, d, notes, slope in turns:
        last = q == o+8.5
        chord(p, q, notes, -28.5+(1 if q == o+6 else -4 if last else 0), d+.1, slope, soft=last, late=.01, slur=q > o, space=.9, release=.5)
        sing(p, q, (0, notes[2], notes[3], notes[4]), d-.1, -31-(4 if last else 0), "oo" if last else "ah", "p" if last else "mf", slope, "TAS" if q > o else "")
    roll(p, o+5.5, o+8.4, 45, -36, -26, .16)
    p.swell(o+8.4, -31, .9)
    ring = ((62, 66, 69, 74, 78, 81, 86, 81, 78, 74, 69, 66), (62, 67, 71, 74, 79, 83, 86, 83, 79, 74, 71, 67), (61, 64, 69, 73, 76, 81, 85, 81, 76, 73, 69, 64), (62, 64, 69, 71, 76, 81, 83, 81, 76, 71, 69, 64))
    for j in range(66):
        q = o+j/6
        f = ring[0 if q < o+3.5 else 1 if q < o+6 else 2 if q < o+8.5 else 3]
        n = f[j % 12]
        db = np.interp(q-o, (0, 3.5, 8.3, 8.6, 11), (-29.5, -31.5, -28, -34, -43))
        p.note("violin-sp", q, n, db+(1.5 if j % 6 == 0 else 0), .22, release=.06, seat=float(.8*np.sin(j*np.pi/6)))
        g.note("harp", q, f[(j+6) % 12], db, 1., seat=float(-.8*np.sin(j*np.pi/6)), space=.8)
        if j % 2 == 0:
            g.box(q, n if n > 70 else n+12, db+3, 1., 2., float(.8*np.cos(j*np.pi/6)), .9)
    sing_line(top_, "horn-f", [(o, 62, 1.5), (o+1.5, 64, .5), (o+2, 66, 1.5), (o+3.5, 69, 2.5), (o+6, 73, 1), (o+7, 76, 1.5)], -24.5, space=.95, arc=((o, 0), (o+7, 2)))
    sing_line(top_, "violin", [(o, 74, 1.5), (o+1.5, 76, .5), (o+2, 78, 1.5), (o+3.5, 81, 2.5), (o+6, 85, 1), (o+7, 88, 1.5)], -26, space=.9, arc=((o, 0), (o+7, 2)))
    # It lets go, and the line comes down out of it.
    red(r, [(o+8.5, 86, 1.5), (o+10, 83, .8), (o+10.8, 81, .8), (o+11.6, 78, .8), (o+12.4, 74, 1.)], -24, loud=.62, arc=((o+8, 1), (o+13, -4)), seed=824)


# ------------------------------------------------------------------ names
def names(s):
    p, g, r, top_ = s("band", 90), s("gold", 91), s("red", 92), s("lead", 93)
    # Four bars alone, four with the strings, four where the cellos have it, low and
    # close, and the others breathe. Two bars with everybody, and two for the last
    # card, which has a downbeat of its own.
    assert round(lasts["names"]/3.2) == 16, "the song has sixteen bars"
    harmony = [(38, 50, 57, 62, 66), (42, 50, 57, 62, 69), (43, 50, 59, 62, 66), (45, 52, 57, 62, 64),
               (35, 47, 54, 62, 69), (43, 50, 59, 66, 69), (40, 52, 59, 62, 67), (45, 52, 57, 61, 67),
               (43, 50, 59, 62, 67), (40, 52, 59, 62, 67), (36, 48, 55, 64, 71), (45, 52, 57, 62, 67),
               (42, 54, 57, 62, 69), (43, 50, 59, 62, 69), (45, 50, 57, 62, 66), (45, 52, 57, 62, 64)]
    level = [-38.5, -37.5, -36.5, -35.5, -33.5, -33, -32, -31.5, -37.5, -37, -36, -34, -32, -33.5, -33, -41]
    flow = [(50, 57, 62, 66, 69, 66, 62, 57), (54, 57, 62, 69, 74, 69, 62, 57), (55, 59, 62, 66, 71, 66, 62, 59), (52, 57, 62, 64, 69, 64, 62, 57),
            (54, 59, 62, 69, 74, 69, 62, 59), (55, 59, 66, 69, 74, 69, 66, 59), (52, 59, 62, 67, 71, 67, 62, 59), (52, 57, 61, 67, 73, 67, 61, 57),
            (55, 59, 62, 67, 71, 67, 62, 59), (52, 59, 62, 67, 71, 67, 62, 59), (52, 55, 60, 64, 71, 64, 60, 55), (52, 57, 62, 67, 69, 67, 62, 57),
            (54, 57, 62, 69, 74, 69, 62, 57), (55, 59, 62, 69, 71, 69, 62, 59), (50, 57, 62, 66, 69, 66, 62, 57), (52, 57, 62, 64, 69, 64, 62, 0)]
    all_ = 12                                               # the bar where everybody comes in
    full = 4, 5, 6, 7, all_
    for b, notes in enumerate(harmony):
        q = 8*b
        chord(p, q, notes[:4] if b < 4 else notes, level[b], 8.1, (level[min(len(level)-1, b+1)]-level[b])*1.2, soft=b not in full, late=.03, slur=b > 0, space=.9, release=.5)
        root = notes[0]
        p.note("bass" if b in full else "bass-p", q, root if root < 48 else root-12, level[b]+4.5, 8.1, slope=1, slur=b > 0, release=.5, space=.7)
        p.note("cello" if b in full else "cello-p", q+.05, root+12 if root < 40 else root, level[b]+3.5, 8., slope=1, slur=b > 0, release=.5, space=.8)
        p.note("viola" if b in full else "viola-p", q+.05, notes[2], level[b]+2.5, 8., slope=1.5, slur=b > 0, release=.5, space=.85)
        # The piano keeps the time to itself at first: a left hand, two answers.
        if b < 4 or b in (8, 9) or b > all_:
            soft = -2 if b > all_+2 else 1 if b == all_+2 else 0
            for off, n, d, db in ((0, notes[0], 6, 0), (2, flow[b][2], 3, -4), (3, flow[b][3], 4, -2.5), (5, flow[b][4], 3, -1.5), (6, flow[b][5], 2.5, -4)):
                if n and not (b == all_+3 and off > 4):
                    g.felt(q+off+(.03 if off else 0), n, -25.5+db+soft, d, space=.5)
        else:                                                    # then it flows, harp and piano hand in hand
            for j, n in enumerate(flow[b]):
                arch = 1.5*np.sin(np.pi*(j+.5)/8)+(1.2 if j == 0 else 0)-(1.2 if j % 2 else 0)
                (g.note("harp", q+j+.02*np.sin(j*2.1+b), n, -32+arch, 1.9, seat=.35, space=.65) if (j+b) % 2 or b in (6, 7, all_) else None)
                (g.felt(q+j, n, -28.5+arch, 2.2, space=.45) if (j+b) % 2 == 0 or b in (7, all_) else None)
        if 2 <= b < all_+2:
            for off, n, d in ((0, notes[0], 1.5), (3, notes[1], .8), (4, notes[1], 1.2), (6, notes[0]+(12 if notes[0] < 38 else 0), 1.)):
                if b in (*full, 10, 11, all_+1) or off in (0, 4):
                    p.note("cello-pizz", q+off, n if n >= 36 else n+12, -27.5-(2 if off else 0)+(1 if b in full else 0), d, release=.25)
        if b in (3, *full, 11, all_+1):
            v = 1. if b in full else -2
            kit_hand(p, q, "foot", -28+v, 7, 0., b, .4)
            if b in (*full, all_+1):
                kit_hand(p, q+3, "foot", -32+v, 7, 0., b+1, .35)
                kit_hand(p, q+4, "lower", -32+v, 5, .1, b, .4)
        if b in (6, 7, all_):
            for j in range(8):
                p.note("viola-sp", q+j+.5, flow[b][j]+(12 if flow[b][j] < 55 else 0), -37+(1 if j % 2 else 0), .3, release=.09)
    # A tune with room for a name in every bar. The line has it first, alone.
    A = [(0, 66, 3), (3, 67, 1), (4, 69, 4), (8, 74, 3), (11, 73, 1), (12, 71, 2), (14, 69, 2),
         (16, 71, 3), (19, 69, 1), (20, 67, 2), (22, 62, 2), (24, 64, 5), (29, 66, 1), (30, 67, 1.7)]
    B = [(32, 69, 3), (35, 71, 1), (36, 74, 4), (40, 78, 3), (43, 76, 1), (44, 74, 2), (46, 71, 2),
         (48, 79, 3), (51, 78, 1), (52, 76, 2), (54, 74, 2), (56, 76, 4), (60, 73, 2), (62, 76, 1.8)]
    # The middle belongs to the cellos: the five notes in G, low and close. The
    # line listens to them, and answers.
    M = [(64, 55, 1.5), (65.5, 57, .5), (66, 59, 2), (68, 62, 4), (72, 67, 3), (75, 66, 1), (76, 64, 4),
         (80, 64, 3), (83, 62, 1), (84, 60, 2), (86, 59, 2), (88, 57, 4), (92, 62, 3), (95, 64, 1)]
    card = 112
    assert abs(scene("names")["source"]/beat-card) < .6, "the last card comes on the first beat of a bar"
    C = [(96, 78, 5), (101, 76, 1), (102, 74, 2), (104, 83, 4), (108, 81, 3), (111, 79, 1), (112, 78, 3.8)]
    red(r, A, -24, loud=.58, arc=((0, -1), (9, 1), (20, 0), (31, 1.5)), seed=921)
    red(r, B, -24.5, loud=.7, arc=((32, 0), (41, 1), (48, 2.5), (63, 2)), slides=(7,), seed=922)
    red(r, [(69.5, 74, 1.5), (71, 76, 1), (72, 83, 4), (76, 79, 4), (80, 76, 4), (84, 79, 2), (86, 76, 2), (88, 74, 4), (92, 73, 2), (94, 76, 1.8)], -27, loud=.5, arc=((69, -2), (76, 0), (95, 1.5)), seed=925)
    red(r, C, -25, loud=.75, arc=((96, 1), (104, 2.5), (112, 1.5), (116, -5)), seed=923)
    sing_line(top_, "cello", [(q, n, d) for q, n, d in A if q >= 16], -31, octave=-12, space=.85, arc=((16, -4), (31, 1)))
    sing_line(top_, "cello", M, -26, space=.8, arc=((64, -1), (76, 1), (88, 0), (95, 2)))
    sing_line(top_, "cello", M, -30, space=.85, seat=.3, arc=((64, -1), (76, 1), (88, 0), (95, 2)))
    sing_line(top_, "horn-f", [n for n in M if n[0] >= 80], -33, space=.95, arc=((80, -3), (95, 2)))
    for name, octave, db in (("violin", 0, -26), ("violin", -12, -29), ("flute", 0, -35)):
        sing_line(top_, name, B, db, octave=octave, space=.86, arc=((32, -1.5), (48, 1.), (63, 1.5)), **({"seat": -.2} if octave else {}))
    for name, octave, db in (("violin", 0, -24.5), ("violin", -12, -27.5), ("flute", 0, -34), ("oboe", 0, -34)):
        sing_line(top_, name, C, db, octave=octave, space=.88, arc=((96, 0), (104, .5), (108, -1.5), (112, -1), (116, -9)), **({"seat": -.2} if octave == -12 else {}))
    # Each of the two films is remembered on its maker's card: a finger on a
    # glass, and a music box. They answer in the bars where the tune holds still.
    for k, (q, n) in enumerate(((21.5, 74), (22.5, 76), (23, 78), (25.5, 81), (27, 86))):
        glass(g, q, n, -30, .4, .95, k)
    for q, n in ((37, 74), (37.5, 76), (38, 78), (39, 81), (45.5, 78), (46, 76), (47, 74)):
        g.box(q, n+12 if q > 45 else n, -28, .4, 2.6, -.3, .85, "musicbox")
    # Under it the five notes go on in the horns.
    sing_line(p, "horn-f", [(32, 50, 3), (35, 52, 1), (36, 54, 3), (39, 57, 5), (44, 62, 4), (48, 59, 4), (52, 55, 4), (56, 57, 4), (60, 61, 4),
                            (96, 62, 8), (104, 59, 8), (112, 57, 6)], -30.5, space=.95)
    for q, v, d in ((48, (0, 55, 67, 79), 7.9), (56, (0, 57, 67, 76), 7.9), (88, (0, 57, 62, 74), 7.9), (96, (0, 57, 69, 78), 7.9), (104, (0, 59, 66, 74), 7.9), (card, (0, 57, 66, 74), 6)):
        sing(p, q, v, d, {88: -36, 104: -34, card: -32.5}.get(q, -31.5), "oo" if q in (48, 88, 104) else "ah", "p" if q in (48, 88, 104) else "mf", 2 if q < 96 else -3, "TAS" if q in (56, 96, 104, card) else "")
    timpani(p, 32, 47, -30, 0)
    timpani(p, 96, 42, -27, 1)
    roll(p, 93.5, 96, 45, -39, -30)
    p.swell(32, -39, .9)
    p.swell(96, -33, .9)
    # The last card says where all the news came from. It has the five notes with
    # which the film began, on harp and bells.
    timpani(p, card, 45, -28, 1)
    p.swell(card, -35, .9)
    for q, n in ((0, 74), (1, 76), (1.75, 78), (2.5, 81), (3, 86)):
        g.note("harp", card+q, n-12, -27+.4*q, 4, seat=.3, space=.85)
        g.box(card+q, n, -27+.4*q, .9, 5., .1, .9)
    # Then one violin and a piano, and the phrase that is never finished:
    # its E is still there when the next morning begins, until the line is
    # back on the page.
    red(r, [(116, 67, 2.), (118, 66, 2.), (120, 62, 3.), (123, 64, 5.), (128, 64, 4.)], -24, loud=.56, arc=((115, 1), (122, 0), (127, -4), (129, -7), (132, -17)), seed=924)
    # December's covers climb into the address, one after another.
    out = (66, 71, 69, 74, 71, 76, 74, 78, 76, 81, 78, 83, 81, 86, 83, 88, 90, 86, 88, 90, 93)
    climb = (scene("year")["last"]+scene("year")["lastWay"]-lasts["year"])/beat    # when the first of them is there
    count = sum(d.startswith("12") for d in covers())
    for k in range(count):                                  # as many as there are days of December in the film
        n = out[round(k*(len(out)-1)/(count-1))]
        g.box(climb+2.6/(count-1)/beat*k, n, -36-.22*k+g.rng.normal(0, .8), 1., 2.6, float(.6*np.sin(k*1.9)), 1.)


# ------------------------------------------------------------------- dawn
WHOLE = (12.8, 14.4)                                        # the motif's last two notes, seconds of `dawn`, as slow as the dots


def close(t):
    """The hall behind the last note sinks as evenly as a bell does, and is gone with the
    picture's last moment. Nothing is cut off."""
    z = lasts["dawn"]
    return 10**(-10/20*np.clip((t-WHOLE[1]-.8)/(z-WHOLE[1]-.8), 0, 1)**1.2)*np.clip((z-.03-t)/1.3, 0, 1)


def dawn(s):
    p, g = s("band", 100), s("gold", 101)
    chord(p, 0, (43, 50, 59, 66), -39, 10, 0, late=.15, space=1.1, release=1.2)
    chord(p, 10, (38, 50, 57, 64), -39, 10.4, -1, late=.15, space=1.1, release=1.6)
    chord(p, 20, (38, 50, 57), -39, 15, -7, late=.1, space=1.1, release=2.6, slur=True)
    for q, n, db in ((0, 43, -30), (.06, 59, -31), (1, 66, -30), (10, 38, -31), (10.06, 57, -32), (11, 64, -31)):
        g.felt(q, n, db, 7, space=.6)
    # The first sun reaches the three dots.
    dots = scene("dawn")["dots"]
    for t, n in zip(dots, (74, 76, 78)):
        g.box(t/beat, n, -23.5, 1., 12., .02, 1.)
        g.felt(t/beat, n-12, -25, 10, space=.8)
    # And the two that belong to them. It is the only time that the phrase comes to its
    # end and nothing follows.
    for t, n, more in zip(WHOLE, (81, 86), (.8, 3.8)):
        g.box(t/beat, n, -23.5+more, 1., 16., .02, 1.)
        g.felt(t/beat, n-12, -25+more, 12, space=.8)
    # A low D under the last one, and the third that the strings have left open.
    q = WHOLE[1]/beat
    g.felt(q, 38, -27, 11, space=.7)
    g.felt(q+.05, 50, -28.5, 11, space=.7)
    for k, n in enumerate((57, 62, 66)):
        g.note("harp", q+.12*k, n, -31, 10, seat=.2, space=.95)
    chord(p, q-1.1, (50, 57, 66), -36.5, 7, -6, late=.1, space=1.1, release=2.6)


PARTS = {"landing": (landing,), "open": (opening,), "snow": (snow,), "pool": (pool,), "swirl": (swirl, windows), "music": (music,), "films": (films,), "lamp": (lamp,),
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
    level = {"red": .50, "gold": .52, "gold2": .55, "gold3": .55}
    stems = {k: v.print(level.get(k, .46)) for k, v in stages.items()}
    notes = [dict(group=k, t=round(v.moved(t/beat)*beat, 4), name=n, note=m, hold=d, db=db) for k, v in stages.items() for t, n, m, d, db in v.log]
    return stems, sorted(notes, key=lambda e: e["t"])
