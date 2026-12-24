# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Mix the July performance and physical effects against the approved June master."""

import argparse
import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import ndimage

orchestra = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-orchestra.py"))))
foley = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-foley.py"))))
parts, s = orchestra.parts, orchestra.s
sr, beat = s.sr, s.beat
folder = s.ROOT / "working/july/mix"


def effects(cache=False):
    target = folder / "effects.wav"
    if not cache or not target.is_file():
        parts.save(target, s.chapter(s.effects, scored=False))
    fx = s.j.decoded(target).astype("f8")
    # Keep air, frame contacts and the printed-card sounds separate from
    # the music. The locomotive wheel speed is set by the camera move.
    steam = np.zeros_like(fx[2 * sr :])
    train = s.u.Locomotive(steam, 0, 1.64)
    train.departure(4 * beat, 3.05, 7 - 4 * beat, -4.5)
    levels = np.interp(
        np.arange(len(fx)) / sr - 2,
        [-2, 7, 9, 12, 15, 26, 28, 37, 42, 44, 49, 55, 57, 58, 61, 63, 65, 71, 77, 80, 82],
        [
            1,
            0.84,
            1.06,
            1,
            0.84,
            0.94,
            0.82,
            0.85,
            0.92,
            1,
            0.92,
            0.80,
            0.75,
            0.55,
            0.54,
            0.71,
            0.84,
            1,
            1,
            1.04,
            0.84,
        ],
    )
    fx *= levels[:, None]
    fx[2 * sr :] += steam
    # Let the theme speak over the steam whistle, then clear the upper
    # strings as the stadium opens up. Keep every contact on its frame.
    fx *= s.amp(
        np.interp(
            np.arange(len(fx)) / sr - 2,
            [0, 1.8, 2.2, 5.8, 7.2, 12, 14, 20, 22, 25],
            [-1.6, -1.6, -4.2, -4.5, 0, 0, -2.3, -3, -1.0, 0],
        )
    )[:, None]
    fx = foley.soundtrack(fx)
    # The same train waits on the near end of the bridge in the marble, on
    # the left. It lets off steam, pulls away and rolls on into August, whose
    # mix picks up this recording where it stops here.
    train = s.u.Locomotive(fx[2 * sr :], 0, 0)
    train.play(79.45, "valve", 0, 1.1, -36.5, (-0.58, -0.5), 0.3, 0.6, 0.9, (240, 4200))
    train.play(79.6, "rolling", 1.82, 2.39, -28.8, (-0.6, -0.42), 1.7, 0.32, 0.95, (83, 2170))
    for at, offset, level in ((80, 0.024, -34.6), (81.6, 0.49, -35)):
        train.play(at, "exhaust", offset, min(0.34, 81.99-at), level, -0.52, 0.036, 0.16, 0.98, (128, 2500))
    return fx


def limited(x, trim):
    # Link both sides. Only catch transients, with no repeating beat pump.
    x *= s.amp(trim)
    envelope = ndimage.maximum_filter1d(np.max(abs(x), axis=1), round(0.015 * sr))
    gain = np.minimum(1, 0.71 / np.maximum(1e-7, envelope))
    x *= ndimage.uniform_filter1d(gain, round(0.008 * sr))[:, None]
    return x


def master(music, fx):
    x = music + fx
    for _ in range(3):
        loudness, _, peak = s.o.meter(
            ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"], x.astype("<f4").tobytes()
        )
        if abs(loudness + 17.8) <= 0.11 and peak < -1.94:
            break
        x = limited(x, -17.8 - loudness)
    return x


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--master", action="store_true", help="Rebuild the full stereo film and player audio"
    )
    parser.add_argument(
        "--cache-effects", action="store_true", help="Reuse effects for local arrangement tests"
    )
    args = parser.parse_args()
    folder.mkdir(parents=True, exist_ok=True)
    music = orchestra.performance()
    fx = effects(args.cache_effects)
    foley.verify(music[2 * sr :], fx[2 * sr :])
    mix = master(music, fx)
    for name, data in [("Music", music), ("Foley", fx), ("July", mix)]:
        parts.save(folder / (name + ".wav"), data[2 * sr :])
    parts.save(folder / "bridge.wav", mix[: 2 * sr])
    parts.save(folder / "pickup.wav", music[: 2 * sr])
    print("July", s.o.meter(["-i", str(folder / "July.wav")]))
    if args.master:
        s.render(mix)
