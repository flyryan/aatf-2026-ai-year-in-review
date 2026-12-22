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


def check_balance(x):
    # Leave space for the score between ratchet accents. Check 100 ms
    # windows in stereo so a panned contact cannot disappear in the fold.
    def windows(stereo):
        clips = stereo[sr*20:sr*30].reshape(-1, sr//10, 2)
        return np.mean(clips**2, axis=(1, 2))

    ratio = windows(x) / windows(stem("Music"))
    assert np.count_nonzero(ratio > 1) <= 10
    assert 1 < ratio.max() < 10**(.6)

    # A distinct capstan contact and a low turning sound under the page.
    assert -25 < power(x, 97.176, 97.24) < -21
    deck = x[sr*98:sr*102].mean(axis=1)
    spectrum = np.abs(np.fft.rfft(deck))**2
    frequencies = np.fft.rfftfreq(len(deck), 1/sr)
    body = spectrum[(frequencies > 100) & (frequencies < 835)].sum()
    hiss = spectrum[(frequencies > 3320) & (frequencies < 6490)].sum()
    assert body > 8 * hiss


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


def check_desks(x):
    # Quiet Council microphones. Sound follows the folder, imprint and
    # drawer, with only room tone while the camera holds the access date.
    assert power(x, 152.2, 152.68) < -37 and power(x, 154.4, 156.4) < -37
    assert power(x, 153.2, 153.49) > -35
    assert -32 < power(x, 156.7, 156.81) < -25
    pause = power(x, 164, 165)
    assert pause < -39
    for a, b in [(160.67, 161.53), (161.54, 162.95), (166.66, 167.4), (168.1, 168.22)]:
        assert power(x, a, b) > pause + 5, (a, b)


def check_contacts(x):
    cues = json.loads(subprocess.check_output(["node","--experimental-strip-types",
        str(root/"tools/september-reach.mjs"),"--export"]))
    # The two lid stops and the bottom of the bin should be distinct
    # from the hinge and the rustle when the red stripe first goes inside.
    for cue in ("contact", "clear", "impact", "shut"):
        at = cues[cue]
        assert power(x, at - .022, at + .042) > -27, at
    for cue in ("contact", "lift", "clear", "release", "impact", "shut"):
        at = cues[cue]
        strike = x[round(sr*(at-.058)):round(sr*(at+.067))].mean(axis=1)
        assert abs(np.argmax(abs(strike))/sr-.058) < .009, cue
    for cue in ("enter", "close"):
        at = cues[cue]
        assert power(x, at, at+.08) > power(x, at-.10, at-.02)+6, cue

    # Keep the quick wax impressions lighter than the carton impact.
    for i in range(6):
        at = 175.69 + .79 * i + .417
        assert -33 < power(x, at - .02, at + .09) < -26, at


def check_observatory(x):
    for a, b in [(182.14, 184), (184.12, 186.5), (187, 190),
                 (192.49, 195.71), (195.8, 196.8), (197.12, 197.5)]:
        assert power(x, a, b) > -33, (a, b)
    # Both brass rims continue to resonate after the movement stops.
    for at, frequency in [(184, 293.665), (186.5, 369.994)]:
        tail = x[round(sr*(at+.15)):round(sr*(at+.51))].mean(axis=1)
        phase = 2j * np.pi * frequency * np.arange(len(tail)) / sr
        assert abs(np.mean(tail * np.exp(phase))) > 10**(-49/20), at
    # As the horizontal beam meets the gap and the reticle closes,
    # two short pulses rise out of the descending scanner.
    for focus in [197.37, 197.62]:
        before = power(x,focus-.07,focus)
        after = power(x,focus+.01,focus+.082)
        assert after > before+2, (focus,before,after)
    assert power(x, 198.42, 199) < -48


if __name__ == "__main__":
    check_performance()
    effects = stem("Foley")
    check_balance(effects)
    check_railway(effects)
    check_academy(effects)
    check_desks(effects)
    check_contacts(effects)
    check_observatory(effects)
    print("September stereo stems, score, feature, tape meter and picture cues OK")
