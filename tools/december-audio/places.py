# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""December foley follows object contact, projection speed and the orchestral pitch."""
from functools import lru_cache
import json
import subprocess
import sys

import numpy as np
from scipy.interpolate import PchipInterpolator

from studio import print_take, root, sr, beat, frames, read
from pulse import band, bus, curve, fade, hz, put, ramp, time, unit
from pit import gain, player
from acoustics import air, bend, cut, tape

cues = json.loads(subprocess.check_output([
    'node','--experimental-strip-types','tools/december-audio/cues.mjs'
],cwd=root))
at = cues['at']
assert cues['beat']==beat and at['astra']==65.6 and at['scanner']==123.2


@lru_cache(maxsize=30)
def recording(name):
    matches = list((root/'art').glob(f'*/foley/{name}.flac'))
    assert len(matches)==1, name
    return read(matches[0])


def part(name, start=0, end=None, rate=1., edges=(.002,.038), eq=(100,14600)):
    a = recording(name)[frames(start):frames(end) if end else None]
    a = tape(band(a,*eq), rate)
    return unit(a*fade(time(len(a)/sr),*edges))


def sampled(samples, t):
    return PchipInterpolator(np.arange(len(samples))/cues['hz'],samples)(t)


def resonance(key, length, rise=.003, modes=(1,2.008,3.021,5.13), hardness=.28):
    # Pair the fundamental with the near degenerate mode on the other side
    # of the rim. The higher modes carry the contact and die off first.
    t = time(length)
    sound = np.zeros_like(t)
    for i,m in enumerate(modes):
        phase = t*2*np.pi*hz(key)*m
        dry = np.sin(phase)+.59*np.sin(phase*1.00213+1.25)
        sound += hardness**(.64*i)*dry*np.exp(-t*(4.65+1.66*i)/length)
    return unit(sound*fade(t,rise,.11*length))


def soundboard(key,length,name='harp',v=1):
    pre,wave = player(name,key,length,.117,False,v,0,0)
    return pre,unit(wave)


class Stage:
    def __init__(self, first, stop, room, level):
        self.first,self.stop,self.room,self.level = first,stop,room,level
        self.mix = bus(stop-first)
        self.echo = np.zeros_like(self.mix)
        self.rng = np.random.default_rng(261201+round(first*100))
        self.spot = first
        self.events = []

    def cue(self, name):
        self.spot = at[name]

    def put(self, t, sound, db, pan=.0, space=.48):
        start = self.spot+t-self.first
        level = gain(db)
        self.events.append(self.spot+t)
        put(self.mix,start,sound,level,pan)
        put(self.echo,start,sound,space*level,.54*pan)

    def hit(self, t, key, db, pan=0., duration=.41, name='harp', space=.59):
        pre,w = soundboard(key,duration,name,int(self.rng.integers(10)))
        self.put(t-pre,w,db,pan,space)

    def breath(self, t, length, low, high, db, pan=.0, peak=.54, space=.53):
        u = time(length)
        s = band(self.rng.normal(size=len(u)),low,high)
        ramping = fade(u,peak*length,(1-peak)*length)**1.8
        self.put(t,unit(s*ramping),db,pan,space)

    def finish(self, name):
        x = self.mix+self.level*air(self.echo,self.room)
        # The ends include decay room. The print is silent outside its stage.
        x *= fade(time(len(x)/sr),.005,.14)[:,None]
        assert min(self.events)>=self.first-.1 and max(self.events)<self.stop
        print_take(name, x)


def arm(s, name, start, length, pitch, db):
    t = time(length)
    poses = [row[name] for row in cues['travel']]
    x,y = [sampled([p[k] for p in poses],start+t) for k in ('x','y')]
    power = np.minimum(np.hypot(np.gradient(x),np.gradient(y))*sr/1080,1.35)
    # A real reduction gear with a small amount of cabinet vibration.
    # Alternate passes through its steady part without reversing a transient.
    position = np.cumsum(pitch*(.38+.38*power))/sr
    source = part('reach',.047,.572,eq=(325,7804))
    gear = bend(source,.033+.425*(1-np.abs((position/.425)%2-1)))
    wind = band(s.rng.normal(size=len(t)),112*pitch,665*pitch)
    noise = band(s.rng.normal(size=len(t)),420*pitch,2438*pitch)
    motor = .65*gear+wind+.53*noise
    s.put(start,unit(motor*power**.7*fade(t,.05,.1)),db,.13+x*.00076)


