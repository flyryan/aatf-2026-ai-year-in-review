"""Picture-synchronous July effects. Times are local to the 82 s chapter.

Mix at the film sample rate, on a separate bus from the orchestra. Timing
and placement use the same curves as the illustrated scenes in src/july.
"""

import json
import subprocess
from functools import cache
from pathlib import Path

import numpy as np
from scipy import signal

library = Path(__file__).resolve().parents[1] / "art/july/foley"
armillary = json.loads((library.parent / "armillary.json").read_text())
puzzle_cues = json.loads((library.parents[1] / "windmill/cues.json").read_text())
sr = 48000
beat = 60 / 132
tau = 2 * np.pi
entry = armillary["breach"]
terminal = armillary["terminal"]
trace = [(terminal["firstTraceBeat"] + i) * beat for i in range(len(terminal["traceNotes"]))]
contacts = [
    (armillary["firstChimeBeat"] + armillary["chimeSpacingBeats"] * i) * beat
    for i in range(len(armillary["shields"]))
]


def gain(db):
    return 10 ** (db / 20)


def seconds(duration):
    return np.arange(round(sr * duration)) / sr


def ease(u):
    v = np.clip(u, 0, 1)
    return v * v * (3 - 2 * v)


def filter_band(x, lo, hi):
    return signal.sosfilt(signal.butter(2, (lo, hi), "bandpass", fs=sr, output="sos"), x)


@cache
def read(name):
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(library / (name + ".flac")),
            "-ac",
            "1",
            "-ar",
            str(sr),
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(raw, "<f4").astype(float)


def sample(name, speed=1, start=0, end=None, band=None):
    x = read(name)[round(start * sr) : None if end is None else round(end * sr)]
    if speed < 0:
        x = x[::-1]
    if abs(speed) != 1:
        x = signal.resample_poly(x, 100, round(abs(speed) * 100))
    if band:
        x = filter_band(x, *band)
    return x


def level(x):
    """Loudest 50 ms. Short taps also have an independent peak ceiling."""
    width = sr // 20
    sums = np.cumsum(np.r_[0, x * x])
    return np.sqrt(max(sums[width:] - sums[:-width]) / width)


