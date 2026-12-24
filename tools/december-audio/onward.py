# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The band's last twenty bars of December, from the galaxies to the train.

The take begins at bar 149 of Wake and lies under the hall of Carry.wav. It
runs on behind the last picture, where the landing presses it into Skunky's
monitor. --print another/folder leaves the film's own take alone.
"""
from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from scipy import signal

from studio import assets, bar, beat, print_take, sr, studio
from pit import load
from strings import harmony, seats
from downbeats import hand, timpani
from chorale import line
from lead import score
from score import Section
from places import cues as pictures

FIRST, LAST = 150, 176          # on the band's clock, six bars more than the picture
names, tune = score((assets/'Onward.abc').read_text(), LAST-FIRST)
tune = [n._replace(q=n.q+FIRST*4) for n in tune]
cues = pictures['thousands']
FIVE = (0, 2, 4, 7, 12)         # D E F sharp A D, the five terminals of the first minute

#            bass cello II, I, viola, violin II, I
chords = dict(harmony, **{
    'Bm/A#':  (34, 46, 54, 59, 62, 66),
    'Bm/A':   (33, 45, 54, 59, 62, 66),
    'E7/G#':  (32, 44, 52, 59, 62, 64),
    'F#7sus': (30, 42, 49, 54, 59, 64),
    'A5':     (33, 45, 52, 57, 64, 69),
})


def pad(p, b, q, beats, db, slope=0., chord=None, only=range(6), soft=False, **kw):
    """The long bows of Wake for any part of a bar."""
    keys = chords[chord or names[b-FIRST]]
    for j,(chair,pos,lag,offset) in enumerate(seats):
        if j not in only:
            continue
        if soft and chair in ('bass','violin','viola','cello'):
            chair += '-p'
        p.note(chair,b*4+q,keys[j],db+offset,beats,lean=lag,seat=pos,space=.74,slope=slope,**kw)


def pluck(p, q, key, db, seat=None, beats=.6):
    name = 'cello-pizz' if key < 62 else 'violin-pizz'
    p.note(name,q,key,db,beats,release=.15,space=.6,seat=seat)


def handover(p):
    """150. The galaxies' own pulse goes on and thins out under the plucked strings."""
    q,keys = 600,chords['Bm7']
    pad(p,150,0,2.7,-33,-5)
    p.note('horn',q,keys[2],-36,2.6,space=.95,slope=-3)
    for k,n in enumerate((keys[0]+12,keys[1],keys[2],keys[1],keys[2],keys[3])):
        p.note('cello-sp',q+.5*k,n,-29.5-1.5*k+(1 if k%2==0 else -2.5),.46,release=.11)
        p.note('viola-sp',q+.5*k,(keys[3],keys[4],keys[5],keys[4],keys[3],keys[4])[k],-34-1.6*k,.44,release=.11)
    timpani(p,q,35,-28.5,1)
    p.drum('BDrumNewhit_v5_rr1_Sum',q,-26,pitch=-2.3,seat=.04,space=.65,damping=.96)
    # The clock is there before anybody notices it.
    for k in range(4):
        pluck(p,q+k,(47,59)[k%2],-31+1.5*k,.2)
    for k,n in ((2.5,66),(3,71),(3.5,66)):
        pluck(p,q+k,n,-31+(k-2.5)*2,-.35)


