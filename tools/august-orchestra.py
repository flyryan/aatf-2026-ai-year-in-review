"""August's lead sheet and the desks of the July orchestra, at the new tempo."""

import json
import runpy
from functools import partial
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import signal

lib = Path(__file__).parent
july = SimpleNamespace(**runpy.run_path(str(lib / "july-mix.py")))
orch, fx = july.orchestra, july.foley
s, pl, sr = orch.s, orch.pl, orch.sr
o = s.o
score = s.ROOT / "art/august"
cues = json.loads((score / "cues.json").read_text())
beat = 60 / cues["tempo"]
bars, tune = orch.read_sheet(score / "August.abc", cues["tempo"], cues["bars"])
assert abs(len(bars) * 4 * beat - 92) < beat / 2
play = partial(orch.voice, beat=beat)
positions = [
    -2,
    0,
    6,
    12,
    18,
    24,
    29,
    34,
    37,
    39,
    44,
    49,
    51,
    53,
    56,
    58,
    63,
    68,
    74,
    76,
    78,
    81,
    83,
    85,
    88,
    90.5,
    92,
]
arc = [
    0.64,
    0.73,
    0.755,
    0.775,
    0.808,
    0.853,
    0.88,
    0.9,
    0.84,
    0.48,
    0.46,
    0.66,
    0.62,
    0.41,
    0.51,
    0.71,
    0.93,
    1,
    0.98,
    0.69,
    0.48,
    0.45,
    0.49,
    0.71,
    0.9,
    1.07,
    0.96,
]


def pressure(t):
    return float(np.interp(t * beat, positions, arc))


def grave(bar):
    return 22 <= bar < 26 or 30 <= bar < 33 or 44 <= bar < 48


