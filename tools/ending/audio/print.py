# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The ending's sound: perform, balance and print.

    uv run --python 3.10 --offline tools/ending/audio/print.py [section ...] [--effects] [--mix-only]

Needs working/december/audio/Next.wav (December's last bars run on into the
landing), July's three recordings and the notes july.py writes. Named sections are played again, the
others come from the last take. Writes to working/ending/build/score:

    Ending.wav   0 to the end, on the clock in src/ending/timing.ts
    Music.wav, Effects.wav   the same length, they add up to Ending.wav
    Handles.wav  the same mix with two seconds before and four after
    Ending.m4a   the format of the film's soundtrack
    art/ending/score/cues.json   everything a picture can hang on
"""
from concurrent.futures import ProcessPoolExecutor
import json
import os
import subprocess
import sys
import time as wall

import numpy as np
from scipy import ndimage, signal

from stage import (art, at, keep, fetch, duration, frames, gain, halt, lasts, load, loudness, scene, parts, post, pre, put, ramp, root, save, sr, total, work, read, curve)

SECTIONS = list(at)
# How loud each section is, in LUFS over its own length. The film sits between
# -18 and -14.8. The landing is measured without December's bars.
TARGET = {"landing": -27.7, "open": -25.5, "snow": -21.5, "pool": -19, "swirl": -17.6, "music": -19, "films": -21.5, "lamp": -22, "year": -15.8, "names": -17.2, "dawn": -28.8}
POOL, YEAR, LAMP = scene("pool"), scene("year"), scene("lamp")
DIVE = POOL["under"]
GOLD = next(f["at"] for f in scene("landing")["flashes"] if "hold" in f)
SINK = scene("landing")["sink"]
# Hands on the faders, seconds of the station and decibels.
RIDE = {
    # The page is dark, and everybody waits for the gold.
    "landing": [(0, 0), (SINK[0], 0), (SINK[1], -3), (GOLD-.05, -3), (GOLD+.25, 0), (lasts["landing"], 0)],
    "open": [(0, 0), (16, 1)],
    "snow": [(0, 0), *((t+scene("snow")["more"], v) for t, v in ((19, -1), (22.4, 0), (25.6, 1), (32, 0)))],
    # As in the closing: the page is dark, and everybody waits for the gold.
    # Behind the click everything is small, and only the light study grows again.
    "lamp": [(0, 0), (LAMP["click"], 0), (LAMP["click"]+.4, -4), (LAMP["page"][1], -4), (LAMP["up"][0], -.5), (LAMP["goes"][1], -.5), (LAMP["goes"][1]+1.5, -2), (LAMP["burst"]-.05, -3), (LAMP["burst"]+.25, 0), (lasts["lamp"], 0)],
    "pool": [(0, 1), (DIVE-2.5, 1.5), (DIVE-.1, 1), (DIVE+.6, -5), (DIVE+2.9, -2.5), (POOL["fly"], 0), (POOL["film"]-.2, 2.5), (POOL["line"]-.4, 1),
             (POOL["out"]-.4, .5), (POOL["out"]-.05, -.5), (lasts["pool"], 1)],
    # A little more every day, and the summit no louder than December ever was.
    "year": [(0, 0), (YEAR["clear"], 0), (YEAR["days"][0], -2), (YEAR["days"][3], 0), (YEAR["days"][5], .8), (YEAR["made"]-.5, 0), (YEAR["made"], -1.1), (YEAR["pull"], -1.1), (YEAR["lift"], 0), (lasts["year"], 0)],
}
CEILING = .76


def play(section):
    import music
    stems, notes = music.perform(section)
    for name, x in stems.items():
        keep(f"{section}-{name}", x)
    (parts/f"{section}.json").write_text(json.dumps(dict(stems=list(stems), notes=notes)))
    return section


def effects():
    import sounds
    e, log = sounds.perform()
    keep("effects", e.finish())
    for old in parts.glob("fx-*.npz"):
        old.unlink()
    for name, a, x in sounds.stems(e):
        np.savez(parts/f"fx-{name}.npz", at=a, x=x.astype("f4"))
    (parts/"effects.json").write_text(json.dumps(log))
    return "effects"


def seconds(n=total):
    return np.arange(frames(n))/sr-pre


def ride(knots, start=0.):
    t = np.arange(0, total+.01, .005)-pre-start
    return np.interp(np.arange(frames(total)), np.arange(len(t))*.005*sr, gain(curve(t, knots) if len(knots) > 2 else np.interp(t, *zip(*knots)))).astype("f4")[:, None]


# ------------------------------------------------------------------ colours
def morph(x, a, b, shape):
    """A filter that moves. shape(t, f) gives decibels for a frame at t seconds."""
    n, hop = 2048, 512
    i, j = frames(pre+a)-n, frames(pre+b)+n
    part = np.pad(x[max(0, i):j].astype(float), ((max(0, -i), 0), (0, 0)))
    f, t, z = signal.stft(part, sr, "hann", n, n-hop, axis=0)
    now = t+(i/sr)-pre
    g = gain(np.stack([shape(k, f) for k in now], axis=-1))
    _, y = signal.istft(z*g[:, None, :], sr, "hann", n, n-hop, time_axis=-1, freq_axis=0)
    y = np.asarray(y)
    y = y if y.shape[1] == 2 else y.T
    y = y[:len(part)]
    k = np.clip((np.arange(len(part))/sr+i/sr-pre-a)/.02, 0, 1)*np.clip((b-(np.arange(len(part))/sr+i/sr-pre))/.004, 0, 1)
    out = x.copy()
    s = max(0, i)
    out[s:s+len(part)-max(0, -i)] = (part*(1-k[:, None])+y*k[:, None])[max(0, -i):].astype(x.dtype)
    return out


def speaker(x):
    """December's orchestra moves into the monitor's little speaker."""
    def shape(t, f):
        u = float(ramp(np.array(t), .3, 5.2))
        lo, hi = 25*(430/25)**u, 19000*(3100/19000)**u
        f = np.maximum(f, 1)
        db = -9*u*np.log2(np.maximum(lo/f, 1))-14*u*np.log2(np.maximum(f/hi, 1))
        db += u*(5*np.exp(-(np.log2(f/1150)/.45)**2)+3*np.exp(-(np.log2(f/640)/.25)**2)-4*np.exp(-(np.log2(f/820)/.12)**2))
        return np.maximum(db, -80)
    y = morph(x, .1, 12., shape)
    t = seconds()
    u = ramp(t, .3, 4.8)[:, None]
    mid = y.mean(axis=1, keepdims=True)
    y = mid+(y-mid)*(1-u)
    pressed = np.tanh(3.2*y)/3.2*1.25
    y = y*(1-.6*u)+pressed*.6*u
    # He moves away from it, and we go with him. Above the page it is gone.
    away, over = scene("landing")["scoot"][0]["end"], scene("landing")["room"]["overhead"]
    level = np.interp(t, (-2, .2, 2.4, away-1.6, away, over-.2, over+1.2), (0, 0, -3, -8, -12, -26, -70))
    level[t > over+1.2] = -120
    y = y*gain(level)[:, None]
    from acoustics import air
    box = np.zeros((frames(16), 2))
    box[:] = (y*u)[:len(box)]
    y[:len(box)] += .28*air(box, "studio")
    return y.astype("f4")


def underwater(x, down, line, face, up):
    """The whole mix goes under with the lens. From `line` on the surface slides
    down the picture, over his face, and by `up` there is only air."""
    def shape(t, f):
        u = float(ramp(np.array(t), down-.02, down+.3))
        clear = np.exp(np.interp(t, (down, down+1.2, down+5, line-1.6, line, face, up-.45, up-.05), np.log((190, 420, 620, 1100, 1700, 3000, 7000, 16000))))
        f = np.maximum(f, 1)
        deep = np.interp(t, (line, up-.4), (1, .35))
        db = -13*deep*np.log2(np.maximum(f/clear, 1))
        db += 3*deep*np.exp(-(np.log2(f/170)/.7)**2)
        return u*np.maximum(db, -70)
    y = morph(x, down-.05, up, shape)
    t = seconds()
    g = np.interp(t, (down, down+.35, line, up-.05, up), (0, 1, 1, .1, 0))
    on = ((t > down) & (t < up))
    mid = y.mean(axis=1, keepdims=True)
    y = np.where(on[:, None], mid+(y-mid)*(1-.55*g)[:, None], y)
    return y.astype("f4")


def lay(out, t, x):
    """A finished recording goes in as it is, on the nearest sample."""
    i = round((pre+t)*sr)
    x = x[:len(out)-i]
    out[i:i+len(x)] += x.astype(out.dtype)


def july():
    """The three recordings, cut on the bar at their own tempo. Only their
    loudness is set. The third is louder: that is the curtain."""
    from acoustics import air
    from july import BARS, CUTS, TAKES, bar
    o = at["music"]
    out = np.zeros((frames(total), 2), "f4")
    levels = {1: -21.5, 2: -19.5, 3: -15.5}
    for k, (path, first) in TAKES.items():
        x = read(root/path, 2).astype(float)
        # The bows of a downbeat start a moment before it. Bring them along.
        lead = frames(.055 if k > 1 else .012)
        a, n = round(first*bar*sr), round(BARS*bar*sr)
        if a < lead:
            x, a = np.concatenate((np.zeros((lead, 2)), x)), a+lead
        piece = x[a-lead:a+n].copy()
        piece *= gain(levels[k]-loudness(piece)[0])
        piece[:lead] *= np.linspace(0, 1, lead)[:, None]**2
        stop = frames(.055 if k < 3 else .10)               # and stop before the next bar's bows
        piece[-stop:] *= np.cos(np.linspace(0, np.pi/2, stop))[:, None]**2
        if k == 3:                                          # the hall goes on after the last bar
            tail = np.concatenate((piece[-frames(.6):], np.zeros((frames(4.), 2))))
            tail[:frames(.4)] *= np.linspace(0, 1, frames(.4))[:, None]**2
            lay(out, o+CUTS[k]+BARS*bar-.6, .6*air(tail, "stage"))
        lay(out, o+CUTS[k]-lead/sr, piece)
    return out


def astra_cut():
    """Astra's own recording, cut on its bars where the pane cuts its film."""
    o = at["films"]
    cuts = [(c["from"], c["until"], c["from"]+c["shift"]) for c in scene("films")["cuts"]]
    stems = {}
    for name in ("Music", "Places"):
        x = read(root/f"public/astra/{name}.flac", 2)
        out = np.zeros((frames(total), 2), "f4")
        for j, (a, b, source) in enumerate(cuts):
            join = .03 if j else .01
            after = .03 if j < len(cuts)-1 else 1.2
            i0, i1 = frames(max(0, source-join)), frames(source+b-a+after)
            piece = x[i0:i1].copy()
            t = np.arange(len(piece))/sr-(source-i0/sr)
            piece *= (ramp(t, -join, 0) if source else np.ones(len(t)))[:, None]
            piece *= (1-ramp(t, b-a, b-a+after))[:, None]
            lay(out, o+a-(source-i0/sr), piece)
        stems[name] = out
    return stems