class Track:
    def __init__(self, bus, seed):
        self.bus = bus
        self.rng = np.random.default_rng(seed)

    def add(self, at, x, db, pan=0, attack=0.004, release=0.05, room=0.19):
        t = np.arange(len(x)) / sr
        x = x * ease(t / attack) * ease((t[-1] - t) / release)
        # A close microphone and a few quieter reflections from the room.
        # All delays remain on the same side of zero for a clean mono fold.
        x *= min(gain(db) / level(x), 0.49 / np.max(abs(x)))
        pos = np.interp(t, [0, t[-1]], pan) if isinstance(pan, tuple) else pan
        for ch, sign in enumerate((-1, 1)):
            direct = x * np.sqrt(1 + sign * pos)
            self.send(at, direct, ch)
            if room:
                self.send(at + 0.023 + ch * 0.008, room * x, ch)
                self.send(at + 0.062 - ch * 0.013, 0.58 * room * x, ch)
                self.send(at + 0.113 + ch * 0.015, 0.31 * room * direct, ch)

    def send(self, at, x, ch):
        i = round((at + 2) * sr)
        n = min(len(x), len(self.bus) - i)
        self.bus[i : i + n, ch] += x[:n]

    def air(self, t, lo, hi):
        return filter_band(self.rng.normal(size=len(t)), lo, hi)

    def gust(self, at, db, pan, rate=1, band=(70, 6200)):
        # The middle of the pass, not the start of the clip, is the visual cue.
        self.add(at - 0.381 / rate, sample("air", rate, band=band), db, pan, 0.04, 0.09)

    def ring(self, at, key, db, pan, stretch=1, reverse=False):
        # Pitch the real chime's strongest partial (2,236 Hz) to a note in
        # this bar. Reversed tails lead up to the point where paths meet.
        rate = 440 * 2 ** ((key - 69) / 12) / 2236
        x = sample("chime", rate, 0, min(1, stretch * rate))
        if reverse:
            self.add(at - len(x) / sr, x[::-1], db, pan, 0.16, 0.048, 0.25)
        else:
            self.add(at - 0.016 / rate, x, db, pan, 0.004, 0.115, 0.26)

    def resonate(self, at, key, db, pan, stretch, excitation, modes, rise=.014):
        """Play a short recording through a bank of resonant, decaying modes.

        Each triple gives an overtone, relative level and proportion of
        the note it lasts. Different gestures drive different resonances.
        This is deterministic and leaves the room's random stream alone.
        """
        t = seconds(stretch)
        fundamental = 440*2**((key-69)/12)
        impulse = np.zeros_like(t)
        impulse[:len(excitation)] = excitation
        impulse *= ease(t/min(rise,.003))*ease((len(excitation)/sr-t)/.021)
        voice = np.zeros_like(t)
        for ratio, strength, decay in modes:
            freq = ratio*fundamental
            angle = tau*freq/sr
            damping = np.exp(-1/(decay*stretch*sr))
            ring = signal.lfilter([1.,0.,-1.],
                [1.,-2*damping*np.cos(angle),damping*damping],impulse)
            voice += strength*ring/level(ring)
        # Leave the original scrape or breath just audible under the note.
        voice += .056*impulse/level(impulse)
        self.add(at-rise*.52, voice, db, pan, rise, min(.37*stretch,.49), .24)

    def gleam(self, at, duration, db, pan, key, shift=0):
        # Bowed-glass sound made of airy partials. Detune individual bands
        # slightly as the light moves, without retriggering a note.
        t = seconds(duration)
        u = t / duration
        freq = 440 * 2 ** ((key - 69 + shift * ease(u)) / 12)
        tone = 0
        for i, weight in enumerate((1, 0.49, 0.32)):
            air = self.air(t, 7, 41 + 22 * i)
            phase = tau * np.cumsum(freq * (1 + i + 0.006 * np.sin(11 * t + i))) / sr
            tone += weight * air * np.sin(phase)
        self.add(at, tone * np.sin(u * np.pi) ** 1.2, db, pan, 0.03, 0.07, 0.32)

    def thump(self, at, frequency, db, pan, tail=0.105):
        t = seconds(5 * tail)
        p = tau * (frequency * t + 1.6 * (1 - np.exp(-t / 0.016)))
        x = np.sin(p) + 0.54 * np.sin(2.03 * p) + 0.32 * np.sin(3.94 * p) * np.exp(-t / 0.035)
        self.add(at, x * np.exp(-t / tail), db, pan, 0.002, 0.08)


