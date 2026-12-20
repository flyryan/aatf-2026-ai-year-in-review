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
    return music*s.amp(-18.68-loudness)


def record():
    out.mkdir(parents=True, exist_ok=True)
    x = perform()
    july.parts.save(out/"bridge.wav", x[:2*sr])
    july.parts.save(out/"October-Music.wav", x[2*sr:])


if __name__ == "__main__":
    record()
