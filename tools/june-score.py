# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""AATF score through June. Times are in seconds from the railway shot.

Run uv run --offline tools/june-score.py with working/may/score.wav in
place. Only the two June masters are written. The first bow comes in
under the last 1.30 seconds of May's flute. An optional prior June WAV
argument preserves untouched passages bit for bit.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import math
import subprocess
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PREVIOUS = ROOT / "working/may/score.wav"
WAV = ROOT / "working/june/score.wav"
AAC = ROOT / "public/june/score.m4a"
JUNE, START, LENGTH = 374, -2, 92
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


def route():
    # The camera follows the gold line off the bookstand. First the high
    # D passes to the piano, then the same pitches reach the station bell.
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
    # The pulse moves from 86 to 120 bpm over three bars. Each bar
    # answers the last two notes of the station call a little higher.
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
    t = time(7.63)
    u = smooth(t/3.47)
    f = (51.8+20.8*u)*(1+.013*o.drift(t,5))
    phase = TAU*np.cumsum(f)/SR
    hum = .76*np.sin(phase)+.47*np.sin(phase*2+.31)+.23*np.sin(phase*4+.87)
    air = noise(t,94,480)+.27*noise(t,563,2270)
    wobble = .74+.23*np.cos(TAU*np.cumsum(4*u)/SR)
    steam = (.65*hum+.51*air)*wobble
    place(4.30,steam*fade(t,.35,2.03),-30.3,-.09+.39*u,.17,.24)
    # Each pair of wheelsets travels the same distance through the
    # motion ramp, then crosses four joints per second at full speed.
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
            place(4.30+dt,flange*fade(t,.0018,.049),level,side,.24,.1)
    a.pass_by(9.49,2.63,-1,-35.7,.41)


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
    a.pass_by(23.31,1.42,1,-33.3,.46)
    o.air(22.66,1.72,-38.4,126,700,.16,.69,.88,.28)


def station_tail():
    # Preserve the recorded hall at both neighbouring cuts. Only the
    # reverb into First Proof and the pickup out of Ace are used. The
    # cue over the red signal itself is on a separate suspension bus.
    section(23.83,2.77,(43,50,59,66),-32.9,.72,.81)
    piano(24.04,71,-26.4,-.14,2.34,.59)
    wind(24.17,66,-32.3,.89)
    harp(24.98,69,-28.5,.11,1.94)
    section(25.66,3.87,(45,52,59,62),-33.2,.83,1.21)
    for i,(at,key) in enumerate(((24,31),(24.75,43),(25,38),(25.56,43),
                                 (26.18,33),(27.06,40),(27.45,45),(28.14,40))):
        axle(at,key,-27.9-i*.41,.47 if i<5 else .56)
    for i,note in enumerate((64,66,69,71)):
        when = (26.11,26.64,27.38,28.08)[i]
        electric(when,note,-29.4-i*.45,.18,1.47,.22)
    # Keep a rising and falling pulse inside the red light. Across
    # the first long bow the chord changes without a second attack.
    for at,root,notes in ((28.42,38,(50,57,64,66)),(30.77,31,(43,50,57,59)),
                          (33.25,33,(45,52,59,62))):
        section(at,3.41,notes,-33.5,.93,1.03)
        bass(at+.37,root,-28.3,2.7)
        ribbon(at+.03,notes[3]+12,-34.2,2.96,-.26)
    for i in range(10):
        at = 28.8+i*.62
        key = (57,64,66,64,59,62,66,62,57,64)[i]
        electric(at,key,-30.4+.84*math.sin(i*1.8),-.16,1.52,.3)
        pizz(at+.314,key,-35.3,.22,.52)
    piano(28.8,62,-27.6,-.11,2.87,.61)
    wind(29.21,69,-31.7,1.51)
    piano(30.64,66,-28.1,-.11,2.16)
    piano(31.26,67,-27.1,-.11,2.58)
    wind(31.71,71,-31.4,1.97)
    # The lens catches light. Stagger three bowed reeds so their upper
    # harmonics brighten in turn, over a rising harp.
    for i,key in enumerate((69,74,76)):
        ribbon(32.94+i*.52,key,-31.3-.38*i,3.82,(-.49,.13,.56)[i])
    for i,key in enumerate((57,64,69,74,76,81,86)):
        harp(33.8+i*.201,key,-28.7-.51*i,.39-.119*i,2.34)
    horn(33.56,57,-30.4,2.43)
    strings(33.73,2.89,76,-31.6,-.24,.21,.91,.78,4)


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
    t = time(3.10)
    v = 1-smooth(t/3.1)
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
        span = (3.67,2.83)[i]
        begin = end-span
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
            at = begin+span*(1.43*u-.43*u*u)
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