def match(s):
    # The signal changes, then six split flaps seat in each scoreboard row.
    s.add(3 * beat - 0.023, sample("switch", 0.82), -24, 0.27)
    # Each pass opens another row on the station display. Six blades
    # strike their stops at the ends of the staggered turns in flaps().
    for i in range(3):
        at = (18 + 4 * i) * beat
        for j in range(6):
            rate = .84+s.rng.uniform(-.07,.08)
            hit = ((.342,.540,.684,.888,1.122,1.380),
                   (1.476,1.674,1.908,2.172,2.364,2.556),
                   (2.706,2.802,2.970,3.162,3.348,3.510))[i][j]
            flap = sample("timetable",rate,hit-.037,hit+.046,(208,4880))
            side = .09+j*.066
            s.add(at+.217+.011*j-.037/rate,flap,-35.3+.35*j,side,.016,.032,.11)
        # The frame shudders briefly as the last panel comes to rest.
        t = seconds(.17)
        weight = np.sin(tau*t*(194+13*i))*np.exp(-t/.039)
        s.add(at+.247, weight, -29.4, .34, .006, .078, .13)
    s.gust(13.99, -24, (0.58, -0.25), 0.53)
    # The cheer builds while the ball is still in play. Its crest is at
    # 4.10 s in the full stadium take, 780 ms after the fifth contact.
    line = (41 * beat) + 0.78
    cheer = sample("stands", band=(95, 6700))
    s.add(line - (4.1 - 0.84), cheer, -24.2, (-0.22, 0.19), 0.62, 2.41, 0.29)
    places = (-0.15, -0.13, 0.18, 0.06, 0.35, 0.42)
    for i, k in enumerate((33, 35, 37, 39, 41)):
        at = k * beat
        a, b = places[i : i + 2]
        # Five different kicks. Keep the quiet 24 ms before each impact.
        s.add(
            at - 0.024, sample("kick" + str(i + 1)), (-18, -18, -16.8, -18, -16.1)[i], a, 0.006, 0.11, 0.27
        )
        s.thump(at, (116, 127, 102, 121, 94)[i], -23 if i != 4 else -20, a, 0.066)
        s.gust(at + 0.052, -26 if i not in (2, 4) else -23.5, (a - 0.1, b + 0.09), 1.69 if i != 2 else 1.1)
        if i in (2, 4):
            s.gust(at + 0.37, -28.8, (a, b), 0.84, (240, 3400))

    # Reproduce the three spiral heads in final.ts. Each one rushes past
    # the listener as it crosses the front of the orbit. Let the field
    # recording and the chimes merge at the same point as the light.
    for i, key in enumerate((86, 88, 93)):
        dt = i * beat
        t = seconds(5.15 + 0.114 * i - dt)
        u = ease(t / t[-1])
        angle = i * tau / 3 + 1.26 * tau * u + 0.61 * (t + dt - 2)
        width = np.sin(np.pi * u)
        near = 0.5 + 0.5 * np.cos(angle)
        pan = 0.68 * np.sin(angle) * width
        wind = s.air(t, 150 + 35 * i, 840 + 115 * i)
        dust = s.air(t, 2200, 7300)
        texture = (wind + 0.135 * dust * u) * (0.23 + 0.77 * near**3) * (0.25 + 0.75 * width)
        s.add(20 + dt, texture, -28.6, pan, 0.49, 0.48, 0.24)
        s.gust(20.42 + dt, -25.6, (-0.42, 0.41), 0.74 + i * 0.11)
        s.gleam(20 + dt, t[-1] + 1 / sr, -30.4, pan, (74, 81, 86)[i])
        for j, peak in enumerate(signal.find_peaks(near * width, height=0.52, distance=sr)[0]):
            s.gust(
                20 + dt + t[peak],
                -25.4,
                (float(pan[peak]) - 0.32, float(pan[peak]) + 0.32),
                0.79 + 0.18 * j,
            )
            s.ring(20 + dt + t[peak] + 0.42, (86, 88, 93)[i], -32, 0.26 - 0.2 * i, 0.81, True)
        s.ring(25.18 + 0.12 * i, key, -29.7, 0.44 - 0.34 * i, 1.45, True)
    s.gust(25.23, -25.1, (-0.4, 0.32), 0.59)
    s.ring(25.394, 100, -29.8, -0.26, 0.7, True)
    s.ring(25.54, 88, -22.1, 0.09, 2.31)
    s.ring(25.585, 93, -26.4, 0.38, 1.7)
    s.ring(25.684, 100, -30.1, -0.3)
    s.thump(25.54, 73.42, -24, 0.11, 0.166)


