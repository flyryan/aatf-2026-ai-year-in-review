# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Open a stand-in for the band's print and check every sample around the film.

Run uv run --python 3.10 tests/december-splice.py. It needs no masters.
"""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import numpy as np
from scipy.io import wavfile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools/december-audio'))
import guest
from studio import sr, frames, splice

b = frames(splice)+guest.cut
e = b+guest.length
assert (guest.cut,guest.prelude,guest.poem) == (10_598_400,76_800,2_688_000)
assert guest.length == guest.prelude+guest.poem
assert guest.through == 272 and guest.played['pretraining'] == round(guest.starts['opus']-guest.later['locks'],6)
assert not {'opus','locks','vote'} & set(guest.played)

rng = np.random.default_rng(56)
noise = lambda n,level: (level*rng.uniform(-1,1,(n,2))).astype('f4')
run = noise(frames(283.6+sum(guest.later.values())),.7)
around = noise(guest.lead+guest.length+guest.tail,.2)
around[0] = around[-1] = 0
film = around[guest.lead:guest.lead+guest.length]
alone = film.copy()     # Sonnet.wav by itself has short fades
alone[:144] *= np.linspace(0,1,144)[:,None]
alone[-144:] *= np.linspace(1,0,144)[:,None]

# Without handles every sample of the band survives, and so does the film
# past the short edges and the hall that rings into its first seconds.
bare = guest.insert(run,film,dry=True)
assert len(bare) == len(run)+guest.length and bare.dtype == np.float32
assert np.array_equal(bare[:b],run[:b]) and np.array_equal(bare[e:],run[b:])
assert np.array_equal(bare[b+guest.edge:e-guest.edge],film[guest.edge:-guest.edge])
soft = run*.3
hall = guest.insert(soft,film)
wet = hall[b:e]-guest.insert(soft,film,dry=True)[b:e]
heard = np.flatnonzero(np.any(wet != 0,axis=1))
assert heard[-1] < frames(2.4)
power = [np.mean(wet[frames(t):frames(t+.1)]**2) for t in (0,.4,.8,1.2)]
assert all(x > 4*y for x,y in zip(power,power[1:]))
assert np.array_equal(hall[:b],soft[:b]) and np.array_equal(hall[e:],soft[b:])
loud = guest.insert(run,film)
assert np.array_equal(loud[:b-frames(.05)],run[:b-frames(.05)])
assert np.max(np.abs(loud[b:b+frames(2.4)])) <= guest.ceiling+1e-4

# The overlaps ring into the neighbours and stay under the ceiling.
full = guest.insert(run,film,around,dry=True)
margin = frames(.05)
assert np.array_equal(full[:b-guest.lead-margin],run[:b-guest.lead-margin])
assert np.array_equal(full[e+guest.tail+margin:],run[b+guest.tail+margin:])
assert np.max(np.abs(full[b-guest.lead:b])) <= guest.ceiling+1e-4
assert np.max(np.abs(full[e:e+guest.tail])) <= guest.ceiling+1e-4
quiet = guest.insert(run*.2,film,around,dry=True)
assert np.allclose(quiet[b-guest.lead:b],(run*.2)[b-guest.lead:b]+around[:guest.lead],atol=1e-6)
assert np.allclose(quiet[e:e+guest.tail],(run*.2)[b:b+guest.tail]+around[-guest.tail:],atol=1e-6)


def refused(*files):
    try:
        guest.load(*files)
    except AssertionError:
        return True


# A film of another length, or handles from an older mix, never reach the print.
with TemporaryDirectory() as tmp:
    good,short,handles,old,early = (Path(tmp)/n for n in ('Sonnet.wav','short.wav','Handles.wav','old.wav','Arrival.wav'))
    n = guest.prelude
    poem,ring = alone[n:].copy(),around[n:].copy()
    poem[:144] = film[n:n+144]*np.linspace(0,1,144)[:,None]
    layer = noise(frames(6),.1)
    for path,wave in ((good,poem),(short,poem[:-1]),(handles,ring),(old,ring[::-1].copy()),(early,layer)):
        wavfile.write(path,sr,wave)
    # The poem starts a bar after the cut. That bar holds only its overlap.
    one,two = guest.load(good,handles)
    assert not two[:n].any() and np.array_equal(two[n:],ring)
    assert np.array_equal(one,two[guest.lead:guest.lead+guest.length])
    lone,none = guest.load(good)
    assert not lone[:n].any() and np.array_equal(lone[n:],poem) and none is None
    # The arrival lies over both and ends inside the poem's first bars.
    one,three = guest.load(good,handles,early)
    assert np.allclose(three[:len(layer)]-two[:len(layer)],layer,atol=1e-7) and np.array_equal(three[len(layer):],two[len(layer):])
    assert refused(short) and refused(good,good) and refused(good,old)

# A later passage opens the print the same way. Every sample outside its two
# joins stays, the old bar rings out over it, and the rest is as it was.
c,length,n = frames(46.8),frames(9.6),guest.before+guest.after
old = noise(frames(60),.3)
loud = old[c-2*guest.before:c+guest.after+guest.before].astype(float)
tail = np.zeros((n,2)); tail[:guest.before] = loud[guest.before:2*guest.before]
new = guest.let_in(old,loud,c,length,tail,np.zeros((n+length,2)),lambda x:None)
assert len(new) == len(old)+length and new.dtype == np.float32
assert np.array_equal(new[:c],old[:c]) and np.array_equal(new[c+length:],old[c:])
assert not new[c:c+length].any()
print('Every sample outside the overlaps is unchanged.')
