# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Record 53 bars over July's closing chord and mix the August effects."""

import argparse
import json
import runpy
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

import numpy as np

band = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("august-orchestra.py"))))
s, fx, cues, beat, sr = band.s, band.fx, band.cues, band.beat, band.sr
start, duration = s.JULY + s.DURATION, 93
out = s.ROOT / "working/august"
mix = out / "mix"
raw = ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"]
marks = [0, 6, 12, 20, 26, 32, 38, 46, 52, 58, 65, 71, 77, 85, 92]
save = band.july.parts.save
sample = fx.sample
light = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("august-light.py"))))


def pause(f):
    # Three of the 25 machines continue to run. Each other fan
    # coasts along the same decay curve as its lit blades in board.ts.
    start = 51.32
    t = fx.seconds(7)
    rotors = np.zeros((2, len(t)))
    for i in range(25):
        row, col = divmod(i, 5)
        offset = ((row+col)*beat*.36+.055*(row%2))*.35
        spin = t + start - cues["pause"] - offset
        stopped = (row != 4 or col > 1) and i != 9
        speed = np.exp(-4.2*np.maximum(0,spin)) if stopped else np.ones_like(t)
        ph = np.cumsum((117+.84*i)*speed)*fx.tau/sr
        # Separate the whir from the air pressure. As the motor loses
        # power, a trace of turbulence lingers against the grille.
        blade = np.cos(2*ph+1.5*i) + .51*np.cos(4*ph+.41*i)
        rotors[0 if col < 2 else 1] += speed**.54 * blade
    age = t+start-cues["pause"]
    slow = fx.ease((age+.06)/1.34)
    fan = f.air(t, 55, 840) + .18*f.air(t, 1900, 3500)
    f.add(start, fan*(1-.72*slow), -30.6, .18, .84, .67)
    for side, layer in zip((-.12,.41),rotors,strict=True):
        f.add(start, fx.filter_band(layer,94,1540), -38.1, side, .93, .87)
    # Short, filtered eddies as the faster blades wind down.
    air = fx.filter_band(fan,175,698)
    for offset, side, hz in ((.03, -.06, 861), (.34, .46, 723)):
        w = fx.seconds(1.67)
        speed = np.exp(-2.7*np.maximum(0,w-.58))
        phase = fx.tau*np.cumsum(hz*speed)/sr
        coast = air[:len(w)]*(.43 + np.sin(phase))
        f.add(cues["pause"]+offset-.58, coast*speed**.48, -34, side, .43, .31, .152)
    # A miniature contactor inside the panel, followed by the audible
    # wind-down. Leave the line on the remaining three motors.
    t = fx.seconds(.111)
    closure = fx.filter_band(fan[:len(t)], 271, 2853)*np.exp(-t/.009)
    f.add(cues["pause"], closure, -29.7, .16, .003, .032, .09)


