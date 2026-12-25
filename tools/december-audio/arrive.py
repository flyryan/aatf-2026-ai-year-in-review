# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""December's players in the first bars, while November's are still playing.

    uv run --python 3.10 tools/december-audio/arrive.py

No Push plays on over the cut (Crossing in tools/november-audio/score.py). These
desks join it in the second bar, a few at a time, and take over at `orbit`, bar 4
of Wake. They follow November's clock up to there. Prints Arrive.wav.
"""
import sys

import numpy as np
from studio import beat, print_take, sr
from downbeats import hand, timpani
from pit import Pit, lead_in
from pulse import bus

seconds = 16
# A, then G, F sharp and A again in the bass. The first bar belongs to November.
chords = [None, (31,43,50,59,62,67), (30,42,50,57,62,69), (33,45,55,59,62,67)]
arrival = 16                                # quarter beats from the cut to orbit


def clock(q):
    """November's beat in seconds after the cut. It is .2 late there and meets
    December's at orbit. The push begins four beats before the cut."""
    u = np.clip((q+4)/(arrival+4),0,1)
    return .2+q*beat-.2*float(u-np.sin(2*np.pi*u)/(2*np.pi))


class Players(Pit):
    def __init__(self, seed):
        self.stop = np.inf
        self.dry = bus(seconds+lead_in)
        self.room = np.zeros_like(self.dry)
        self.rng = np.random.default_rng(seed)
        self.last = {}

    def play(self, q, sound, db, x=0., space=.63, start=0.):
        super().play(clock(q)/beat,sound,db,x,space,start)


def join(p):
    for b in (1,2,3):
        c, db, q = chords[b], (0,-38,-36,-35)[b], 4*b
        for j,(name,seat,lean) in enumerate((('bass',.118,.0),('cello',.336,.016),('cello-p',.192,-.013),
                                             ('viola',-.113,-.02),('violin-p',-.25,.02))):
            if b == 1 and j in (0,3):
                continue
            if b == 3 and j == 4:
                # D falls to C sharp, the third of the chord that leads home.
                p.note('violin-p',q,62,db-4,1.95,seat=seat,space=.8,slope=2)
                p.note('violin-p',q+2,61,db-3,1.95,seat=seat,space=.8,slope=3)
                continue
            p.note(name,q,c[j],db+(0,-2,-3,-2.8,-4)[j],3.86,seat=seat,space=.74,slope=3,lean=lean)
        for k,n in enumerate((c[1],c[2],c[1],c[3],c[2],c[1],c[2],c[3])):
            u = db+.35*k
            p.note('cello-sp',q+.5*k,n,u+(1,-4,-3,.3,-2.7,-3.8,.65,-3)[k]+2,.48,release=.117,lean=.004*(k%2))
            if b >= 2:
                p.note('viola-sp',q+.5*k,(c[3],c[4],c[5],c[4])[k%4],u-2.5,.46,release=.117,lean=-.01)
    # The last half bar runs up to the downbeat.
    for k,(n,db) in enumerate(((57,-33),(61,-32),(64,-31),(67,-30),(69,-29.5),(73,-29),(76,-28.5),(79,-28))):
        p.note('harp',14+.25*k,n,db,1.2,space=.69,seat=.35)
    for i,n in enumerate((61,64,67,69)):
        p.note('viola-sp',15+.25*i,n,-31+1.2*i,.26,release=.074)
    for i,n in enumerate((69,73,76,79)):
        p.note('violin-sp',15+.25*i,n,-34+1.2*i,.25,release=.07,seat=-.5)
    for i in range(3):
        hand(p,15+i*.33,'lower' if i==2 else 'upper',-32+2*i,5,-.19+i*.166,3+i,.37)
    for k,db in ((2,-33),(3,-31.5),(3.5,-30)):
        timpani(p,12+k,45,db,int(2*k),True)
    # Horn and cellos step down B, A, G to the F sharp of Wake's tune. The violins go up to it.
    for k,(q,n,d) in enumerate(((12,71,1),(13,69,1),(14,67,1.98))):
        for name,db in (('horn-f',-32),('cello',-32.5)):
            p.note(name,q,n-12,db+.6*k,d*.98,release=.16,slur=k>0,space=.81,slope=1.6)
    for q,n,d in ((12,85,2),(14,88,1.98)):
        p.note('violin',q,n,-31,d*.98,release=.16,slur=q>12,space=.81,slope=1.6)


def arrive(p):
    # The whole low end stands under the first two bars of orbit and lets go in the third.
    for b,(low,mid,top,db) in enumerate(((38,50,57,-29.5),(35,47,54,-28.8),(31,43,50,-33))):
        q = arrival+4*b
        p.note('bass',q,low,db,3.86,space=.72,slope=-1)
        p.note('cello',q,mid,db-1,3.86,seat=.3,space=.74,slope=-1)
        p.note('trombone',q,mid,db-4.5,3.6,space=.83,slope=-1.5,lean=.026)
        p.note('horn-f',q,top,db-4,3.7,space=.92,slope=-1.2)
        p.note('tuba',q,low,db-4,2.9,space=.88,slope=-2)
        p.note('viola',q,top+12,db-2.5,3.8,space=.8,slope=-1)
    for q,n,db in ((16,38,-27),(18.5,45,-33),(20,47,-29),(24,43,-32)):
        timpani(p,q,n,db,int(q),q==18.5)
    p.drum('BDrumNewhit_v7_rr2_Sum',arrival,-27.5,pitch=-2.3,seat=.04,space=.65,damping=.96)
    # Wake's tune an octave wide, for as long as its trumpet has it.
    tune = ((16,78,2),(18,76,1),(19,74,1),(20,69,1),(21,71,1),(22,74,1.5),(23.5,76,.5),(24,78,1),(25,81,2))
    for i,(q,n,d) in enumerate(tune):
        fall = 0 if q<18 else 1.2 if q<24 else -1.5-.4*(q-24)
        for name,key,db,space in (('violin',n,-29.5,.81),('horn-f',n-12,-32,.85)):
            p.note(name,q,key,db+fall,d*.97,release=min(.28,d*.18),slur=i not in (0,3),space=space,
                   slope=1 if d>1 else -.4)


if __name__=='__main__':
    p = Players(261212)
    join(p)
    arrive(p)
    print_take('Arrive',p.hall(level=.49)[round(lead_in*sr):])