def bench(s):
    s.cue('memory')
    s.put(.07,part('drawer',0,.91,1.08),-13,.13)
    # Speed drives both arms. The one that puts the block away is an older,
    # lower machine. The one that comes to find it runs lighter.
    arm(s,'store',.42,.68,.86,-22)
    s.put(1.045,part('wrist',.04,.38,1.14,eq=(212,5035)),-21,.2)
    s.put(1.283,part('switch',.02,.14,.81,eq=(130,6300)),-13,.22)
    arm(s,'store',1.5,1.12,.86,-21)
    s.put(1.38,part('shut',.16,1.26,.87),-13,.12)
    s.hit(2.21,47,-17,.12,.2,'cello-pizz')
    arm(s,'seek',2.4,.88,1.13,-21)
    # Its wrist lights up on the answer before it moves across.
    for j,key in enumerate((74,78)):
        s.hit(3.09+.1*j,key,-20,.05,.42,'felt',.8)
    arm(s,'seek',3.2,.7,1.13,-20)
    s.put(3.9,part('switch',.02,.14,.93,eq=(130,6300)),-14,.12)
    s.hit(4.02,50,-13,.12,.16,'cello-pizz')
    s.put(4.02,part('drawer',0,.91,1.22),-12,.12)
    s.put(4.71,part('wrist',.02,.35,.97,eq=(255,4591)),-22,.12)
    arm(s,'seek',4.92,.66,1.13,-23)
    s.breath(5.2,1.42,78,2080,-18,.4,.68)

    s.cue('orbit')
    # Six banks make a two-octave fan. Pan with the metal returning
    # from the two ends of the bus, leaving a little room in the middle.
    for j,(u,key) in enumerate(zip(cues['satellite'],[50,57,62,66,69,74])):
        x = .13+(-.21,-.16,-.1,.12,.17,.24)[j]
        tick = part('tiles',.327,.494,.72+.108*j,eq=(256,5901))
        s.put(u-.046/(.72+.108*j),tick,-17,x)
        s.hit(u,key,-17.8+j*.38,x,.425,'harp',.88)
    for j in range(3):
        s.put(2.74+j*.28,part('metal',.133,.989,.721+.09*j),-26,.28*j-.1)
        s.put(4.08+j*.31,part('catch',.006,.106,.83+.124*j,eq=(200,4900)),-18,.24*j)
    for j in range(3):
        s.put(4.68+j*.37,resonance([78,81,86][j],1.12,.038,hardness=.13),
              -24-1.84*j,.02+.18*j,1.08)
    s.breath(4.59,1.98,82,960,-20,.25,.25)

    s.cue('hearing')
    s.put(.097,part('switch',rate=.72,eq=(111,5770)),-16,.31)
    s.put(.137,part('office',.47,8.35,.897,edges=(.6,.96),eq=(129,6910)),-24,.13,.79)
    s.put(2.83,part('leaf',.04,1.14,1.051),-12,.23)
    s.put(3.75,part('stack',.766,1.054,.87),-14,.08)
    s.hit(4.16,57,-20,.1,.39,'felt')
    s.breath(4.17,1.65,316,4070,-25,.08,.4,.3)
    s.put(7.25,part('file',.01,.94,.749),-13,.31)
    s.put(8.16,part('card',.796,1.34,1.23),-19,-.05)
    s.cue('clay')
    for i in (0,1):
        s.hit(1.23+i*.8,69+5*i,-16,i*.44-.09,.61,'harp')
        s.put(1.39+i*.8,part('press',.039,.22,.72+.35*i),-19,i*.44-.09)
    t = time(1.83)
    w = part('graphite',.531,2.501,edges=(.07,.06))
    pan = -.12+.62*ramp(t,0,1.83)
    s.put(2.52,w[:len(t)]*fade(t,.08,.12),-16,pan,.21)
    s.put(4.321,part('press',.297,.512,1.06),-17,.42)

