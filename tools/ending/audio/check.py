# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Measure the finished print against the clock, the brief and the film.

    uv run --python 3.10 --offline tools/ending/audio/check.py
"""
import json

import numpy as np
from scipy import ndimage, signal

from july import BARS, CUTS, TAKES, bar
from stage import art, at, duration, frames, halt, lasts, load, loudness, read, root, scene, sr
from score import truepeak

bad = []
DECEMBER = -11.4                                             # its loudest three seconds, LUFS. Nothing here is louder


def say(ok, text):
    print("ok  " if ok else "NO  ", text)
    if not ok:
        bad.append(text)


def onset(x, t, reach=.09):
    """Where the sound really rises near t: the steepest step of its energy in
    several bands, in milliseconds."""
    a = frames(t-.35)
    part = x[max(0, a):frames(t+.35)].mean(axis=1)
    best = np.zeros(0)
    for lo, hi in ((60, 250), (250, 1000), (1000, 4000), (4000, 12000)):
        y = signal.sosfiltfilt(signal.butter(2, (lo, hi), fs=sr, btype="bandpass", output="sos"), part)
        e = np.log(ndimage.uniform_filter1d(y**2, 240)+1e-9)
        d = np.maximum(e[480:]-e[:-480], 0)
        best = d if not len(best) else best+d
    i = np.arange(len(best))/sr+max(0, a)/sr+.005
    near = np.abs(i-t) < reach
    return float(i[near][np.argmax(best[near])]-t)*1000


whole, music, effects = (load(n).astype(float) for n in ("Ending", "Music", "Effects"))
say(len(whole) == frames(duration), f"length {len(whole)/sr:.4f} s, clock says {duration}")
say(np.abs(whole-music-effects).max() < 1e-6, "music and effects add up to the whole")
peak = truepeak(whole)
say(peak < -1.5, f"true peak {peak:.2f} dBTP")
print(f"      whole {loudness(whole)[0]:.2f} LUFS")
db = lambda x: 20*np.log10(np.sqrt((x**2).mean())+1e-9)      # noqa: E731
stop, go = halt()
gap = music[frames(stop):frames(go)]
say(np.abs(gap).max() == 0, "swirl: while the film is paused there is no music at all")
b = [db(whole[frames(stop+.6+.4*k):frames(stop+1.+.4*k)]) for k in range(int((go-stop-1)/.4))]
say(-52 < min(b) and max(b) < -30, f"swirl: in the pause the room is there, {min(b):.0f} to {max(b):.0f} dB, the music before it {db(whole[frames(stop-1):frames(stop)]):.0f} dB")
n = frames(.3)
say(db(music[frames(stop)-n:frames(stop)-frames(.01)]) > -30 and db(music[frames(go)+frames(.01):frames(go)+n]) > -30, "swirl: it stops in full sound, and goes on in full sound")
land, year = scene("landing"), scene("year")
rows = []
for f in land["flashes"]:
    p = (whole[frames(f["at"]-.02):frames(f["at"]+.7)]**2).mean(axis=1)
    heard = 10*np.log10(np.convolve(p, np.ones(frames(.4))/frames(.4), "valid").max())
    # The room is what lies between the whistles and the last sparks.
    room = np.percentile([db(whole[frames(f["at"]-2.4+.1*k):frames(f["at"]-2.3+.1*k)]) for k in range(23)], 20)
    rows.append((f["at"], heard-room, onset(effects, f["at"])))
say(min(v for _, v, _ in rows) > 9, "bangs over the room, dB in .4 s: "+"  ".join(f"{t:g}:{v:+.0f}" for t, v, _ in rows))
say(max(abs(v) for *_, v in rows) < 21, "bangs against their light, ms: "+"  ".join(f"{t:g}:{v:+.0f}" for t, _, v in rows))
three = lambda x: max(loudness(x[a:a+3*sr])[0] for a in range(0, len(x)-3*sr+1, sr//4))      # noqa: E731
top = three(whole[frames(at["year"]+year["made"]-1):frames(at["year"]+year["lift"])])
say(top <= DECEMBER, f"summit: loudest 3 s {top:.1f} LUFS, December's loudest {DECEMBER}")
print("      loudest 3 s anywhere:", "  ".join(f"{n} {three(whole[frames(at[n]):frames(at[n]+lasts[n])]):.1f}" for n in at))
b = whole[frames(at["year"]+year["lift"]-.3):frames(at["year"]+year["lift"]-.02)]
quiet = 20*np.log10(b.std()+1e-9)
say(-40 < quiet < -20, f"year: held breath, the line and the hall at {quiet:.0f} dB")
row = [20*np.log10(whole[frames(a):frames(a+8)].std()+1e-9) for a in range(8, int(lasts["landing"])-7, 8)]
say(min(row) > -31, "landing, dB RMS per 8 s from 8 on: "+" ".join(f"{v:.1f}" for v in row))
handles = load("Handles").astype(float)
print(f"      join: December's last 2 s {loudness(handles[:frames(2)])[0]:.1f}, my first 1.5 s {loudness(whole[:frames(1.5)])[0]:.1f} LUFS")
nxt = read(root/"working/december/audio/Next.wav", 2).astype(float)
c = np.corrcoef(handles[:frames(2), 0], nxt[:frames(2), 0])[0, 1]
say(c > .999, f"the two seconds before 0 are December's own (correlation {c:.5f})")
for k, (path, first) in TAKES.items():
    n = round(BARS*bar*sr)-frames(.8)
    a = read(root/path, 2)[round(first*bar*sr):][:n].astype(float)
    y = music[round((at["music"]+CUTS[k])*sr):][:n]
    c = np.corrcoef(a[:, 0], y[:, 0])[0, 1]
    say(c > .995, f"July {k} is the recording itself, on its bar (correlation {c:.4f})")
# A click is a jump no filter in this program makes: much faster than its neighbours.
d = np.abs(np.diff(music, 2, axis=0)).max(axis=1)
floor = ndimage.maximum_filter1d(ndimage.uniform_filter1d(d, 2400), 4800)
hot = np.flatnonzero((d > 14*floor) & (d > .004))
# A pin of the music box is just as sudden after silence, but it goes on moving.
# The first two seconds are December's train, which clacks.
short = [i for i in hot if (d[max(0, i-48):i+48] > d[max(0, i-48):i+48].max()/3).sum() < 7]
spots = sorted({round(float(i)/sr, 2) for i in short if i > 2.2*sr and min(abs(i/sr-stop), abs(i/sr-go)) > .02})
say(len(spots) < 1, f"clicks in the music: {spots[:12]}")
steps = np.abs(np.diff(loudness(whole)[1]))
print("\n      onsets against the clock, in milliseconds")
data = json.loads((art/"cues.json").read_text())
wide = []
for name, station in data["stations"].items():
    row = []
    for h in station["hits"]:
        if h["strength"] >= .55 and "PAUSE" not in h["what"]:
            ms = onset(whole, station["start"]+h["t"])
            wide.append(ms)
            row.append(f"{h['t']:g}:{ms:+.0f}")
    if row:
        print(f"      {name:8s}", "  ".join(row))
wide = np.array(wide)
print(f"      {len(wide)} hits, median {np.median(wide):+.1f} ms, {np.mean(np.abs(wide) < 21)*100:.0f} % within 21 ms (half a frame)")
print("\n      station   LUFS  loudest  peak   music-effects")
for name in at:
    a, b = frames(at[name]), frames(at[name]+lasts[name])
    i, level = loudness(whole[a:b])
    print(f"      {name:8s} {i:5.1f}  {level.max():6.1f} {20*np.log10(np.abs(whole[a:b]).max()):6.1f}   {loudness(music[a:b])[0]-loudness(effects[a:b])[0]:6.1f}")
print("\nALL GOOD" if not bad else "\nNOT YET: "+"; ".join(bad))
