# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check the score and recording after uv run tools/october-orchestra.py."""
import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np

band = SimpleNamespace(**runpy.run_path(str(Path(__file__).resolve().parents[1]/"tools/october-orchestra.py")))
clock, sr = band.clock, band.sr
shots = {shot["id"]: shot["start"] for shot in band.sheet["shots"]}
assert len(shots) == len(band.sheet["shots"]) == 30
assert len(band.bars) == 187 and set(band.bars) <= set(band.notes)
assert band.sheet["start"] == 873 and clock(748) == band.duration == 299

# September hands off at 144. The long flight and final return to the
# satellite stay on 150. The conductor shares the time changes across bars.
intervals = np.diff([clock(i) for i in range(749)])
assert np.allclose(intervals[:12], 60/144)
for a, b in ((12, 49), (76, 192), (204, 244), (408, 748)):
    assert np.allclose(intervals[a:b], .4)
assert .36 < min(intervals) and max(intervals) < .425
assert np.max(abs(np.diff(intervals[12:]))) < .008
for bar, shot, offset in [
    (0, "satellite", 0), (8, "firefly", 0), (12.375, "library", 0),
    (16, "library", 6), (19, "deluge", 2), (24, "deluge", 10), (28, "hours", .4),
    (36, "colors", 4.2), (40, "witness", -.4), (48, "moonrise", 3.4),
    (51, "strip", 0), (56, "strip", 8), (61, "withdrawal", 0), (67, "storm", 0),
    (72.5, "ultraviolet", 0), (78, "monitor", 0), (83.5, "physics", 0),
    (89, "tip", 0), (93.5, "printer", 0), (98, "letter", 0), (102, "scion", 0),
    (106.375, "cornhole", 0), (110.75, "patient", 0), (117, "hiring", 0),
    (121.375, "php", 0), (127.625, "diagnosis", 0), (135.125, "filing", 0),
    (140.125, "pandoc", 0), (149, "eth", 4.2), (155, "eth", 13.8),
    (161, "genie", .4), (165.125, "coin", 0), (172.625, "carbon", 0),
    (177, "aurora", 0),
]:
    assert np.isclose(clock(4*bar), shots[shot]+offset), (bar, shot)


def line(bar):
    return [(q % 4, n, d) for q, n, d in band.tune if q//4 == bar]


# Four statements of the same melody. Count the final leap in the
# piano statement and the full orchestra's literal twofold augmentation.
launch = line(0)
assert launch == line(177)
assert line(13) == [(beat, n-12, d) for beat, n, d in launch]
assert line(14)[0][1] == 74
assert line(24) + [(beat+4, n, d) for beat, n, d in line(25)] == [
    (2*beat, n, 2*d) for beat, n, d in launch
]
assert line(26)[0][1] == 86
assert line(56) == line(24)
assert all(not line(bar) for bar in (*range(89, 94), *range(155, 159)))
for i, bar in enumerate((181, 182, 183)):
    assert line(bar)[0][0] == 1
    assert np.isclose(clock(4*bar), shots["aurora"]+6.4+i*1.6)
assert line(186) == [(0, 74, 4)]

pickup = band.s.j.decoded(band.out/"bridge.wav")
music = band.s.j.decoded(band.out/"October-Music.wav")
assert pickup.shape == (2*sr, 2) and music.shape == (band.duration*sr, 2)
assert np.isfinite(music).all() and np.max(abs(music)) < .52
assert np.max(abs(pickup[:sr//2])) == 0 and np.max(abs(pickup[-sr//2:])) > .02
assert np.max(abs(music[0]-pickup[-1])) < .04
assert np.max(abs(music[-sr//50:])) == 0
mono = music.mean(axis=1)
for start, end in zip(shots.values(), [*list(shots.values())[1:], band.duration]):
    x = music[start*sr:end*sr]
    if start:
        assert np.max(abs(x[0]-music[start*sr-1])) < .04, start
    assert np.mean(x.mean(axis=1)**2) > .5*np.mean(x**2) > 1.e-5, start
    assert np.mean((x[:, 0]-x[:, 1])**2) > 1.e-5, start
# Even in the intake of breath we should still hear the room.
assert np.min(np.mean(mono[:-sr].reshape(-1, sr//10)**2, axis=1)) > 2.e-6


def power(start, end):
    return np.mean(music[round(start*sr):round(end*sr)]**2)


# Check the first piano key, the whole wave and the book in the second
# half against their approaches. Preserve space for the three corrections,
# the false report, and the quotation about the fifty papers.
assert power(18, 19) > 40*power(20, 20.8)
assert power(21, 23) > 5*power(20, 20.8)
assert power(31, 34) > 2.5*power(26, 28)
for mark in (39, 238.2):
    assert power(mark, mark+.24) > 5*power(mark-.23, mark-.04), mark
assert power(39, 45) > 1.45*power(31, 37)
assert power(71, 82) > 1.6*power(51.8, 58.2)
assert power(90, 95) > 2*power(82, 85.2)
assert power(90, 95) > 6*power(98, 107)
assert power(152, 156) > 3*power(143, 150)
assert power(224, 234) > 2*power(194, 204)
assert power(257, 260) > 3*power(248, 254)
assert power(283, 298) > 3*power(248, 254)

# Make sure the notes themselves survive the downmix on a single speaker.
# Check the launch, exposed piano, tutti and closing return independently.
for bar, count in ((0, 4), (13, 5), (24, 5), (177, 4)):
    start = next(i for i, (q, _, _) in enumerate(band.tune) if q == 4*bar)
    for q, n, d in band.tune[start:start+count]:
        a, z = clock(q), clock(q+d)
        part = mono[round(sr*(a+.12*(z-a))):round(sr*(a+.87*(z-a)))]
        hz = np.fft.rfftfreq(len(part), 1/sr)
        power_spectrum = abs(np.fft.rfft(part*np.hanning(len(part))))**2
        pitch = 440*2**((n-69)/12)
        fundamental = power_spectrum[abs(hz-pitch) < pitch*.022].sum()
        assert fundamental > .025*power_spectrum[(hz > 225) & (hz < 1470)].sum(), (a, n)

loudness, dynamic_range, peak = band.o.meter(["-i", str(band.out/"October-Music.wav")])
assert -19.1 <= loudness <= -18.3 and dynamic_range >= 8 and peak <= -5.7
print(f"October, {len(shots)} shots. {loudness} LUFS, {dynamic_range} LU range, {peak} dBTP.")
