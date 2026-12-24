# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""AATF score through June. Add 374 s to a June cue for its film time.

Run uv run --offline tools/june-score.py with Node, the cached July harp
samples and working/may/score.wav. Only the two June masters are written.
The opening phrase starts under May's final flute. The railway, room and
window use their original cue sheets with the offsets defined below.
"""
from bisect import bisect_right
from functools import wraps
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import json
import math
import runpy
import subprocess
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PREVIOUS = ROOT / "working/may/score.wav"
WAV = ROOT / "working/june/score.wav"
AAC = ROOT / "public/june/score.m4a"
JUNE, START, LENGTH = 374, -2, 124
END = JUNE + LENGTH

spec = spec_from_file_location("may", HERE / "may-score.py")
may = module_from_spec(spec)
previous_setting = sys.dont_write_bytecode
try:
    sys.dont_write_bytecode = True
    spec.loader.exec_module(may)
finally:
    sys.dont_write_bytecode = previous_setting
a, j, o = may.a, may.j, may.o
SR, TAU, hz, amp = o.SR, o.TAU, o.hz, o.amp
time, fade, smooth = o.time, o.fade, o.smooth
noise, uniform, resonance = o.noise, o.uniform, o.resonances
piano, strings, bass, chime = o.piano, o.strings, o.bass, o.chime
place, section, pizz, wind = j.place, j.section, j.pizz, j.wind
harp, horn = a.harp, a.horn

# The five windows of the opening, now a train call. May's descending
# fourths answer it as the train enters the station.
CALL = tuple(key for _,key in o.WINDOWS)
FLAPS = ((11.75,12.56),(17.82,18.80))
CONTACTS = (13.80,14.62)
PROOFS = (39.80,43.24)
REVIEW = (45.03,45.34,45.65)
STITCHES = tuple(69.80+i*.25 for i in range(24))


# The railway's own clock and its positions in June, in seconds.
# Keep every onset on the picture's piecewise linear clock, including
# individual flap leaves and contacts inside a single rendered effect.
# The yard takes the nine seconds between two bars of the train music. The
# string pickup before the second bar waits on the far side with it.
SOURCE = (0,8.75,8.75,11,24,35,48,58)
TARGET = (9,9+8.75/1.1,18+8.75/1.1,28,39,49,60,69)
ROOM_SHIFT = 22
PINS = tuple(75.12+.306*i for i in range(8))
DECODED = (115.60,116.59,117.58,118.75)


# The attacks that cross the globe land on these seconds, slowly at first and
# then ever faster. The picture has the same list in tools/june-globe.mjs.
ATTACKS = tuple(cue["at"] for cue in json.loads(subprocess.check_output([
    "node","--experimental-strip-types",str(HERE/"june-globe.mjs"),"--export"]))["attacks"])
CUT = 90.2  # The globe's ring has become the wheel of the sewing machine.
CUES = json.loads(subprocess.check_output([
    "node","--experimental-strip-types",str(HERE/"june-yard-cues.mjs"),"--export"]))
YARD = CUES["cues"]
BARS = tuple(YARD["bar"]+1.8*i for i in range(6))


def transport(at):
    i = min(len(SOURCE)-2,max(0,bisect_right(SOURCE,at)-1))
    beat = (at-SOURCE[i])/(SOURCE[i+1]-SOURCE[i])
    return TARGET[i]+beat*(TARGET[i+1]-TARGET[i])


def mapped_duration(at,span):
    return transport(at+span)-transport(at)


def reprise(play):
    """Perform each old instrument at its new onset. Pitches stay in Hz."""
    @wraps(play)
    def mapped():
        writer = j.write
        def shifted(offset,*args,**kwargs):
            return writer(transport(offset+j.START)-j.START,*args,**kwargs)
        # This is the last step before the independent room and hall
        # sends. It catches nested print_sound calls in the older scores.
        j.write = shifted
        try:
            play()
        finally:
            j.write = writer
    return mapped


def electric(at,key,level,pan=.15,span=1.21,edge=.64):
    """Two detuned metal reeds. The brighter partials close with the key."""
    t = time(span)
    f = hz(key)
    phase = TAU*f*(t+.00069*(1-np.exp(-t/.033)))
    env = np.exp(-t*(1.54+f/697))
    m = edge*np.exp(-t/.13)*np.sin(phase*2.006)
    reed = np.sin(phase+m)+.42*np.sin(phase*1.0027+m*.74+.23)
    tine = .31*np.sin(phase*2.997-.31)*np.exp(-t/.218)
    core = (reed+tine)*env
    place(at,core*fade(t,.005,.19),level,pan,.13,.47)


def axle(at,key,level,span):
    """A round synthesizer bass with a brief plucked octave above it."""
    t = time(span)
    f = hz(key)
    bend = t+.0028*(1-np.exp(-t/.036))
    phase = TAU*f*bend
    pulse = np.sin(phase)+.67*np.sin(phase*2+.46)
    for n in range(3,13):
        bite = math.sin(n*.413)*math.exp(-.24*(n-3))
        pulse += .55*bite*np.sin(phase*n+.23)*np.exp(-t*n*2.81)
    body = pulse*(.54+.46*np.exp(-5*t))
    place(at,body*fade(t,.011,min(.14,span*.44)),level,0,.092,.067)


def carriage(at,end,root,notes,lift,*,turn=False,drive=0):
    """The pistons travel in pairs, alternating the bass and upper strings."""
    beat = (end-at)/4
    section(at-.19,end-at+.57,notes,-33+lift,.53,.59)
    # An octave pickup on every other bar pulls the downbeat forward.
    rhythm = ((0,0,1,0),(1.49,12,.48,-3.4),(2,7,.79,-2.4),(3.48,12,.53,-3.8))
    if turn:
        rhythm = ((0,0,.86,0),(.98,7,.47,-3.1),(1.5,12,.43,-4.2),(2.47,7,.95,-1.71))
    for dt,step,span,loss in rhythm:
        axle(at+dt*beat,root+step,-26.7+lift+loss+drive,beat*span)
    for i,k in enumerate((1,2,3,2)):
        start = at+(i+.51)*beat
        pizz(start,notes[k],-31.5+lift-i*.28,-.28+i*.19,.48)
        if turn and i in (0,3):
            electric(start+.012,notes[k]+12,-33.6+lift,.27-i*.14,.91)


def ribbon(at,key,level,span,side=.18):
    """A bowed synth. Slightly beating harmonics open as the bow swells."""
    t = time(span)
    pressure = fade(t,min(.68,span*.35),min(.71,span*.42))
    phase = TAU*hz(key)*np.cumsum(1+.0018*o.drift(t,3.27))/SR
    x = np.zeros_like(t)
    for h in range(1,1+min(12,int(6700/hz(key)))):
        strength = (.47+.54*pressure)**(.38*h)/h**1.27
        phi = uniform(-.35,.35)
        x += strength*(np.sin(h*phase+phi)+.53*np.sin(h*phase*.9968+phi+.28))
    place(at,x*pressure,level,side,.094,.63)


def pulse(at,level,side=0):
    """Short membrane and a swept sine, below the electric bass."""
    t = time(.28)
    phase = TAU*(57*t+2.16*(1-np.exp(-t/.019)))
    head = np.sin(phase)+.38*np.sin(2*phase+.23)
    contact = .11*noise(t,114,620)*np.exp(-t/.011)
    x = (head*np.exp(-t/.071)+contact)*fade(t,.006,.09)
    place(at,x,level,side,.066,.029)


def clav(at,key,level,side,span=.71,bite=.76):
    """Twin pulse oscillators with a quick attack and a closing filter."""
    t = time(span)
    f = hz(key)
    phase = TAU*f*(t+.00064*(1-np.exp(-t/.026)))
    sweep = np.exp(-t/.119)
    cutoff = 730+(1250+2170*bite)*sweep
    x = np.zeros_like(t)
    for h in range(1,min(17,int(6900/f)+1)):
        level_h = math.sin(h*1.07)/(h**.96*(1+(h*f/cutoff)**2))
        x += level_h*(np.sin(h*phase)+.61*np.sin(h*phase*.9952+.18))
    x += .27*np.sin(phase+1.18*bite*np.sin(3.01*phase)*sweep)
    x *= np.exp(-t/(span*.37))*fade(t,.004,.17)
    place(at,x,level,side,.11,.31)


def groove(at,end,root,voicing,lift=0):
    """Four beats. The upbeat keys and sub pulse leave space for the bass."""
    beat = (end-at)*.25
    for i,step in enumerate((0,1.49,2,3.23)):
        pulse(at+beat*step,-29.7+lift-(0,3.9,1.7,4.2)[i])
    for i,step in enumerate((.515,.761,1.52,2.49,2.76,3.5)):
        key = voicing[(0,1,2,1,3,2)[i]]
        pan = (-.38,.29,.36,.13,-.18,-.31)[i]
        level = -31+lift-(.19,2.8,.73,.14,2.41,.13)[i]
        on = at+beat*step
        clav(on,key,level,pan,.59)
        if i in (1,4):
            clav(on+.75*beat,key+12,level-7.4,-pan,.62,.36)
    axle(at+3.48*beat,root+12,-31.4+lift,.48*beat)


def switchboard():
    # D and A come from May's bookstand. The short reed on the
    # pickup sets the pace of the whole first shot at 144 bpm.
    section(-1.29,2.68,(50,57,64,66),-34.5,.76,.97)
    ribbon(-1.01,69,-34.9,2.28,-.37)
    harp(-.78,57,-28.4,.2,2.04)
    electric(-.575,62,-29.2,-.14,1.07)
    clav(-.365,66,-29.7,.24,.59,.49)
    clav(-.159,69,-28.8,-.21,.67,.73)
    beat = 5/12
    # The first half climbs to the note beside the mis-set switch.
    for i,(root,chord,top) in enumerate((
        (38,(50,57,64,66),(74,76,78,81)),
        (35,(47,54,62,69),(78,74,71,69)),
        (33,(45,52,59,62),(64,69,73,71)),
    )):
        at = .05+4*i*beat
        stop = at+4*beat
        section(at-.16,4*beat+.49,chord,-33.2+.51*i,.46,.52)
        groove(at,stop,root,tuple(n+12 for n in chord),.64-.36*i)
        for index,step in enumerate((0,1.52,2.49)):
            axle(at+step*beat,root+(0,12,7)[index],-25.1-.86*index,.84*beat)
        for k,key in enumerate(top):
            when = at+(0,1,1.5,2.49)[k]*beat
            if i==2 and k==3:
                continue
            electric(when,key,-26.9-.64*k,.14,1.14,.87)
            if k in (0,3):
                piano(when+.016,key,-27.2-.5*k,-.16,1.69,.54)
                wind(when-.027,key-12,-32.3,.73,False)
        if i==2:
            # Let the clack of the switch finish this bar on its own.
            pizz(4.51,57,-29.6,.13,.37)
    for i,(at,root,chord,keys) in enumerate((
        (5.05,31,(43,50,59,66),(71,74,78)),
        (6.30,30,(42,50,57,62),(69,74,76)),
        (7.55,33,(45,52,59,62),(73,69,64)),
    )):
        section(at-.16,1.83,chord,-32.2+(.62,1.28,0)[i],.51,.59)
        for k,n in enumerate(keys):
            on = at+beat*k
            pulse(on,-28.9-k*1.67)
            axle(on,root+(0,7,12)[k],-25.9-.8*k,.91*beat)
            clav(on+beat*.51,chord[k+1]+12,-29.8,.31-.22*k,.51)
            electric(on,n,-27.4-.33*k,-.08,.98,.97)
        horn(at-.062,keys[0]-12,-31.4+.69*i,1.23)
        strings(at-.12,1.79,keys[1],-32+.74*i,-.21,.13,.47,.59,4)
    piano(7.55,69,-25.8,-.17,2.36)
    # The undercarriage comes into view before we hear the station.
    a.pass_by(8.4,1.32,-1,-35.7,.56)
    # Pass the last upbeat to the engine before its bell enters.
    for i,key in enumerate((57,62,66)):
        clav(8.78+.229*i,key,-29.2-i*.91,.2-.23*i,.69)
    axle(9.01,38,-27.4,.46)


def switches():
    # A lever strikes the stop and releases a bank of staggered relays.
    t = time(.271)
    plate = resonance(t,[(163,.69,.032),(336,.87,.026),(761,.64,.021),
                         (1488,.44,.016),(2593,.19,.012)])
    snap = .62*noise(t,695,4610)*np.exp(-t/.005)
    place(4.90,(plate+snap)*fade(t,.00079,.08),-23.3,-.17,.18,.16)
    o.tap(4.946,-29.7,-.15,.97)
    for i in range(21):
        u = i/20
        at = 5.05+2.50*u
        t = time(.16)
        contact = resonance(t*uniform(.92,1.06),[(370,.74,.018),(810,.53,.021),
                                                   (1485,.38,.011)])
        contact += .52*noise(t,1160,4410)*np.exp(-t/.004)
        pan = -.62+1.24*u
        place(at,contact*fade(t,.0007,.034),-34.8+uniform(-.81,.79),pan,.16,.12)
        note = ((59,62,67,71,74),(57,62,66,69,74),(57,61,64,69,76))[min(i//10,2)]
        harp(at+.008,note[i%5]+12,-34.7+u*2.1,pan*.75,1.29)


def current():
    # A current running under the older cue sheet. The electric keys
    # pick up the switchboard rhythm, then clear for the red signal.
    for at,end,root,chord,level in (
        (.02,2.10,38,(62,66,69,76),-1.2),
        (2.10,4.30,31,(59,62,67,74),-1.4),
        (4.30,6.78,38,(62,66,69,76),.41),
        (6.78,8.98,35,(59,66,69,74),.17),
        (8.98,11,31,(59,62,67,74),-.21),
        (11,13,33,(57,64,69,74),-1.9),
        (15,17,30,(57,62,66,74),-.8),
        (17,19,31,(59,62,67,74),-1.67),
        (19,21,35,(59,62,66,71),-1.22),
        (21,23,40,(59,64,67,74),-1.41),
        (35,37.44,38,(62,66,69,76),-.86),
        (37.44,39.8,35,(59,66,69,74),-.67),
        (39.8,41.62,31,(59,62,67,74),-1.28),
        (41.62,43.24,33,(61,64,69,76),-1.9),
        (45.03,47.98,31,(59,62,67,74),-2.2),
        (48,50.42,35,(59,66,69,74),-1.46),
        (50.42,52,31,(59,62,67,74),-1.87),
        (52,53.49,38,(62,66,69,74),-2.3),
        (53.49,55.60,33,(61,64,69,76),-1.64),
    ):
        groove(at,end,root,chord,level)


def route():
    # Let the switchboard's last note ring as the train comes into
    # view. The harp passes that pitch to the station bell.
    section(-1.29,3.96,(50,57,66),-33.1,.68,.98)
    ribbon(-.96,69,-35.4,3.41,-.38)
    harp(-.74,57,-28.5,.18,2.28)
    piano(-.26,62,-27.6,-.14,2.59,.58)
    electric(.49,64,-28.3,-.21,1.74)
    wind(.49,64,-32.4,.88,flute=False)
    piano(1.31,66,-27.1,-.11,1.88)
    axle(1.32,38,-29.7,.64)
    section(1.83,2.93,(43,50,59,66),-32.4,.63,.81)
    for i,(at,key) in enumerate(zip((2.10,2.86,3.60,3.94,4.30),CALL)):
        harp(at,key,-26.1-i*.28,.26-i*.119,1.93)
        if i<3:
            pizz(at+.009,(43,50,59)[i],-29.2,.27,.73)
    chime(2.10,-26.3,.24,hz(74),.46,1.13)
    wind(2.18,62,-31.9,1.08,False)
    # The pulse reaches 132 bpm. Each bar answers the last two notes
    # of the station call a little higher.
    for i,(at,end,root,chord,answer) in enumerate((
        (4.30,6.78,38,(50,57,64,66),(74,69,71,66)),
        (6.78,8.98,35,(47,54,62,69),(66,69,74,76)),
        (8.98,11.00,31,(43,50,59,66),(78,74,71,69)),
    )):
        carriage(at,end,root,chord,.43+1.06*i,turn=i==1,drive=1.9)
        beat = (end-at)/4
        for k,n in enumerate(answer):
            when = at+beat*(0,1.46,2,3.04)[k]
            electric(when,n,-26.6+.64*i-.42*k,.19,.99,.93)
            piano(when+.019,n,-29.1+.87*i-k*.41,-.15,1.61)
            if k<3:
                wind(when-.019,n-12,-31+.68*i,beat*(1.38,.58,1.14)[k],False)
        for k,n in enumerate((0,1,2,3,2,1,2,3)):
            harp(at+.026+k*.5*beat,chord[n]+12,-35.2+i,.49-.131*k,1.32)
    bass(8.96,31,-28.3,2.34)
    horn(8.77,62,-29.6,1.98)
    strings(8.77,2.39,78,-30.4,-.21,.28,.51,.65,4)
    # Let the rhythm carry into the station before the first flap falls.
    harp(10.63,78,-29.3,.24,1.83)
    harp(10.80,76,-30.2,.03,1.38)


def yard():
    """Five bars for one day. The bass climbs from E to the return of D."""
    chords = ((28,(52,59,62,67)),(30,(50,57,66,69)),(31,(50,59,66,71)),
              (33,(52,59,64,73)),(38,(50,57,66,74)))
    tunes = ((71,67,69,71),(74,69,74,76),(78,74,76,79),(81,79,78,76),CALL)
    lifts = (-.35,.55,1.3,2.0,2.75)
    # Each bar adds players, so ease each one back as the group grows.
    rest = (0,-.2,-2.5,-1.7,-3.3)
    for i,((root,chord),tune,lift) in enumerate(zip(chords,tunes,lifts)):
        at,end,beat,ease = BARS[i],BARS[i+1],.45,rest[i]
        carriage(at,end,root,chord,lift+ease,turn=i in (1,3),drive=1.5)
        if i:
            keys = tuple(n+12 if n<57 else n for n in chord)
            groove(at,end,root,keys,(0,-1.6,-.8,-.35,.1)[i]+ease)
            offbeats(at,end,keys,-32.9+.55*i+ease,i)
        steps = (0,.75,1.5,2.25,3) if i==4 else (0,1.46,2,3.04)
        for k,(step,n) in enumerate(zip(steps,tune)):
            on = at+beat*step
            electric(on,n,-26.9+ease+.45*i-.35*k*(i<4),.19,1.04,.9)
            piano(on+.019,n,-28.9+ease+.62*i-.35*k*(i<4),-.15,1.7)
            if k<3 or i==4:
                wind(on-.019,n-12,-31+ease+.5*i,beat*(1.38,.58,1.14,.8,2.1)[k],False)
            if i>1:
                strings(on-.12,beat*(1.6 if k<3 else 2.2),n,-32.6+ease+.7*i,-.23,.2,.24,.4,4)
        for k in range(8):
            harp(at+.026+.225*k,chord[(0,1,2,3,2,1,2,3)[k]]+12,-34.4+ease+.7*i,.49-.131*k,1.32)
    # Sunrise opens a slow fan of strings. Horns answer once the sun is
    # high, and hold the open fifth while the last lamps turn.
    for i,key in enumerate((64,71,74,79,83,86)):
        harp(BARS[0]-.21+.07*i,key,-29.8-.35*i,-.36+.13*i,2.2)
    ribbon(BARS[0]-.33,79,-35.2,3.7,-.3)
    ribbon(BARS[1]+1.2,81,-34.9,3.1,.28)
    for at,key,level,span in ((BARS[1]-.06,57,-32.1,1.7),(BARS[2]-.06,59,-32.8,1.75),
                              (BARS[3]-.06,64,-31.5,1.75),(BARS[4]-.06,62,-31.6,1.9),
                              (BARS[4]-.05,69,-32.6,1.85)):
        horn(at,key,level,span)
    chime(BARS[4],-26.2,.16,hz(86),.5,1.3)
    chime(BARS[4]+1.35,-27.4,-.1,hz(98),.52,1.1)
    bass(BARS[4],38,-30.4,1.9)


# What the lamps play, a bar at a time. The first set belongs to B minor.
PANES = ((78,83,86,90),(79,83,86,88),(78,81,86,90),(79,83,86,90),(81,85,88,93),(81,86,90,93))


def relays():
    # Each lamp in the picture drops its relay, then lights a green pane.
    # Distance sets the level and the brightness of the contact.
    for i,cue in enumerate(CUES["relays"]):
        far = cue["distance"]
        level = -24.6-14*math.log10(far/17)
        side = max(-.86,min(.86,cue["side"]*.8))
        t = time(.16)
        contact = resonance(t*uniform(.93,1.08),[(370,.74,.018),(810,.53,.021),(1485,.38,.011)])
        contact += .52*noise(t,1160,max(2700,min(6400,82000/far)))*np.exp(-t/.004)
        place(cue["at"],contact*fade(t,.0007,.034),level,side,.19,.16+.002*far)
        t = time(.92)
        bar = max(0,min(5,1+math.floor((cue["at"]-BARS[0])/1.8)))
        f = hz(PANES[bar][i%4])
        pane = resonance(t,[(f,.71,.21),(f*2.004,.2,.083),(f*3.01,.09,.034)])
        place(cue["at"]+.07,pane*fade(t,.003,.2),level-4.6,side,.12,.46)
    signal(YARD["lamp"],True)
    # The lantern on the bridge is the size of a person. It gets a deeper
    # latch, close to the lens.
    t = time(.42)
    latch = resonance(t,[(118,.8,.061),(246,.71,.048),(523,.44,.033),(1174,.21,.021)])
    latch += .33*noise(t,420,3600)*np.exp(-t/.007)
    place(YARD["lamp"]-.012,latch*fade(t,.001,.09),-25.9,-.34,.17,.13)


def gauge():
    """The new rails arrive. Their tips spit, and the steel sings ahead."""
    path = CUES["path"]
    clock = np.array([p["at"] for p in path])
    begin,end = 15.2,23.7
    t = time(end-begin)
    for hand in (-1,1):
        near = np.array([sum((9/q["distance"])**1.25*(.5+.5*hand*max(-1,min(1,q["side"])))
                             for q in p["tips"]) for p in path])
        level = np.interp(t+begin,clock,near)
        grain = np.maximum(0,noise(t,70,900))**2.2
        grit = noise(t,1700,8600)*(.16+grain/np.max(grain)*5.4)
        place(begin,grit*level*fade(t,1.3,.7),-32.4,.72*hand,.12,.11)
    # A and D belong to all five bars.
    swell = smooth((t-.4)/6.6)*fade(t,.8,1.1)
    for key,side in ((81,-.42),(86,.38),(93,.06)):
        phase = TAU*hz(key)*np.cumsum(1+.0012*o.drift(t,2.2))/SR
        steel = np.sin(phase)+.34*np.sin(phase*2.0013)+.42*np.sin(phase*.9983)
        place(begin,steel*swell**1.4,-38.6-(key==93)*4,side,.07,.55)
    # A hammer closes each joint on the train's own track, off the beat.
    for i in range(12):
        at = BARS[0]+.225+.45*i
        far = float(np.interp(at,clock,[min([q["distance"] for q in p["tips"]] or [9]) for p in path]))
        t = time(.31)
        pitch = uniform(.97,1.03)
        blow = resonance(t*pitch,[(1174,.52,.052),(1967,.43,.037),(3120,.24,.021),(486,.4,.018)])
        blow += .3*noise(t,900,5200)*np.exp(-t/.004)
        place(at,blow*fade(t,.0008,.1),-29.2-13*math.log10(far/9),(-.28,.21,.05)[i%3],.18,.34)


def billow():
    # The pier passes, then the engine goes under the boards and its steam
    # comes up through them. The cloud thins out inside the station hall.
    a.pass_by(15.87,1.4,-1,-35.2,.41)
    begin,clear = YARD["steam"]-.09,YARD["to"]
    o.air(begin-.95,2.3,-34.6,34,150,.12,.86,1.02,.12)
    for i,side in enumerate((-.62,.58,-.05)):
        on = begin+.07*i
        o.air(on,clear-on+.55,-32.6-i,360,5200,side,.46,1.04,.27)
        o.air(on+.05,clear-on+.3,-34,130,760,-side*.6,.52,.94,.2)
    for i in range(7):  # Loose plates in the deck.
        o.tap(begin-.36+.112*i,-33.4-abs(i-3)*.8,-.5+.17*i,.8)


def signal(at,proceed):
    """Use the same lever in both directions. Only green gets a note."""
    t = time(.35)
    speed = 1.0 if proceed else .84
    metal = resonance(t*speed,[(183,.86,.038),(391,.68,.032),(735,.47,.047),
                               (1310,.41,.015),(2190,.19,.019)])
    metal += .31*noise(t,713,4830)*np.exp(-t/.008)
    side = .27 if proceed else -.13
    place(at,metal*fade(t,.0014,.06),-29.7,side,.23,.14)
    if proceed:
        electric(at,78,-26.2,side,1.91,.41)


def joint(distance,span):
    """Invert the integrated speed ramp from src/june/timing.ts.

    Distance is measured in seconds of travel at cruising speed. The
    locomotive eases up over 3.47 s, or eases down in reverse over 3.1 s.
    """
    if distance>=span/2:
        return distance+span/2
    lo,hi = 0.,1.
    for _ in range(34):
        u = .5*(lo+hi)
        if span*u**3*(1-.5*u)<distance:
            lo = u
        else:
            hi = u
    return span*(lo+hi)*.5


def induction():
    # Much shorter than the electric piano, a spun-up bank of slightly
    # detuned oscillators opens on the offbeats. The delay runs along
    # the opposite rail at one dotted eighth.
    bars = (
        (4.30,6.78,(62,66,69,76),-32.3),
        (6.78,8.98,(59,66,69,74),-31.5),
        (8.98,11,(59,62,67,74),-30.8),
        (19,21,(59,62,66,71),-32.1),
        (21,23,(59,64,67,74),-31.4),
        (39.80,41.62,(59,62,67,74),-32.8),
        (41.62,43.24,(61,64,69,76),-32.2),
        (50.42,52,(62,67,71,74),-33.7),
        (53.49,55.60,(61,64,69,76),-33.5),
    )
    for i,(at,end,chord,level) in enumerate(bars):
        offbeats(at,end,chord,level,i)


def offbeats(at,end,chord,level,i):
    beat = (end-at)/4
    order = (0,2,1,2,3,2) if i%2==0 else (1,2,3,1,2,1)
    for k,step in enumerate((.50,.76,1.51,2.49,2.74,3.51)):
        t = time(.37)
        f = hz(chord[order[k]])
        phi = TAU*f*(t+.00083*(1-np.exp(-t/.016)))
        voice = np.zeros_like(t)
        for h in range(1,1+min(int(6400/f),16)):
            cutoff = 1100+3740*np.exp(-t/.039)
            strength = (1+.67*math.sin(h*1.43))/(h**.98*(1+(h*f/cutoff)**2))
            voice += strength*(np.sin(phi*h)+.63*np.sin(phi*h*1.0067+.14))
        x = voice*np.exp(-t/.087)*fade(t,.004,.13)
        side = (.33-.106*k)*(-1)**i
        db = level-(0,2,1,.3,1.7,1.2)[k]
        place(at+step*beat,x,db,side,.08,.17)
        place(at+(step+.75)*beat,x,db-9.4,-side*1.4,.11,.36)


def rails():
    signal(3.60,True)
    # A small flywheel under tension. The pitch climbs, then its motion
    # becomes the paired piston beat. Keep the centre free for the bass.
    # It leaves with the desk, as the bridge comes between.
    t = time(3.94)
    ramp = mapped_duration(4.3,3.47)
    u = smooth(t/ramp)
    f = (51.8+20.8*u)*(1+.013*o.drift(t,5))
    phase = TAU*np.cumsum(f)/SR
    hum = .76*np.sin(phase)+.47*np.sin(phase*2+.31)+.23*np.sin(phase*4+.87)
    air = noise(t,94,480)+.27*noise(t,563,2270)
    wobble = .74+.23*np.cos(TAU*np.cumsum(4*u)/(SR*mapped_duration(4.3,1)))
    steam = (.65*hum+.51*air)*wobble
    place(4.30,steam*fade(t,.35,1.21),-30.3,-.09+.39*u,.17,.24)
    # These are physical wheel contacts, separate from the musical pulse.
    # Each pair of wheelsets travels the same distance through the
    # motion ramp, then crosses 4.4 joints per second at full speed.
    o.tap(4.30,-32.6,-.19,.63)
    for i in range(18):
        for wheel in range(2):
            dt = joint(.045+.25*i+.056*wheel,3.47)
            u = smooth(dt/3.47)
            t = time(.174)
            r = uniform(.95,1.08)
            flange = resonance(t*r,[(148,.73,.041),(286,.91,.033),
                                     (781,.53,.019),(1542,.22,.023)])
            flange += .31*noise(t,710,3320)*np.exp(-t/.009)
            side = -.27+.44*u+.06*wheel
            level = -32.3+1.7*u-wheel*3.72-4*max(0,dt-4.83)
            if 8.2<4.30+dt<9.5:  # The bridge and its steam cover these.
                continue
            place(4.30+dt,flange*fade(t,.0018,.049),level,side,.24,.1)


def station():
    # Two beats of air around the racket shots. The bass keeps moving,
    # while the upper instruments wait for each table bounce to answer.
    for i,(root,chord,lift) in enumerate((
        (33,(45,52,59,62),.59),(38,(50,57,64,66),-.97),
        (30,(42,50,57,62),.76),(31,(43,50,59,66),.12),
        (35,(47,54,62,69),1.25),(40,(52,59,62,67),2.47),
    )):
        at = 11+i*2
        carriage(at,at+2,root,chord,lift,turn=i in (0,3,5))
        if i in (0,3):
            wind(at-.041,64 if i==0 else 67,-30.5,1.54,False)
            piano(at+.019,69 if i==0 else 71,-26.9,-.15,1.97,.58)
            ribbon(at+.32,76 if i==0 else 74,-33.8,1.95,.33)
        if i in (2,4,5):
            for k,key in enumerate((chord[1],chord[2],chord[3],chord[2])):
                harp(at+.35+.44*k,key+12,-34.9+lift,.39-k*.22,1.44)
    for at,key in ((12.74,73),(13.06,74),(13.53,69),(14.36,66)):
        electric(at,key,-28.2,-.13,1.15,.39)
    for i,(at,key) in enumerate(zip((15.23,15.73,15.98,16.54,16.79),may.THEME)):
        piano(at,key,-25.1-.59*i,-.11,1.68)
        electric(at+.025,key+12,-32.8-i*.56,.33-i*.13,.86)
    # Pass the station melody up to the high violins as the camera
    # crosses the moving roof.
    for i,(at,key) in enumerate(zip((18.93,19.68,19.95,20.71,21.01),CALL)):
        electric(at,key,-26.4+.38*i,-.09,1.64)
        wind(at-.024,key-12,-30.7+.3*i,(.78,.37,.77,.4,1.49)[i])
        strings(at-.15,(1.15,.79,1.19,.77,2.08)[i],key,-32.1+.6*i,-.22,.19,.36,.43,4)
    horn(20.88,59,-29.8,2.61)
    section(22.74,1.73,(45,52,59,62),-30.5,.6,.58)
    for i,key in enumerate((81,78,76,74,69)):
        at = 22.25+.348*i
        piano(at,key,-26.3-i*.35,-.14,1.64)
        harp(at+.036,key,-29.9-i*.52,.33,1.72)
    axle(23,33,-26.3,.49)
    axle(23.75,45,-30.1,.28)


def scoreboard():
    # The first few flaps travel together. Then each leaf gets one
    # chance to land against the padded bar, from left to right.
    for row,(start,end) in enumerate(FLAPS):
        for col in range(10):
            stop = start+(end-start)*(.39+.61*(col/9)**1.3)
            count = 4+(col+row)%3
            for k in range(count):
                u = k/(count-1)
                at = start+(stop-start)*u+.01*(col%3)*(1-u)
                side = -.56+.112*col
                rate = uniform(.91,1.09)*(1-.09*row)
                t = time(.125)
                leaf = resonance(t*rate,[(295,.64,.021),(632,.55,.017),
                                         (1019,.46,.009),(1773,.25,.011)])
                leaf += .62*noise(t,798,4752)*np.exp(-t/.0048)
                level = -41.5+3.1*u+uniform(-1,.9)
                place(at,leaf*fade(t,.00074,.034),level,side,.16,.27)
        o.tap(end,-31.8,.39,.64)
    # Reuse April's ball shell frequencies and give it the softer,
    # shorter return of the station's wood and glass.
    for i,hit in enumerate(CONTACTS):
        for bounce,at in enumerate((hit,(14.20,15.03)[i])):
            t = time(.218)
            r = (1.024,.965)[i]
            x = resonance(t*r,[(1465,.46,.007),(2587,.61,.011),(3710,.29,.006)])
            if bounce:
                x *= .69
                x += resonance(t*r,[(199,.48,.036),(373,.51,.031),(639,.31,.024)])
            else:
                x += resonance(t*r,[(487,.35,.018),(748,.73,.013),(1028,.53,.019)])
            x += .46*noise(t,944,6350)*np.exp(-t/.0032)
            side = (.36-.72*i)*(1-.75*bounce)
            place(at,x*fade(t,.00063,.06),-25.4-3.7*bounce,side,.19,.46)
    crossing(23.31,1.42,1,-33.3,.46)
    o.air(22.66,1.72,-38.4,126,700,.16,.69,.88,.28)


def crossing(center,duration,direction,level,width):
    # pass_by subtracts half the span before placing its signal. Keep
    # the start on the cue sheet and shorten the physical air sweep.
    start = center-duration/2
    span = mapped_duration(start,duration)
    a.pass_by(start+span/2,span,direction,level,width)


def suspension():
    # The brakes carry the pulse. The last long notes hang over the
    # train when it stops. The return to D waits for the proof scene.
    section(23.81,2.87,(43,50,59,66),-33.4,.72,.87)
    section(25.63,3.89,(45,52,59,62),-33.6,.74,1.26)
    piano(24.17,59,-27.8,-.12,2.19,.43)
    wind(24.24,54,-32.8,1.19,False)
    for i,(at,key) in enumerate(((24,31),(24.75,43),(25,38),(25.56,43),
                                 (26.18,33),(27.06,40),(27.45,45),(28.14,40))):
        axle(at,key,-27.9-i*.41,.47 if i<5 else .56)
    piano(25.86,52,-28.2,-.17,2.68)
    wind(26.26,59,-33.5,1.49,False)
    piano(27.58,50,-29.3,-.18,1.96)
    section(28.32,3.98,(35,47,50,54),-33.7,.94,1.18)
    bass(28.8,35,-28.7,2.36)
    ribbon(28.54,59,-35.1,3.73,-.28)
    section(31.06,3.34,(40,47,50,54),-34.1,1.1,.98)
    for i,note in enumerate((47,54,47,50,47,52,47,50,47)):
        electric(28.8+.665*i,note,-31.2-i*.19,.13,1.18,.18)
    piano(30.52,54,-28.6,-.11,2.16)
    piano(32.07,52,-28.2,-.09,2.4)
    section(33.08,3.12,(45,52,59,62),-33.4,.82,1.04)
    wind(33.41,57,-32.4,1.68,False)
    ribbon(33.73,64,-34.1,2.41,-.14)


def brake():
    signal(25.54,False)
    stop = mapped_duration(25.7,3.1)
    t = time(stop)
    v = 1-smooth(t/stop)
    phase = TAU*np.cumsum(45+28*v)/SR
    tread = np.sin(phase)+.54*np.sin(2.012*phase)+.31*np.sin(4*phase)
    x = (.54*tread+noise(t,105,646)+.24*noise(t,672,1930))*np.sqrt(v)
    place(25.70,x*fade(t,.34,.47),-34.1,.09+.21*v,.21,.17)
    for i in range(6):
        dt = 3.1-joint(1.50-.25*i,3.10)
        t = time(.219)
        rim = resonance(t,[(156,.67,.048),(291,.93,.039),(799,.34,.021)])
        grit = .23*noise(t,710,2920)*np.exp(-t/.011)
        place(25.7+dt,(rim+grit)*fade(t,.0017,.091),-35-i*.84,.18,.13,.13)
    o.tap(28.80,-32.4,.16,1.09)
    for side in (-.26,.31):
        o.air(28.31,2.37,-41.4,621,4860,side,.49,1.81,.22)
        o.air(28.75,1.52,-43.7,157,1052,side,.24,.99,.26)
    o.air(33.8,2.2,-39.3,310,2530,-.19,1.36,.81,.38)


def tessellate(at,end,notes,level,turn=1):
    """A repeated pitch cell viewed from each side of the moving surface."""
    order = (0,2,1,3,2,0,3,1)
    for i in range(16):
        u = i/16
        side = math.sin(TAU*u)*turn
        n = notes[order[i%8]]
        f = hz(n+12+12*(i%4==3))
        t = time(.63)
        phase = TAU*f*(t+.00021*(1-np.exp(-t/.02)))
        glint = np.sin(phase+.73*np.exp(-t/.062)*np.sin(phase*1.99))
        x = glint+.31*np.sin(phase*2.011)*np.exp(-t/.048)
        db = level-(0,3.4,1.4,4.3)[i%4]+.67*side
        place(at+(end-at)*u,x*np.exp(-t/.115)*fade(t,.003,.26),db,.57*side,.12,.39)


def preprint():
    # Drifting rings of heat settle on two pitches. Three bars shorten
    # under a sustained line, until the melody runs at double speed.
    for i,(at,end,root,chord,melody) in enumerate((
        (35,37.44,38,(50,57,64,66),(74,76,78)),
        (37.44,39.80,35,(47,54,62,69),(81,78,76)),
        (39.80,41.62,31,(43,50,59,66),(74,69,71)),
        (41.62,43.24,33,(45,52,61,67),(76,73,69)),
    )):
        carriage(at,end,root,chord,(.64,.84,1.6,1.97)[i],turn=i%2)
        tessellate(at+.014,end,chord,-36.6+.9*i,(-1)**i)
        beat = (end-at)/4
        for k,note in enumerate(melody):
            on = at+beat*(0,1.55,2.47)[k]
            span = beat*(1.56,.94,1.53)[k]
            electric(on,note,-26.4-.57*k+.37*i,.14,1.21,.98)
            wind(on-.029,note-12,-31.3+.23*i,span+.096,False)
            if k==0:
                piano(on+.026,note,-27.8+.31*i,-.19,1.84,.56)
                ribbon(on-.13,note, -33.4+.44*i,span+.73,-.31)
    # The three reviewers' D major chord begins to ring over the
    # end of the phrase and reappears an octave lower in the lab.
    section(43.01,2.63,(50,57,64,66),-30.1,.51,.76)
    bass(43.26,38,-25.1,1.91)
    horn(43.07,62,-30.1,1.81)
    for i,key in enumerate(may.THEME):
        on = 43.24+.339*i
        electric(on,key+12,-28.5-i*.34,.31-.138*i,1.14)
        piano(on+.021,key,-27.1-i*.32,-.16,1.38,.51)
    section(44.79,2.18,(43,50,59,66),-30.4,.61,.68)
    section(46.34,2.22,(45,52,59,62),-31.9,.65,.74)
    for i,(on,key) in enumerate(zip(REVIEW,(74,78,81))):
        chime(on,-25.6-i*.26,-.14+i*.22,hz(key),.5,1.23)
        pizz(on+.011,key-12,-29.8,-.24,.54)
        strings(on-.093,2.26-i*.33,key,-32.2-.34*i,-.37+.29*i,.19,.41,.67,4)
    for i,n in enumerate((31,38,43,33,40,45)):
        axle(45.03+i*.497,n,-26.3-(i%3)*1.32,.46)
    for i,key in enumerate((78,76,74,71)):
        on = 46.22+.437*i
        harp(on,key,-27.2-.39*i,.22,1.87)
        wind(on-.012,key-12,-31.5,.57)


def heat():
    # The two pitches start out spread in a narrow band. Bring them
    # into tune while the taps speed up.
    for i,(end,key) in enumerate(zip(PROOFS,(74,86))):
        begin = end-(3.67,2.83)[i]
        span = transport(end)-transport(begin)
        f = hz(key)
        for sign in (-1,1):
            t = time(span+.83)
            u = smooth(t/span)
            cents = (1-u)*(37+16*np.sin(TAU*t*.91))*sign
            phase = TAU*f*np.cumsum(1+cents*.0005776)/SR
            x = np.sin(phase)+.19*np.sin(phase*2.003)
            place(begin,x*fade(t,span,.91),-36.1,sign*(.63-.44*u),.07,.53)
            o.air(begin,span+.19,-45.9,460,2640,sign*.41,span*.58,.49,.26)
        for k in range(22):
            u = k/22
            at = begin+(end-begin)*(1.43*u-.43*u*u)
            tone = ((59,66,71,74,78),(64,69,73,76,81))[i][k%5]
            side = (.71-.48*u)*math.sin(u*TAU*2.18)
            t = time(.33)
            ring = hz(tone+12)*uniform(.991,1.009)
            x = resonance(t,[(ring,.77,.062),(ring*.5,.31,.036),(ring*2.21,.24,.024)])
            x += .39*noise(t,1190,5790)*np.exp(-t/.004)
            place(at,x*fade(t,.0019,.13),-39.1+4.79*u,side,.17,.42)
        chime(end,-26.1+.39*i,.17-.42*i,f,.54,1.05)
        harp(end+.004,key-12,-28.8,-.14,1.96)


def laboratory():
    # The shimmer becomes a sequence of drops. Two paired figures pass
    # the station melody between electric reeds and plucked strings.
    for i,(at,end,root,chord,notes) in enumerate((
        (48,50.42,35,(47,54,62,69),(71,69,66,64)),
        (50.42,52,31,(43,50,59,66),(67,71,74)),
        (52,53.49,38,(50,57,64,66),(74,69,66)),
        (53.49,55.60,33,(45,52,61,67),(64,69,73,76)),
    )):
        lift = (.06,.93,.58,1.36)[i]
        section(at-.25,end-at+.68,chord,-32.6+lift,.56,.69)
        beat = (end-at)/len(notes)
        for k,key in enumerate(notes):
            on = at+k*beat
            axle(on,root+(0,7,12,7)[k],-28.3+lift-(0,1.38,2.14,1.81)[k],.42)
            electric(on+.021,key,-27.8+lift-.34*k,.21,1.19,.61)
            pizz(on+.52*beat,chord[(k+1)%4],-31.4+lift,-.32+.14*k,.49)
            if k==0:
                piano(on,key,-26.9+lift,-.11,1.99)
                wind(on-.024,key-12,-31.4+lift,beat*1.83,False)
            if i%2==0:
                harp(on+.34*beat,chord[k]+12,-31.4+.64*k,-.11+.21*k,1.42)
    section(55.35,3.01,(50,57,64,66),-30.9,.59,.92)
    bass(55.61,38,-25.7,2.68)
    chime(55.6,-25.9,.31,hz(86),.57,1.42)
    for i,note in enumerate((62,66,69)):
        when = 55.6+.188*i
        piano(when,note,-26.2-.82*i,-.19+.14*i,2.48,.63)
        ribbon(when-.24,note,-32.7-.41*i,2.54,-.14-.18*i)
    wind(55.55,74,-30.5,1.11)
    harp(56.73,69,-27.6,.11,1.98)
    harp(57.24,66,-28,.18,1.88)
    wind(56.87,66,-32.1,1.54,False)


def droplets():
    # The air cavity rises onto the pitch of a glass resonator.
    batches = ((50.42,51.90,(67,71,74,78,81)),
               (53.49,55.40,(69,73,76,81,83,85,88)))
    for group,(start,end,notes) in enumerate(batches):
        for i,note in enumerate(notes):
            u = i/(len(notes)-1)
            at = start+(end-start)*(1.17*u-.17*u*u)
            f = hz(note)
            side = (-1)**group*(.18+.28*u)
            t = time(.87)
            phase = TAU*f*(t-.0043*(1-np.exp(-t/.022)))
            water = np.sin(phase)+.43*np.sin(2.05*phase)
            lip = resonance(t,[(f,.49,.189),(2.005*f,.19,.081),(3.09*f,.13,.039)])
            x = water*np.exp(-t/.048)+lip+.16*noise(t,1190,5010)*np.exp(-t/.007)
            place(at,x*fade(t,.003,.17),-29.2+.31*group-2.10*u,side,.16,.42)
            harp(at+.033,note-12,-32.1,side*.6,1.47)


def fleet():
    # The lab's last D chord becomes the first pulse of the workshop.
    # Leave a beat for the pin scraping its guide.
    section(68.34,3.09,(50,57,64,66),-32.6,.91,.71)
    harp(68.45,57,-29.8,-.11,1.78)
    clav(68.73,66,-29.6,.19,.63)
    groove(69,71.12,38,(62,66,69,74),-.86)
    for i,key in enumerate((74,69,71,66)):
        at = 69+.451*i
        axle(at,38+(0,7,12,7)[i],-26.8-.27*i,.369)
        electric(at,key,-26.6-.36*i,.14,1.06,.82)
        if i%2==0:
            piano(at+.019,key-12,-28.6,-.17,1.51)
    section(70.86,2.11,(47,54,61,66),-33.4,.63,.71)
    bass(71.12,35,-28.7,1.67)
    wind(71.22,61,-31.8,.96,False)
    clav(71.85,64,-29.9,-.15,.69)
    clav(72.12,66,-29.4,.18,.59)
    # The camera pulls back. The same short line passes through eight
    # desks. Its last interval sets the spacing of the pin contacts.
    section(72.14,1.89,(43,50,59,66),-32.7,.67,.56)
    section(73.47,2.12,(45,52,59,62),-32.1,.52,.68)
    for i,key in enumerate((67,71,74,78,76,73,69,64)):
        at = 72.38+2.3*i/7
        pan = (2*i/7-1)*.68
        clav(at,key,-26.9+.15*i,pan,.69,.97)
        harp(at+.119,key+12,-32.7+.22*i,-.54*pan,1.2)
        if i%2==0:
            pulse(at,-28.2)
            axle(at,(31,38,33,40)[i//2],-26.4,.58)
    # The first four seats make D6. The remaining four answer with
    # the high notes of the train call. The last light holds on D.
    section(74.89,2.99,(50,57,64,66),-30.8,.56,.88)
    horn(75.06,57,-31.8,1.28)
    horn(76.29,62,-30.4,1.52)
    for i,(at,key) in enumerate(zip(PINS,(62,66,69,71,74,76,78,81))):
        side = (-1 if i%2==0 else 1)*(.29+.078*(i//2))
        electric(at+.009,key,-26.8+.13*i,side,.97,.71)
        pizz(at+.021,key-12,-30.5,-.46*side,.49)
        clav(at+.153,key,-31.9+.23*i,-side,.51,.37)
        if i%2==0:
            axle(at,(38,45,47,45)[i//2],-26.6,.47)
            pulse(at,-29.4)
    strings(76.14,2.13,74,-30.6,-.31,.18,.81,.68,4)
    chime(77.41,-26.1,.21,hz(86),.39,.87)
    piano(77.41,74,-26.4,-.17,2.06)
    wind(77.36,69,-31.5,1.27)
    ribbon(77.91,62,-33.9,2.21,-.32)
    harp(78.16,66,-28.2,.13,1.72)
    harp(78.49,64,-29.1,.21,1.67)


def jig():
    # The approach is a damped servomotor. The open guide rings when
    # the pin misses. A seated pin absorbs that vibration on contact.
    for at,span,side,level in ((69.51,1.61,-.15,-36.4),(71.27,.71,-.17,-39.4)):
        t = time(span)
        drive = np.sin(np.pi*t/span)
        phase = TAU*np.cumsum(117+131*drive)/SR
        rotor = .62*np.sin(phase)+.23*np.sin(3.013*phase)
        rotor += noise(t,132,931)+.43*noise(t,1190,2060)
        place(at,rotor*fade(t,.25*span,.31*span),level,side,.084,.11)
    t = time(.56)
    rim = resonance(t,[(321,.39,.067),(779,.62,.089),(1531,.69,.107),
                       (2354,.31,.046),(3587,.14,.021)])
    rim += .39*noise(t,1604,5370)*np.exp(-t/.009)
    place(71.12,rim*fade(t,.0008,.195),-26.7,-.09,.19,.17)
    o.tap(71.192,-33.9,-.07,.6)
    for i,at in enumerate(PINS):
        pan = (-1 if i%2==0 else 1)*(.29+.078*(i//2))
        t = time(.262)
        motor = (noise(t,318,1448)+.35*noise(t,1350,2370))*fade(t,.096,.073)
        place(at-.264,motor,-38.1,pan,.094,.051)
        t = time(.21)
        pin = resonance(t*uniform(.95,1.05),[(179,.48,.041),(387,.74,.025),
                                              (835,.57,.019),(1575,.34,.014)])
        pin += .52*noise(t,1262,5329)*np.exp(-t/.0041)
        place(at,pin*fade(t,.00069,.057),-26.7+uniform(-.44,.36),pan,.14,.093)
        stop = .45*noise(t,228,2182)*np.exp(-t/.007)
        stop += resonance(t,[(192,.73,.028),(498,.58,.015)])
        place(at+.046,stop*fade(t,.0018,.071),-32.1,pan,.13,.07)


def advisory():
    # One note remains from the terminal light. The bass moves down
    # as the warning comes into view. Keep the message clear of alarms.
    section(78.63,3.03,(35,47,54,62),-33.8,.93,.84)
    section(80.81,3.24,(40,47,54,55),-34,.97,.99)
    bass(79.05,35,-28.4,2.69)
    bass(81.36,40,-28.8,2.57)
    piano(79.08,54,-27.9,-.12,2.33,.42)
    wind(79.19,59,-32.6,1.78,False)
    for i,key in enumerate((47,54,47,50,47,52,47,50)):
        at = 79.18+i*.56
        electric(at,key,-30.9+(.8 if i%2 else 0),.15,1.36,.18)
        if i in (3,6):
            piano(at,key+12,-28.8,-.14,2.07,.43)
    ribbon(81.38,64,-34.4,2.77,-.34)
    # From here on the attacks beat time, and their gaps close from 0.9 to
    # 0.05 s. The bass climbs E, F, F sharp and stays on the dominant. The
    # keys carry on the figure from above and climb with every landing.
    section(83.5,1.41,(40,52,55,59),-33.3,.42,.45)
    section(84.45,1.62,(41,50,56,59),-31.9,.4,.5)
    section(85.5,2.02,(42,52,58,61),-31.7,.36,.78)
    section(86.58,2.33,(42,55,58,64),-30.1,.7,.8)
    climb = (47,53,56,54,52,55,58,55,61,58,64,61,67,64,70,67,73,70,76,73,79,76,82,79,85,88)
    landings = [at for at in ATTACKS if at>83.7]
    assert len(landings)==len(climb)
    for i,(at,key) in enumerate(zip(landings,climb)):
        rise = i/(len(climb)-1)
        electric(at,key,-29.4+2*rise,.24-.38*(i%2),1.3-.85*rise,.4+.5*rise)
        clav(at+.006,key-12,-33.5+3*rise,-.2+.34*(i%2),.62-.3*rise,.3+.55*rise)
        pulse(at,-29.4+.9*rise,.12-.24*(i%2))
        if at<89.6 and i%2==0:
            root = 40 if at<84.4 else 41 if at<85.6 else 42
            axle(at,root-12,-27.6+1.3*rise,min(1.1,2.1*(landings[i+2]-at)))
    # One long bow on the dominant. Each new voice enters higher, closer to
    # the last, and all of them press on to the cut. Nothing resolves.
    for at,key,level,pan in ((86.11,42,-27.7,.31),(86.6,61,-29.7,-.38),(87.38,67,-29.6,.29),
                             (88.0,70,-29.5,-.2),(88.51,73,-29,.36),(88.92,76,-28.5,-.33),
                             (89.25,79,-28,.22),(89.51,82,-27.8,-.12)):
        strings(at,CUT+.45-at,key,level,pan,.2,.86*(CUT-at),.12,4)
    bass(85.69,30,-26,2.6)
    bass(87.41,30,-25.8,1.9)
    bass(88.53,30,-25.5,1.5)
    bass(89.263,30,-25.5,1.3)


def second_try():
    # The robot touches the rim again, more gently than at 71.12.
    t = time(.42)
    rim = resonance(t,[(327,.42,.058),(794,.57,.071),(1557,.42,.076),(2391,.14,.031)])
    rim += .22*noise(t,1204,3900)*np.exp(-t/.008)
    place(72.22,rim*fade(t,.0011,.16),-32.4,-.05,.19,.17)


def in_vain():
    # Five small toggles, each pressed and back 0.28 s later, before the
    # big one at 4.90 holds.
    for i in range(5):
        for dt,level in ((0,-36.5),(.28,-39.5)):
            t = time(.09)
            click = resonance(t*uniform(.96,1.05),[(612,.62,.011),(1390,.51,.009),(2640,.2,.006)])
            click += .5*noise(t,1300,5200)*np.exp(-t/.003)
            place(2.55+i*.41675+dt,click*fade(t,.0006,.03),level,-.17,.15,.05)


def cloth(at,span,level,side):
    """Cloth dragged across the wooden machine bed in small creases."""
    t = time(span)
    u = t/span
    motion = .71+.22*o.drift(t,16)+.095*o.drift(t,81)
    lint = noise(t,237,1170)+.39*noise(t,1080,4370)+.13*noise(t,3300,5910)
    pressure = (.77+.22*np.sin(TAU*u*1.3))*motion
    place(at,lint*pressure*fade(t,.23*span,.37*span),level-1.5,side*(1-1.48*u),.079,0)


def workroom():
    # An unscored room. Air moves over a motor casing at the far wall.
    # A sleeve brushes the table as the worker positions the material.
    for side in (-.64,.64):
        t = time(15.22)
        air = noise(t,92,389)+.71*noise(t,346,1162)+.38*noise(t,1370,3870)
        movement = .84+.12*o.drift(t,.89)+.056*o.drift(t,9.4)
        place(66.52,air*movement*fade(t,.91,1.17),-34.9,side,.071,0)
    t = time(15.04)
    vent = noise(t,80,151)+.62*noise(t,238,301)+.32*noise(t,452,677)
    place(66.53,vent*(.87+.12*o.drift(t,2))*fade(t,.88,1.22),-36.9,.03,.047,0)
    cloth(68.08,.73,-29.4,.19)
    cloth(69.01,.53,-31.3,-.08)
    cloth(76.29,.67,-30.8,-.12)
    cloth(77.30,1.14,-30.3,.13)
    cloth(79.08,.41,-34.3,-.11)


def machine():
    # A cabinet motor speeds up under the pedal and coasts down as the
    # foot lifts. No concert hall send on the motor, housing or needle.
    t = time(6.74)
    cycle = TAU*4*(t-.23)
    speed = .57+.43*smooth(t/.27)-.81*smooth((t-6.23)/.49)
    phase = TAU*np.cumsum(102.6*speed)/SR+.13*np.sin(cycle)
    motor = .34*np.sin(phase)+.17*np.sin(3.02*phase)+noise(t,136,730)
    motor += .42*noise(t,850,2350)*(.71+.28*np.sin(cycle+.53))
    place(69.57,motor*(.82+.17*np.cos(cycle))*fade(t,.29,.49),-30.5,.19,.079,0)
    for at in STITCHES:
        rate = uniform(.96,1.05)
        side = .17+uniform(-.024,.027)
        level = -26.9+uniform(-1.1,.74)
        # These contacts follow stitchAt in src/june/timing.ts. The
        # crank rises, the needle bottoms out, then the feed advances.
        t = time(.166)
        needle = resonance(t*rate,[(237,.49,.016),(453,.53,.023),(912,.47,.014),
                                   (1878,.21,.012),(3210,.12,.006)])
        needle += .57*noise(t,641,5560)*np.exp(-t/.0058)
        place(at+.125,needle*fade(t,.00096,.061),level,side,.065,0)
        lint = noise(t,365,2780)*np.exp(-t/.037)
        place(at+.183,lint*fade(t,.006,.054),level-6.2,side,.061,0)
        hook = resonance(t*rate,[(147,.84,.017),(334,.71,.022),(648,.51,.011)])
        hook += .55*noise(t,581,3260)*np.exp(-t/.0071)
        place(at,hook*fade(t,.0014,.07),level-1.76,side-.06,.084,0)
        guide = noise(t,718,4960)*np.exp(-t/.0049)
        place(at+uniform(.039,.046),guide*fade(t,.0013,.066),level-10.4,side,.058,0)
    # The camera is close to the worker. One dry double contact at
    # the recording light, with the softer catch inside the housing.
    for dt,level in ((0,-25.7),(.037,-30.6)):
        t = time(.12)
        shell = resonance(t,[(264,.42,.017),(673,.63,.009),(1216,.41,.007)])
        shell += .65*noise(t,1350,5870)*np.exp(-t/.004)
        place(73.06+dt,shell*fade(t,.00081,.031),level,-.24,.043,0)
    o.tap(75.80,-26.9,.17,1.05)
    o.tap(75.96,-33.1,.14,.68)



def pane():
    # The microphone passes the glass before the ear picks up a note.
    # Air from the room and rain outside share a quiet half-second.
    for side in (-.7,.7):
        t = time(5.78)
        splatter = noise(t,238,1028)+.7*noise(t,1040,2960)+.33*noise(t,2820,5940)
        gust = .91+.19*o.drift(t,2.1)+.081*o.drift(t,13)
        place(79.06,splatter*gust*fade(t,1.12,2.68),-35.2,side,.088,0)
    for _ in range(94):
        at = uniform(79.34,83.21)
        t = time(.083)
        bead = noise(t,uniform(390,850),uniform(1810,4430))*np.exp(-t/uniform(.004,.012))
        place(at,bead*fade(t,.0015,.033),uniform(-49.9,-42.4),uniform(-.82,.82),.101,0)
    # The worker, recording light and headline are now out of frame.
    # D and A hang under the view of the city. F sharp answers on the lamp.
    strings(80.38,3.47,50,-34.2,-.25,.13,.91,1.48,3)
    piano(80.52,57,-30.8,-.18,3.02,.31)
    wind(80.97,64,-33.9,1.63,flute=False)
    strings(81.16,2.71,57,-34.7,.18,.14,.84,1.15,3)
    piano(81.66,66,-30.3,.12,2.36,.32)
    harp(82.21,62,-31.7,.21,1.91)


def lamp():
    # A physical switch on the next desk. The cabinet and loose shade
    # move together, then the brighter upper modes settle on their own.
    t = time(.41)
    body = resonance(t,[(166,.58,.047),(364,.71,.039),(694,.46,.022),
                        (1328,.26,.017),(2193,.19,.021)])
    spring = .45*noise(t,680,4920)*np.exp(-t/.006)
    place(81.34,(body+spring)*fade(t,.0011,.086),-26.1,.21,.19,.09)
    o.tap(81.39,-31.6,.18,.54)


def silicon():
    # Answer the lamp's piano notes with the station melody. One
    # sustained strand at first. The first conducting trace is a pulse.
    section(82.71,2.37,(47,54,62),-34.5,.98,.67)
    ribbon(82.81,66,-34.7,2.12,-.21)
    harp(83.25,59,-29.6,-.08,1.94)
    piano(83.82,66,-27.9,.12,1.86)
    chime(84.25,-26.9,-.12,hz(74),.41,1.18)
    carriage(84.25,86.50,31,(43,50,59,66),.89)
    for i,key in enumerate((62,64,66,69)):
        at = 84.25+.5625*i
        electric(at,key,-27.3+.39*i,.16,1.28,.79)
        wind(at-.018,key,-32.5+.47*i,.71,False)
        harp(at+.26,key+12,-32.1+.48*i,-.29+.14*i,1.59)
    # The traces fan out. Each pass carries the rhythm to a new octave.
    for i,(at,root,chord) in enumerate(((86.50,38,(50,57,64,66)),
                                        (88.00,35,(47,54,62,69)))):
        section(at-.23,2.13,chord,-31.1+1.05*i,.58,.63)
        bass(at,root,-25.1+.57*i,1.79)
        tessellate(at+.024,at+1.50,chord,-34.7+.69*i,(-1)**i)
        for k,key in enumerate((chord[1],chord[2],chord[3])):
            on = at+.5*k
            n = key+12
            piano(on,n,-26.6+.36*i-k*.31,-.12,1.67)
            strings(on-.15,1.04,n,-32+.64*i,-.24,.12,.37,.46,4)
            axle(on+.249,root+(7,12,7)[k],-29.8+.61*i,.26)
    section(89.23,1.52,(45,52,61,67),-31.3,.47,.66)
    bass(89.5,33,-26.4,1.14)
    horn(89.31,57,-30.3,1.14)
    # The five station pitches return at the chip. The last note lands
    # on the lit city, leaving D and A ringing under the neural traces.
    for i,(dt,key) in enumerate(zip((0,.207,.394,.582,.75),CALL)):
        harp(89.50+dt,key,-27.4+.41*i,.31-.13*i,2.03)
        electric(89.50+dt,key-12,-29.5-.34*i,.12,1.44,.52)
    section(90.07,2.44,(38,50,57,64,66),-29.9,.46,.87)
    piano(90.25,62,-24.6,-.12,2.41,.58)
    wind(90.25,74,-30.4,1.91)
    horn(90.08,57,-30.1,2.09)
    ribbon(90.16,69,-33.8,2.11,-.26)


def traces():
    # Follow the chip's last sustained chord into two moving traces.
    # The two oscillators start together, then spread across the room.
    for i,side in enumerate((-.63,.63)):
        t = time(1.89)
        u = smooth(t/1.7)
        phase = TAU*hz((69,74)[i])*np.cumsum(1+.0031*np.sin(TAU*t*3.7))/SR
        flutter = np.sin(TAU*(2.14*t+1.46*t*t)+i*np.pi)
        wave = np.sin(phase+.33*np.sin(phase*1.99))+.21*np.sin(2.013*phase)
        x = wave*(.76+.21*flutter)*fade(t,.87,.73)
        place(112.50,x,-32.1-i*.35,side*u,.083,.51)
    section(113.13,2.36,(47,54,62,69),-32.7,.81,.58)
    axle(113.72,35,-26.9,.71)
    for i,note in enumerate((71,74,76,78)):
        at = 113.80+.296*i
        electric(at,note,-27.7-.38*i,.13,1.17,.69)
        clav(at+.15,note+12,-34.8,.39-i*.17,.46)
    # The keys keep the pulse behind the recording. Each word resolves
    # on an existing note, so there is only one audible clock.
    for i,(at,end,root,chord,keys) in enumerate((
        (115,116.59,31,(43,50,59,66),(67,71,74)),
        (116.59,118.17,38,(50,57,64,66),(69,74,76)),
        (118.17,119.72,40,(52,59,62,67),(71,76,79)),
    )):
        beat = (end-at)/4
        section(at-.22,end-at+.64,chord,-33.1+.68*i,.52,.66)
        for k,key in enumerate(keys):
            when = at+(0,1.5,2.5)[k]*beat
            pulse(when,-30.2-k*.83)
            axle(when,root+(0,7,12)[k],-27+.49*i-.73*k,beat*.93)
            electric(when+.017,key,-27.4+.43*i-.27*k,-.19,1.11,.81)
            clav(when+beat*.5,key-12,-30.5+.38*i,.24,.57)
            if k==0:
                piano(when+.022,key,-29.1+.55*i,-.12,1.66)
                wind(when-.017,key-12,-31.5+.37*i,.89,False)
        ribbon(at+.47,chord[2]+12,-34.6+.68*i,1.62,.34)
    section(119.43,1.78,(43,50,59,62),-31.4,.53,.69)
    section(120.62,1.83,(45,52,61,67),-30.2,.49,.69)
    # First snow traces the same rising line that crossed the train
    # signal. Let the high D catch the crest and leave E underneath it.
    for i,(key,on) in enumerate(zip((67,69,71,74,76,81),(119.72,120.09,120.46,120.83,121.20,121.57))):
        pulse(on,-29.2+.37*i)
        axle(on,(31,38,43,33,40,45)[i],-26.7+.28*i,.34)
        clav(on,key,-27.3+.37*i,-.25,.86,.84)
        harp(on+.182,key+12,-31.4+.51*i,.19,1.53)
        strings(on-.12,.98,key,-32.4+.64*i,-.28,.21,.35,.42,4)
        if i in (0,3):
            horn(on-.06,key-12,-30.6+.56*i,1.28)
    section(121.79,2.76,(38,50,57,64,66),-28.7,.47,.98)
    # The two oscillators from the first traces arrive at the same
    # pitch. Their upper sidebands recede together under the flute.
    for side in (-.52,.52):
        t = time(2.86)
        open_up = smooth(t/1.06)
        phase = TAU*hz(74)*np.cumsum(1+side*.014*(1-open_up))/SR
        upper = np.sin(phase*2+.38*open_up*np.sin(phase))
        x = (.68*np.sin(phase)+.38*upper)*(1+.12*np.cos(TAU*5.5*t))
        place(120.94,x*fade(t,1.06,1.68),-32.6,side*(1-.51*open_up),.13,.59)
    electric(122,86,-27.3,.24,1.5,.54)
    bass(122,38,-24.6,2.02)
    piano(122,74,-24.1,-.17,2.37,.57)
    wind(122,78,-30.9,1.81)
    horn(121.87,57,-30.1,2.19)
    ribbon(121.96,76,-34.9,2.46,-.22)
    for i,key in enumerate((62,69,74,76,78)):
        harp(122+.074*i,key,-29.3-.47*i,-.26+.14*i,2.34)


def decoding():
    # Follow four pulses across the stereo field from sensor to CRT.
    # A bowed harmonic comes into tune at each word, without a key strike.
    for at,key in zip(DECODED,(71,69,76,76)):
        t = time(1.38)
        u = smooth(t/.72)
        f = hz(key+12)*(1-.027*(1-u)**2)
        phase = TAU*np.cumsum(f)/SR
        x = np.sin(phase)+.22*np.sin(phase*1.999)+.49*np.sin(phase*.50)
        place(at-.72,x*fade(t,.72,.66),-33.3,.47-.61*u,.10,.46)
    # A wash of upper harmonics opens as the windmill turns white.
    for i,key in enumerate((79,83,86,88)):
        t = time(2.17)
        f = hz(key)
        x = np.sin(TAU*f*t)+.48*np.sin(TAU*f*1.0032*t)
        place(119.58+.113*i,x*fade(t,.61,1.56),-39.4-.61*i,(-1)**i*.42,.11,.48)


def expanded():
    # All existing railway, racket, proof and lab onsets are scheduled
    # before the acoustic reflections. Only the tempo changes.
    older = ((501,route),(502,rails),(503,station),(504,scoreboard),
             (515,suspension),(506,brake),(507,preprint),(508,heat),
             (509,laboratory),(510,droplets),(514,induction),(521,current))
    parts = tuple((seed,reprise(track)) for seed,track in older)
    parts += ((519,switchboard),(520,switches),(522,fleet),(523,jig),
              (524,advisory),(528,yard),(529,relays),(530,gauge),(531,billow),
              (532,second_try),(533,in_vain))
    times = (-2,2,5,8,13,17,21,24.4,26,28,32,36,38,40,47,52,58,63,67,69,71,75,77,79,83,87,90,92)
    width = (.97,.9,.89,1.15,.91,1.06,1.11,1.21,1.06,1.13,.87,1.09,1.21,.91,.83,1.17,1.14,1.04,1.17,
             .96,.89,1.18,1.14,.87,.86,1.02,.93,.93)
    return a.perform(START,92,parts,times,width)


class Locomotive:
    """Dry location recordings. Levels are per channel at the final master."""

    def __init__(self,mix,first,trim):
        self.mix = mix
        self.first = first
        self.trim = trim
        self.audio = {}

    def span(self,at,n):
        i = round((at-self.first)*SR)
        assert i>=0 and i+n<=len(self.mix)
        return self.mix[i:i+n]

    def duck(self,at,duration,db,attack,release):
        t = time(duration)
        self.span(at,len(t))[:] *= amp(-db*fade(t,attack,release))[:,None]

    def play(self,at,clip,offset,length,level,pan,attack,release,
             rate=1.,band=(55,7500),level_at=None):
        if clip not in self.audio:
            path = ROOT / "art/june/rail" / (clip+".flac")
            pcm = subprocess.check_output(["ffmpeg","-v","error","-i",str(path),
                                           "-ar",str(SR),"-ac","1","-f","f32le","-"])
            self.audio[clip] = np.frombuffer(pcm,"<f4")
        pcm = self.audio[clip]
        t = time(length)
        # Source is band limited. A slower wheel also has a lower pitch.
        idx = (offset+t*rate)*SR
        i = idx.astype(int)
        assert i[0]>=0 and i[-1]+1<len(pcm)
        x = o.band(pcm[i]+(pcm[i+1]-pcm[i])*(idx-i),*band)
        rms = math.sqrt(np.mean(x*x))
        x *= fade(t,attack,release)*amp(level-self.trim)/rms
        if level_at:
            x *= amp(level_at(at+t))
        p = pan if np.isscalar(pan) else np.linspace(*pan,len(t))
        target = self.span(at,len(t))
        target[:,0] += x*np.sqrt(1-p)
        target[:,1] += x*np.sqrt(1+p)

    def departure(self,leave,ramp,duration,db=0):
        # Start with one long exhaust stroke, then shorten the interval
        # between strokes in proportion to the crank's angular velocity.
        self.duck(leave-.53,duration+.63,2.9,.59,.94)
        self.play(leave-.39,"valve",0,.74,-29+db,-.19,.05,.48)
        self.play(leave+.01,"rolling",.12,duration-.01,-23+db,(-.22,.37),.61,1.08,
                  .93,(44,4600))
        strokes = (.024,.49,.94,1.36,1.78)
        for k in range(19):
            dt = joint(.226*k,ramp)
            if dt>duration-.26: break
            speed = smooth(dt/ramp)
            rate = .74+.55*speed
            tail = 10*smooth((dt-duration+1.27)/1.25)
            self.play(leave+dt,"exhaust",strokes[k%5],.366/rate,
                      -24.9+db-.94*(k%2)-tail,-.24+.53*speed,.025,.127,
                      rate,(78,3950))

    def approach(self,cues):
        """The full-size engine, from the far end of the yard to the station."""
        clock = np.array([p["at"] for p in cues["path"]])
        far = np.maximum(8,[p["distance"] for p in cues["path"]])
        steam,clear,end = cues["cues"]["steam"],cues["cues"]["to"],27.9
        distance = lambda at: np.interp(at,clock,far)
        indoors = lambda at: 7.5*smooth((np.asarray(at)-steam-.1)/(clear-steam))
        near = lambda at: -11.5*np.log10(distance(at)/12)-indoors(at)
        bright = lambda at: -25*np.log10(distance(at)/12)-indoors(at)*1.2
        self.duck(24.1,3.6,2.1,1.5,1.4)
        # One take is shorter than the scene, so a second overlaps it.
        for on,offset,length,rate in ((15.7,.12,6.7,.86),(21.6,.35,end-21.6,.97)):
            into = .9 if on>20 else 1.3
            self.play(on,"rolling",offset,length,-24.6,(-.12,.1),into,.8,rate,(42,820),near)
            self.play(on,"rolling",offset,length,-28,(-.05,.3),into,.8,rate,(820,6800),bright)
        # A stroke for every puff of smoke in the picture.
        strokes = (.024,.49,.94,1.36,1.78)
        first = cues["cues"]["bar"]-5*.225
        for k in range(int((end-.3-first)/.225)):
            at = first+.225*k
            side = float(np.interp(at,clock,[max(-.1,min(.62,p["side"])) for p in cues["path"]]))
            accent = (1.4,-1.2,.3,-1.5)[(k-5)%4]-2.6*(at<first+.7)
            top = 1500+3300*smooth((60-distance(at))/48)
            self.play(at,"exhaust",strokes[k%5],.262,-24.8+accent+float(near(at)),side*.7,
                      .012,.12,1.16,(66,float(top)))
        self.play(steam-.05,"valve",0,1.52,-27.4,(-.3,.24),.09,.86,.96,(150,6300))

    def arrival(self,red,brake,halt):
        # Let the approaching wheels lead the cut back to the train.
        self.duck(red-2.04,halt-red+3.87,3.3,.75,1.67)
        self.play(red-1.97,"rolling",3.43,brake-red+2.74,-21.8,(-.14,.13),.75,.59)
        self.play(brake-.26,"rolling",7.14,halt-brake+.29,-23.2,(.07,.22),.42,1.43,
                  .87,(55,3800))
        # Two wheelsets catch at different pitches. Keep the final metal
        # scrape and joint knock in their original order at the last turn.
        self.play(brake,"steel",.72,1.94,-24.7,-.08,.14,.29)
        self.play(brake+.43,"steel",2.93,halt-brake-.36,-26.9,.27,.28,.23,
                  .73,(132,5800))
        self.play(halt-1.62,"steel",6.19,2.02,-24.2,.18,.17,.32)
        # Slack goes out of the coupling before the driver vents the line.
        self.play(halt-.056,"steel",7.75,.34,-25.7,.14,.012,.21,.65,(69,3910))
        self.play(halt+.066,"valve",.01,1.89,-29.8,.17,.086,1.32,.81,(160,5330))


def dub_train(x,trim):
    train = Locomotive(x,START,trim)
    train.departure(transport(4.3),mapped_duration(4.3,3.47),16.75-transport(4.3))
    train.approach(CUES)
    train.arrival(transport(25.54),transport(25.70),transport(28.80))


def chapter():
    # Close the entire musical bus, including its reverb, before the
    # worker appears. The same dry machine pattern runs in real time.
    x = np.zeros(((LENGTH-START)*SR,2))
    # It breaks off at the wheel. Half a second of the hall is left.
    stop = round((CUT+.5-START)*SR)
    x[:stop] = expanded()[:stop]
    t = time(.5)
    x[stop-len(t):stop] *= (amp(-14*smooth(t/.07))*smooth((.5-t)/.43))[:,None]
    # Keep the globe out of the music reverberation and automation.
    # Its direct path and reflections are already at playback level.
    globe = runpy.run_path(str(HERE/"june-globe.py"))["globe"]()
    x[(78-START)*SR:][:len(globe)] += globe*amp(-4.8)
    room = a.perform(65,83,((512,workroom),(513,machine)),(65,68,74,79,83),
                     (.92,.93,.91,.94,.93))
    at = (65+ROOM_SHIFT-START)*SR
    x[at:at+len(room)] += room
    del room

    # Move the window and Jalapeño together. Keep the chip's last
    # chord ringing into the next shot, including the whole hall tail.
    chip = a.perform(78,95,((518,pane),(516,lamp),(517,silicon)),
                     (78,80,81,83,86,89,91,92,95),(.94,1.09,.91,.88,1.05,1.19,1.04,.96,.96))
    chip[:SR] = 0
    at = (78+ROOM_SHIFT-START)*SR
    x[at:at+len(chip)] += chip
    del chip
    lab = a.perform(111,LENGTH,((526,traces),(527,decoding)),
                    (111,113,115,118,121,122,124),(1,1.17,.91,.96,1.19,1.13,.98))
    lab[:round(1.5*SR)] = 0
    x[(111-START)*SR:] += lab
    return x


def verify(path,previous):
    audio = j.decoded(path)
    assert len(audio)==END*SR and np.isfinite(audio).all()
    if path==WAV:
        prefix = round((JUNE+START+a.PICKUP-a.START)*SR)
        assert np.array_equal(audio[:prefix],previous[:prefix])
    for name,source in ((path.name,["-i",str(path)]),
                        ("June",["-ss",str(JUNE),"-i",str(path)])):
        loudness,lra,peak = o.meter(source)
        print(f"{name}  {loudness} LUFS  {lra} LU LRA  {peak} dBTP")
        assert -19.2<loudness<-16.8 and peak < -1.0
    assert np.max(np.abs(audio[-SR//50:])) < amp(-80)
    for start,end in ((-2,0),(0,9),(9,17),(17,28),(28,39),(39,49),(49,60),(60,69),
                      (69,79),(79,90),(90,102),(102,104),(104,113),(113,123)):
        x = audio[(JUNE+start)*SR:(JUNE+end)*SR]
        floor = np.mean(x.reshape(-1,SR//10,2)**2,axis=1).min()
        mono = np.mean(x.mean(axis=1)**2)/np.mean(x**2)
        print(f"June {start}–{end} s  Quietest 100 ms {10*math.log10(floor):.1f} dBFS  "
              f"Mono change {10*math.log10(mono):+.2f} dB")
        assert floor>amp(-38)**2 and mono>amp(-5)


def render():
    x = chapter()
    trim = 4.8  # Keep June’s original gain through the unscored passage.
    dub_train(x,trim)
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness,_,peak = o.meter(raw,x.astype("<f4").tobytes())
    print(f"June before mix  {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
    previous = j.decoded(PREVIOUS)
    assert len(previous)==JUNE*SR
    score = np.zeros((END*SR,2),dtype="<f4")
    score[:len(previous)] = previous
    score[(JUNE+START)*SR:] += amp(trim)*x
    del x
    for path in (WAV,AAC):
        path.parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(["ffmpeg","-v","error","-y",*raw,"-c:a","pcm_s24le",str(WAV)],
                   input=score.tobytes(),check=True)
    del score
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(WAV),"-c:a","aac",
                    "-profile:a","aac_low","-b:a","192k","-movflags","+faststart",str(AAC)],check=True)
    for path in (WAV,AAC):
        verify(path,previous)


if __name__=="__main__":
    render()
