"""One violin. It is the red line's voice.

The recordings are "Strings/Solo Violin/Arco Vib" from Versilian Studios Chamber
Orchestra 2, Community Edition (CC0), fetched by violin.py. They keep their own
vibrato, attack and bow noise. This file only decides what a player decides:
where a bow begins, which notes it joins, how long it breathes, how loud it leans
into a note, and how far it lets the beat go.
"""
from functools import lru_cache
import re

import numpy as np
from scipy import ndimage, signal

from pulse import frames, hz, ramp, sr, wavfile
from violin import target as folder

FINE = 4                                        # samples are read between samples, from 192 kHz
LOUD = .5                                      # from here on the player takes the strong recording


def smooth(x, seconds):
    """Three boxes make a bell curve, and take no time."""
    n = max(1, frames(seconds*2))
    for _ in range(3):
        x = ndimage.uniform_filter1d(x, n, mode="nearest")
    return x


@lru_cache(maxsize=None)
def bank():
    keys = {}
    for path in sorted(folder.glob("*.wav")):
        name, dynamic = re.search(r"_([A-G]\d)_([fp])$", path.stem).groups()
        keys.setdefault(dynamic, {})["C D EF G A B".index(name[0])+12*(int(name[1])+1)] = path
    assert {k: len(v) for k, v in keys.items()} == {"f": 15, "p": 15}, "Run tools/ending/audio/violin.py"
    return keys


@lru_cache(maxsize=30)
def take(dynamic, key):
    """One recording: fine samples, how to level it, where it speaks, its true pitch."""
    rate, x = wavfile.read(bank()[dynamic][key])
    assert rate == 44100 and x.dtype == np.int16
    # The two microphones hear two different rooms, and lean another way for each
    # note. One of them makes one player in one place.
    x = signal.resample_poly(x[:, 0]/32768., 160, 147)
    x = signal.sosfiltfilt(signal.butter(2, 150, fs=sr, btype="highpass", output="sos"), x)
    slow = np.sqrt(np.maximum(smooth(x**2, .075), 0)+1e-12)
    body = np.percentile(slow, 80)
    speaks = np.argmax(slow > body*(.3 if dynamic == "p" else .12))/sr
    ends = (len(slow)-np.argmax(slow[::-1] > body*.6))/sr
    # Leave the first moment of a strong bow alone. After that the player's arm,
    # not the recording's fade, says how loud it is.
    level = np.maximum(slow, body*.16)
    if dynamic == "f":
        t = np.arange(len(level))/sr-speaks
        level = body+(level-body)*ramp(t, .12, .5)
    a, b = frames(speaks+1.), frames(ends-.6)
    n = 1 << 19
    f = np.abs(np.fft.rfft(x[a:b]*np.hanning(b-a), n))
    near = []
    for h in (1, 2, 3):
        lo, hi = (int(h*hz(key)*2**(c/1200)*n/sr) for c in (-60, 60))
        p = f[lo:hi]**2
        near.append((p.sum(), 1200*np.log2((np.arange(lo, hi)*p).sum()/p.sum()*sr/n/h/hz(key))))
    cents = max(near)[1]
    return signal.resample_poly(x/level, FINE, 1), speaks, ends, float(cents)


def read(x, index):
    j = np.clip(index.astype(int), 1, len(x)-3)
    u = index-j
    a, b, c, d = x[j-1], x[j], x[j+1], x[j+2]
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))


def human(rng, notes):
    """The beat is a place to lean on. Long high notes arrive late, short ones
    run to the next, and the whole line drifts a little."""
    drift, top = 0., max(n for _, n, _ in notes)
    out = []
    for i, (t, n, d) in enumerate(notes):
        drift = .72*drift+rng.normal(0, .0065)
        late = drift+(.026 if n == top and d > .5 else 0)+(.012 if d > 1. and i else 0)-(.010 if d < .45 else 0)
        out.append([t+float(np.clip(late, -.03, .055)) if i else t+.006, n, d])
    for a, b in zip(out, out[1:]):
        a[2] = min(a[2], b[0]-a[0]) if b[0]-a[0]-a[2] < .06 else a[2]
        if -.06 < b[0]-a[0]-a[2] < .06:
            a[2] = b[0]-a[0]
    return out


def bows(notes, longest=2.9):
    """Which notes lie in one bow. A rest is a breath. A wide leap, or a bow that
    has run out, is a change of direction without one."""
    groups, used = [], 0.
    for i, (t, n, d) in enumerate(notes):
        if i:
            pt, pn, pd = notes[i-1]
            rest = t-pt-pd > .05
            if not rest and abs(n-pn) <= 7 and used+min(d, 1.4) < longest:
                groups[-1][1].append(i)
                used += d
                continue
            groups.append(["breath" if rest else "turn", [i]])
        else:
            groups.append(["breath", [i]])
        used = d
    return groups


