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


if __name__ == "__main__":
    check_performance()
    stem("Foley")
    print("September stereo stem lengths, score, feature and tape meter OK")