def hold(x):
    """Somebody presses pause. The music stops there and then, its hall too, and
    after the next click it goes on with exactly the sample that was missing."""
    stop, go = halt()
    i, j, edge = frames(pre+stop), frames(pre+go), frames(.004)
    out = x.copy()
    out[i:j] = 0
    out[j:] = x[i:i+len(x)-j]
    out[i-edge:i] *= np.linspace(1, 0, edge)[:, None]**2
    out[j:j+edge] *= np.linspace(0, 1, edge)[:, None]**.5
    return out


def limiter(x):
    peak = ndimage.maximum_filter1d(np.abs(x).max(axis=1), frames(.023))
    g = np.minimum(1., CEILING/np.maximum(peak, 1e-5))
    return ndimage.uniform_filter1d(g, frames(.014))[:, None]


def window(x, section, tail=0.):
    a = frames(pre+at[section])
    return x[a:a+frames(lasts[section]+tail)]


def tracks(music, deep, g):
    """Every scene's music and every group of effects as a file of its own, as loud as in
    the print. All of them together are the print, so one can be taken out for another."""
    folder, rows, rest = work/"tracks", {}, None
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.flac"):
        old.unlink()
    fx = {"effects-"+f.stem[3:]: f for f in sorted(parts.glob("fx-*.npz"))}
    for name in (*music, *fx):
        if name in fx:
            with np.load(fx[name]) as f:
                x = np.zeros((frames(total), 2), "f4")
                x[int(f["at"]):][:len(f["x"])] = f["x"]
        else:
            x = music[name]
            if name in ("music-swirl", "music-pool", "music-films"):
                x = deep(x)
        x = x*g
        rest = x.copy() if rest is None else rest+x
        on = np.flatnonzero(np.abs(x).max(axis=1) > 1e-6)
        a, z = int(on[0]), int(on[-1])+1
        rows[name] = dict(file=name+".flac", starts=round(a/sr-pre, 6), seconds=round((z-a)/sr, 6))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-", "-c:a", "flac", "-sample_fmt", "s32", "-bits_per_raw_sample", "24",
                        str(folder/(name+".flac"))], input=x[a:z].astype("<f4").tobytes(), check=True)
    (folder/"tracks.json").write_text(json.dumps(dict(clock="`starts` in seconds from the ending's first frame", tracks=rows), indent=1))
    np.save(parts/"sum.npy", rest)


