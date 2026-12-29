# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Nine more bars of the last train, let in where it has finished braking.

    uv run --python 3.10 tools/december-audio/ride.py [Ride Track Down Rails]

Ride is the band, Track the effects. Down and Rails are Onward and Late once more
without anything that begins after the cut. The mixer lets them ring out over the
new bars. After these, bars 4 to 6 of the train run as they always did.
--print another/folder leaves the film's takes alone.
"""
from argparse import ArgumentParser
from pathlib import Path

import numpy as np

from studio import assets, bar, frames, print_take, sr, studio
from pulse import band, fade, hz, ramp, time, unit
from pit import load
from acoustics import air, bend, cut
from chorale import line
from lead import score
from strings import seats
from score import Section
from places import at, part
from between import Place, chime, LEAD, RING
from late import clack, on, struck
import late
import onward

names, tune = score((assets/'Ride.abc').read_text(), 9)
FROM, BARS = 4.8, 9                 # seconds into the train, and how long the passage is
BACK = FROM+BARS*bar                # here the old print goes on
PACE = 1/3                          # the speed it keeps, as a part of its top speed
# From src/december/lineside.ts, on the clock of the scene. Print Track again after changing one.
sights = dict(arcade=9.9, lights=(10.4,11.6,12.), lantern=11.7, largest=16., under=17.5,
              gate=16.9, leaves=17.9, tries=(19.2,20.), pins=(20.,20.2,20.4,20.6,20.8), shut=20.8)

#            bass cello II, I, viola, violin II, I
chords = dict(onward.chords, **{
    'Bm11':  (35, 47, 54, 62, 64, 69),
    'Aadd4': (33, 45, 52, 59, 62, 69),
    'Gmaj7': (31, 43, 50, 59, 62, 66),
    'D/F#':  (30, 42, 50, 57, 62, 69),
    'Gmaj9': (31, 43, 50, 59, 66, 69),
    'Em9':   (28, 40, 47, 55, 62, 66),
})


def beat_of(t):
    return (t-FROM)/.4


def bows(p, q, keys, db, beats=3.95, slope=0., only=range(6), soft=True):
    for j,(chair,pos,lag,offset) in enumerate(seats):
        if j in only:
            if soft and chair in ('bass','violin','viola','cello'):
                chair += '-p'
            p.note(chair,q,keys[j],db+offset,beats,lean=lag,seat=pos,space=.74,slope=slope)


def arriving(p):
    """0 to 2. As in Onward, until the low E. Then the floor moves under it."""
    for b,db,after in ((0,-33.5,-1.5),(1,-35,-1)):
        bows(p,4*b,chords[names[b]],db,slope=after)
    bows(p,8,chords['A9sus'],-35.5,2.,slope=1)
    bows(p,10,chords['F#7sus'],-35,1.95,slope=2)
    for q,n in ((.5,62),(1.5,64),(3,66),(5,69),(8.5,57),(10.5,61)):
        p.note('harp',q,n,-33,3.2,release=.6,seat=.36,space=1.)
    for q,n in ((2,76),(8,64)):
        for name,offset,g in (('violin',0,0),('violin-p',0,-3),('viola',-12 if n > 70 else 0,-4)):
            p.note(name,q,n+offset,(-31 if n > 70 else -33.5)+g,5.9 if n > 70 else 5.6,release=.33,slope=-1.5,space=.88)
    for k in range(6):
        keys = chords[names[k//2] if k < 5 else 'F#7sus']
        p.note('cello-sp',2*k,(keys[0]+12,keys[1])[k%2],-33.5-.3*k,.8,release=.1)


def climbing(p):
    """3 to 7. The glass by the track. One more player with every note."""
    levels = (-34,-33.2,-32.2,-31,-29.8)
    for i,db in enumerate(levels):
        b = 3+i
        keys = chords[names[b]]
        bows(p,4*b,keys,db,slope=.9 if i < 4 else -4.5,soft=i < 3)
        # The strings divide the beat again, the other way round than when they braked.
        step = (2,1,1,.5,.5)[i]
        for k in range(round(4/step)):
            q = 4*b+step*k
            strong = abs(q-round(q)) < .01
            p.note('cello-sp',q,(keys[0]+12,keys[2],keys[1],keys[2])[k%4],db-.5+(1 if strong else -2.5),.46,release=.1)
            if i > 2:
                p.note('viola-sp',q+.25,(keys[3],keys[4],keys[3],keys[5])[k%4],db-5,.24,release=.07)
        for k in range((4,4,8,8,8)[i]):
            q = 4*b+k*4/(4,4,8,8,8)[i]
            p.note('harp',q,(keys[2],keys[3],keys[4],keys[5],keys[4]+12,keys[5]+12,keys[4]+12,keys[3]+12)[k],
                   db-.5-(0 if k%2 == 0 else 1.5),1.8,release=.5,seat=.36,space=.95)
    climb = [n for n in tune if 12 <= n.q < 32]
    assert [n.midi for n in climb] == [74,76,78,81,86]
    # Name, the first bar it plays in, octave, loudness against the bows, place.
    desks = (('clarinet',0,0,3.4,.14),('viola',1,-12,3.6,None),('horn-f',2,-12,1.,None),('violin',3,0,4.5,None),('violin-p',4,0,3.,None),('flute',4,0,0.,None))
    for i,n in enumerate(climb):
        for name,first,offset,g,x in desks:
            if i >= first:
                p.note(name,n.q,n.midi+offset,levels[i]+g,n.span*.985 if i < 4 else 4.7,release=.33 if i < 4 else .8,
                       slur=i > first,slope=1.5 if i < 4 else -7,seat=x,space=.88)
        p.note('piano',n.q,n.midi-12,levels[i]+3,3.6,release=.4,space=.85)
        p.note('felt',n.q,n.midi,levels[i]+2.5,3.2,release=.5,seat=-.2,space=.95)
    line(p,24,(0,57,62,69),3.95,-38.5,'oo','p',4)
    line(p,28,(0,59,66,69),3.9,-35.5,'oo','mf',-4,'S')
    p.note('trombone',28,50,-37,3.6,space=.9,slope=-3)
    # The glass at its largest. The torus had this run in the middle of the month too.
    for k,n in enumerate((62,69,74,78,81,86,90,93)):
        p.note('harp',28+.25*k,n,-27.5-.35*k,2.6,release=.6,seat=.36-.06*k,space=1.)
        p.note('glock',28+.25*k,n if n > 80 else n+12,-45,1.4,release=.5,seat=.3-.08*k,space=1.1)


def cooler(p):
    """8, and on over the old bars. Plucked strings, a harp, and hardly a bow."""
    keys = chords['Em9']
    bows(p,32,keys,-33,slope=-2)
    # The violins let the high D sink to the A, so nobody hears them leave.
    p.note('violin',32,81,-30.5,3.95,release=.35,slur=True,glide=-5,slope=-2,space=.88)
    p.note('violin',36,78,-32.5,1.96,release=.4,slur=True,glide=-3,slope=-2,space=.88)
    for k in range(8):
        p.note('cello-sp',32+.5*k,(40,55,47,55)[k%4],-33.5-.25*k-(0 if k%2 == 0 else 2.5),.46,release=.1)
    for k in range(4):
        p.note('cello-sp',36+.5*k,(50,57)[k%2],-36-.4*k,.46,release=.1)
    for q,n,beats in ((32,81,4),(36,78,2)):
        p.note('violin-p',q,n,-32,beats*.98,release=.3,slur=q > 32,slope=-1,space=.95)
        p.note('viola-p',q,n-12,-35.5,beats*.98,release=.3,slur=q > 32,slope=-1,space=.95)
        p.note('harp',q,n,-28.5,3.4,release=.6,seat=.36,space=1.)
        p.note('piano',q,n-12,-32,3.4,release=.5,space=.9)
    for k in range(8):
        n = (40,55,62,66,59,66,62,55)[k]
        p.note('cello-pizz' if n < 62 else 'violin-pizz',32+.5*k,n,-32-(0 if k%4 == 0 else 1.6),.6,release=.15,seat=(-.3,.25,-.1,.35)[k%4],space=.75)
    # Five pins, five plucked notes, and the cover falls on the last of them.
    for i,(t,n) in enumerate(zip(sights['pins'],(57,62,64,69,74))):
        p.note('cello-pizz' if n < 62 else 'violin-pizz',beat_of(t),n,-31.5+.5*i,.7,release=.2,seat=.2-.08*i,space=.8)
    p.note('cello-pizz',beat_of(sights['shut']),45,-29,.8,release=.25,space=.8)
    p.note('harp',beat_of(sights['shut']),57,-30.5,2,release=.6,seat=.36,space=.95)


def ride():
    p = Section(0,BARS)
    p.rng = np.random.default_rng(261230)
    for part_of in (arriving,climbing,cooler):
        part_of(p)
    return p.hall(level=.49)


# ---------------------------------------------------------------- the effects

def rails():
    """Late up to the cut. The rolling itself hands over in two seconds, nothing else is cut short."""
    s = late.Stage(late.at['metr'],late.cues['end']+late.CLEAR,'stage',.32)
    put_down = s.put
    zero = late.at['slowdown']
    def only(t, sound, db, pan=0., space=.48):
        if s.spot < zero:
            return
        if t < -1:                                  # the wheel bed and the wind
            u = t+np.arange(len(sound))/sr
            left = ramp(u,FROM+2.,FROM)
            put_down(t,sound*(left[:,None] if sound.ndim == 2 else left),db,pan,space)
        elif t < FROM-.08:
            put_down(t,sound,db,pan,space)
    s.put = only
    for scene in (late.street,late.turned,late.terminals,late.city,late.railway):
        scene(s)
    a = frames(zero+FROM-LEAD-s.first)
    m = slice(a-frames(4),a+frames(LEAD+RING))
    return (s.mix[m]+s.level*air(s.echo[m],s.room))[frames(4):]


def rolling(s):
    """The same wheel bed at the same speed, picked up where Late has it."""
    speeds = np.asarray(late.rail['speed'])
    lead = 1.5
    t = time(BACK+2.2+lead)-lead
    n = np.interp(t,np.arange(len(speeds))/120,speeds)
    old = np.interp(t,[-lead,-.02,6.4,8,9.6,11.6,12.6],[0,1,1,.75,.7,.25,0])
    until = t <= 12.6
    now = np.interp(t,[-lead,-.02,6.4,8.4,17.6,19.2],[0,1,1,.84,.84,1])
    comes = ramp(t,FROM,FROM+2)*np.sqrt(1-ramp(t,BACK,BACK+2)**2)
    here = t >= FROM-.3
    for (number,a,b,rate,edges,filters),slow,db,x in (((517390,3.48,24.87,1,(.001,.04),(62,6800)),(1.5,.42,.62),-13.5,0.),
                                                     ((69005,2.51,18.8,.916,(.11,.87),(64,340)),(.05,.5,.5),-18,-.1)):
        tape = cut(number,a,b,rate,edges,filters,True)
        where = slow[0]+np.cumsum(slow[1]+slow[2]*n)/sr
        # There and back again, should the recording be shorter than the ride.
        last = len(tape)/sr-1.
        where = np.where(where > last,2*last-where,where)
        sound = bend(tape,where)
        push = .12+.88*n**1.5
        # Late set its level by the peak of its own bed, so measure that here as well.
        peak = np.max(np.abs((sound*(push*old)[:,None])[until]))
        s.put(t[here][0],sound[here]*(push*now*comes)[here,None]/peak,db,x,.4 if x == 0 else .3)
    air_of = band(s.rng.normal(size=here.sum()),180,1500)
    s.put(t[here][0],unit(air_of*(1+.2*np.sin(2*np.pi*t[here]*.77)))*comes[here],-37,0.,.4)


def track():
    s = Place(BARS*bar,'stage',.32,2930)
    s.spot = -FROM
    rolling(s)
    # One joint to a beat, as before and after. Under the arch the stones answer.
    for k in range(-8,28):
        u = 8+.4*k
        strong = k%2 == 0
        near = np.exp(-((u-sights['under'])/.32)**2)
        db = -14.2+7*(1-PACE)-(0 if strong else 2.2)
        on(s,u,clack((5,9)[k%2],1.),db,-.04 if k%2 else .04,.4+1.1*near)
        on(s,u+.046/PACE,clack(k+20,.7),db-8.5,.1,.4+.8*near)
    # The lamps. The one at 4.8 is still Late's own.
    for i in range(1,10):
        u,w = 4.8+1.6*i,.16/PACE
        t = time(6*w)
        puff = band(s.rng.normal(size=len(t)),170,900+2600*PACE)*np.exp(-((t-3*w)/w)**2)
        s.put(u-3*w,unit(puff*fade(t,.01,.02)),-22-4*(1-PACE),np.linspace(.75,-.75,len(t)),.35)

    # The arcade in the snow. Its glass lights up first, then the two old arches.
    s.breath(sights['arcade'],1.5,700,5200,-30,0.,.6,.8)
    for i,(u,keys) in enumerate(zip(sights['lights'],((86,93),(74,81),(78,85)))):
        on(s,u,struck(part('switch',.02,.12,1.2-.1*i,(.0005,.03),(400,7000))),-24,(0,-.3,.3)[i],.7)
        for j,key in enumerate(keys):
            chime(s,u+.03+.07*j,key,-26-2*j,(0,-.3,.3)[i],1.3 if i == 0 else .9,.2)
    on(s,sights['lantern'],struck(part('spring',.103,.2,1.3,(.001,.03),(300,4000))),-25,.35,.5)
    # It grows towards us for four bars. Three pure tones that slowly come apart.
    t = time(6.6)
    swell = ramp(t,0,sights['largest']-11.2)**1.4*ramp(t,6.55,5.)
    glass = sum(np.sin(2*np.pi*hz(k)*(1+.0007*i)*t+i)*a for i,(k,a) in enumerate(((74,1),(81,.6),(86,.45),(90,.25))))
    s.put(11.2,unit(glass*(1+.12*np.sin(2*np.pi*3.1*t)))*swell,-33,.05,1.1)
    for i,key in enumerate((86,90,93,98)):
        chime(s,sights['largest']+.05*i,key,-24-1.5*i,-.2+.13*i,1.8,.2)
    # Under the arch: the air is pushed aside, and then it is behind us.
    s.breath(sights['under']-.55,1.,110,1500,-20,0.,.55,.7)
    s.breath(sights['under']-.1,.7,900,6000,-29,0.,.2,.8)

    # The gate. A small light leaves the cab, gets to the lock, and tries.
    t = time(1.3)
    f = hz(86)*2**(ramp(t,0,1.2)*5/12)
    s.put(sights['leaves'],unit(np.sin(2*np.pi*np.cumsum(f)/sr)*fade(t,.05,.35)),-33,np.linspace(0,.12,len(t)),1.)
    for i,u in enumerate(sights['tries']):
        on(s,u,struck(part('switch',.02,.12,1.75+.12*i,(.0005,.03),(900,12000))),-22,.1,.8)
        chime(s,u,91+3*i,-29,.1,.4,.3)
    for i,u in enumerate(sights['pins']):
        on(s,u,struck(part('metal',.13,.3,1.45+.09*i,(.0005,.07),(500,7000))),-23+.8*i,.1-.03*i,.6)
    on(s,sights['shut'],struck(part('shut',.9,1.2,.95,(.001,.2),(70,2600))),-13.5,.08,.7)
    on(s,sights['shut'],struck(part('catch',.063,.211,.9,(.001,.09),(150,6400))),-15,.08,.6)
    # The light is thrown off to the left, falls and goes out in the air.
    t = time(.95)
    f = hz(79)*2**(-ramp(t,.02,.42)*14/12)
    s.put(sights['shut']+.03,unit(np.sin(2*np.pi*np.cumsum(f)/sr)*fade(t,.008,.6)),-36,np.interp(t,[0,.4],[.08,-.4]),.9)
    return s.sound()


def down():
    """And the band up to the cut."""
    p = Section(onward.FIRST,onward.LAST)
    p.until = 668                 # bar 4 of the train
    for play in (onward.handover,onward.breakout,onward.desk,onward.white,onward.terminals,onward.answers,onward.everybody,onward.train):
        play(p)
    x = onward.widen(p.hall(level=.49))
    a = frames((167-onward.FIRST+1)*bar)
    return x[a-frames(LEAD):a+frames(RING)]


prints = dict(Ride=ride, Track=track, Down=down, Rails=rails)

if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('takes',nargs='*')
    parser.add_argument('--print',type=Path,default=studio,dest='folder')
    args = parser.parse_args()
    args.folder.mkdir(parents=True,exist_ok=True)
    for name in args.takes or prints:
        print_take(name,prints[name](),args.folder)
        load.cache_clear()
