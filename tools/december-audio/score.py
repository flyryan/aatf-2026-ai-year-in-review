# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Play Wake in three continuous takes with real pre-roll and natural tails."""
import json
import subprocess
import sys

import numpy as np
from studio import assets, root, bar, beat, print_take
from pulse import bus
from pit import Pit, load
from synth import kick, clap, hat, saw
from lead import score
from strings import harmony, seats
from downbeats import hand, timpani
from chorale import line

# City, including its two exit bars, is already recorded. Its own pulse and
# the cylinder roll are the authorities for the two music demonstrations.
names, tune = score((assets/'Wake.abc').read_text(), 116)
names[41:41] = [None]*38
tune = [n if n.q < 41*4 else n._replace(q=n.q+38*4) for n in tune]
takes = dict(Rise=(4,41), Relay=(79,118), Answer=(93,98), Flight=(118,154), Carry=(118,154))
# Relay's players count these four bars in silence. Answer plays them, because
# Lyria's tune finds its way home there. Every other note stays as it was.
rests = dict(Relay=(94,98))
# Carry is Flight once more. The players stop at the end of the galaxies and
# leave the hall ringing for onward.py. They count the four bars after that in
# silence, so every note before them is the same as in Flight.
last_bar = dict(Carry=150)
# Six scenes were held longer after the parts were written. The players read
# the desk part named here, so an added bar keeps the colour of its scene.
part = [*range(28), 28,29,28,29,30, *range(31,86),
        86,87,88,89,88,89, *range(90,94), 94,95,94,95,96, 97,98,97,98,98,99,
        100,101,100,101,102,103, 104,105,106, 107,108,109,110,107,108,109,110,
        *range(111,139)]
assert len(part) == len(names) == 154


class Section(Pit):
    def __init__(self, first, last):
        self.first = first
        self.stop = np.inf
        self.dry = bus((last-first+3)*bar)
        self.room = np.zeros_like(self.dry)
        self.rng = np.random.default_rng(2612+first)
        self.last = {}
        self.shift = 0
        self.until = np.inf
        self.rests = (np.inf,np.inf)

    def play(self, q, *args, **kw):
        at = q+self.shift
        if at >= self.until or self.rests[0] <= at < self.rests[1]:
            return
        super().play(q-self.first*4+self.shift, *args, **kw)


# Bow pressure follows the phrase, rather than the changes of camera.
dynamics = {
    4:[-29,-30,-28,-31], 8:[-32,-33,-35,-33,-31],
    13:[-30,-31,-30,-30], 17:[-30,-31,-30,-29],
    21:[-33,-32,-31,-31,-29,-29,-28], 28:[-30,-30,-29,-30,-33],
    33:[-35,-36,-34,-32], 37:[-32,-32,-32,-31.5],
    79:[-31,-33], 81:[-34,-34,-32], 84:[-30,-30,-29,-32],
    88:[-45,-43,-38,-36,-45,-45], 94:[-29,-29,-30,-31],
    98:[-33,-34,-33,-33,-32], 103:[-33,-32,-32,-31,-30,-32],
    109:[-33,-34,-34,-34,-33,-32], 115:[-33,-32,-30],
    118:[-31,-30,-30,-31,-28,-27,-27,-31], 126:[-34,-33,-31],
    129:[-30,-30,-32], 132:[-29,-29,-28,-30], 136:[-31,-30,-29,-29],
    140:[-28,-29,-28,-29,-28,-29], 146:[-28,-28,-27,-29],
    150:[-29,-30,-30,-30]
}
weight = {start+j:val for start,levels in dynamics.items() for j,val in enumerate(levels)}
assert set(weight)=={i for first,last in takes.values() for i in range(first,last)}
big = {4,6,13,19,25,26,27,82,84,90,91,107,108,109,114,117,119,123,125,126,127,129,131,132,133,134,135}
quiet = {10,31,32,79,80,85,86,87,88,89,94,95,101,104,111}


