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
    for i, t in enumerate(cues["results"]):
        f.ring(
            t,
            (74, 76, 78, 81, 83, 81, 79, 78, 76, 81)[i],
            -36.3 + (0.7 if i % 2 else 0),
            -0.18 + 0.074 * i,
            0.56,
        )
    f.gust(5.88, -26, (-0.29, 0.22), 0.86)
    f.gleam(6.3, 3.49, -34, 0.24, 62, 7)
    for i, t in enumerate(cues["days"]):
        f.ring(t, (81, 86, 93)[i], -27 + i, 0.26 + 0.09 * i, 0.87)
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
    for t, key in zip(cues["starlight"], (81, 86)):
        f.ring(t, key, -26, 0.39, 1.29)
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
        f.ring(t, (79, 83, 86)[i], -32.7 + i * 1.12, 0.08, 0.53 + i * 0.27)
    f.gust(recognitions[-1] + 1.04, -37.1, (0.49, 0.37), 1.63, (385, 3650))
    f.gust(38.05, -28.4, (0.42, -0.14), 0.81, (150, 2200))
    for i, t in enumerate(cues["compare"]):
        f.add(t, sample("graphite", 0.78 + i * 0.11, 0.23, 1.54), -28.6, (0.13, 0.45), 0.114, 0.138)
    f.add(45.94, sample("sheet", 0.74), -27.8, (-0.28, 0.44))
    f.add(cues["ink"], sample("graphite", 0.87, 0.11, 1.51), -28.6, (0.08, 0.52), 0.082, 0.12)
    f.gleam(cues["lens"], 2.77, -34, (0.14, 0.53), 59, 5)
    # The ventilation slows as the selected machines go dark.
    t = fx.seconds(7)
    q = fx.ease((t - 2) / 3.6)
    fan = f.air(t, 55, 840) + 0.18 * f.air(t, 1900, 3500)
    phase = 2 * np.pi * np.cumsum(123.47 - 49 * q) / sr
    f.add(
        51.32,
        (fan * (1 + 0.11 * np.sin(0.31 * phase)) + 0.09 * np.sin(phase) + 0.047 * np.cos(3 * phase))
        * (1 - 0.93 * q),
        -29.7,
        0.18,
        0.82,
        0.63,
    )
    f.add(cues["pause"] - 0.03, sample("bolts", 0.75, 0.15, 1.23, band=(61, 2600)), -25.5, 0.46)
    f.thump(53.91, 77, -24, 0.35, 0.24)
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
    for i in range(28):
        t = cues["foot"] + i * beat / 2
        v = min(1, min(i / 3, (28 - i) / 4))
        side = 0.2 + 0.013 * i
        f.add(
            t - 0.018,
            sample("kick" + str(1 + i % 5), f.rng.uniform(1.02, 1.24), 0, 0.18, band=(86, 1840)),
            -32.6 + 8 * v + 0.7 * (i % 2),
            side,
            0.005,
            0.068,
            0.12,
        )
        f.thump(t, 112 + 13 * (i % 2), -38 + 11 * v, side, 0.041)
        # The unloaded ankle motor only spins on the upward swing.
        lift = fx.seconds(0.14)
        servo = f.air(lift, 650, 2600) + 0.1 * np.sin(2 * np.pi * (570 * lift + 1220 * lift**2))
        f.add(t + 0.069, servo, -41 + 6 * v, side, 0.045, 0.087, 0.065)
    f.gust(cues["finish"], -22.4, (-0.41, 0.67), 1.65)
    chip = cues["chip"]
    for i, t in enumerate((chip["start"], chip["again"])):
        sec = (chip["first"] if not i else chip["next"]) / chip["rate"]
        f.add(t - 0.023, sample("switch", 0.8 + 0.32 * i), -27.2, 0.28)
        f.gleam(t, sec, -28.7, (0.48, -0.12), 62, 12)
        f.ring(t + sec, (81, 88)[i], -26.6, 0.37, 0.77)
    f.add(74.15, sample("dial", -1.8, 0, 1.18), -26.1, (0.2, 0.46), 0.054, 0.072)
    f.gust(77, -25.2, (0.4, -0.18), 0.54, (60, 2060))
    # Narrow, uneven signal bursts across the hall, no musical reward.
    for i in range(19):
        t = cues["contact"] + (i / 19) ** 0.77 * 3.38
        f.add(
            t,
            sample("spark", f.rng.uniform(0.68, 1.44), 0, 0.21, band=(198, 1850)),
            -40.7 + f.rng.uniform(-2, 3),
            f.rng.uniform(-0.64, 0.64),
            0.014,
            0.054,
        )
    f.gleam(78.82, 3.78, -34.8, (0.1, 0.52), 54, -7)
    f.thump(cues["joined"], 63, -24.1, 0.12, 0.38)
    f.gust(84.98, -30, (-0.22, 0.29), 0.57, (96, 1700))
    # The hospital image is quiet. No monitor warning or victory flourish.
    f.gleam(86.31, 2.48, -32.4, 0.51, 62, 7)
    f.gleam(88.19, 2.01, -34.4, 0.2, 69, 5)
    f.gust(90.24, -30, (0.56, -0.06), 0.52, (195, 4400))
    f.ring(cues["focus"] + 0.2, 86, -30, 0.27, 1.49)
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
