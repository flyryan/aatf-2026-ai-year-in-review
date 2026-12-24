"""June 22. The warnings come from inside the atlas, then the attacks cross it."""

import json
from pathlib import Path
import runpy
import subprocess
from types import SimpleNamespace

import numpy as np
from scipy import signal

here = Path(__file__).resolve().parent
fx = SimpleNamespace(**runpy.run_path(str(here / "july-foley.py")))
sr = fx.sr
PEAK = -7


def pan(x):
    # Split the difference between the phone's centered table and the
    # wide layout's right-hand illustration. Only the rim comes forward.
    return .13 + .59 * np.asarray(x) / 195


def harp(o, key, duration):
    bank = o.banks["harp"]
    k = min(bank, key=lambda v: abs(key - v))
    raw, lead = o.source(bank[k][0])
    speed = 2 ** ((key - k) / 12)
    x = signal.resample_poly(raw[:round(duration * sr * speed)].mean(axis=1),
                             1000, round(1000 * speed))
    return x, lead / (speed * sr)


def warnings(track, cues, orchestra):
    # Two distant responses followed by three across the Atlantic. Travel
    # with the same point on the turning globe during each note's release.
    for cue, key in zip(cues, (59, 66, 64, 67, 71), strict=True):
        at = cue["at"] - 78
        path = pan(cue["x"])

        def follow(x, offset):
            t = np.arange(len(x)) / sr
            return np.interp(t + offset, np.arange(len(path)) * .05 - .3, path)

        pluck, lead = harp(orchestra, key, 1.34)
        # Swell into each light, which then stays on. No second strike and
        # no electronic alarm.
        rev = fx.filter_band(pluck[round(.077 * sr):round(.38 * sr)][::-1], 440, 5400)
        track.add(at - .29, rev, -31.5, follow(rev, -.29), .223, .039, .26)
        track.add(at - lead, pluck, -25.0, follow(pluck, -lead), .002, .35, .31)
        t = fx.seconds(1.28)
        freq = 440 * 2 ** ((key - 69) / 12)
        phase = fx.tau * freq * t
        body = np.sin(phase * .5) * np.exp(-t / .19)
        body += .38 * np.sin(phase) * np.exp(-t / .11)
        body += .14 * fx.filter_band(pluck[:len(t)], 260, 1700)
        track.add(at - .014, body, -23.9, follow(body, -.014), .038, .36, .14)
        shimmer = sum(g * np.sin(phase * h + .18 * np.sin(t * m))
                      for g, h, m in ((.74, 2.005, 9), (.39, 2.997, 12), (.27, 4.021, 33)))
        # The actual light peaks in the centre of the ring. Excite a
        # muted glass foot with the onset of each harp note.
        glow = fx.filter_band(pluck[:len(t)], 1450, 5800) * np.exp(-t / .086)
        track.add(at - lead, glow, -29.8, follow(glow, -lead), .003, .23, .24)
        swell = np.exp(-((t - .071) / .139)**2)
        track.add(at - .047, shimmer * swell, -30.25, follow(t, -.047), .093, .22, .32)


# What the strings hold when an attack lands: two notes for the kettledrums and
# those a blow can ring on. The first ones leave E, G and B to the harp above.
# The score has the same chords, in advisory() in june-score.py.
CHORDS = ((80.8, (47, 52), (55, 59, 62)), (84.45, (53, 50), (62, 65, 68, 71, 74)),
          (85.5, (54, 49), (61, 64, 66, 70, 73, 76)), (86.58, (54, 49), (61, 64, 67, 70, 73, 76, 79)))
KETTLES = dict(Timpani2_Hit=46.9, Timpani3_Hit=49.65, Timpani4_Hit=52.33)
CUT = 90.2


def attacks(track, cues):
    # The low, rolling weight of the globe, and once more as its brass ring
    # rises towards the wheel of the sewing machine.
    track.add(.42, fx.sample("roll", .43, 0, 2.294, (53, 339)), -34.2,
              (.29, -.22), 1.29, 1.63, .23)
    track.add(8.9, fx.sample("roll", .55, 0, 1.25, (61, 520)), -31.8,
              (.34, .05), 1.71, .16, .2)
    # Each attack draws a breath of air across the globe. The flights shorten
    # from 0.9 to 0.5 s and more of them overlap.
    count = len(cues)
    for i, cue in enumerate(cues):
        at, land = cue["at"] - 78, float(pan(cue["x"]))
        origin = float(pan(cue["x0"]))
        near = i/(count-1)
        # Only the second half of the flight can be heard, coming closer fast.
        flight = .5*(cue["at"] - cue["from"])
        t = fx.seconds(flight + .02)
        air = track.air(t, 700 + 200*near, 3600 + 900*near) * (t/t[-1])**3
        track.add(at - flight, air, -50 + 3*near, ((origin + land)/2, land), .1, .04, .17)


