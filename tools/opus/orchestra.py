"""Everyone under the words. The town is built by pizzicato and wood, Claude's
answer is a few long bows, and the doors open on the whole orchestra."""
import numpy as np

from chorale import line as sing
from desk import Chairs, STOP, beat, events, roll, timpani

LOW = {"bass": 1.2, "cello": 0., "viola": -1., "violin": -2.8}


def pad(p, q, notes, db, length, slope=0., space=.74, soft=True, late=.0, release=.3, slur=False):
    """A string chord. The desks don't quite breathe together."""
    for j, n in enumerate(notes):
        if not n:
            continue
        chair = "bass" if n <= 40 else "cello" if n <= 54 else "viola" if n <= 65 else "violin"
        name = chair+("-p" if soft else "")
        p.note(name, q+late*j, n, db+LOW[chair], length-late*j, slope=slope, space=space,
               lean=(.02, -.006, .012, -.014, .008, -.01)[j % 6], release=release, slur=slur)


def plucks(p, q, notes, db, step=1., length=.62, space=.5):
    """One bass note at a time on the floor, with a little weight on the first."""
    for j, n in enumerate(notes):
        if n:
            p.note("cello-pizz", q+j*step, n, db-(0, 2.1, .9, 1.7)[j % 4], length, release=.2,
                   seat=.21, space=space)


def tuck(p, q, notes, db, length=.36, space=.52):
    """The off-beat answer: two or three violins held like guitars."""
    for j, n in enumerate(notes):
        p.note("violin-pizz", q+.012*j, n, db-1.1*j, length, release=.13, seat=-.27+.07*j, space=space)


def harp(p, q, notes, db, step=.5, fall=.0, length=1.6, space=.68):
    for j, n in enumerate(notes):
        if n:
            p.note("harp", q+j*step, n, db-fall*j-(1.2 if j % 2 else 0), length, seat=.34, space=space)


def tune(p, name, notes, db, space=.7, **kw):
    """A short answer. Notes are (beat, pitch, beats)."""
    before = None
    for q, n, d in notes:
        near = before is not None and abs(before[0]+before[1]-q) < .02 and 0 < abs(before[2]-n) <= 4
        p.note(name, q, n, db, d*.96, release=.09 if d < .5 else .18, slur=near, space=space, **kw)
        before = (q, d, n)


# --------------------------------------------------------------- to the stop
def desk(p):
    """0-8. A lamp, a sheet of paper. The chord unfolds when the paper does."""
    p.note("violin-p", 0, 81, -37.5, 4.15, slope=2, lean=.12, space=.95, release=.5)
    p.note("violin-p", 0, 76, -39.5, 7.7, slope=-1, lean=.12, space=.95, release=.5)
    p.note("felt", 0, 38, -28, 3.8, space=.6)
    p.note("harp", 0, 50, -25.5, 3.8, space=.7)
    p.note("harp", .02, 62, -32, 3.6, space=.8)
    p.note("felt", 4, 38, -31, 3.7, space=.6)
    p.note("harp", 4, 50, -30, 3.6, space=.7)
    p.note("violin-p", 4, 79, -38, 3.8, slope=-3, space=.95, release=.5)
    folds = [e["beat"] for e in events() if e["name"] == "unfold"]
    for j, (q, n) in enumerate(zip(folds, (57, 64, 67, 69))):
        p.note("harp", q, n, -30.5+.6*j, 2.2, seat=.3-.12*j, space=.85)
        p.note("viola-p" if n < 65 else "violin-p", q, n, -40+.5*j, 7.75-q, slope=1.5, space=.95,
               seat=-.05-.1*j, release=.4)
    harp(p, 7.25, (57, 62, 64), -31, .25, -.6, 1.2)


def hill(p):
    """8-16. Light on its feet. The hill breathes in and the bassoon nods."""
    plucks(p, 8, (38, 45, 42, 45), -23.5)
    for q in (8.5, 9.5, 11.):
        tuck(p, q, (62, 66), -31)
    p.note("bassoon", 8, 50, -30, .4, release=.09)
    p.note("bassoon", 9, 57, -32, .4, release=.09)
    for n, name in ((50, "cello-p"), (57, "cello-p"), (62, "viola-p"), (66, "viola-p")):
        p.note(name, 9.55, n, -34.5, 1.75, slope=7, release=.34, space=.8)
    tune(p, "bassoon", [(10.5, 54, .25), (10.75, 55, .25), (11., 57, .45)], -29.5)
    plucks(p, 12, (38, 47, 38, 45), -23.5)
    for q in (12.5, 13.5, 14.5):
        tuck(p, q, (59, 62, 67), -31.5)
    p.note("bassoon", 12, 55, -30.5, .4, release=.09)
    p.note("bassoon", 13, 59, -32, .4, release=.09)
    p.note("bassoon", 14, 50, -29, .5, release=.1)
    tune(p, "clarinet", [(14.5, 71, .25), (14.75, 74, .25), (15., 79, .45)], -31.5)


