"""Frame-locked scoring clock shared with the renderer and editor."""
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
from scipy import signal
from scipy.interpolate import PchipInterpolator
from scipy.io import wavfile

root = Path(__file__).resolve().parents[2]
out = root / "working/december/astra/audio"
sheet = json.loads((root / "art/astra/pulse.json").read_text())
sr = 48000
beat = 60 / sheet["bpm"]
division = sheet["division"]
step = beat / division
duration = beat * sheet["beatsPerBar"] * sheet["bars"]
hits = {k: [i * 60 / (sheet["bpm"] * division) for i in v] for k, v in sheet["beats"].items()}
pitches = sheet["pitches"]


def hz(note):
    return 440 * 2 ** ((np.asarray(note) - 69) / 12)


def frames(d):
    return round(d * sr)


def time(d):
    return np.arange(frames(d)) / sr


def bus(seconds=duration):
    return np.zeros((frames(seconds), 2), np.float64)


def unit(a):
    return a / max(np.abs(a).max(), 1e-8)


def curve(t, knots):
    x, y = zip(*knots)
    return PchipInterpolator(x, y)(np.clip(t, x[0], x[-1]))


def ramp(t, start, end):
    v = np.clip((t - start) / (end - start), 0, 1)
    return v * v * (3 - 2 * v)


def fade(t, attack, release):
    return ramp(t, 0, attack) * ramp(t, t[-1], t[-1] - release)


def band(a, lo, hi, poles=3):
    sos = signal.butter(poles, [lo, hi], fs=sr, output="sos", btype="bandpass")
    return signal.sosfiltfilt(sos, a, axis=0)


def put(track, t, wave, gain=1., pan=0.):
    """Positive pan is camera right. Trim only outside the requested bus."""
    start = frames(t)
    i, j = max(0, -start), min(len(wave), len(track) - start)
    if j <= i:
        return
    theta = (np.clip(pan, -1, 1) + 1) * (np.pi / 4)
    level = np.stack([np.cos(theta) * gain, np.sin(theta) * gain], axis=-1)
    track[start+i:start+j] += (wave[i:j, None] if wave.ndim == 1 else wave[i:j]) * (
        level if level.ndim == 1 else level[i:j]
    )


def read(path, channels=1):
    raw = check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
                        "-ar", str(sr), "-ac", str(channels), "-f", "f32le", "-"])
    a = np.frombuffer(raw, "<f4").astype(float)
    return a.reshape(-1, channels) if channels > 1 else a


def save(name, wave):
    out.mkdir(parents=True, exist_ok=True)
    assert np.isfinite(wave).all()
    wavfile.write(out / f"{name}.wav", sr, wave.astype("<f4"))
