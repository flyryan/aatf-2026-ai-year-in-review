"""Speed, distance and stereo reflections for The City That Answered."""
from fractions import Fraction
from functools import lru_cache
from hashlib import sha256
import json
from subprocess import run

import numpy as np
from scipy import signal
from scipy.ndimage import map_coordinates

from pulse import band, root, read, frames, time, unit, sr, fade, ramp

catalog = json.loads((root / "art/astra/foley.json").read_text())


@lru_cache(maxsize=9)
def field(number, stereo=False):
    ref = catalog[str(number)]
    if ref["license"] != "CC0-1.0":
        raise ValueError(ref["url"])
    target = root / "working/december/astra/field" / f"{number}.mp3"
    if not target.exists():
        target.parent.mkdir(exist_ok=True, parents=True)
        tmp = target.with_suffix(".part")
        run(["curl", "-fsSL", "--retry", "2", "--max-time", "300",
             ref["preview"], "-o", str(tmp)], check=True)
        if sha256(tmp.read_bytes()).hexdigest() != ref["sha256"]:
            raise ValueError(f"Check the take at {ref['url']}")
        tmp.replace(target)
    if sha256(target.read_bytes()).hexdigest() != ref["sha256"]:
        raise ValueError(f"Unexpected recording {target}")
    return read(target, 2 if stereo else 1)


def tape(x, speed):
    if speed == 1:
        return x
    ratio = Fraction(float(speed)).limit_denominator(1800)
    return signal.resample_poly(x, ratio.denominator, ratio.numerator, axis=0, window=("kaiser", 8.5))


def bend(x, positions):
    limit = np.max(np.diff(positions)) * sr
    if limit > 1.05:
        sos = signal.butter(6, sr * .46 / limit, fs=sr, output="sos")
        x = signal.sosfiltfilt(sos, x, axis=0)
    if x.ndim == 1:
        return map_coordinates(x, [positions * sr], order=3)
    return np.stack([map_coordinates(y, [positions * sr], order=3) for y in x.T], axis=-1)


def cut(number, start, stop, rate=1, edges=(.001, .04), filters=(85, 16000), stereo=False):
    a = field(number, stereo)[frames(start):frames(stop)]
    x = tape(band(a, *filters), rate)
    env = fade(np.arange(len(x))/sr, *edges)
    return unit(x * (env[:, None] if stereo else env))


# Seconds to decay 60 dB at low frequencies, predelay, and the delays
# of the first strong reflections (milliseconds). Longer than the gaps
# between notes, shorter than the gaps between physical locations.
rooms = {
    "studio":  (.49, .009, (4.2, 7.4, 11.1, 16.2, 22.3)),
    "square":  (1.9, .048, (23.8, 49, 77.4, 95.3, 130.2)),
    "stage":   (1.8, .018, (12.7, 22.4, 26.8, 34.4, 41.7, 57.2)),
    "river":   (3.1, .038, (30.2, 34.6, 53.7, 70.6, 95.9)),
    "heights": (4.1, .066, (52.7, 71.1, 93.7, 115.2, 176.9, 211)),
}


@lru_cache(maxsize=None)
def impulse(room, ear):
    rt, delay, specular = rooms[room]
    rng = np.random.default_rng(10390 + list(rooms).index(room) * 79 + ear)
    t = time(rt * 1.12)
    x = t - delay * (1 + .05 * ear)
    early = np.zeros_like(t)
    for i, r in enumerate(specular):
        d = frames(.001 * r * rng.uniform(.925, 1.065))
        early[d] = (.37 - .041 * i) * (1 if (i + ear) % 3 else -.81)
    early = band(early, 95, 10200, 2)
    diffuse = np.zeros_like(t)
    for lo, hi, k, vol in [(125, 542, 1, .93), (500, 2700, .86, .94), (2500, 7020, .62, .69),
                           (6750, 13800, .4, .40)]:
        tail = band(rng.standard_normal(len(t)), lo, hi, 2)
        diffuse += vol * tail * np.exp(-6.908 * x / (rt * k))
    diffuse *= ramp(x, .0001, min(rt * .036, .073))
    return .84 * diffuse / np.linalg.norm(diffuse) + early


def air(source, room):
    """Wet only. Keep the direct attack of every object in its own position."""
    wet = np.zeros_like(source)
    if not source.any():
        return wet
    nz = np.flatnonzero(np.any(source != 0, axis=1))
    start, stop = nz[0], nz[-1] + 1
    section = source[start:stop]
    for side in range(2):
        impulse_response = impulse(room, side)
        part = .70 * section[:, side] + .39 * section[:, 1-side]
        n = min(len(source)-start, len(part) + len(impulse_response) - 1)
        wet[start:start+n, side] = signal.oaconvolve(part, impulse_response)[:n]
    return wet


if __name__ == "__main__":
    for entry in catalog:
        wave = field(entry)
        print(entry, catalog[entry]["title"], f"{len(wave)/sr:.2f} s, verified")