def mix():
    music = np.zeros((frames(total), 2), "f4")
    trims = {}
    extra = {"music": july()}
    astra = astra_cut()
    extra["films"] = astra["Music"]
    # The players, section by section.
    under = {}
    for name in SECTIONS:
        info = json.loads((parts/f"{name}.json").read_text())
        first = [k for k in info["stems"] if k in TUNE.get(name, ("red", "lead"))]
        lead = sum(fetch(f"{name}-{k}") for k in first)
        rest = sum(fetch(f"{name}-{k}") for k in info["stems"] if k not in first)
        if name == "year":
            # The players stop together, and the hall needs a moment longer. The
            # line alone is still there when nobody breathes.
            b = at[name]+YEAR["lift"]
            a = b-.8
            hush = np.interp(seconds(), (a, a+.1, a+.45, b-.01, b+.01), (0, -3, -9, -15, 0))
            hush[seconds() > b+.01] = 0
            hush = gain(hush)[:, None].astype("f4")
            line = fetch("year-red")
            lead, rest = (lead-line)*hush+line, rest*hush
        x = lead+clear(rest, lead) if np.ndim(rest) else lead
        low = signal.butter(2, 30, fs=sr, btype="highpass", output="sos")
        x = tone(signal.sosfilt(low, x, axis=0).astype("f4"), name)
        if name == "music":
            x = x*gain(-24-loudness(window(x, name)[:frames(4.5)])[0])+extra["music"]
            trims[name] = 0.
        elif name == "films":
            # Astra's cut keeps its level. The players sit under it, then lead.
            t = seconds()-at[name]
            town = scene(name)["write"][0]
            x = x*gain(TARGET[name]+1-loudness(window(x, name)[frames(town):])[0])*gain(np.interp(t, (-4, town-1, town+.2), (-5, -5, 0)))[:, None]+extra["films"]
            trims[name] = 0.
        else:
            trims[name] = TARGET[name]-loudness(window(x, name))[0]
            x = x*gain(trims[name])
        if name in RIDE:
            x = x*ride(RIDE[name], at[name])
        if name == "swirl":
            x = hold(x)
        under[name] = x
    # At the summit the hall is wider than the film has been before.
    a = at["year"]+YEAR["made"]-.1
    open_ = ramp(seconds(), a, a+.1)*(1-ramp(seconds(), a+6., a+6.3))
    mid = under["year"].mean(axis=1, keepdims=True)
    under["year"] = (mid+(under["year"]-mid)*(1+.3*open_[:, None])).astype("f4")
    # December plays on.
    carry = np.zeros((frames(total), 2), "f4")
    nxt = read(root/"working/december/audio/Next.wav", 2)
    carry[:len(nxt)] = nxt
    under["landing"] = under["landing"]+speaker(carry)
    for x in under.values():
        music += x
    fx = fetch("effects")+astra["Places"]
    p = at["pool"]
    music = underwater(music, p+DIVE, p+POOL["line"], p+POOL["eyes"], p+POOL["out"])
    # The dive and the splash are at the lens. Only the world behind it is muffled.
    print({k: round(float(v), 1) for k, v in trims.items()})
    whole = music+fx
    g = limiter(whole)
    print(f"limiter over 1 dB for {(g < .891).sum()/sr:.1f} s, at most {20*np.log10(g.min()):.1f} dB at {np.argmin(g)/sr-pre:.1f} s")
    # The film's last note rings out by itself and is gone with the picture.
    from music import close
    g = g*close(seconds()-at["dawn"])[:, None].astype("f4")
    if "--tracks" in sys.argv:
        tracks({**{"music-"+k: v for k, v in under.items()}, "effects-films-astra": astra["Places"]}, lambda x: underwater(x, p+DIVE, p+POOL["line"], p+POOL["eyes"], p+POOL["out"]), g)
    return music*g, fx*g