def investigation(s):
    # The glass breaks where the arc passes through the front of the case.
    hit, lock, release = entry["impact"], entry["contact"], entry["unbolt"]
    s.gust(28.045, -27.8, (0.31, -0.11), 0.45, (70, 920))
    s.add(hit - 1.23, sample("spark", -0.79, band=(110, 2700)), -35, 0.22, 0.29, 0.055)
    s.gleam(hit - 1.39, 1.48, -28, 0.18, 64)
    s.gust(hit - 0.085, -24.4, (0.12, 0.29), 0.81)
    s.add(hit - 0.017, sample("pane", band=(100, 9900)), -17.5, 0.22, 0.002, 0.14, 0.264)
    s.add(hit - 0.005, sample("shards", 0.81, 0, 0.231, (140, 8100)), -21.2, 0.21, 0.002, 0.085)
    s.thump(hit, 82, -21, 0.22, 0.105)
    s.add(
        hit + 0.28,
        sample("shards", 0.96, 0.32, 1.38, (500, 11300)),
        -23.7,
        (0.29, -0.22),
        0.024,
        0.18,
        0.28,
    )
    s.add(hit + 0.466, sample("shards", 1.26, 0.244, 0.92, (580, 9500)), -27.1, (-0.25, 0.54))
    s.gust(hit + 0.68, -28.5, (0.16, -0.35), 0.63)
    s.add(hit + 0.52, sample("spark", 1.74, band=(680, 6100)), -34, (-0.36, 0.31), 0.16, 0.15)
    s.gleam(hit + 0.22, lock - hit, -27, (-0.19, 0.45), 66, 1)
    s.gust(lock - 0.28, -25.4, (-0.12, 0.46), 0.87)

    # A short rattle as the wheel spins, followed by the bolt withdrawing.
    # Place the steel impacts at 0.135 s and 1.455 s in the original take.
    s.add(lock - 0.016, sample("spark", 1.29, 0, 0.42, (410, 5800)), -25, 0.36, 0.008, 0.09)
    s.add(lock + 0.023, sample("dial", 1.18, 0.166, 0.788, (190, 5170)), -27, 0.39, 0.026, 0.074)
    s.thump(lock, 87.31, -24.7, 0.4, 0.114)
    s.add(
        release - 0.135 / 0.9,
        sample("bolts", 0.9, end=0.99, band=(69, 4200)),
        -21.1,
        (0.4, 0.26),
        0.046,
        0.37,
        0.18,
    )
    s.thump(release, 82.4, -23.2, 0.29, 0.192)
    swing = (entry["swing"] + entry["open"]) / 2
    s.gust(swing, -25.1, (0.38, -0.12), 0.66, (60, 1280))
    s.gleam(swing - 0.47, 0.96, -32.5, (0.29, -0.06), 52, -2)
    s.add(
        entry["open"] - 0.195 / 0.8,
        sample("bolts", 0.8, 1.26, 2.46, (72, 2290)),
        -25.2,
        0.014,
        0.077,
        0.39,
        0.17,
    )
    s.thump(entry["open"], 67, -23.7, 0.02, 0.131)
    s.gust((entry["pan"] + entry["desk"]) / 2, -28.5, (0.62, 0.14), 0.65, (154, 3116))

    # The log folds into an attachment while the investigator types.
    at = terminal["alert"]
    s.add(at - 0.048, sample("spark", 1.25, 0.06, 0.65, (470, 6900)), -25.6, 0.39, 0.028, 0.13)
    s.thump(at, 109, -24.4, 0.36, 0.16)
    s.gleam(at - 0.08, 0.96, -29.3, 0.34, 59, -0.51)
    s.gust(terminal["keys"][0] - 0.22, -29.8, (0.47, 0.18), 1.24, (310, 3490))
    # The mechanical board has a different stroke for each of the
    # sixteen keystrokes. The space bar has a longer, lower keybed.
    down = (.064,.318,.982,1.686,1.924,2.244,2.372,2.574,2.670,3.094,
            3.676,3.818,4.034,4.372,4.666,5.010)
    for i, (at,hit) in enumerate(zip(terminal["keys"],down,strict=True)):
        long = i in (5,9)
        rate = (.84 if long else 1) + s.rng.uniform(-.045,.057)
        cap = sample("typing",rate,hit-.015,hit+.074,(123,4930))
        s.add(at-.015/rate,cap,-30.7+s.rng.uniform(-1,1.2),
              .21+i*.013,.003,.027,.081)
        s.thump(at, (132 if long else 177) * rate, -36.4, .29, .025)

    # Two answers to the same prompt. Dampen the same short descending
    # sound twice, then flip a single switch as the team changes models.
    for i, at in enumerate(terminal["refusals"]):
        s.add(at - 0.026, sample("catch", 0.91, 0, 0.205, (170, 3100)), -26.3, 0.33, 0.003, 0.072, 0.134)
        s.thump(at, 123.47 - i * 13.47, -26, 0.31, 0.117)
        s.gleam(at - 0.017, 0.406, -28.4, 0.34, 62 - i * 2, -5)
    at = terminal["switch"]
    s.add(at - 0.029, sample("switch", 0.86, end=0.28), -25.4, 0.29, 0.002, 0.071)
    s.gleam(at - 0.07, 0.77, -29.4, (0.23, 0.38), 69, 2)
    s.gust(44.04, -29.2, (0.48, 0.21), 0.94, (255, 3700))
    # A measured pulse traces the events in the log. The brass ring
    # in the following shot picks up the figure at twice that speed.
    for at, key in zip(trace, terminal["traceNotes"], strict=True):
        s.ring(at, key, -27.8, 0.16, 0.92)
    s.gleam(trace[0] - 0.13, trace[-1] - trace[0] + 0.76, -33.2, (0.15, 0.37), 74, 0.16)
    # The last trace hangs above the prompt. The log's thin spark
    # feeds a short, hollow resonance inside the screen.
    edge = sample("spark", .96, .21, .32, (377,4600))
    s.resonate(48.71, 86, -29, .28, 1.19, edge,
               [(1,1,.242),(2.001,.26,.079),(3.04,.18,.05)], .021)
    s.gust(49.74, -26.9, (0.43, 0.31), 1.22, (120, 4200))
    s.add(49.96, sample("spark", 1.64, 0.08, 0.5, (730, 5650)), -28.6, 0.35, 0.025, 0.14)
    s.ring(50.01, 81, -26.6, 0.31, 1.02)