def breakout(p):
    """151 to 153. The five notes in B minor on tiptoe, over a bass that creeps down."""
    # Tick and tock, one octave apart. The iron takes one beat away.
    for b,low in ((151,46),(152,45),(153,44)):
        for k in range(4):
            if (b,k) in ((151,3),(153,3)):
                continue
            level = -28+.8*(b-151)-(1.6 if k%2 else 0)
            p.note('cello-pizz',b*4+k,low+(12 if k%2 else 0),level,.8,release=.17,seat=.24,space=.55)
            p.note('bassoon',b*4+k,low if k%2 == 0 else low+12,level-7,.34,release=.07,seat=.2,space=.6)
        p.note('bass-p',b*4,low,-34,2.7 if b != 152 else 3.4,slope=1,space=.7)
    # A held breath high above it.
    p.note('tremolo',604,78,-43,2.7,slope=4,seat=-.5,space=.9)
    p.note('tremolo',608,78,-41,3.8,slope=3,seat=-.5,space=.9)
    p.note('tremolo',612,76,-39,2.6,slope=1,seat=-.5,space=.9)
    for n in tune:
        if 604 <= n.q < 616:
            up = min(2.,.25*(n.q-604))
            p.note('violin-pizz',n.q,n.midi,-23.4+up,.5,release=.13,seat=-.33,space=.62)
            p.note('bars',n.q,n.midi,-37+up,.4,release=.1,seat=-.1,space=.7)
    # The bassoon walks behind them and always comes half a step late.
    for q,n in ((608.5,47),(609.5,50),(610.5,49),(611.5,52),(612.5,50),(613.5,54)):
        p.note('bassoon',q,n+12,-30,.3,release=.07,seat=.24,space=.6)
    timpani(p,607,46,-29,2,True)
    p.drum('BDrumNewhit_v3_rr2_Sum',607,-28,pitch=-1.6,seat=.04,space=.6,damping=.6)
    # A crowd on the stairs.
    for i in range(24):
        q = 608+.25*i
        u = i/23
        p.note('viola-sp',q,(59,62,61,64,62,66,64,67)[i%8] if i<16 else (64,68,66,64,68,66,62,64)[i%8],
               -38+5*np.sin(np.pi*min(1,1.15*u)),.24,release=.07)
    for k in range(8):
        hand(p,608+.75*k,'brush',-38+.4*k,6,.1-.04*k,k,.2,.002)


def desk(p):
    """From 6.2 seconds on only his clock is left, and he has nothing to say about it."""
    for k in range(5):
        p.note('cello-pizz',615+k,(56,42,54,42,54)[k],-31+(.4*k),.8,release=.2,seat=.24,space=.8)
    p.note('violin-p',614.6,71,-45,5.2,slope=2,seat=-.45,space=.95)
    p.note('viola-p',617.6,64,-45,2.3,slope=6,seat=-.1,space=.9)
    # Two lights cross his lamp. Two times: hm.
    p.note('bassoon',616.5,43,-29.5,.62,release=.12,seat=.12,space=.55)
    p.note('bassoon',618,42,-29,.4,release=.1,seat=.12,space=.55)
    p.note('bassoon',618.5,43,-30,.5,release=.12,seat=.12,space=.55)
    # A breath in, and it stops on the bar.
    for k in range(4):
        p.note('viola-sp',619+.25*k,(54,59,61,64)[k],-39+2*k,.22,release=.06)


def white(p):
    """155 and 156. It was a test. The dark five notes turn into the bright ones."""
    keys = (55,59,62,66, 69,71,74,78,81)
    for k,n in enumerate(keys):
        q = 621+.5*k
        p.note('harp',q,n,-25.5+.25*k,1.9,release=.4,seat=-.3+.08*k,space=.9)
        p.note('felt',q,n,-29.5+.25*k,1.6,release=.35,space=.7)
        if n >= 67:
            p.note('glock',q,n+12,-42+.5*k,1.4,release=.5,seat=-.3+.08*k,space=1.1)
    pad(p,155,1.2,2.9,-39,4,only=(1,2,3,4),soft=True)
    pad(p,156,0,3.7,-36.5,3,only=(0,1,2,3,4),soft=True)
    p.note('horn',624,57,-39,3.6,slope=3,space=1.)
    p.note('flute',625,81,-36,2.6,slope=2.5,space=.95)
    line(p,624,(0,57,64,0),3.6,-38,'oo','p',3)
    # One of them rises, and a window lights.
    for k,n in enumerate((81,83,85,88)):
        p.note('harp',626+.33*k,n,-31+.8*k,1.4,release=.4,seat=.1+.05*k,space=1.)


