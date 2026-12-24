# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Effects for December's last three stories: marbles on stone, five terminals, a train.

Every time comes from the pictures through last.mjs. The take runs on behind
the last picture until the train's last clack. --print another/folder leaves
the film's own take alone.
"""
import json
from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from scipy import ndimage

from studio import frames, print_take, read, root, sr, studio
from places import Stage, at, cues, part, resonance
from pulse import band, bus, curve, fade, hz, put, ramp, time, unit
from pit import gain
from acoustics import air, bend, cut

metr, five, rail = (cues[k] for k in ('metr','thousands','slowdown'))
CLEAR = 9.6                         # seconds behind the last picture, as in Next.wav
KEYS = (74,76,78,81,86)             # the five terminals of the first minute


def struck(x, share=.35):
    """A hit and how long after its start it is really heard."""
    e = ndimage.uniform_filter1d(np.abs(x if x.ndim == 1 else x.mean(axis=1)),24)
    return x, np.argmax(e > share*e.max())/sr


def on(s, t, hit, db, pan=0., space=.48):
    """The moment you hear it lies on t."""
    x,late = hit
    s.put(t-late,x,db,pan,space)


def sampled_at(v, t):
    return np.interp(t,np.arange(len(v))/120,v)


def side(x):
    return float(np.clip(x,-1,1))*.62


# ------------------------------------------------------------------ the street

def bead(i, size=1., bright=9500):
    """A glass marble meets stone. No two of them are the same size."""
    rate = size*(1.15+.09*(i*5%9))
    a = part('marble',.02,.2,rate,(.0004,.05),(320,bright))
    t = time(.12)
    f = 1900*rate*(1+.013*(i%7))
    ring = (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.71*t))*np.exp(-t/.011)
    stone = np.sin(2*np.pi*(300+14*(i%5))*t)*np.exp(-t/.009)
    x = np.zeros(max(len(a),len(t)))
    x[:len(a)] += a
    x[:len(t)] += .3*ring*min(1,(bright/9500)**2)+.42*stone
    return struck(unit(x))


def rolling(length, rate, low=140, high=3600):
    """A ball on a hard floor, for as long as it takes."""
    a = np.concatenate([part('roll',.05,2.2,1.,(.12,.12),(60,9000)),part('board',.95,2.9,1.,(.12,.12),(60,9000))])
    n = len(time(length))
    way = np.cumsum(np.full(n,rate) if np.ndim(rate) == 0 else rate)/sr
    span = len(a)/sr-.1
    x = bend(a,.03+span*(1-np.abs((way/span)%2-1)))
    return band(x,low,high)


def tick(i):
    """The pocket watch from November, an octave and a half lower. The watchman's clock."""
    u = (.687,1.087,1.486,2.284)[i%4]
    return struck(part('days',u-.02,u+.14,(.47,.4)[i%2],(.001,.12),(240,9000)))