# ------------------------------------------------------------------- tone
BANDS = np.array((50, 80, 125, 200, 315, 500, 800, 1250, 2000, 3150, 5000, 8000, 12500))
# The average colour of July, The City That Answered and December, music only,
# in decibels against their own loudness (look.py --tone measures it again).
FILM = np.array((-31.9, -21.7, -19.4, -15.2, -13.8, -14.6, -15., -19.3, -22.7, -26.3, -32.6, -39.7, -45.9))
# Parts that are meant to be another colour: (cut at most, lift at most).
SHADE = {"landing": (0, 0), "open": (6, 2), "snow": (4, 2.5), "pool": (5, 2.5), "swirl": (5, 3), "music": (0, 0), "films": (3, 2), "lamp": (4, 2.5), "year": (6, 3.5), "names": (6, 4), "dawn": (3, 0)}


def colour(x):
    f, p = signal.welch(x.astype(float), sr, nperseg=8192, axis=0)
    p = p.sum(axis=1)
    return np.array([10*np.log10(p[(f >= b*.8) & (f < b*1.25)].sum()+1e-15) for b in BANDS])-loudness(x)[0]


def tone(x, section):
    """One slow curve for a whole section that brings it to the film's own colour."""
    down, up = SHADE[section]
    if not down and not up:
        return x
    part = window(x, section)
    wish = FILM-colour(part)
    wish = np.clip(np.convolve(np.pad(wish, 1, "edge"), (.2, .6, .2), "valid"), -down, up)
    f = np.linspace(0, sr/2, 2049)
    g = gain(np.interp(np.log(np.maximum(f, 20)), np.log(BANDS), wish))
    taps = np.fft.fftshift(np.fft.irfft(g))*np.hanning(4096)
    a, b = np.flatnonzero(np.abs(x).max(axis=1) > 0)[[0, -1]]
    y = x.copy()
    y[a:b+1] = signal.fftconvolve(x[a:b+1], taps[:, None], axes=0)[2048:2048+b+1-a]
    print(f"{section:8s} tone", *[f"{w:5.1f}" for w in wish])
    return y.astype("f4")


