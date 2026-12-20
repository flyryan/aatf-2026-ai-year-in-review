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
bars, tune = orch.read_sheet(score / "music.abc", 144, 127)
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
    (19, .47),
    (20, .5), (22, .51), (24, .64), (25, .64), (27, .91), (29, .99),
    (32, .81), (34, .84), (36, .98), (38, .74), (39, .44), (41, .39),
    (43, .44), (44, .52), (46, .84), (47, .86), (49, .62), (51, .69),
    (53, .85), (55, .96), (58, 1.07), (60, .87), (61, .52), (63, .53),
    (66, .81), (69, .76), (71, .62),
    (73, .56), (75, .44), (78, .57), (79, .57), (81, .71), (84, .76),
    (86, .81), (88, .91), (90, 1.01), (93, 1.08), (95, 1.02),
    (96, .86), (99, .84), (101, .91), (103, .78), (105, .83),
    (107, .89), (110, .93), (112, 1.04), (114, 1.07), (115, .88),
    (116, .56), (118, .43), (119, .48), (120, .67), (121, .87),
    (122, 1.05), (124, 1.14), (126, 1), (127, .81),
]
positions, levels = map(np.array, zip(*arcs))


def clock(quarter):
    # Keep both sides at 150 after the launch. Through the six measures
    # of moving glass, gain one beat with a gentle push and release.
    if quarter < 12:
        return quarter * 60 / 144
    u = max(0, min(1, (quarter - 52) / 24))
    return 5 + (quarter - 12) * .4 - .4*u*u*(3 - 2*u)