def window(p):
    """16-24. The strings are not there until the lamp comes on."""
    plucks(p, 16, (47, 0, 42, 0), -24)
    tuck(p, 16.5, (62, 66), -32.5)
    pad(p, 17, (47, 54, 57, 62), -33, 2.95, 3., late=.02)
    harp(p, 17, (59, 62, 66), -31, .5, .8)
    pad(p, 20, (40, 52, 55, 59, 62), -31.5, .98, 1.5, release=.16)
    pad(p, 21, (33, 45, 55, 61, 64), -31, .98, 1.5, release=.16)
    pad(p, 22, (38, 50, 57, 62, 66), -30.5, 1.75, -3., release=.34)
    plucks(p, 20, (40, 45, 38), -25)
    p.note("horn", 20, 52, -37, .95, space=.95)
    p.note("horn", 21, 55, -36.5, .95, slur=True, space=.95)
    p.note("horn", 22, 54, -34.5, 1.8, slope=-3, space=.95, slur=True)
    harp(p, 22, (50, 57, 62, 66, 69, 74), -28, .09, .5, 2.)
    tune(p, "bassoon", [(22.75, 57, .25), (23., 54, .5), (23.5, 47, .4)], -31)


def rain(p):
    """24-30. Drops turn into a downpour, and the whole band leans into "stop"."""
    plucks(p, 24, (40, 47, 40, 47), -24)
    tuck(p, 24.5, (59, 66), -31.5)
    tuck(p, 25.5, (62, 67), -31.5)
    drops = np.random.default_rng(2630)
    q = 26.
    while q < 29.95:
        u = (q-26)/4
        pool = (76, 79, 83, 86, 78) if q < 28 else (76, 79, 81, 86, 74)
        n = int(drops.choice(pool))
        name = "violin-pizz" if drops.random() < .6 else "harp"
        p.note(name, q, n, -36+5*u+drops.uniform(-2.5, 1.5), .3, release=.1,
               seat=float(drops.uniform(-.7, .7)), space=.55)
        q += float(drops.choice((.25, .5, .25, .25 if u > .4 else .75)))
    for i in range(8):                       # Em9 in eighths, then A7 in sixteenths
        if i < 4:
            p.note("viola-sp", 26+.5*i, (59, 64, 62, 64)[i], -35+.7*i, .3, release=.08)
            p.note("cello-sp", 26+.5*i, (52, 47, 52, 55)[i], -33+.6*i, .3, release=.08)
        for k in range(2):
            j = 2*i+k
            if j < 8:
                u = j/7
                q = 28+.25*j
                p.note("viola-sp", q, (57, 62, 64, 67, 64, 67, 69, 67)[j], -33.5+7.5*u, .22, release=.06)
                if j % 2 == 0 or j > 4:
                    p.note("cello-sp", q, (45, 45, 52, 45, 55, 45, 57, 45)[j], -31+6.5*u, .24, release=.06)
                if j >= 2:
                    p.note("violin-sp", q, (0, 0, 69, 74, 76, 79, 81, 83)[j], -35+8*u, .22, release=.06)
    for n, name, db in ((45, "cello", -32), (55, "viola", -34), (62, "viola", -35), (57, "horn", -36)):
        p.note(name, 28, n, db, 2.4, slope=11, release=.1)
    p.note("bass-p", 28, 33, -31, 2.4, slope=9, release=.1)
    roll(p, 28.75, 30, 45, -41, -29)
    p.swell(30, -38, .95)