def race(f):
    # The toe stays grounded for 40.2 percent of a step (stride.ts).
    # Alternate near and far feet and drift right with the tracking camera.
    interval = beat/2
    stance = .402*interval
    tread = str(s.ROOT/"art/august/foley/tread")
    # Onsets picked from the different left and right landings in the
    # location take. The cloth and toe brush after each have another arc.
    strikes = (.334, .732, 1.07, 1.459, 1.804, 2.161, 2.506, 2.871)
    g = fx.Track(f.bus, 82617)
    for i in range(28):
        at = cues["foot"] + i*interval
        close = min(1, i/4, (28-i)/5)
        side = .066 + .246*fx.ease((at-64.05)/6.38)
        level = -32.3 + 7.16*close + .85*(i%2) + g.rng.uniform(-.91,.69)
        strike = strikes[(i+2*(i//8))%8]
        rate = f.rng.uniform(1.12,1.34)
        foot = sample(tread, rate, strike-.034, strike+.122, (95, 3680))
        g.add(at-.034/rate, foot, level-.95, side, .004, .049, .12)
        t = fx.seconds(.163)
        # Lower resonance from the running surface, short enough to
        # leave room for grit coming free just behind the toe.
        rubber = g.air(t, 81, 630)
        rubber += .19*np.sin(fx.tau*t*(126+i%2*11))
        g.add(at, rubber*np.exp(-t/.039), level-4.7, side, .005, .061, .119)
        t = fx.seconds(.117)
        brush = g.air(t, 694, 4370)*np.sin(t*23)**2
        g.add(at+stance-.068, brush, level-16.7, (side,side-.095), .031, .061, .043)
        # The unloaded joint only spins once the tread lifts clear.
        lift = fx.seconds(.14)
        rotor = f.air(lift, 650, 2600)
        servo = rotor + .1*np.sin(2*np.pi*(570*lift+1220*lift**2))
        g.add(at+stance, servo, -42+6*close, side, .041, .078, .065)


def translated(f, at, key, db, side, span, instrument):
    # One close recorded note, played in the same room as the strings.
    bank = band.orch.banks[instrument]
    pitch = min(bank, key=lambda n: abs(key-n))
    x, lead = band.orch.source(bank[pitch][0])
    rate = 2**((key-pitch)/12)
    samples = np.interp(fx.seconds(span)*sr*rate, np.arange(len(x)), x.mean(axis=1), right=0)
    f.add(at-lead/(rate*sr), samples, db, side, .003, span*.38, .25)


def effects():
    f = fx.Track(np.zeros((sr * (duration + 2), 2)), 8013)
    # Pick up the same wheel recording as July. Follow the engine from
    # the near left abutment until the exhaust disappears into the haze.
    train = s.u.Locomotive(f.bus, -2, 0)
    train.play(-0.22, "rolling", 4.1, 5.87, -28.8, (-0.41, 0.19), 0.62, 3.42, 0.96, (83, 2170))
    for i, offset in enumerate((0.024, 0.49, 0.94, 1.36, 1.78) * 2):
        train.play(
            0.4 + i * beat,
            "exhaust",
            offset,
            0.315,
            -35.4 - i * 1.07,
            -0.36 + i * 0.056,
            0.036,
            0.154,
            1.04,
            (128, 2500),
        )
    # Wind beyond the carriage. A distinct glint at each day's marker.
    f.gust(0.82, -24, (0.67, -0.32), 0.51, (75, 4600))
    f.gleam(1.22, 3.62, -34.7, (0.02, 0.28), 62, 7)
    # The final pair closes the two triangles on opposite sides of
    # the new star. Preserve all ten note starts and the existing pitches.
    for i, t in enumerate(cues["results"]):
        side = (-.18+.074*i) if i < 8 else (-.385,.39)[i-8]
        accent = 5.8 if i >= 8 else 0
        f.ring(
            t,
            (74, 76, 78, 81, 83, 81, 79, 78, 76, 81)[i],
            -36.3 + (0.7 if i % 2 else 0) + accent,
            side,
            0.56,
        )
    f.gust(5.88, -26, (-0.29, 0.22), 0.86)
    f.gleam(6.3, 3.49, -34, 0.24, 62, 7)
    # Small wind puffs feed the three forecast markers. The pitch
    # comes from the wind resonating at each note of the figure.
    wind = sample("air", .78, .18, .52, (520,4150))
    for i, t in enumerate(cues["days"]):
        reed = wind[i*3800:i*3800+12500]*np.exp(-fx.seconds(12500/sr)*16)
        f.resonate(t, (81,86,93)[i], -28.7-.42*i, .26+.09*i, .94, reed,
                   [(1,1,.19),(1.006,.57,.13),(2,.21,.091),(3.01,.085,.071)], .084)
    f.gust(11.96, -25, (0.37, 0.02), 0.64)
    for i, t in enumerate(cues["workers"]):
        f.add(t - 0.022, sample("switch", 0.86 + 0.068 * i), -29.8, 0.1 + i * 0.098)
    # The leaves fan left from the binding at the top of the calendar.
    for k in range(cues["sheets"]):
        u = k / (cues["sheets"] - 1)
        t = cues["flip"] + u * (cues["stop"] - cues["flip"])
        f.add(
            t - 0.052,
            sample("sheet", f.rng.uniform(1.27, 1.72), 0.08, 0.82),
            -31.35 + 3.3 * u,
            (0.33, -0.4),
            room=0.085,
        )
    f.add(cues["stop"] + 0.12, sample("catch", 0.83), -26.4, 0.33)
    f.gust(20.03, -26, (0.52, -0.27), 0.76)
    f.gleam(20.3, 3.54, -30.7, (0.07, 0.45), 66, 8)
    # The beam climbs between two points on the glass. Let the high
    # spatial reflection linger a little longer than the direct sound.
    for i, (t, key) in enumerate(zip(cues["starlight"], (81,86), strict=True)):
        rub = sample("graphite", .74+i*.14, .228+1.14*i, .322+1.14*i, (680,6000))
        f.resonate(t, key, -27.5, (.24,.46), 1.48, rub,
                   [(.998,.73,.33),(1.002,.8,.39),(3.018,.23,.17),(5.02,.084,.12)], .015)
    # The projector has its own quiet motor, out of the violins' range.
    f.add(cues["edit"], sample("switch", 0.78), -27.5, 0.34)
    roll = fx.seconds(5.02)
    pitch = 2 * np.pi * np.cumsum(36 + 26 * fx.ease(roll / 1.8)) / sr
    motor = (0.68 + 0.32 * np.cos(pitch * 0.28)) * f.air(roll, 137, 1720) + 0.08 * np.sin(pitch * 2)
    f.add(cues["edit"], motor, -33.9, 0.18, 0.49, 0.54)
    f.gust(cues["projector"], -26, (-0.20, 0.43), 0.72)
    f.gust(31.94, -28, (0.27, -0.15), 1.17)
    # Three signs and three notes of G major. The second sign carries
    # both English words “to meet”. Keep a beat free for the answering paw.
    greeting = cues["greeting"]
    recognitions = [
        greeting["start"] + stroke / greeting["speed"] + greeting["recognition"]
        for stroke in greeting["strokes"]
    ]
    for i, t in enumerate(recognitions):
        # A small harp note answers each gesture, always in G major.
        translated(f, t, (79,83,86)[i], -31.4+i*.87, .08, .59+i*.22, "harp")
    f.gust(recognitions[-1] + 1.04, -37.1, (0.49, 0.37), 1.63, (385, 3650))
    f.gust(38.05, -28.4, (0.42, -0.14), 0.81, (150, 2200))
    f.add(45.94, sample("sheet", 0.74), -27.8, (-0.28, 0.44))
    light.payroll(f, fx, cues)
    f.gleam(cues["lens"], 2.77, -34, (0.14, 0.53), 59, 5)
    pause(f)
    f.gust(cues["return"], -27, (-0.2, 0.34), 0.65)
    f.add(58.18, sample("switch", 0.92), -26.5, 0.23)
    for i in range(9):
        f.ring(
            band.puzzle(134 + 0.5 * i),
            (74, 76, 78, 81, 78, 81, 86, 88, 86)[i],
            -32.2 + 0.49 * i,
            0.18 + 0.05 * (i % 5),
            0.61,
        )
    f.add(cues["board"] - 0.06, sample("catch", 1.31), -25.2, 0.36)
    f.gust(cues["zoom"] + 0.48, -26.4, (0.3, 0.16), 1.16, (96, 3120))
    fx.wheels(f, "august")
    f.gust(65.05, -24.6, (0.11, 0.42), 0.79)
    f.add(64.62, sample("stands", 1.016, band=(139, 6000)), -25.7, (-0.4, 0.29), 0.87, 1.55)
    race(f)
    f.gust(cues["finish"], -22.4, (-0.41, 0.67), 1.65)
    chip = cues["chip"]
    for i, t in enumerate((chip["start"], chip["again"])):
        sec = (chip["first"] if not i else chip["next"]) / chip["rate"]
        f.add(t - 0.023, sample("switch", 0.8 + 0.32 * i), -27.2, 0.28)
        f.gleam(t, sec, -28.7, (0.48, -0.12), 62, 12)
        # Current drains through the chip when the clock stops. Let a
        # little of the pitched trace survive in a soft relay release.
        hit = t+sec
        edge = sample("spark",1.05+i*.29,.186+.279*i,.30+.279*i,(520,6740))
        f.add(hit-.009,edge,-33.9,(.13,.36),.008,.065,.085)
        f.resonate(hit,(81,88)[i],-26.7,.37,.79,edge,
                   [(1,1,.19),(.501,.43,.157),(2.003,.22,.071),(3.94,.11,.046)],.011)
    f.add(74.15, sample("dial", -1.8, 0, 1.18), -26.1, (0.2, 0.46), 0.054, 0.072)
    f.gust(77, -25.2, (0.4, -0.18), 0.54, (60, 2060))
    light.network(f, fx, cues)
    f.gust(84.98, -30, (-0.22, 0.29), 0.57, (96, 1700))
    # The hospital image is quiet. No monitor warning or victory flourish.
    f.gleam(86.31, 2.48, -32.4, 0.51, 62, 7)
    f.gleam(88.19, 2.01, -34.4, 0.2, 69, 5)
    f.gust(90.24, -30, (0.56, -0.06), 0.52, (195, 4400))
    # Hold the pitch as a soft piano reflection, away from the glints of
    # the network, with only the front of the note audible at the cut.
    translated(f, cues["focus"]+.2, 86, -31.1, (.27,.09), 1.47, "piano-soft")
    return f.bus


def scan(audio, desk):
    def power(x):
        return 10 * np.log10(max(np.mean(x * x), 1e-14))

    for a, b in zip(marks, marks[1:]):
        part = audio[(a + 2) * sr : (b + 2) * sr]
        floor = np.min(np.mean(part.reshape(-1, sr // 10, 2) ** 2, axis=1))
        mono = power(part.mean(axis=1)) - power(part)
        foley = power(desk[(a + 2) * sr : (b + 2) * sr].mean(axis=1))
        print(
            f"{a:2d}–{b:2d}s    floor {10 * np.log10(floor):5.1f}   mono {mono:+.2f}   foley {foley:.1f} dB"
        )
        assert floor > fx.gain(-41) ** 2 and mono > -5 and foley > -54
    assert np.max(abs(audio[-sr // 50 :])) < fx.gain(-80)


def waveform(music):
    # One cell per 20 ms of this score, including both channels. Only
    # the envelope ships, so scrubbing the film doesn't need Web Audio.
    track = music[28 * sr : 34 * sr].reshape(300, -1, 2)
    rms = np.sqrt(np.mean(track**2, axis=(1, 2)))
    levels = np.rint(255 * np.clip(rms / np.percentile(rms, 99.7), 0, 1) ** 0.7).astype(int)
    (s.ROOT / "art/august/waveform.json").write_text(json.dumps(levels.tolist()) + "\n")


def check_crossing(track):
    # Catch an ending that dies away just before August, even when the
    # chapter as a whole passes the loudness check. Listen in mono too.
    section = track[(start - 4) * sr : (start + 2) * sr].mean(axis=1)
    db = 10 * np.log10(np.maximum(1e-12, (section.reshape(12, -1) ** 2).mean(axis=1)))
    before, crossing, after = db[:4].mean(), db[7], db[8:].mean()
    print(f"July {before:.1f} dBFS, last half-second {crossing:.1f}, August {after:.1f}")
    assert min(before, after) - 2 < crossing < max(before, after) + 2
    assert max(abs(np.diff(db[6:10]))) < 3


def join(x):
    previous = s.j.decoded(s.ROOT / "working/july/score.wav")
    assert len(previous) == start * sr
    full = np.zeros(((start + duration) * sr, 2), dtype="<f4")
    full[: len(previous)] = previous
    before = (start - 2) * sr
    full[before:] += x
    assert np.array_equal(full[:before], previous[:before])
    public = s.ROOT / "public/august"
    public.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out) as folder:
        wav, aac = Path(folder) / "score.wav", Path(folder) / "score.m4a"
        save(wav, full)
        del full
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(wav),
                "-c:a",
                "aac",
                "-profile:a",
                "aac_low",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                str(aac),
            ],
            check=True,
        )
        for path in wav, aac:
            data = s.j.decoded(path)
            assert len(data) == (start + duration) * sr
            check_crossing(data)
            if path == wav:
                assert np.array_equal(data[:before], previous[:before])
            del data
            for seek in (0, start):
                level, span, peak = s.o.meter(["-ss", str(seek), "-i", str(path)])
                print(path.name, seek, level, "LUFS", span, "LU", peak, "dBTP", flush=True)
                assert -19.2 < level < -16.8 and peak < -1
        wav.replace(out / wav.name)
        aac.replace(public / aac.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--master", action="store_true")
    parser.add_argument("--cache-music", action="store_true")
    args = parser.parse_args()
    mix.mkdir(exist_ok=True, parents=True)
    cache = mix / "session.npy"
    music = np.load(cache) if args.cache_music else band.music()
    assert len(music) == (duration + 2) * sr, "Refresh the orchestra without --cache-music"
    if not args.cache_music:
        np.save(cache, music)
    waveform(music)
    foley = effects()
    # Hold the approved orchestral level when the wheel sounds change.
    # Re-measuring all 53 bars to tenths of a LU changed the July overlap.
    audio = band.july.limited(music + foley, 0.5)
    scan(audio, foley)
    for label, track in [("August", audio), ("Music", music), ("Foley", foley)]:
        save(mix / (label + ".wav"), track[2 * sr :])
    save(mix / "bridge.wav", audio[: 2 * sr])
    if args.master:
        join(audio)