def street(s):
    s.cue('metr')
    # The galaxies come down. Air falls past, and the night is quite near.
    t = time(1.9)
    fall = band(s.rng.normal(size=len(t)),900,6200)*ramp(t,.2,.0)+band(s.rng.normal(size=len(t)),160,1500)
    s.put(0,unit(fall*fade(t,.25,1.4)),-25,np.linspace(-.5,.25,len(t)),.9)
    halt = metr['halt']
    t = time(halt+.03)
    night = band(s.rng.normal(size=len(t)),70,420)*(1+.25*np.sin(2*np.pi*t*.31))
    s.put(0,unit(night*fade(t,1.2,.03)),-33,.0,.3)
    # The clock is far off in the street and close at the desk.
    for i in range(int(halt/.4)):
        u = .4*i
        near = ramp(u,4.8,6.2)
        on(s,u,tick(i),-28+11*near if u>1 else -31,.24*near+.1,.95-.6*near)
    # A hundred of them roll off, and each one is a small stone sound.
    a,b = metr['run'],metr['bar']
    n = halt-a
    t = time(n)
    crowd = np.interp(t+a,[a,a+.35,b,3.4,4.6,5.8,7.2,halt],[0,.45,.9,1,.75,.42,.12,.04])
    for j,(rate,pan) in enumerate(((1.7,-.42),(2.05,.05),(2.5,.4))):
        w = rolling(n,rate*(.5+.5*ramp(t,0,.9)),180+80*j,5200)
        s.put(a,unit(w*crowd*fade(t,.05,.02)),-14-j,pan*(1-.5*ramp(t,1,5)),.6)
    # Glass against glass, wherever two of them meet.
    loud = max(v for *_,v in metr['clicks'])
    for i,(u,x,v) in enumerate(metr['clicks']):
        far = ramp(u,3.4,6.8)
        on(s,u,bead(i,1.15-.1*far,6500-2500*far),-24+17*np.log10(max(v,.35)/loud)-7*far,side(x),.45+.5*far)
    # A lamp, an arm of iron.
    u = metr['lamp']
    on(s,u,struck(part('switch',.02,.14,.8,(.001,.05),(130,6300))),-13,.35,.55)
    s.put(u+.02,unit(band(np.sin(2*np.pi*120*time(b-u))+.4*s.rng.normal(size=len(time(b-u))),90,900)*fade(time(b-u),.02,.05)),-33,.35,.3)
    s.breath(b-.3,.34,150,2100,-20,.2,.9,.5)
    on(s,b,struck(part('metal',.055,1.3,.62,(.001,.6),(80,5200))),-13,.1,.8)
    on(s,b,struck(part('shut',.9,1.3,.7,(.002,.2),(50,1800))),-11,.1,.7)
    on(s,b+.09,struck(part('catch',.1,.3,.8,(.001,.09),(150,6500))),-18,.35,.6)
    # The first ones are over it before it is quite down.
    for i,(u,x,v) in enumerate(metr['leaps']):
        s.breath(u-.05,.16,500,3800,-33,side(x),.4,.3)
    # Fifteen of them don't get past it, and a few hit it twice.
    hard = max(v for *_,v in metr['stopped'])
    for i,(u,x,v) in enumerate(metr['stopped']):
        db = 14*np.log10(v/hard)
        on(s,u,bead(i,.8),-14+db,side(x),.55)
        on(s,u,struck(part('metal',.13,.5,1.35+.07*(i%6),(.0008,.25),(600,4600))),-23+db,side(x),.8)
    # The others hop up the steps. It is a crowd, not a rhythm.
    hard = max(e[2] for e in metr['stairs'])
    for i,(u,x,v,step) in enumerate(metr['stairs']):
        far = (step-1)/7
        on(s,u,bead(i+2,.92-.12*far,6000-2800*far),-19.5+15*np.log10(v/hard)-6*far-4.5*ramp(u,5.6,6.6),side(x),.45+.5*far)
    # Two take the way over his desk. Wood, and close.
    for i,d in enumerate(metr['desk']):
        u,v = d['in'],np.array(d['speed'])
        t = time(halt-u)
        roll = sampled_at(v,t)
        w = rolling(halt-u,.22+.62*roll,110,2600)
        s.put(u,unit(w*np.minimum(1,roll/1.6)**1.3*fade(t,.012,.03)),-14-i,np.linspace(.0,.3,len(t)),.22)
        on(s,u,bead(i,.62),-13-i,0.,.3)
        on(s,u+.004,struck(part('press',.618,.74,1.1+.1*i,(.001,.05))),-17-i,0.,.3)
    # The halt has no sound of its own. Everything else stops.


