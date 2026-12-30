# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Ten new bars inside December: the locks after `qwen`, the vote after `cosmos`.

    uv run --python 3.10 tools/december-audio/between.py [Locks Vote Brass Board Held Kept]

Locks and Vote are the band, Brass and Board the effects. Held is the end of
`qwen` once more, without a sound of `edit`, and Kept is its music. The mixer needs
both to let the old bar ring out over the new ones. --print another/folder leaves the film's takes alone.
"""
from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np

from studio import assets, bar, beat, frames, print_take, sr, studio
from pulse import band, curve, fade, hz, ramp, time, unit
from pit import load
from acoustics import air
from chorale import line
from downbeats import hand, timpani
from lead import Note, score
from strings import seats
from score import Section
from places import Stage, at, cues, part, resonance, technology
from late import on, struck

names, tune = score((assets/'Between.abc').read_text(), 10)
tune = sorted([*tune, Note(6,82,1)])        # the A sharp of the second try
locks, vote = cues['locks'], cues['vote']
LEAD, RING = bar, 2*bar                     # every take starts a bar early

#            bass cello II, I, viola, violin II, I
chords = {
    'C#m7b5/G': (31, 43, 49, 59, 64, 67),
    'F#7b9':    (30, 42, 49, 58, 64, 67),
    'Dadd9':    (38, 45, 57, 64, 69, 76),   # wide open, no third below
    'Bm7':      (35, 47, 54, 62, 66, 69),
    'Gmaj9':    (31, 43, 50, 59, 66, 69),
    'D/F#':     (30, 42, 50, 57, 62, 69),
}


def bows(p, q, keys, db, beats=3.86, slope=0., only=range(6), soft=False, **kw):
    for j,(chair,pos,lag,offset) in enumerate(seats):
        if j in only:
            if soft and chair in ('bass','violin','viola','cello'):
                chair += '-p'
            p.note(chair,q,keys[j],db+offset,beats,lean=lag,seat=pos,space=.74,slope=slope,**kw)


def pulse(p, q, keys, db, turn=0, eighths=range(8)):
    """The same small bow strokes as in the bars on both sides."""
    low,fifth,third,middle,high,top = keys
    pattern = ((low+12,fifth,third,fifth,third,middle,third,fifth),
               (fifth,third,fifth,middle,third,fifth,third,middle))[turn%2]
    for k in eighths:
        p.note('cello-sp',q+.5*k,pattern[k],db+(1,-4,-3,.3,-2.7,-3.8,.65,-3)[k],.48,release=.117,lean=.004*(k%2))


def beats(p, q, db, turn, lift=False):
    p.drum(f'BDrumNewhit_v{5 if lift else 3}_rr{turn%2+1}_Sum',q,db,pitch=-2.33+.17*(turn%4),seat=.04,space=.65,damping=.96)
    hand(p,q,'foot',db-2,10,.044,turn,.32,.002)
    for k,j in enumerate((1.5,3) if turn%2 or lift else (2,3.5)):
        hand(p,q+j,'foot',db-1.5*k-.4,7,.026,turn+k,.29,.005)
    for j in ((1,2.5,3) if lift else (1,3)):
        hand(p,q+j,'upper' if j==1 else 'lower',db-3.3-(3 if j==2.5 else 0),5,-.18 if j==1 else .12,
             turn+int(j),.41,p.rng.normal(.006,.004),space=.57)


# ------------------------------------------------------------------ the locks

def inside(p):
    """0 and 1. Down through the keyhole. The light tries three times and stops."""
    a,b = chords['C#m7b5/G'],chords['F#7b9']
    bows(p,0,a,-29.5,slope=-1.5)
    p.note('horn',0,a[2]+12,-34.5,3.6,space=.95,slope=-3)
    p.note('bassoon',0,43,-34,3.7,space=.8,slope=2)
    pulse(p,0,a,-28.5,1)
    beats(p,0,-27,1)
    for k in range(6):
        p.note('viola-sp',1+.5*k,(67,64,61,59,55,59)[k],-34-.4*k,.4,release=.1)
    # High above, one tone that gets no rest until the way is open.
    p.note('tremolo',2,79,-41,1.95,slope=3,seat=-.5,space=.9)
    p.note('tremolo',4,79,-38.5,3.85,slope=5,seat=-.5,space=.9)

    bows(p,4,b,-30.5,slope=5.,only=(0,1,2,3,4))
    p.note('bassoon',4,42,-33,3.7,space=.8,slope=4)
    p.note('horn-p',4,54,-35,3.8,space=.95,slope=6)
    pulse(p,4,(30,42,49,54,58,61),-28)
    beats(p,4,-27.5,2)
    # The voices come in here already, closed, so that the opening finds them singing.
    line(p,4,(0,54,61,64),3.9,-40,'oo','p',6)
    # Two steps and a stop. Minor thirds all the way, each time one higher.
    for i,(q,run) in enumerate(((5,(61,64,67)),(6,(64,67,70)),(7,(67,70,73)))):
        for k,n in enumerate(run):
            u,stop = q-.5+.25*k,k == 2
            level = -29+1.1*i+(2 if stop else k)
            p.note('harp',u,n+12,level+1,.9 if stop else .5,release=.2,seat=.3,space=.85)
            p.note('viola-sp',u,n,level-3.5,.24,release=.07,space=.7)
            p.note('glock',u,n+12,level-14.5,.6,release=.25,seat=.2,space=1.1)
        p.note('cello-pizz',q,42,-25+i,.7,release=.2,seat=.24,space=.6)
        p.note('horn-p',q,run[2]-12,-33+1.2*i,.8,release=.16,space=.95,slope=-3)
        timpani(p,q,42,-31+1.4*i,i,True)


def opening(p):
    """2. It is open, and it was open all the time."""
    keys = chords['Dadd9']
    # One upbeat more. This time A instead of A sharp, and the thirds are gone.
    for k,n in enumerate((69,76)):
        p.note('harp',7.5+.25*k,n,-26+k,1.2,release=.3,seat=.3,space=.8)
        p.note('viola-sp',7.5+.25*k,n-12,-27+k,.24,release=.06)
        p.note('violin-sp',7.5+.25*k,n,-31+k,.24,release=.06,seat=-.5)
    for k in range(6):
        timpani(p,6.5+.25*k,45,-37+1.6*k,k,True)
    p.drum('susCymb1-cresc-Short_v1',8-1.21,-35.5,pitch=-.33,seat=.254,damping=3.1,space=.887)
    bows(p,8,keys,-26.5,slope=-1)
    p.note('trombone',8,50,-32.5,3.5,space=.83,slope=-2,lean=.026)
    p.note('horn',8,57,-31.5,3.7,space=.92,slope=-1.5)
    p.note('horn',8,62,-33,3.7,space=.92,slope=-1.5,seat=-.3)
    p.note('tuba',8,38,-32,2.9,space=.88,slope=-2)
    line(p,8,(38,57,64,69),3.9,-34,'oh','mf',-1.5,'TAS')
    timpani(p,8,38,-25.5,1)
    beats(p,8,-24.5,3,True)
    p.drum('cymbal-crash1_mp_rr1',8,-37,pitch=-.6,seat=-.21,damping=2.45,space=.835)
    # Fifth upon fifth, from the floor of the lock to the light behind it.
    for k,n in enumerate((38,45,52,57,64,69,76,81,88)):
        p.note('harp',8+.1875*k,n,-25.5-.25*k,2.4,release=.5,seat=.36-.05*k,space=.85)
        if n >= 57:
            p.note('felt',8+.1875*k,n,-31-.2*k,1.8,release=.4,space=.7)
    pulse(p,8,(38,45,50,57,64,69),-27.5)
    for k in range(16):
        p.note('viola-sp',8+.25*k,(62,64,69,64)[k%4],-34-(0 if k%4 == 0 else 1.5)-.12*k,.25,release=.07,lean=-.01)
    # The light on all the pins, from far to near.
    for k in range(9):
        p.note('glock',9.75+.1875*k,(100,93,95,88,90,93,83,86,81)[k],-44+.5*k,1.2,release=.5,seat=-.45+.11*k,space=1.1)
    # And back the same way.
    for k,n in enumerate((81,76,69,64)):
        p.note('harp',11+.25*k,n,-29-.7*k,1.1,release=.3,seat=.1+.07*k,space=.8)


def town(p):
    """3 to 5. Window after window. The plucked notes get closer together."""
    levels = {3:-29,4:-29.5,5:-28.5}
    for b,db in levels.items():
        q,keys = 4*b,chords[names[b]]
        bows(p,q,keys,db,slope=.9*(levels.get(b+1,-29.5)-db)+(.6 if b<5 else -.8))
        pulse(p,q,keys,db+1.2,b)
        beats(p,q,db+3,b,b == 5)
        p.note('horn',q,keys[2],db-5,3.7,space=.92,slope=1)
    p.note('trombone',20,50,-34.5,3.5,space=.83,slope=1.5)
    timpani(p,20,42,-28,2)
    # The voices and the horn of the opening are still in the air when the door is behind us.
    line(p,12,(47,54,62,69),3.9,-35.5,'oh','mf',-3,'TAS')
    p.note('trombone',12,47,-36,3.6,space=.85,slope=-3)
    timpani(p,12,47,-30,2)
    # One lock, then another one further up. By the end nobody can count them.
    plucks = [(13,54),(13.75,62),(14.5,66),(15.25,69),(15.75,71),
              *((16+.5*k,(59,66,69,74,71,78,74,81)[k]) for k in range(8)),
              *((20+.25*k,(62,69,74,78,69,74,78,81,74,78,81,86,78,81,86,90)[k]) for k in range(15))]
    for i,(q,n) in enumerate(plucks):
        x = (-.4,.3,-.1,.45,-.25)[i%5]
        db = -28+2.2*ramp(q,13,21)-(0 if q%1 == 0 else 1.6)-4.5*ramp(q,21,24)
        p.note('violin-pizz' if n >= 62 else 'cello-pizz',q,n,db,.6,release=.14,seat=x,space=.72)
        if q >= 16:
            p.note('harp',q,n,db-2.2,.8,release=.25,seat=.36,space=.8)
        if q >= 18:
            p.note('glock',q,n+12 if n < 86 else n,db-15.5,.8,release=.3,seat=-x,space=1.1)
    for k in range(8):
        p.note('viola-sp',20+.5*k+.25,(57,62,66,62)[k%4],-33.5,.24,release=.07,lean=-.01)
    for k in range(4):
        hand(p,16+k+.5,'brush',-38.5+.5*k,6,-.19+.07*k,k,.216,-.003)
        hand(p,20+k+.5,'brush',-36.5-1.5*k,6,-.19+.07*k,k+1,.216,-.003)


def sing_locks(p):
    prior = None
    for n in tune:
        if n.q >= 24:
            continue
        slur = n.q == 0 or bool(prior and prior[0] == n.q and abs(n.midi-prior[1]) <= 5)
        prior = (n.q+n.span,n.midi)
        up = -2-1.2*np.sin(np.pi*n.q/6) if n.q < 7 else -.8 if n.q < 8 else 0 if n.q < 12 else -1.8 if n.q < 16 else -1.2+1.4*ramp(n.q,16,22)
        voices = [('violin',0,-25),('viola',-12,-28.5),('horn-f',-12,-30.5),('flute',0,-32.5)]
        if n.q < 8:
            # Inside the lock only the bows and a clarinet are left of it.
            voices = [('violin',0,-25),('viola',-12,-27.5),('clarinet',0 if n.midi < 84 else -12,-31)]
        elif n.q < 12:
            voices += [('trumpet',-12,-35),('violin-p',0,-29)]
        elif n.q < 16:
            voices = [('violin',0,-24.3),('viola',-12,-27.5),('horn-f',-12,-30.5),('flute',0,-32),('piano',0,-28.5)]
        else:
            voices += [('piano',0,-29)]
        for name,offset,level in voices:
            keyboard = name == 'piano'
            p.note(name,n.q,n.midi+offset,level+up+(.8 if n.span >= 1.5 else -.3),n.span*(1.26 if keyboard else .968),
                   release=.32 if keyboard else min(.28,n.span*.18),slur=slur and not keyboard,space=.81,
                   glide=-5 if slur else 0,slope=1.6 if n.span > 1 else -.4)


# ------------------------------------------------------------------- the vote

def relays(p):
    """0 and 1. One note for each player, over and over. The last of them say D."""
    for q,keys,db,long in ((0,(30,42,57,62,66,69),-29.5,3.9),(4,(31,43,50,59,66,71),-30,1.95),(6,(33,45,52,62,67,71),-28.5,.93)):
        # The heavy chord of the galaxies lets go at once, and the pile grows out of it.
        bows(p,q,keys,db,long,slope=-3 if q == 0 else 4,release=.2 if q < 6 else .06)
        for j,k in enumerate(range(round(2*long+.1))):
            p.note('cello-sp',q+.5*k,(keys[0]+12,keys[1]+(12 if keys[1]<45 else 7),keys[2],keys[1]+12)[j%4],db+1.5-(0 if j%2 == 0 else 2.8),.46,release=.1)
    for name,offset,level in (('violin',0,-27),('horn-f',-12,-31),('flute',0,-34)):
        p.note(name,0,78+offset,level,1.95,release=.34,slur=name == 'violin',space=.84,slope=-4)
    p.note('horn',0,57,-34,3.7,space=.92,slope=-2)
    beats(p,0,-26,1)
    for q,db in ((4,-27),(5.5,-28.5),(6,-27.5),(6.5,-28)):
        hand(p,q,'foot',db,10 if q%2 == 0 else 7,.04,int(2*q),.3,.002)
    p.drum('BDrumNewhit_v3_rr2_Sum',4,-27,pitch=-2.2,seat=.04,space=.65,damping=.8)
    # Name, first beat, a note for each of the three chords, rests between, loudness, place.
    desks = (('cello-pizz',1.5,(57,59,57),(.5,.25),-27,.3),   ('bars',1.75,(66,67,67),(.25,.25,.5),-33,-.1),
             ('viola-sp',2,(62,62,64),(.25,),-32.5,-.15),     ('harp',2.25,(74,74,76),(.5,.25,.25),-28.5,.38),
             ('violin-pizz',2.5,(69,71,71),(.25,.5),-28.5,-.4),('felt',2.75,(81,83,79),(.25,.25,.25,.5),-32,-.2),
             ('violin-sp',3,(78,78,79),(.25,.5,.25),-34,-.5), ('glock',3.25,(86,90,88),(.5,.5,.25),-44,.2),
             ('flute',3.5,(86,83,81),(.5,.25),-36,-.25),      ('oboe',4,(0,66,67),(.5,),-35.5,-.1),
             ('clarinet',4.25,(0,71,71),(.25,.5),-36,.14),    ('trumpet',4.75,(0,62,64),(.5,.25),-37,.12))
    for name,q,keys,steps,db,x in desks:
        i = 0
        # Most have answered by the middle of the second bar. The late ones are in Board.
        while q < 5.99:
            key = keys[0 if q < 4 else 1]
            reed = name in ('flute','oboe','clarinet','trumpet')
            p.note(name,q,key,db+2.6*ramp(q,1.5,5.5)+(1 if q%1 == 0 else -.8),.36 if reed else .3 if name.endswith('sp') else .5,
                   release=.06 if name.endswith('sp') or reed else .12,seat=x,space=.62)
            q += steps[i%len(steps)]
            i += 1
    # The pile itself. Each answer stays, one over the other, until the last.
    for q,name,key,db in ((2,'viola-p',62,-38),(2.75,'violin-p',69,-39),(3.5,'violin-p',74,-39.5),
                          (4.25,'horn-p',62,-37),(4.75,'viola',67,-36),(5.25,'violin-p',79,-37),(5.75,'violin',83,-36.5)):
        end = 4 if q < 4 else 6.94
        p.note(name,q,key,db,end-q,slope=5,release=.06 if q > 4 else .25,space=.75)
    for k in range(6):
        timpani(p,5.5+.25*k,45,-37+1.5*k,k,True)


def stopped(p):
    """All of them on one note, on beat seven. Then nothing moves."""
    q = 7
    for name,key,db in (('bass',38,-23.5),('cello',50,-24.5),('viola',62,-25),('violin',74,-24.5),('violin-p',86,-28),
                        ('trombone',50,-28),('horn-f',62,-27.5),('trumpet',74,-30.5),('tuba',38,-29),('oboe',74,-31)):
        p.note(name,q,key,db,.5,release=.16,space=1.05,slope=-2)
    for name,key,db in (('cello-sp',50,-24),('viola-sp',62,-26),('violin-sp',86,-29),('cello-pizz',50,-23),('violin-pizz',74,-24)):
        p.note(name,q,key,db,.4,release=.08,space=.9)
    # The bows leave the string. What was struck is left to ring.
    for name,key,db in (('piano',38,-25.5),('piano',50,-26),('piano',74,-27.5),('harp',62,-27),('harp',86,-25.5),('glock',86,-41),('glock',98,-42)):
        p.note(name,q,key,db,3.4,release=1.1,space=1.05,seat=.1 if name == 'glock' else None)
    timpani(p,q,38,-25,1)
    p.drum('BDrumNewhit_v6_rr1_Sum',q,-24.5,pitch=-2.3,seat=.04,space=.7,damping=.6)
    hand(p,q,'foot',-25,10,.04,1,.3,.002)
    # The chamber goes on sounding for a while.
    for name,key,db in (('bass-p',38,-34),('cello-p',45,-37),('viola-p',62,-37)):
        p.note(name,q+.1,key,db,2.7,release=1.,slope=-9,space=1.1)
    # One lamp stays when the others go. It is this one high D, and it goes at 4.05.
    p.note('violin-p',7.1,86,-32.5,3.02,release=.12,slope=-2,seat=.2,space=1.)
    p.note('flute',7.5,86,-37.5,2.6,release=.12,slope=1,seat=.2,space=1.)


def quay(p):
    """2 and 3. A dark quay, and a lamp that calls three times."""
    p.note('bass-p',10.3,40,-33,1.75,slope=2,space=.8)
    p.note('cello-p',10.3,47,-35.5,1.75,slope=2,space=.85)
    p.note('viola-p',10.6,55,-39,1.5,slope=3,space=.9)
    keys = (30,42,49,54,59,64)
    bows(p,12,keys,-36.5,slope=4,only=(0,1,2,3),soft=True)
    p.note('horn-p',12,54,-38.5,3.8,slope=6,space=1.)
    p.note('tremolo',12,78,-44,3.8,slope=6,seat=-.5,space=.95)
    calls = [n for n in tune if n.q >= 32]
    calls = [n._replace(q=n.q-24) for n in calls]
    assert [(n.q,n.midi) for n in calls] == [(11,71),(13,73),(15,74)]
    for i,n in enumerate(calls):
        p.note('clarinet',n.q,n.midi,-31+.7*i,n.span*.97,release=.2,slur=i > 0,slope=-1.5 if i < 2 else 2,seat=.42,space=.8)
        p.note('felt',n.q,n.midi+12,-31.5+.5*i,1.8,release=.4,seat=.45,space=.9)
        p.note('felt',n.q,n.midi-12,-33.5+.5*i,1.8,release=.4,seat=.4,space=.9)
        if i:
            # The violins find it on the second call and carry it to the F sharp.
            p.note('violin-p' if i == 1 else 'violin',n.q,n.midi,(-38,-30.5)[i-1],n.span*.98,release=.14,slur=i > 1,slope=(3,6)[i-1],space=.84)
            p.note('horn-p',n.q,n.midi-12,(-39,-33.5)[i-1],n.span*.98,release=.14,slur=i > 1,slope=3,space=.95)
    # Water against stone, and the pulse that METR takes over.
    for k in range(8):
        db = -39+1.15*k
        p.note('cello-sp',12+.5*k,(42,49,54,49,42,49,54,57)[k],db+(1.5 if k%2 == 0 else -1.5),.46,release=.11)
        if k > 1:
            p.note('viola-sp',12+.5*k,(59,61,64,61,59,61,64,61)[k],db-4.5,.44,release=.11)
    for q,db in ((13,-34),(15,-31)):
        hand(p,q,'foot',db,7,.03,int(q),.3,.002)
    # The last two beats lean towards METR. No roll and no cymbal, it is night there.
    p.note('viola',14,61,-35,1.95,release=.12,slope=7,space=.8)
    p.note('cello',14,54,-34,1.95,release=.12,slope=7,space=.8)


def play(first, *parts):
    p = Section(0,6 if first == 0 else 4)
    p.rng = np.random.default_rng(261229+first)
    for part_of in parts:
        part_of(p)
    return p.hall(level=.49)


# ---------------------------------------------------------------- the effects

class Place(Stage):
    """A scene that isn't on the band's clock. Zero is its own first bar."""
    def __init__(self, seconds, room, level, seed):
        super().__init__(-LEAD,seconds+RING,room,level)
        self.spot = 0.
        self.rng = np.random.default_rng(seed)

    def sound(self):
        return self.mix+self.level*air(self.echo,self.room)


def chime(s, t, key, db, x, length=.8, hardness=.28, space=1.1):
    s.put(t,resonance(key,length,.006,hardness=hardness),db,x,space)


def exchange(s, b, x, i, near=0.):
    """One old lock goes, a new one comes. All of it follows the picture's own times."""
    s.put(b,part('dial',.3,.53,1.12+.05*(i%4),(.02,.08),(400,7000)),-22+near,x,.4)
    lands = b+.62
    on(s,lands,struck(part('metal',.055,.4,1.32+.07*(i%5),(.001,.22),(260,3800))),-22+near,x,.45)
    on(s,lands,struck(part('press',.618,.74,.82,(.001,.05),(80,1500))),-23+near,x,.4)
    on(s,lands+.11,struck(part('metal',.13,.3,1.6+.07*(i%5),(.001,.12),(500,4200))),-31+near,x,.45)
    s.put(b+.84,part('spring',.103,.2,1.5,(.01,.03),(300,2400)),-31+near,x,.3)
    on(s,b+.98,struck(part('catch',.063,.211,1.08+.05*(i%4),(.001,.07),(150,7400))),-13+near,x,.55)
    on(s,b+.98,struck(part('bolts',.085,.3,1.25+.04*(i%3),(.001,.1),(110,4200))),-19+near,x,.5)