def melody():
    # Bridge the held D in July with the same moving eighths. Coming in
    # before the cut keeps the bar line audible under the cloud.
    for i, n in enumerate((50, 57, 62, 64, 66, 69)):
        t = -3 + i * 0.5
        play("harp", t, n, -30 + i * 0.67, 0.84, room=0.54)
        play("short-cellos", t, 50 if not i % 2 else 45, -31 + i * 0.64, 0.39, 0.097)
        play("short-violins", t + 0.25, n + 12, -36 + i * 0.9, 0.31, 0.095)
    play("flute", -2.73, 69, -34, 2.68, attack=0.18, shape=6)
    for t, n, d in tune:
        j = int(t // 4)
        power = pressure(t)
        db = -25.5 + power * 3.15 + (1.3 if t % 4 == 0 else -0.25)
        if grave(j):
            play("piano-soft", t, n, db - 0.8, d + 0.42, room=0.73)
            play(
                "cellos",
                t - 0.022,
                n - 12 if n >= 60 else n,
                db - 5,
                d + 0.04,
                tail=0.33,
                room=0.72,
                shape=3.2,
            )
            continue
        play("piano", t, n, db - 0.59, d + 0.43, room=0.68)
        play("harp", t + 0.012, n if n < 78 else n - 12, db - 2.43, d + 0.59, room=0.76)
        if d >= 0.74:
            play(
                "violins",
                t - 0.022,
                n if n < 73 else n - 12,
                db - 4.04,
                d * 0.97,
                tail=0.27,
                room=0.75,
                shape=2,
            )
        if d >= 0.96:
            play(
                "flute",
                t + 0.015,
                n + 12 if n < 69 else n,
                db - 8.1,
                d * 0.93,
                tail=0.24,
                room=0.74,
                shape=2.11,
            )
            if n >= 72:
                play("violins-soft", t + 0.022, n, db - 6.45, d * 0.97, tail=0.31, room=0.81, shape=2.85)
        if d >= 1.36:
            q = n
            while q > 65:
                q -= 12
            play("horn", t - 0.037, q, db - (7.94 if j < 33 else 6.11), d, room=0.79, shape=3)
            if j in (0, 3, 6, 9, 12, 15, 18, 20, 33, 35, 38, 40, 42, 49, 52):
                play("bells", t + 0.022, n + 12 if n < 78 else n, -42, 2.14, room=0.88)
        # Open out the tune itself in the final chase. Give the brass
        # breath between answers, with no synthetic doubling of attacks.
        if (35 <= j < 44 or j >= 49) and d >= 1.45:
            pl.play_note(
                "trumpet", t * beat, n if n < 75 else n - 12, db - 10.33, d * beat * 0.94, room=0.78
            )


def motion():
    # The train's 3+3+2 accents never stop. The two strings desks
    # interleave sixteenths without either having to play all of them.
    for j, chord in enumerate(bars):
        start = j * 4
        _, low, mid, a, b, c, d = orch.names[chord]
        if j == 52:
            break
        for k, n in enumerate((a, mid, b, c, mid, b, a, mid)):
            t = start + 0.5 * k
            p = pressure(t)
            accent = k in (0, 3, 6)
            g = -32.2 + 6.16 * p + (0.51, -1.9, -1.1, 0.6, -1.52, -1.3, 0.25, -1.65)[k]
            bass = (low, mid - 12, low, a - 12, low, mid - 12, a - 12, mid - 12)[k]
            # Let a darker instrument take the same line. No bright
            # glockenspiel or shimmering run beneath the serious stories.
            if grave(j):
                play("piano-soft", t, n - 12, g - 2.1, 0.68, room=0.43)
                play("short-cellos", t, bass, g - 0.31, 0.42, 0.11, room=0.41)
                if k % 2 or accent:
                    play("short-violas", t + 0.011, n, g - 4.36, 0.39, 0.11, room=0.48)
                continue
            play("harp", t + 0.006, n, g + 0.46, 0.72, tail=0.31, room=0.44)
            play("short-cellos", t - 0.017, bass, g - 0.33, 0.36, 0.086, room=0.33)
            play("short-violas", t + 0.014, n, g - 3.34, 0.37, 0.081, room=0.41)
            if k % 2:
                play("plucked-violins", t - 0.004, max(55, n), g + 0.19, 0.48, room=0.42)
            if k in (1, 4, 7):
                play("marimba", t, n + 12, g - 5.8, 0.43, tail=0.19, room=0.57)
            if accent:
                play("short-violins", t - 0.012, d if k == 3 else c, g - 3.79, 0.35)
                play("marimba", t, n - 12, g - 0.76, 0.63, 0.14, room=0.46)
            if j < 22 or j >= 34 or k % 2:
                q = (d, c, d, b, d, c, d, b)[k]
                play("short-violins", t + 0.25, q, g - 5.62, 0.29, 0.094, room=0.5, pan=0.26)
                play("harp", t + 0.253, q + 12, g - (7.1 if j < 33 else 6.13), 0.56, room=0.57)
            if (14 <= j < 22 or 36 <= j <= 42 or j >= 49) and (k % 2 or j >= 38):
                play("short-violins", t - 0.023, (a, b, c, d)[k % 4] + 12, g - 8.4, 0.28, 0.087, room=0.56)
        if j in (3, 7, 11, 14, 17, 20, 29, 34, 36, 39, 42, 49, 51):
            for k, n in enumerate((low, mid, a, b, c, d)):
                play("harp", start + 2.5 + k * 0.25, n, -31.7 + k * 0.56, 0.98, room=0.83)


def strings():
    for j, chord in enumerate(bars):
        t = j * 4
        bass, low, fifth, root, b, c, top = orch.names[chord]
        p = pressure(t)
        g = -34.4 + p * 5.9
        width = 4.04 if j < 52 else 3.71
        rise = (pressure(t + 4) - p) * 9 + 1.2
        play(
            "contrabass-soft" if grave(j) else "contrabass",
            t - 0.117,
            bass,
            g + 1.52,
            width,
            tail=0.56,
            attack=0.2,
            shape=rise,
        )
        play("piano-soft", t, bass, g + 0.92, 3.28, room=0.54)
        play("cellos-soft", t + 0.023, fifth, g - 0.65, width, tail=0.53, attack=0.24, shape=rise)
        play("violas-soft", t - 0.032, root, g - 2.12, width + 0.09, attack=0.22, shape=rise)
        if grave(j):
            play("cellos", t - 0.01, low, g - 1.68, width, tail=0.51, attack=0.29, shape=rise)
            play("violas", t + 0.09, b, g - 5.58, width, tail=0.52, attack=0.38, room=0.78, shape=2.6)
            continue
        play("cellos", t - 0.015, low, g - 3.5, width, tail=0.47, attack=0.29, shape=rise)
        play(
            "violas", t + 0.095, top, g - 5.17, width - 0.078, tail=0.39, attack=0.41, room=0.74, shape=2.37
        )
        play("horn", t + 0.063, low, g - 3.63, width, tail=0.51, room=0.87, shape=2.5)
        play("violins-soft", t, c, g - 2.62, width, attack=0.32, room=0.82, shape=rise)
        play(
            "violins",
            t + 0.147,
            root + 12,
            g - 4.32,
            width - 0.18,
            tail=0.47,
            attack=0.42,
            room=0.76,
            shape=2.64,
        )
        if j < 4 or 8 <= j < 22 or j >= 35:
            play("violins-soft", t + 0.096, top + 12, g - 6.37, width, tail=0.44, room=0.8, shape=2.98)
        if 12 <= j < 22 or 35 <= j <= 43 or j >= 49:
            play("horn", t + 0.14, fifth, g - 5.32, width, tail=0.47, room=0.82, shape=3.35, pan=0.31)
        if j == 52:
            for i, n in enumerate((38, 50, 57, 62, 66, 69, 74, 76, 81, 86)):
                play("harp" if n > 48 else "piano", t + i * 0.064, n, -29.43 - i * 0.56, 2.92, room=0.77)


def pulse():
    for j, chord in enumerate(bars):
        start = j * 4
        bass, low, fifth, *_ = orch.names[chord]
        p = pressure(start)
        db = -29.33 + 6.42 * p
        if j in (0, 4, 8, 12, 18, 34, 37, 40, 49, 52):
            pl.play(
                orch.recordings / "Percussion" / "cymbal-crash1_mp_rr1.wav",
                start * beat,
                db - 10.68,
                -0.23,
                1.21,
                1.77,
                -1,
                0.006,
                0.72,
            )
        for k, g in [(0, db), (2, db - 2.85), (3.5, db - 6.66)]:
            if k and (j == 52 or (k == 3.5 and (grave(j) or j % 2 == 0))):
                continue
            when = (start + k) * beat
            v = 4 if grave(j) else 6
            pl.drum(
                f"BDrumNewhit_v{v}_rr{1 + (j + int(k > 0)) % 2}_Sum",
                when,
                g,
                0.047,
                0.47,
                0.61,
                -2.88,
                0.46,
            )
            if not k or not grave(j):
                pl.kettles(when, fifth if k else bass, g - 4.67, k != 0)
        if not grave(j) and j != 52:
            for k in (0, 3, 6):
                pl.drum(
                    "BDrumNewhit_v3_rr" + str(1 + (j + k) % 2) + "_Sum",
                    (start + k * 0.5) * beat + 0.002,
                    db - 6 - k * 0.32,
                    -0.18,
                    0.08,
                    0.21,
                    3.43,
                    0.21,
                )
        if j in (3, 6, 11, 14, 17, 21, 32, 34, 36, 39, 42, 48, 51):
            for k in range(4):
                pl.kettles((start + 2 + k * 0.5) * beat, fifth if k % 2 else low, db - 11.6 + k * 1.6, True)


def music():
    mix = s.a.perform(
        -2,
        92,
        [(823, melody), (827, motion), (829, strings), (831, pulse)],
        positions,
        np.interp(arc, [0, 1], [0.79, 1.19]),
    )
    mid = mix.mean(axis=1)
    side = mix[:, 0] - mid
    sub = signal.sosfiltfilt(signal.butter(2, 172, fs=sr, output="sos"), side)
    side = 0.95 * (side - 0.84 * sub)
    mix[:, 0], mix[:, 1] = mid + side, mid - side
    # The pickup is three quarter notes long (1.304 s). Close the extra
    # 4 ms and the zero-phase filter tail before the approved 9:36.700 cut.
    entry = round(0.7 * sr)
    ramp = round(0.006 * sr)
    mix[:entry] = 0
    mix[entry : entry + ramp] *= np.linspace(0, 1, ramp)[:, None]
    level, _, peak = o.meter(
        ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"], mix.astype("<f4").tobytes()
    )
    print("Orchestra", level, "LUFS", peak, "dBTP")
    return mix * s.amp(-18.63 - level)