def globe(s):
    # Each pulse has one destination. Follow its actual time in the air
    # and along the brass, then strike the glass on the written beat.
    for i, panel in enumerate(armillary["shields"]):
        octants = panel["octants"]
        pan = -0.53 * np.cos(octants * tau / 8)
        hinge = contacts[i] - armillary["hingeSeconds"]
        join = hinge - abs(octants) * armillary["rimSecondsPerOctant"]
        s.gust(join - 0.5 * armillary["flightSeconds"], -34, (-0.59, 0.05), 1.12 + 0.055 * i, (420, 4300))
        s.ring(contacts[i], panel["note"], -28.6 - 0.06 * i, pan, 0.75)
    # Only after the last shield is lit do the eight lights travel out.
    sealed = contacts[-1] + 0.5 * armillary["rimSecondsPerOctant"]
    s.gleam(contacts[0], sealed - contacts[0] + 1.5, -31.8, (-0.41, 0.38), 74)
    s.gust(sealed + 0.18, -28.9, (0.44, 0.05), 0.9)
    s.ring(sealed + 1.03, 86, -28.1, 0.08, 1.07)
    for i, panel in enumerate(armillary["shields"]):
        at = (armillary["firstDownloadBeat"] + armillary["downloadSpacingBeats"] * i) * beat
        pan = -0.66 * np.cos(panel["octants"] * tau / 8)
        s.gust(at + 0.31, -30.8, (0, pan), 1.31 - 0.04 * i, (300, 5800))
        s.gleam(at - 0.09, 1.07, -35.6, (0, pan), (78, 81, 83, 86)[i % 4], 0.29)
    # The finished grid stands in this light until the window opens.
    s.gleam(52, 4.27, -30.4, (0.38, -0.1), 78, 0.14)
    s.ring(56.65, 88, -26.6, 0.15, 1.17, True)