def brass():
    s = Place(9.6,'stage',.34,2912)
    c = locks
    # The night outside the door. It is a breath of the street, no more.
    t = time(9.6+1.2)
    street = band(s.rng.normal(size=len(t)),90,760)+.25*band(s.rng.normal(size=len(t)),760,3800)
    shut = curve(t,[(0,0),(.4,.8),(.9,.7),(1.4,.05),(4.5,.05),(5.4,.75),(7.2,1),(8.4,.8),(9.4,.25),(10.8,0)])
    s.put(0,unit(street)*shut*fade(t,.05,.4),-31,0.,.3)
    # In through the keyhole. A small bright bead, and all the air behind it.
    s.breath(.35,1.05,260,5200,-19.5,.35,.7,.6)
    for k,key in enumerate((86,83,79)):
        chime(s,.62+.15*k,key,-29,.4-.03*k,.5)
    # Inside. Long springs that nobody has touched for years.
    n = time(3.7)
    hollow = sum(np.sin(2*np.pi*f*n+i)*(1+.4*np.sin(2*np.pi*(.23+.07*i)*n)) for i,f in enumerate((92.5,138.6,277.8,415.3)))
    s.put(1.2,unit((hollow+3*band(s.rng.normal(size=len(n)),130,520))*fade(n,.5,.7)),-31.5,.1,.9)
    # Three tries. Each line runs out, and a pin is in the way.
    for i,u in enumerate(c['stopped']):
        x = (.42,.06,.24)[i]
        run = time(.13)
        f = hz((79,82,85)[i]+12)*2**(-(1-run/run[-1])*5/12)
        s.put(u-.13,unit(np.sin(2*np.pi*np.cumsum(f)/sr)*fade(run,.05,.012)),-32,np.linspace(.3,x,len(run)),.7)
        on(s,u,struck(part('switch',.02,.12,1.75+.12*i,(.0005,.03),(900,12000))),-20,x,.8)
        on(s,u,struck(part('coin',.005,.12,1.5+.1*i,(.0005,.06),(1500,12000))),-25,x,.9)
        s.put(u+.005,part('spark',.04,.3,1.3+.1*i,(.004,.2),(2200,14000)),-31,x,.7)
    # The free line. Only light, so it is only a tone that opens.
    a,b = c['through']-.1,c['arrives']
    n = time(1.35)
    f = hz(81)*2**(ramp(n,0,b-a)*7/12)
    p = 2*np.pi*np.cumsum(f)/sr
    glow = (np.sin(p)+.4*np.sin(1.5*p)+.18*np.sin(2.003*p))*fade(n,.12,.55)
    s.put(a,unit(glow),-26.5,np.linspace(.25,.42,len(n)),1.2)
    s.breath(a,b-a+.35,1200,9000,-27,.35,.75,1.)
    chime(s,b,88,-22,.42,1.6,.2)
    chime(s,b,76,-24,.42,1.8,.2)
    # A shimmer over the pins, from the far ones to the near ones.
    for i in range(34):
        u = i/33
        key = (93,95,100,88,90,86,83,81)[int(s.rng.integers(8))]-(12 if u > .75 else 0)
        chime(s,b+.03+.62*u,key,-36+3*u-2*s.rng.random(),.42+(s.rng.random()-.5)*(.2+1.1*u),.45,.2)
    # Back again, the far end first, and out into the street.
    n = time(c['out']-.12-c['back'])
    f = hz(88)*2**(-ramp(n,0,n[-1])*12/12)
    s.put(c['back'],unit(np.sin(2*np.pi*np.cumsum(f)/sr)*fade(n,.06,.1)),-33,.42,1.)
    s.breath(4.38,1.2,180,3600,-20,.35,.52,.6)
    # Six locks, one at a time. Each new lamp has a note of the tune's chord.
    keys = (66,71,74,78,81,83)
    spots = (.4,.72,.72,.4,.2,.28)
    for i,b in enumerate((c['first'],*c['next'])):
        exchange(s,b,spots[i],i,(0,-1.5,-2,-2.5,-4,-4.5)[i])
        s.hit(b+1.,keys[i],-19.5-.6*i,spots[i],.8,'harp',.9)
        chime(s,b+1.,keys[i]+12,-25-.5*i,spots[i],.8)
    # The rest of the house, and then the hill. The camera leaves meanwhile.
    for i,(u,x) in enumerate(c['house']):
        far = ramp(u,7.,8.2)
        on(s,u,struck(part('catch',.063,.18,1.25+.06*(i%7),(.001,.05),(300,6500-1800*far))),-26.5-6*far-3*s.rng.random(),x*(1-.3*far),.6+.4*far)
    s.breath(6.55,1.1,150,2800,-22,.1,.5,.7)
    chord = lambda u: (74,78,81,83,86,90) if u < 8 else (74,78,81,86,88,90)
    for i,(u,x) in enumerate(c['town']):
        # Every sixth window is enough. Together they are frost, no bells.
        key = chord(u)[int(s.rng.integers(6))]+12*int(s.rng.integers(2))
        chime(s,u,key,-42.5-4*s.rng.random(),x,.3,.2)
        if i%4 == 0:
            on(s,u,struck(part('tiles',.36,.42,2.1+.1*(i%5),(.0005,.02),(1400,11000))),-43-3*s.rng.random(),x,.9)
    s.breath(8.1,1.35,240,3000,-25,.2,.55,.5)
    exchange(s,c['last'],.42,2,1.)
    chime(s,c['last']+1.,81,-22,.4,1.)
    s.hit(c['last']+1.,69,-18.5,.4,.9,'harp',.9)
    return s.sound()