def bowed(p, b, chord, db, following):
    for j,(chair,pos,lag,offset) in enumerate(seats):
        if 86 <= b < 90 and j < 3:
            continue
        if b in quiet and j in (1,5):
            continue
        if db <= -32 and chair in ('bass','violin','viola','cello'):
            chair += '-p'
        pressure = following-db
        p.note(chair,b*4,chord[j],db+offset,3.86,lean=lag,seat=pos,space=.72,
               slope=np.clip(.84*pressure,-3.,3.))
    if b in big:
        p.note('trombone',b*4,chord[1],db-6,3.53,space=.83,slope=2.3,lean=.026)
        p.note('horn',b*4,chord[2],db-5,3.7,space=.92,slope=1.75)
    if b in (4,13,25,90,107,117,125,131,133):
        p.note('tuba',b*4,chord[0],db-5,2.7,space=.88,slope=-2)


def motion(p,b,chord,db):
    if 86 <= b < 90:
        return
    q = b*4
    low,root5,third,middle,high,top = chord
    # An upward figure in the harp is passed to the other side of the hall.
    if b in (21,24,28,31,33,35,79,80,82,90,94,96,104,106,111,112,113,121,122,123,124):
        step = .25 if b in (28,35,82,90,106,124) else .5
        for k,n in enumerate([root5,third,middle,high,top,middle+12,high+12,top+12]):
            at = q + k*step
            p.note('harp',at,n,max(-36,db-1.3)-abs(4-k)*.9,1.55,space=.69,seat=.35)
    if b in quiet:
        if b not in (86,87,88,89):
            for k in (0,1.5,3):
                p.note('cello-pizz',q+k,root5 if k!=1.5 else third,db+.5,.81,release=.16)
        return

    if b in (8,9,11,12,100,102,103,105,106):
        pattern = [low+12,0,root5,0,third,0,root5,0]
    elif b%3==1:
        pattern = [root5,third,root5,middle,third,root5,third,middle]
    else:
        pattern = [low+12,root5,third,root5,third,middle,third,root5]
    for k,n in enumerate(pattern):
        if not n:
            continue
        at = q + k*.5
        accent = (1,-4,-3,.3,-2.7,-3.8,.65,-3)[k]
        p.note('cello-sp',at,n,db+accent,.48,release=.117,lean=.004*(k%2))
        if b in big or (b in (17,18,20,23,28,29,83,93,115,118,128,130) and k%2):
            v = [middle,high,top,high,middle,high,top,middle][k]
            p.note('viola-sp',at,v,db+accent-4,.46,release=.117,lean=-.01)
        if b in (6,19,25,27,84,91,109,119,123,127,129,132,133) and k%2==0:
            p.note('violin-sp',at+.25,high if k%4 else top,db-7,.39,
                   release=.092,seat=-.55)
    if b in (12,16,20,24,27,34,81,85,93,99,106,113,116,120,124,130,134,38):
        for i,n in enumerate((third,middle,high,top)):
            p.note('viola-sp',q+3+.25*i,n,db-5+.97*i,.26,release=.074)

