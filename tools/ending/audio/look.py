# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3", "matplotlib"]
# ///
"""Look at the print: loudness and spectrum on the ending's clock.

    uv run --python 3.10 --offline tools/ending/audio/look.py [from to] [--file Ending]
"""
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy import signal

from stage import at, duration, frames, lasts, load, loudness, sr, work

args = [a for a in sys.argv[1:] if not a.startswith("-")]
name = sys.argv[sys.argv.index("--file")+1] if "--file" in sys.argv else "Ending"
args = [a for a in args if a != name]
a, b = (float(args[0]), float(args[1])) if len(args) > 1 else (0., duration)
x = load(name)[frames(a):frames(b)].astype(float)
e = load("Effects")[frames(a):frames(b)].astype(float)
fig, (one, two) = plt.subplots(2, 1, figsize=(22, 11), sharex=True, height_ratios=[1, 2])
for y, color, label in ((x, "#c33", name), (e, "#38a", "Effects")):
    level = loudness(y)[1]
    t = a+.2+np.arange(len(level))*.1
    one.plot(t, level, color=color, lw=.8, label=label)
one.set_ylim(-70, -5)
one.grid(alpha=.3)
one.legend()
n = 4096 if b-a > 20 else 2048
hop = max(256, int((b-a)*sr/3000))
f, t, s = signal.spectrogram(x.mean(axis=1), sr, "hann", n, n-hop if hop < n else 0)
two.pcolormesh(t+a, f, 10*np.log10(s+1e-14), vmin=-120, vmax=-40, cmap="magma", shading="nearest", rasterized=True)
two.set_yscale("log")
two.set_ylim(30, 18000)
for ax in (one, two):
    for k, v in at.items():
        if a <= v <= b:
            ax.axvline(v, color="#6cf", lw=1)
            ax.text(v, ax.get_ylim()[1]*.9 if ax is two else -8, " "+k, color="#6cf")
step = 1 if b-a < 45 else 4 if b-a < 120 else 10
two.set_xticks(np.arange(np.ceil(a/step)*step, b, step))
two.tick_params(axis="x", labelsize=7)
plt.tight_layout()
out = work/f"look-{name}-{a:.0f}-{b:.0f}.png"
plt.savefig(out, dpi=75)
print(out)
