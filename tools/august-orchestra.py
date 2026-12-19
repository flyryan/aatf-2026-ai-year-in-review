"""Play through July's last bar into the viaduct without a second downbeat attack."""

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
# Give the 183 count two beats of its own. Echo July's first interval
# while the strings hold the top D into the G major phrase.
puzzle = orch.PuzzleBar(beat, 136, 140, 146, (74, 76), 1)
# For longer cuts the mixer supplies the next movement's lead-in.
# Keep the standalone August ending available for the August screener.
segue = globals().get("lead_in")
if segue:
    chords, lead = orch.read_sheet(segue, cues["tempo"], 2)
    bars[-2:] = chords
    tune = [note for note in tune if note[0] < 204] + [[t + 204, k, d] for t, k, d in lead]


def time_of(t):
    if not segue or t < 200:
        return puzzle(t)
    # The August recorder trims one second of preroll from the two
    # seconds printed by the sample player. Land the last two beats
    # exactly on September's clock. Never resample the performance.
    return puzzle(200) + (t - 200) * (94 - 2*60/144 - puzzle(200)) / 12


play = partial(orch.voice, beat=beat, clock=time_of)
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
    1,
    0.98,
    0.95,
    0.89,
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
    # July already struck the high D. Change bows underneath it, one
    # desk at a time, holding the note until the E over the viaduct.
    lead = -3.25 * july.beat / beat
    play("violins", lead, 62, -27.3, 1.48 - lead, attack=0.42, tail=0.26, room=0.79, shape=2)
    play("violins-soft", -2.51, 74, -30.7, 4, attack=0.32, tail=0.28, room=0.83, shape=3.1)
    play("horn", -2.76, 62, -32.2, 4.23, attack=0.35, tail=0.34, room=0.82, shape=2.8)
    play("flute", -1.54, 74, -31.8, 2.92, attack=0.27, tail=0.2, room=0.74, shape=3)
    assert tune[0] == [0, 74, 1.5]
    for t, n, d in tune:
        if t == 0:
            continue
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
                "trumpet", time_of(t), n if n < 75 else n - 12, db - 10.33, d * beat * 0.94, room=0.78
            )


def motion():
    # The train's 3+3+2 accents never stop. The two strings desks
    # interleave sixteenths without either having to play all of them.
    for j, chord in enumerate(["Dadd9", *bars], start=-1):
        start = j * 4
        _, low, mid, a, b, c, d = orch.names[chord]
        if j == 52 and not segue:
            break
        for k, n in enumerate((a, mid, b, c, mid, b, a, mid)):
            t = (start + 0.5 * k) * (july.beat / beat if j < 0 else 1)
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
    # The same low D supports both the Dadd9 and Gmaj7/D. Stagger
    # the inner parts so no one releases together at the month change.
    play("contrabass", -3.32, 38, -27.4, 7.31, attack=0.47, tail=0.57, shape=2.1)
    play("cellos", -3.1, 50, -30.6, 7.17, attack=0.42, tail=0.46, shape=2.1)
    play("cellos-soft", -3.22, 57, -30.8, 3.32, attack=0.39, tail=0.42, shape=2.1)
    play("violas", -3.02, 66, -31.4, 3.04, attack=0.38, tail=0.41, shape=2.6)
    play("violins-soft", -2.75, 69, -31.6, 2.89, attack=0.35, tail=0.34, shape=2.4)
    for j, chord in enumerate(bars):
        t = j * 4
        bass, low, fifth, root, b, c, top = orch.names[chord]
        p = pressure(t)
        g = -34.4 + p * 5.9
        width = 4.04 if j < 52 or segue else 3.71
        rise = (pressure(t + 4) - p) * 9 + 1.2
        if j:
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
        if j:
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
        if j == 52 and not segue:
            for i, n in enumerate((38, 50, 57, 62, 66, 69, 74, 76, 81, 86)):
                play("harp" if n > 48 else "piano", t + i * 0.064, n, -29.43 - i * 0.56, 2.92, room=0.77)


def pulse():
    # The July print already contains the first kick of bar 44. Its
    # other beats follow July's 132 bpm, then carry on at August's 138.
    for j, chord in enumerate(["Dadd9", *bars], start=-1):
        start = j * 4
        when_played = (lambda t: t * july.beat) if j < 0 else time_of
        bass, low, fifth, *_ = orch.names[chord]
        p = pressure(start)
        db = -29.33 + 6.42 * p
        if j in (4, 8, 12, 18, 34, 37, 40, 49) or (j == 52 and not segue):
            pl.play(
                orch.recordings / "Percussion" / "cymbal-crash1_mp_rr1.wav",
                when_played(start),
                db - 10.68,
                -0.23,
                1.21,
                1.77,
                -1,
                0.006,
                0.72,
            )
        for k, g in [(0, db), (2, db - 2.85), (3.5, db - 6.66)]:
            if j < 0 and k == 0:
                continue
            if k and ((j == 52 and not segue) or (k == 3.5 and (grave(j) or j % 2 == 0))):
                continue
            when = when_played(start + k)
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
        if not grave(j) and (j != 52 or segue):
            for k in (0, 3, 6):
                pl.drum(
                    "BDrumNewhit_v3_rr" + str(1 + (j + k) % 2) + "_Sum",
                    when_played(start + k * 0.5) + 0.002,
                    db - 6 - k * 0.32,
                    -0.18,
                    0.08,
                    0.21,
                    3.43,
                    0.21,
                )
        if j in (3, 6, 11, 14, 17, 21, 32, 34, 36, 39, 42, 48, 51):
            for k in range(4):
                pl.kettles(when_played(start + 2 + k * 0.5), fifth if k % 2 else low, db - 11.6 + k * 1.6, True)


def music():
    # Leave space for the attacks before July's last bar. Return the
    # same two-second handle used by the mixer and picture editor.
    mix = s.a.perform(
        -3,
        95 if segue else 93,
        [(823, melody), (827, motion), (829, strings), (831, pulse), (833, puzzle.play)],
        [t + puzzle.extra if t > 60 else t for t in positions],
        np.interp(arc, [0, 1], [0.79, 1.19]),
    )[sr:]
    mid = mix.mean(axis=1)
    side = mix[:, 0] - mid
    sub = signal.sosfiltfilt(signal.butter(2, 172, fs=sr, output="sos"), side)
    side = 0.95 * (side - 0.84 * sub)
    mix[:, 0], mix[:, 1] = mid + side, mid - side
    # The downbeat still has July's original bass and cymbal. Bring the
    # new desks forward as those instruments decay, through the first
    # phrase. The wheel recording stays at its original level.
    t = np.arange(5 * sr) / sr - 2
    level = np.interp(
        t,
        [-2, -1.81, -1.44, -1.05, -0.62, -0.35, 0.12, 0.78, 1.65, 2.62],
        [0, -1.8, -1.7, 0.38, 2.18, 2.08, 1.93, 1.2, 0.55, 0],
    )
    mix[: len(t)] *= (s.amp(level) * np.clip((t + 2) / 0.03, 0, 1))[:, None]
    level, _, peak = o.meter(
        ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"], mix[:95 * sr].astype("<f4").tobytes()
    )
    print("Orchestra", level, "LUFS", peak, "dBTP")
    return mix * s.amp(-18.63 - level)