# ---------------------------------------------------------------- after it
def road(p):
    """32-40. A walking bass, and one line that has been told it may roam."""
    plucks(p, 32, (42, 45, 50, 45), -23.8)
    plucks(p, 36, (43, 47, 50, 47), -23.2)
    p.note("bassoon", 32, 54, -31, .4, release=.09)
    for q in (32.5, 33.5):
        tuck(p, q, (57, 62), -31.5)
    walk = (57, 62, 66, 62, 57, 62, 66, 69, 59, 62, 66, 62, 59, 62, 67, 66)
    for j, n in enumerate(walk[4:], 4):
        q = 32+.5*j
        p.note("viola-sp", q, n, -34.5+(1.3 if j % 2 == 0 else -1)+.12*j, .33, release=.1, space=.6)
    for j, n in enumerate((55, 59, 62, 66, 62, 59)):
        p.note("cello-sp", 36+.5*j, n-12, -34, .33, release=.1)
    pad(p, 34, (50, 57, 62), -36, 1.95, 2)
    pad(p, 36, (43, 50, 59, 66), -34.5, 3.4, -1)
    tune(p, "flute", [(38.5, 83, .25), (38.75, 81, .25), (39., 79, .25), (39.25, 78, .25), (39.5, 74, .4)], -30.5)
    harp(p, 32, (54, 62), -29.5, 1.)
    harp(p, 36, (55, 62, 66, 71), -30.5, .5, .4)


def bridge(p):
    """40-48. Each new building brings another chair to the table."""
    plucks(p, 40, (38, 45, 50, 45), -22.8)
    plucks(p, 44, (43, 43, 47, 42), -22.4)
    for q, a in ((40.5, (62, 66)), (41, (57, 62)), (42.5, (62, 66)), (43, (57, 64)), (44.5, (59, 62)), (47, (59, 62))):
        tuck(p, q, a, -31)
    p.note("horn", 40, 50, -32.5, 3.8, slope=1.5, space=.9)
    p.note("horn", 40, 57, -33.5, 3.8, slope=1.5, space=.9)
    harp(p, 40, (50, 57, 62, 66, 69, 66, 62, 0), -29.5)
    pad(p, 40, (38, 0, 57, 62, 66), -35, 3.85, 2.5)
    pad(p, 44, (43, 50, 59, 62, 66), -31.5, 1.03, 1, release=.18)
    pad(p, 45, (43, 52, 57, 61, 69), -31, 1.03, 1, release=.18)
    pad(p, 46, (35, 47, 54, 59, 66), -30.5, 1.6, -2)
    p.note("horn", 44, 55, -31.5, 1., slope=.5, space=.9)
    p.note("horn", 45, 57, -31, 1., slur=True, space=.9)
    p.note("horn", 46, 59, -30.5, 1.7, slur=True, slope=-2, space=.9)
    harp(p, 44, (55, 59, 57, 61, 59, 62, 66, 0), -29, length=.95)
    tune(p, "oboe", [(46.5, 74, .5), (47, 73, .25), (47.25, 71, .3)], -31.5)
    p.note("clarinet", 42, 66, -36, 1.8, space=.8)
    p.note("clarinet", 44, 71, -34.5, 1., space=.8)
    p.note("clarinet", 45, 73, -34.5, 1., slur=True, space=.8)