def sound_line(p, first, last):
    prior = None
    for q,n,length in tune:
        if not first*4 <= q < last*4:
            continue
        n_bar = int(q//4)
        b = part[n_bar]
        legato = bool(prior and prior[0] == q and abs(n-prior[1])<=4)
        prior = (q+length,n)
        # Each return seats the tune in a different part of the room.
        if 8 <= b < 13 or 100 <= b < 107:
            voices = [('cello',-12,-25),('clarinet',0,-30.5),('viola',0,-32)]
        elif 94 <= b < 100 or 111 <= b < 114:
            voices = [('oboe',0,-29.6),('viola',0,-27.3),('flute',12,-37)]
        elif 31 <= b < 39:
            voices = [('felt',0,-24),('clarinet',0,-31.8),('violin-p',0,-31)]
        elif 17 <= b < 21 or 79 <= b < 82:
            voices = [('harp',0,-24),('violin-pizz',0,-26),('flute',0,-32.3)]
        elif 21 <= b < 25 or 28 <= b < 31 or 121 <= b < 125:
            voices = [('violin',0,-26),('viola',-12,-29),('piano',0,-28)]
        else:
            voices = [('violin',0,-25.3),('horn-f',-12,-29),('flute',0,-33)]
            if b in (4,6,25,26,90,107,109,114,125,126,131,132,133):
                voices += [('trumpet',-12,-34.6),('violin-p',0,-29)]
        for name,offset,level in voices:
            keyboard = name in ('harp','piano','felt')
            volume = .39*(weight[n_bar]+30)+(1.02 if length>=1.5 else -.38)
            p.note(name,q,n+offset,level+volume,length*(1.26 if keyboard else .968),
                   release=(.32 if keyboard else min(.28,length*.18)),
                   slur=legato and not keyboard, space=.81 if name!='felt' else .48,
                   glide=-5.4 if legato else 0,slope=1.86 if length>1 else -.45)


def cylinder(p):
    # The actual turn of the February barrel is the score. No MIDI clock
    # quantisation, even for the syncopated last four pins.
    notes = json.loads(subprocess.check_output([
        'node','--experimental-strip-types','-e',
        'import {song} from "./src/december/reprise.ts"; console.log(JSON.stringify(song))'
    ],cwd=root))
    techno(p,[(t-6.4,n,d) for t,n,d in notes if t>=6.399])
    for t,n,seconds in notes:
        q = 4*88 + t/beat
        if t >= 6.399:
            continue
        if n<50:
            p.note('bass-p',q,n,-30,3.8,slope=1.68)
            p.note('felt',q,n+12,-28,3.88,release=.3,space=.34)
        elif t<3.2:
            p.note('piano',q,n,-21.5,seconds/beat,seat=.075,space=.39,release=.18)
        else:
            p.note('violin',q,n,-22.5,seconds/beat,seat=.045,space=.52,
                   slur=t>3.3,release=min(.165,seconds*.53))
            p.note('viola',q,n,-27.5,seconds/beat,seat=-.13,space=.64,release=.139)


def techno(p, notes):
    # The third turn. The pins are unchanged. A drum machine takes the pulse
    # and a detuned saw plays the melody the piano began with.
    start = 4*88 + 6.4/beat
    end = start+8
    roots = [(t,n) for t,n,_ in notes if n<50]
    for i in range(8):
        p.play(start+i, kick(), -12.5, .02, .12)
        if i%2:
            p.play(start+i, clap(p.rng), -21.5, .05, .7)
        p.play(start+i+.5, hat(p.rng,.16), -26, -.2, .3)
        for j in (.25,.75):
            p.play(start+i+j, hat(p.rng,.045), -31, .24, .2)
        # The bass speaks in the gaps between the kicks.
        root = [n for t,n in roots if t <= i*beat+.01][-1]
        for j,octave in ((.25,0),(.5,12),(.75,0)):
            p.play(start+i+j, saw([root+octave],beat*.23,620,voices=2), -19.5, 0., .1)
    for t,n,seconds in notes:
        if n < 50:
            p.play(start+t/beat, saw([n+12,n+19,n+24],min(seconds,3.2-t)*.94,1450,attack=.16), -25.5, -.25, .9)
            continue
        q = start+t/beat
        length = min(seconds, (end-q)*beat)*.92
        p.play(q, saw([n,n+12],length,5200), -17.5, .04, .4)
        for k,(late,level) in enumerate(((.75,-26),(1.5,-32))):
            if q+late < end-.3:
                p.play(q+late, saw([n+12],length*.7,2600), level, (-.55,.55)[k], .8)


def answer(p):
    """94 to 97. The machine has played the first half of its tune three times.
    Here is the half it left out, from the same February cylinder. It comes
    home on the D at 96, when the last towers light up."""
    notes = json.loads(subprocess.check_output([
        'node','--experimental-strip-types','-e',
        'import {score} from "./src/february/boxMechanism.ts"; console.log(JSON.stringify(score))'
    ],cwd=root))
    home = 4*96
    # The tune starts a sixteenth before the bar, with the machine's own voice.
    # The players join in and have it to themselves by the end.
    tune = [(4*94+(t-4)*2,n,2*d) for t,n,d in notes if n>=50 and t>=3.875]
    assert len(tune) == 10 and tune[0][0] == 4*94-.25
    for i,(q,n,length) in enumerate(tune):
        u = i/9
        p.play(q, saw([n,n+12],length*beat*.94,5200-2100*u), -17-3*u, .04, .45)
        for late,level,side in ((.75,-27,-.55),(1.5,-33,.55)):
            if q+late < home-.5:
                p.play(q+late, saw([n+12],length*beat*.7,2600), level-3*u, side, .8)
        close = i and abs(n-tune[i-1][1]) <= 4
        for name,offset,level in (('violin',0,-28),('oboe',0,-31.5),('viola',0,-32)):
            p.note(name,q,n+offset,level+4.5*u**.8,length*.98,release=min(.22,length*.16),
                   slur=bool(close),space=.8,glide=-4 if close else 0,slope=.8)
        p.note('harp',q,n+12,-33+4*u,1.5,seat=.35,space=.7)

    # Under it the February bass, one step below home, then two fifths.
    for q,n,beats,chord in ((376,37,3.9,(57,61,64,67)),(380,40,1.95,(55,59,62,64)),(382,33,1.95,(55,59,62,67))):
        u = (q-376)/8
        p.note('bass',q,n,-31+3*u,beats,slope=2,space=.7)
        p.note('cello',q,n+12,-31+3*u,beats,slope=2.5,space=.72)
        p.note('felt',q,n+12,-29,beats,release=.3,space=.4)
        for name,key,seat in zip(('horn-p','viola','violin-p','violin-p'),chord,(-.21,-.05,-.3,-.45)):
            p.note(name,q,key,-40+5*u,beats,seat=seat,slope=2.5,space=.82,lean=.01)
    # The suspended fourth lets go just before the bar.
    p.note('viola',383,61,-34,.95,slope=2,seat=.02,space=.8)

    # The drum machine walks along for two bars and gets quieter.
    for i in range(8):
        p.play(376+i, kick(), -13.5-.9*i, .02, .16)
        p.play(376.5+i, hat(p.rng,.1), -30-.8*i, -.2, .3)
    for i in range(16):
        if i%4:
            p.play(376+i/2 if i<8 else 378+i/4, saw([(37,37,40,33)[min(3,i//4)]+12],beat*.2,560,voices=2), -25-.4*i, 0., .15)
    # The towers' own pulse begins under the last of it.
    for k in range(16):
        p.note('viola-sp',380+.25*k,((64,67,71,67) if k<8 else (62,64,69,64))[k%4],-43.5+.8*k,.26,release=.07,lean=.004*(k%2))
    for k in range(3):
        timpani(p,383+k/3,45,-37+2.5*k,k,True)
    p.drum('susCymb1-cresc-Short_v1',home-1.21,-35,pitch=-.33,seat=.254,damping=3.1,space=.887)

    # Home. The tune rests on its D and the whole city stands under it.
    for name,key,level,beats in (('violin',74,-26.5,3.9),('violin-p',86,-33,3.9),('oboe',74,-32,3.4),
                                 ('viola',62,-27.5,3.9),('viola-p',66,-31,3.9),('horn',57,-32,3.9),
                                 ('trombone',50,-35,3.6),('cello',45,-29,3.9),('bass',38,-27,3.9),('tuba',38,-33,3)):
        p.note(name,home,key,level,beats,slope=-1.5,space=.84)
    for octave in (26,38,50):
        p.note('piano',home,octave,-29,3.9,release=.4,space=.6)
    p.play(home, saw([62,74],beat*2.4,2300), -24.5, .04, .7)
    p.drum('BDrumNewhit_v7_rr1_Sum',home,-24.5,pitch=-2.2,seat=.04,space=.65,damping=.96)
    hand(p,home,'foot',-27,10,.044,1,.32,.002)
    timpani(p,home,38,-26.5,1)
    p.drum('cymbal-crash1_mp_rr1',home,-39,pitch=-.6,seat=-.21,damping=2.45,space=.835)
    for k,n in enumerate((50,57,62,66,69,74,78,81)):
        p.note('harp',home+.25*k,n,-29-.35*abs(4-k),1.7,seat=.35,space=.69)
    # Now the towers have a tune of their own. It is made of the same notes.
    climb = ((0,62,1.5),(1.5,64,.5),(2,66,1),(3,69,.75),(3.75,74,1.75))
    for i,(q,n,length) in enumerate(climb):
        for name,offset,level in (('horn-f',-12,-31),('cello',-12,-28.5),('clarinet',0,-34)):
            p.note(name,home+q,n+offset,level+.5*i,length*.98,release=.12,slur=i>0,space=.82,slope=1)
    for q,n,length in ((4,78,2),(6,76,1),(7,74,1)):
        for name,offset,level in (('violin',0,-27),('viola',-12,-30),('flute',0,-34)):
            p.note(name,home+q,n+offset,level,length*.98,release=.16,slur=q>4,space=.82,slope=-.5)
    for name,key,level in (('bass',42,-29.5),('cello',54,-31),('horn-p',57,-34),('viola-p',62,-33),('violin-p',69,-34)):
        p.note(name,home+4,key,level,3.86,slope=.6,space=.8)
    for b,pattern in ((0,(50,57,62,57,66,57,62,57)),(4,(42,54,57,54,62,54,57,54))):
        for k,n in enumerate(pattern):
            p.note('cello-sp',home+b+.5*k,n,-29.5+(1,-4,-3,.3,-2.7,-3.8,.65,-3)[k],.48,release=.117,lean=.004*(k%2))
            if k%2:
                p.note('viola-sp',home+b+.5*k,n+12,-34,.42,release=.1,lean=-.01)
    for q,part_of,level in ((1.5,'foot',-27),(3,'foot',-28.5),(4,'foot',-26.5),(5.5,'foot',-28),(7,'foot',-28)):
        hand(p,home+q,part_of,level,7,.026,int(2*q),.29,.005)
    for q in (1,3,5,7):
        hand(p,home+q,'upper' if q%4==1 else 'lower',-30.5,5,-.18 if q%4==1 else .12,q,.41,p.rng.normal(.006,.004),space=.57)
    p.drum('BDrumNewhit_v3_rr2_Sum',home+4,-27,pitch=-2.1,seat=.04,space=.65,damping=.96)


def drums(p,b,chord,db):
    if b in (31,32,86,87,88,89,94,104,111):
        return
    crest = b in (4,13,17,25,35,82,90,97,107,114,117,125,131,135)
    lift = b in big
    q = b*4
    if b not in quiet:
        level = db+(4 if lift else 2.7)
        p.drum(f'BDrumNewhit_v{7 if crest else 5 if lift else 3}_rr{b%2+1}_Sum',
               q,level,pitch=-2.33+.17*(b%4),seat=.04,space=.65,damping=.96)
        hand(p,q,'foot',level-2,10,.044,b,.32,.002)
    if b not in quiet:
        for k,j in enumerate([1.5,3] if (b%2 or lift) else [2,3.5]):
            if k==1 and b in (8,9,23,100,105):
                continue
            hand(p,q+j,'foot',db+(1 if k==1 else 2.45),7,.026,k+b,.29,.005)
        for j in ([1,2.5,3] if lift else [1,3]):
            hand(p,q+j,'upper' if j==1 else 'lower',db-(.6 if j!=2.5 else 3.6),5,
                 -.18 if j==1 else .12,b+int(j),.41,p.rng.normal(.006,.004),space=.57)
    if crest or (b in big and b%2):
        timpani(p,q,chord[0],db+1.68,b)
    if b in (7,12,16,24,30,36,81,85,93,99,106,113,116,120,124,130,134):
        timpani(p,q+2.5,chord[0],db-1.1,b+1,True)
        for j in range(3):
            hand(p,q+3+j*.33,'lower' if j==2 else 'upper',db-5+1.8*j,5,
                 -.19+j*.166,b+j,.37)
    if b in (4,13,25,35,82,90,107,114,117,125,131,133):
        p.drum('susCymb1-cresc-Short_v1',q-1.21,db-8,pitch=-.33,seat=.254,
               damping=3.1,space=.887)
        if b in (4,25,90,107,125,131):
            p.drum(f'cymbal-crash1_mp_rr{1+b%2}',q,db-7.6,pitch=-.4-.32*(b%5),
                   seat=-.21,damping=2.45,space=.835)


def voices(p, b, chord):
    lines = {
        4:(38,54,64,69),6:(43,59,66,74),
        25:(38,54,64,69),26:(35,54,62,71),27:(43,59,66,74),
        90:(35,54,62,69),91:(43,59,66,74),92:(42,57,62,69),
        107:(38,54,64,69),108:(35,54,62,69),109:(43,59,66,74),110:(45,59,62,69),
        125:(38,54,64,69),126:(42,57,62,69),127:(43,59,66,74),
        131:(42,57,62,69),132:(40,55,64,71),133:(43,59,66,74),134:(45,59,62,69),
        135:(35,54,62,69)
    }
    if b in lines:
        line(p,4*b,lines[b],3.84,-32 if b>=107 else -35,'oh','mf',1.6,
             'TAS' if b-1 in lines else '')


def bridge(p):
    # Carry G and F sharp through the scan on a long bow. The upper
    # line descends from the last G in the film to F sharp at the join.
    for name,key,db in [('cello',50,-33),('viola',59,-32),('violin-p',67,-31)]:
        p.note(name,313.78,key,db,2.16,slope=5.64,space=.78,release=.31)
    p.note('horn-p',314,50,-32,4.87,slope=-1.21,space=.91)
    for i,key in enumerate([50,55,59,62,66]):
        p.note('harp',313.5+i*.50,key,-34+.97*i,1.77,seat=.33)
    hand(p,315.55,'lower',-31.4,5,.037,3,.34)


def quicken(p,b,keys):
    # The sustained upper melody broadens as the drums move to twice the
    # subdivision underneath. Toms answer the trumpet across the room.
    drive = min(1.,(b-116)/14)
    q = 4*b
    for i,k in enumerate([.5,1.5,2,2.75,3.5]):
        if drive < .44 and i in (1,3):
            continue
        v = drive*3.1+(-35 if i in (0,3) else -33)
        hand(p,q+k,'upper' if i%2 else 'lower',v,5,.217-.077*i,
             b+2*i,.286,.005,space=.58)
    if b in (117,119,122,124,125,127,129,130,131,132,133,134):
        for i in range(4):
            hand(p,q+.5+i,'brush',-39+drive*2,6,-.19+.07*i,b+i,.216,-.003)
    if b>=125:
        for i in range(4):
            p.note('cello-sp',q+.251+i,keys[1+i%2],-34.21+.56*i,.31,
                   release=.082,lean=-.004,space=.52)
    if b in (117,121,125,129,131,133):
        timpani(p,q+2,keys[0],-25.9,b+1,True)


def render(name, until=None, silent=False):
    first,last = takes[name]
    p = Section(first,last)
    p.until = 4*(until or last_bar.get(name,np.inf))
    p.rests = [4*b for b in rests.get(name,(np.inf,np.inf))]
    if name=='Answer':
        answer(p)
        load.cache_clear()
        return print_take(name,p.hall(level=.49))
    for n in range(first,last):
        b,keys,db = part[n],harmony[names[n]],weight[n]
        p.shift = 4*(n-b)
        bowed(p,b,keys,db,weight.get(n+1,db))
        motion(p,b,keys,db)
        drums(p,b,keys,db+(3.75 if b>=117 else 1.42))
        if b>=117:
            quicken(p,b,keys)
        voices(p,b,keys)
    p.shift = 0
    if name=='Relay':
        bridge(p)
        cylinder(p)
    sound_line(p,first,last)
    load.cache_clear()
    if silent:
        return p.hall(level=.49)
    print_take(name,p.hall(level=.49))


if __name__=='__main__':
    for label in sys.argv[1:] or takes:
        render(label)
