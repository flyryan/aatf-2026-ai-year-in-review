# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3", "matplotlib"]
# ///
"""Listen with a ruler. Measures the print against the sonnet and the brief.

    uv run --python 3.10 --offline tools/opus/check_score.py [--plot]
"""
import sys

import numpy as np
from scipy import signal

from desk import STOP, beat, events, frames, hz, out, parts, pre, sr, syllables, wavfile
from score import cutout, loudness, truepeak

rows = syllables()
failed = []


def read(path):
    rate, x = wavfile.read(path)
    assert rate == sr and x.dtype == np.float32 and x.shape[1] == 2, path
    return x.astype(float)


def report(ok, text):
    print(("ok    " if ok else "FAIL  ")+text)
    if not ok:
        failed.append(text)


def db(x):
    return 10*np.log10(np.mean(np.square(x))+1e-14)


def at(q):
    return frames(pre+q*beat)


def tones(x, notes, width=.45, harmonics=1):
    """Everything within a quarter tone of these notes."""
    y = np.zeros(len(x))
    for n in notes:
        for h in range(1, harmonics+1):
            f = float(hz(n))*h
            if f < 15000:
                k = 2**(width/12)
                y += signal.sosfiltfilt(signal.butter(2, [f/k, f*k], fs=sr, output="sos", btype="bandpass"), x)
    return y


def onsets(x):
    """Where each syllable speaks: its struck note, two syllables clear of any other."""
    late, missing = [], []
    for j, (q, n, *_) in enumerate(rows):
        i = at(q)
        w = np.abs(x[i-frames(.04):i+frames(.04), j % 2])
        ring = w[:frames(.03)].max()                    # what is left of the note before last
        top = w[frames(.03):].max()
        if top < 1.4*ring:
            missing.append((q, n))
            continue
        first = np.argmax(w > ring+.05*(top-ring))
        late.append(((first/sr-.04)*1000, q))
    late.sort(key=lambda v: abs(v[0]))
    return np.array([v for v, _ in late]), late[-1], missing


def main():
    sonnet, handles, music, effects = (read(out/f"{n}.wav") for n in ("Sonnet", "Handles", "Music", "Effects"))
    lead, band, foley = (read(parts/f"{n}.wav") for n in ("Lead", "Band", "Effects"))
    mid = {k: v.mean(axis=1) for k, v in (("lead", lead), ("band", band), ("foley", foley), ("all", handles))}

    report(len(sonnet) == 2_688_000 and len(handles) == frames(60.8), f"length {len(sonnet)} and {len(handles)} samples")
    report(np.abs(music+effects-sonnet).max() < 1e-6, "Music + Effects = Sonnet")
    report(np.abs(cutout(handles)-sonnet).max() < 1e-6, "Sonnet is cut from Handles")
    level, momentary = loudness(sonnet)
    peak = truepeak(handles)
    report(abs(level+16.2) < 1, f"integrated {level:.2f} LUFS")
    report(peak <= -1, f"true peak {peak:.2f} dBTP, sample peak {20*np.log10(np.abs(handles).max()):.2f} dBFS")

    late, worst, missing = onsets(read(parts/"Hammers.wav"))
    report(abs(worst[0]) <= 5 and not missing, f"{len(late)} of {len(rows)} syllables found, median {np.median(late):+.1f} ms, "
           f"worst {worst[0]:+.1f} ms at beat {worst[1]}, missing {missing}")

    # The joke.
    k = frames(.01)
    power = np.convolve((handles**2).mean(axis=1), np.ones(k)/k, "same")
    i = at(STOP)
    before = 10*np.log10(power[i-frames(.2):i+frames(.03)].max())
    after = 10*np.log10(power[i+frames(.06):at(STOP+1.5)].max()+1e-14)
    report(before-after >= 35, f"stop: {before:.1f} dB falls to {after:.1f} dB within 60 ms and stays there 1.5 beats")

    # No D after "yours".
    ds = tones(mid["all"], (38, 50, 62, 74, 86))
    es = tones(mid["all"], (40, 52, 64, 76, 88))
    a, b = at(130.5), at(140)
    line = [db(ds[at(q):at(q+.5)]) for q in np.arange(130.5, 140, .5)]
    noise = [db(handles[at(q):at(q+.5)]) for q in np.arange(130.5, 140, .5)]
    gap = max(l-n for l, n in zip(line, noise))
    mus = (lead+band).mean(axis=1)
    dm, near = tones(mus, (50, 62, 74, 86), .25), [tones(mus, [n+o for n in (50, 62, 74, 86)], .25) for o in (-1, 1)]
    attacks = np.array([db(dm[at(q):at(q+.5)]) for q in np.arange(130, 140, .5)])
    around = np.array([max(db(x[at(q):at(q+.5)]) for x in near) for q in np.arange(130, 140, .5)])
    rise = np.diff(attacks)
    report(bool(np.all((rise < 3) | (attacks[1:] < -62) | (attacks[1:] < around[1:]+3))),
           f"no D after 130: D bands {attacks.round(0).astype(int).tolist()} dB, neighbours {around.round(0).astype(int).tolist()} dB")

    # Rain made of pencils.
    p = [db(foley[at(q):at(q+1)])-db((lead+band)[at(q):at(q+1)]) for q in (112, 113, 114, 115)]
    _, m = loudness(foley[at(112):at(116)])
    report(min(p[1:]) > 6 and np.median(m) > -32, f"beats 112-116: effects over music {[round(v, 1) for v in p]} dB, "
           f"{np.median(m):.1f} LUFS momentary")

    # The tune on top, in its own band.
    margins = []
    for j, (q, n, line_, word, _) in enumerate(rows):
        a = at(q)
        gap_ = rows[j+1][0]-q if j+1 < len(rows) else 1.5
        b = a+frames(min(.38, gap_*beat*.95) if q != STOP else .045)
        width = 1. if b-a > frames(.15) else 2.
        clip = slice(max(0, a-frames(.3)), b+frames(.3))
        def bandlevel(x):
            y = np.zeros(clip.stop-clip.start)
            for h in (1, 2):
                f = float(hz(n))*h
                kf = 2**(width/12)
                y += signal.sosfiltfilt(signal.butter(2, [f/kf, f*kf], fs=sr, output="sos", btype="bandpass"), x[clip])
            return db(y[a-clip.start:b-clip.start])
        margins.append((bandlevel(mid["lead"])-bandlevel(mid["band"]+mid["foley"]), q, word))
    low = sorted(margins)[:8]
    report(low[0][0] >= 4, f"tune over everything else in its band: median {np.median([m[0] for m in margins]):.1f} dB, "
           f"lowest {[(round(m, 1), q, w) for m, q, w in low]}")

    # One speaker.
    s, t = loudness(sonnet)[0], loudness(np.repeat(sonnet.mean(axis=1, keepdims=True), 2, axis=1))[0]
    c = [np.corrcoef(sonnet[i:i+sr].T)[0, 1] for i in range(0, len(sonnet)-sr, sr)
         if np.abs(sonnet[i:i+sr]).max() > .002]
    report(s-t < 2.5 and min(c) > -.15, f"mono costs {s-t:.1f} LU, lowest one-second correlation {min(c):.2f}")

    print("\nbeats      LUFS(m) max  music  effects")
    for q in range(0, 140, 4):
        a, b = at(q), at(q+4)
        print(f"{q:3d}-{q+4:3d}   {loudness(handles[a:b])[1].max():8.1f} {db((lead+band)[a:b]):8.1f} {db(foley[a:b]):8.1f}")
    if "--plot" in sys.argv:
        plot(handles, lead, band, foley)
    print(f"\n{len(failed)} checks failed" if failed else "\nAll checks pass")
    return len(failed)


