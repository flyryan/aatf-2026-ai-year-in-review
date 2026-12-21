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
sheet = json.loads((root/"art/october/cues.json").read_text())
start, duration = sheet["start"], sheet["duration"]
times = {shot["id"]: shot["start"] for shot in sheet["shots"]}


def decode(path, start=0, duration=duration):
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
        "ffmpeg", "-v", "error", "-i", str(path), "-t", str(start-2),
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
    assert track["time_base"] == "1/48000" and int(track["duration_ts"]) == (start+duration)*sr
    x = decode(path, start-2, duration+2)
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
        for i in range(duration):
            section = slice(i*sr, (i+1)*sr)
            got, expected = october[section], reference[section]
            assert power(got-expected) < .05*power(expected), i
    mono = october.mean(axis=1)
    # The orchestra now plays straight from the shutters to the returns.
    # A splice or silent patch at the old interview cut would be audible.
    mark = times["withdrawal"]
    seam = mono[(mark-1)*sr:(mark+1)*sr].reshape(-1, sr//20)
    assert np.min(np.mean(seam**2, axis=1)) > 1e-5
    cuts = [at*sr for at in times.values()] + [duration*sr]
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
for at in (times["printer"]+.15, times["genie"]+4.1):
    a = round(at*sr)
    assert power(effects[a:a+sr]) > 1.5*power(music[a:a+sr])

def clock(seconds):
    return f"{seconds//60}:{seconds%60:02d}"


print(f"Verified the {clock(start-2)} unchanged prefix, two-second pickup, "
      f"{clock(duration)} chapter and {clock(start+duration)} authoring master.")
