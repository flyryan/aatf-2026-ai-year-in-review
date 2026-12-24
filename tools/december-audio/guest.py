"""Open the band's print at the plane and let Claude's film in.

The orchestra and the effects played December straight through, so the print
is cut on one sample. Everything before it stays where it was. Everything
after it moves later by the exact length of the film and the bar before it.
In that bar the band rings out, a plane glides in and a music box plays three notes.
"""
import json

import numpy as np

from studio import assets, root, sr, bar, frames, splice, read
from pulse import ramp
from acoustics import air

sheet = json.loads((assets/'cues.json').read_text())
starts = {e['id']:e['start'] for e in sheet['shots']}
cut = frames(starts['opus'])
seconds = starts['pretraining']-starts['opus']
length = frames(seconds)
prelude = frames(json.loads((root/'art/opus/sonnet.json').read_text())['prelude'])
poem = length-prelude
assert (cut, prelude, poem) == (132*frames(bar), frames(bar), 35*frames(bar))

# The band's own clock, with no pause for the film.
played = {k:round(t-seconds,6) if t >= starts['pretraining'] else t
          for k,t in starts.items() if k != 'opus'}
through = round(sheet['duration']-seconds,6)

lead, tail = frames(bar), frames(2*bar)     # the overlaps in Handles.wav, around the poem
edge = frames(.008)
ceiling = .731


def load(path, handles=None, arrival=None):
    """The film from its cut on, and the same with a bar before and two behind."""
    film = read(path,2)
    assert film.shape == (poem,2), f'{path} has {len(film)} samples. It needs {poem}'
    assert np.isfinite(film).all() and np.max(np.abs(film)) <= 1, path
    whole = np.zeros((lead+length+tail,2))
    if handles is None:
        whole[lead+prelude:lead+length] = film
    else:
        around = read(handles,2)
        assert around.shape == (lead+poem+tail,2), f'{handles} has {len(around)} samples. It needs {lead+poem+tail}'
        assert np.isfinite(around).all() and np.max(np.abs(around)) <= 1, handles
        # Sonnet.wav fades for a few milliseconds at each end so it can play alone.
        # The handles run straight through, so the overlaps continue from them.
        n = frames(.01)
        assert np.max(np.abs(film[n:-n]-around[lead+n:lead+poem-n])) < .004, 'Handles.wav is from another mix than Sonnet.wav'
        whole[prelude:] = around
    if arrival is not None:
        # The bar before the poem, one bar more in front, and the plane's new landing.
        early = read(arrival,2)
        assert np.isfinite(early).all() and lead+prelude < len(early) <= frames(8*bar), arrival
        whole[:len(early)] += early
    return whole[lead:lead+length],None if handles is None and arrival is None else whole


def ring(sound):
    """The hall after the last note. The band stops here only because of the cut."""
    last = np.zeros((frames(2.6)+frames(2.3),2))
    n = frames(2.6)
    last[:n] = sound[-n:]
    last[n-edge:n] *= ramp(np.arange(edge),edge,0)[:,None]
    wet = air(last,'stage')[n:]
    wet *= ramp(np.arange(len(wet)),len(wet),len(wet)-frames(.5))[:,None]
    wet[:edge] *= ramp(np.arange(edge),0,edge)[:,None]
    return .5*wet


def settle(mix, first, stop, top=ceiling):
    """Hold the overlaps under the chapter's ceiling. Nothing else is touched."""
    from scipy import ndimage
    pad = frames(.05)
    a,b = first-pad,stop+pad
    peaks = np.max(np.abs(mix[a:b]),axis=1)
    peaks[:pad] = peaks[-pad:] = 0
    if peaks.max() <= top:
        return
    level = np.minimum(1.,top/np.maximum(ndimage.maximum_filter1d(peaks,frames(.023)),1e-5))
    mix[a:b] *= ndimage.uniform_filter1d(level,frames(.014))[:,None]


def insert(run, film, handles=None, dry=False):
    """Both prints start two seconds before December, like the score's own takes."""
    b = frames(splice)+cut
    e = b+length
    mix = np.empty((len(run)+length,2),dtype='f4')
    mix[:b] = run[:b]
    mix[b:e] = film
    mix[e:] = run[b:]
    # Eight milliseconds take the click off each edge, inside the film.
    slope = ramp(np.arange(edge),0,edge)[:,None]
    mix[b:b+edge] += run[b:b+edge]*slope[::-1]
    mix[e-edge:e] += run[b-edge:b]*slope
    if not dry:
        hall = ring(run[:b])
        mix[b:b+len(hall)] += hall
        # The film keeps its own peaks, which can be higher than the band's.
        settle(mix,b,b+len(hall),max(ceiling,np.max(np.abs(film[:len(hall)]))))
    if handles is not None:
        mix[b-lead:b] += handles[:lead]
        mix[e:e+tail] += handles[-tail:]
        settle(mix,b-lead,b)
        settle(mix,e,e+tail)
    assert np.max(np.abs(mix)) <= 1, 'The mix clips where the film joins the band'
    same = lead if handles is not None else 0
    late = tail if handles is not None else 0
    # A limited peak can lower its neighbours for a few milliseconds.
    margin = 0 if dry and handles is None else frames(.05)
    assert np.array_equal(mix[:b-same-margin],run[:b-same-margin])
    assert np.array_equal(mix[e+late+margin:],run[b+late+margin:])
    print(f'Claude’s film enters at sample {cut}. The band returns {length} samples later',flush=True)
    return mix


def default_film():
    folder = root/'working/opus/audio'
    return folder/'Sonnet.wav',folder/'Handles.wav',folder/'Arrival.wav'