def drums(orchestra):
    folder = orchestra.recordings / "Percussion"
    out = {}
    for name in (*KETTLES, "BDrumNewhit"):
        for v in ("v3", "v4") if name in KETTLES else ("v6",):
            for r in (0, 1):
                sub = "Timpani/" if name in KETTLES else ""
                x, lead = orchestra.source(folder / f"{sub}{name}_{v}_rr{r+1}_Sum.wav")
                out[name, v, r] = x.mean(axis=1), lead
    return out


def blows(cues, orchestra, length):
    """Every attack strikes the globe. Recorded kettledrums, tuned to the chord
    of the strings and set in their hall, with a bass drum under the heavy ones
    and a hollow bronze ring over all of them that a phone still plays."""
    rng = np.random.default_rng(62290)
    dry, sent = np.zeros((length, 2)), np.zeros((length, 2))
    skins = drums(orchestra)
    count = len(cues)
    far = np.array([abs(cue["x"] - cue["x0"]) for cue in cues])

    def strike(at, x, peak, land, wet=1):
        x = x*fx.ease((len(x) - np.arange(len(x)))/sr/.05)
        x *= fx.gain(peak)/np.max(abs(x))
        i = round((at - 78 + 2)*sr)
        n = min(len(x), length-i)
        for ch, sign in enumerate((-1, 1)):
            dry[i:i+n, ch] += np.sqrt((1 + sign*land)/2)*x[:n]
            sent[i:i+n, ch] += wet*np.sqrt((1 + sign*.55*land)/2)*x[:n]

    for i, cue in enumerate(cues):
        at, near, land = cue["at"], i/(count-1), float(pan(cue["x"]))
        # The farther an attack has come, the heavier it lands.
        weight = min(1, far[i]/200)
        gap = (cues[i+1]["at"] if i+1 < count else CUT) - at
        _, (root, other), notes = [c for c in CHORDS if c[0] <= at+.02][-1]
        # They grow with the music, then make room as they crowd together.
        level = 2*(weight-.5) + 2.2*min(1, near/.35) - 9.5*max(0, near-.35)
        # The kettles change between the bass and a second note of the chord.
        key = other if i % 2 else root
        name = min(KETTLES, key=lambda k: abs(KETTLES[k]-key))
        raw, lead = skins[name, "v4" if weight > .45 or near > .8 else "v3", i//2 % 2]
        speed = 2**((key - KETTLES[name] + rng.uniform(-.06, .06))/12)
        long = min(1.5, .42 + 1.5*gap)*rng.uniform(.9, 1.1)
        t = np.arange(round(long*sr))
        x = np.interp(t*speed, np.arange(len(raw)), raw, right=0)
        strike(at - lead/sr/speed, x*np.exp(-t/sr/(.6*long)), PEAK + level, land)
        if weight > .5 and gap > .12 or i == count-1:
            raw, lead = skins["BDrumNewhit", "v6", i % 2]
            t = np.arange(round(.8*sr))
            x = np.interp(t*1.12, np.arange(len(raw)), raw, right=0)
            strike(at - lead/sr/1.12, x*np.exp(-t/sr/.24), PEAK - 2.5 + level, .4*land, .8)
        # Two notes of the chord ring on in the metal, higher with every landing.
        middle = 64 + 12*near + (2.5 if i % 2 else -1.5) - 3*weight
        t = fx.seconds(min(.9, .3 + 1.1*gap))
        x = np.zeros_like(t)
        for k, n in enumerate(sorted(notes, key=lambda n: abs(n-middle))[:2]):
            f = 440*2**((n + rng.uniform(-.05, .05) - 69)/12)
            for ratio, strength, decay in ((1, 1, .3), (2.004, .5, .17), (2.92, .24, .08)):
                x += (1, .7)[k]*strength*np.sin(fx.tau*(f*ratio*t + rng.uniform()))*np.exp(-t/(decay*(.4+t[-1])))
        strike(at, x*fx.ease(t/.004), PEAK - 7.5 + level, land)
    # The score's own hall, with its own early returns.
    score = runpy.run_path(str(here / "overture-score.py"))["reverb"].__globals__
    score.update(FRAMES=length, mix=np.zeros((length, 2)))
    score["RNG"].bit_generator.state = np.random.default_rng(2290).bit_generator.state
    score["reverb"](.62*sent, 2.83, .028, .46)
    x = dry + score["mix"]
    # It breaks off with the music at the wheel.
    t = np.arange(length)/sr - 2 + 78 - CUT
    return x*(fx.gain(-14*fx.ease(t/.07))*fx.ease((.5-t)/.43))[:, None]


def globe():
    cues = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", str(here / "june-globe.mjs"), "--export"
    ]))
    orchestra = SimpleNamespace(**runpy.run_path(str(here / "july-orchestra.py")))
    track = fx.Track(np.zeros((round(14.7 * sr), 2)), 220626)
    warnings(track, cues["signals"], orchestra)
    attacks(track, cues["attacks"])
    return track.bus[2 * sr:] + blows(cues["attacks"], orchestra, len(track.bus))[2 * sr:]