def petition(s):
    # The window light gives way to paper in the air. Keep the pen dry
    # and close, six rows of signatures followed by a single long stroke.
    for i, at in enumerate((56.0, 56.82, 57.66)):
        right = (1, -1, 1)[i] * 0.5
        s.add(
            at,
            sample("sheet", 0.74 - 0.095 * i, band=(260, 7100)),
            -26.7 + i * 0.68,
            (right, -right),
            0.31,
            0.38,
            0.08,
        )
    # All eighteen names share a stroke order, in six rows of three.
    # Play different portions of the ink nib as each hand crosses the
    # page. The pressure lifts at the end of the animated initials.
    tip = sample("sign",band=(360,5860))
    t = seconds(.23)
    for i in range(18):
        row,col = divmod(i,3)
        start = 58.92+row*.42+col*.122
        rate = .92 + .052*((i*5)%7)
        offset = (.148+(i*1.113)%1.605)*sr
        x = np.interp(offset+t*rate*sr,np.arange(len(tip)),tip)
        bends = np.sin(tau*(3+i%4)*t/.23+.43*i)
        motion = .69+.31*bends
        side = -.02+.17*col
        s.add(start,x*motion,-32+.23*row,(side,side+.093),.014,.027,.041)
    # Keep the underline continuous, with a little body in the page.
    t = seconds(1.29)
    grain = sample("sign",.81,.16,1.397,(726,4180))[:len(t)]
    slide = .33*s.air(t, 981, 4978) + .21*s.air(t, 360, 740)
    line = grain/level(grain)+slide
    s.add(61.5,line,-31.2,(-.1,.34),.21,.24,.074)
    s.add(62.21, sample("sheet", -0.71, band=(160, 5400)), -28.7, (0.37, -0.44), 0.21, 0.42)
    s.ring(63.34, 88, -28.7, 0.28, 1.24, True)
    s.ring(63.35, 88, -26.7, 0.28, 0.93)


def processor(s):
    # First the longer path through the die, then the faster diagonal.
    # Both ramp to the same endpoint. Current fans out across 24 pins.
    for start, end, key in ((63.61, 65.81, 59), (65.42, 66.72, 66)):
        span = end - start
        t = seconds(span)
        u = ease(t / span)
        rate = 4 * u * (1 - u)
        current = s.air(t, 312, 3250)
        x = current * (0.21 + 0.79 * rate) * (0.8 + 0.2 * np.sin(tau * 54 * u))
        s.add(start, x, -26.7, -0.32 + 0.8 * u, 0.13, 0.24)
        s.gleam(start, span, -26.1, -0.32 + 0.8 * u, key, 0.27)
        s.gleam(start + 0.25, span * 0.74, -30.4, (-0.4, 0.45), key + 19, 0.47)
        s.gust(end - 0.185, -26.3, (-0.21, 0.55), 0.97)
        s.add(end - 0.08, sample("spark", 1.12, 0.06, 0.58, (780, 6800)), -32.5, 0.41, 0.047, 0.098)
    for i in range(11):
        at = 65.96 + 0.097 * i
        s.add(
            at,
            sample("switch", 1.23 + 0.043 * i, end=0.124, band=(490, 4850)),
            -37.7 + i * 0.17,
            -0.32 + 0.067 * i,
            room=0.09,
        )
    for i in range(24):
        lane = (14 - i) % 24
        pan = 0.64 if 9 <= lane <= 19 else -0.56
        at = 66.64 + i * beat * 0.169
        s.gust(at + 0.349, -31.2, (0, pan), 1.23 + 0.024 * i, (450, 6000))
    s.thump(66.72, 98, -23.5, 0.21, 0.18)
    # A single wave of light reaches ten roof lines as the camera pulls back.
    for i, (x, key) in enumerate(
        zip((204, 272, 302, 581, 633, 670, 737, 785, 869, 878), (74, 76, 78, 81, 83, 86, 88, 90, 93, 95))
    ):
        at = 67.41 + i * 0.156
        s.ring(at + 0.275, key, -28.9 + i * 0.25, x / 720 - 0.71, 0.87)
    s.gleam(68.51, 2.5, -25, (0.51, -0.19), 78, 0.4)
    s.gust(70.66, -22.9, (-0.36, 0.46), 0.52)
    s.ring(71.015, 86, -25.8, 0.18, 1.12, True)
    # Let the current sustain as the last light travels into the
    # windmill, without hitting the same bell as the later marble.
    shade = sample("board", .91, .37, .49, (247,3810))
    s.resonate(71.03, 86, -25.2, .18, 1.73, shade,
               [(1,1,.33),(.998,.65,.24),(2.003,.13,.2)], .025)


