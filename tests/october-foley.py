# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check the October effects on their own, without the orchestral samples."""
from pathlib import Path
import runpy
from types import SimpleNamespace

import numpy as np

fx = SimpleNamespace(**runpy.run_path(str(Path(__file__).resolve().parents[1]/"tools/october-foley.py")))
sr = fx.sr
bus = fx.perform()
duration = fx.sheet["duration"]
shots = {row["id"]: row["start"] for row in fx.sheet["shots"]}
shift = {row["id"]: row["start"]-row.get("stage", row["start"]) for row in fx.sheet["shots"]}
assert bus.shape == ((duration+2)*sr, 2) and np.isfinite(bus).all()
assert np.max(abs(bus)) < .81
assert np.max(abs(bus[:sr])) == np.max(abs(bus[-sr//50:])) == 0
mono = bus[2*sr:].mean(axis=1)


def db(start, end, lo=None, hi=None):
    x = mono[round(start*sr):round(end*sr)]
    if lo:
        x = fx.band(x, lo, hi)
    return 10*np.log10(max(1.e-12, np.mean(x*x)))


cuts = [*shots.values(), duration]
assert len(cuts) == 28
for a, b in zip(cuts, cuts[1:]):
    assert -46 < db(a, b) < -21, a

# Contacts must stand out from the 90 ms immediately before their mark.
marks = fx.cues()
attacks = (
    .28, 4.18, 20.4, 21, 21.6, 22.3, 24.2, 25.8, 34.49, 39.2, 39.9, 40.6, 58.36, 60.27, 62.04,
    68.76, 72.9, 74.8, 85.55, 92.45, 103.3, 103.65, 105.85, 107.1, 108.55,
    112.5, 114.9, 117.6, 120.6, 122.9, 129.3, 129.95, 130.6, 131.25, 136.5,
    139.1, 140.4, 149.8, 156.2, 166.2, 178.8, 180.45, 193.4
) + tuple(shift["aurora"]+t for t in [marks.prompt[1], *marks.replies])
for at in attacks:
    assert db(at, at+.09) > db(at-.09, at)+3, at

# The screen reader and fox must remain intelligible and synchronized.
for name, at, limit in [("ready", 78.15, 79.65), ("fox", 175.1, 176.45)]:
    original = fx.sample(str(fx.library/name))
    a = round(sr*at)
    assert sr <= len(original) <= round((limit-at)*sr)
    assert np.corrcoef(original, mono[a:a+len(original)])[0, 1] > .7

# The three pages precede the other 719. One glint follows each page.
# The later book and gallery scenes retain their animation coordinates.
offset = shift["eth"]
for k in ["release", "edgeOn", "leave", "change", "landing", "coverRest", "answer"]:
    setattr(marks, k, getattr(marks, k)+offset)
marks.pull["clear"] += offset
for row in marks.wave + marks.silk:
    row[0] += offset
for leaf in marks.leaves:
    leaf["from"] += offset
assert len(marks.lift) == 719 and len(marks.manuscript) == 3
assert len(marks.count) == 722 and len(marks.silk) == 50
assert marks.manuscript[-1][0] < marks.lift[0][0] < 15.5
assert 17.74 < marks.count[0][0] < 17.8 < marks.count[-1][0] < 18.65
assert marks.silk[0][0] < marks.answer < marks.silk[1][0]
assert marks.release < marks.wave[0][0] < 166.4 < 169 < marks.wave[-1][0]


def balance(a, b):
    section = bus[round((a+2)*sr):round((b+2)*sr)]
    left, right = [fx.band(x, 180, 4500) for x in section.T]
    return 10*np.log10(np.mean(left**2)/np.mean(right**2))


# The bright streak travels left to right. Both big arrivals have a low
# fundamental and enough upper harmonics to survive small speakers.
assert balance(25.82, 26.04) > .75 and balance(26.43, 26.63) < -.75
for at in (25.8, marks.release):
    assert db(at, at+.2, 40, 180) > -24
    assert db(at, at+.2, 180, 1800) > -29
assert db(marks.release, marks.release+.2) > db(marks.answer, marks.answer+.2)+5

# Keep the body and the sparkle of the book wave in the fold-down.
assert db(27.75, 29, 40, 180) > db(23, 24.25, 40, 180) + 9
assert db(27.75, 29, 1100, 7500) > db(23, 24.25, 1100, 7500) + 3
for row, start in enumerate((64.72, 65.56, 66.4, 67.24, 68.08)):
    assert db(start-.08, start) < -52
    for col in range(10-int(row == 4)):
        at = start+.068*col
        assert -40 < db(at, at+.063) < -29
# Quiet until the three red impressions appear. The sounds pan from
# the right sheet to the left one, then all arrive at the same tray.
delay = shift["withdrawal"]
assert db(37.85, 38.12) < -62
positions = []
for cue in marks.returns:
    stamp = delay+cue["ink"]+.68*(cue["seal"]-cue["ink"])
    positions.append(balance(stamp-.044, stamp+.092))
    assert -43 < db(stamp-.044, stamp+.092) < -32
    landing = delay+cue["arrive"]
    assert balance(landing-.035, landing+.081) > 3.5
    assert -39 < db(landing-.035, landing+.081) < -29
    assert -52 < db(delay+cue["fall"], landing, 1350, 7000) < -38
assert positions[0] < -4 < positions[1] < 0 < positions[2]
rest = delay+marks.coverTurn[1]
assert db(rest-.036, rest+.069) > db(rest-.2, rest-.094)+6
# Two trips from the shelf, a quieter single turn, then two contacts on
# the desk. Keep the leather's midrange and tame the edge of the paper.
clear = marks.pull["clear"]
assert db(clear-.13, clear+.03, 260, 1400) > -34
assert db(clear-.13, clear+.03, 2100, 7000) < -39
assert -39 < db(marks.edgeOn-.094, marks.edgeOn+.076, 2100, 7000) < -32
assert db(marks.leave, marks.change-.279, 260, 1400) > -40
assert len(marks.leaves) == 4
for at in (marks.landing, marks.coverRest):
    window = mono[round((at-.038)*sr):round((at+.064)*sr)]
    assert abs(np.argmax(abs(window))/sr-.038) < .012
assert balance(marks.landing-.037, marks.landing+.064) < -.5
assert balance(marks.coverRest-.017, marks.coverRest+.064) > .5
assert db(marks.landing-.037, marks.landing+.064, 260, 1400) > -34
assert -45 < db(marks.leaves[0]["from"], marks.coverRest, 2100, 7000) < -36

# The first ribbon falls quietly before the impact. The others brush
# the leather in waves. The detail dies out while we read the quote.
for _, spine, path in marks.silk:
    p = np.array(path)
    assert p.shape == (41, 3) and abs(spine-p[0, 0]) < 4
    assert np.linalg.norm(p[:, :2]-p[0, :2], axis=1).max() > 40
solo = db(marks.silk[0][0], marks.answer-.05, 2100, 6500)
flutter = db(193.95, 195.59, 2100, 6500)
assert -49 < solo < flutter-2 and -43 < flutter < -36
assert db(196, 199.6, 2100, 6500) < flutter-16
assert db(193.65, 195.7) > db(196.6, 200) + 10
assert db(196.6, 200) < -37
# No empty bars under the cutaway. The prompt and the three replies
# must stay within view and leave room for the receiver to ring out.
assert all(-44 < db(t-.2, t+.2) < -24 for t in marks.charges)
assert shots["aurora"] < shift["aurora"]+marks.prompt[0] < attacks[-4]
assert attacks[-1] < duration-6
print(f"Checked 27 shots, {len(attacks)} attacks, 49 pencil marks, two lines and the return to the desk.")
