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
from stage import art, at, duration, frames, lasts, load, loudness, read, root, sr
from score import truepeak

bad = []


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
o = at["swirl"]
quiet = 20*np.log10(whole[frames(o+13.2):frames(o+13.78)].std()+1e-9)
say(-46 < quiet < -28, f"swirl: in the black from 13.1 to 13.8 the hall rings on at {quiet:.0f} dB")
b = whole[frames(at["year"]+22.5):frames(at["year"]+22.78)]
quiet = 20*np.log10(b.std()+1e-9)
say(-40 < quiet < -20, f"year: held breath, the line and the hall at {quiet:.0f} dB")
row = [20*np.log10(whole[frames(a):frames(a+8)].std()+1e-9) for a in (8, 16, 24, 32, 40)]
say(min(row) > -31, "landing, dB RMS per 8 s from 8 to 48: "+" ".join(f"{v:.1f}" for v in row))
before = read(root/"working/december/audio/December.wav", 2).astype(float)[-frames(3):]
handles = load("Handles").astype(float)
print(f"      join: December's last 3 s {loudness(before)[0]:.1f}, my first 1.5 s {loudness(whole[:frames(1.5)])[0]:.1f} LUFS")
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
spots = sorted({round(i/sr, 1) for i in hot})
say(len(spots) < 1, f"clicks in the music: {spots[:12]}")
steps = np.abs(np.diff(loudness(whole)[1]))
print("\n      onsets against the clock, in milliseconds")
data = json.loads((art/"cues.json").read_text())
wide = []
for name, station in data["stations"].items():
    row = []
    for h in station["hits"]:
        if h["strength"] >= .55 and h["what"] not in ("shaft",):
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