def clear(rest, lead, most=4.):
    """Where the tune sounds, the others leave its colours to it: a third of an
    octave at a time, by a few decibels, no faster than a player would."""
    n, hop = 4096, 1024
    a, b = np.flatnonzero(np.abs(lead).max(axis=1) > 1e-6)[[0, -1]]
    a, b = max(0, a-n), min(len(rest), b+n)
    f, _, z = signal.stft(rest[a:b].T, sr, "hann", n, n-hop)
    _, _, w = signal.stft(lead[a:b].T, sr, "hann", n, n-hop)
    steps = 200*2**(np.arange(16)/3)                        # 200 Hz to 6.4 kHz
    pr, pl = (np.stack([(np.abs(q)**2).sum(axis=0)[(f >= s/1.122) & (f < s*1.122)].sum(axis=0) for s in steps])+1e-12 for q in (z, w))
    pr, pl = (ndimage.uniform_filter1d(q, 9, axis=1) for q in (pr, pl))
    r, k = 10*np.log10(pr), 10*np.log10(pl)
    present = np.clip((k-(k.max(axis=0, keepdims=True)-20))/8, 0, 1)*np.clip((k.max(axis=0, keepdims=True)+58)/12, 0, 1)
    down = np.clip(r+4-k, 0, most)*present
    down = ndimage.uniform_filter1d(ndimage.uniform_filter1d(down, 3, axis=0), 9, axis=1)
    x = np.interp(np.log(np.maximum(f, 20)), np.log(steps), np.arange(16), left=-1, right=-1)
    j = np.clip(x.astype(int), 0, 14)
    curve_ = np.where((x >= 0)[:, None], down[j]*(1-(x-j))[:, None]+down[np.minimum(j+1, 15)]*(x-j)[:, None], 0)
    _, y = signal.istft(z*gain(-curve_), sr, "hann", n, n-hop)
    out = rest.copy()
    y = y.T[:b-a]
    out[a:a+len(y)] = y
    return out.astype("f4")


