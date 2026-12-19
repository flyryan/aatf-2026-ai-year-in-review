"""Orchestrate the July lead sheet. Lengths use quarter notes unless specified."""

import re
import runpy
import warnings
from functools import lru_cache
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

pl = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-arrangement.py"))))
parts, s = pl.parts, pl.score
o = s.o
sr, beat, bar = s.sr, s.beat, s.bar
recordings = parts.dst / "samples"
sheet = s.ROOT / "art/july/July.abc"
rng = np.random.default_rng(1226061)
amp = s.amp
names = {
    "Dadd9": (38, 50, 57, 62, 64, 66, 69),
    "D": (38, 50, 57, 62, 64, 66, 69),
    "Gmaj7/D": (38, 50, 55, 59, 62, 67, 71),
    "Gmaj7": (31, 50, 55, 59, 62, 67, 71),
    "A": (33, 45, 52, 57, 61, 64, 69),
    "Asus4": (33, 45, 52, 57, 62, 64, 69),
    "Em7": (40, 47, 52, 55, 62, 64, 71),
    "Em9": (40, 47, 52, 55, 62, 66, 71),
    "Bm7": (35, 47, 54, 59, 62, 66, 69),
    "Bm": (35, 47, 54, 59, 62, 66, 71),
    "D/F#": (30, 50, 57, 62, 64, 66, 69),
}


def read_sheet(sheet=sheet, bpm=132, bars=44):
    # Instrumental bars start with a quoted chord symbol. Ignore vocal rests.
    score = sheet.read_text(encoding="utf-8")
    assert "L:1/8\n" in score and "K:D\n" in score and f"Q:1/4={bpm}\n" in score
    melody = []
    chords = []
    sustain = False
    for chord, phrase in re.findall(
        r'"([^"]+)"([^|]+)\|', "\n".join(line for line in score.splitlines() if line.startswith('"'))
    ):
        pos = len(chords) * 4
        chords.append(chord)
        for name, reg, length, tie in re.findall(r"([a-gA-Gz])([,']?)(\d*)(-?)", phrase):
            length = int(length or "1") / 2
            if name != "z":
                note = (61, 62, 64, 66, 67, 69, 71)["CDEFGAB".index(name.upper())] + 12 * (
                    name.islower() + reg.count("'") - reg.count(",")
                )
                if sustain:
                    assert melody[-1][1] == note
                    melody[-1][2] += length
                else:
                    melody.append([pos, note, length])
            sustain = bool(tie)
            pos += length
        assert pos == len(chords) * 4
    assert len(chords) == bars and not sustain
    return chords, melody


chords, melody = read_sheet()
# Key names on the piano and harp use middle C = C4, the other libraries C3.
library = {
    "piano-soft": ("Keys/Upright Nr1", "pp", -0.12),
    "piano": ("Keys/Upright Nr1", "mf", -0.12),
    "harp": ("Strings/Harp", "", 0.29),
    "bells": ("Percussion/Glock", "", 0.19),
    "marimba": ("Percussion/Marimba", "", -0.28),
    "plucked-violins": ("Strings/Violin Section/Pizz", "", -0.42),
    "short-violins": ("Strings/Violin Section/Spic", "", -0.49),
    "short-violas": ("Strings/Viola Section/spic", "", -0.05),
    "short-cellos": ("Strings/Cello Section/spic", "", 0.26),
    "violins-soft": ("Strings/Violin Section/susVib", "v1", -0.37),
    "violins": ("Strings/Violin Section/susVib", "v2", -0.38),
    "violas-soft": ("Strings/Viola Section/susvib", "v1", -0.06),
    "violas": ("Strings/Viola Section/susvib", "v2", -0.08),
    "cellos-soft": ("Strings/Cello Section/susvib", "v1", 0.24),
    "cellos": ("Strings/Cello Section/susvib", "v3", 0.26),
    "contrabass-soft": ("Strings/Solo Contrabass/SusNV", "v1", 0.16),
    "contrabass": ("Strings/Solo Contrabass/SusNV", "v3", 0.12),
    "flute": ("Woodwinds/Flute/susvib", "", 0.20),
    "horn": ("Brass/F Horn/sus", "v2", -0.20),
}
banks = {}
for ident, (path, dynamic, pan) in library.items():
    sets = banks[ident] = {}
    for f in sorted((recordings / path).glob("*.wav")):
        if dynamic and "_" + dynamic + "_" not in f.stem + "_":
            continue
        m = re.search(r"_([A-G])(#?)(\d)(?:_|$)", f.stem)
        if m:
            key = (
                "C D EF G A B".index(m[1])
                + int(bool(m[2]))
                + (int(m[3]) + (1 if ident in ("piano-soft", "piano", "harp") else 2)) * 12
            )
            sets.setdefault(key, []).append(f)
    if not sets:
        raise FileNotFoundError(f"Missing {ident}. Run python3 tools/july-samples.py first.")


