# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Tomorrow. An orchestral cue with a nine-bar extension at the interview.

Run july-samples.py and riemann-samples.py first. Times at the podium are
in bars, player instructions within a bar are in quarter notes. The render
is one uninterrupted performance with pre-roll and an isolated music stem.
"""
from functools import lru_cache, partial
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
from zipfile import ZipFile
import json
import re
import runpy
import warnings

import numpy as np
from scipy import ndimage, signal
from scipy.interpolate import PchipInterpolator
from scipy.io import wavfile

july = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-mix.py"))))
orch, fx = july.orchestra, july.foley
s, pl, sr = orch.s, orch.pl, orch.sr
o, amp = s.o, s.amp
out = s.ROOT / "working/riemann"
samples, stems = out / "samples", out / "mix"
art = s.ROOT / "art/riemann"
edit = json.loads((art / "edit.json").read_text())
duration, cuts = edit["duration"], edit["cuts"]
insert = edit["leadIn"]
hold = edit["hold"]["duration"]
# The interview and the longer paper dissolve precede the downbeat at the spark.
cues = {key: value - (hold + insert if value >= cuts["spark"] else 0)
        for key, value in cuts.items()}
bars, melody = orch.read_sheet(art / "Tomorrow.abc", 138, 79)
play = partial(orch.voice, beat=1, clock=lambda seconds: seconds)
rng = np.random.default_rng(20261120)

# A conductor can lean on a late downbeat and still keep the attacks of the
# real players. Change the time between notes, never the speed of the audio.
marks = {
    0: 0, 3: cues["sill"], 5.5: cues["clock"], 8: 13.08, 10: 15.923, 11: cues["spark"],
    14: cues["crossing"], 19: 43, 24: cues["duet"], 28: cues["dance"],
    32: cues["question"], 35: cues["saha"], 38: cues["loom"], 43: cues["replay"],
    47: cues["certified"], 51: 96.36, 52: cues["theorem"], 53: 99.79, 56: 105.7,
    59: 105.7 + 24 * .284, 64: cues["earthquake"], 66: 123.75,
    69: 128.32, 70.75: 130.93, 72: 132.76, 75: 137.61, 78: 142.66, 79: 144.37,
}
# Keep the numbered bars of Tomorrow. Put the interview and the long
# hold on the film clock before playing, so the bows share one room.
stations = list(marks)
clock = [t + (insert + hold if bar >= 11 else 0) for bar, t in marks.items()]


def at(bar, beats=0):
    return float(np.interp(bar + beats / 4, stations, clock))


def span(bar, beats=4, offset=0):
    return at(bar, beats + offset) - at(bar, offset)


def key(bar):
    return 2 if bar >= 66 else 0


# Bass, two cello desks, two violas and two violins. The left hand stays
# mostly in fifths so there is room in the middle for the counterpoint.
voicings = {
    "D/A":     (33, 45, 50, 57, 62, 66, 69),
    "D5":      (38, 50, 57, 62, 69, 74, 81),
    "Dadd9":   (38, 50, 57, 62, 64, 66, 69),
    "D/F#":    (30, 42, 50, 57, 62, 66, 69),
    "Gmaj7/D": (38, 50, 55, 59, 62, 67, 71),
    "Gmaj7":   (31, 43, 50, 59, 62, 67, 71),
    "G/A":     (33, 45, 55, 59, 62, 67, 71),
    "Asus4":   (33, 45, 52, 57, 62, 64, 69),
    "A7sus":   (33, 45, 52, 55, 62, 64, 69),
    "A":       (33, 45, 52, 57, 61, 64, 69),
    "A/C#":    (37, 49, 52, 57, 61, 64, 69),
    "Em7":     (40, 47, 52, 55, 59, 62, 67),
    "Em9":     (40, 47, 52, 55, 62, 66, 71),
    "Bm7":     (35, 47, 54, 59, 62, 66, 69),
    "Bm9":     (35, 47, 54, 59, 62, 66, 73),
    "B7":      (35, 47, 54, 57, 63, 66, 71),
}


def chord(bar):
    return tuple(note + key(bar) for note in voicings[bars[bar]])


def energy(bar):
    return float(np.interp(bar, [
        0, 3, 5, 8, 9.8, 11, 13, 14, 17, 19, 22, 24, 28, 31, 32, 34, 35, 37, 38,
        40, 43, 46, 48, 50, 51, 52, 53, 55, 56, 58, 61, 63, 64, 65, 66, 69, 72, 75, 78,
    ], [
        .44, .54, .53, .77, .94, .03, .32, .92, .76, .54, .64, .55, .69, .78, .34,
        .18, .27, .08, .22, .36, .61, .79, .87, .99, .46, .95, 1.07, .88, .42,
        .56, .76, .87, .59, .53, 1, 1.01, .93, .95, 1.04,
    ]))


# These seats extend the July sample library. The VSCO organ stops use a
# sequence number instead of scientific pitch. 01 is C3 on the open manual
# and C2 on the pedal. Both are sampled a minor third apart.
sections = {
    "oboe": ("Woodwinds/Oboe/Vib", -.157),
    "clarinet": ("Woodwinds/Clarinet/susLong", .148),
    "trombone": ("Brass/Tenor Trombone/sus", .253),
    "tuba": ("Brass/Tuba/sus", .085),
    "pedal": ("Keys/Organ/Loud/Rode_Pedal_", .028),
    "manual": ("Keys/Organ/Loud/Rode_Man3Open_", -.025),
}


def seats():
    for name, (path, pan) in sections.items():
        bank = orch.banks[name] = {}
        orch.library[name] = (path, "", pan)
        for wav in sorted(samples.glob(path + ("*.wav" if path.endswith("_") else "/*.wav"))):
            if path.endswith("_"):
                note = (35 if name == "pedal" else 47) + int(wav.stem.split("_")[-1])
            else:
                m = re.search(r"_([A-G])(#?)(\d)_", wav.stem)
                note = "C D EF G A B".index(m[1]) + len(m[2]) + 12 * (int(m[3]) + 2)
            bank.setdefault(note, []).append(wav)
        if not bank:
            raise FileNotFoundError("Run tools/riemann-samples.py first.")


def wind(name, t, n, g, d, pan=None, shape=0, room=.76):
    play(name, t - .035, n, g, d + .022, attack=min(.12, d * .27),
         tail=min(.35, d * .49), room=room, pan=pan, shape=shape)


@lru_cache(None)
def choir_parts(part):
    archive = ZipFile(samples / (part + ".zip"))
    entries = {}
    for name in archive.namelist():
        match = re.fullmatch(r"samples/./._(ah|oh|ee|eh|oo)_(p|mf|f)_([A-G])(s?)(\d)\.wav", name)
        if match:
            n = "C D EF G A B".index(match[3]) + len(match[4]) + 12 * (1 + int(match[5]))
            entries.setdefault((match[1], match[2]), {})[n] = name
    return archive, entries


@lru_cache(30)
def voices(part, vowel, layer, n):
    archive, entries = choir_parts(part)
    bank = entries[vowel, layer]
    take = min(bank, key=lambda k: abs(k - n))
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", wavfile.WavFileWarning)
        rate, wave = wavfile.read(BytesIO(archive.read(bank[take])))
    pcm = signal.resample_poly(wave.astype("f"), sr, rate, axis=0)
    # The ensemble has a staggered onset. Move most of the collective intake
    # before the beat. Shorten it for a legato change on the same breath.
    volume = ndimage.uniform_filter1d((pcm ** 2).mean(axis=1), int(sr * .059))
    ref = np.sqrt(np.percentile(volume, 95))
    start = int(np.argmax(volume > ref ** 2 * .16))
    return pcm / ref, start, take


def sing(part, t, n, g, d, vowel="ah", layer="mf", swell=2, tied=False):
    voice, attack, note = voices(part, vowel, layer, n)
    rate = 2 ** ((n - note + rng.normal(0, .014)) / 12)
    lead = .155 if tied else .338
    cut = max(0, attack + round(sr * (.57 if tied else .024) - lead * rate * sr))
    size = min(int((len(voice) - cut - 2) / rate), round((d + lead + .45) * sr))
    ix = cut + np.arange(size) * rate
    j = ix.astype(int)
    frac = (ix - j)[:, None]
    pcm = voice[j] + (voice[j + 1] - voice[j]) * frac
    env = s.fade(np.arange(size) / sr, .195 if tied else .245, min(.56, d * .54))
    env *= amp(g - 3.94 + swell * (s.smooth(np.arange(size) / size) - .5))
    start = round((t + 2 - lead + rng.normal(0, .016)) * sr)
    end = min(o.FRAMES, start + size)
    pan = dict(S=-.296, A=-.156, T=.224, B=.19)[part]
    y = pcm[:end-start] * env[:end-start, None] * np.sqrt([1 - pan, 1 + pan])
    o.mix[start:end] += y
    o.room[start:end] += .08 * y
    o.hall[start:end] += 1.12 * y


def chorus():
    # No singers under the tweet, the news or the reactions. The first
    # vowel belongs to the signature of the independent checkers.
    # Position, beats, bass, tenor, alto, soprano. A missing part rests.
    def voices_at(bar, beats, notes, gain, vowel, volume, slope, linked=""):
        for desk, note, trim in zip("BTAS", notes, (-.3, -.7, -1, -1.4)):
            if note:
                sing(desk, at(bar), note, gain + trim, span(bar, beats), vowel,
                     volume, slope, desk in linked)

    voices_at(52, 4, (50, 57, 66, None), -28.2, "oh", "mf", 4)
    voices_at(52.28, 6.8, (None, None, None, 74), -27.2, "ah", "f", 3.3)
    voices_at(53, 4, (50, 59, 67, None), -27.8, "ah", "f", 1.8, "BTA")
    voices_at(54, 4, (47, 54, 62, 78), -29.1, "ah", "mf", -1.7, "S")
    voices_at(55, 3.8, (45, 57, 64, 73), -31.6, "oh", "mf", -6.2, "BT")
    # The voices return high over the city in E, with the last suspension
    # clearing at the very top of the central spire.
    voices_at(66, 4, (52, 59, 68, 76), -29.8, "ah", "f", 2.1)
    voices_at(67, 4, (51, 59, 66, 75), -30.4, "ah", "mf", -.8, "TA")
    voices_at(68, 4, (49, 56, 64, 76), -30.3, "oh", "mf", 1.7, "BS")
    voices_at(69, 4, (45, 57, 64, 73), -30.8, "ah", "mf", 1.4)
    voices_at(70, 4, (44, 56, 64, 71), -31.5, "oh", "mf", -1.2, "STA")
    voices_at(71, 4, (47, 59, 63, 71), -31.8, "oh", "mf", -2.3, "S")
    voices_at(72, 4, (None, 57, 64, 73), -32, "oo", "mf", 2.2)
    voices_at(73, 4, (None, 56, 64, 71), -31.6, "oo", "mf", 3, "STA")
    voices_at(74, 4, (47, 57, 64, 76), -29.4, "oh", "mf", 3.4)
    voices_at(75, 8, (52, 59, None, 76), -27.8, "ah", "f", 1.7)
    voices_at(75, 4, (None, None, 68, None), -28.2, "ah", "f", 2)
    voices_at(76, 4, (None, None, 69, None), -28.5, "ah", "f", -.4, "A")
    voices_at(77, 4, (47, 59, 66, 76), -28.6, "oh", "f", 3)
    voices_at(78, 3.7, (52, 59, 68, 76), -27.7, "ah", "f", -2)


# Coaster to observatory, one half note per bow. The piano keeps the
# original eighth notes in Tomorrow.abc underneath this rising line.
opening_bows = {6: (64, 67), 7: (66, 69), 8: (71, 74), 9: (73, 69)}


def theme():
    """Pass the line from strings to horns, two woodwinds, then the whole stage."""
    for pos, written, length in melody:
        bar = int(pos // 4)
        t = at(pos / 4)
        d = span(pos / 4, length)
        n = written + key(bar)
        level = -25.1 + 3.17 * energy(pos / 4) + (.64 if pos % 4 == 0 else -.28)
        if bar < 6:
            play("piano", t, n, level - .13, d + .184, room=.56)
            play("violas" if n > 55 else "cellos", t - .023, n, level - 3.67,
                 d, tail=.22, shape=2.73, room=.67)
            if bar in (1, 3):
                play("violins", t + .014, n + 12, level - 5.7 + bar * .24,
                     d, tail=.2, shape=2.23)
        elif bar in opening_bows:
            # Clear the pedal between passing notes, especially C#–B–A
            # before the interview. The long bows carry across the turns.
            play("piano", t, n, level - (4.2 if length < 1 else 1.4), d * .91,
                 tail=min(.23, d * .74), room=.43)
            if pos % 2 == 0:
                pitch = opening_bows[bar][int(pos % 4 / 2)]
                bow = span(pos / 4, 2)
                play("violas", t - .028, pitch, level - 3.64, bow * .96, tail=.168, shape=2.12, room=.57)
                play("violins", t - .019, pitch + 12, level - 3.22, bow * .98, tail=.15, shape=2.72, room=.69)
                wind("clarinet", t, pitch, level - 10.2, bow * .88)
            else:
                play("violas-soft", t - .018, n, level - 17.1, d * .83, tail=.096, room=.38)
                play("violins-soft", t - .015, n + 12, level - 20.7, d * .8, tail=.107, room=.41)
        elif bar < 14:
            if bar == 11:
                # A single harmonic, sourced from the lit superscript.
                play("piano-soft", t + .049, n, -27.5, 3.26, tail=.9, room=.99)
                play("harp", t + .066, n + 12, -34.7, 2.71, tail=.54, room=1.04)
                play("violins-soft", t + .11, n, -32.34, d, attack=.76,
                     tail=.69, shape=7.4, room=.86)
            else:
                play("cellos-soft", t, n - 12, level - 3.9, d, tail=.24, shape=3.8, room=.86)
                play("piano-soft", t + .03, n, level - 5.9, d + .153, room=.81)
        elif bar < 19:
            # Large, unhurried shapes over the fast figure in the violas.
            play("violins", t - .035, n, level - .5, d + .06, tail=.245,
                 attack=min(.164, d * .2), room=.87, shape=1.9)
            play("violas", t + .014, n - 12, level - 3.36, d + .05, tail=.28, shape=2.45)
            wind("horn", t, n - 12, level - 2.07, d, shape=1.48)
            if length >= .94:
                pl.play_note("trumpet", t - .003, n, level - 8.39, d, room=.92)
                play("flute", t + .042, n + 12, level - 10.34, d, room=.75)
            play("piano", t, n - 12, level - 3.57, d + .11, room=.63)
        elif bar < 24:
            play("cellos", t - .03, n - 12, level - 1.77, d, room=.71, shape=1.59)
            wind("clarinet", t, n, level - 2.17, d)
            play("piano-soft", t, n, level - 2.16, d + .2)
            if bar >= 21:
                play("violins-soft", t + .014, n, level - 4.8, d, tail=.23, room=.71)
        elif bar < 32:
            # The lead changes seat with the two birds. They answer one
            # another across the stage rather than moving with the camera.
            left = bar in (24, 26, 29, 30)
            wind("oboe" if left else "clarinet", t, n, level - 2.27,
                 .87 * d, pan=-.334 if left else .325)
            play("violins-soft", t - .024, n + (12 if n < 67 else 0), level - 3.13,
                 .91 * d, tail=.156, pan=.265 if left else -.289)
            play("harp" if left else "piano", t + .015, n, level - 2.16,
                 d + .14, tail=.35, room=.77)
            if length >= .95:
                play("flute", t + .023, n + 12, level - 7.46, d, tail=.185, room=.72)
        elif bar < 38:
            tone = n if n <= 69 else n - 12
            play("piano-soft", t + .023, n, level - 1.8, d + .39, room=.97)
            play("cellos-soft", t + .053, tone - 12, level - 6.6, d, shape=2.6, room=.92)
            if bar in (32, 33, 34):
                wind("clarinet", t, tone, level - 4.7, .92 * d, shape=2.8)
            if bar == 34:
                play("flute", t + .15, n + 12, level - 11.6, .89 * d, room=1.1, shape=-5.4)
        elif bar < 52:
            # A subject ascends through the string choir one desk at a time.
            # Add the octave above the subject when both checks have begun.
            celli = bar in (38, 39, 43, 45)
            primary = "cellos" if celli else "violas" if bar < 43 else "violins"
            play(primary, t - .028, n - (12 if celli else 0), level - 1.27,
                 d + .034, tail=min(.28, .68 * d), shape=2.4, room=.74)
            play("piano-soft" if bar < 41 else "piano", t, n, level - 2.7,
                 d + .277, room=.71)
            if bar >= 40:
                wind("clarinet" if bar < 43 else "horn", t,
                     n if bar < 43 else n - (12 if n < 78 else 24), level - 4.48, d, shape=1.83)
            if bar >= 43:
                play("violins" if celli else "violas", t - .006, n if celli else n - 12,
                     level - 3.71, d, tail=.25, shape=2.6, room=.84)
                play("flute", t + .04, n + (12 if n < 74 else 0), level - 7.87, d,
                     room=.84, tail=.27)
            if bar >= 47 and length >= .98:
                pl.play_note("trumpet", t, n if n < 78 else n - 12, level - 8.6, d, room=.94)
        elif bar in (56, 57, 58):
            # Space for the uneven notes from the prime lanterns.
            wind("oboe", t, n, level - 5.7, .945 * d, shape=1.9)
            play("violas-soft", t - .048, n, level - 3.5, d, room=.81, shape=2.7)
        else:
            high = n if n >= 69 else n + 12
            low = high - (24 if high >= 78 else 12)
            massive = bar <= 55 or bar >= 66
            play("violins", t - .044, high, level - 1.34, d + .01,
                 tail=.281, room=.72, shape=1.83)
            play("violas", t - .008, high - 12, level - 3.71, d + .041,
                 tail=.237, room=.68, shape=1.93)
            wind("horn", t, low, level - (1.9 if massive else 3.82), d, shape=1.52)
            play("piano", t + .005, high - 12, level - (5.01 if massive else 2.4),
                 d + .14, room=.71)
            if length >= .99:
                play("flute", t + .025, high + (12 if high < 79 else 0), level - 7.68,
                     d, room=.81, shape=2)
                if massive:
                    pl.play_note("trumpet", t, high if high < 78 else high-12,
                                 level - 6.67, d, room=.94)
                    wind("horn", t + .018, low, level - 5.51, d, pan=.156, shape=2)
            if length >= 1.48 and massive:
                play("cellos", t + .037, low - (12 if low > 58 else 0), level - 5.19,
                     d + .042, room=.79, shape=2.6)
            if bar in (52, 75, 78) and pos % 4 == 0:
                play("bells", t + .009, high + 12, level - 9.92, d, room=1.05)


def ground():
    for b in range(len(bars)):
        if b in (10, 11):
            continue
        bass, lo, hi, mid, third, upper, top = chord(b)
        p = energy(b)
        t, d = at(b), span(b)
        if b == 51:
            d = .448
        change = 1.55 + 5 * (energy(b + 1) - p)
        quiet = p < .58
        big = b in (14, 15, 16, 17, 18) or 46 <= b <= 50 or 52 <= b < 56 or b >= 66
        db = -34.2 + 6.06 * p + (2.1 if b in opening_bows else 0)
        if b == 12:
            play("cellos-soft", t, lo, db + .38, d, attack=.53, tail=.63, shape=6.45)
            continue
        play("contrabass-soft" if quiet else "contrabass", t - .072, bass, db + 1.94,
             d + .022, tail=.35, room=.41, attack=.14, shape=change)
        if b not in (13, 34, 35, 36, 37):
            play("piano-soft" if quiet else "piano", t, bass, db + 1.36, .91 * d,
                 tail=.446, room=.52)
        play("cellos-soft", t - .01, hi, db - .11, d + .029, attack=.18, tail=.406,
             room=.61, shape=change)
        play("violas-soft", t + .013, mid, db - .75, d + .04,
             attack=.192, tail=.39, room=.69, shape=change)
        if b in (34, 35, 36, 37):
            play("violins-soft", t + .06, top + 12, db - 2.1, d, attack=.34,
                 tail=.76, shape=-2.58, room=.96)
            continue
        if b > 1:
            play("violins-soft", t - .017, upper, db - (6.9 if b in opening_bows else 2.03), d + .012, attack=.172,
                 tail=.4, room=.75, shape=change)
        if p > .51:
            play("violas", t - .056, third, db - 2.4, d + .045, attack=.215, tail=.397,
                 room=.74, shape=change)
            play("cellos", t - .082, lo, db + .1, .994 * d, attack=.184, tail=.476,
                 room=.73, shape=change)
        if p > .65:
            play("violins-soft", t + .051, top + 12, db - (11.6 if b in opening_bows else 4.62), d, attack=.275,
                 tail=.43, room=.83, shape=change)
        if 24 <= b < 32:
            wind("clarinet" if b % 2 == 0 else "oboe", t, mid + 12, db - 3.11, .863 * d,
                 pan=.16 if b % 2 == 0 else -.21, shape=3.22)
        if big:
            wind("trombone", t, hi, db - 2.63, d - .023, shape=change)
            wind("tuba", t - .03, bass, db - 2, .958 * d, room=.63)
            wind("horn", t + .024, mid, db - 3.14, .985 * d, pan=.238, shape=2.84)
        if (52 <= b <= 55 or 66 <= b <= 69 or b >= 74):
            # An open 16-foot stop extends below the basses, the pipes enter
            # a little after the bows as the camera comes out of the glass.
            wind("pedal", t + .027, bass, db - 6.73, d, shape=1, room=1.15)
            wind("manual", t + .046, mid, db - 7.15, d, shape=1.6, room=1.15)
            wind("manual", t + .065, top, db - 9.23, d, shape=2.2, room=1.18)


def pulse():
    # In the pub, accents in groups of three, three and two. The space
    # between notes tightens, then the last bow stops with the lamps.
    for b in [*range(10), *range(14, 32), *range(38, 51), *range(52, 56), *range(59, 65), *range(66, 78)]:
        _, lo, hi, mid, third, upper, top = chord(b)
        p = energy(b)
        swing = -.008 if b % 2 == 0 else .007
        low = (lo, hi, lo, lo, hi, lo, hi, lo)
        middle = (mid, third, upper, mid, upper, third, mid, third)
        high = (hi, mid, third, upper, mid, third, upper, top)
        if b % 4 in (1, 2):
            high = (hi, third, mid, top, upper, third, mid, hi)
        running = b in (16, 17, 22, 23, 42, 45, 46, 48, 49, 50, 62, 63) or b >= 66
        for step in range(8):
            t = at(b, step / 2)
            dt = span(b, .5, step / 2)
            strong = step in (0, 3, 6)
            under = step in (0, 4)
            db = -32.91 + 5.92 * p + (.83 if strong else -2.39)
            if 24 <= b < 32:
                if step % 2 == 0:
                    play("short-cellos", t, low[step], db - (.12 if under else 3.25), dt * 1.22)
                if step % 2 or strong:
                    play("plucked-violins", t + .014, middle[step] + 12, db - 2.27,
                         dt * 1.13, pan=-.31 if b % 2 else .31, room=.82)
                continue
            if b in opening_bows:
                # One eighth-note rhythm across the section. Keep the
                # 3+3+2 accents in the cellos under the longer melody.
                pitch = (mid, third)[step % 2] + 12
                play("short-cellos", t + swing, low[step], db + 1.8, dt * .926, tail=.131, room=.62)
                play("short-violas", t - .007, middle[step], db - 6, dt * .87, tail=.127, room=.7)
                play("short-violins", t - .006, pitch, db - (9.2 if strong else 14.7),
                     dt * .80, pan=-.252, tail=.099, room=.59)
                if p > .76 and step in (0, 1, 3, 6, 7):
                    play("harp", t + .005, pitch, db - 10, dt * .93, tail=.18, room=.58)
                continue
            if b not in (19, 20, 38, 39, 52) or strong:
                play("short-cellos", t + swing, low[step], db, dt * .926,
                     tail=.131, room=.62)
            if b < 5 or b in (19, 20, 38, 39):
                play("harp", t + .006, high[step] + (12 if high[step] < 48 else 0),
                     db - .59, dt * 1.37, tail=.43, room=.6)
                if step in (1, 4, 7):
                    play("plucked-violins", t, high[step] + 12, db - 3.73, dt * .88)
                continue
            play("short-violas", t - .007, middle[step], db - 1.21, dt * .87,
                 tail=.127, room=.7)
            if running or step % 2:
                k = high[step] + 12
                play("short-violins", t + dt * .5, k if k >= 62 else k + 12,
                     db - 3.61, dt * .64, pan=-.252, tail=.104, room=.694)
                if p > .76 and step in (0, 1, 3, 6, 7):
                    play("harp", t + .005, middle[step] + 12, db - 3.01,
                         dt * 1.23, tail=.334, room=.78)
            if b >= 66 and step in (0, 1, 3, 4, 6):
                play("short-violins", t - .018, middle[7 - step] + 12,
                     db - 4.21, dt * .76, pan=.313, tail=.12, room=.71)
        # The tails of the two birds describe triplets against the pulse.
        if 24 <= b < 32 or b in (14, 15, 23, 40, 41, 44, 54, 55, 60, 61, 72, 73, 76):
            keys = (hi, mid, third, upper, mid, third, top, upper, third, top, upper, mid)
            for j, n in enumerate(keys):
                if b % 2:
                    n = keys[11-j]
                when = at(b, j / 3)
                play("harp", when + .006, n + (12 if n < 58 or j > 5 else 0),
                     -35.87 + 5.62 * p + (1.76 if j % 3 == 0 else -.72), .175,
                     pan=.31 if b % 2 else -.321, tail=.265, room=.764)
                if 24 <= b < 32 and j % 3 != 0:
                    play("short-violins", when - .013, n + (12 if n >= 50 else 24),
                         -33.5 + 4.46 * p, .117, tail=.089, room=.64)


def counterpoint():
    # Pedal notes and a held arrival through the changing view.
    for t, n, d, g in [
        (30.39, 38, 3.6, -34.2), (31.41, 45, 2.58, -35.8), (32.67, 62, 1.32, -32.6),
        (34.0, 50, 3.37, -30.4), (38.96, 57, 1.78, -29.9),
    ]:
        play("cellos-soft" if n < 60 else "violas-soft", t + insert + hold, n, g, d,
             attack=d * .36, tail=.58, room=.88, shape=5.5)
    # The high winds turn over each other at the change of scale.
    for b, keys in [
        (15, (81, 76, 73, 76)), (17, (79, 78, 76, 74)), (18, (69, 74, 76, 81)),
        (23, (73, 76, 81, 85)), (26, (86, 81, 78, 76)), (31, (79, 78, 74, 71)),
        (41, (76, 73, 69, 64)), (44, (74, 71, 67, 62)), (46, (69, 73, 76, 81)),
    ]:
        for k, upper in enumerate(keys):
            play("flute", at(b, k), upper, -32.82 + .53*k, span(b, .95, k), room=.82)
    # Keep the subject in the plucked strings for all four entries, then
    # double it in the cellos when the last row of files goes overhead.
    for b, notes in [
        (39, (47, 49, 50, 54, 55)), (40, (50, 52, 54, 57, 62)),
        (41, (57, 59, 61, 64, 69)), (42, (59, 61, 62, 66, 71)),
        (43, (52, 54, 55, 59, 64)), (44, (55, 57, 59, 62, 67)),
        (45, (62, 64, 66, 69, 74)), (46, (57, 59, 61, 64, 69)),
    ]:
        for k, (beat, n) in enumerate(zip((0, 1, 1.5, 2, 3), notes)):
            t = at(b, beat)
            d = span(b, .48 if k in (1, 2) else .94, beat)
            play("plucked-violins", t, n if n > 61 else n + 12, -29.4 + .21*k, d,
                 room=.778, pan=-.293 if b % 2 else .29)
            if b >= 43:
                play("cellos-soft", t - .014, n - 12, -30.8 + .3*k, d, room=.69)
    # A long, contrary motion over the chorale and the rising skyline.
    for b, n, beats in [
        (52, 57, 3), (52.75, 54, 1), (53, 55, 3), (53.75, 59, 1),
        (54, 57, 2), (54.5, 54, 2), (55, 52, 4),
        (59, 55, 2), (59.5, 52, 2), (60, 50, 4), (61, 59, 4),
        (62, 54, 4), (63, 52, 2), (63.5, 49, 2), (64, 47, 3),
        (66, 59, 3), (66.75, 56, 1), (67, 54, 2), (67.5, 51, 2),
        (68, 52, 4), (69, 57, 4), (70, 56, 3), (70.75, 52, 1),
        (71, 51, 4), (72, 49, 2), (72.5, 54, 2), (73, 52, 4),
        (74, 57, 3), (74.75, 54, 1), (75, 56, 3), (75.75, 52, 1),
        (76, 57, 4), (77, 54, 4), (78, 52, 4),
    ]:
        t, d = at(b), span(b, beats)
        play("cellos", t + .004, n, -28.04, d, room=.77, shape=1.9)
        if b >= 66 or b < 56:
            wind("trombone", t + .022, n, -30.18, d, pan=-.21, shape=2.48)
    # Small, fast harp sweeps for the transitions between scales.
    for b, notes in [
        (14, (45, 50, 52, 55, 57, 62, 64, 69, 74, 76, 81)),
        (24, (52, 57, 61, 64, 69, 73, 76, 81)),
        (48, (47, 54, 59, 62, 66, 69, 71, 74, 78)),
        (56, (81, 76, 73, 69, 64, 61, 57, 52, 50)),
        (75, (47, 52, 54, 57, 59, 64, 69, 71, 76, 78, 81)),
    ]:
        for j, n in enumerate(notes):
            u = j / (len(notes) - 1)
            play("harp", at(b) - .611 * (1 - u)**1.36, n, -36.7 + u * 7.69,
                 .412, tail=.65, pan=-.52 + u*.94, room=.86)


def percussion():
    # Felt and large skins only. Keep a clear quarter-note underneath the
    # irregular upper bowing so that the accelerating phrase has a spine.
    for b in [*range(10), *range(14, 32), *range(38, 51), *range(52, 56), *range(59, 65), *range(66, 79)]:
        bass, lo, hi, *_ = chord(b)
        p = energy(b)
        db = -25.87 + 9.49 * p
        for beat, trim in [(0, 0), (2, -2.7), (3.5, -5.73)]:
            if beat and (b in (19, 24, 38, 39, 52, 64, 75, 78) or beat == 3.5 and b % 2 == 0):
                continue
            velocity = 7 if p > .88 and not beat else 6 if p > .7 else 4
            t = at(b, beat)
            pl.drum(f"BDrumNewhit_v{velocity}_rr{1 + (b + int(beat > 0)) % 2}_Sum",
                    t, db + trim, .018, .334, .716, -2.92, .48)
            if p > .56 and not 24 <= b < 28:
                pl.kettles(t + .007, hi if beat else bass, db + trim - 3.94, beat > 0)
        if b in (6, 7, 8, 9, 14, 15, 16, 17, 21, 22, 23) or 42 <= b < 51 or 59 <= b < 64 or 66 <= b < 78:
            # Tuck the pickups and roll beneath the two main drum hits.
            pickups = (13, 13) if b in opening_bows else (6.24, 7.5)
            for k, pitch, trim in zip((1.48, 3), (lo, hi), pickups):
                pl.kettles(at(b, k), pitch, db - trim, True)
        if b in (9, 17, 23, 30, 42, 46, 49, 62, 68, 73, 77):
            for j in range(4):
                pl.kettles(at(b, 2 + j*.5), hi if j % 2 else lo, db - (22 if b == 9 else 13.46) + 1.74*j, True)
    for b, dynamic, db in [(14, "mf", -32.1), (24, "pp", -37.6), (43, "mp", -37.2),
                           (52, "mf", -32.83), (66, "mf", -32.66), (75, "mp", -34.8),
                           (78, "mp", -34.4)]:
        pl.drum(f"cymbal-crash1_{dynamic}_rr{1+b%2}", at(b), db + 2.16, -.283, 1.21, 2.39, -1.87, .88)
    cymbal = samples / "Percussion/susCymb1-cresc-Long_v1.wav"
    hit = pl.wav(cymbal)
    peak = np.argmax(ndimage.uniform_filter1d((hit**2).mean(axis=1), int(.085 * sr))) / sr
    for beat, db, bend in [(14, -35.5, .76), (51, -38.4, .85), (66, -34.2, .83), (75, -35.3, .91)]:
        centre = peak / bend
        pl.play(cymbal, at(beat)-centre, db + 2.94, -.139 if beat % 2 else .24, centre,
                .9 if beat != 51 else .35, 12*np.log2(bend), centre * .74, .76)
    for t, g in [(at(14), -31.74), (at(52), -33.59), (at(66), -30.84)]:
        pl.play(samples / "Percussion/gongHit_p.wav", t + .034, g + 3.2, -.072, 1.16, 2.92, -4.6, .038, .95)


def low_desk():
    """Close mics beneath the stage. Follow the bows rather than a backbeat."""
    kit = orch.parts.dst / "kit/Samples"
    def tom(t, which, db, pan, bend, n, full=False):
        take = kit / f"tom_{which}/center/cl/t{which}_vl5_rr{n % 4 + 1}.wav"
        pl.play(take, t + rng.normal(0, .007), db, pan, .163 if full else .093,
                .73 if full else .41, bend, .008, .36)

    for b in [*range(10), *range(14, 19), *range(21, 24), *range(28, 32), *range(40, 51),
              *range(52, 56), *range(59, 65), *range(66, 79)]:
        db = -27.26 + 10.19 * energy(b)
        first = b in (14, 43, 52, 66, 69, 75, 78)
        _, lo, *_ = chord(b)
        for k in (0, 2):
            if k and b in (0, 52, 64, 75, 78):
                continue
            t = at(b, k)
            lift = (.91 if first else 0) - k * 1.03
            # Two low drums, each cut from a different take and set a
            # fifth apart. Let the resonance open up on the larger downbeats.
            tom(t + .016, 18, db + lift, -.097, -1.2, b + k, first)
            if b >= 3:
                tom(t + .027, 14, db + lift - 2.48, .222, -1.02, b + k + 1, first)
            if first or b > 43 or b in (6, 7, 8, 9, 16, 17, 30):
                take = kit / f"kick_24/kick/kick/k_vl{12 if first else 10}_rr{1 + (2*b+k//2)%4}.wav"
                pl.play(take, t, db + lift - .74, 0, .123, .46, -.76, .0048, .164)
        if b in (14, 52, 78):
            continue
        if b > 3:
            for k in (1, 3):
                play("short-cellos", at(b, k), lo, db - (7.8 if b in opening_bows else 4.86), .185,
                     tail=.154, pan=-.087, room=.429)
                if (b >= 42 and (b % 2 + k) > 2) or b in (8, 9, 16, 23, 30):
                    tom(at(b, k), 14, db - (10 if b < 10 else 5.32), -.243, 1.31, 3*b+k)
        if b in (9, 18, 23, 42, 46, 50, 63, 68, 71, 74, 77):
            for i, beat in enumerate((2.75, 3.25, 3.5, 3.75)):
                tom(at(b, beat), 14 if i < 2 else 18, db - (12 if b == 9 else 7.32) + 1.2*i,
                    -.36 + .2*i, -.5, b+i)


def bass_air():
    # At the big downbeats the contrabasses split, with a soft longer
    # bow behind the accent. Keep the fundamentals centred even as the hall
    # opens out. The upper stops and the choir can still move independently.
    for b in [*range(5, 10), *range(13, 24), *range(40, 51), *range(52, 56), *range(59, 79)]:
        bass = chord(b)[0]
        play("contrabass-soft", at(b) - .031, bass, -32.1 + energy(b)*6.09,
             span(b) * .986, attack=.128, tail=.289, pan=-.112, shape=1.83, room=.36)


def question():
    # Keep the opening pulse under Tao. Swell on the suspension
    # after “Who knows?” until the second contact of the switch.
    harmony, line = orch.read_sheet(art / "Question.abc", 172, 9)
    start = at(10)
    beat = (edit["switchOff"] - start) / (4 * len(harmony))
    # B, F# and D answer the opening bows. The tied A at beat seven
    # leads straight into the original string part under the voice.
    carried = {0: 2, 2: 2, 4: 3}
    for pos, n, length in line:
        t, d = start + beat * pos, beat * length
        if pos < 7:
            bow = carried.get(pos, length) * beat
            soft = 0 if pos in carried else 12
            play("violins", t - .027, n + 12, -25.7 - soft, bow * .98, tail=.154, shape=2.31, pan=-.43, room=.75)
            play("violas-soft", t, n, -26.8 - soft, bow * .97, tail=.18, shape=1.96, pan=.32, room=.65)
        else:
            play("violins", t - .027, n + 12, -25.7, d + .09, tail=.26, shape=2.1, pan=-.43, room=.79)
            play("violas-soft", t, n, -26.8, d, tail=.35, shape=1.9, pan=.32, room=.68)
        if pos < 8:
            play("piano", t, n, -25.0, d * .95, tail=.19, room=.44)
    for bar, name in enumerate(harmony):
        t = start + 4 * bar * beat
        bass, lo, hi, mid, third, upper, top = voicings[name]
        for desk, note, db in [("contrabass", bass, -26), ("cellos-soft", hi, -27.8),
                               ("violas-soft", mid, -29), ("violins-soft", upper, -30.6)]:
            play(desk, t - .046, note, db, 4 * beat + .08, attack=.161, tail=.36, shape=2.2)
        # Pass each accent between the two sides of the orchestra. Thin
        # the percussion under speech without losing the moving eighths.
        for j, n in enumerate((lo, hi, lo, lo, hi, lo, hi, lo)):
            when = t + j * beat / 2
            accent = 0 if j in (0, 3, 6) else -3.4
            play("short-cellos", when, n, (-25.3 if bar < 2 else -27.7) + accent, beat * .46, tail=.134, room=.62)
            play("short-violas", when - .008, (mid, third, upper, mid, upper, third, mid, third)[j],
                 (-33.5 if bar < 2 else -29.5) + accent, beat * .42, tail=.126, pan=-.32, room=.7)
            if bar < 2:
                play("short-violins", when - .006, (mid, third)[j % 2] + 12, -34.9 + accent,
                     beat * .40, tail=.099, pan=.44, room=.59)
            elif bar >= 7:
                k = (hi, mid, third, upper, mid, third, upper, top)[j]
                play("short-violins", when + beat * .25, k + 12, -31.3 + accent,
                     beat * .32, tail=.108, pan=.44, room=.72)
            if j in (0, 4):
                pl.kettles(when, hi if j else bass, (-21.7 if bar < 2 else -28.7) - .6*j, j > 0)
        if bar < 2:
            pl.drum(f"BDrumNewhit_v6_rr{bar+1}_Sum", t, -18.6, .018, .334, .716, -2.92, .48)


def concert_hall(score):
    """Let the last A ring into black. Only the music feeds the hall."""
    hit = round(edit["switchOff"] * sr)
    lead = round(.91 * sr)
    source = score[hit-lead:hit+round(.1*sr)]
    u = (np.arange(len(source)) - lead) / sr
    send = s.smooth((u+.91)/.23) * s.smooth((.095-u)/.12)
    source = o.band(source * send[:, None], 112, 8400)

    # Stagger the wall reflections between ears. The high frequencies
    # fade first, leaving the lower strings in the room.
    predelay, decay = .042, 3.71
    bands = [(135, 430, 1.09, .71), (392, 1048, 1, 1),
             (976, 2500, .83, 1.14), (2130, 6900, .54, 1.25)]
    taps = [1, 1.32, 1.57, 1.76, 2.21, 2.64, 3.09, 3.37]
    polarity = [-1, 1, 1, -1, 1, 1, -1, -1]
    # Preserve the original room's first 2.71 seconds of reflections in
    # each band. Extend the same noise field before filtering it, until
    # even the slowest band has decayed 150 dB (2.5 times its RT60).
    random = np.random.default_rng(20261220)
    block = round(2.71 * sr)
    blocks = int(np.ceil(2.5 * decay * max(b[2] for b in bands) * sr / block))
    field = random.normal(size=(blocks, 2, len(bands), block))
    delays = np.arange(blocks * block) / sr
    room = np.empty((len(source) + len(delays) - 1 - lead, 2))
    for ear in range(2):
        lag = delays - predelay*(1+.065*ear)
        arrival = s.smooth(lag/(.042 + predelay*.75))
        ir = np.zeros_like(lag)
        for i, (lo, hi, ratio, level) in enumerate(bands):
            noise = o.band(field[:, ear, i].ravel(), lo, hi)
            ir += level * noise * arrival * np.exp(-6.91*lag/(ratio*decay))
        ir /= np.linalg.norm(ir)
        for j, tap in enumerate(taps):
            delay = predelay*tap + .00071*((j+ear) % 2)
            ir[round(delay*sr)] += polarity[j]*(.21-.017*j)
        feed = .78*source[:, ear] + .22*source[:, 1-ear]
        room[:, ear] = signal.fftconvolve(feed, ir)[lead:]

    def db(x):
        return 10*np.log10(1.e-16 + np.mean(x*x))

    # Balance the stereo field against the final bow, keeping the body
    # of the chord present when the two channels play through one speaker.
    tail = score[hit:hit + len(room)]
    t = np.arange(len(tail)) / sr
    crest = db(score[hit-round(.1*sr):hit])
    early = (t > .11) & (t < .26)
    mid = room.mean(axis=1)
    side = o.band((room[:, 0]-room[:, 1])*.5, 238, 6720)
    mid *= amp(-db(mid[early]))
    side *= .68 * amp(-db(side[early]))
    wet = np.column_stack((mid+side, mid-side))
    wet *= amp(crest - 3.30 - db(wet[early]))
    # Fade the return in once. Leave its whole decay on the timeline.
    tail += wet * s.smooth(t/.109)[:, None]

    # Follow one continuous decay through the overlap with the existing
    # room. A second peak here would sound like a new bow stroke.
    times = np.array([.045, .130, .215, .325, .445, .580, .780, 1.02, 1.24])
    widths = np.clip(times*.41, .048, .152)
    levels = [db(tail[abs(t-at) < width]) for at, width in zip(times, widths)]
    target = crest - 3.70 - (times-.12)*60/decay
    target[0] = crest - 2.15
    trim = np.clip(target-levels, -4, 4)
    gain = PchipInterpolator([0, *times, t[-1]], [0, *trim, trim[-1]])
    tail *= amp(gain(t))[:, None]
    assert np.max(np.abs(tail[-sr:])) < 2**-24


def perform():
    seats()
    o.FRAMES = (duration + 2) * sr
    o.mix = np.zeros((o.FRAMES, 2))
    o.hall = np.zeros_like(o.mix)
    o.room = np.zeros_like(o.mix)
    for i, part in enumerate((theme, ground, pulse, counterpoint, percussion, chorus, low_desk, bass_air, question)):
        s.j.seed(1120 + i)
        for k, generator in enumerate((rng, orch.rng, pl.rng)):
            generator.bit_generator.state = np.random.default_rng(1859 + i*32 + k).bit_generator.state
        part()
    # Lift the bows at the switch, before computing the reflections.
    # Send a little more of the final chord into the room and hall so
    # their decay carries the note after the direct sound has stopped.
    first, off, black = cuts["numberphile"], edit["switchOff"], cuts["black"]
    a, b = round((2 + off - .30)*sr), round((2 + black)*sr)  # two seconds of pre-roll
    contact = np.arange(a, b)/sr - 2 - off
    release = s.smooth((.125 - contact)/.145)
    send = release * amp(4 * s.smooth((contact + .30)/.245))
    o.mix[a:b] *= release[:, None]
    o.room[a:b] *= send[:, None]
    o.hall[a:b] *= send[:, None]
    s.j.seed(1859)
    o.reverb(o.room, .593, .0083, .537)
    o.reverb(o.hall, 3.64, .027, .473)
    x = o.band(o.mix[2*sr:], 29, 16450)
    o.mix = o.hall = o.room = None
    t = np.arange(len(x)) / sr
    # The swell and near reflections follow the scan line. The longer
    # symphony hall return comes after the stereo balance below.
    duck = s.smooth((t-first+.88)/1.12) * s.smooth((off-t)/.48)
    lift = s.smooth((t-off+.525)/.51)
    tail_end = black - 2*1024/sr
    level = amp(-7.1 * duck + 2.4 * lift) * np.sqrt(s.smooth((tail_end-t)/(tail_end-off)))
    level += s.smooth((t-cuts["spark"]+.01)/.059)
    level *= s.smooth(t/.15) * s.smooth((duration-.018-t)/.639)
    # Widen around the centered voice, then return to the original
    # stereo field for the solo piano and the flight.
    after = np.array([15, 30, 34, 43, 52, 58, 64, 69, 81, 95, 97.5, 98.7, 105, 118, 124, 144]) + insert + hold
    width = np.interp(t, [0, 10, 15, off, *after],
                      [.92, .94, 1.16, 1.23, 1.16, .64, 1.28, 1.14, 1.22, 1.23, .96, 1.1, 1.15, 1.28, .73, 1.3, 1.13, 1.2, 1.28, 1.32])
    # Gently balance the distant brass and the close microphones. Below
    # 100 Hz hear the instruments in the middle, including in mono on phones.
    x += .217 * o.band(x, 3810, 14300)
    mid = x.mean(axis=1)
    side = (x[:, 0] - mid) * width
    mid += .538 * signal.sosfilt(signal.butter(1, 136, fs=sr, output="sos"), mid)
    side = signal.sosfilt(signal.butter(1, 98, btype="highpass", fs=sr, output="sos"), side)
    x[:, 0], x[:, 1] = mid+side, mid-side
    x *= level[:, None] * .724
    concert_hall(x)
    assert len(x) == duration*sr and np.isfinite(x).all()
    assert not np.any(x[(cuts["spark"]-1)*sr:round((cuts["spark"]-.01)*sr)])
    assert np.max(abs(x)) < .97, "Clipping before the mix"
    return x


def check_performance(score):
    def power(a, b):
        offset = hold + insert if a >= cues["spark"] else 0
        return np.mean(score[round(sr*(offset+a)):round(sr*(offset+b))]**2)

    # Keep both the held breath and the lift, even after a re-orchestration.
    assert power(12.4, 13.8) > power(0, 4) * 1.55
    assert power(34, 36) > power(30, 32) * 7
    assert power(98, 101) > power(96.82, 97.82) * 4
    assert power(138, 143) > power(121, 123) * 1.67
    assert np.max(abs(score[-480:])) == 0


if __name__ == "__main__":
    stems.mkdir(exist_ok=True, parents=True)
    score = perform()
    check_performance(score)
    orch.parts.save(stems / "Music.wav", score)
    print("Riemann music", o.meter(["-i", str(stems / "Music.wav")]), np.max(np.abs(score)))