def chromosome():
    # Leave the sustained F sharp in the air as the lab recedes. Two
    # separate lines on either side of the frame approach a unison.
    section(57.67,3.34,(47,54,62,66),-33.9,.96,.94)
    section(60.07,3.21,(43,50,59,66),-34.5,1.03,.96)
    section(62.21,2.88,(45,52,59,62),-34.2,.92,.92)
    for i,(at,key) in enumerate(zip((58.04,58.85,59.65,60.44),(62,66,69,74))):
        if i<3:
            harp(at,key,-29.1-i*.41,-.31+.07*i,2.31)
            electric(at+.39,(74,71,69)[i],-31.2-i*.58,.32-.06*i,1.84,.19)
        else:
            # A single soft, long piano note on the illuminated band.
            piano(at,key,-25.7,.02,3.11,.69)
            ribbon(at,key,-35.9,2.17,-.02)
    wind(61.51,66,-33.1,.92,False)
    harp(62.41,64,-28.1,-.08,2.07)
    wind(62.73,64,-32.2,1.69)
    ribbon(62.78,69,-34.4,2.31,.24)
    # Clarinet and bowed strings return the note to the family of
    # the earlier D chords. No electronic attacks under the confirmation.
    section(63.97,3.63,(50,57,64,66),-32.1,.86,1.11)
    bass(64.30,38,-28.8,2.45)
    piano(64.30,62,-25.6,-.11,2.77,.61)
    wind(64.30,69,-31.6,1.41,False)
    for i,note in enumerate((66,69,74)):
        harp(64.36+.089*i,note,-30.7-.58*i,-.18+.13*i,2.46)
    strings(64.08,2.79,74,-32.4,-.24,.21,.77,.89,4)
    piano(65.73,66,-27.6,-.13,2.44)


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
    # on the lit city, leaving D and A ringing for the start of July.
    for i,(dt,key) in enumerate(zip((0,.207,.394,.582,.75),CALL)):
        harp(89.50+dt,key,-27.4+.41*i,.31-.13*i,2.03)
        electric(89.50+dt,key-12,-29.5-.34*i,.12,1.44,.52)
    section(90.07,2.44,(38,50,57,64,66),-29.9,.46,.87)
    piano(90.25,62,-24.6,-.12,2.41,.58)
    wind(90.25,74,-30.4,1.91)
    horn(90.08,57,-30.1,2.09)
    ribbon(90.16,69,-33.8,2.11,-.26)


def chapter():
    # Keep the unchanged performances on their original recording
    # length and seed. Their approved gain stays fixed at mixdown.
    parts = ((501,route),(502,rails),(503,station),(504,scoreboard),
             (505,station_tail),(506,brake),(507,preprint),(508,heat),
             (509,laboratory),(510,droplets),(511,chromosome),(514,induction))
    times = (-2,1,4,9,11,15,18,22,24,28,31,35,38,41,45,49,52,56,58,61,65,68,72,76,78,80)
    width = (.97,.88,.94,1.14,1.07,.89,1.02,1.21,.97,.86,.88,1.23,1.12,1.07,1.19,1.06,
             1.03,1.15,.96,.85,.94,.92,.89,1.02,1.14,1)
    early = a.perform(START,80,parts,times,width)
    stop = a.perform(22,37,((515,suspension),(506,brake)),times,width)
    t = time(15)+22
    mask = (smooth((t-24)/.51)*smooth((35-t)/.18))[:,None]
    bed = early[(22-START)*SR:(37-START)*SR]
    bed += (stop-bed)*mask

    # The old hall, early reflections and every pitched instrument end
    # at the cut to the worker. Only dry room and machine remain.
    x = np.zeros(((LENGTH-START)*SR,2))
    stop = (68-START)*SR
    x[:stop] = early[:stop]
    del early
    x[stop-2*SR:stop] *= smooth((2-time(2))/1.53)[:,None]
    room = a.perform(65,83,((512,workroom),(513,machine)),(65,68,74,79,83),
                     (.92,.93,.91,.94,.93))
    x[(65-START)*SR:(83-START)*SR] += room

    # Keep the worker's room dry. The city and the desk take over as
    # the camera travels past the window, in the same acoustic space.
    chip = a.perform(78,LENGTH,((518,pane),(516,lamp),(517,silicon)),
                     (78,80,81,83,86,89,91,92),(.94,1.09,.91,.88,1.05,1.19,1.04,.96))
    chip[:SR] = 0
    x[(78-START)*SR:] += chip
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
    for start,end in ((-2,0),(0,11),(11,24),(24,35),(35,48),
                      (48,58),(58,68),(68,76),(76,80),(80,82),(82,91)):
        x = audio[(JUNE+start)*SR:(JUNE+end)*SR]
        floor = np.mean(x.reshape(-1,SR//10,2)**2,axis=1).min()
        mono = np.mean(x.mean(axis=1)**2)/np.mean(x**2)
        print(f"June {start}–{end} s  Quietest 100 ms {10*math.log10(floor):.1f} dBFS  "
              f"Mono change {10*math.log10(mono):+.2f} dB")
        assert floor>amp(-38)**2 and mono>amp(-5)


def render(reference=None):
    x = chapter()
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness,_,peak = o.meter(raw,x.astype("<f4").tobytes())
    trim = 4.8  # Keep June’s original gain through the unscored passage.
    print(f"June before mix  {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
    previous = j.decoded(PREVIOUS)
    assert len(previous)==JUNE*SR
    score = np.zeros((END*SR,2),dtype="<f4")
    score[:len(previous)] = previous
    score[(JUNE+START)*SR:] += amp(trim)*x
    del x
    may.retain_pcm(score,reference,((372,398),(409,440)))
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
    render(*sys.argv[1:])