@lru_cache(maxsize=200)
def source(path):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", wavfile.WavFileWarning)
        rate, x = wavfile.read(path)
    if x.ndim == 1:
        x = np.column_stack((x, x))
    x = x.astype("f8")
    if rate != sr:
        x = signal.resample_poly(x, sr, rate, axis=0)
    x = signal.sosfilt(signal.butter(2, 31, fs=sr, btype="highpass", output="sos"), x, axis=0)
    mag = ndimage.uniform_filter1d((x * x).mean(axis=1), round(sr * 0.031))
    ref = mag.max()
    lead = max(0, np.argmax(mag > 0.006 * ref) - round(sr * 0.009))
    centre = max(0, np.argmax(mag > 0.13 * ref) - lead)
    return x[lead:] / np.sqrt(ref), centre


class PuzzleBar:
    """Add a short answer to the tune, then rejoin the score on the old tempo.

    The downbeat after the puzzle has to land exactly on a frame. Share
    the fractional beat over this phrase when scheduling the players so
    their recordings, pitch, attack and reverb all stay at native speed.
    """

    def __init__(self, beat, start, bar, end, notes, extra):
        self.beat, self.start, self.bar = beat, start, bar
        self.notes, self.extra = notes, extra
        self.pulses = end - start + len(notes)
        self.interval = ((end - start) * beat + extra) / self.pulses

    def time(self, pulse):
        if pulse <= self.start:
            return pulse * self.beat
        if pulse >= self.start + self.pulses:
            return (pulse - len(self.notes)) * self.beat + self.extra
        return self.start * self.beat + (pulse - self.start) * self.interval

    def __call__(self, pulse):
        # Keep the small anticipations of the bows with their downbeat.
        return self.time(pulse + (len(self.notes) if pulse >= self.bar - 0.16 else 0))

    def play(self):
        # Sustain the D while the upper strings answer the melody. The
        # sixteenths continue beneath the still board and its first tap.
        length = len(self.notes)
        def note(name, offset, key, level, span, **kwargs):
            voice(name, self.bar + offset, key, level, span,
                  beat=self.interval, clock=self.time, **kwargs)

        for name, key, gain in [
            ("contrabass", 38, -26.9), ("cellos", 50, -26.3), ("cellos-soft", 57, -29.4),
            ("violas", 62, -29.7), ("horn", 50, -30.8), ("violins-soft", 66, -30.1),
        ]:
            note(name, 0, key, gain, length, attack=0.21, tail=0.43, room=0.79, shape=2.5)
        for i, key in enumerate(self.notes):
            note("violins", i, key, -25.1 + 0.47 * i, 1.16, tail=0.29, shape=0.89)
            note("piano", i, key, -24.9 + i * 0.38, 1.41, room=0.71)
            if i % 2 == 0:
                t = self.time(self.bar + i)
                pl.drum("BDrumNewhit_v6_rr1_Sum", t, -24.8 - i, 0.04, 0.47, 0.6, -2.78, 0.49)
                pl.kettles(t, 38 if not i else 57, -29.2 - i, i > 0)
        for k in range(2 * length):
            t = k * 0.5
            key = (62, 57, 64, 66, 57, 64, 62, 57)[k]
            g = -29.7 + (1.3 if k % 3 == 0 else 0)
            note("harp", t, key, g, 0.65, tail=0.28)
            note("short-cellos", t, key - 12, g - 0.9, 0.42, tail=0.14)
            note("short-violins", t + 0.25, key + 12, g - 4.2, 0.31, tail=0.1, pan=0.26)
            note("harp", t + 0.25, key + 12, g - 5.83, 0.44)


# One bar of D before the E minor chorus. The flight still starts on
# the original beat and August receives the original final chord.
puzzle = PuzzleBar(beat, 152, 156, 168, (74, 76, 78, 81), 2)