assert clock(4 * len(bars)) == duration
assert clock(4 * 13) == 21 and clock(4 * 122) == 195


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
        shaded = 19 <= bar < 26 or 60 < bar < 65 or 70 <= bar < 80 or bar in (120, 121)
        timber = 31 <= bar < 35 or 44 <= bar < 48 or 106 <= bar < 111
        brass = 7 <= bar < 16 or 56 <= bar < 60 or 90 <= bar < 96 or bar >= 122
        db = -25.4 + 3.68*e + (.72 if q % 4 == 0 else -.29)
        key = n - 12 if n > 81 else n
        if shaded or bar < 7 or bar in (26, 35, 52, 65, 85, 90, 102, 111, 122):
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
            if bar in (11, 13, 58, 90, 93, 94, 122, 124, 126):
                pl.play_note("trumpet", clock(q), n-12 if n>76 else n,
                             db-11.36, clock(q+d)-clock(q), room=.8)
        if bar in (1, 13, 14, 26, 29, 58, 94, 113, 123, 124) and d >= 1.5:
            play("bells", q+.023, n+12, db-13.76, d+.35, tail=.63, room=.88)

    # Four-bar questions travel from the lower desks to the woodwind.
    # Land on a common pitch as the melody passes overhead.
    for bar, instrument, phrase, db in [
        (7, "horn", (50, 54, 55, 59, 64, 57), -29),
        (26, "cellos", (50, 57, 54, 55, 57), -28.7),
        (52, "flute", (69, 71, 74, 73, 74, 76, 78, 74), -32.1),
        (85, "cellos", (50, 54, 55, 52, 57), -27.8),
        (90, "horn", (50, 52, 54, 55, 59, 57), -28.1),
        (111, "cellos", (50, 55, 54, 55, 57), -27.75),
        (122, "cellos", (50, 52, 54, 57, 62), -26.23),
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
        if bar in (20, 40, 61, 74, 76, 116, 118):
            # The bow change spans two bar lines. Let the new chords
            # gather around the common tone.
            n = 59 if bar >= 116 else fifth
            play("violas-soft", q, n, db-.5, 8.05, tail=.77, attack=.53, shape=2.5, room=.9)


def pulse():
    for bar, name in enumerate(bars):
        bass, low, fifth, home, a, b, top = notes[name]
        for k in range(8):
            if bar == 126 and k >= 2:
                break
            q = 4*bar + .5*k
            e = energy(q/4)
            accent = (.91, -1.5, -1.18, .71, -1.57, -1.19, .45, -1.68)[k]
            g = -32.77 + 6.42*e + accent
            cello = (low, fifth-12, low, home-12, low, fifth-12, home-12, fifth-12)[k]
            upper = (home, fifth, a, b, fifth, a, top, b)[k]
            if bar % 4 == 3:
                upper = (b, home, top, a, b, home, a, fifth)[k]
            sparse = 39 <= bar <= 44 or 116 <= bar < 120
            if not sparse or k in (0, 3, 6):
                play("short-cellos", q-.011, cello, g-(2 if sparse else 0), .37, tail=.093, room=.41)
            if e < .65:
                play("piano-soft", q+.009, upper-12, g-3.57, .62, room=.67)
            else:
                play("short-violas", q+.016, upper, g-2.29, .37, tail=.11, room=.5)
            if 30 < bar < 39 or 44 < bar < 48 or 53 <= bar < 60 or 102 <= bar < 111:
                play("plucked-violins", q+.022, upper+12, g-5.22, .48, room=.52)
            if e >= .88 and (bar >= 90 or k in (2, 5, 7)):
                play("short-violins", q+.246, upper+12, g-5.91, .26, tail=.081, room=.54,
                     pan=-.25 if k % 2 else -.48)
        if bar in (2, 6, 10, 12, 25, 28, 34, 47, 55, 57, 84, 89, 92, 101, 110, 113, 121, 123):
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
            if bar == 126 or (bar < 7 and k not in (2, 6)):
                continue
            q = bar*4 + .5*k + .25
            e = energy(q/4)
            lead = 90 <= bar < 96 or 111 <= bar < 116 or bar >= 122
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
        if bar in (0, 3, 9, 13, 26, 35, 48, 56, 65, 80, 85, 90, 94, 102, 111, 116, 122, 124):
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
    crowns = (0, 7, 13, 26, 35, 52, 56, 58, 65, 85, 90, 93, 102, 111, 114, 122, 124, 126)
    for i, name in enumerate(bars):
        bass, low, fifth, *_ = notes[name]
        q, e = 4*i, energy(i)
        g = -29.55 + 6.51*e
        if i in crowns:
            strength = "mf" if i in (13, 58, 90, 122) else "mp"
            pl.play(orch.recordings/"Percussion"/f"cymbal-crash1_{strength}_rr{1+i%2}.wav",
                    clock(q), g-12.88, -.17, .89, 2.17, -.83, .006, .74)
        if i in (43, 44, 117, 118, 119):
            continue
        for k, trim in ((0, 0), (2, -2.37), (3.5, -6.67)):
            if k and (e < .54 or i in (18, 38, 60, 115, 126) or (k > 3 and i % 2 == 0)):
                continue
            hit = 6 if e > .66 else 4
            when = clock(q+k)
            pl.drum(f"BDrumNewhit_v{hit}_rr{1+(i+int(k>0))%2}_Sum",
                    when, g+trim, .03, .45, .62, -2.6, .51)
            if e > .58:
                pl.kettles(when, fifth if k else bass, g+trim-4.29, k!=0)
        if e > .76 and i != 126:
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
    p.phrase("cellos", -26.1, [(385, 47, 3, -2), (388, 50, 4, 0), (392, 54, 2.7, 1.4)],
             attack=.27, room=.79, tail=.21, shape=4)
    p.phrase("violas", -27, [(388, 59, 4, 0), (392, 62, 2.8, .7)],
             attack=.28, tail=.21, room=.84, shape=4.2)
    p.phrase("violins-soft", -28.6, [(388, 74, 6.9, 0)], room=.81, attack=.44, tail=.23, shape=5.5)
    p.phrase("harp", -34, [
        (389+i/3, pitch, .83, .36*i) for i, pitch in
        enumerate((55, 59, 62, 67, 71, 74, 79, 78, 74, 69, 66, 62, 64, 66, 69, 74, 78, 81))
    ], tail=.16, room=.77)
    p.accent(396, 35, -20.9, 2)
    p.phrase("contrabass", -23.2, [(396, 35, 3.93, 0), (400, 31, 3.9, -1),
                                  (404, 33, 4.01, -2)], tail=.37, room=.53)
    p.phrase("cellos", -23.8, [(396, 47, 4, 0), (400, 50, 2, -.8), (402, 55, 2, 0),
                               (404, 57, 4, -1.9)], tail=.36, room=.68)
    p.phrase("horn", -24.1, [(396, 54, 4, 0), (400, 55, 4, .26),
                             (404, 57, 4, -1.1)], tail=.48, room=.88, shape=2)
    p.brass("horn", -27, [(396, 62, 4, 0), (400, 67, 4, .7), (404, 64, 4, -1.7)])
    p.brass("trumpet", -30, [(396, 74, 1.98, 0), (398, 71, 1.97, -1),
                             (400, 67, 1.98, -1.7), (402, 71, 1.98, -2)])
    p.phrase("violins", -25.2, [(396, 78, 2, 0), (398, 74, 2, 0), (400, 79, 2, .4),
                                (402, 83, 2, -.7), (404, 81, 3.07, -1)],
             room=.81, shape=2.5, tail=.38)
    p.phrase("flute", -31, [(396, 86, 3.9, 0), (400, 83, 4, 0), (404, 81, 3.9, -2.6)],
             room=.87, shape=2.4, tail=.61)
    # Each rise passes to the next row of strings. One sheet remains.
    p.phrase("short-violins", -33.4, [
        (396+i*.5, pitch, .27, 1.34*(i % 3 == 0)) for i, pitch in
        enumerate((62, 66, 71, 74, 78, 74, 71, 66, 62, 67, 71, 74, 79, 74, 71, 67))
    ], room=.84)
    p.phrase("harp", -31.5, [
        (405.36+i*.134, pitch, .55, 0) for i, pitch in enumerate((81, 76, 74, 69, 64, 62, 57, 52))
    ], tail=.42, room=.87)


def footnote(p):
    # B persists beneath the quotation. In the quietest passage, a single
    # bow change lasts two measures. No bright rhythmic attack under the text.
    for name, pitch, level in [("contrabass-soft", 35, -29.6), ("cellos-soft", 47, -28),
                               ("violas-soft", 59, -30.8), ("violins-soft", 71, -35)]:
        p.phrase(name, level, [(464, pitch, 8.03, 0), (472, pitch, 8.04, -1.5)],
                 attack=.51, tail=.83, shape=2.6, room=.87)
    p.phrase("cellos-soft", -30, [(464, 54, 4, .5), (468, 52, 4, 0),
                                  (472, 54, 4, -.5), (476, 52, 4, 0)],
             attack=.35, tail=.61, room=.81)


def gallery(music):
    # Record three independent performances. Blending here keeps the
    # original ensemble's articulation and timing elsewhere in the score.
    sessions = [
        (12, 30, skylight, [(12, 0), (14.6, -.53), (16.2, -.6), (17.23, -1.2),
                            (17.47, -7.6), (17.7, -15.7), (17.758, -14.4), (17.84, -.88),
                            (20.22, -1.1),
                            (21.4, -.76), (23, -.44), (26.49, 0), (30, 0)]),
        (152, 166, aftershock, [(152, 0), (153.4, 0), (154.7, -1.2), (156.92, -.62),
                               (157.74, -2.6), (157.96, -10.4), (158.11, -19.8),
                               (158.17, -18.1), (158.25, -.56),
                               (160.21, -1.1), (161.87, -.41), (163, 0), (166, 0)]),
        (183, 196, footnote, [(183, 0), (184.68, 0), (185.4, -5.5), (186.9, -14),
                              (187.75, -23), (191.36, -23), (192.13, -9.6), (193.4, 0), (196, 0)])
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
