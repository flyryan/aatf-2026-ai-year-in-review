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
assert bus.shape == (215*sr, 2) and np.isfinite(bus).all()
assert np.max(abs(bus)) < .81
assert np.max(abs(bus[:sr])) == np.max(abs(bus[-sr//50:])) == 0
mono = bus[2*sr:].mean(axis=1)


def db(start, end, lo=None, hi=None):
    x = mono[round(start*sr):round(end*sr)]
    if lo:
        x = fx.band(x, lo, hi)
    return 10*np.log10(max(1.e-12, np.mean(x*x)))


cuts = [shot["start"] for shot in fx.sheet["shots"]] + [213]
assert len(cuts) == 29
for a, b in zip(cuts, cuts[1:]):
    assert -46 < db(a, b) < -21, a

# Contacts must stand out from the 90 ms immediately before their mark.
attacks = (
    .28, 4.18, 12.4, 13, 13.6, 14.3, 16.2, 17.8, 26.49, 41.2, 41.9, 42.6, 60.36, 62.27, 64.04,
    70.76, 74.9, 76.8, 87.55, 94.45, 105.3, 105.65, 107.85, 109.1, 110.55,
    114.5, 116.9, 119.6, 122.6, 124.9, 131.3, 131.95, 132.6, 133.25, 138.5,
    141.1, 142.4, 151.8, 158.2, 168.2, 180.8, 182.45, 195.4, 206.8, 207.62, 208.44
)
for at in attacks:
    assert db(at, at+.09) > db(at-.09, at)+3, at

# The screen reader and fox must remain intelligible and synchronized.
for name, at, limit in [("ready", 80.15, 81.65), ("fox", 177.1, 178.45)]:
    original = fx.sample(str(fx.library/name))
    a = round(sr*at)
    assert sr <= len(original) <= round((limit-at)*sr)
    assert np.corrcoef(original, mono[a:a+len(original)])[0, 1] > .7

# The three pages precede the other 719. One glint follows each page.
marks = fx.cues()
assert len(marks.lift) == 719 and len(marks.manuscript) == 3
assert len(marks.count) == 722 and len(marks.silk) == 50
assert marks.manuscript[-1][0] < marks.lift[0][0] < 15.5
assert 17.74 < marks.count[0][0] < 17.8 < marks.count[-1][0] < 18.65
assert marks.silk[0][0] < marks.answer < marks.silk[1][0]
assert marks.release < marks.wave[0][0] < 168.4 < 171 < marks.wave[-1][0]


def balance(a, b):
    section = bus[round((a+2)*sr):round((b+2)*sr)]
    left, right = [fx.band(x, 180, 4500) for x in section.T]
    return 10*np.log10(np.mean(left**2)/np.mean(right**2))


# The bright streak travels left to right. Both big arrivals have a low
# fundamental and enough upper harmonics to survive small speakers.
assert balance(17.82, 18.04) > .75 and balance(18.43, 18.63) < -.75
for at in (17.8, marks.release):
    assert db(at, at+.2, 40, 180) > -24
    assert db(at, at+.2, 180, 1800) > -29
assert db(marks.release, marks.release+.2) > db(marks.answer, marks.answer+.2)+5

# Keep the body and the sparkle of the book wave in the fold-down.
assert db(19.75, 21, 40, 180) > db(15, 16.25, 40, 180) + 9
assert db(19.75, 21, 1100, 7500) > db(15, 16.25, 1100, 7500) + 3
for row, start in enumerate((66.72, 67.56, 68.4, 69.24, 70.08)):
    assert db(start-.08, start) < -52
    for col in range(10-int(row == 4)):
        at = start+.068*col
        assert -40 < db(at, at+.063) < -29
assert fx.voice_at == 30.24
voice = fx.sample(str(fx.library/"numberphile"))
a = round(sr*fx.voice_at)
assert len(voice) == 224*sr//25
# Begin in the pause before “I mean”. Preserve that quiet lead and
# the short fricative in “something” before the first stressed syllable.
assert db(30.245, 30.295) < -50
assert db(30.354, 30.46) > -35
assert db(30.52, 30.58, 4800, 12000) > -37
assert np.corrcoef(voice, mono[a:a+len(voice)])[0, 1] > .99
assert np.max(abs(mono[a+len(voice):round(sr*39.85)])) < .001
# Quiet until the three red impressions appear. The sounds pan from
# the right sheet to the left one, then all arrive at the same tray.
delay = next(row["start"]-row["stage"] for row in fx.sheet["shots"] if row["id"] == "withdrawal")
assert db(39.85, 40.12) < -62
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
flutter = db(195.95, 197.59, 2100, 6500)
assert -49 < solo < flutter-2 and -43 < flutter < -36
assert db(198, 201.6, 2100, 6500) < flutter-16
assert db(195.65, 197.7) > db(198.6, 202) + 10
assert db(198.6, 202) < -37
print(f"Checked 28 shots, {len(attacks)} attacks, 49 pencil marks, two lines and the interview.")