def voice(k, t, n, g, d=1, tail=None, room=0.58, pan=None, attack=None, shape=0, *, beat=beat, clock=puzzle):
    """Place a recorded note. The inputs are instrument, beat, MIDI note,
    level in dB, duration in beats. Attack and tail are in seconds.
    Align the string attacks ahead of the beat so the bow speaks on time.
    """
    bank = banks[k]
    nearest = min(bank, key=lambda key: abs(key - n))
    file = rng.choice(bank[nearest])
    slow = k.startswith(("violins", "violas", "cellos", "contrabass", "flute", "horn"))
    pitch = n - nearest + rng.normal(0, 0.013 if slow else 0.007)
    samples, off = source(file)
    rate = 2 ** (pitch / 12)
    offset = min((off / sr + 0.016 if slow else off / sr), 0.14 if slow else 0.043)
    at = clock(t) - offset + rng.normal(0, 0.0085 if slow else 0.0033)
    if pan is None:
        pan = library[k][2] + rng.uniform(-0.036, 0.036)
    if attack is None:
        attack = min(0.08, d * beat * 0.16) if slow else 0.0025
    if tail is None:
        tail = (
            0.32 if slow else (0.46 if k in ("piano-soft", "piano", "harp", "bells", "marimba") else 0.105)
        )
    length = min(round(sr * (d * beat + tail + offset)), int((len(samples) - 2) / rate))
    ix = np.arange(length) * rate
    j = ix.astype(int)
    v = ix - j
    x = samples[j] * (1 - v[:, None]) + samples[j + 1] * v[:, None]
    secs = np.arange(len(x)) / sr
    env = s.fade(secs, attack, min(tail, len(x) / sr * 0.5))
    if shape:
        env *= amp(shape * (s.smooth(secs * sr / length) - 0.5))
    if slow:
        env *= 0.876 + 0.124 * np.sin(np.pi * secs * sr / length)
    x *= env[:, None] * amp(g - 4 + rng.uniform(-0.42, 0.42))
    x *= np.sqrt([1 - pan, 1 + pan])
    start = round((at + 2) * sr)
    end = min(o.FRAMES, start + len(x))
    if start >= end:
        return
    o.mix[start:end] += x[: end - start]
    o.room[start:end] += x[: end - start] * 0.18
    o.hall[start:end] += x[: end - start] * room * 0.82


def phrase(t):
    # One curve over the entire chapter. Retreat under the incident and letter.
    return float(
        np.interp(
            t / 4,
            [0, 2, 4, 7, 12, 14, 15, 16.5, 19, 21, 24, 28, 30, 31, 32, 34, 35, 37, 41, 43, 44],
            [
                0.14,
                0.24,
                0.31,
                0.4,
                0.59,
                0.64,
                0.25,
                0.18,
                0.23,
                0.35,
                0.7,
                0.78,
                0.81,
                0.4,
                0.34,
                0.4,
                0.63,
                0.81,
                1,
                1,
                1,
            ],
        )
    )