def tree(p):
    """48-56. One bass note taller on every beat until it doesn't fit the page."""
    stairs = [(48, 43, (55, 59, 62, 67)), (49, 45, (57, 61, 64, 69)), (50, 47, (59, 62, 66, 71)),
              (51, 49, (59, 64, 67, 71)), (52, 54, (62, 66, 69, 74)), (53, 55, (61, 64, 69, 73))]
    for j, (q, low, up) in enumerate(stairs):
        u = j/5
        db = -31+9*u
        for name, n, trim in (("tuba", low, -5), ("bassoon", low, -1), ("bassoon", low+12, -3.5),
                              ("cello", low, -3), ("bass", low-12, -1)):
            p.note(name, q, n, db+trim, .62, release=.13, slope=-1)
        p.note("cello-pizz", q, low, db+4.5, .6, release=.18)
        for k, n in enumerate(up):
            chair = "viola" if n < 66 else "violin"
            p.note(chair, q, n, db-4.5-.8*k, 1.04, slope=1.4, release=.13)
        # Off the beat, the woodwind and the high desks scramble after it.
        p.note("viola-sp", q+.5, up[1], db-3, .3, release=.08)
        p.note("violin-sp", q+.5, up[2]+12 if up[2] < 72 else up[2], db-5.5, .3, release=.08)
        if j >= 2:
            for k, n in enumerate((up[0], up[1], up[2], up[3])):
                p.note("violin-sp", q+.25*k, n+(12 if n < 67 else 0), db-7+.5*k, .22, release=.06, seat=-.5)
        if j in (1, 3, 5):
            p.note("trombone", q, up[0], db-4.5, .9, release=.14, slope=1)
        horn = (55, 57, 59, 59, 62, 61)[j]
        p.note("horn-f" if j > 2 else "horn", q, horn, db-3, 1.02, slur=j > 0, slope=1, release=.14, space=.85)
    timpani(p, 52, 42, -27.5, 0, True)
    timpani(p, 53, 45, -26, 1, True)
    roll(p, 53.25, 54, 45, -33, -25)
    p.swell(54, -31, .9)
    scale = (57, 59, 61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85, 86)
    for j, n in enumerate(scale):
        p.note("harp", 52.5+1.45*j/len(scale), n, -31+5*j/len(scale), .9, seat=.4-.5*j/len(scale), space=.7)
    top = -22.5
    for name, n, trim in (("bass", 33, 2), ("tuba", 45, -3), ("cello", 45, -1), ("cello", 52, -2.5),
                          ("trombone", 52, -3), ("trombone", 57, -4), ("horn-f", 57, -2.5), ("horn-f", 61, -3),
                          ("viola", 64, -3.5), ("viola", 67, -4.5), ("violin", 73, -5), ("violin", 81, -4.5),
                          ("violin", 85, -5.5), ("trumpet", 73, -6), ("trumpet", 69, -7), ("flute", 88, -7),
                          ("oboe", 79, -9), ("clarinet", 85, -9)):
        p.note(name, 54, n, top+trim, 1., slope=-1.5, release=.2, space=.8)
    p.drum("BDrumNewhit_v7_rr1_Sum", 54, -25, pitch=-2.3, damping=.8, space=.6)
    timpani(p, 54, 45, -24.5, 1)
    p.drum("cymbal-crash1_mf_rr1", 54, -31, pitch=-.4, seat=-.2, damping=1.7, space=.6)
    p.note("bassoon", 55, 45, -30, .22, release=.07)      # and a very small full stop


def moon(p):
    """56-64. The orchestra holds its breath. G major, then G minor sixth."""
    harp(p, 56, (43, 50, 59, 66, 71), -27.5, .11, .5, 3.4, .95)
    harp(p, 58.5, (62, 66), -33, .5, 0, 2.4, .95)
    p.note("viola-p", 56, 59, -42, 3.9, space=1.)
    p.note("viola-p", 56, 66, -42.5, 3.9, space=1.)
    harp(p, 60, (43, 50, 58, 64, 67), -26.5, .13, .4, 3.6, .95)
    harp(p, 62.5, (70, 76, 79), -33.5, .5, .8, 1.3, 1.)
    p.note("bass-p", 60, 31, -36, 3.8, slope=-3, space=.9)
    p.note("viola-p", 60, 58, -38.5, 3.9, slope=2, space=1.)
    p.note("viola-p", 60, 64, -39.5, 3.9, slope=2, space=1.)
    p.note("tremolo", 60, 82, -43, 3.9, slope=3, space=1.1)


def snow(p):
    """64-76. The same pulse with less and less in it."""
    pad(p, 64, (45, 57, 62, 66), -37.5, 3.95, -1, space=.95, late=.03, release=.45)
    p.note("violin-p", 64, 81, -40, 3.95, slope=-2, space=1.05, release=.5)
    pad(p, 68, (45, 52, 59, 62), -38, 3.95, -1, space=.95, late=.03, release=.45)
    p.note("violin-p", 68, 76, -41, 3.95, slope=-2, space=1.05, release=.5)
    pad(p, 72, (43, 50, 59, 66), -37.5, 1.02, 0, space=.95, release=.3)
    pad(p, 73, (42, 52, 57, 64), -37.5, 1.02, 0, space=.95, release=.3, slur=True)
    pad(p, 74, (35, 47, 54, 57, 61), -36, 2.05, -4, space=.95, release=.55)
    for q, notes, db in ((64, (45, 57), -29), (65.5, (62,), -33), (66.5, (66,), -34), (67.5, (69,), -35),
                         (68, (45, 52), -30.5), (70, (59,), -34), (72, (43,), -32), (73, (42,), -32)):
        harp(p, q, notes, db, .06, 1, .95 if q > 71 else 3, .95)
    harp(p, 74, (47, 54, 61, 66), -30.5, .16, .6, 3.4, .95)