def wheels(s, chapter):
    """Each press drives the wheel under the marble or sends it along one rail."""
    for cue in puzzle_cues[chapter]:
        i, at, span = cue["move"], cue["at"], cue["duration"]
        end = at + span
        side = {2: 0.04, 3: 0.18, 4: 0.18, 5: 0.24, 6: 0.24, 7: 0.24,
                8: 0.32, 9: 0.32, 10: 0.32, 11: 0.11, 12: .11,
                13: .07, 14: .21, 15: .21, 16: .19, 17: .41, 18: .22,
                19: .26, 20: .26, 21: .26, 22: .45, 23: .49}[i]
        if cue["action"] == "turn":
            # A short ratchet under tension, with a wooden seat at the stop.
            # Its seven teeth cross the pawl at different speeds as it eases.
            speed = 0.78 + 0.036 * (i % 5)
            s.add(at - 0.035, sample("catch", speed, 0, 0.197, (130, 3600)), -23.5, side)
            start = 0.31 + (i % 4) * 0.52
            x = sample("board", 1, start, start + span, (106, 2650))
            s.add(at, x, -25.1, side, 0.086, 0.112, 0.12)
            for j in range(1, 8):
                u = np.arccos(1 - 2 * j / 8) / np.pi
                k = 0.93 + 0.034 * ((i + j * 3) % 5)
                tooth = sample("catch", k, 0.022, 0.09, (230, 2620))
                s.add(at + u * span - 0.01, tooth, -34 + 3.7 * np.sin(np.pi * u), side, 0.002, 0.037, 0.06)
            s.thump(end, 157 + i, -22.6, side, 0.045)
            s.add(end - 0.022, sample("marble", 0.74, 0, 0.12, (153, 2460)), -23, side)
        else:
            # Short free run, then one audible contact with the next socket.
            pan = {3: 0.04, 5: 0.18, 8: 0.24, 11: 0.32, 13: .11, 14: .07,
                   16: .21, 17: .19, 18: .41, 19: .22, 22: .26, 23: .45}[i]
            start = 0.11 + 0.11 * (i % 12)
            x = sample("roll", 1, start, start + span, (85, 4800))
            s.add(at, np.tanh(16 * x), -21.5, (pan, side), 0.052, 0.086)
            s.add(at - 0.016, sample("marble", 1.21, end=0.123), -26.8, pan)
            s.add(end - 0.024, sample("marble", 0.91 + 0.04 * (i % 4)), -19.8, side)
            s.thump(end, 131, -24.1, side, 0.062)
            if cue["action"] == "bell":
                s.ring(end, 74, -17.9, side, 2.18)
                s.ring(end + 0.015, 86, -23.9, side, 1.58)
                s.ring(end + 0.037, 93, -28.8, side, 1.18)


