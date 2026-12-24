# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Perform Sunlight, Returned, from the pickup through the northern lights.

The lead sheet is in 4/4. The conductor and each section count from zero,
using quarter notes for entries and bars for the larger changes of colour.
"""
import json
import re
import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import ndimage, signal
from scipy.interpolate import PchipInterpolator

july = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-mix.py"))))
orch, s, sr = july.orchestra, july.s, july.sr
pl, o = orch.pl, s.o
root = s.ROOT
score = root / "art/october"
out = root / "working/october/mix"
sheet = json.loads((score / "cues.json").read_text())
duration = sheet["duration"]
bars, tune = orch.read_sheet(score / "music.abc", 144, 187)
notes = {
    **orch.names,
    "A/C#": (37, 49, 52, 57, 61, 64, 69),
    "D/A": (33, 45, 50, 57, 62, 66, 69),
    "D/F#": (30, 42, 50, 57, 62, 66, 69),
    "Bm/A": (33, 47, 54, 59, 62, 66, 71),
    "F#m7": (30, 49, 54, 57, 61, 64, 69),
    "Em/B": (35, 47, 52, 55, 62, 64, 71),
    "E7/G#": (32, 44, 52, 59, 62, 64, 68),
    "F#m/A": (33, 45, 54, 57, 61, 66, 69),
    "D7/C": (36, 45, 50, 57, 62, 66, 69),
    "G/B": (35, 47, 50, 59, 62, 67, 71),
    "Gm/Bb": (34, 46, 50, 58, 62, 67, 70),
    "A7": (33, 45, 52, 55, 61, 64, 69),
    "A7sus": (33, 45, 52, 55, 62, 64, 69),
}
# Keep the four additional VSCO sections in the shared sample directory.
samples = root / "working/riemann/samples"
sections = {
    "clarinet": ("Woodwinds/Clarinet/susLong", .17),
    "oboe": ("Woodwinds/Oboe/Vib", -.14),
    "trombone": ("Brass/Tenor Trombone/sus", .28),
    "tuba": ("Brass/Tuba/sus", .075),
}


def seats():
    # The July library includes a forte layer. Use a different take from the
    # supporting horns so the two lines can meet on the same pitch.
    orch.library["horn-forte"] = (orch.library["horn"][0], "v3", -.23)
    orch.banks["horn-forte"] = {
        note: [path for path in pl.register["horn"][note] if "_v3_" in path.stem]
        for note in orch.banks["horn"]
    }
    for name, (path, pan) in sections.items():
        bank = orch.banks[name] = {}
        orch.library[name] = (path, "", pan)
        for wav in sorted((samples / path).glob("*.wav")):
            pitch = re.search(r"_([A-G])(#?)(\d)_", wav.stem)
            key = "C D EF G A B".index(pitch[1]) + len(pitch[2]) + 12 * (int(pitch[3]) + 2)
            bank.setdefault(key, []).append(wav)
        if not bank:
            raise FileNotFoundError(f"Missing {name}. Run python3 -B tools/october-samples.py first.")


# The offset from 150 BPM changes smoothly. Leave the three bars shared
# with September and the full-speed passages on the original pulse.
marks = {
    3: 5, 12.375: 20, 16: 26, 19: 31, 48: 77.4,
    51: 82, 61: 98, 67: 107, 72.5: 116, 78: 125, 83.5: 134,
    89: 143, 93.5: 150, 98: 157, 102: 163, 187: 299,
}
rubato = PchipInterpolator(list(marks), [seconds - 1.6*bar for bar, seconds in marks.items()])


def clock(quarter):
    if quarter < 12:
        return quarter * 60 / 144
    return quarter * .4 + float(rubato(quarter / 4))


# Bow pressure, instrumentation and stereo width follow the same phrases.
arcs = [
    (-1, .77), (1, .96), (2, 1), (3, .94), (5, .87), (6, .98), (7, .84), (9, .76), (11, .79),
    (12, .69), (12.5, .11), (13, .18), (14, .27), (15, .41), (16, .59), (18, .82),
    (19, 1), (21, 1.01), (22.8, 1.09), (23.9, 1.02), (24, 1.18), (26, 1.13), (28, 1.02),
    (29.5, 1.1), (31, .99), (32, .87), (34, .96), (35, .9), (36, .96), (38, 1.08),
    (39, .99), (41, 1.06), (42, 1.08), (43, 1), (44, 1.14), (46, 1.09), (47, 1.01),
    (49, 1.13), (50, 1.05), (51, .83), (52, .74), (53, .79), (54, .91), (55, .95),
    (56, 1.08), (58, 1.13), (59, .95), (60, .73), (61, .47), (63, .44), (66, .51),
    (67, .54), (69, .52), (71, .61), (72, .67), (74, .91), (76, .99),
    (79, .81), (81, .84), (84, .98), (86, .89), (88, .74), (89, .44), (91, .39),
    (93, .41), (94, .45), (96, .84), (97, .86), (99, .62), (101, .69),
    (103, .85), (105, .96), (108, 1.07), (110, .87), (111, .57), (113, .72),
    (115, .76), (117, .62), (119, .56), (121, .44), (124, .57), (126, .57),
    (128, .71), (131, .76), (135, .81), (138, .91), (140, 1.01), (143, 1.08), (145, 1.02),
    (146, .86), (148, .89), (149, 1.12), (151, .87), (153, .81), (154, .68),
    (155, .45), (157, .36), (158, .39), (159, .57), (160, .76), (161, .8), (165, .91),
    (167, .82), (169, .89), (172, .93), (174, 1), (175, 1.04), (176, .89),
    (177, 1.05), (179, .98), (180, .81), (181, .78), (183, .91), (184, 1.1), (186, 1), (187, .81),
]
positions, levels = map(np.array, zip(*arcs))


# The two boards of the hiring scene land on these seconds, and one badge
# after another lights up from there: 27 on the first, nine on the second.
# src/october/people/ledger.ts has the same times.
hiring = range(117, 121)
boards, badge = ((187.6, 27), (189.9, 9)), .024


def energy(measure):
    return float(np.interp(measure, positions, levels))


def play(instrument, q, pitch, db, span, **kwargs):
    orch.voice(instrument, q, pitch, db, span, clock=clock,
               beat=(clock(q + span) - clock(q)) / span, **kwargs)


def wind(name, q, pitch, db, span, swell=1.8, pan=None):
    seconds = clock(q+span)-clock(q)
    play(name, q-.057, pitch, db, span, attack=min(.124, seconds*.23),
         tail=min(.28, seconds*.41), room=.84, pan=pan, shape=swell)


def horn_register(n):
    return n - (24 if n > 76 else 12 if n > 64 else 0)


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


def flight(q, n, d, db):
    """One statement for piano, a second in the horns, a third in long bows."""
    bar = int(q//4)
    if bar == 12:
        # Take the bow off the string. The room carries the end of the
        # previous phrase beneath the very first page.
        play("violas", q, n-12, -26.6, .73, tail=.19, shape=-2)
        play("piano-soft", q, n, -26.1, .52, tail=.32, room=.56)
    elif bar <= 15:
        play("piano-soft", q, n, db-1.6, d+.63, tail=.71, room=.84)
        if bar >= 14:
            wind("clarinet", q, n-12, db-6.1, d, 3.6)
    elif bar < 19:
        db -= 2.66
        play("cellos", q-.04, n-12, db-1.66, d, tail=.22, shape=2.95, room=.72)
        play("violas", q, n, db-3.35, d, tail=.21, shape=3.29, room=.8)
        play("harp", q+.02, n, db-4.37, d+.51, room=.79)
        if bar == 18 and d >= 1:
            wind("horn", q, n-12, db-4.12, d, 3.38)
    elif 32 <= bar < 36 or 51 <= bar < 56:
        # Keep moving inside the wave. The woodwind plays through the
        # change of register and the cello takes the second half.
        voice = "oboe" if bar in (32, 33, 51, 52) else "clarinet"
        wind(voice, q, n, db-4.07, d, 2.52)
        play("violas", q-.021, n, db-4.58, d, tail=.21, shape=1.83, room=.78)
        play("piano-soft", q+.014, n-12 if n > 76 else n, db-3.35, d+.35, room=.73)
        if d >= 1:
            play("cellos", q-.038, n-12, db-4.68, d, tail=.29, room=.76, shape=2.65)
    else:
        tutti = 24 <= bar < 31 or 38 <= bar < 51 or 56 <= bar < 59
        if 24 <= bar < 27:
            db += 1.55
        play("violins", q-.062, n, db+.46, d+.035, attack=min(.13, d*.076),
             tail=min(.26, d*.183), shape=1.89, room=.81)
        play("violas", q-.014, n-12, db-2.79, d+.028, tail=min(.24, d*.179),
             shape=2.35, room=.68)
        # Keep the octave leap intact in the horns. The same five notes
        # rise from D3 to D4 under the violins' D5 to D6.
        wind("horn-forte" if tutti else "horn", q, n-24, db-(1.88 if tutti else 3.6), d)
        if d >= .99:
            play("flute", q+.023, n, db-7.82, d,
                 tail=.24, room=.88, shape=1.52)
            if tutti:
                pl.play_note("trumpet", clock(q), n-12, db-6.25, clock(q+d)-clock(q), room=.97)
        if d >= 1.48 and tutti:
            # The second violins approach from the right, taking longer
            # to speak. They open out the back of each sustained note.
            play("violins-soft", q-.15, n, db-4.23, d+.13, pan=.31, tail=.35,
                 attack=.17, room=.97, shape=2.8)
        if q % 4 == 0 or bar < 24:
            play("piano", q, n-12, db-4.85, d+.13, room=.77)


def melody():
    for q, n, d in tune:
        bar = int(q//4)
        if bar in hiring:
            continue
        e = energy(q/4)
        db = -25.4 + 3.68*e + (.72 if q % 4 == 0 else -.29)
        if 12 <= bar < 61:
            flight(q, n, d, db)
            continue
        shaded = 61 <= bar < 73 or 111 <= bar < 127 or bar in (159, 160)
        brass = 3 <= bar < 7 or 106 <= bar < 110 or 140 <= bar < 146 or bar >= 177
        key = n-12 if n > 81 else n
        foreground = shaded or bar < 12 or bar in (73, 83, 102, 135, 140, 161, 173, 177)
        play("piano-soft" if shaded else "piano", q, key, db-(.42 if foreground else 2.7),
             d+.43, room=.69)
        if not shaded and e > .61:
            play("harp", q+.018, n if n < 80 else n-12, db-3.31, d+.45, room=.7)
        low = horn_register(n)
        if d >= .73:
            play("cellos-soft" if shaded else "violas", q-.033, low, db-4.8, d,
                 tail=.32, shape=2.36, room=.74)
            if not shaded and e >= .66:
                play("violins", q-.036, n, db-3.19, d+.04, tail=.24, shape=2.47, room=.8)
        if d >= 1.22 and not shaded and e > .69:
            play("flute", q+.016, n+12 if n < 69 else n, db-7.08, d*.92, room=.79, shape=1.35)
        if brass and d >= 1.26:
            wind("horn", q, low, db-5.05, d, 2.5)
            if bar in (108, 140, 143, 144, 177, 179, 184, 186):
                pl.play_note("trumpet", clock(q), n-12 if n > 76 else n,
                             db-10.86, clock(q+d)-clock(q), room=.8)
        if 78 <= bar < 82 or 94 <= bar < 98 or 165 <= bar < 173:
            wind("clarinet", q, key, db-4.62, d*.92)


def counterpoint():
    # Each pair of notes takes a bar. Hold a single pitch for all four
    # beats. Converge with the main line, then turn back against it.
    for bar, name, level, phrase in [
        (16, "cellos-soft", -28, [(42,), (43, 47), (45, 49)]),
        (19, "cellos", -25.7, [(47, 50), (55,), (54, 50), (52,), (57, 52)]),
        (24, "cellos", -24.3, [(54,), (52, 49), (47, 54), (55, 50),
                               (50,), (55, 59), (55, 52), (49, 45)]),
        (24, "horn", -26.1, [(57,), (61,), (62, 59), (59, 55), (57,), (62, 59), (55,), (52,)]),
        (32, "flute", -28.6, [(86, 81), (78,), (79, 83), (81, 78)]),
        (36, "cellos", -25.9, [(52, 55), (57, 61), (62, 57), (54,), (55, 50),
                               (46, 50), (54, 57), (55, 52)]),
        (38, "horn", -26, [(54,), (57,), (59,), (58,), (57,), (55, 52)]),
        (44, "cellos", -24.2, [(50, 54), (59,), (55, 50), (49, 52), (54, 57),
                               (59, 55), (52, 55)]),
        (51, "cellos-soft", -26.6, [(50,), (55, 50), (47,), (52, 56), (57, 52)]),
        (56, "cellos", -24.9, [(55,), (54, 50), (52, 55), (57,), (50,)]),
        (56, "horn", -26.8, [(59,), (57,), (55,), (52,), (50,)]),
    ]:
        for i, pair in enumerate(phrase):
            length = 4/len(pair)
            for k, n in enumerate(pair):
                # Lift the low E with the violins. Leave the last beat
                # before 722 to the suspended cymbal and the hall.
                bow = 1 if bar+i == 23 and k else length
                play(name, (bar+i)*4+k*length-.042, n, level, bow, attack=.154,
                     room=.82, tail=.32, shape=2.24, pan=.19 if name == "horn" else None)

    # Three entrances over the same D as the papers come into focus.
    # At moonrise the upper line stays suspended between the brass and
    # winds while the short bows fall away under it.
    for instrument, bar, note, db in [
        ("violas-soft", 40, 74, -30.1), ("clarinet", 41, 62, -28.9), ("flute", 42, 86, -30.3),
    ]:
        play(instrument, bar*4+.06, note, db, 4*(43-bar), attack=.37, tail=.49, shape=3.28, room=.97)
    for i, n in enumerate((71, 69, 66, 67, 64)):
        wind("clarinet", (46+i)*4, n, -27.96, 4, 2.7)
    play("violas-soft", 48*4, 74, -28.53, 12.28, attack=.32, tail=.81, shape=3.37, room=.93)

    for bar, name, phrase, db in [
        (73, "cellos", (50, 57, 54, 55, 57), -28.7),
        (102, "flute", (69, 71, 74, 73, 74, 76, 78, 74), -32.1),
        (135, "cellos", (50, 54, 55, 52, 57), -27.8),
        (140, "horn", (50, 52, 54, 55, 59, 57), -28.1),
        (173, "cellos", (50, 55, 54, 57), -27.75),
        (177, "cellos", (50, 52, 54, 57, 62), -26.23),
        (182, "horn", (54, 59, 67, 64, 62), -28.5),
    ]:
        for i, n in enumerate(phrase):
            play(name, 4*(bar+i)-.067, n, db, 4.035, attack=.27, tail=.5,
                 pan=.24 if name != "horn" else -.21, shape=2.84, room=.85)


def sustained():
    # One narrow thread over the page. Give the soft violins room to
    # emerge from the recorded bow noise before the lower voices enter.
    play("violins-soft", 49.5, 74, -33.5, 14.5, attack=.72, tail=.77, shape=5.8, room=.98)
    play("cellos-soft", 53, 50, -30.8, 7, attack=.64, tail=.59, shape=5.3, room=.9)
    play("violas-soft", 55, 59, -33.5, 5, attack=.57, tail=.53, shape=4.6, room=.9)
    play("cellos", 60, 45, -31, 4, attack=.37, tail=.24, shape=5.35)
    play("violas", 60, 62, -31.6, 4, attack=.29, tail=.46, shape=5.78)
    for bar, chord in enumerate(bars):
        if 12 <= bar < 16 or 155 <= bar < 159 or bar in hiring:
            continue
        q, e = 4*bar, energy(bar)
        bass, low, fifth, home, second, third, high = notes[chord]
        db = -34.2 + 5.93*e
        change = 1.41 + 6.8*(energy(bar+1)-e)
        soft = e < .69
        lift = bar in (11, 23, 148)
        span = 3 if bar == 23 else 3.23 if lift else 4
        tail = .24 if lift else .48
        for inst, n, gain, ahead in [
            ("contrabass-soft" if soft else "contrabass", bass, 1.66, -.075),
            ("cellos-soft", fifth, -.14, .03),
            ("violas-soft", home, -1.13, -.047),
        ]:
            play(inst, q+ahead, n, db+gain, span+.07, tail=tail, attack=.23, shape=change)
        play("piano-soft", q+.01, bass, db+.39, 3, tail=.55, room=.77)
        if e >= .58:
            play("violins-soft", q+.052, third, db-2.02, span+.04, tail=tail, attack=.33, shape=change)
        if e >= .72:
            play("cellos", q-.03, low, db-1.37, span+.03, tail=tail, attack=.23, shape=change)
            play("violins-soft", q+.09, high+12, db-6.32, span, tail=tail, attack=.43,
                 pan=.31, shape=change+1.34, room=.9)
        if e >= .9:
            play("horn", q+.067, home, db-3.34, span+.08, tail=tail, attack=.35, shape=change)
            play("violas", q-.018, second, db-2.81, span-.09, tail=tail, attack=.3, shape=change)
        if 19 <= bar < 23:
            play("contrabass-soft", q-.073, bass, db+1.06, 3.94, pan=-.12, room=.52, shape=2.17)
        if 24 <= bar < 32 or 38 <= bar < 51 or 56 <= bar < 59 or 149 <= bar < 152:
            swell = 2.52 if 24 <= bar < 27 else 1.06
            wind("tuba", q, bass, db+swell, 3.91, change)
            wind("trombone", q+.029, fifth, db+swell-1.15, 3.96, change)
            play("contrabass-soft", q-.074, bass, db+swell, 3.97, pan=-.16, room=.53, shape=2.17)
        if bar in (62, 67, 90, 111, 121, 123):
            play("violas-soft", q, fifth, db-.5, 8.05, tail=.77, attack=.53, shape=2.5, room=.9)


def bows():
    # Between sections the pulse changes hands. Each row of strings can
    # breathe while the off-beats from the next row keep the air moving.
    for bar, name in enumerate(bars):
        if 12 <= bar < 15 or 155 <= bar < 159 or bar in hiring:
            continue
        _, low, fifth, home, a, b, top = notes[name]
        piano = 61 <= bar < 67 or 89 <= bar < 94 or bar == 159
        sparse = piano or bar in (15, 16, 60, 94, 111) or 121 <= bar < 126
        lifting = 17 <= bar <= 23 or 36 <= bar < 44 or 53 <= bar < 56
        running = 24 <= bar < 32 or 44 <= bar < 48 or 56 <= bar < 59
        for k in range(8):
            if (bar == 186 and k >= 2) or (bar in (11, 23, 148) and k >= 6) or (bar == 18 and k == 7):
                break
            if sparse and k not in (0, 3, 6):
                continue
            q = 4*bar + .5*k
            e = energy(q/4)
            accent = (.91, -1.5, -1.18, .71, -1.57, -1.19, .45, -1.68)[k]
            g = -32.77 + 6.42*e + accent
            cello = (low, fifth-12, low, home-12, low, fifth-12, home-12, fifth-12)[k]
            upper = (home, fifth, a, b, fifth, a, top, b)[k]
            if bar % 4 == 0 and bar > 0:
                upper = (b, home, top, a, b, home, a, fifth)[k]
            if running or lifting:
                # Rising open fifths give way to contrary motion as the
                # bass turns back down. Keep the high figures off the tune.
                cello = (low, fifth, home, low, fifth, home, fifth, low)[k]
                upper = (fifth, home, a, b, top, b, a, home)[k]
                if bar % 4 in (2, 3):
                    upper = (b, a, home, fifth, a, top, b, home)[k]
            if piano:
                # After the descent only the piano takes the pattern.
                # The first short bows return under the oncoming storm.
                play("piano-soft", q, upper-12, g-3.12, 1.16, tail=.57, room=.85)
                continue
            if running or lifting:
                g += 1.65
            if 48 <= bar < 51:
                g -= 1.3*(bar-47)
            play("short-cellos", q-.011, cello, g-(4.3 if sparse else 0), .37, tail=.093, room=.41)
            if e < .65:
                play("piano-soft", q+.009, upper-12, g-3.57, .62, room=.67)
            else:
                play("short-violas", q+.016, upper, g-2.29, .37, tail=.11, room=.5)
            if 78 <= bar < 89 or 95 <= bar < 98 or 103 <= bar < 110 or 161 <= bar < 173:
                play("plucked-violins", q+.022, upper+12, g-5.22, .48, room=.52)
            if running or (lifting and k % 2) or (e >= .88 and (bar >= 140 or k in (2, 5, 7))):
                play("short-violins", q+.246, upper+12, g-5.91, .26, tail=.081, room=.54,
                     pan=-.25 if k % 2 else -.48)
            if (running or lifting) and k in (1, 4, 7):
                play("harp", q+.022, upper+12, g-6.13, .7, tail=.31, room=.84)
        if bar in (2, 6, 17, 20, 27, 31, 35, 37, 43, 47, 50, 55, 66, 72, 75, 82, 97, 105,
                   107, 134, 139, 142, 151, 160, 172, 176, 178, 183):
            for i, n in enumerate((low, fifth, home, a, b, top, home+12, a+12, b+12, top+12)):
                step = (i+1)/10
                play("harp", 4*(bar+1)-2.15*(1-step)**1.3, n,
                     -36.5+5.64*step, 1.5, tail=.45, room=.86, pan=-.4+.81*step)


def percussion():
    # One pair of mallets shapes each rise. Leave the faster subdivisions
    # to the bowed strings. The long cymbal roll crests with the count.
    for bar, level, rate in [(19, -35.4, 1.03), (24, -29.8, .98), (38, -34.5, .95),
                             (44, -32.3, .88), (56, -33.2, 1.12), (149, -33.7, 1.03)]:
        cymbal = (samples/"Percussion/susCymb1-cresc-Long_v1.wav" if bar in (24, 44)
                  else orch.recordings/"Percussion/susCymb1-cresc-Short_v1.wav")
        take = pl.wav(cymbal)
        swell = ndimage.uniform_filter1d((take**2).mean(axis=1), int(.085*sr))
        lead = np.argmax(swell)/sr/rate
        pl.play(cymbal, clock(4*bar)-lead, level, .24, lead, 1.84, 12*np.log2(rate), lead*.56, .87)
    arrivals = (0, 3, 19, 24, 38, 44, 56, 73, 83, 102, 108, 135, 140, 149, 161, 173, 177, 184, 186)
    for i, name in enumerate(bars):
        if 12 <= i < 17 or 61 <= i < 67 or 89 <= i < 95 or 155 <= i < 160 or i in hiring:
            continue
        bass, low, fifth, *_ = notes[name]
        q, e = 4*i, energy(i)
        g = -29.55 + 6.51*e
        if i in (19, 24, 44, 56, 149):
            g += 4.02 if i in (19, 24) else 2.76
        if i in arrivals:
            strength = "mf" if i in (24, 44, 108, 140, 149, 177) else "mp"
            pl.play(orch.recordings/"Percussion"/f"cymbal-crash1_{strength}_rr{1+i%2}.wav",
                    clock(q), g-12.86,
                    -.17, .89, 2.17, -.83, .006, .74)
        for k, trim in ((0, 0), (2, -2.37)):
            if k and (e < .54 or i in (11, 23, 60, 88, 110, 148, 154, 186)):
                continue
            hit = 7 if i in (19, 24, 44, 56, 149) and not k else 6 if e > .66 else 4
            when = clock(q+k)
            pl.drum(f"BDrumNewhit_v{hit}_rr{1+(i+int(k>0))%2}_Sum",
                    when, g+trim, .03, .45, .62, -2.6, .51)
            if e > .58:
                pl.kettles(when, fifth if k else bass, g+trim-4.29, bool(k))
        if i+1 in arrivals and i not in (23, 148):
            for k in range(4):
                pl.kettles(clock(q+2+k*.5), low if k%2 else fifth, g-12.93+1.71*k, True)


def book():
    # The red volume. Harp triplets follow the binding back into the
    # orchestra. A brief answer uses the same brass as the wave at 722.
    for i, pitch in enumerate((55, 59, 62, 67, 71, 74, 79, 78, 74, 69, 66, 62, 64, 66, 69, 74, 78, 81)):
        play("harp", 149*4-7+i/3, pitch, -34+.36*i, .83, tail=.16, room=.77)
    play("violins-soft", 147*4, 74, -28.6, 6.9, room=.81, attack=.44, tail=.23, shape=5.5)
    for i, (horn, tenor, v1, v2) in enumerate([(54, 62, 78, 74), (55, 67, 79, 83), (57, 64, 81, 76)]):
        q = 4*(149+i)
        wind("horn", q, horn, -23.7-1.25*i, 4, pan=-.23)
        wind("trombone", q, tenor, -26.7-1.1*i, 3.94)
        for k, pitch in enumerate((v1, v2)):
            play("violins", q+2*k, pitch, -24.7-i, 2, room=.81, shape=2.5, tail=.28)
            pl.play_note("trumpet", clock(q+2*k), pitch-12, -29.2-i, .78, room=.92)
    # Four quiet measures for the quotation, two bows apiece. No high
    # attack, rhythmic ostinato or drum stroke beneath the type.
    for name, n, level in [("contrabass-soft", 35, -29.6), ("cellos-soft", 47, -28),
                           ("violas-soft", 59, -30.8), ("violins-soft", 71, -35)]:
        for i in range(2):
            play(name, 4*(155+2*i), n, level-1.5*i, 8.03,
                 attack=.51, tail=.83, shape=2.6, room=.87)
    for i, pitch in enumerate((54, 52, 54, 52)):
        play("cellos-soft", 4*(155+i), pitch, -29.5-.36*i, 4, attack=.35, tail=.61, room=.81)


def juniors():
    """Fewer juniors: a figure that breaks off, a breath, and a low answer."""
    # Its own takes. A change here leaves every other bar as it was.
    orch.rng.bit_generator.state = np.random.default_rng(271609).bit_generator.state
    pl.rng.bit_generator.state = np.random.default_rng(1609).bit_generator.state
    beats = np.arange(4*hiring.start-8, 4*hiring.stop+8)
    at = lambda second: float(np.interp(second, [clock(int(q)) for q in beats], beats))
    first = 4*hiring.start
    # The running bows and the drums stop with the cut. A thin B minor is
    # left, and the second board takes that away as well.
    away = at(boards[1][0]+.06)
    for name, n, db in (("contrabass-soft", 35, -32.6), ("cellos-soft", 54, -34.4),
                        ("violas-soft", 62, -35.2)):
        play(name, first-.05, n, db, away-first, attack=.3, tail=.2, room=.6, shape=-1.6)
    # One note for every three badges. The first board runs up two octaves
    # and rings. The second begins the same run and has only three notes.
    run = (59, 62, 66, 69, 71, 74, 78, 81, 83)
    for land, count in boards:
        for i in range(count//3):
            q = at(land+.08+3*badge*i)
            last = i == len(run)-1
            play("plucked-violins", q, run[i], -30.6+.42*i, .5, room=.5)
            play("harp", q+.01, run[i], -30.2+.42*i, 2.6 if last else .8, tail=.5 if last else .2, room=.6)
            if last:
                play("piano-soft", q, run[i], -29.5, 2.4, tail=.6, room=.7)
    # The hall rings out. Then the low strings take up the slow, falling line
    # of the next scene: D and C sharp here, B on its first bar.
    enter, turn, end = at(191.3), at(192.6), 4*hiring.stop
    for name, before, after, db in (("contrabass-soft", 31, 30, -27.4), ("cellos-soft", 43, 42, -29.6),
                                    ("cellos-soft", 50, 49, -28.2), ("violas-soft", 62, 61, -30.6),
                                    ("violas-soft", 55, 57, -34)):
        play(name, enter, before, db, turn-enter, attack=.46, tail=.4, room=.8, shape=4.2)
        play(name, turn-.06, after, db+1.2, end-turn+.1, attack=.2, tail=.45, room=.8, shape=-1.2)
    pl.drum("BDrumNewhit_v4_rr1_Sum", 191.8, -30.5, .03, .5, .7, -2.6, .6)
    pl.kettles(191.8, 43, -35)


raw = ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"]


def stage():
    # Keep the melody in front of the room even at the loudest entrances.
    # Leave room for the low brass before the shared stage's peak limiter.
    o.mix *= .42
    o.room *= .37
    o.hall *= .317


def played(schedule):
    """The parts in one room, before their level is set."""
    seats()
    orch.rng.bit_generator.state = np.random.default_rng(1226061).bit_generator.state
    pl.rng.bit_generator.state = np.random.default_rng(71108).bit_generator.state
    music = s.a.perform(-2, duration, schedule, [clock(4*i) for i in positions],
                        np.interp(levels, [.18, 1.18], [.77, 1.26]))
    # Reunite the low strings in the centre without closing up the hall.
    mid = music.mean(axis=1)
    side = music[:, 0]-mid
    mid += .46*signal.sosfilt(signal.butter(1, 146, fs=sr, output="sos"), mid)
    bass = signal.sosfiltfilt(signal.butter(2, 179, fs=sr, output="sos"), side)
    side = .956*(side-.86*bass)
    music[:, 0], music[:, 1] = mid+side, mid-side
    return music


def perform():
    assert np.isclose(clock(4*len(bars)), duration)
    schedule = [(1020, pickup), (1021, melody), (1022, sustained), (1023, bows),
                (1024, counterpoint), (1025, percussion), (1026, book), (1028, juniors), (1027, stage)]
    music = played(schedule)
    loudness, _, _ = o.meter(raw, music.astype("<f4").tobytes())
    # A linked ceiling for the few outlying attacks. The extra three
    # decibels after July's limiter leave six for the effects dub.
    trim = 3.13
    return july.limited(music, -18.68+trim-loudness)*s.amp(-trim)


def record():
    out.mkdir(parents=True, exist_ok=True)
    x = perform()
    july.parts.save(out/"bridge.wav", x[:2*sr])
    july.parts.save(out/"October-Music.wav", x[2*sr:])
    level, spread, peak = o.meter(["-i", str(out/"October-Music.wav")])
    print(f"October music, {level} LUFS, {spread} LU range, {peak} dBTP")


if __name__ == "__main__":
    record()
