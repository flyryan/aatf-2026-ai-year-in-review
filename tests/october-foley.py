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
assert len(cuts) == 31
for a, b in zip(cuts, cuts[1:]):
    assert -46 < db(a, b) < -21, a

# Contacts must stand out from the 90 ms immediately before their mark.
marks = fx.cues()
# The four prime numbers pass the same lamp at different intervals. The
# earlier chord is still ringing when the first two light up.
assert len(marks.primeLights) == 4
for (at, x), key in zip(marks.primeLights, (69, 74, 78, 83), strict=True):
    assert 82 < at < 85 and abs(x) < 1
    hz = fx.hz(key)
    level = db(at, at+.105, hz-17, hz+17)
    assert level > -44, (at, level)
assert np.all(np.diff([x for at, x in marks.primeLights]) > 0)
attacks = (
    .28, 4.18, 13.2, marks.openAt, 31, 34.68, 39, *marks.hours,
    55.84, 56.77, marks.contact, marks.conjunction, marks.closing, marks.strike[0],
    *(cue["seal"] for cue in marks.returns), 103.711, 104.622, marks.coverTurn[-1],
    113.44, 116.24, *(shift["monitor"]+marks.monitor[k] for k in ("hit", "asked", "answered")),
    shift["physics"]+marks.ticks[-1], 144.9, 146.8, 156.15, 157.15, shift["letter"]+marks.settle,
    164.45, 177.5, 183.25, 183.9, 196.3, 196.95, 197.6, 198.25, 199.2,
    204.5, 207.1, 208.4, 211.8, 213, 221.8, 228.2,
    shift["eth"]+marks.release, shift["eth"]+marks.answer,
    266.45, 271.38, 273.48, 280.8,
    *(shift["aurora"]+t for t in [marks.prompt[1], *marks.replies])
)
for at in attacks:
    assert db(at, at+.09) > db(at-.09, at)+3, at

# The screen reader and fox must remain intelligible and synchronized.
for name, at, limit in [("ready", shots["printer"]+.15, shots["printer"]+1.65),
                        ("fox", shots["genie"]+4.1, shots["genie"]+5.45)]:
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
assert marks.manuscript[-1][0] < marks.lift[0][0] < 30.5
assert 38.96 < marks.count[0][0] < 39 < marks.count[-1][0] < 40.52
assert marks.silk[0][0] < marks.answer < marks.silk[1][0]
assert marks.release < marks.wave[0][0] < 238.5 < 241 < marks.wave[-1][0]


def balance(a, b):
    section = bus[round((a+2)*sr):round((b+2)*sr)]
    left, right = [fx.band(x, 180, 4500) for x in section.T]
    return 10*np.log10(np.mean(left**2)/np.mean(right**2))


# The insect is louder as it nears the front of the jar. Left and
# right positions follow its orbit under a stationary glass reflection.
assert db(15.82, 16.06, 1900, 6400) > db(17.29, 17.53, 1900, 6400)+7
assert balance(15, 15.22) < balance(15.93, 16.15)-1

# The bright streak travels left to right. Both big arrivals have a low
# fundamental and enough upper harmonics to survive small speakers.
assert balance(39.01, 39.26) > .75 and balance(40.32, 40.49) < -.75
for at in (39, marks.release):
    assert db(at, at+.2, 40, 180) > -24
    assert db(at, at+.2, 180, 1800) > -29
assert db(marks.release, marks.release+.2) > db(marks.answer, marks.answer+.2)+5

# The sound of the breaking wave drops away before the light reaches the
# number. Both the high paper edges and the lower rumble must be audible.
assert db(32.8, 36, 40, 180) > db(41.7, 43.3, 40, 180)+10
assert db(35.3, 36.8, 1100, 7500) > db(41.7, 43.3, 1100, 7500)+12
assert db(38.8, 38.943) < -58
assert len(marks.ticks) == 50
for i, t in enumerate(marks.ticks[:-1]):
    at = shift["physics"]+t
    if i % 10 == 0:
        assert db(at-.08, at) < -52
    assert -41 < db(at, at+.052) < -31, at

# Three signatures, five strokes. No writing while the nib is lifted,
# including the move to the next name and the last lift to the pen rest.
assert len(marks.pen) == 5
sides = []
for i, (start, end, _) in enumerate(marks.pen):
    a, b = shift["letter"]+start, shift["letter"]+end
    next_touch = marks.pen[i+1][0] if i+1 < len(marks.pen) else marks.settle
    assert -40 < db(a, b) < -30
    assert db(b+.003, shift["letter"]+next_touch-.003) < -65
    sides.append(balance(a, b))
assert all(a > b for a, b in zip(sides, sides[1:]))
assert sides[0] > 0 > sides[-1]

# Quiet until the three red impressions appear. The first stamp is in
# the centre, then left and right. They all fall into the tray at left.
delay = shift["withdrawal"]
assert db(100.3, 100.78) < -62
positions = []
for cue in marks.returns:
    stamp = delay+cue["seal"]
    positions.append(balance(stamp-.044, stamp+.092))
    assert -35 < db(stamp-.044, stamp+.092) < -27
    landing = delay+cue["arrive"]
    assert balance(landing-.035, landing+.081) > 3.5
    assert -39 < db(landing-.035, landing+.081) < -29
    assert -55 < db(delay+cue["fall"], landing, 1350, 7000) < -39
assert positions[2] < -4 < positions[0] < 0 < positions[1]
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
flutter = db(marks.answer+.13, marks.answer+1.79, 2100, 6500)
assert -49 < solo < flutter-2 and -43 < flutter < -36
assert db(250.6, 252.41, 2100, 6500) < flutter-16
assert db(247.8, 249.7) > db(250.6, 252.41) + 10
assert db(250.6, 252.41) < -37

# Retain the pitches of the data points, while rejecting the same exact
# attack on a belt, a sheet of paper, a marker and a flash of light.
for notes in ((shift["scion"]+89.4, shift["carbon"]+190.4),
              (shift["pandoc"]+158.2, shift["carbon"]+192.8, shift["aurora"]+marks.replies[-1])):
    edges = [np.diff(mono[round(t*sr):round((t+.19)*sr)]) for t in notes]
    assert np.max(abs(np.corrcoef(edges)-np.eye(len(notes)))) < .8, notes

# The filled bag lands on wood. Its cloth drags to the right until
# the bag slips below the lip and the impact loses its bright edge.
wood, drop = (shift["cornhole"]+t for t in (95.30,95.65))
for at in (wood, drop):
    hit = mono[round((at-.058)*sr):round((at+.067)*sr)]
    assert abs(np.argmax(abs(hit))/sr-.058) < .020, at
    assert db(at, at+.08, 65, 275) > -32
assert db(wood+.12,wood+.20,2900,6800) > -43
assert db(drop,drop+.08,2900,6800) < db(wood,wood+.08,2900,6800)-4
assert balance(wood+.12,drop) < -2

# The flip goes left to right and is quietest at the top. The tap on
# the table can be heard above the air and the soft secondary contact.
assert balance(264.82, 265) > 1 and balance(266.18, 266.4) < -1
assert db(265.47, 265.87)+11 < db(266.45, 266.55)
# No empty bars under the cutaway. The prompt and the three replies
# must stay within view and leave room for the receiver to ring out.
assert all(-44 < db(t-.2, t+.2) < -24 for t in marks.charges)
assert shots["aurora"] < shift["aurora"]+marks.prompt[0] < attacks[-4]
assert attacks[-1] < duration-6
print(f"Checked {len(shots)} shots, {len(attacks)} contacts, 49 checks, three signatures and two spoken lines.")