def terminals(p):
    """157 and 158. One hand. It plays, looks up, waits and hurries on."""
    p.note('bass-p',628,38,-36,7.6,slope=1,space=.75)
    p.note('cello-p',628,45,-39,7.6,slope=2,space=.8)
    p.note('felt',628,38,-29,3.6,release=.4,space=.5)
    stops = [n for n in tune if 628 <= n.q < 636]
    assert len(stops) == 5
    for i,n in enumerate(stops):
        # Each terminal runs for a moment and stops again. So does its note.
        runs = (cues['stops'][i]-cues['touches'][i][0])/beat
        p.note('piano',n.q,n.midi-12,-23.6+.4*i,runs,release=.07,space=.4)
        p.note('felt',n.q,n.midi,-27+.4*i,runs,release=.07,space=.4)
        # Two or three keys in a hurry. Then there is an answer to wait for.
        for k in range((2,2,1,1,0)[i]):
            p.note('piano',n.q+.25*(k+1),n.midi-12,-31+.6*i-1.2*k,.22,release=.07,space=.4)
    # A hand that slips on its way to the fourth. It has to go back.
    p.note('piano',631.75,67,-32,.2,release=.06,space=.4)
    p.note('piano',633.75,79,-31,.2,release=.06,space=.4)
    # Everybody else waits with it. In the last bar some get impatient.
    for k in range(4):
        p.note('cello-pizz',632+k,(50,57,50,57)[k],-36+k,.5,release=.15,seat=.3,space=.6)
    p.drum('susCymb1-cresc-Short_v1',636-1.21,-41,pitch=-.33,seat=.254,damping=3.1,space=.887)


def group(p, name, q, step, base, db, grow, until, *, rest=1, order=FIVE, seat=None, hold=.9, space=.8, first=None):
    """The five notes over and over at a speed of one's own. Nobody gives a sign."""
    i = 0
    key = first or base
    while q < until-.01:
        n = i%(5+rest)
        if n < 5:
            u = (q-636)/12
            long = step >= 1
            p.note(name,q,key+order[n],db+grow*u+(1 if n in (0,4) else 0),step*(hold if n<4 else 1.1),
                   release=min(.3,step*.12) if name not in ('harp','piano','felt','glock') else .3,
                   seat=seat,space=space,slope=1.5 if long else 0,slur=long and 0<n<4 and name not in ('harp','piano'))
        i += 1
        q += step


def answers(p):
    """159 to 161. The hand is gone, and from here on nothing waits."""
    end = 648
    group(p,'harp',636,.5,74,-27.5,3,end,seat=.36)
    group(p,'felt',636,.5,62,-30.5,3,end,seat=-.1)
    group(p,'violin-pizz',638,.75,62,-28.5,4,end,seat=-.4)
    group(p,'clarinet',638,1,62,-33,5,end,rest=0,seat=.14)
    group(p,'flute',640,.5,74,-34.5,5,end,rest=0,seat=-.23)
    group(p,'viola-sp',640,.25,50,-34.5,6,end,rest=1,seat=-.1)
    group(p,'oboe',642,.75,62,-33.5,5,end,rest=0,seat=-.11)
    group(p,'glock',642,.25,86,-45,5,end,rest=3,seat=.2,space=1.1)
    group(p,'cello',644,1,50,-30.5,4,end,rest=0,seat=.3)
    group(p,'horn-f',644,1,50,-33.5,5,end,rest=0,seat=-.21)
    group(p,'violin-sp',644,.25,74,-36,6,end,rest=1,seat=-.45)
    group(p,'violin',646,.5,74,-31,4,end,rest=0,seat=-.4)
    group(p,'trumpet',646,.5,62,-36,5,end,rest=0,seat=.12)
    group(p,'piano',646,.25,62,-33,5,end,rest=1,seat=-.1)
    for b,db in ((159,-35),(160,-32.5),(161,-30.5)):
        pad(p,b,0,3.86,db,2.5,only=(0,1,2,4) if b == 159 else (0,1,2,3,4))
        keys = chords[names[b-FIRST]]
        for k in range(8):
            p.note('cello-sp',b*4+.5*k,(keys[0]+12,keys[1],keys[2],keys[1])[k%4],db+1+(0 if k%4 == 0 else -2.5),.46,release=.11)
        # A pulse everybody shares. It comes up from the floor.
        for k in range(4):
            if b > 159 or k%2 == 0:
                hand(p,b*4+k,'foot',db+3-(k%2),7,.03,b+k,.3,.002)
        if b > 159:
            for k in (1.5,2.5,3.5):
                hand(p,b*4+k,'upper' if k<3 else 'lower',db-1,5,-.2+.12*k,b+int(k),.3,.004,space=.6)
    line(p,640,(43,59,66,74),3.84,-37,'oo','mf',2.5)
    line(p,644,(42,57,66,74),3.84,-34,'oh','mf',3,'TA')