# ------------------------------------------------------------------ Claude
def answer(p):
    """76-96. Almost nobody. A low floor for one voice, close to the microphone."""
    pad(p, 76, (35, 47, 54), -38, 4.05, 3, space=.55, late=.05, release=.4)
    pad(p, 80, (31, 43, 50, 59), -36.5, 4.05, -1, space=.55, late=.03, release=.4)
    pad(p, 84, (40, 47, 54, 59), -37, 2.05, -2, space=.55, late=.03, release=.4)
    # One violin, very high and very far away, holds the thought open.
    for q, n, d in ((76.4, 73, 3.7), (80, 74, 4.05), (84, 78, 5.9)):
        p.note("violin-p", q, n, -43.5, d, slope=1, slur=q > 77, release=.5, space=1.2, lean=.05)
    pad(p, 86, (42, 50, 57), -36.5, 4.05, 1, space=.55, late=.03, release=.35)
    pad(p, 90, (31, 43, 50, 59, 62), -35.5, 2.03, 1, space=.55, release=.25)
    pad(p, 92, (33, 45, 52, 59, 64), -34.5, 1.02, 1, space=.55, release=.2)
    pad(p, 93, (34, 46, 54, 61, 64), -35, 2.9, 3, space=.6, release=.28)
    # More and more people join in with a word.
    for j, (q, n) in enumerate(((88, 62), (89, 57), (90, 55), (90.75, 62), (91.5, 59), (92, 57), (92.5, 64),
                                (93, 58), (93.5, 61), (94, 64), (94.25, 61), (94.5, 58), (94.75, 61),
                                (95, 64), (95.25, 66), (95.5, 64), (95.75, 61))):
        p.note("harp", q, n, -35+.3*j, 1.1, seat=.3 if j % 2 else .42, space=.6)


def runner(p):
    """96-104. Running feet in the harp and the plucked violins, then a door."""
    bars = [(47, 54, 59, 62, 66, 62, 59, 54), (47, 57, 62, 66, 69, 66, 62, 57),
            (43, 50, 55, 59, 62, 59, 55, 50), (43, 50, 57, 59, 62, 59, 57, 50)]
    for b, notes in enumerate(bars):
        for j, n in enumerate(notes):
            q = 96+2*b+.25*j
            u = (q-96)/6
            if q >= 103 and j % 2:
                continue
            db = -30.5+2.6*min(1, u)-(4 if q >= 102 else 0)+(1.6, -1.2, .1, -.9)[j % 4]
            p.note("harp", q, n, db, .75, release=.3, seat=.36, space=.52)
            if n >= 57 and j % 2 == 0 and q < 102.5:
                p.note("violin-pizz", q, n, db-4.2, .3, release=.1, seat=-.36, space=.5)
        p.note("cello-pizz", 96+2*b, notes[0], -25.5, .7, release=.2)
        if b < 3:
            p.note("cello-pizz", 97+2*b, notes[1], -28.5, .5, release=.2)
    pad(p, 96, (35, 47, 54, 62), -35.5, 4.03, 2, space=.6, release=.25)
    pad(p, 100, (31, 43, 50, 59), -34.5, 3.2, -3, space=.6, release=.4)


def heard(p):
    """104-116. One piano. The floor is taken away and the pencils are left."""
    for q, n, db, d in ((104, 40, -26.5, 3.8), (104.03, 47, -30, 3.6), (105, 55, -33, 2.6), (106.5, 59, -34, 1.4),
                        (108, 33, -28, 3.6), (108.03, 45, -29.5, 3.4), (109, 52, -33, 2.6), (109.5, 59, -34, 2.),
                        (112, 38, -32, 2.2), (112.02, 45, -34.5, 2.)):
        p.note("felt", q, n, db, d, space=.42, seat=-.12)