def sing(notes, loud, seed=1, slides=()):
    """Play a phrase. `notes` are (seconds, midi, seconds) and `loud` runs from 0
    (hardly there) to 1 for each of them. Returns the sound and the seconds it
    starts before zero."""
    rng = np.random.default_rng(seed)
    played = human(rng, notes)
    groups = bows(played)
    lead = .25
    t0 = played[0][0]-lead
    length = played[-1][0]+played[-1][2]-t0+1.
    t = np.arange(frames(length))/sr+t0
    out = np.zeros(len(t))
    # Loudness: one arc over the phrase, and a small swell in every long note.
    centre = [a+min(.42*d, .5) for a, _, d in played]
    arm = np.interp(t, centre, loud)
    arm = smooth(arm, .11)
    swell = np.zeros(len(t))
    for a, _, d in played:
        if d > .6:
            u = np.clip((t-a)/d, 0, 1)
            swell += min(2.2, 1.1*d)*(np.sin(np.pi*u**.8)-.45)*((t >= a) & (t < a+d))
    swell = smooth(swell, .05)
    used = {}
    for g, (kind, members) in enumerate(groups):
        strong = np.mean([loud[i] for i in members]) > LOUD
        dynamic = "f" if strong else "p"
        first, last = played[members[0]], played[members[-1]]
        follows = groups[g+1][0] if g+1 < len(groups) else "end"
        bow = np.zeros(len(t))
        # The left hand: where the finger is at every moment of this bow.
        hand = np.full(len(t), float(first[1]))
        for a, b in zip(members, members[1:]):
            step = played[b][1]-played[a][1]
            wide = .019 if b in slides else .006 if abs(step) <= 2 else .0035
            hand += step/(1+np.exp(-np.clip((t-played[b][0]+(.035 if b in slides else 0))/wide, -40, 40)))
        if kind == "breath" and first[2] > .7:              # the finger settles into the first note
            hand -= .16*np.exp(-np.clip(t-first[0], 0, None)/.045)
        previous = None
        for k, i in enumerate(members):
            a, n, d = played[i]
            keys = bank()[dynamic]
            key = min(keys, key=lambda q: (abs(q-n), q))
            x, speaks, ends, cents = take(dynamic, key)
            lean = {6: 4., 1: 5., 11: 3.}.get(n % 12, 0.)       # leading notes a hair high, as string players do
            speed = 2**((hand-key+(lean+rng.normal(0, 1.8)-cents)/100)/12)
            into = .024 if d > .3 else .017
            begin = a-(into if k else (.055 if strong else .10))
            end = a+d+(into if i != members[-1] else {"turn": .035, "breath": .05, "end": .06}[follows])
            fall = into*2 if i != members[-1] else (.075 if follows == "turn" else min(.26, .12+.1*d))
            i0, i1 = max(0, frames(begin-t0)), min(len(t), frames(end+(0 if i != members[-1] else fall)-t0))
            run = np.cumsum(speed[i0:i1])/sr
            run -= run[0]
            count = used.get((dynamic, key), 0)
            used[dynamic, key] = count+1
            if k == 0:                                       # the bow bites, or it is laid on
                start = max(0., speaks-.012)
            else:                                            # already moving: join mid-note
                start = speaks+(.75 if strong else 1.5)+.83*(count % 4)+rng.uniform(0, .2)
            start = min(start, max(speaks, ends-run[-1]-.15))
            m = min(len(run), int(max(1, np.searchsorted(run, ends-start-.02))))
            if previous is not None:                         # meet the last note in step with its wave
                w = min(frames(2*into), m)
                old = previous[i0:i0+w]
                best = (-2., 0.)
                for shift in np.arange(0, 1.05/float(hz(played[members[k-1]][1])), .4/sr):
                    new = read(x, (start+shift+run[:w])*sr*FINE)
                    c = float(np.dot(old, new)/(np.linalg.norm(old)*np.linalg.norm(new)+1e-9))
                    if c > best[0]:
                        best = (c, shift)
                start += best[1]
            y = read(x, (start+run[:m])*sr*FINE)
            u = np.arange(m)/sr
            rise = 2*into if k else (.012 if strong else .15)
            e = np.sin(.5*np.pi*np.clip(u/rise, 0, 1))
            v = (m/sr-u)/fall
            e = e*np.sin(.5*np.pi*np.clip(v, 0, 1))**(1 if i != members[-1] else 1.5)
            if k and abs(n-played[members[k-1]][1]) > 2:     # a bigger step, or a shift of the hand, lets the bow lighten
                e = e*(1-.3*np.exp(-((u-into)/.03)**2))
            if k < len(members)-1 and members[k+1] in slides:
                e = e*(1-.45*np.exp(-((u-(m/sr-into))/.05)**2))
            previous = np.zeros(len(t))
            previous[i0:i0+m] = y
            bow[i0:i0+m] += y*e
        out += bow
    db = 20*(arm-.7)+swell                                  # 1 is 6 dB over .7, 0 is 14 dB under
    # A harder bow is a brighter one.
    low = signal.sosfiltfilt(signal.butter(1, 1900, fs=sr, output="sos"), out)
    out = low+(out-low)*10**(np.clip(.42*(db-1.), -7, 2.5)/20)
    # Take the edge off where the high notes pile up.
    high = smooth(np.interp(t, [a for a, _, _ in played], [n for _, n, _ in played]), .05)
    edge = signal.sosfilt(signal.butter(2, (2500, 4600), fs=sr, btype="bandpass", output="sos"), out)
    out = (out-np.interp(high, (70, 78, 86), (.25, .45, .62))*edge)*10**(db/20)
    # The microphone stood at the violin's shoulder. The listener sits in the hall.
    far = signal.sosfiltfilt(signal.butter(1, 3000, fs=sr, output="sos"), out)
    warm = signal.sosfiltfilt(signal.butter(1, 620, fs=sr, output="sos"), out)
    out = .3*out+.7*far+.3*warm
    return out*1.1, -t0


def level(arc, q):
    return float(np.interp(q, *zip(*arc))) if arc else 0.
