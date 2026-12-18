# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""July, 44 bars at 132 BPM. Run uv run --offline tools/july-score.py.

Shared effects, the early sketch and the film audio export. The final
arrangement reads the lead sheet in art/july/July.abc.
"""
from functools import partial
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
import math
import subprocess
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
spec = spec_from_file_location("june", HERE / "june-score.py")
u = module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(u)
a, j, o = u.a, u.j, u.o
place, section, wind = j.place, j.section, j.wind
sr, tau, hz, amp = o.SR, o.TAU, o.hz, o.amp
time, fade, noise, smooth = o.time, o.fade, o.noise, o.smooth
electric, horn, harp, piano = u.electric, u.horn, u.harp, o.piano
beat, bar = 60/132, 4*60/132
START, JULY, DURATION = -2, 498, 80
PREVIOUS = ROOT / "working/june/score.wav"
WAV = ROOT / "working/july/score.wav"
AAC = ROOT / "public/july/score.m4a"

# Bass, string voicing and the high three notes of a broken chord.
D = (38, (50,57,64,66), (66,69,74))
A = (33, (45,52,61,69), (64,69,73))
G = (31, (43,50,59,66), (62,67,71))
Bm = (35, (47,54,62,69), (66,71,74))
Em = (40, (47,55,62,67), (64,67,71))
C = (36, (48,55,62,64), (64,67,72))
F = (30, (45,50,57,64), (62,66,69))
As = (33, (45,52,59,62), (64,69,74))
B = (35, (47,54,63,69), (66,71,75))
E = (40, (47,56,64,71), (68,71,76))
Cs = (37, (49,56,64,71), (64,68,73))
Fs = (30, (49,57,64,69), (61,66,69))

harmony = (
    D,A,Bm,G, G,F,As,A, G,D,A, Bm,G,D,As,
    Bm,Bm,G,Em,Bm, Em,G,As,A,
    D,A,Bm,G, D,F,As,
    Bm,G,Em,B,
    E,B,Cs,A, E,Fs,A,B,E,
)
assert len(harmony)*bar == DURATION
# The first change of feel happens beneath the stadium. Nothing is retimed.
energy = (
    .68,.82,.89,.94, .85,.86,.97,.88, 1.,.96,1., .91,.98,1.,.76,
    .15,.04,.10,.14,.20, .29,.41,.60,.73,
    .94,.9,.96,.97, 1.,1.,.87,
    .21,.18,.32,.57,
    .98,.97,1.,.99, 1.,1.,1.,1.,.94,
)


def kick(at, level):
    """A skin and a resonant shell. Avoid the bright beater transient."""
    t = time(.43)
    p = tau*(49*t+2.83*(1-np.exp(-t/.026))+.45*(1-np.exp(-t/.006)))
    head = np.sin(p)+.34*np.sin(2*p-.6)+.18*np.sin(3*p+.13)*np.exp(-17*t)
    x = head*np.exp(-t/.102)+.17*noise(t,180,1220)*np.exp(-t/.023)
    place(at, x*fade(t,.003,.13), level, 0, .06, .016)


def bloom(at, level, side):
    """Broad hand drum and brushed cymbal on two and four."""
    t = time(.37)
    p = tau*(168*t+1.23*(1-np.exp(-t/.023)))
    body = (.7*np.sin(p)+.28*np.sin(1.567*p))*np.exp(-t/.065)
    brush = (.49*noise(t,530,3320)+.22*noise(t,2810,9250))*np.exp(-t/.09)
    place(at, (body+brush)*fade(t,.008,.17), level, side, .23, .26)


def rush(at, level, pan, length, reverse=False):
    t = time(length)
    x = noise(t,4060,12900)+.64*noise(t,1440,5600)
    gain = np.exp(-3*t/length)*fade(t,min(.029,length*.16),.36*length)
    place(at, x*(gain[::-1] if reverse else gain), level, pan, .13, .38)


def drive(at, key, length, level, wide=.13):
    """A single centred sub and two slightly detuned banks of saws.

    The filter closes before the next note. Each quarter note ducks
    the low end for the drum. All voices follow the same grid.
    """
    t = time(length)
    f = hz(key)
    p = tau*f*(t+.00097*(1-np.exp(-t/.027)))
    grid = np.mod(at+t+.012,beat)
    duck = .41+.59*smooth(grid/.135)
    env = fade(t,.009,min(.075,length*.31))*duck*(.72+.28*np.exp(-9*t))
    sub = .95*np.sin(p)+.42*np.sin(p*2+.16)+.14*np.sin(p*3)
    place(at, sub*env, level, 0, .025, .012)
    cutoff = 495+1635*np.exp(-12.2*t)
    for sign in (-1,1):
        q = p*(1+sign*.0036)
        x = np.zeros_like(t)
        for h in range(2,16):
            x += np.sin(q*h+.33)/(h**.91*(1+(f*h/cutoff)**2))
        place(at, x*env, level-10, sign*(.34+wide), .12, .079)


def brass(at, key, length, level, side=0, legato=False):
    """Bowed brass lead. The overtone rise lags the start of each note."""
    t = time(length)
    f = hz(key)
    attack = .079 if legato else .033
    gate = fade(t,attack,min(length*.45,.17))
    breath = (.71+.29*np.exp(-((t-.13)/.1)**2))*gate
    p = tau*f*np.cumsum(1-.014*np.exp(-t/.026)+.0036*smooth((t-.18)/.23)*np.sin(tau*t*5.01))/sr
    for voice,offset in enumerate((-.0055,0,.0048)):
        q = p*(1+offset)+(.19,.0,.4)[voice]
        x = np.sin(q)
        for h in range(2,1+min(14,round(7150/f))):
            x += np.sin(q*h+.06*h)*(.37+.63*breath)**(.31*h)/h**1.095
        pan = (voice-1)*.42+side
        place(at, x*breath, level-(9 if voice!=1 else 2.7), pan, .119, .38)


def rhythm():
    for i, (root, _, notes) in enumerate(harmony):
        at, power = bar*i, energy[i]
        # Make the dark sections spacious. Keep a single quiet metre.
        if 15<=i<=19 or 31<=i<=33:
            for start in (0,2):
                kick(at+start*beat, -32+power*13)
                u.axle(at+start*beat+.013,root,-30+power*7,.71)
            for k in (1.5,3.5):
                u.pizz(at+k*beat,notes[0]-24,-35+7*power,.12,.39)
            continue
        if i==43:
            kick(at,-18.6)
            drive(at,root,1.69,-21.3)
            break
        for b in range(4):
            on = at+b*beat
            if i==14 and b>1 or i==30 and b>=3:
                continue
            if power>.59 or b%2==0:
                kick(on,-20.1+4.1*(power-.6)-.72*(b%2))
            if b%2 and power>.67:
                bloom(on,-30.1+4*power,.08 if b==1 else -.09)
            if power>.42:
                rush(on+beat/2,-37.1+5.1*power-.8*(b%2),(-1)**b*.31,.205)
            if i>=27 and power>.82:
                rush(on+.75*beat,-40.7+4.1*power,.41,.112)
        # Syncopate the electric bass against the continuous quarter notes.
        seq = ((0,0,1.16),(1.5,12,.41),(2,0,.85),(3,7,.47),(3.5,12,.47))
        if i in (1,3,7,10,13,22,23,25,27,29,35,37,40,41):
            seq = ((0,0,.82),(1,0,.41),(1.5,12,.69),(2.5,0,.49),(3,7,.46),(3.5,12,.37))
        if i in (14,20,21,30,34,42):
            seq = ((0,0,1.68),(2,0,1.65))
        for b,step,d in seq:
            drive(at+b*beat,root+step,d*beat+.027,-25.3+4.5*power-2*(step>0))
    for i in (1,4,8,11,15,20,24,28,31,35,39,43):
        at=i*bar
        rush(at-1.42,-31.7 if i in (15,20,31) else -30,.23,1.38,True)
        rush(at,-35 if i in (15,20,31) else -30.2,-.25,1.46)


def engine_room():
    # An off-beat bowed pattern expands into sixteenths in the coda.
    for i,(root,chord,upper) in enumerate(harmony):
        at,power = i*bar,energy[i]
        dark = 15<=i<20 or 31<=i<34
        width = bar+(.65 if dark else .387)
        section(at-.21,width,chord,-32.1+2.67*power,.34,.46,3)
        if dark:
            u.ribbon(at-.08,chord[1]-12,-30.6,bar+.28,-.34)
            continue
        if i==43:
            continue
        pulse = (0,2,1,0,2,1,0,1) if i%2==0 else (1,2,0,1,2,0,1,2)
        for k,n in enumerate(pulse):
            on = at+k*beat*.5
            note = upper[n]
            side = (-.46,.41,.28,-.31)[k%4]
            if (i in (14,30) and k>4) or (i in (20,21) and k%2==0):
                continue
            u.clav(on,note-12,-34.3+4*power+(k%2)*.89,side,.48,.6*power)
            if i in (8,9,10,11,12,13,24,25,26,27,28,29) or i>=35:
                j.pizz(on+.009, note-12,-33+.37*(k%2),-side,.28)
            if i>=27 and power>.83:
                other = upper[(n+1)%3]+(12 if k%4==3 else 0)
                u.clav(on+.25*beat,other,-37.7+2.52*power,-side,.317,.67)
        if i in (4,7,8,11,13,24,26,28,35,37,39,40,41,42):
            u.ribbon(at+.14,upper[2],-34.6,1.69,-.43)
        if power>.73:
            for b in (0,1.5,3):
                for k,note in enumerate(chord[1:]):
                    electric(at+beat*b+.009*k,note,-33.1-.42*k,.41-.37*k,.69,.89)


# Answer D E F# A D with the descending fourth from the workshop.
# Longer notes let each entrance breathe over the fast accompaniment.
# (beat in section, pitch, held beats)
themes = (
    (0,((0,62,1.3),(1.5,64,.42),(2,66,1.17),(3.5,69,1.33),
        (5,64,.8),(6,69,.57),(6.75,73,.67),(8,74,2.31),(10.5,71,.96),
        (12,69,.81),(13,67,1.61),(15,62,.66))),
    (4,((0,59,.78),(1.5,62,.8),(3,67,.84),(4,66,2.75),
        (7,62,.67),(8,64,1.16),(9.5,69,.46),(10,71,1.28),(12,73,2.38),
        (14.5,69,.71),(15.5,73,.39))),
    (8,((0,74,1.28),(1.5,71,.4),(2,69,.86),(3,67,.84),(4,66,1.33),
        (5.5,69,.7),(6.5,74,1.19),(8,76,1.8),(10,73,1.05),(11.5,69,.4))),
    (11,((0,71,2.22),(2.5,66,.69),(3.5,69,.5),(4,67,1.14),
         (5.5,71,.77),(6.5,74,1.21),(8,78,2.43),(10.5,76,.61),(11.5,74,1.71),
         (13.5,69,.93))),
    (24,((0,74,2.29),(2.5,69,.73),(3.5,74,.51),(4,76,1.37),
         (5.5,73,.85),(6.5,69,.92),(8,71,1.41),(9.5,74,.43),
         (10,78,1.61),(12,79,1.27),(13.5,78,.63),(14.5,76,.86))),
    (28,((0,74,.93),(1,69,.8),(2,66,.61),(2.75,69,.85),(4,74,1.3),
         (5.5,76,.56),(6.5,78,.81),(8,76,1.8),(10,69,1.53))),
    # The circuit has moved up a tone. Play the same hook twice as
    # fast and then stretch it over the entire flight from the board.
    (35,((0,64,.63),(.75,66,.47),(1.5,68,.96),(2.5,71,1.21),
         (4,75,1.19),(5.5,71,.43),(6,66,.82),(7,71,.69),(8,76,1.35),
         (9.5,73,.83),(10.5,71,1.19),(12,69,1.25),(13.5,73,.69),(14.5,76,1.23))),
    (39,((0,76,1.73),(2,78,.88),(3,80,1.55),(5,78,.68),(6,73,.69),
         (7,76,.82),(8,81,1.1),(9.5,80,.72),(10.5,76,1.24),
         (12,78,1.18),(13.5,75,.77),(14.5,71,.89),(16,76,3.48))),
)


def melody():
    for start, phrase in themes:
        for n,(b,key,hold) in enumerate(phrase):
            at = start*bar+b*beat
            d = hold*beat+.096
            up = start>=24
            loud = -24.1 + (hold>.86)*1.05 + .53*up - (key>76)*.86
            brass(at-.009,key,d,loud,.06,hold>1.55)
            electric(at+.011,key,loud-4.12,-.19,max(.5,d+.19),.53)
            if hold>1.08:
                horn(at-.053,key-12,loud-3.8,d+.173,-.24)
            if n%3==0 or n==len(phrase)-1:
                harp(at-.017,key+12,loud-9,.45 if n%2 else -.45,1.22)
            if b==0 or hold>1.46:
                piano(at,key-12,loud-5.9,.21,1.51,.51)
        if start in (8,24,35,39):
            o.chime(start*bar,-31.6,.27,hz(86 if start<35 else 88),.51,.88)
    # The last train reaches its fifth window just as the bridge appears.
    for k,key in enumerate((76,78,80,83,88)):
        at=bar*42+(0,.5,1,2,4)[k]*beat
        harp(at,key,-31.8+.45*k,.51-.21*k,1.52)
        if k==4:
            o.chime(at,-29.2,.08,hz(key),.49,.81)


def investigation():
    # The breakout removes the high voice. Pull the two low lines apart
    # into minor seconds. Restore consonance as the history takes shape.
    for b,keys in ((15,(47,54,61)),(16,(47,55,62)),(17,(43,54,59)),
                   (18,(40,55,60)),(19,(47,54,61))):
        for k,key in enumerate(keys):
            t = b*bar+.034*k
            u.ribbon(t-.19,key,-29-.86*k,2.25,-.49+.5*k)
            if k!=1:
                piano(t,key,-30-k,.21*k-.21,2.64,.49)
            if b in (16,18) and k==0:
                horn(t,key,-30,2.32,-.18)
    for k,key in enumerate((71,69,66,62,64,67,71,74,76,74,71,69,64,69,73,76)):
        at=bar*20+k*beat
        electric(at,key,-30.7+.32*k,.3*math.sin(k*2),1.42,.43)
        if k%2==0:
            wind(at,key-12,-31.5+.29*k,1.15,False)
        if k>=8:
            harp(at+beat*.5,key,-33.3+.25*k,.26,.831)
    # The signers. A single cello plays the call below middle C,
    # answered by a horn which takes us into E major.
    for k,(when,key,hold) in enumerate(((0,47,2),(2,49,1),(3,50,1.8),(5,55,2),
            (7,54,.9),(8,52,1.8),(10,55,1.62),(12,54,1.39),(13.5,59,1.91))):
        at = 31*bar+when*beat
        d=hold*beat+.25
        u.ribbon(at-.13,key,-26.7,d+.13,-.23)
        piano(at,key+12,-28.4,.28,2.42,.52)
        if k>5:
            horn(at-.16,key+12,-30.7,d+.19,.31)
    for n,key in enumerate((59,63,66,71,75,78)):
        electric(35*bar-(6-n)*beat*.5,key,-31.8+n*.58,.09*n-.33,.85,.72)


def air(at,duration,level,pan,lo,hi,attack,release):
    t=time(duration)
    place(at, noise(t,lo,hi)*fade(t,attack,release),level,
          np.interp(t,(0,duration),pan),.25,.18)


def railway(scored=True):
    if scored:
        u.ribbon(-1.29,69,-29.7,1.81,-.24)
        for n,key in enumerate((66,69,74)):
            electric(-1.094+.227*n,key,-32.5+n*1.17,-.41+.34*n,1.21)
    air(-.818,1.92,-33.8,(-.61,.48),191,3840,1.17,.72)
    u.signal(3*beat,True)
    # A steam whistle voiced in fifths above the wheels.
    at=4*beat
    for i,key in enumerate((62,69,74)):
        t=time(.99)
        p=tau*hz(key)*np.cumsum(1-.034*np.exp(-t/.12)-.019*smooth((t-.55)/.39)+.002*o.drift(t,9))/sr
        x=np.sin(p)+.27*np.sin(2*p+.26)+.19*noise(t,913,2850)
        place(at+.031*i,x*fade(t,.19,.34),-26.1-1.43*i,.3-.17*t,.14,.61)
    air(at,6.7,-30.6,(.21,-.38),96,812,.47,2.81)
    # The 123-unit joint interval at 541.2 units/s is an eighth note
    # once the locomotive is at speed. Pair the axles to June's sound.
    for n in range(21):
        for k in (0,1):
            t=time(.217)
            dt=u.joint(.043+.5*beat*n+.055*k,3.05)
            modes=[(144,.82,.057),(273,.92,.038),(741,.56,.022),(1460,.22,.021)]
            x=u.resonance(t*u.uniform(.94,1.04),modes)+.27*noise(t,503,3080)*np.exp(-t/.012)
            place(at+dt,x*fade(t,.003,.068),-27.8-3.4*k-7*max(0,dt-4.54),.37-.083*dt,.27,.12)
    for at,side in ((5.69,-1),(6.82,-1),(13.79,1)):
        air(at-.33,.83,-33.4,(.78*side,-.76*side),174,1490,.37,.4)
    # Split-flap scoreboards, only when the hinged plates move.
    for i in (0,1,2):
        for k in range(3):
            t=time(.14)
            x=.65*noise(t,281,1820)+u.resonance(t,[(291,.78,.044),(552,.71,.027)])
            place((18+4*i)*beat+k*.071,x*np.exp(-t/.032)*fade(t,.004,.05),
                  -34.7+k*.45,.38-.18*k,.31,.18)


def stands(scored=True):
    # A band-limited crowd of vowels, not sampled commentary.
    for i,side in enumerate((-.62,.67)):
        t=time(16.1)
        response=smooth((t-3.7)/1.58)+.54*smooth((t-8.8)/.82)
        vowels=noise(t,421,630)+.74*noise(t,880,1090)+.33*noise(t,1730,2120)
        x=(.59*vowels+.41*noise(t,233,5100))*(.79+.21*o.drift(t,6.7))*(.34+response)
        place(9.6,x*fade(t,4.81,5.8),-32.8,side,.078,.56)
    for k,side in enumerate((-.09,.33,-.25,.29,.18)):
        t=time(.22)
        x=u.resonance(t,[(103,1,.046),(221,.72,.031),(604,.31,.028)])+.31*noise(t,390,2270)*np.exp(-t/.016)
        place((33+2*k)*beat,x*fade(t,.003,.07),-27.12+.39*k,side,.24,.29)
    for i,key in enumerate((66,69,74)):
        at=(44+i)*beat
        if scored:
            wind(at-.11,key,-29.8,.89,True)
        air(at-.31,2.87,-40+i,(-.35,.64),743,4394,.93,1.86)
    if not scored:
        return
    for i,key in enumerate((66,71,74,78,81,86)):
        at=24.35+.192*i
        harp(at,key,-31.1+i*.47,-.47+.17*i,1.71)


def archive(scored=True):
    # At the edge of the test enclosure the score narrows to the centre.
    air(26,2.68,-30.4,(.62,0),134,1342,1.62,.93)
    for at,lo in ((28.35,56),(31.04,44),(33.58,39),(36.60,61),(42.39,80)):
        t=time(1.78)
        p=tau*(lo*t+6*(1-np.exp(-t/.29)))
        x=np.sin(p)+.47*np.sin(p*2.011)+.31*noise(t,70,440)
        place(at,x*fade(t,.079,1.58),-27.6,.11,.18,.42)
    air(30.73,3.39,-32.7,(-.47,.6),123,966,.39,1.44)
    air(35.9,5.77,-34.9,(.61,-.48),362,2370,2.8,1.72)
    for i in range(3):
        t=time(.58)
        x=u.resonance(t,[(85,.66,.19),(146,.76,.12),(278,.57,.062),(851,.26,.022)])
        x+=.61*noise(t,103,2050)*np.exp(-t/.062)
        place(33.46+.105*i,x*fade(t,.007,.26),-30.31-i*.77,.4,.42,.34)
    # The final mix replaces this sketch with the beat-synced log and globe in july-foley.py.
    for k,note in enumerate((62,66,69,74,76,78,81,86)):
        for step in (96,112):
            at=(step+k*.5)*beat
            if scored and at<54:
                harp(at,note,-31.7+.36*k,math.sin(tau*k/8)*.52,1.23)
    air(48.29,3.17,-34.8,(-.17,.66),608,5403,2.07,1.05)


def dispatch(scored=True):
    for k,(at,span,dir) in enumerate(((54.68,2.69,1),(56.41,1.58,-1),(61.82,2.24,1))):
        o.paper(at,span,-34.1,dir*.47,-dir*.61,1.1)
    for i in range(6):
        t=time(.38)
        x=noise(t,981,3845)*(1+.48*o.drift(t,26))
        place(57.83+i*.527,x*fade(t,.082,.18),-38+i*.29,.16+.074*i,.24,.09)
    for t0,length,k in ((63.2,1.88,1),(66.65,1.93,1),(69.64,1.38,-1),(75.15,2.23,1)):
        t=time(length)
        p=tau*np.cumsum(hz(42)*2**(2.36*smooth(t/length)))/sr
        soft=np.sin(p)+.31*np.sin(3*p+np.sin(2*p))
        x=soft+.34*noise(t,337,2007) if scored else noise(t,337,2007)
        place(t0,x*fade(t,.62*length,.35*length),-32.21,k*(t/length-.5),.088,.44)
    # The original sketch played four notes. The replay has exactly two
    # mechanical inputs at 158 and 160 beats, in either visitor order.
    for n in range(4 if scored else 2):
        at=(158+2*n)*beat
        if scored:
            key=(76,80,83,88)[n]
            electric(at,key,-29.3+.57*n,.17,.917)
            harp(at,key-12,-32,-.14,1.21)
        else:
            # A wooden catch turns the bridge on March's puzzle board.
            t=time(.19)
            knock=u.resonance(t,[(177,.77,.047),(321,.36,.038),(534,.15,.013)])
            place(at,knock*fade(t,.001,.09),-31.2-.85*n,.19,.085,.11)
    for n in range(4):
        air(75.56+.624*n,1.73,-32.4-.8*n,(-.75,.69),240,2770,.67,.98)


music = (rhythm, engine_room, melody, investigation)
effects = (railway, stands, archive, dispatch)


def chapter(parts=music+effects,*,scored=True):
    """Render the selected parts, optionally omitting pitched accents from the effects."""
    # Retain the original seed for every part when rendering the stems alone.
    cues = tuple(
        (640 + (music + effects).index(part),
         partial(part, scored=scored) if part in effects else part)
        for part in parts
    )
    return a.perform(START,DURATION,cues,
        (-2,0,7,14,20,25,28,32,36,43,46,51,56,58,63,67,71,75,80),
        (.94,1.02,1.09,.96,1.24,1.17,.73,.69,.84,1.07,1.19,1.14,.9,.84,1,1.12,.96,1.24,1.15))


def verify(path,previous):
    x=j.decoded(path)
    assert len(x)==(JULY+DURATION)*sr and np.isfinite(x).all()
    if path.suffix=='.wav':
        before=round((JULY+START+a.PICKUP-a.START)*sr)
        assert np.array_equal(x[:before],previous[:before])
    for name,params in ((path.name,[]),("July",["-ss",str(JULY)])):
        loudness,lra,peak=o.meter([*params,"-i",str(path)])
        print(f"{name}  {loudness} LUFS  {lra} LU LRA  {peak} dBTP")
        assert -19.2<loudness<-16.8 and peak < -1
    assert np.max(np.abs(x[-sr//50:]))<amp(-80)
    cuts=(-2,0,7,14,20,28,36,43,50,56,64,71,79)
    for start,end in zip(cuts,cuts[1:]):
        y=x[(JULY+start)*sr:(JULY+end)*sr]
        floor=np.mean(y.reshape(-1,sr//10,2)**2,axis=1).min()
        mono=np.mean(y.mean(axis=1)**2)/np.mean(y**2)
        print(f"July {start}–{end} s   floor {10*math.log10(floor):.1f} dBFS   mono {10*math.log10(mono):+.2f} dB")
        assert floor>amp(-40)**2 and mono>amp(-5)


def render(x=None):
    if x is None:
        x=chapter()
    raw=["-f","f32le","-ar",str(sr),"-ac","2","-i","-"]
    loudness,_,peak=o.meter(raw,x.astype("<f4").tobytes())
    trim=min(-17.75-loudness,-1.92-peak)
    print(f"July before mix  {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.2f} dB",flush=True)
    previous=j.decoded(PREVIOUS)
    assert len(previous)==JULY*sr
    mix=np.zeros(((JULY+DURATION)*sr,2),dtype="<f4")
    mix[:len(previous)]=previous
    mix[(JULY+START)*sr:]+=amp(trim)*x
    del x
    for path in (WAV,AAC):
        path.parent.mkdir(exist_ok=True,parents=True)
    # Leave the last verified sound in place while encoding an audition.
    # Readers with a file already open can finish playing that version.
    with TemporaryDirectory(dir=WAV.parent) as scratch:
        wav, aac = Path(scratch)/WAV.name, Path(scratch)/AAC.name
        subprocess.run(["ffmpeg","-v","error",*raw,"-c:a","pcm_s24le",str(wav)],
                       input=mix.tobytes(),check=True)
        del mix
        subprocess.run(["ffmpeg","-v","error","-i",str(wav),"-c:a","aac",
            "-profile:a","aac_low","-b:a","192k","-movflags","+faststart",str(aac)],check=True)
        for path in (wav,aac):
            verify(path,previous)
        wav.replace(WAV)
        aac.replace(AAC)


if __name__=="__main__":
    import runpy
    if "--master" not in sys.argv:
        sys.argv.append("--master")
    runpy.run_path(str(HERE / "july-mix.py"), run_name="__main__")