def doors(p):
    """116-124. Every chair, none of them loud."""
    chords = [(116, 1.98, (38, 50, 54, 62, 69), -29.5, 1.5), (118, 1.03, (38, 50, 57, 66, 69), -28.5, 1),
              (119, 1.03, (42, 50, 57, 66, 69), -28., 1), (120, 1.03, (43, 50, 59, 62, 71), -27, 1),
              (121, 1.03, (45, 52, 57, 64, 73), -26, 1.5), (122, 2.3, (38, 50, 57, 66, 78), -25.2, -3)]
    for q, d, notes, db, slope in chords:
        for j, n in enumerate(notes):
            chair = ("cello", "cello", "viola", "viola", "violin")[j]
            p.note(chair, q, n, db+(0, -1, -1.6, -2.2, -3.8)[j], d, slope=slope, slur=q > 116 and j > 0,
                   release=.2 if d < 2 else .5, space=.85)
        p.note("bass", q, notes[0], db+1, d, slope=slope, release=.25, space=.7)
    for q, n, d in ((116, 57, 2), (118, 59, 1), (119, 57, 1), (120, 59, 1), (121, 61, 1), (122, 62, 1.9)):
        p.note("horn", q, n, -30.5+.55*(q-116), d*.98, slur=q > 116, slope=1 if q < 122 else -3, space=.95)
    for q, n, d in ((118, 50, 2), (120, 55, 1), (121, 57, 1), (122, 54, 1.9)):
        p.note("horn", q, n, -32.5+.55*(q-116), d*.98, slope=1 if q < 122 else -3, space=.95)
    sing(p, 116, (0, 57, 66, 69), 3.9, -36, "oo", "p", 3)
    sing(p, 120, (0, 59, 62, 71), 1.02, -33.5, "oo", "p", 1)
    sing(p, 121, (0, 57, 64, 69), 1.02, -32.5, "oo", "p", 1, "TAS")
    sing(p, 122, (50, 57, 66, 74), 2.1, -31.5, "oh", "p", -3, "TAS")
    harp(p, 116, (50, 57, 62, 66, 69, 66, 62, 57), -28.5)
    harp(p, 120, (55, 59, 57, 61), -28, length=.95)
    harp(p, 122, (50, 57, 62, 66, 69, 74, 78, 81), -26, .125, .1, 2.2)
    tune(p, "clarinet", [(116, 66, 1.), (117, 67, 1.), (118, 69, 2.), (120, 74, 1.), (121, 76, 1.), (122, 78, 1.8)], -33.5)
    timpani(p, 120, 43, -33, 0, True)
    roll(p, 121.25, 122, 45, -41, -34)
    timpani(p, 122, 50, -30, 1)
    p.drum("BDrumNewhit_v3_rr1_Sum", 122, -28, pitch=-2.3, damping=.9, space=.6)
    p.swell(122, -39, .9)


def words(p):
    """124-132. Chairs go quiet from the outside in. No D from here to the end."""
    pad(p, 124, (47, 54, 57, 66), -33.5, 1.98, -2, release=.3)
    pad(p, 126, (43, 55, 59, 66), -36, 1.98, -2, release=.3)
    pad(p, 128, (40, 47, 55, 64), -37.5, 1.98, -1, release=.25)
    harp(p, 124, (47, 54, 57, 62), -31, .5, .6, 1.3)
    harp(p, 126, (43, 55, 59), -33.5, .5, .6, 1.3)
    harp(p, 128, (40, 52, 59), -34, .5, .6, 1.3)
    for n, db, d in ((45, -38, 3.2), (52, -39, 2.6), (59, -40, 2.2), (67, -41, 1.8)):
        p.note("cello-p" if n < 55 else "viola-p", 130, n, db, d, slope=-4, release=.6, space=.9)
    p.note("harp", 130, 45, -32, 3, space=.8)


def waiting(p):
    """130-140. One open note, then the lift that belongs to the next film."""
    p.note("violin-p", 130, 69, -37.5, 7.3, slope=-1, release=.8, space=.95, seat=-.2)
    lift = [("bass-p", 33, 136, -35, 3.05), ("cello-p", 45, 136, -35, 3.05), ("cello-p", 52, 136.3, -36, 3.75),
            ("viola-p", 59, 136.6, -36, 2.35), ("viola-p", 64, 137, -36.5, 3.1), ("violin-p", 69, 136.9, -36, 3.2),
            ("violin", 76, 138, -36, 2.1), ("horn", 57, 137.5, -36, 2.6)]
    for name, n, q, db, d in lift:
        p.note(name, q, n, db, d, slope=9.5, release=.35 if q+d > 139.5 else .12, space=.85)
    p.note("bass-p", 139, 34, -28.5, 1.1, slur=True, slope=3, release=.3, space=.8)
    p.note("cello-p", 139, 46, -29, 1.1, slur=True, slope=3, release=.3, space=.8)
    p.note("viola-p", 139, 61, -31, 1.1, slur=True, slope=3, release=.3, space=.8)
    p.swell(140, -38, .8)


SECTIONS = {
    "First": (desk, hill, window, rain),
    "Town": (road, bridge, tree, moon, snow),
    "Answer": (answer, runner, heard),
    "Doors": (doors, words, waiting),
}


def perform(name):
    p = Chairs(5600+list(SECTIONS).index(name))
    for scene in SECTIONS[name]:
        scene(p)
    return p