def puzzle(s):
    wheels(s, "july")
    # Wind moves across the glass as the landscape comes into focus.
    s.gleam(78.44, 1.55, -29.2, (0.28, 0.09), 81, 5)
    s.gust(79.44, -25, (0.33, -0.17), 0.61, (185, 3100))
    # The train pulls away over the viaduct. Keep the last rush of air
    # with the red plane, leaving the final piano decay free.
    for i, at in enumerate((79.81, 80.31, 80.87, 81.36)):
        sign = 1 if i % 2 else -1
        s.gust(at, (-25.7, -24.2, -24.6, -21.5)[i], (0, sign * 0.66), (0.94, 1.04, 1.14, 1.08)[i])


def soundtrack(base):
    # The old sketch supplies the steam train, room tone and low impacts.
    # Clear its scratch cues where the close recordings take their place.
    x = np.arange(len(base)) / sr - 2
    base *= np.interp(
        x,
        [0, 6, 7, 13.5, 15, 20, 26, 29, 32, 32.91, 33.4, 55.99, 56.3, 64, 70, 76, 79, 82],
        [
            1,
            1,
            0.47,
            0.5,
            0.39,
            0.36,
            0.58,
            0.85,
            0.57,
            0.58,
            0,
            0,
            0.42,
            0.37,
            0.36,
            0.33,
            0.54,
            0.62,
        ],
    )[:, None]
    for i, scene in enumerate((match, investigation, globe, petition, processor, puzzle)):
        scene(Track(base, 1001 + i))
    return base


def verify(music, fx):
    """A full mix can pass loudness checks even if a whole scene loses its effects.

    Test the stems separately, folded down to mono and band-limited to
    reveal contacts that only have bass or disappear under the strings.
    """
    orchestra, effects = (filter_band(x.mean(axis=1), 220, 7000) for x in (music, fx))
    cues = [
        ("signal", 3 * beat, 0.15),
        ("train", 4 * beat, 4.9),
        *(("scoreboard", k * beat, 0.35) for k in (18, 22, 26)),
        *(("kick", k * beat, 0.17) for k in (33, 35, 37, 39, 41)),
        ("crowd", 19.3, 0.81),
        ("spiral", 21.37, 3.45),
        ("spark", 25.53, 0.63),
        ("pane", entry["impact"], 0.33),
        ("shards", entry["impact"] + 0.36, 0.51),
        ("wheel", entry["contact"], 0.4),
        ("bolts", entry["unbolt"], 0.31),
        ("swing", entry["swing"] + 0.33, 0.41),
        ("open", entry["open"], 0.47),
        ("terminal", terminal["alert"], 0.42),
        ("typing", terminal["keys"][0], terminal["keys"][-1] - terminal["keys"][0]),
        *(("refusal", at, 0.32) for at in terminal["refusals"]),
        ("local", terminal["switch"], 0.27),
        *(("timeline", at, 0.26) for at in trace),
        ("screen", 49.98, 0.47),
        *(("glass", at, 0.26) for at in contacts),
        ("signals", armillary["firstDownloadBeat"] * beat, 1.75),
        ("letter", 57.3, 1.57),
        ("signatures", 58.9, 2.5),
        ("underline", 61.5, 1.1),
        ("original circuit", 64, 1.29),
        ("new circuit", 65.64, 1.06),
        ("pins", 66.79, 1.2),
        ("building lights", 68, 0.94),
        ("pivot", 70.21, 0.8),
        *((cue["action"], cue["at"], cue["duration"] + 0.09) for cue in puzzle_cues["july"]),
        ("reflection", 79.20, 0.44),
        ("planes", 79.8, 1.72),
    ]
    for name, start, duration in cues:
        samples = slice(round(sr * start), round(sr * (start + duration)))
        bed, cue = [10 * np.log10(1e-15 + np.mean(x[samples] ** 2)) for x in (orchestra, effects)]
        if cue < max(-36, bed - 13):
            raise ValueError(f"{name} at {start:.3f} s: effects {cue:.1f} dBFS, music {bed:.1f} dBFS")
    print(f"Checked {len(cues)} July cues against the orchestra in mono")