def turned(s):
    s.cue('metr')
    for i,(u,x) in enumerate(metr['white']):
        # A hundred small lamps change over. Every eighth one can be heard to ring.
        if i%3 == 0:
            on(s,u,struck(part('switch',.02,.1,1.9+.1*(i%5),(.0005,.03),(900,12000))),-31-4*s.rng.random(),side(x),.7)
        if i%8 == 0:
            key = (79,81,83,86,88,90,93,95)[(i//8)%8]
            s.put(u,resonance(key,1.5,.012,hardness=.2),-27.5,side(x),1.15)
    a,b = metr['rise'],metr['rise']+.9
    n = b-a+.35
    t = time(n)
    pitch = hz(81)*2**(ramp(t,0,b-a)*7/12)
    phase = 2*np.pi*np.cumsum(pitch)/sr
    glow = (np.sin(phase)+.35*np.sin(2.004*phase)+.1*np.sin(3.01*phase))*fade(t,.3,.3)
    s.put(a,unit(glow),-29,np.linspace(.05,.2,len(t)),1.2)
    s.breath(a,b-a+.3,900,6400,-30,.12,.8,.9)
    on(s,b,struck(part('switch',.02,.14,1.1,(.001,.05),(200,8000))),-19,.2,.7)
    s.put(b,resonance(88,1.4,.01,hardness=.25),-24,.2,1.2)


# --------------------------------------------------------------- the terminals

def glass(key, length, stop=None):
    """The felt-struck glass of the opening, see chime in tools/overture-score.py."""
    f = hz(key)
    t = time(length)
    x = np.zeros_like(t)
    for m,strength,decay in ((1,1,.47),(1.003,.26,.33),(2.012,.20,.26),(3.165,.093,.19),(4.46,.048,.075),(.5,.24,.16)):
        x += strength*np.sin(2*np.pi*f*m*t)*np.exp(-t/decay)
    x += .19*band(np.random.default_rng(key).normal(size=len(t)),460,2700)*np.exp(-t/.011)
    if stop:
        x *= ramp(t,stop+.03,stop)
    return unit(x*fade(t,.0035,.09))


KEYPRESS = (.066,.328,.983,1.688,1.925,2.254,2.671,3.678)


def press(i, rate=1.):
    u = KEYPRESS[i%len(KEYPRESS)]
    return struck(part('typing',u-.02,u+.075,rate,(.0008,.03),(140,9500)))


def terminals(s):
    s.cue('thousands')
    t = time(five['back']+1.2)
    room = part('office',.47,.47+len(t)/sr*.9,.9,(.5,.9),(90,6000))[:len(t)]
    s.put(0,room,-30,.1,.4)
    hand = five['touches']
    for i in range(5):
        u,x = hand[i][0],-.29+.145*i
        stop = five['stops'][i]
        # The key, the note, and what the terminal does with it until it stops.
        on(s,u,press(i),-13,x,.3)
        s.put(u,glass(KEYS[i],1.6,stop-u),-15.5+.4*i,x,.8)
        n = int((stop-u-.12)/.055)
        for k in range(n):
            v = u+.1+.055*k+.012*s.rng.random()
            on(s,v,struck(part('tiles',.36,.42,1.7+.08*(k%5),(.0005,.02),(900,9500))),-32-2*s.rng.random(),x,.25)
        on(s,stop,struck(part('switch',.02,.12,1.35,(.001,.04),(200,7000))),-24,x,.35)
        if i < 4:
            # The hand hurries over to the next one.
            v = hand[i+1][0]
            s.breath(max(u+.08,v-.3),min(.3,v-u-.1),500,4200,-31,x+.07,.7,.2)
    # Afterwards it is still there, and it can hardly be heard.
    for k,(u,_) in enumerate(hand[5:]):
        if u > 7.2:
            break
        on(s,u,press(k+2,1.05+.03*k),-22-2.6*k,.02,.4)


def city(s):
    s.cue('thousands')
    a,b = five['back'],at['slowdown']-at['thousands']
    # Through the glass, and the air of a whole city behind it.
    s.breath(a-.1,2,240,3600,-23.5,.0,.57,.9)
    # Every new part of the city brings its own lights. Each picks one of the
    # five notes, whenever it likes.
    for j,u in enumerate(five['answers']):
        n = (5,9,15,24,36,50)[min(j,5)]
        for i in range(n):
            v = u+(1.6+.35*j)*((i+s.rng.random())/n)
            if v > b-.5:
                continue
            key = KEYS[int(s.rng.integers(5))]+(0,12,-12,12)[i%4]
            x = (-1)**i*(.12+.13*j)*s.rng.random()
            s.put(v,resonance(key,.55+.35*s.rng.random(),.006,hardness=.3),-29.5-1.1*j-4*s.rng.random(),x,1.1)
            if i%3 == 0:
                on(s,v,struck(part('tiles',.36,.42,2.+.1*(i%4),(.0005,.02),(1200,11000))),-35-2*s.rng.random(),x,.7)
    # Three lights are white. Somebody wrote something.
    for i,u in enumerate(five['white']):
        s.put(u,glass(KEYS[(0,2,3)[i]]+12,1.6),-23,-.1+.1*i,1.1)
        on(s,u,press(i+1),-24,-.1+.1*i,.4)
        s.put(u+1.25,resonance(KEYS[(0,2,3)[i]]+12,1.1,.008,hardness=.35),-24.5,(.35,-.4,.2)[i],1.2)
    # Four waves over the whole city, and the last one takes us along.
    for i,u in enumerate(five['waves']):
        t = time(1.5)
        w = band(s.rng.normal(size=len(t)),210,1900+500*i)*np.exp(-((t-.55)/.34)**2)
        s.put(u-.55,unit(w*fade(t,.05,.2)),-20.5+.8*i,(-1)**i*np.linspace(-.7,.7,len(t)),.9)
    a = five['dive']
    t = time(b-a+.5)
    u = np.minimum(1.1,sampled_at(np.array(five['rush']),t))**.5
    rush = band(s.rng.normal(size=len(t)),120,900)*u**1.5+band(s.rng.normal(size=len(t)),800,7500)*u**3
    s.put(a,unit(rush*fade(t,.2,.45)),-14,.2*np.sin(3*t),.5)


# ------------------------------------------------------------------- the train

strikes = [9.110,9.260,9.410,9.600,9.710,9.845,10.295,10.41,10.565,10.705,10.855,10.99,11.14,11.385,11.51]


def clack(i, weight=1., tail=.2):
    """One wheel over one joint. Iron from the bridge, and the sleeper under it."""
    x = strikes[(7*i)%len(strikes)]
    iron = cut(69005,x-.06,x+.17,.83+.02*(i%4),(.002,.03),(152,4300))
    # Begin where the pressure rises fastest. The approach belongs to the bed.
    e = ndimage.uniform_filter1d(np.abs(iron),48)
    rise = e[96:]-e[:-96]
    k = np.argmax(rise[:frames(.13)])
    iron = iron[k:k+frames(.075)]
    iron = unit(iron*fade(time(len(iron)/sr),.0008,.05)[:len(iron)])
    t = time(tail)
    body = np.sin(2*np.pi*(96+5*(i%2))*t+.4)*np.exp(-t/.036)+.55*np.sin(2*np.pi*187*t)*np.exp(-t/.021)
    edge = part('catch',.114,.2,1.18+.03*(i%3),(.0005,.04),(1100,8200))
    out = np.zeros(max(len(t),len(iron),len(edge)))
    out[:len(iron)] += .8*iron
    out[:len(t)] += .75*weight*unit(body*fade(t,.0012,.05))
    out[:len(edge)] += .42*edge
    return struck(unit(out))


def railway(s):
    s.cue('slowdown')
    clacks = [u for u in rail['clacks'] if u <= 11.61]
    v = lambda u: np.interp(u,np.arange(len(rail['speed']))/120,rail['speed'])
    # The wheel bed. It is there before the picture and thins out behind it.
    lead,length = 1.5,1.5+12.6
    t = time(length)-lead
    n = v(t)
    push = (.12+.88*n**1.5)*np.interp(t,[-lead,-.02,6.4,8,9.6,11.6,12.6],[0,1,1,.75,.7,.25,0])
    loco = cut(517390,3.48,24.87,filters=(62,6800),stereo=True)
    s.put(-lead,unit(bend(loco,1.5+np.cumsum(.42+.62*n)/sr)*push[:,None]),-13.5,.0,.4)
    far = cut(69005,2.51,18.8,.916,(.11,.87),(64,340),True)
    far = bend(far,.05+np.cumsum(.5+.5*n)/sr)
    s.put(-lead,unit(far*push[:,None]),-18,-.1,.3)
    wind = band(s.rng.normal(size=len(t)),180,1500)+.5*band(s.rng.normal(size=len(t)),1500,7800)*n**2
    s.put(-lead,unit(wind*n**2.2*np.interp(t,[-lead,0,9.6,12],[0,1,1,0])*fade(t+lead,.4,.4)*(1+.2*np.sin(2*np.pi*t*.77))),-20,.15*np.sin(t),.4)
    # The joints. From the bar line at 4.8 on they are one to a beat, every
    # second one a little stronger, and get softer behind the picture.
    for i,u in enumerate(clacks):
        speed = float(v(u))
        k = round((u-8)/.4) if u > 4.79 else i
        strong = (k%2 == 0) if u > 4.79 else (i%3 == 0)
        # A slow wheel falls into the joint, a fast one jumps over it.
        db = -14.2+7*(1-speed)-(0 if strong else 2.2)
        if u > 9.59:
            db -= 6*(u-9.6)/2
        on(s,u,clack((5,9)[k%2] if u > 4.79 else i,1.),db,-.04 if k%2 else .04,.4)
        # The second wheel of the pair, gone before the clacks become taps.
        behind = .046/speed
        quiet = np.interp(u,[0,1.9,4.8,8.0,9.2],[-7,-7,-8,-14,-26])
        if u < 9.3:
            on(s,u+behind,clack(i+3,.7),db+quiet,.1,.4)
    # The lever. A groove that rubs, steam that finds another way, one notch.
    a,b = rail['lever']
    t = time(b-a)
    rub = band(s.rng.normal(size=len(t)),82,591)+.31*band(s.rng.normal(size=len(t)),751,2580)
    s.put(a,unit(rub*np.sin(np.pi*t/(b-a))**.7*(1+.16*np.sin(2*np.pi*13*t))),-17,np.linspace(.2,-.08,len(t)),.3)
    s.put(a,part('dial',.3,.53,.7,(.002,.08),(160,5000)),-19,.2,.35)
    valve = cut(125211,46.506,47.215,.62,(.09,.4),(500,8800))
    s.put(a+.35,valve,-17,.3,.7)
    u = rail['lever'][1]
    on(s,u,struck(part('catch',.09,.33,.72,(.001,.1),(120,6500))),-10.5,-.06,.45)
    on(s,u,struck(part('metal',.055,.9,.74,(.001,.5),(300,6200))),-19,-.06,.7)
    # Sparks from the wheels, and the brakes sing a little.
    a,u,b = rail['sparks']
    t = time(b-a)
    glow = np.exp(-((t+a-u)/.62)**2)+.25*fade(t,.2,.5)
    sparks = np.concatenate([part('spark',.04,1.0,1.05-.09*k,(.01,.03),(1200,14000)) for k in range(4)])[:len(t)]
    if len(sparks) < len(t):
        t,glow = t[:len(sparks)],glow[:len(sparks)]
    s.put(a,unit(sparks*glow),-19,np.interp(t,[0,b-a],[.45,-.3]),.6)
    t = time(b-a+.8)
    # June's own brakes, from the same recording as its trains.
    steel = band(read(root/'art/june/rail/steel.flac')[frames(2.1):frames(6.4)],620,5200)
    brake = bend(steel,.05+np.cumsum(.72+.1*np.cos(t))/sr)
    s.put(a+.1,unit(brake*fade(t,.7,1.1)),-24,.12,.8)
    # A lamp beside the track passes with its own piece of air.
    for i,u in enumerate(rail['lamps']):
        if u > 11.6:
            continue
        speed = float(v(u))
        w = .16/speed
        t = time(6*w)
        puff = band(s.rng.normal(size=len(t)),170,900+2600*speed)*np.exp(-((t-3*w)/w)**2)
        s.put(u-3*w,unit(puff*fade(t,.01,.02)),-22-4*(1-speed)-(5 if u > 9.7 else 0),np.linspace(.75,-.75,len(t)),.35)


def performance():
    s = Stage(at['metr'],cues['end']+CLEAR,'stage',.32)
    street(s)
    # One beat in which nothing at all moves, its own hall included.
    i = round((metr['halt'])*sr)
    before = air(s.echo,'stage')*s.level
    s.mix += before
    s.echo[:] = 0
    s.mix[i:] *= np.exp(-np.arange(len(s.mix)-i)/sr/.09)[:,None]
    turned(s)
    terminals(s)
    city(s)
    railway(s)
    return s


def last_clack(folder):
    """Dry and alone, for the landing's first taps."""
    x,late = clack(5)
    print('Clack.wav is heard',round(late*1000,2),'ms after its first sample')
    print_take('Clack',np.column_stack((x,x))*.5,folder)


def heard():
    """The times this print was made for. The mixer leaves them beside the score, for the test."""
    times = lambda events: [round(e[0],3) for e in events]
    return dict(
        metr={k:times(metr[k]) for k in ('stopped','leaps','clicks','stairs','white')}
            | dict(desk=[d['in'] for d in metr['desk']])
            | {k:metr[k] for k in ('run','lamp','bar','halt','rise')},
        thousands=dict(touches=times(five['touches']),dive=five['dive'])
            | {k:five[k] for k in ('stops','answers','white','waves')},
        slowdown={k:rail[k] for k in ('lever','sparks','clacks','lamps')})


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--print',type=Path,default=studio,dest='folder')
    args = parser.parse_args()
    args.folder.mkdir(parents=True,exist_ok=True)
    s = performance()
    x = s.mix+s.level*air(s.echo,s.room)
    x *= fade(time(len(x)/sr),.005,.3)[:,None]
    print_take('Late',x,args.folder)
    (args.folder/'Late.json').write_text(json.dumps(heard())+'\n')
    last_clack(args.folder)
