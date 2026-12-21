"""A five-bar extension of No Push from the record to Ben's two switches."""
from types import SimpleNamespace

import numpy as np
from scipy.interpolate import PchipInterpolator

import foley
import score

sr = score.sr


class Link(score.Movement):
    def __init__(self, cue, city, hits):
        self.length = cue["seconds"]
        self.hits = SimpleNamespace(**hits)
        self.second = True
        self.bars, self.tune = score.orch.read_sheet(score.art/"Link.abc",150,6)
        self.quiet = {0,5}
        self.tutti, self.rise = set(), set()
        self.energy = PchipInterpolator(range(7),[.62,.71,.76,.81,.86,.69,.67])
        # The film cuts through bar 25 after three eighths. Retain
        # the D/A harmony and finish the phrase in the original tempo.
        source = score.Movement(True)
        assert self.bars[0] == self.bars[-1] == source.bars[25]
        assert round((city+source.at(101.5))*sr) == round(cue["at"]*sr)
        assert self.at(21.5) == self.length
        assert np.allclose(self.hits.gestures,[self.at(q) for q in (8,12,16)])

    def shift(self, bar):
        return 0

    def at(self, q):
        return (q-1.5)*.4

    def curves(self):
        # The sticks are virtual. Bow each change of direction in two
        # orchestral sections trading places over the same moving bass.
        for k,notes in enumerate(((62,67,71,74),(69,66,62,57),(57,62,64,69))):
            q = 8+4*k
            for j,n in enumerate(notes):
                self.play("violas-soft",q-1.06+.5*j,n,-31+j,.55,attack=.058,
                          room=.76,tail=.16,pan=.22-.12*j)
                self.play("flute",q-1.02+.5*j,n+12,-33.1+j*.61,.57,attack=.059,
                          room=.88,tail=.15,pan=-.3+.18*j)
        # The A is common to both closing harmonies. Carry it in the
        # cello until the same player takes over the line for Ben.
        self.play("cellos-soft",17.93,57,-24.4,4.13,attack=.21,room=.82,tail=.29,shape=1.94)
        self.play("violas-soft",18.04,69,-28.3,4.13,attack=.23,room=.89,tail=.37,shape=2.13)
        # A soft beater behind the long bows carries the pulse. Leave
        # the front of each beat clear for the picked notes.
        for bar in range(1,5):
            low = self.voicing(bar)[0]
            for offset in (0,2):
                t = self.at(bar*4+offset)
                g = -27.3+.59*bar-1.17*offset
                score.pl.drum(f"BDrumNewhit_v4_rr{1+bar%2}_Sum",t,g,.05,.36,.65,-2.4,.51)
                if not offset:
                    score.pl.kettles(t,low,g-5.4,False)

    def perform(self):
        seed = 20261125
        for i,generator in enumerate((score.orch.rng,score.pl.rng)):
            generator.bit_generator.state = np.random.default_rng(seed+i).bit_generator.state
        parts = list(enumerate((self.line,self.long_bows,self.motion,self.curves,score.october.stage),seed))
        x = score.s.a.perform(-2,self.length+3,parts,[0,4,6.8,8],[.98,1.11,1.16,1])
        x = x[2*sr:(self.length+2)*sr]
        score.center_bass(x)
        lu, _, _ = score.o.meter(score.october.raw,x.astype("<f4").tobytes())
        return score.october.july.limited(x,-20.2-lu)

    def effects(self):
        bus = np.zeros(((self.length+2)*sr,2),dtype="f4")
        f = foley.Track(bus,20261125)
        h = self.hits
        # Spin the last reflected harmonic out of the record. A harp
        # follows the trace, then a second player takes its other branch.
        foley.pluck(f,h.glint,81,-30.4,.27,disc=True)
        foley.pluck(f,h.device,74,-28.7,.19)
        for t,n,side in [(h.signal,71,.19),(h.split,74,.11),(h.arrive,81,.06)]:
            foley.pluck(f,t,n,-28.1,side)
            if t>=h.split:
                foley.pluck(f,t,n-12,-31.8,.51-side,"plucked-violins")
        # Twelve software inputs, no keys or button clicks. The second
        # bank plays the five-note theme and reaches one step higher.
        notes = (74,79,83,81,79,78, 74,76,78,81,86,88)
        for i,(at,n,x) in enumerate(zip(h.lamps,notes,h.x,strict=True)):
            pan = .19+.001*x
            level = -28.1+.08*i+(.93 if i%6==0 else 0)
            foley.pluck(f,at,n,level,pan)
            if i%3 != 1:
                foley.pluck(f,at,n-12,level-5.2,pan,"plucked-violins")
        for at,n,pan in zip(h.pair,(81,78),(.074,.32),strict=True):
            foley.pluck(f,at,n,-27.3,pan)
            foley.pluck(f,at,n-12,-29.8,pan,"plucked-violins")
        return bus[2*sr:]