def theme():
    for i, (t, n, d) in enumerate(melody):
        j = int(t // 4)
        power = phrase(t)
        base = (
            -25.1
            + power * 2.45
            + np.interp(t, [0, 12, 32], [2.8, 1.0, 0])
            + (1.05 if t % 4 == 0 else -0.23)
        )
        duration = d + 0.47
        high = n > 77
        y = n - (12 if high else 0)
        dark = 15 <= j < 20 or 31 <= j < 34
        if dark:
            voice("piano-soft", t, n, base - 3.5, d + 0.46, room=0.68)
            voice("cellos-soft", t, n - 12, base - 6.3, d, tail=0.33, room=0.74, shape=3)
            continue
        # Expose the five keys at exactly the register the desk established.
        voice("piano-soft" if power < 0.57 else "piano", t, n, base - 1.1, duration, room=0.64)
        if j < 15 or d >= 1.5:
            voice("harp", t + 0.016, y, base - 2.43, d + 0.51, room=0.74)
        if j in (0, 1, 5, 9, 10, 12, 14, 24, 25, 28, 35, 36, 37, 38, 40, 43) and d >= 1.4:
            voice(
                "bells",
                t + 0.024,
                n + 12 if n < 79 else n,
                -43.8 + power * 2.91,
                2.17,
                tail=0.73,
                room=0.92,
            )
        if (5 <= j < 15 or 20 <= j <= 30 or j >= 34) and d > 0.65:
            under = n - (12 if j >= 24 and n >= 72 else 0)
            voice(
                "violins-soft" if j < 23 else "violins",
                t - 0.019,
                under,
                base - 4.4,
                d * 0.93,
                tail=0.26,
                shape=2,
            )
        if j >= 9 and d >= 0.99 and j != 19:
            voice("flute", t, n + 12 if n < 68 else n, base - 9.45, d * 0.88, 0.24, room=0.78, shape=1.8)
        if j >= 24 and d > 1.4:
            q = n
            while q > 64:
                q -= 12
            voice("horn", t - 0.035, q, base - 9.14, d * 0.98, tail=0.33, room=0.75, shape=3)
        if j in (25, 35, 37, 39, 40, 41, 42, 43) and n > 75:
            voice("violins-soft", t + 0.033, n, base - 8.38, d * 0.965, tail=0.31, shape=2.8)


def ostinato():
    # A rolling eighth note figure shared by the harp, marimba and strings.
    for j, symbol in enumerate(chords):
        start = j * 4
        _bass, low, mid, a, b, c, d = names[symbol]
        if j == 43:
            break
        dark = 15 <= j < 20 or 31 <= j < 34
        notes = (a, mid, b, c, mid, b, a, mid)
        for k, n in enumerate(notes):
            t = start + k * 0.5
            power = phrase(t)
            emphasis = (0.5, -1.91, -1.05, 0.47, -1.7, -1.35, 0.13, -1.61)[k]
            db = -32.3 + power * 6.16 + emphasis
            if j == 0 and k < 2:
                continue
            if dark:
                voice("piano-soft", t, n - 12, db - 3, 0.7, room=0.39)
                if k % 2 == 0:
                    voice("short-cellos", t, low if k == 0 else mid - 12, db - 3.4, 0.51)
                continue
            if j >= 2 and k in (1, 4, 7):
                voice("marimba", t, n + 12, db - 5.6, 0.44, 0.21, room=0.59)
            voice("harp", t, n, db + 0.78, 0.64, tail=0.27, room=0.37)
            if (j < 12 or j >= 34) and k in (0, 3, 6):
                voice("marimba", t, n - 12, db - 0.89, 0.61, tail=0.13, room=0.43)
            if j >= 2 and k % 2 == 1:
                voice("plucked-violins", t, max(55, n), db + 0.5, 0.53, room=0.39)
            if j >= 4:
                voice(
                    "short-cellos",
                    t,
                    (low, mid - 12, low, a - 12, low, mid - 12, a - 12, mid - 12)[k],
                    db - 0.75,
                    0.34,
                    0.074,
                    room=0.26,
                )
            if j >= 6:
                voice("short-violas", t + 0.018, n, db - 3.57, 0.31, tail=0.075, room=0.41)
            if (j in range(10, 15) or j >= 22) and k in (0, 3, 6):
                voice("short-violins", t, c if k != 3 else d, db - 4.31, 0.33)
            if 24 <= j < 31 or j >= 35:
                # Each player stays on eighths while the desks interlace.
                q = (d, c, d, b, d, c, d, b)[k]
                if j >= 37 or k % 2:
                    voice("short-violins", t + 0.25, q, db - 5.6, 0.29, 0.09, room=0.48)
                    voice("harp", t + 0.253, q + 12, db - 7.11, 0.55, room=0.58)
        if j in (3, 7, 11, 21, 23, 27, 34, 36, 38, 40, 42):
            for k, n in enumerate((low, mid, a, b, c, d)):
                voice("harp", start + 2.50 + k * 0.25, n, -32.3 + k * 0.59, 0.97, room=0.84)


def strings():
    # Line lengths overlap the bar lines, with the bow accents delayed from the keys.
    for j, symbol in enumerate(chords):
        t = j * 4
        bass, low, mid, a, _b, c, d = names[symbol]
        dark = 15 <= j < 20 or 31 <= j < 34
        power = phrase(t)
        db = -34.1 + 5.67 * power
        width = 4.02 if j != 43 else 3.2
        change = phrase(t + 4) - power
        if j == 0:
            for k, n in enumerate((50, 57, 62, 64)):
                voice("harp", -2.4 + k * 0.51, n, -36 + k, 0.99, tail=1.13, room=0.9)
            s.u.ribbon(-1.25, 69, -35.2, 1.92, -0.23)
        voice(
            "contrabass-soft" if power < 0.65 else "contrabass",
            t - 0.13,
            bass,
            db + 0.67,
            width,
            tail=0.59,
            attack=0.204,
            room=0.39,
            shape=change * 10,
        )
        voice("piano-soft", t, bass, db + 1.15, 3.2, room=0.51)
        if j > 0:
            voice(
                "cellos-soft", t + 0.037, mid, db - 1.52, width, tail=0.42, attack=0.22, shape=change * 11
            )
        if j >= 2:
            voice("violas-soft", t - 0.1, a, db - 2, width, tail=0.42, attack=0.29, shape=change * 10)
        if j >= 4 and not dark:
            voice(
                "violins-soft",
                t - 0.09,
                c,
                db - 3,
                width,
                tail=0.32,
                attack=0.19,
                room=0.86,
                shape=change * 10,
            )
        if j >= 8 and not dark:
            voice(
                "violas", t + 0.13, d, db - 5.7, width - 0.12, tail=0.36, attack=0.41, room=0.83, shape=2.31
            )
            if j >= 23:
                voice(
                    "horn",
                    t + 0.095,
                    low,
                    db - 3.55,
                    width,
                    tail=0.52,
                    attack=0.36,
                    room=0.91,
                    shape=change * 6,
                )
        if j >= 35:
            voice(
                "violins",
                t + 0.24,
                a + 12,
                db - 4.3,
                width - 0.26,
                tail=0.47,
                attack=0.51,
                room=0.72,
                shape=2.1,
            )
            voice(
                "cellos",
                t - 0.02,
                low,
                db - 3.9,
                width,
                tail=0.58,
                attack=0.33,
                room=0.55,
                shape=change * 7,
            )
        if j >= 39:
            voice(
                "violins-soft",
                t + 0.09,
                d + 12,
                db - 6.85,
                width,
                tail=0.44,
                attack=0.27,
                room=0.81,
                shape=change * 6,
            )
        if j == 43:
            for k, n in enumerate((38, 50, 57, 62, 66, 69, 74, 76, 81, 86)):
                voice(
                    "harp" if n > 48 else "piano",
                    t - 0.04 + k * 0.065,
                    n,
                    -29.7 - k * 0.7,
                    2.7,
                    tail=0.51,
                    room=0.75,
                )


def pulse():
    # The low drums follow the cellos. No backbeat.
    for j, symbol in enumerate(chords):
        bass, low, mid, _a, _b, _c, _d = names[symbol]
        start = j * 4
        power = phrase(start)
        main = -30.2 + power * 6.86
        if j < 2:
            continue
        dark = 15 <= j < 20 or 31 <= j < 34
        if j in (4, 8, 12, 24, 28, 35, 39, 43):
            path = recordings / "Percussion" / "cymbal-crash1_mp_rr1.wav"
            pl.play(path, puzzle(start) - 0.009, main - 10.6, -0.27, 1.18, 1.57, -0.9, 0.004, 0.76)
        for off, db in [(0, main), (2, main - 3.06), (3.5, main - 6.8)]:
            if off and (dark or j == 43 or j < 4):
                continue
            if off == 3.5 and (j % 2 == 0 or power < 0.5):
                continue
            v = 4 if power < 0.46 else 6
            when = start + off
            pl.drum(
                f"BDrumNewhit_v{v}_rr{1 + (j + int(off > 0)) % 2}_Sum",
                puzzle(when),
                db,
                0.03,
                0.49,
                0.62,
                -2.7,
                0.49,
            )
            if off == 0 or j > 34:
                pl.kettles(puzzle(when), bass if off == 0 else mid, db - 4.9, off != 0)
        if not dark and j >= 4 and j != 43:
            for k in (0, 3, 6):
                pl.drum(
                    "BDrumNewhit_v3_rr" + str(1 + (j + k) % 2) + "_Sum",
                    puzzle(start + k * 0.5) + 0.002,
                    main - 6.0 - k * 0.32,
                    -0.18,
                    0.08,
                    0.21,
                    3.43,
                    0.21,
                )
        if j in (7, 11, 14, 23, 27, 34, 38, 42):
            for k in range(4):
                pl.kettles(
                    puzzle(start + 2 + k * 0.5), mid if k % 2 == 0 else low, main - 10.55 + k * 1.44, True
                )


def performance():
    """Share the room and reverberation with the earlier chapters."""
    music = s.a.perform(
        -2,
        s.DURATION,
        [(991, theme), (992, ostinato), (993, strings), (994, pulse), (995, puzzle.play)],
        [-2, 0, 13, 27, 28, 36, 44, 55, 58, 63, 68, 77, s.DURATION],
        [0.93, 1.0, 1.09, 1.14, 0.87, 0.92, 1.08, 1.16, 0.92, 1.0, 1.1, 1.19, 1.12],
    )
    # Centre the low strings and drums so the pulse holds up on a single
    # phone speaker. Keep the upper desks wide and the mono sum intact.
    mid = music.mean(axis=1)
    side = music[:, 0] - mid
    bass = signal.sosfiltfilt(signal.butter(2, 170, fs=sr, output="sos"), side)
    side = 0.96 * (side - 0.84 * bass)
    music[:, 0], music[:, 1] = mid + side, mid - side
    level, _, peak = o.meter(
        ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"], music.astype("<f4").tobytes()
    )
    print(f"Orchestra {level} LUFS, {peak} dBTP")
    return music * amp(-18.75 - level)
