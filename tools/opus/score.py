# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Fourteen Lines: perform, balance and print.

    uv run --python 3.10 --offline tools/opus/score.py

Reads art/opus/sonnet.json (the tune) and art/opus/foley.json (the effects) and
writes Sonnet.wav, Handles.wav, Music.wav and Effects.wav to working/opus/audio.
"""
from concurrent.futures import ProcessPoolExecutor
import sys
import time as clock

import numpy as np
from scipy import ndimage, signal

from desk import STOP, beat, frames, gain, out, parts, pre, span, sr, total, wavfile
from pulse import curve

TARGET = -16.2      # LUFS, between The City That Answered (-18.0) and December's last minute (-14.8)
CEILING = .74
# The master fader in decibels. It was solved for TARGET once and stays there,
# so work on one end of the film never moves the level of the other. Run with
# --level to solve it again.
LEVEL = 5.216266573136092

# Beats and decibels. The arrangement carries the dynamics; these are only hands on faders.
faders = {
    "Lead": [(-4, -7.5), (24, -7.5), (30, -6.8), (46, -7.5), (54, -6.5), (56, -9.5), (70, -10), (75, -9.5),
             (77, -7.5), (100, -6.5), (108, -7), (112, -7), (113.5, -9), (115.5, -8.5), (122, -9.5), (126, -6), (140, -5)],
    "Band": [(-4, 1), (6, 1), (10, 0), (30, .5), (50, 0), (54, -2), (57, -1), (76, -.5), (92, 0), (96, -2), (103, -1),
             (112, 0), (115.5, -2.5), (118, -2.2), (122, -3.4), (126, -1), (129, -3.5), (131, -6.5), (135, -5),
             (138, 0), (140, 1.5)],
    "Effects": [(-4, 1), (6, 1), (10, 3), (24, 4), (40, 3), (56, 4), (76, 5), (104, 5), (111, 5.5), (113, 7), (117, 5),
                (124, 3), (132, 4), (140, 3)],
}
# Where the effects start to be rounded off, in dB before the master.
corners = [(-4, -20), (6, -20), (10, -17), (26, -16), (56, -18), (76, -20), (95, -18), (104, -18), (112, -17),
           (120, -17), (126, -20), (136, -17), (140, -14)]
hall = {"First": .42, "Town": .46, "Answer": .40, "Doors": .52}
tune = {"before": 5601, "choke": 5602, "after": 5603}       # the dice for each part of the lead


def job(name):
    """Play one part of the sheet in its own process."""
    import foley
    import lead
    import orchestra
    if name == "effects":
        return foley.perform()
    if name in tune:
        p = lead.Lead(tune[name])
        getattr(lead, name)(p)
        return (p.dry if name == "choke" else p.hall(level=.40)), p.hammers
    return orchestra.perform(name).hall(level=hall[name])


def soften(x):
    """Round off the paper and pencil transients, which poke further out than their
    loudness says. A gain curve, so room.py can use it on one sound at a time."""
    peak = ndimage.maximum_filter1d(np.abs(x).max(axis=1), frames(.004))
    t = (np.arange(0, len(x)/sr+.01, .005)-pre)/beat
    most = np.interp(np.arange(len(x))/sr, (t*beat)+pre, gain(curve(t, corners)))
    # Three to one above the corner, so the big ones are still the big ones.
    g = np.minimum(1., (np.maximum(peak, 1e-9)/most)**(-2/3))
    return ndimage.uniform_filter1d(g, frames(.003))[:, None]


def silence():
    """A hand on every string. Two milliseconds, ending on the beat."""
    g = np.ones(frames(total))
    end = frames(pre+STOP*beat)
    n = frames(.002)
    g[end-n:end] = np.linspace(1, 0, n)
    g[end:] = 0
    return g[:, None]


def ride(x, knots):
    t = np.arange(0, len(x)/sr+.01, .005)
    level = gain(curve((t-pre)/beat, knots))
    return x*np.interp(np.arange(len(x))/sr, t, level)[:, None]


def channel(name, x):
    """One stem through its strip. Rumble goes out causally, so nothing rings
    backwards into the silence."""
    low = signal.butter(2, 30, fs=sr, btype="highpass", output="sos")
    return ride(signal.sosfilt(low, x, axis=0), faders[name])


def loudness(x):
    """Integrated loudness, ITU-R BS.1770-4, and the momentary readings."""
    y = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285],
                       [1, -1.69065929318241, .73248077421585], x, axis=0)
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0)
    block, hop = frames(.4), frames(.1)
    run = np.concatenate(([0], np.cumsum((y**2).sum(axis=1))))
    ends = np.arange(block, len(run), hop)
    power = (run[ends]-run[ends-block])/block
    level = -.691+10*np.log10(power+1e-12)
    loud = power[level > -70]
    if not len(loud):
        return -99., level
    loud = power[(level > -70) & (level > -.691+10*np.log10(loud.mean())-10)]
    return -.691+10*np.log10(loud.mean()), level


def truepeak(x):
    return 20*np.log10(max(np.abs(signal.resample_poly(x[:, c], 4, 1)).max() for c in (0, 1))+1e-9)


def limiter(x):
    """The same single stereo control as the rest of December, as a gain curve."""
    peak = ndimage.maximum_filter1d(np.abs(x).max(axis=1), frames(.023))
    g = np.minimum(1., CEILING/np.maximum(peak, 1e-5))
    return ndimage.uniform_filter1d(g, frames(.014))[:, None]


def cutout(x):
    i = frames(pre)
    y = x[i:i+frames(span)].copy()
    n = frames(.003)
    y[:n] *= np.linspace(0, 1, n)[:, None]
    y[-n:] *= np.linspace(1, 0, n)[:, None]
    return y


def save(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    assert np.isfinite(x).all()
    # Someone may be splicing the last print. Swap the new one in whole.
    draft = path.with_suffix(".part")
    wavfile.write(draft, sr, x.astype("<f4"))
    draft.replace(path)


def main():
    start = clock.time()
    names = ["Town", "effects", "after", "Doors", "Answer", "First", "before", "choke"]
    with ProcessPoolExecutor(4) as pool:
        take = dict(zip(names, pool.map(job, names)))
    print(f"Performed in {clock.time()-start:.0f} s", flush=True)
    save(parts/"Hammers.wav", sum(take[k][1] for k in tune))
    take.update({k: take[k][0] for k in tune})
    shut = silence()
    stems = {
        "Lead": take["before"]*shut+take["choke"]+take["after"],
        "Band": take["First"]*shut+take["Town"]+take["Answer"]+take["Doors"],
        "Effects": take["effects"][0]*shut+take["effects"][1],
    }
    stems = {k: channel(k, x) for k, x in stems.items()}
    stems["Effects"] = stems["Effects"]*soften(stems["Effects"])
    raw = sum(stems.values())
    level = LEVEL
    if "--level" in sys.argv:
        for _ in range(4):
            level += TARGET-loudness(cutout(raw*gain(level)*limiter(raw*gain(level))))[0]
        print("LEVEL =", repr(float(level)))
    g = limiter(raw*gain(level))
    for k in stems:
        stems[k] = stems[k]*g*gain(level)
        save(parts/f"{k}.wav", stems[k])
    whole = sum(stems.values())
    save(out/"Handles.wav", whole)
    save(out/"Sonnet.wav", cutout(whole))
    save(out/"Music.wav", cutout(stems["Lead"]+stems["Band"]))
    save(out/"Effects.wav", cutout(stems["Effects"]))
    assert len(cutout(whole)) == 2_688_000 and len(whole) == frames(60.8)
    print(f"Sonnet {loudness(cutout(whole))[0]:.2f} LUFS, {truepeak(whole):.2f} dBTP, master {level:+.2f} dB, "
          f"limiter over 1 dB for {(g < .891).mean()*len(g)/sr:.2f} s, at most {20*np.log10(g.min()):.1f} dB at beat {(np.argmin(g)/sr-pre)/beat:.1f}, "
          f"{clock.time()-start:.0f} s")


if __name__ == "__main__":
    sys.exit(main())
