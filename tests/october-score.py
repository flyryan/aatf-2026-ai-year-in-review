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
assert len(band.bars) == 133 and set(band.bars) <= set(band.notes)
assert band.sheet["start"] == 873 and clock(532) == band.duration == 213
for bar, shot in [(0, "satellite"), (3, "firefly"), (13, "strip"), (108, "genie"), (128, "aurora")]:
    assert clock(bar*4) == shots[shot]
assert np.allclose(np.diff([clock(i) for i in range(533)]), [60/144]*12 + [.4]*520)


def line(bar):
    return [(q % 4, pitch, length) for q, pitch, length in band.tune if q//4 == bar]


assert np.isclose(clock(19*4), shots["tao"] + .6)
assert line(0) == line(128)
assert all(not line(bar) for bar in (45, 46, 47, 48, 49, 122, 123, 124, 125))
assert line(132) == [(0, 74, 4)]
pickup = band.s.j.decoded(band.out/"bridge.wav")
music = band.s.j.decoded(band.out/"October-Music.wav")
assert pickup.shape == (2*sr, 2) and music.shape == (213*sr, 2)
assert np.isfinite(music).all() and np.max(abs(music)) < .85
assert np.max(abs(pickup[:sr//2])) == 0 and np.max(abs(pickup[-sr//2:])) > .02
assert np.max(abs(music[-sr//50:])) == 0
for start, end in zip(shots.values(), [*list(shots.values())[1:], 213]):
    x = music[start*sr:end*sr]
    assert np.mean(x.mean(axis=1)**2) > .5*np.mean(x**2) > 1.e-5
    assert np.mean((x[:, 0]-x[:, 1])**2) > 1.e-5


def power(start, end):
    return np.mean(music[start*sr:end*sr]**2)


# Keep both downbeats with the picture. The anticipatory dip is shorter
# than a quarter, leaving room for a lighter phrase under the quotation.
for bar, mark in ((11, 17.8), (105, 168.2), (122, 195.4)):
    assert np.isclose(clock(4*bar), mark)
    if bar == 122:
        continue
    before = music[round((mark-.23)*sr):round((mark-.04)*sr)]
    after = music[round(mark*sr):round((mark+.24)*sr)]
    assert np.mean(after**2) > 5*np.mean(before**2)
assert power(19, 21) > 1.38*power(12, 14)
assert power(203, 205) > 3*power(198, 201)

assert power(154, 164) > 2*power(30, 40)
assert power(205, 212) > 2*power(195, 202)
print("October's score covers all 28 shots, from the pickup to the last D.")
