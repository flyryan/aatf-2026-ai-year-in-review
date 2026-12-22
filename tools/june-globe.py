"""June 22. The warnings come from inside the atlas, the shell lands in front."""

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
library = here.parent / "art/september/foley"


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
        # Swell into each light, then let the two expanding rings colour
        # the tail. No second strike or electronic alarm.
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
        swell = sum(g * np.exp(-((t - .071 - age) / .139)**2)
                    for g, age in ((1, 0), (.61, .436), (.31, .852)))
        track.add(at - .047, shimmer * swell, -30.25, follow(t, -.047), .093, .22, .32)


def shield(track, cues, orchestra):
    # A bowed metal pivot and the low, rolling weight of the globe.
    track.add(.42, fx.sample("roll", .43, 0, 2.294, (53, 339)), -34.2,
              (.29, -.22), 1.29, 1.63, .23)
    spring = fx.sample(str(library / "spring"), .63, .247, 1.48, (123, 1680))
    track.add(5.26, spring[:round(1.42 * sr)], -29.5, (.42, -.19), .49, .44, .18)
    # Tiny glass contacts and a rounder, heavier frame behind each one.
    # Use different takes and edge pitches as the spiral tightens.
    ticks = (.2527, .3761, .5589, .7802, .8999, 1.1243, 1.2715)
    rims = (.1511, .2819, .4430, .5588, .7996)
    for i, cue in enumerate(cues["glass"]):
        at, pos = cue["at"] - 78, pan(cue["x"])
        ring = int(i >= 18) + int(i >= 30) + int(i >= 36)
        speed = (.8 + .07 * ring) * track.rng.uniform(.86, 1.14)
        db = -35.9 + track.rng.uniform(-1.75, 1.42) + .24 * ring
        if i in (0, 18, 30):
            db += 1.4
        mark = ticks[i % len(ticks)]
        tap = fx.sample(str(library / "tiles"), speed, mark - .009, mark + .063, (300, 5700))
        tap = fx.filter_band(np.tanh(tap / (.072 * np.max(abs(tap)))), 308, 2230)
        track.add(at - .009 / speed, tap, db - 4.3, pos, .012, .038, .17)
        mark = rims[i % len(rims)]
        edge = fx.sample("shards", speed, mark - .011, mark + .065, (2910, 9350))
        track.add(at - .009 / speed, edge, db - 4, pos, .016, .04, .22)
        t = fx.seconds(.204)
        f = (204 + 44 * ring) * speed
        contact = np.sin(fx.tau * t * f) * np.exp(-t / .029)
        contact += .42 * np.sin(fx.tau * t * f * 2.47) * np.exp(-t / .028)
        track.add(at - .001, contact, db - 1.9, pos, .009, .06, .16)
        # The thin green edge rings for a fraction longer on the loose
        # outer tiles. Sustain across neighbours to avoid a drum roll.
        t = fx.seconds(.53)
        key = (79, 83, 86, 90, 88, 85, 83, 81, 78, 76)[i // 4]
        top = 440 * 2 ** ((key - 69) / 12)
        gleam = sum(w * np.sin(t * fx.tau * top * h + track.rng.uniform(0, 6))
                    for w, h in ((.6, .997), (.6, 1.004), (.13, 2.012), (.07, 3.053)))
        gleam *= np.exp(-t * (6.6 + ring))
        track.add(at + .008, gleam, db + 1.6, pos, .043, .165, .36)
        brush = track.air(t, 2360, 5960)*np.exp(-t*9)
        track.add(at - .01, brush, db - 3.5, pos, .052, .193, .16)
    # Final catch and one continuous reflection, broken into little
    # accents where the film catches the light over four more panels.
    catch = fx.sample("catch", .74, .098, .44, (105, 4900))
    track.add(at - .020 / .74, catch, -26.9, pos, .005, .22, .19)
    x, lead = harp(orchestra, 74, 1.56)
    track.add(87.963 - 78 - lead, x, -29.4, .08, .024, .54, .36)
    for contact, key in zip(cues["shine"], (69, 74, 76, 78), strict=True):
        x, lead = harp(orchestra, key, .84)
        x = fx.filter_band(x, 730, 7100)
        track.add(contact["at"] - 78 - lead, x, -36.9, pan(contact["x"]), .035, .39, .28)


def globe():
    cues = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", str(here / "june-globe.mjs"), "--export"
    ]))
    orchestra = SimpleNamespace(**runpy.run_path(str(here / "july-orchestra.py")))
    track = fx.Track(np.zeros((14 * sr, 2)), 220626)
    warnings(track, cues["signals"], orchestra)
    shield(track, cues, orchestra)
    return track.bus[2 * sr:]