# Who has the tune when no line or lead is playing.
TUNE = {"snow": ("red", "lead", "gold"), "films": ("red", "gold"), "landing": ("red", "gold"), "dawn": ("gold",)}


def cut(x):
    return x[frames(pre):frames(pre+duration)]


def cues():
    from music import PARTS                                 # noqa: F401
    events, instruments = [], {}
    for name in SECTIONS:
        info = json.loads((parts/f"{name}.json").read_text())
        for n in info["notes"]:
            t = round(at[name]+n["t"], 3)
            instruments.setdefault(name, []).append([t, round(n["t"], 3), n["group"], n["name"], n["note"], n["hold"], n["db"]])
    log = json.loads((parts/"effects.json").read_text())
    return instruments, log


def small(name="Handles"):
    """The print for the journey to the machine that joins it to December. A
    sixteenth bit and its dither lie far below what the encoder leaves."""
    x = load(name).astype(float)
    a, b = np.random.default_rng(16).random((2, *x.shape))
    x += (a-b)/32768
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(sr), "-ac", "2", "-i", "-", "-c:a", "flac", "-compression_level", "8", str(work/f"{name}.flac")],
                   input=np.clip(np.round(x*32767), -32768, 32767).astype("<i2").tobytes(), check=True)


def encode(name="Ending"):
    credit = (root/"art/opus/credit.txt").read_text().strip()
    # The film's sound is made with this copy. The web join only finds its packets again with the same one.
    tool = root/"working/ffmpeg-9.0.2"
    if not tool.exists():
        return small()
    x = cut(load("Handles")).astype("<f4").tobytes()
    env = dict(os.environ, DYLD_FALLBACK_LIBRARY_PATH=str(tool/"lib"))
    subprocess.run([str(tool/"bin/ffmpeg"), "-y", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-", "-c:a", "aac", "-profile:a", "aac_low", "-b:a", "128k",
                    "-movflags", "+faststart", "-metadata", "comment="+credit, str(work/f"{name}.m4a")], input=x, check=True, env=env)


def main():
    started = wall.time()
    parts.mkdir(parents=True, exist_ok=True)
    names = [a for a in sys.argv[1:] if not a.startswith("-")]
    if "--mix-only" not in sys.argv:
        todo = names or ([] if "--effects" in sys.argv else SECTIONS)
        with ProcessPoolExecutor(max(5, min(11, os.cpu_count()//3))) as pool:
            jobs = [pool.submit(play, n) for n in sorted(todo, key=lambda n: -lasts[n])]
            if "--effects" in sys.argv or not names:
                jobs.append(pool.submit(effects))
            for job in jobs:
                print(job.result(), f"{wall.time()-started:.0f} s", flush=True)
    m, e = mix()
    whole = m+e
    if "--tracks" in sys.argv:
        print(f"all tracks together against the print: {20*np.log10(np.abs(np.load(parts/'sum.npy')-whole).max()+1e-9):.0f} dB")
    save("Handles", whole)
    save("Ending", cut(whole))
    save("Music", cut(m))
    save("Effects", cut(e))
    assert len(cut(whole)) == frames(duration)
    encode()
    for name in SECTIONS:
        x = window(whole, name)
        i, level = loudness(x)
        print(f"{name:8s} {i:6.1f} LUFS   loudest {level.max():6.1f}   peak {20*np.log10(np.abs(x).max()+1e-9):5.1f}")
    print(f"whole {loudness(cut(whole))[0]:.2f} LUFS, {wall.time()-started:.0f} s")
    notes, log = cues()
    (work/"notes.json").write_text(json.dumps(notes))
    (work/"effects-log.json").write_text(json.dumps(log, indent=0))


if __name__ == "__main__":
    sys.exit(main())
