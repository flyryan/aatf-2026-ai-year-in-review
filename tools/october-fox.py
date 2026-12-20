# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["numpy==2.2.6", "kokoro-onnx==0.6.1", "onnxruntime==1.32.0", "phonemizer==3.6.0", "espeakng-loader==0.2.4"]
# ///
"""Recreate the snow fox's line from the local model files listed in the credits."""
from hashlib import sha256
from pathlib import Path
import subprocess

from kokoro_onnx import Kokoro
import numpy as np

root = Path(__file__).resolve().parents[1]
library = root/"working/october/audio"


def asset(name, digest):
    path = library/name
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected model file {path}")
    return str(path)


def performance(x):
    # The fox perks up on "paws", takes a breath and puts the greatest
    # emphasis on the long vowel in "freezing". Bend the recording gently
    # by varying playback speed. The moving read head stays continuous.
    u = np.arange(len(x))/len(x)
    lift = np.interp(u, [0, .03, .125, .23, .31, .4, .47, .55, .624, .72, .83, 1],
                     [.6, 1.66, 1.52, 1.55, 3.6, 1.84, .32, .83, 4.7, 3.21, 1.07, .38])
    amp = 10**(np.interp(u, [0, .41, .6, .75, .9], [-2, -.7, 2.25, 1.75, 2.04])/20)
    t = np.cumsum(2**(-lift/12))
    return np.interp(np.arange(round(t[-1])), t, x*amp)


if __name__ == "__main__":
    model = asset("kokoro-v1.0.fp16.onnx", "c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204")
    voices = asset("voices-v1.0.bin", "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d")
    clip, rate = Kokoro(model, voices).create(
        "My paws are freezing!", voice="af_heart", lang="en-us", speed=.92
    )
    take = performance(clip)
    assert 1.17 < len(take)/rate < 1.35 and np.max(abs(take)) < 1
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1",
        "-i", "-", "-ar", "48000", "-c:a", "flac", "-sample_fmt", "s16",
        str(root/"art/october/foley/fox.flac")
    ], input=take.astype("<f4").tobytes(), check=True)
