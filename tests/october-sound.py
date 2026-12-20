# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6"]
# ///
"""Check the authoring master and AAC after uv run tools/october-mix.py --master."""
import json
from pathlib import Path
import subprocess

import numpy as np

root = Path(__file__).resolve().parents[1]
work = root/"working/october"
master = work/"review.wav"
player = root/"public/october/review.m4a"
sr = 48000


def decode(path, start=0, duration=213):
    # Decode from the start so the AAC encoder's priming is removed once.
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-ss", str(start), "-t", str(duration),
        "-f", "f32le", "-"
    ])
    x = np.frombuffer(data, "<f4").reshape(-1, 2)
    assert x.shape == (duration*sr, 2) and np.isfinite(x).all()
    return x


def prefix(path):
    return subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-t", "871",
        "-c:a", "pcm_s24le", "-f", "hash", "-"
    ])


def power(x):
    return np.mean(x*x)


def check_cut(path, codec, reference):
    streams = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-of", "json", str(path)
    ]))["streams"]
    track, = streams
    assert track["codec_name"] == codec and track["channels"] == 2
    if codec == "aac":
        assert track["profile"] == "LC" and float(track["start_time"]) == 0
    else:
        assert track["bits_per_sample"] == 24
    assert track["time_base"] == "1/48000" and int(track["duration_ts"]) == 1086*sr
    x = decode(path, 871, 215)
    assert np.max(abs(x)) < .85 and np.max(abs(x[-sr//50:])) < 1.e-5
    # Keep 50 ms windows live across the pickup and launch.
    join = x[:4*sr].reshape(-1, sr//20, 2)
    assert np.min(np.mean(join**2, axis=(1, 2))) > .0004
    assert np.max(abs(x[2*sr]-x[2*sr-1])) < .04
    october = x[2*sr:]
    if codec == "pcm_s24le":
        assert np.array_equal(october, reference)
    else:
        # Each second should line up with the lossless preview. This
        # catches offset, padding and chapter-order errors on the way out.
        for i in range(213):
            section = slice(i*sr, (i+1)*sr)
            got, expected = october[section], reference[section]
            assert power(got-expected) < .05*power(expected), i
    mono = october.mean(axis=1)
    # The first word and the closing question must stay on the same frames
    # as the original source, including after AAC encoder delay removal.
    a = round(30.48*sr)
    for offset in (0, round(7.72*sr)):
        span = slice(a+offset, a+offset+sr)
        assert np.corrcoef(mono[span], effects[span])[0, 1] > .8
    shots = json.loads((root/"art/october/cues.json").read_text())["shots"]
    cuts = [row["start"]*sr for row in shots] + [213*sr]
    for a, b in zip(cuts, cuts[1:]):
        assert power(mono[a:b]) > .5*power(october[a:b]) > .0002


preview = decode(work/"mix/October-Preview.wav")
assert prefix(master) == prefix(root/"working/september/review.wav")
assert player.stat().st_size+(root/"public/previously/intro.m4a").stat().st_size < 25*1024**2
encoded = player.read_bytes()
assert 0 < encoded.find(b"moov") < encoded.find(b"mdat")
music = decode(work/"mix/October-Music.wav").mean(axis=1)
effects = decode(work/"mix/October-Foley.wav").mean(axis=1)
check_cut(master, "pcm_s24le", preview)
check_cut(player, "aac", preview)
for at in (80.15, 177.1):
    a = round(at*sr)
    assert power(effects[a:a+sr]) > 1.5*power(music[a:a+sr])
print("Verified the 14:31 unchanged prefix, two-second pickup, 3:33 chapter and 18:06 authoring master.")
