# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6"]
# ///
"""Check the isolated mix after running uv run tools/september-mix.py --candidate."""
import json
import subprocess
from pathlib import Path

import numpy as np

root = Path(__file__).resolve().parents[1]
source = root / "working/september"
candidate = source / "soundstage"
sheet = json.loads((root / "art/september/cues.json").read_text())
bar = sheet["beats"] * 60 / sheet["bpm"]
duration = sheet["bars"] * bar
feature = next(cue["bar"] * bar for cue in sheet["shots"] if cue["id"] == "navier")
sr = 48000


def read(path):
    # Do not resample or remix the channels. A mono or truncated stem must fail.
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-"])
    data = np.frombuffer(raw, "<f4").reshape(-1, 2)
    assert np.isfinite(data).all() and np.any(data[:, 0] != data[:, 1]), path
    return data


def stem(name):
    x = read(candidate / f"September-{name}.wav")
    assert len(x) == round(sr * duration), name
    return x


def check_performance():
    music = stem("Music")
    original = source / "mix/September-Music.wav"
    if original.exists():
        assert np.array_equal(music, read(original)), "The orchestra changed"
    preview = stem("Preview")
    proof = read(source / "score.wav")
    seam = 2 * sr
    start = round(sr * feature)
    assert np.array_equal(preview[start:start + len(proof)][seam:-seam], proof[seam:-seam])
    assert abs(preview).max() < .85 and abs(preview[-sr // 50:]).max() < .00001
    levels = np.array(json.loads((candidate / "meter.json").read_text()))
    assert levels.shape == (8 * 30, 2) and np.all((levels >= 0) & (levels <= 100))


def power(x, start, end):
    segment = x[round(sr * start):round(sr * end)].mean(axis=1)
    return 10 * np.log10(max(1e-12, np.mean(segment**2)))


def check_railway(x):
    # The carriage is quieter after the throw, and a single cage impact
    # interrupts the wings. Check the mono fold as well as the stereo mix.
    assert power(x, 103.7, 105.1) > power(x, 107.4, 108.9) + 2
    assert power(x, 106.41, 106.47) > power(x, 106.23, 106.38) + 4
    assert power(x, 119.79, 119.92) > power(x, 119.55, 119.75) + 9
    assert power(x, 121.01, 121.29) > power(x, 122, 122.5) + 4


def check_academy(x):
    assert power(x, 124.32, 128.42) > -34
    assert power(x, 130.34, 130.43) > power(x, 130.11, 130.23) + 6
    assert power(x, 139.5, 141.4) > -34
    assert power(x, 143, 144) < -48


if __name__ == "__main__":
    check_performance()
    effects = stem("Foley")
    check_railway(effects)
    check_academy(effects)
    print("September stereo stems, score, feature, tape meter and picture cues OK")