def technology(s):
    s.cue('grids')
    bodies = [part('tiles',p-.019,p+.044,1.05+.12*i,(.001,.022),(200,7110))
              for i,p in enumerate([.23,.376,.55,.78,1.12])]
    for i,u in enumerate(cues['vanes']):
        x = (i%10)*.055-.08
        s.put(u-.016,bodies[(3*i+i//7)%5],-24-s.rng.uniform(.8,5),x)
        if (i+1)%10==0 or i in (23,90):
            s.hit(u,[59,62,66,67,71,74,71,69,74,78,81][i//10+(1 if i>=23 else 0)],
                  -20,.31,.246,'bars')
    s.cue('qwen')
    for j,key in enumerate((67,71)):
        s.hit(.32+.69*j,55,-19,-.09,.16,'cello-pizz')
        t = time(1.24)
        # The same starting note, then two runs across the physical marks.
        for i in range(1,9):
            k = [55,59,62,66,67,71,74,79][i-1]
            u = .31+.69*j+1.18*np.interp(i/(8.8 if j else 9.1),
                                            ramp(t,0,1.18),t/1.18)
            s.hit(u,k,-28.1,.061*i-.13,.165,'harp')
        s.put(1.49+.69*j,resonance(key+12,.67,.016,hardness=.19),-25,.37)
    t = time(7.72)
    u = ramp(t,0,2.15)
    phase = np.cumsum(41+91*u)*2*np.pi/sr
    body = band(s.rng.normal(size=len(t)),79,658)+.051*np.sin(phase)*(1+.17*np.sin(phase*.155))
    hiss = band(s.rng.normal(size=len(t)),870,2945)
    s.put(3.49,unit((body+.37*hiss)*fade(t,1.98,1.57)),-21,.47,.245)
    s.put(4.75,part('needle',.015,.35,1.3,eq=(583,8061)),-25,.3)
    s.cue('edit')
    m = cues['layers']
    s.put(m['select']-.03,part('switch',.034,.13,1.37,eq=(243,7095)),-18,.24)
    s.hit(m['select'],71,-18,.24,.36,'harp')
    # Four sheets leave the screen, each a little nearer than the last.
    for i,key in enumerate((59,66,71,74)):
        u = m['lift']+.1+.17*i
        s.put(u,part('leaf',.191,.75,.86+.11*i,(.07,.13),(230,8800)),-15,.36-.13*i)
        s.hit(u+.1,key,-19,.36-.13*i,.7,'harp',.9)
    s.breath(m['lift'],1.15,240,3900,-22,.2,.6)
    # A drop of blue lands on the scarf and the color runs through the silk.
    s.put(m['paint']+.4,part('drops',.02,.3,1.21,(.002,.12),(300,7000)),-17,.16)
    s.hit(m['paint']+.42,78,-18,.16,.9,'harp',1.1)
    s.put(m['paint']+.45,part('twill',.4,1.42,1.3,(.1,.15)),-17,.2)
    for i in range(6):
        k = m['type']+.62*(i+.3)/6
        s.put(k,part('tiles',.36,.44,1.32+.09*(i%3),(.001,.03),(380,8200)),-19,-.02+.035*i)
    s.breath(m['clear']-.05,.95,900,7600,-20,.3,.4,.9)
    s.hit(m['clear']+.24,83,-20,.3,.9,'harp',1.2)
    s.put(m['join']+.5,part('stack',.766,1.054,.93),-14,.2)
    s.hit(m['join']+.68,62,-18,.2,.55,'cello-pizz',.7)
    s.cue('planet')
    for i,x in enumerate(cues['survey']):
        pan = -.18+i*.31
        s.hit(x,[67,69,74][i],-16,pan,1.11,'violin-pizz',1.03)
        s.put(x,resonance([79,81,86][i],1.61,.041,hardness=.145),-28,pan,1.3)
    s.breath(4.86,1.8,131,1160,-22,.3,.71,.83)
    s.cue('waymo')
    # The road noise stays recognisable even under the music. Stop at the
    # light before the first audible pencil movement in the short.
    tire = part('ev',2.38,10.904,1.37,(.65,.58),(100,8300))
    t = time(len(tire)/sr)
    s.put(.01,tire,-15,.09+.51*ramp(t,4.76,6.17),.43)
    for j in range(5):
        s.hit(.96+.711*j,[52,59,66,69,74][j],-26,.24-(j%2)*.28,.21,'felt')
    s.breath(5.37,.96,428,4913,-23,.39,.66)


def library(s):
    s.cue('scanner')
    # The first 1.6 seconds of projector noise are already in Concert.wav.
    # Follow the dancer and speed up only when the film itself moves again.
    reel = cut(412145,17.18,22.71,filters=(92,11310),stereo=True)
    t = time(3.58)
    rate = np.maximum(0,sampled(cues['scan'],3.2+t))
    # At low speed the individual pawls are distinct. Re-time the
    # engagement of each stroke without pitching the whole mechanism down.
    holes = np.cumsum(rate)*8/sr
    wheel = np.zeros((len(t),2))
    for i in range(1,int(holes[-1])+1):
        pos = np.searchsorted(holes,i)
        start = frames((i+2)/24+.002)
        attack = reel[start:start+frames(.04)]*fade(time(.04),.003,.011)[:,None]
        put(wheel,t[pos]-.011,attack,1.05)
    body = bend(reel,.014+np.cumsum(.78+.12*rate)/sr)
    wave = .91*wheel+.62*band(body,85,890)

    s.put(3.2,unit(wave)*(fade(t,.066,.49)*ramp(rate,.1,1))[:,None],-16.2,.17)
    s.put(1.39,part('dial',.3,.53,1.02),-17,.04)
    s.put(2.045,part('catch',.012,.177,.97),-15,.13)
    s.breath(2.146,1.04,887,4820,-22,.22,.43)
    s.hit(3.06,69,-21,.35,.51,'felt')

    s.cue('constants')
    for j,(u,keys) in enumerate(zip([.03,.27,1.37],[(50,54,57,62),(57,62,64,69),(62,67,71,74)])):
        s.put(u,part('ribbon',.066,1.065,.97+.072*j,(.039,.12),(231,6113)),-20,.24)
        for k,key in enumerate(keys):
            s.hit(u+.19+.194*k,key,-23+.8*k,.1+(-1)**j*(k-1)*.145,.51,'harp')
    s.hit(3.19,62,-17,.19,.65,'felt')
    s.put(3.13,part('stack',.772,1.005,.76),-18,.14)

    s.cue('jalapeno')
    s.breath(.11,.98,97,1401,-20,.085,.61)
    s.put(1.076,part('bolts',.085,.362,1.07),-17,.13)
    keys = [47,54,59,62,66,69,71,74,78,79,81,83,86,90,91,93,95]
    for j,(u,key) in enumerate(zip(cues['chips'],keys)):
        pan = -.21+.046*j
        s.put(u,resonance(key,.59,.007,hardness=.37-.013*j),-24-.19*j,pan,.75)
        if j%4==0:
            s.hit(u,key if key<82 else key-12,-21,pan,.42,'violin-pizz')
    # For Lyria, the performance itself is foreground. Gear noise is
    # confined to the start, the lever throw and the pull away.
    s.cue('lyria')
    s.put(.02,part('days',.155,.73,1.35,eq=(283,3647)),-23,.34)
    # The lever goes over twice. Each throw answers in the next room.
    for i,u in enumerate(cues['flips']):
        s.put(u-.212,part('dial',.26,.66,.915+.12*i,eq=(177,4510)),-20,.2)
        s.put(u-.06,part('spring',.103,.287,1.27+.1*i,eq=(90,1638)),-25,.04)
    s.put(cues['flips'][1]-.02,part('switch',.02,.14,.74,eq=(110,6400)),-14,.12,.7)
    s.breath(cues['flips'][1]-.62,.66,420,9400,-23,.1,.93,.8)
    s.breath(8.95,.9,75,1045,-22,.29,.7)

    s.cue('agents')
    # The towers ring in the harmony of the tune, which comes home at 3.2.
    chords = ((1.6,(57,61,64,69,73,76,79,81,85,88)),(2.4,(59,62,64,67,71,74,79,83,86,88)),
              (3.2,(57,64,69,69,76,76,81,81,88,88)),(np.inf,(62,66,69,71,74,78,81,83,86,90)))
    for i,(start,x,main) in enumerate(sorted(cues['windows'])):
        pan = np.clip(x/1390+.1,-.78,.83)
        key = next(keys for until,keys in chords if start < until-.06)[(i*3+1)%10]
        # Lower positions appear first. Each tower answers as its lamps
        # switch on. The grain of a full window bank is a bowed overtone.
        if main:
            s.hit(start,57,-17,.22,.42,'harp')
        s.put(start,resonance(key,.87,.034,hardness=.27),-29 if not main else -20,pan,1.21)
        for k in range(3):
            s.put(start+.56+.39*k,resonance(key+12,.59,.041,hardness=.131),
                  -42-k,pan,.95)

    # Each light sets a bell going on the roof where it comes down.
    for i,(u,x) in enumerate(cues['landings']):
        if u > 6.3:
            continue
        s.hit(u,[81,78,86,83,90,85][i%6],-23+.25*i,np.clip(x/900+.1,-.6,.7),.5,'harp',1.2)

def cup_and_letter(s):
    from room import rim,pencil
    s.cue('espresso')
    # Separate the motor rumble from the crema landing. The gripper changes
    # the grind between the two shots, while the tray swaps to the other cup.
    for i,(a,b) in enumerate(cues['pulls']):
        rate = [.967,.875][i]
        pump = part('espresso',3.02-i*1.55,3.02-i*1.55+(b-a+.23)*rate,rate,
                    (.087,.085),(68,523))
        s.put(a-.157,pump,-24,.08,.36)
        drop = part('espresso',8.33+i*.38,8.33+i*.38+(b-a+.22)*rate,rate,
                    (.045,.096),(385,10750))
        s.put(a+.021,drop,-15,.144,.31)
        s.put(b-.12,part('pipette',.855+i*.51,1.29+i*.51,.93+i*.102),-22,.166)
    # The timer calls the first shot short and the second one good.
    first,second = [b for _,b in cues['pulls']]
    for j,key in enumerate((62,58)):
        s.hit(first+.05+.13*j,key,-17,.2,.3,'felt',.5)
    s.put(2.1,part('reach',rate=1.02,eq=(229,5408)),-18,.42)
    s.put(2.86,part('wrist',.02,.35,1.1,eq=(255,4591)),-20,.36)
    s.put(3.02,part('dial',.63,1.378,1.18,(.01,.066)),-14,.36)
    s.put(3.2,part('espresso',.32,.798,.94,(.066,.082),(195,3870)),-18,.36)
    s.put(3.72,part('switch',.02,.14,.93,eq=(130,6300)),-15,.36)
    s.put(3.9,rim(0,74),-18,.14)
    s.put(3.94,part('wrist',rate=.846,eq=(220,5800)),-23,.4)
    for j,key in enumerate((69,74,78)):
        s.hit(second+.05+.1*j,key,-17,.2,.8,'harp',.9)
    s.breath(6.95,1.3,96,1240,-21,.12,.75,.8)
    s.cue('grants')
    s.put(.1,rim(3,79),-20,.04,.9)
    s.breath(-.05,1.5,180,3100,-20,.1,.28,1.)
    # Each search runs up the line it draws and rings when it has the shape.
    scales = [(62,64,66,69,71,74,76,78),(59,62,64,66,69,71,74,81),(55,59,62,66,69,74,78,83)]
    for i,(a,b) in enumerate(cues['drawn']):
        for j,key in enumerate(scales[i]):
            u = a+(b-a)*(j+.4)/8
            s.hit(u,key,-24+.45*j,-.16+.07*j,.3,'harp',.9)
        s.put(b,resonance(scales[i][-1],1.3,.012,hardness=.3),-19,.1+.05*i,1.2)
        s.hit(b,scales[i][0],-18,.1,.8,'violin-pizz',.9)
    for i,u in enumerate(cues['questions']):
        pos = -.16+i*.22
        paper = part('card',.042+.114*i,.593+.114*i,1.+.05*i,(.13,.061),(334,8320))
        s.put(u-.5,paper,-19,pos)
        s.put(u,part('stack',.766,1.02,1.02+.09*i),-14,pos)
        s.hit(u,[50,57,62][i],-19,pos,.35,'cello-pizz')
    # Hundreds more fall in behind them.
    for i in range(22):
        s.put(5.56+i*.068,part('sheet',.2,.36,1.3+.05*(i%5),(.01,.05),(600,9500)),
              -28+s.rng.random()*3,-.25+.6*((i*7)%22)/22,.4)
    u = cues['drop']
    s.put(u-.95,part('pipette',.855,1.29,1.05),-22,.4)
    s.put(u,part('drops',.02,.4,.92,(.002,.15),(240,8000)),-15,.38,.8)
    s.hit(u+.02,81,-17,.38,1.2,'harp',1.2)
    s.put(u+.04,rim(2,86),-23,.38,1.2)
    s.breath(8.2,1.33,226,2153,-22,.27,.58)
    s.cue('oversight')
    job = cues['job']
    # A clean electronic sweep. The pictures land on wood, off the clock.
    a,b = job['scan']
    s.breath(a-.04,b-a+.14,900,5200,-25,.2,.5,.4)
    for j,u in enumerate(cues['dropped']):
        s.put(u,part('tiles',.36,.44,1.5,(.001,.03),(700,9000)),-23,-.05+.07*j)
        s.put(u+.72,part('card',.796,1.02,.92+.06*(j%3),(.004,.08),(140,5200)),-17-.4*j,-.12+.09*j,.6)
    for j,key in enumerate((74,81)):
        s.hit(job['done']+.09*j,key,-17,.3,.5,'felt',.6)
    s.put(job['form']+.05,part('leaf',.04,1.0,1.12),-14,.22)
    # The pencil taps beside three answers before it checks the last box.
    for j,u in enumerate((3.,3.32,3.62)):
        s.put(u,part('press',.618,.74,1.5+.1*j,(.002,.05)),-20,.1)
    s.put(job['mark'],pencil(4,1.2),-13,.1)
    s.hit(job['mark']+.3,58,-18,.1,.4,'cello-pizz')
    s.put(4.24,part('fibre',rate=1.32,edges=(.054,.16)),-19,.1)
    for i,u in enumerate(cues['answers']):
        if i%3:
            continue
        key = [54,59,62,66,69][i//20]
        s.put(u,resonance(key,.36,.013,hardness=.51),-31-s.rng.random()*4,
              (i%10)*.06-.1,.38)
    s.hit(5.6,55,-17,.31,.5,'felt')
    s.hit(6.45,62,-17,.31,.4,'felt')
    s.put(8.86,part('fibre',rate=.932,edges=(.054,.16)),-18,.1)
    s.cue('resignation')
    s.put(.321,part('ribbon',1.203,2.681,1.446,(.22,.093),(250,5500)),-19,.22)
    s.put(1.15,part('press',.618,.871,.795),-14,.22)
    # The shoe strikes get softer and move left under the departing shadow.
    for j,pos in enumerate([.49,1.71,3.05,3.57,4.66]):
        s.put(1.242+j*.566,part('steps',pos-.11,pos+.367,.939+.037*(j%2),(.018,.082),
                                  (70,5100-540*j)), -14-2.13*j,.36-.173*j,.58+.275*j)


def passage(s):
    from room import rim
    s.cue('bsd')
    # The rational points ring as they light. Odd and even multiples sit on
    # opposite rings, so they answer from opposite sides.
    scale = [62,64,66,69,71,74,76,78,81,83,86,88,90,93]
    for n,u in enumerate(cues['points']):
        side = -.05+(.3 if n%2 else -.3)
        if n < 6:
            s.hit(u,[62,69,66,74,71,78][n],-15.5,side,1.1,'harp',1.2)
            s.put(u,resonance([74,81,78,86,83,90][n],1.2,.01,hardness=.3),-24,side,1.3)
        else:
            s.put(u,resonance(scale[(n*5)%14],.7,.006,hardness=.33),-27+.07*(n-6),side,1.1)
    for j in range(9):
        s.put(.7+j*.47,part('sheet',.184,.81,1.03+.05*(j%4),(.047,.087)),-25+.6*j,.27)
    s.put(4.95,part('book',2.084,2.562,.796),-12,.173,.68)
    # The arcade rises through the desk on a stone-heavy low bow.
    a,b = cues['rise']
    s.breath(a-.1,b-a+.35,46,420,-13,.16,.72,.8)
    s.put(a,part('drawer',.113,1.017,.62,edges=(.1,.2),eq=(60,2200)),-17,.16,.7)
    s.put(b,part('shut',.9,1.3,.7,(.004,.2),(50,1800)),-13,.16,.8)
    for i,(u,k) in enumerate(zip(cues['arches'],[62,69,76])):
        s.hit(u,k,-15+1.2*i,.02+.09*i,1.3,'piano',1.14)
        s.hit(u,k-12,-17+i,.02+.09*i,1.1,'harp',1.14)
        s.put(u,rim(i,k+12),-22+1.5*i,.02+.09*i,1.23)
    s.breath(cues['arches'][2]-.75,.8,900,8800,-20,.2,.92,1.)
    s.put(8.8,part('press',.297,.512,.86),-14,.2)
    s.breath(11.7,1.4,160,2600,-23,.2,.6)
    s.cue('wedding')
    # Eight small pairs of hands at work, then the test comes back failed.
    for j,u in enumerate((.09,.21,.31,.44,.83,.97,1.08)):
        s.put(u,part('tiles',.36,.44,1.35+.13*(j%3),(.001,.03),(420,8200)),
              -27-j%2,-.02+.05*(j%4),.3)
    s.put(.57,part('switch',.02,.14,.68,eq=(110,5200)),-13,.06)
    for u,key in ((.6,58),(.77,54)):
        s.hit(u,key,-14,.06,.3,'cello-pizz',.8)
    # They set their tools down and go. Each footfall is a landing in the
    # picture, panned with whoever makes it.
    for u,rate in ((1.2,1.61),(1.35,1.88)):
        s.put(u,part('metal',.1,.55,rate,(.002,.2),(500,9000)),-25,.02)
    for j,(u,x) in enumerate(cues['feet']):
        pos = (.49,1.71,3.05,3.57,4.66)[j%5]
        s.put(u-.031,part('steps',pos-.05,pos+.12,1.52+.09*(j%4),(.012,.05),
                          (170,6800)),-24+s.rng.random()*3,.25+x*.0009,.5)
    for u,key in zip(cues['dressed'],(79,83,86,88,91,95,98,103)):
        s.put(u-.02,resonance(key,.5,.012,hardness=.33),-27,.1+.06*(key%5),1.1)
    s.breath(2.98,.76,2100,9800,-27,.35,.4,.8)
    s.put(3.22,part('coin',.005,.203,.92),-18,.3)
    for j,k in enumerate((55,62,67,71,79)):
        s.hit(3.27+.021*j,k,-19+.62*j,.142+.093*j,1.23,'harp',1.18)
    # Shutter, flash, then the print slides down onto the desk.
    u = cues['flash']
    s.put(u-.025,part('catch',.01,.2,1.52,eq=(240,9800)),-13,.18,.3)
    s.put(u+.07,part('switch',.02,.14,1.31,eq=(260,9000)),-17,.18,.3)
    s.put(u+.13,part('leaf',.191,.903,.92,(.11,.117),(250,8210)),-15,.23)
    s.put(4.52,part('stack',.018,.41,.78),-17,.2)
    s.cue('claude')
    starts = [.209,3.284,4.817,6.672]
    for j,(u,x) in enumerate(zip(cues['creases'],starts)):
        r = .92+.048*j
        cutpoint = min(.377,x-.01)
        s.put(u-cutpoint/r,part('crease',x-cutpoint,x+.338,r,(.052,.109),(170,10380)),
              -15 if j!=3 else -20,.26*(-1)**j)
    s.put(2.568,part('flap',rate=.746,edges=(.036,.156)),-22,.02)
    t = time(1.646)
    up = curve(t,[(0,-.41),(.86,-.126),(1.4,.694),(1.646,.9)])
    s.put(3.45,cut(449990,.514,2.16,edges=(.45,.28),filters=(64,3765)), -15,up)
    s.put(3.91,part('air',rate=.834,edges=(.07,.203)),-16,.53)


def flight(s):
    s.cue('pretraining')
    # Braking on the upper track, but the lower service keeps its speed.
    t = time(13.194)
    far = cut(69005,2.51,18.8,.916,(.11,.87),(42,302),True)
    s.put(-.08,far[:len(t)]*fade(t,.23,.82)[:,None],-22,-.165)
    loco = cut(517390,3.48,24.87,filters=(62,6800),stereo=True)
    power = curve(t,[(0,.74),(1.07,1),(cues['halted'],.18),(4.73,.41),
                     (6.95,.18),(10.129,.14),(11.76,.37),(12.85,1),(13.194,1)])
    rate = .31+.685*power
    path = bend(loco,2+np.cumsum(rate)/sr)
    s.put(-.116,unit(path)*(fade(t,.36,.563)*power)[:,None],-12,
          -.26+.52*ramp(t,0,2.73)+.28*ramp(t,11.83,13.194))
    # The first gate stays down. Only the second gate comes free.
    for i,u in enumerate((cues['down'],cues['up'])):
        s.put(u-.516,part('bolts',.29,.892,1.04+i*.15),-19,.423)
        s.put(u-.072,part('catch',.063,.211,1.19-i*.16),-14,.427)
        s.put(u-.027,part('metal',.068,.453,.873+i*.206,eq=(85,2132)),-21,.374,.87)
    s.put(1.629,cut(125211,46.506,47.215,.443,(.15,.32),(744,9130)),-17,.33)
    s.put(11.74,cut(125211,46.058,47.007,1.075,(.079,.24),(706,7900)),-15,.32)
    for j,u in enumerate(cues['days']):
        # A mechanical day index over a single held upper A.
        v = [.233,.376,.551,.778,1.118][(3*j)%5]
        s.put(u-.019,part('tiles',v-.021,v+.059,.76+.036*(j%5),
                          (.001,.026),(120,4815)), -27+.234*j,.03+.019*j,.32)
    s.hit(6.789,69,-23,.224,4.3,'violin-p',1.04)
    s.cue('voyager')
    s.put(.23,part('drawer',.113,1.017,.78,edges=(.034,.168),eq=(86,2928)),-15,.07)
    s.put(1.359,part('card',.81,1.324,1.082),-17,.22)
    s.breath(1.557,1.34,661,6114,-22,.28,.43)
    s.put(3.432,part('shut',.076,1.283,1.134),-15,.13)
    s.put(3.87,part('spring',.124,.84,.817,edges=(.053,.23),eq=(107,1715)),-22,.18)
    for i in range(2):
        t = time(5.49)
        # Each perforation corresponds to a pull of the intermittent.
        f = sampled(cues['film'][i],t+4.12)
        rate = (f-f[0])*6/24
        roll = cut(412145,25+i*11,35+i*11,filters=(182,7334),stereo=True)
        motor = bend(roll,.014+rate)
        s.put(4.12,unit(motor)*fade(t,.75,.76)[:,None],-18-.93*i,(-.22,.47)[i])
    u = cues['pickup']
    s.hit(u,81,-19,.36,1.61,'harp',1.24)
    s.breath(u+.06,1.56,208,7855,-19,.32,.84,.8)
    s.cue('cosmos')
    for i,k in enumerate((50,57,62,69,74,78,81,86)):
        s.hit(.023+.014*i,k,-21-i*.89,i*.085-.225,1.56,'harp',1.256)
    s.put(.094,cut(449990,.286,2.67,.523,(.375,1.26),(37,417),True),-16,-.11,.69)
    for i,(u,n) in enumerate([(2.09,71),(3.08,74),(3.84,78),(4.65,81),(5.376,86),(5.94,88)]):
        pan = np.linspace(-.5,.74,frames(.916))*(-1)**i
        shimmer = band(s.rng.normal(size=len(pan)),hz(n)*.935,hz(n)*1.069)
        s.put(u,unit(shimmer*fade(time(.916),.352,.564)),-25+.39*i,pan,1.1)

def render(name):
    if name=='Workshop':
        scene=Stage(0,at['astra'],'studio',.36)
        bench(scene)
        technology(scene)
    elif name=='Office':
        scene=Stage(at['scanner'],at['bsd']+.3,'stage',.315)
        library(scene)
        cup_and_letter(scene)
    elif name=='Journey':
        scene=Stage(at['bsd'],at['metr']+2.2,'square',.337)
        passage(scene)
        flight(scene)
    else:
        raise ValueError(name)
    scene.finish(name)


if __name__=='__main__':
    for label in sys.argv[1:] or ['Workshop','Office','Journey']:
        render(label)