def relay(i, rate=1.):
    """A small relay behind a small lamp. No two of 331 are quite the same."""
    kind = ('switch','tiles','catch')[i%3]
    a,b = dict(switch=(.02,.09),tiles=(.36,.42),catch=(.114,.17))[kind]
    return struck(part(kind,a,b,rate*(1.35+.07*(i*7%9)),(.0005,.02),(380,8800)))


def board():
    s = Place(6.4,'stage',.32,2913)
    v = vote
    # The board has a transformer. It is there as long as a lamp is on.
    t = time(3.6)
    hum = sum(a*np.sin(2*np.pi*f*t+f) for f,a in ((120,1),(240,.5),(360,.2),(480,.12)))
    s.put(.6,unit(hum*curve(t,[(0,0),(.5,.3),(1.6,1),(2.85,1),(3.3,.25),(3.42,.12),(3.5,0),(3.6,0)])),-36,0.,.3)
    # The galaxies find their sockets. Glass first, then a contact.
    for i,e in enumerate(v['galaxies']):
        big = i == len(v['galaxies'])-1
        chime(s,e[0],(74,78,81,85,86,90,81,78,86,93,90,85,74)[i],-24.5 if big else -28.5,e[1],1.1 if big else .7)
        on(s,e[0],relay(i,.7 if big else .85),-16 if big else -21,e[1],.6)
    # Everybody answers. Each relay is small, and together they are rain.
    for i,e in enumerate(v['votes']):
        on(s,e[0],relay(i),-27.5-5*s.rng.random()+3.5*ramp(e[0],1.7,2.24),e[1],.5)
    # Six are still thinking. Their notes climb to the one all others have.
    for i,e in enumerate(v['late']):
        last = i == 5
        on(s,e[0],relay(i,.9),-15 if last else -18.5,e[1],.6)
        key = (69,71,73,76,79,74)[i]
        s.hit(e[0],key,-20 if last else -21.5,e[1],.35,'harp',.8)
        chime(s,e[0],key+12,-25 if last else -28,e[1],.5)
    on(s,v['full'],struck(part('shut',.9,1.2,1.05,(.001,.15),(70,2600))),-15,0.,.6)
    # Off again, from the edges in.
    for i,e in enumerate(v['out']):
        if i%2 == 0:
            on(s,e[0],relay(i,.72),-32-5*s.rng.random(),e[1],.6)
    e = v['last']
    on(s,e[0],relay(0,.62),-20,e[1],.8)
    # Black water against a wall. The recording is September's river, much slower.
    a = 4.0
    t = time(6.4+1.5-a)
    water = part('river',.4,.4+(len(t)/sr+.1)*.62,.62,(.4,.5),(90,2300))[:len(t)]
    s.put(a,water*curve(t,[(0,0),(.6,1),(1.9,.9),(2.6,.35),(3.9,0)])[:len(water)],-23,.1,.5)
    for u,x in ((4.55,-.3),(5.42,.15),(6.05,-.1)):
        s.put(u,part('drops',.02,.35,.55,(.03,.2),(140,2400)),-26,x,.7)
    # The tracking lamp. It has a voice, but a very small one.
    for i,u in enumerate((*v['blinks'],v['stays'])):
        on(s,u,struck(part('switch',.02,.12,1.55,(.0005,.03),(700,9000))),-25,.6,.5)
        key = (83,85,86)[i]
        n = time(.66 if i < 2 else 1.1)
        tone = (np.sin(2*np.pi*hz(key)*n)+.22*np.sin(4*np.pi*hz(key)*n))*fade(n,.012,.3 if i < 2 else .7)
        s.put(u,unit(tone),-29.5,.6,1.)
    s.breath(5.8,.75,120,900,-27,.1,.6,.5)
    return s.sound()