def everybody(p):
    """162 and 163. The whole orchestra, five notes, two bars. Nobody conducts."""
    stops = [n for n in tune if 648 <= n.q < 657]
    assert [n.midi for n in stops] == [74,76,78,81,86]
    for i,n in enumerate(stops):
        up = .9*i
        long = n.span*.97
        for name,offset,level in (('violin',0,-24.5),('violin',-12,-29),('viola',-12,-27),('cello',-24,-27),
                                  ('horn-f',-24,-27.5),('trumpet',-12,-30),('trombone',-24,-31),
                                  ('oboe',0,-33),('clarinet',-12,-32),('flute',0,-33)):
            p.note(name,n.q,n.midi+offset,level+up,long,release=min(.28,n.span*.15),slope=2.2 if i<4 else -3,
                   slur=0<i<4,glide=-4 if 0<i<4 else 0,space=.86)
        for octave in (-24,-12,0):
            p.note('piano',n.q,n.midi+octave,-25.5+up,n.span*1.1,release=.35,space=.8)
        p.note('harp',n.q,n.midi,-25+up,n.span*1.2,release=.4,space=.9)
        p.note('glock',n.q,n.midi+12,-39+up,1.6,release=.6,seat=.1,space=1.1)
    for b,db in ((162,-28.5),(163,-27.5)):
        keys = chords[names[b-FIRST]]
        pad(p,b,0,3.95,db,3.5)
        p.note('trombone',b*4,keys[1],db-4,3.7,slope=3,space=.85)
        p.note('horn',b*4,keys[2],db-4,3.8,slope=2.5,space=.92)
        p.note('tuba',b*4,keys[0],db-1.5,3.6,slope=2,space=.8)
        p.note('bass',b*4,keys[0],db+2.5,3.9,slope=2.5,seat=.02,space=.6)
        p.note('cello',b*4,keys[1],db+.5,3.9,slope=2.5,seat=.3,space=.7)
        for octave in (0,12):
            p.note('piano',b*4,keys[0]+octave,db+2,3.6,release=.4,space=.6)
        for k in range(16):
            u = b*4+.25*k
            p.note('viola-sp',u,(keys[3],keys[4],keys[5],keys[4])[k%4],db-4.5+(2 if k%4 == 0 else -1),.24,release=.07)
            p.note('violin-sp',u,(74,76,78,81)[k%4],db-8+(1 if k%4 == 0 else -1)+2*(b-162),.24,release=.07,seat=-.5)
            if k%2 == 0:
                p.note('cello-sp',u,(keys[0]+12,keys[1],keys[2],keys[1])[k//2%4],db+(1 if k%4 == 0 else -2),.46,release=.11)
        for k in range(4):
            p.drum(f'BDrumNewhit_v{6+b-162}_rr{1+k%2}_Sum',b*4+k,db+1.5-(1.8 if k%2 else 0),pitch=-2.3,seat=.04,space=.65,damping=.8)
            hand(p,b*4+k,'foot',db+1.5,10,.04,b+k,.3,.002)
        for k in (1.5,2.5,3,3.5):
            hand(p,b*4+k,'upper' if k<3 else 'lower',db+(b-162),5,-.2+.12*k,b+int(2*k),.35,.004,space=.6)
        timpani(p,b*4,keys[0],db+3.5,b)
    # The kettles carry the last bar over the edge.
    for k in range(8):
        timpani(p,654+.25*k,45,-34+1.1*k,k,True)
    line(p,648,(43,59,66,74),3.9,-30,'ah','mf',2)
    line(p,652,(45,57,66,74),3.9,-28.5,'ah','f',3,'TA')
    p.drum('susCymb1-cresc-Short_v1',656-1.21,-33,pitch=-.33,seat=.254,damping=3.1,space=.887)
    p.drum('susCymb1-cresc-Long_v1',656-(5.159/.4)*.87-1.2,-37,pitch=0,seat=-.2,damping=8,space=.9)


def train(p):
    """164 to 169. The beat stays where it is. Everything on it gets wider."""
    # How the strings divide each beat: gallop, eighths, quarters, halves.
    for q0,q1,step,db,fall in ((656,661,1/3,-27.5,-1),(661,668,.5,-29.5,-3),(668,672,1,-32.5,-1.5),(672,680,2,-33.5,-3)):
        n = round((q1-q0)/step)
        for k in range(n):
            q = q0+step*k
            b = int(q//4)
            keys = chords[names[b-FIRST]]
            level = db+fall*k/n
            strong = abs(q-round(q)) < .01
            length = min(.5,step*.92) if step < 1 else .8
            p.note('cello-sp',q,(keys[0]+12,keys[1],keys[2])[k%3] if step < .4 else (keys[0]+12,keys[2],keys[1],keys[2])[k%4],
                   level+(1 if strong else -2.5),length,release=.1)
            if q < 668:
                p.note('viola-sp',q,(keys[3],keys[4],keys[5])[k%3],level-3.5+(1 if strong else -1.5),length*.95,release=.09)
            if q < 660.9:
                p.note('violin-sp',q,(81,78,76)[k%3],level-10,length*.9,release=.08,seat=-.5)
    levels = {164:-27.5,165:-29,166:-31.5,167:-33.5,168:-35,169:-36}
    for b,db in levels.items():
        keys = chords[names[b-FIRST]]
        following = levels.get(b+1,-37)
        pad(p,b,0,3.95,db,following-db,soft=b >= 167)
        if b < 167:
            p.note('horn',b*4,keys[2],db-4.5,3.8,slope=-2,space=.95)
        if b < 166:
            p.note('trombone',b*4,keys[1],db-5,3.6,slope=-3,space=.85)
            p.note('tuba',b*4,keys[0],db-1,3.4,slope=-3,space=.8)
            p.note('bass',b*4,keys[0],db+2.5,3.9,slope=-2,seat=.02,space=.6)
            p.note('cello',b*4,keys[1],db+.5,3.9,slope=-2,seat=.3,space=.7)
            for octave in (0,12):
                p.note('piano',b*4,keys[0]+octave,db+1.5,3.7,release=.4,space=.6)
        # The honest beat. Four to a bar, two to a bar, one.
        for k in range(4):
            if b >= 168 and k or b >= 166 and k%2:
                continue
            p.drum(f'BDrumNewhit_v{7 if b == 164 and not k else 5 if b < 167 else 3}_rr{1+k%2}_Sum',b*4+k,
                   db+2-(1.8 if k%2 else 0),pitch=-2.3,seat=.04,space=.65,damping=.85)
    for k in (.667,1.667,2.667,3.333,3.667, 4.667,5.667):
        hand(p,656+k,'upper' if int(3*k)%2 else 'lower',-31-.4*k,5,.22-.07*k,int(3*k),.28,.004,space=.58)
    timpani(p,656,42,-24.5,3)
    timpani(p,660,43,-28.5,2)
    timpani(p,664,40,-32,1)
    timpani(p,672,45,-35,1)
    p.drum('cymbal-crash1_mp_rr1',656,-33.5,pitch=-.4,seat=-.21,damping=2.45,space=.835)
    line(p,656,(42,57,66,74),3.9,-29.5,'ah','f',-3,'TAS')
    line(p,660,(43,59,66,74),3.9,-33,'oh','mf',-3,'S')
    line(p,664,(0,59,64,71),7.6,-37,'oo','mf',-4)
    # Down the same five steps, and the last one is missing.
    for n in tune:
        if n.q < 656:
            continue
        i = [656,660,664,670,676].index(n.q)
        level = (-26,-26.5,-28.5,-31,-34)[i]
        for name,offset,g,first in (('violin',0,0,0),('violin-p',0,-3,2),('horn-f',-24,-4,0),('trumpet',-12,-7,0),('flute',0,-8,0),('viola',-12,-4,0)):
            if i < first or i > {'trumpet':0,'violin':3,'horn-f':2,'flute':2}.get(name,3) or name == 'violin-p' and i == 4:
                continue
            p.note(name,n.q,n.midi+offset,level+g,min(n.span*.985,7.),release=.33,slur=i>0 and name in ('violin','viola'),
                   slope=-1.5 if i else -2,space=.88)
        if i == 4:
            # Behind the last picture the bows only leave the string.
            p.note('viola-p',n.q,64,-35,6.4,release=.9,slope=-5,space=.95)
            p.note('viola-p',n.q+5.6,64,-39,5.4,release=1.4,slope=-9,space=1.)
        if n.q < 672:
            p.note('piano',n.q,n.midi-12,-26-1.6*i,3.6,release=.4,space=.8)
            p.note('harp',n.q,n.midi,-26-1.4*i,3.4,release=.5,space=.95)
    # A harp that has time again: five notes, and it stops before the fifth.
    for q,n in ((668.5,62),(669.5,64),(671,66),(673,69), (676.5,57),(678.5,64)):
        p.note('harp',q,n,-33,3.2,release=.6,seat=.36,space=1.)


def onto_the_desk(p):
    """170 on. An open fifth on A, thinner and thinner. The landing answers with D."""
    for name,key,db,beats in (('bass-p',33,-38,6.4),('cello-p',45,-39,7.4),('cello-p',52,-41,7.),('violin-p',69,-46,5.6)):
        p.note(name,680,key,db,beats,release=1.2,slope=-7,space=.95)
    p.note('cello-p',686.4,45,-45,5.2,release=1.6,slope=-10,space=1.)
    p.note('harp',680,45,-36,3.6,release=.8,seat=.36,space=1.)


def performance():
    p = Section(FIRST,LAST)
    for play in (handover,breakout,desk,white,terminals,answers,everybody,train,onto_the_desk):
        play(p)
    # The violins, the horn and the flute finish the phrase they are in.
    for name,offset,level in (('violin',0,-26.6),('horn-f',-12,-30.5),('flute',0,-34.5)):
        p.note(name,600,78+offset,level,2.1,release=.34,slur=name == 'violin',space=.84,slope=-4)
    return p


def widen(x):
    """More players means more room. The hall opens with the swell and closes behind it."""
    t = np.arange(len(x))/sr+(FIRST-1)*bar
    k = np.interp(t,[159*bar,162*bar,164*bar,165*bar,168*bar],[1,1.2,1.42,1.42,1])[:,None]
    mid = x.mean(axis=1,keepdims=True)
    side = x-mid
    low = signal.sosfiltfilt(signal.butter(2,190,fs=sr,output='sos'),side,axis=0)
    return mid+low+(side-low)*k


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--print',type=Path,default=studio,dest='folder')
    args = parser.parse_args()
    args.folder.mkdir(parents=True,exist_ok=True)
    sound = widen(performance().hall(level=.49))
    load.cache_clear()
    print_take('Onward',sound[:round((LAST-FIRST+1)*bar*sr)],args.folder)
