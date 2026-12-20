# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Perform Sunlight, Returned, with the film's sampled orchestra and a glass synthesizer.

All score positions are zero-based quarter notes. Only the conductor changes
tempo. No recorded sound is stretched to make it fit the picture.
"""
from pathlib import Path
import json
import runpy
from types import SimpleNamespace

import numpy as np
from scipy import signal

july = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-mix.py"))))
orch, s, sr = july.orchestra, july.s, july.sr
pl, o = orch.pl, s.o
root = s.ROOT
score = root / "art/october"
out = root / "working/october/mix"
sheet = json.loads((score / "cues.json").read_text())
duration = sheet["duration"]
bars, tune = orch.read_sheet(score / "music.abc", 144, 133)
notes = {
    **orch.names,
    "A/C#": (37, 45, 52, 61, 64, 69, 73),
    "D/A": (33, 50, 57, 62, 64, 66, 69),
    "Bm/A": (33, 47, 54, 59, 62, 66, 71),
    "F#m7": (30, 49, 54, 57, 61, 64, 69),
    "Em/B": (35, 47, 52, 55, 62, 64, 71),
}
# The same bar lines carry the rise across each cut. The high voices
# leave during the storm, false police tip, PHP report and quotation.
arcs = [
    (-1, .77), (1, .96), (2, 1), (4, .76), (6, .79),
    (8, .9), (10, .94), (13, 1.1), (14, 1.01), (17, .85), (18, .66),
    (19, .47), (22, .42), (24, .5),
    (26, .5), (28, .51), (30, .64), (31, .64), (33, .91), (35, .99),
    (38, .81), (40, .84), (42, .98), (44, .74), (45, .44), (47, .39),
    (49, .44), (50, .52), (52, .84), (53, .86), (55, .62), (57, .69),
    (59, .85), (61, .96), (64, 1.07), (66, .87), (67, .52), (69, .53),
    (72, .81), (75, .76), (77, .62),
    (79, .56), (81, .44), (84, .57), (85, .57), (87, .71), (90, .76),
    (92, .81), (94, .91), (96, 1.01), (99, 1.08), (101, 1.02),
    (102, .86), (105, .84), (107, .91), (109, .78), (111, .83),
    (113, .89), (116, .93), (118, 1.04), (120, 1.07), (121, .88),
    (122, .56), (124, .43), (125, .48), (126, .67), (127, .87),
    (128, 1.05), (130, 1.14), (132, 1), (133, .81),
]
positions, levels = map(np.array, zip(*arcs))


def clock(quarter):
    # Three measures at September's 144, 130 more at 150.
    return quarter * 60 / 144 if quarter < 12 else 5 + (quarter - 12) * .4


assert clock(4 * len(bars)) == duration
assert clock(4 * 13) == 21 and clock(4 * 128) == 205


def play(instrument, q, pitch, db, span, **kwargs):
    orch.voice(instrument, q, pitch, db, span, clock=clock,
               beat=(clock(q + span) - clock(q)) / span, **kwargs)


def energy(measure):
    return float(np.interp(measure, positions, levels))


def pickup():
    # A different desk takes over the high D before September's release.
    # Leave the original piano attack intact. Keep the same five notes
    # in the cellos, then in augmentation under the return from orbit.
    for name, n, level in (("violins-soft", 74, -28), ("violas-soft", 66, -31),
                           ("cellos-soft", 57, -29), ("horn", 50, -32)):
        play(name, -2.95, n, level, 4.6, attack=.35, shape=2.3, room=.83)
    for i, n in enumerate((50, 52, 54, 57, 62)):
        t = -2 + .5 * i
        play("short-cellos", t, n, -28 + .5*i, .43, tail=.11)
        play("harp", t+.018, n+12, -29+i*.69, .81, room=.82)
        if i < 4:
            play("short-violas", t+.25, (62, 64, 66, 69)[i], -31, .31, tail=.12)
    pl.kettles(clock(-1), 45, -29.5, True)


def melody():
    for q, n, d in tune:
        bar = int(q // 4)
        e = energy(q / 4)
        shaded = 19 <= bar < 32 or 66 < bar < 71 or 76 <= bar < 86 or bar in (126, 127)
        timber = 37 <= bar < 41 or 50 <= bar < 54 or 112 <= bar < 117
        brass = 7 <= bar < 16 or 62 <= bar < 66 or 96 <= bar < 102 or bar >= 128
        db = -25.4 + 3.68*e + (.72 if q % 4 == 0 else -.29)
        key = n - 12 if n > 81 else n
        if shaded or bar < 7 or bar in (32, 41, 58, 71, 91, 96, 108, 117, 128):
            play("piano-soft" if shaded else "piano", q, key, db-.42, d+.53, room=.69)
        elif timber:
            play("marimba", q, key, db-1.6, d+.16, tail=.28, room=.55)
        else:
            play("piano", q, key, db-2.7, d+.31, room=.65)
        if not shaded and e > .61:
            play("harp", q+.018, n if n < 80 else n-12, db-3.31, d+.45, room=.7)
        low = n - (24 if n > 77 else 12 if n > 65 else 0)
        if d >= .73:
            play("cellos-soft" if shaded else "violas", q-.033, low, db-4.8, d,
                 tail=.32, shape=2.36, room=.74)
            if not shaded and e >= .66:
                play("violins", q-.036, n, db-3.19, d+.04, tail=.24, shape=2.47, room=.8)
        if d >= 1.22 and not shaded and e > .69:
            play("flute", q+.016, n+12 if n < 69 else n, db-7.08, d*.92, room=.79, shape=1.35)
        if brass and d >= 1.26:
            play("horn", q-.05, low, db-5.05, d+.06, tail=.48, room=.81, shape=2.5)
            if bar in (11, 13, 64, 96, 99, 100, 128, 130, 132):
                pl.play_note("trumpet", clock(q), n-12 if n>76 else n,
                             db-11.36, clock(q+d)-clock(q), room=.8)
        if bar in (1, 13, 14, 32, 35, 64, 100, 119, 129, 130) and d >= 1.5:
            play("bells", q+.023, n+12, db-13.76, d+.35, tail=.63, room=.88)

    # Four-bar questions travel from the lower desks to the woodwind.
    # Land on a common pitch as the melody passes overhead.
    for bar, instrument, phrase, db in [
        (7, "horn", (50, 54, 55, 59, 64, 57), -29),
        (32, "cellos", (50, 57, 54, 55, 57), -28.7),
        (58, "flute", (69, 71, 74, 73, 74, 76, 78, 74), -32.1),
        (91, "cellos", (50, 54, 55, 52, 57), -27.8),
        (96, "horn", (50, 52, 54, 55, 59, 57), -28.1),
        (117, "cellos", (50, 55, 54, 55, 57), -27.75),
        (128, "cellos", (50, 52, 54, 57, 62), -26.23),
    ]:
        for i, note in enumerate(phrase):
            play(instrument, 4*(bar+i)-.067, note, db, 4.035, attack=.27,
                 tail=.5, pan=.24 if instrument != "horn" else -.21, shape=2.84, room=.85)


def sustained():
    for bar, chord in enumerate(bars):
        q, e = 4 * bar, energy(bar)
        bass, low, fifth, root_note, second, third, high = notes[chord]
        db = -34.2 + 5.93*e
        change = 1.41 + 6.8 * (energy(bar+1) - e)
        soft = e < .69
        for inst, n, gain, ahead in [
            ("contrabass-soft" if soft else "contrabass", bass, 1.66, -.075),
            ("cellos-soft", fifth, -.14, .03),
            ("violas-soft", root_note, -1.13, -.047),
        ]:
            play(inst, q+ahead, n, db+gain, 4.11, tail=.48, attack=.23, shape=change)
        play("piano-soft", q+.01, bass, db+.39, 3, tail=.55, room=.77)
        if e >= .58:
            play("violins-soft", q+.052, third, db-2.02, 4.04, tail=.54, attack=.33, shape=change)
        if e >= .72:
            play("cellos", q-.03, low, db-1.37, 4.03, tail=.42, attack=.23, shape=change)
            play("violins-soft", q+.09, high+12, db-6.32, 4, tail=.63, attack=.43,
                 pan=.31, shape=change+1.34, room=.9)
        if e >= .9:
            play("horn", q+.067, root_note, db-3.34, 4.08, tail=.54, attack=.35, shape=change)
            play("violas", q-.018, second, db-2.81, 3.91, tail=.46, attack=.3, shape=change)
        if bar in (19, 21, 26, 46, 67, 80, 82, 122, 124):
            # The bow change spans two bar lines. Let the new chords
            # gather around the common tone.
            n = 59 if bar >= 122 else 62 if bar in (19, 21) else fifth
            play("violas-soft", q, n, db-.5, 8.05, tail=.77, attack=.53, shape=2.5, room=.9)


def pulse():
    for bar, name in enumerate(bars):
        bass, low, fifth, home, a, b, top = notes[name]
        for k in range(8):
            if bar == 132 and k >= 2:
                break
            q = 4*bar + .5*k
            e = energy(q/4)
            accent = (.91, -1.5, -1.18, .71, -1.57, -1.19, .45, -1.68)[k]
            g = -32.77 + 6.42*e + accent
            cello = (low, fifth-12, low, home-12, low, fifth-12, home-12, fifth-12)[k]
            upper = (home, fifth, a, b, fifth, a, top, b)[k]
            if bar % 4 == 3:
                upper = (b, home, top, a, b, home, a, fifth)[k]
            sparse = 45 <= bar <= 50 or 19 <= bar < 24 or 122 <= bar < 126
            if not sparse or k in (0, 3, 6):
                play("short-cellos", q-.011, cello, g-(2 if sparse else 0), .37, tail=.093, room=.41)
            if e < .65:
                play("piano-soft", q+.009, upper-12, g-3.57, .62, room=.67)
            else:
                play("short-violas", q+.016, upper, g-2.29, .37, tail=.11, room=.5)
            if 36 < bar < 45 or 50 < bar < 54 or 59 <= bar < 66 or 108 <= bar < 117:
                play("plucked-violins", q+.022, upper+12, g-5.22, .48, room=.52)
            if e >= .88 and (bar >= 96 or k in (2, 5, 7)):
                play("short-violins", q+.246, upper+12, g-5.91, .26, tail=.081, room=.54,
                     pan=-.25 if k % 2 else -.48)
        if bar in (2, 6, 10, 12, 24, 31, 34, 40, 53, 61, 63, 90, 95, 98, 107, 116, 119, 127, 129):
            for i, n in enumerate((low, fifth, home, a, b, top, home+12, a+12, b+12, top+12)):
                step = (i+1)/10
                play("harp", 4*(bar+1)-2.15*(1-step)**1.3, n,
                     -36.5+5.64*step, 1.5, tail=.45, room=.86, pan=-.4+.81*step)


def light():
    # A very soft electric response to the bows. Upper sidebands fade
    # quickly, leaving the choral fundamental with a slow stereo echo.
    # At first two fragments. At Pandoc the entire arpeggio comes forward.
    t = np.arange(round(sr * .98)) / sr
    tau = 2*np.pi
    env = s.fade(t, .018, .35) * (np.exp(-6.5*t) + .31*np.exp(-1.79*t))
    for bar, name in enumerate(bars):
        bass, low, fifth, home, a, b, top = notes[name]
        for k, key in enumerate((home, a, b, top, fifth, a, b, top)):
            if bar == 132 or (bar < 7 and k not in (2, 6)):
                continue
            q = bar*4 + .5*k + .25
            e = energy(q/4)
            lead = 96 <= bar < 102 or 117 <= bar < 122 or bar >= 128
            if (e < .55 and k not in (0, 3, 6)) or (e < .84 and k % 2):
                continue
            pan = .48 * np.sin(tau * q/11)
            phase = tau * o.hz(key + 12*int(k in (3, 7) or lead)) * t
            glow = (.59 + .29*lead)*np.sin(2.003 * phase)*np.exp(-10*t)
            x = env * (.64*np.sin(phase+glow) + .36*np.sin(.995*phase) +
                       .15*np.sin(3.009*phase+glow)*np.exp(-5*t))
            db = -37.57 + 9.4*e + (2.67 if lead else 0) - (2 if bar < 7 else 0)
            s.j.place(clock(q), x, db, pan, .11, .7)
            if e > .64:
                s.j.place(clock(q+.75), x, db-7.17, -.88*pan, .09, .88)
        if bar in (0, 3, 9, 13, 19, 32, 41, 54, 62, 71, 86, 91, 96, 100, 108, 117, 122, 128, 130):
            # Open a pair of detuned harmonics. Let the root ring on
            # while it's a chord tone, then release it before a clash.
            span = 1
            for following in bars[bar+1:bar+3]:
                if not any((key-bass) % 12 == 0 for key in notes[following]):
                    break
                span += 1
            u = np.arange(round(sr * (clock(4*(bar+span))-clock(4*bar)+.27)))/sr
            w = tau * u * o.hz(bass)
            swell = s.fade(u, .37, .87)
            for sign in (-1, 1):
                y = np.sin(w * 2 + .42 * np.sin(.18*tau*u + sign))
                y += .45*np.sin(w * (4 + sign*.003)) + .11*np.sin(w * 6.02)
                s.j.place(clock(4*bar), y*swell, -40.8+5.1*energy(bar), sign*.47, .05, .49)


def percussion():
    crowns = (0, 7, 13, 32, 41, 58, 62, 64, 71, 91, 96, 99, 108, 117, 120, 128, 130, 132)
    for i, name in enumerate(bars):
        bass, low, fifth, *_ = notes[name]
        q, e = 4*i, energy(i)
        g = -29.55 + 6.51*e
        if i in crowns:
            strength = "mf" if i in (13, 64, 96, 128) else "mp"
            pl.play(orch.recordings/"Percussion"/f"cymbal-crash1_{strength}_rr{1+i%2}.wav",
                    clock(q), g-12.88, -.17, .89, 2.17, -.83, .006, .74)
        if i in (20, 21, 22, 49, 50, 123, 124, 125):
            continue
        for k, trim in ((0, 0), (2, -2.37), (3.5, -6.67)):
            if k and (e < .54 or i in (18, 44, 66, 121, 132) or (k > 3 and i % 2 == 0)):
                continue
            hit = 6 if e > .66 else 4
            when = clock(q+k)
            pl.drum(f"BDrumNewhit_v{hit}_rr{1+(i+int(k>0))%2}_Sum",
                    when, g+trim, .03, .45, .62, -2.6, .51)
            if e > .58:
                pl.kettles(when, fifth if k else bass, g+trim-4.29, k!=0)
        if e > .76 and i != 132:
            for k in (0, 3, 6):
                pl.drum(f"BDrumNewhit_v3_rr{1+(i+k)%2}_Sum", clock(q+.5*k)+.007,
                        g-6.4-.26*k, -.18, .096, .21, 2.93, .24)
        if i+1 in crowns:
            for k in range(4):
                pl.kettles(clock(q+2+k*.5), low if k%2 else fifth, g-12.93+1.71*k, True)


class Players:
    """A small second orchestra, reading the same part and the same clock."""

    def __init__(self, start):
        self.start = start

    def at(self, q):
        return clock(q) - self.start - 2

    def phrase(self, instrument, level, line, **colour):
        for q, pitch, span, trim in line:
            orch.voice(instrument, q, pitch, level+trim, span, beat=.4, clock=self.at, **colour)

    def brass(self, instrument, level, line):
        for q, pitch, span, trim in line:
            pl.play_note(instrument, self.at(q), pitch, level+trim, .4*span, room=.78)

    def accent(self, q, note, volume, take):
        pl.kettles(self.at(q), note, volume)
        pl.play(orch.recordings/"Percussion"/f"cymbal-crash1_mf_rr{take}.wav",
                self.at(q), volume-7.5, -.24, 1.34, 1.97, -1.08, .008, .86)


def skylight(p):
    # A low answer as the three leaves take flight. Leave a small, audible
    # space for the seven to catch the light on the first beat of bar 12.
    p.phrase("cellos", -25.7, [
        (34, 54, 1, -4), (35, 57, 1, -2), (36, 43, 2, 0), (38, 47, 1, -1),
        (39, 50, 1, 0), (40, 54, 2.74, 1),
    ], tail=.19, shape=2.25, room=.75)
    p.phrase("horn", -28, [(36, 50, 4, 0), (40, 54, 2.68, 1.6)],
             tail=.19, attack=.21, room=.73, shape=3.85)
    p.phrase("violins-soft", -28.3, [(36, 71, 6.65, 0)], attack=.45, tail=.27, shape=4.8)
    p.phrase("harp", -31.8, [
        (41+i/4, pitch, .74, .26*i) for i, pitch in enumerate([54, 59, 62, 66, 69, 71, 74, 78])
    ], tail=.18, room=.82)
    p.accent(44, 40, -21.9, 1)

    # The count answers in brass. The longer notes bridge the assembly,
    # departure and narrowing of the light into a single breath.
    p.phrase("contrabass", -24, [(44, 40, 3.84, 0), (48, 33, 3.92, -1),
                                (52, 31, 3.96, -2)], tail=.28, room=.53)
    p.phrase("cellos", -24.6, [(44, 52, 4, 0), (48, 57, 2, 0), (50, 52, 2, -1),
                               (52, 55, 4, -1.5)], tail=.29, room=.7, shape=1.8)
    p.phrase("horn", -24.2, [(44, 59, 4, 0), (48, 57, 4, 0), (52, 55, 4, -1.85),
                             (56, 54, 3.93, -4)], tail=.4, room=.85, shape=2.54)
    p.brass("horn", -27.3, [(44, 64, 2, 0), (46, 67, 1.96, 1.6),
                            (48, 69, 3.94, .8), (52, 71, 4.01, 0), (56, 69, 1.96, -3)])
    p.brass("trumpet", -31.1, [(44, 64, 1.93, -1), (46, 71, 1.88, 1.2),
                               (48, 69, 3.92, 0), (52, 67, 1.98, -.9)])
    p.phrase("violins", -25.8, [(44, 79, 2, 0), (46, 83, 2, 1), (48, 81, 2, 0),
                                (50, 76, 2, 0), (52, 79, 2, 1), (54, 83, 3.82, -1)],
             pan=-.18, room=.79, shape=2.18)
    p.phrase("flute", -31.4, [(44.09, 88, 1.9, 0), (46, 86, 2, .6), (48, 88, 4, 0),
                              (52, 86, 4, -1.8)], room=.83, shape=1.36)
    p.phrase("violas", -27.4, [(44, 64, 2, 0), (46, 62, 2, 0), (48, 64, 2, .7),
                               (50, 66, 2, 1.3), (52, 67, 2, 1.6), (54, 71, 2, 0),
                               (56, 69, 4, -1)], pan=-.29, room=.68, shape=1.93)
    # Two glass edges close. The desks share D while the brass recedes.
    p.phrase("violins-soft", -30, [(56, 74, 8, 0), (64, 74, 6.4, -3)], room=.8,
             shape=-1.2, tail=.76, attack=.66)
    p.phrase("violas-soft", -29.5, [(56, 66, 4, 0), (60, 64, 4, 1), (64, 62, 4, 0),
                                    (68, 59, 3, -2)], room=.77, tail=.42, attack=.19)


def aftershock(p):
    # The camera holds one title. Successively higher desks enter on the
    # threads. Three groups of triplets contract into the opening chord.
    p.phrase("cellos", -26.1, [(409, 47, 3, -2), (412, 50, 4, 0), (416, 54, 2.7, 1.4)],
             attack=.27, room=.79, tail=.21, shape=4)
    p.phrase("violas", -27, [(412, 59, 4, 0), (416, 62, 2.8, .7)],
             attack=.28, tail=.21, room=.84, shape=4.2)
    p.phrase("violins-soft", -28.6, [(412, 74, 6.9, 0)], room=.81, attack=.44, tail=.23, shape=5.5)
    p.phrase("harp", -34, [
        (413+i/3, pitch, .83, .36*i) for i, pitch in
        enumerate((55, 59, 62, 67, 71, 74, 79, 78, 74, 69, 66, 62, 64, 66, 69, 74, 78, 81))
    ], tail=.16, room=.77)
    p.accent(420, 35, -20.9, 2)
    p.phrase("contrabass", -23.2, [(420, 35, 3.93, 0), (424, 31, 3.9, -1),
                                  (428, 33, 4.01, -2)], tail=.37, room=.53)
    p.phrase("cellos", -23.8, [(420, 47, 4, 0), (424, 50, 2, -.8), (426, 55, 2, 0),
                               (428, 57, 4, -1.9)], tail=.36, room=.68)
    p.phrase("horn", -24.1, [(420, 54, 4, 0), (424, 55, 4, .26),
                             (428, 57, 4, -1.1)], tail=.48, room=.88, shape=2)
    p.brass("horn", -27, [(420, 62, 4, 0), (424, 67, 4, .7), (428, 64, 4, -1.7)])
    p.brass("trumpet", -30, [(420, 74, 1.98, 0), (422, 71, 1.97, -1),
                             (424, 67, 1.98, -1.7), (426, 71, 1.98, -2)])
    p.phrase("violins", -25.2, [(420, 78, 2, 0), (422, 74, 2, 0), (424, 79, 2, .4),
                                (426, 83, 2, -.7), (428, 81, 3.07, -1)],
             room=.81, shape=2.5, tail=.38)
    p.phrase("flute", -31, [(420, 86, 3.9, 0), (424, 83, 4, 0), (428, 81, 3.9, -2.6)],
             room=.87, shape=2.4, tail=.61)
    # Each rise passes to the next row of strings. One sheet remains.
    p.phrase("short-violins", -33.4, [
        (420+i*.5, pitch, .27, 1.34*(i % 3 == 0)) for i, pitch in
        enumerate((62, 66, 71, 74, 78, 74, 71, 66, 62, 67, 71, 74, 79, 74, 71, 67))
    ], room=.84)
    p.phrase("harp", -31.5, [
        (429.36+i*.134, pitch, .55, 0) for i, pitch in enumerate((81, 76, 74, 69, 64, 62, 57, 52))
    ], tail=.42, room=.87)


def footnote(p):
    # B persists beneath the quotation. In the quietest passage, a single
    # bow change lasts two measures. No bright rhythmic attack under the text.
    for name, pitch, level in [("contrabass-soft", 35, -29.6), ("cellos-soft", 47, -28),
                               ("violas-soft", 59, -30.8), ("violins-soft", 71, -35)]:
        p.phrase(name, level, [(488, pitch, 8.03, 0), (496, pitch, 8.04, -1.5)],
                 attack=.51, tail=.83, shape=2.6, room=.87)
    p.phrase("cellos-soft", -30, [(488, 54, 4, .5), (492, 52, 4, 0),
                                  (496, 54, 4, -.5), (500, 52, 4, 0)],
             attack=.35, tail=.61, room=.81)


def gallery(music):
    # Record three independent performances. Blending here keeps the
    # original ensemble's articulation and timing elsewhere in the score.
    sessions = [
        (12, 30, skylight, [(12, 0), (14.6, -.53), (16.2, -.6), (17.23, -1.2),
                            (17.47, -7.6), (17.7, -15.7), (17.758, -14.4), (17.84, -.88),
                            (20.22, -1.1),
                            (21.4, -.76), (23, -.44), (26.49, 0), (30, 0)]),
        (162, 176, aftershock, [(162, 0), (163.4, 0), (164.7, -1.2), (166.92, -.62),
                               (167.74, -2.6), (167.96, -10.4), (168.11, -19.8),
                               (168.17, -18.1), (168.25, -.56),
                               (170.21, -1.1), (171.87, -.41), (173, 0), (176, 0)]),
        (193, 206, footnote, [(193, 0), (194.68, 0), (195.4, -5.5), (196.9, -14),
                              (197.75, -23), (201.36, -23), (202.13, -9.6), (203.4, 0), (206, 0)])
    ]
    for i, (start, stop, phrase, bed) in enumerate(sessions):
        # The original desks use their own jitter for every attack.
        orch.rng.bit_generator.state = np.random.default_rng(1031+i).bit_generator.state
        pl.rng.bit_generator.state = np.random.default_rng(1041+i).bit_generator.state
        at, end = -2, stop-start-2
        layer = s.a.perform(at, end, [(1051+i, lambda: phrase(Players(start)))], [at, end], [1, 1])
        chunk = music[(start+2)*sr:(stop+2)*sr]
        shape = np.interp(np.arange(len(layer))/sr+start, *zip(*bed))
        chunk *= s.amp(shape)[:, None]
        chunk += layer


raw = ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"]


def perform():
    schedule = [(1020, pickup), (1021, melody), (1022, sustained),
                (1023, pulse), (1024, light), (1025, percussion)]
    music = s.a.perform(-2, duration, schedule, [clock(4*i) for i in positions],
                        np.interp(levels, [.39, 1.14], [.79, 1.23]))
    # Reunite the low strings in the centre without closing up the hall.
    mid = music.mean(axis=1)
    side = music[:, 0]-mid
    bass = signal.sosfiltfilt(signal.butter(2, 179, fs=sr, output="sos"), side)
    side = .956*(side-.86*bass)
    music[:, 0], music[:, 1] = mid+side, mid-side
    loudness, lra, peak = o.meter(raw, music.astype("<f4").tobytes())
    print("October music", loudness, "LUFS", lra, "LU", peak, "dBTP")
    music *= s.amp(-18.68-loudness)
    gallery(music)
    return music


def record():
    out.mkdir(parents=True, exist_ok=True)
    x = perform()
    july.parts.save(out/"bridge.wav", x[:2*sr])
    july.parts.save(out/"October-Music.wav", x[2*sr:])


if __name__ == "__main__":
    record()