def plot(handles, lead, band, foley):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    lyric = [(q, w) for q, _, _, w, _ in rows]
    for name, spans in (("a", [(-4, 32), (32, 76)]), ("b", [(76, 116), (116, 148)])):
        fig, axes = plt.subplots(6, 1, figsize=(20, 21), height_ratios=[3, 2, 1.4]*2)
        for s, (a, b) in enumerate(spans):
            i, j = at(a), at(b)
            for ax, x, title in ((axes[3*s], handles, "mix"), (axes[3*s+1], foley, "effects")):
                f, t, p = signal.spectrogram(x[i:j].mean(axis=1), sr, nperseg=4096, noverlap=3072)
                ax.pcolormesh(a+t/beat, f, 10*np.log10(p+1e-14), vmin=-115, vmax=-38, cmap="magma", rasterized=True)
                ax.set_yscale("log")
                ax.set_ylim(40, 18000)
                ax.set_xlim(a, b)
                ax.set_ylabel(title)
                ax.xaxis.set_major_locator(plt.MultipleLocator(2))
            last = None
            for q, w in lyric:
                if a <= q < b and w != last:
                    axes[3*s].text(q, 13000, w, color="w", fontsize=8, rotation=35)
                last = w
            ax = axes[3*s+2]
            n = frames(.02)
            for x, c, label in ((lead, "tab:red", "lead"), (band, "tab:blue", "band"), (foley, "tab:green", "effects"), (handles, "k", "mix")):
                e = (x[i:j]**2).mean(axis=1)
                e = np.add.reduceat(e, np.arange(0, len(e), n))/n
                ax.plot(a+np.arange(len(e))*n/sr/beat, 10*np.log10(e+1e-12), c=c, lw=.8 if label != "mix" else .5, label=label)
            for e in events():
                if a <= e["beat"] < b:
                    ax.text(e["beat"], -78, e["name"], fontsize=7, rotation=90, color="g")
            ax.set_ylim(-80, -5)
            ax.set_xlim(a, b)
            ax.grid(alpha=.3)
            ax.legend(loc="upper right", fontsize=7)
            ax.xaxis.set_major_locator(plt.MultipleLocator(2))
        plt.tight_layout(pad=.4)
        plt.savefig(parts/f"score-{name}.png", dpi=72)
        plt.close(fig)


if __name__ == "__main__":
    sys.exit(main())
