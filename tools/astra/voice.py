# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""A soloist over the roofs. Keep the form of an animal's call in the phrasing."""

import json
from functools import lru_cache

import numpy as np
from scipy.integrate import cumulative_trapezoid
from scipy.interpolate import CubicSpline
from scipy.ndimage import median_filter, gaussian_filter1d

import hydrophone
from pulse import band, bus, curve, fade, frames, hits, hz, pitches, put, read, root, save, sr, time, unit


@lru_cache(maxsize=2)
def field(which):
    return read(hydrophone.get(which))


# A few anchors by ear and spectrogram keep the tracker on the fundamental
# through the shrimp, the hydrophone noise and the harmonics of the first cry.
takes = [
    ("samoa.wav", [(.17, 300), (.27, 300), (.48, 333), (.75, 348),
                   (1.12, 356), (1.25, 374), (1.41, 414), (1.56, 443)]),
    ("samoa.wav", [(6.24, 264), (6.5, 294), (6.69, 327), (7.1, 360),
                   (7.28, 382), (7.48, 415), (7.66, 451)]),
    ("food.mp3", [(2.48, 638), (2.8, 652), (3.45, 688), (3.63, 724),
                  (3.88, 723), (4.13, 740), (4.58, 748), (4.72, 770)]),
]


@lru_cache(maxsize=3)
def path(i):
    name, knots = takes[i]
    t0, end = knots[0][0], knots[-1][0]
    a = field(name)
    knots_t = np.linspace(t0, end, round((end-t0) / .006))
    f0 = curve(knots_t, knots)
    window = np.hanning(3520)
    nfft = 16384
    for j, (moment, expected) in enumerate(zip(knots_t, f0)):
        s = frames(moment) - len(window) // 2
        spectrum = abs(np.fft.rfft(a[s:s+len(window)] * window, n=nfft))
        k = round(nfft * expected / sr)
        b = k - 10 + np.argmax(spectrum[k-10:k+11])
        l, c, r = np.log(1e-12 + spectrum[b-1:b+2])
        f0[j] = (b + .5 * (l - r) / (l + r - 2*c)) * sr / nfft
    f0 = gaussian_filter1d(median_filter(f0, 3), 1.1)
    piece = a[frames(t0):frames(end)]
    segment = band(piece, 440 if i == 2 else 225, 3100 if i == 2 else 2040)
    clock = np.arange(len(piece)) / sr + t0
    cycles = cumulative_trapezoid(np.interp(clock, knots_t, f0), dx=1/sr, initial=0)
    return cycles, segment


def phrase(i, t, frequency, offset=0.):
    # Re-read the actual recording with a variable playback speed. No loop,
    # repeated attack, phase reset or oscillator when the melody changes note.
    cycles, voice = path(i)
    locator = offset + cumulative_trapezoid(frequency, t, initial=0)
    if locator[-1] > cycles[-1]:
        raise ValueError(f"Voice {i} runs out of breath at {locator[-1]} / {cycles[-1]}")
    return unit(CubicSpline(cycles, voice)(locator))


def arrival(track):
    # Leave the upward bend of the first call intact. Slow to half speed as
    # the whale leaves the canal, then hear the answering cry from further off.
    start = hits["breach"][0]
    raw = field("samoa.wav")[frames(6.16):frames(7.84)]
    t = time(3.36)
    wave = np.interp(t * .5, np.arange(len(raw)) / sr, band(raw, 205, 2200))
    put(track, start, unit(wave) * fade(t, .34, .55), .66, np.linspace(.18, -.23, len(t)))
    t = time(3.94)
    shape = curve(t, [(0, 260), (.48, 286), (1.25, 294), (2.2, 296),
                      (2.74, 323), (3.12, 330), (3.86, 287)])
    distant = phrase(2, t, shape, 15)
    put(track, start + 1.58, distant * fade(t, 1.0, .9), .32, -.39)


def answer(track):
    # First three tones on one breath, a portamento into the fourth, then
    # the high octave as we lift away. The overtones drift with the animal.
    start, *notes = hits["song"]
    d, e, f, a, top = hz(np.array(pitches["song"]) - 12)
    u, v, w, s = (n - start for n in notes)
    t = time(w + .18)
    shape = curve(t, [(0, d*.88), (.105, d*.986), (.29, d), (.57, d*1.01), (u-.09, d),
                      (u+.05, e), (v-.076, e*.994), (v+.096, f), (v+.36, f*1.003),
                      (w-.37, f), (w-.08, f*.987), (w+.18, a*.98)])
    body = phrase(0, t, shape, 16)
    put(track, start, body * fade(t, .125, .31), .82, -.14)

    t = time(s - w + .40)
    shape = curve(t, [(0, f), (.145, a*.993), (.41, a), (1.0, a*1.006),
                      (1.37, a*.995), (s-w+.15, top*.958), (s-w+.35, top)])
    put(track, start+w-.115, phrase(1, t, shape, 8) * fade(t, .24, .35), .84, .08)

    t = time(2.86)
    shape = curve(t, [(0, a), (.23, top*.987), (.48, top), (1.21, top*1.007),
                      (2.14, top*.997), (2.55, top*.978), (2.84, a)])
    put(track, start+s-.162, phrase(2, t, shape, 113) * fade(t, .41, 1.15), .65, .15)


def performance():
    track = bus()
    arrival(track)
    answer(track)
    return track


def soundprint(track):
    """Light the throat and pectorals from the two recorded phrases."""
    rate = 20
    hop = sr // rate
    half = frames(.12)
    freqs = np.fft.rfftfreq(2 * half, 1 / sr)
    blocks = []
    for cue, half_bars in (("breach", 7), ("song", 9)):
        start = frames(hits[cue][0])
        end = start + frames(.8 * half_bars)
        # Keep both channels for the level. The wider, overlapping
        # analysis windows keep the colour stable as two calls cross.
        stereo = track[start:end].reshape(-1, hop, 2)
        energy = np.mean(stereo**2, axis=(1, 2))
        level = np.sqrt(gaussian_filter1d(energy, 1.72, mode="constant"))
        mono = track[start-half:end+half].mean(axis=1)
        windows = np.lib.stride_tricks.sliding_window_view(mono, 2 * half)[::hop]
        power = np.abs(np.fft.rfft(windows * np.hanning(2 * half)))**2
        centre = (power @ freqs) / np.maximum(1e-8, power.sum(axis=1))
        tone = gaussian_filter1d(centre, 1.02)
        # Label the first sample at the attack itself. Keep silence on
        # the outside of each block, even at variable rendering rates.
        level = np.interp(np.arange(len(level)+1), np.arange(len(level))+.5, level)
        first, last = np.flatnonzero(energy)[[0, -1]]
        level[:first+1] = 0
        level[last+1:] = 0
        blocks.append(dict(cue=cue, rms=np.rint(level*1000).astype(int).tolist(),
                           centroid=np.rint(tone).astype(int).tolist()))
    return dict(rate=rate, blocks=blocks)


if __name__ == "__main__":
    recording = performance()
    save("Singer", recording)
    (root / "art/astra/voice.json").write_text(json.dumps(soundprint(recording)) + "\n")