def held():
    """The effects of `qwen` ring out. Nothing of `edit` is played."""
    s = Stage(0,at['astra'],'studio',.36)
    put_down = s.put
    s.put = lambda t,*args,**kw: put_down(t,*args,**kw) if s.spot < at['edit'] else None
    technology(s)
    x = s.mix+s.level*air(s.echo,s.room)
    return x[frames(at['edit']-LEAD):frames(at['edit']+RING)]


def last_notes():
    """And so does the band. The players count, so every note is the one in Rise."""
    from score import render, takes
    first = takes['Rise'][0]
    x = render('Rise',until=28,silent=True)
    a = frames((28-first+1)*bar)
    return x[a-frames(LEAD):a+frames(RING)]


def heard():
    """The times these takes were made for, as in late.py."""
    only = lambda v: [round(e[0],3) for e in v] if isinstance(v,list) and isinstance(v[0],list) else v
    return dict(locks={k:only(v) for k,v in locks.items() if k not in ('enter','wave','end')},
                vote={k:only(v) for k,v in vote.items()})


prints = dict(
    Locks=lambda: play(0,inside,opening,town,sing_locks),
    Vote=lambda: play(6,relays,stopped,quay),
    Brass=brass, Board=board,
    Held=held, Kept=last_notes)

if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('takes',nargs='*')
    parser.add_argument('--print',type=Path,default=studio,dest='folder')
    args = parser.parse_args()
    args.folder.mkdir(parents=True,exist_ok=True)
    for name in args.takes or prints:
        print_take(name,prints[name](),args.folder)
        load.cache_clear()
    (args.folder/'Between.json').write_text(json.dumps(heard())+'\n')
