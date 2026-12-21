# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check October's performance after uv run tools/october-orchestra.py."""
from pathlib import Path
import runpy
from types import SimpleNamespace

import numpy as np

band = SimpleNamespace(**runpy.run_path(str(Path(__file__).resolve().parents[1]/"tools/october-orchestra.py")))
clock, sr = band.clock, band.sr
shots = {shot["id"]: shot["start"] for shot in band.sheet["shots"]}
assert len(band.bars) == 137 and set(band.bars) <= set(band.notes)
assert band.sheet["start"] == 873 and clock(548) == band.duration == 219
for bar, shot in [(0, "satellite"), (8, "firefly"), (18, "strip"), (107, "genie"), (127, "aurora")]:
    assert clock(bar*4) == shots[shot]
intervals = np.diff([clock(i) for i in range(549)])
assert np.allclose(intervals[:12], 60/144)
assert np.allclose(intervals[12:72], .4) and np.allclose(intervals[96:], .4)
assert np.isclose(intervals[72:96].sum(), 9.2)
assert min(intervals) >= .375 and abs(np.diff(intervals[70:98])).max() < .005


def line(bar):
    return [(q % 4, pitch, length) for q, pitch, length in band.tune if q//4 == bar]


assert np.isclose(clock(24*4), shots["withdrawal"] + .2)
assert line(0) == line(127)
assert all(not line(bar) for bar in (44, 45, 46, 47, 48, 121, 122, 123, 124))
# The receiver has the first beat to itself at each line of the poem.
for i, bar in enumerate((131, 132, 133)):
    assert line(bar)[0][0] == 1
    assert np.isclose(clock(4*bar), shots["aurora"]+6.4+i*1.6)
assert line(136) == [(0, 74, 4)]
pickup = band.s.j.decoded(band.out/"bridge.wav")
music = band.s.j.decoded(band.out/"October-Music.wav")
assert pickup.shape == (2*sr, 2) and music.shape == (band.duration*sr, 2)
assert np.isfinite(music).all() and np.max(abs(music)) < .85
assert np.max(abs(pickup[:sr//2])) == 0 and np.max(abs(pickup[-sr//2:])) > .02
assert np.max(abs(music[-sr//50:])) == 0
for start, end in zip(shots.values(), [*list(shots.values())[1:], band.duration]):
    x = music[start*sr:end*sr]
    assert np.mean(x.mean(axis=1)**2) > .5*np.mean(x**2) > 1.e-5
    assert np.mean((x[:, 0]-x[:, 1])**2) > 1.e-5


def power(start, end):
    return np.mean(music[start*sr:end*sr]**2)


# Keep both downbeats with the picture. The anticipatory dip is shorter
# than a quarter, leaving room for a lighter phrase under the quotation.
for bar, mark in ((16, 25.8), (104, 166.2), (121, 193.4)):
    assert np.isclose(clock(4*bar), mark)
    if bar == 121:
        continue
    before = music[round((mark-.23)*sr):round((mark-.04)*sr)]
    after = music[round(mark*sr):round((mark+.24)*sr)]
    assert np.mean(after**2) > 5*np.mean(before**2)
assert power(27, 29) > 1.38*power(20, 22)
assert power(201, 203) > 3*power(196, 199)

assert power(152, 162) > 2*power(38, 48)
assert power(203, 218) > 2*power(193, 200)
print("October's score covers all 27 shots, from the pickup to the last D.")
