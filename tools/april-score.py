# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Original AATF score through April.

Run uv run --offline tools/april-score.py with March's master in place.
The pan starts under the last 1.3 seconds of March's release. The two
existing performances keep their recording times and move together by
PAN seconds at mixdown, including all harp, wing and pencil contacts.
This script only writes the two April audio files.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import json
import math
import subprocess
import sys

import numpy as np
from scipy import ndimage

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PREVIOUS = ROOT / "working/march/score.wav"
WAV = ROOT / "working/april/score.wav"
AAC = ROOT / "public/april/score.m4a"
START, PICKUP, SKETCH, TAIL = 167, 167.70, 193, 234
PAN = 4
END = TAIL+PAN

spec = spec_from_file_location("march", HERE / "march-score.py")
m = module_from_spec(spec)
previous_setting = sys.dont_write_bytecode
try:
    sys.dont_write_bytecode = True
    spec.loader.exec_module(m)
finally:
    sys.dont_write_bytecode = previous_setting
j, o = m.j, m.o
j.START, j.END = START, END
SR, TAU, hz, amp = o.SR, o.TAU, o.hz, o.amp
time, fade, smooth = o.time, o.fade, o.smooth
noise, uniform, resonance = o.noise, o.uniform, o.resonances
piano, strings, bass, chime = o.piano, o.strings, o.bass, o.chime
place, section, pizz, wind = j.place, j.section, j.pizz, j.wind
harp, horn = m.harp, m.horn


def across_the_table():
    # Pick up the open fifth from the windmill and let the clarinet
    # answer the piano across the desk. A single high harmonic catches
    # the edge of the key as it comes into view on the right.
    section(167.73,3.28,(45,50,57,62),-34,.82,1.04)
    harp(168.15,57,-28,-.24,2.77)
    piano(168.83,62,-28.6,-.17,3.31,.48)
    bass(169.05,38,-30,3.46)
    wind(169.29,64,-32.2,.83,flute=False)
    section(169.87,3.55,(43,50,59,64),-34,.91,1.08)
    wind(170.12,62,-31.4,1.83,flute=False)
    harp(170.54,59,-30,.13,2.67)
    harp(171.12,74,-30.8,.39,2.73)
    strings(171.06,2.49,69,-35,.21,.53,.38,.81,3)
    for side in (-.55,.55):
        o.air(168.95,4.45,-46,94,489,side,1.83,1.97,.24)


def workshop():
    # The windmill's D and A carry into the workshop. A low B moves
    # beneath them as the brass mechanism starts to turn.
    section(167.73,2.57,(50,57,62),-33,.54,.84)
    harp(168.02,57,-27.6,.13,2.42)
    piano(168.56,66,-28,-.11,2.82,.53)
    bass(169.02,35,-29.2,2.49)
    section(168.87,2.58,(47,54,62,69),-34,.81,.66)
    for at,key,side in ((169.04,62,-.3),(169.46,66,-.17),(170.10,69,.08)):
        harp(at,key,-28.5,side,2.2)
    # Let the glass carry the high notes of January's A–D–E–F♯ phrase.
    # The lower woodwind echoes them as the wings spread.
    section(170.59,2.62,(43,50,59,66),-32.9,.79,.74)
    section(172.52,2.88,(42,57,62,64),-33,.74,.82)
    for i,(at,key,span) in enumerate(((170.80,69,.69),(171.50,74,.68),
                                     (172.20,76,.57),(172.90,78,1.97))):
        harp(at,key,-26+i*.35,-.14,2.46)
        wind(at+.014,key-12,-31,span+.128,flute=False)
        chime(at,-31.9+.32*i,-.33+i*.22,hz(key+12),.56,1.01)
    for i,key in enumerate((50,55,59,62,69,71,74,78,81)):
        at = 170.89+i*.245
        pizz(at,key,-34+i*.35,-.28+.07*i,.54)
    wind(173.26,74,-32,1.58)
    piano(173.93,69,-28.3,-.14,2.24)

    # A much smaller room for the test. The two glints have the treble
    # to themselves, with a short stopped string marking each half beat.
    section(174.68,2.69,(40,47,55,62),-34,.76,.69)
    section(176.87,2.59,(47,54,62,69),-35,.63,.75)
    for i,key in enumerate((52,59,55,62,59,54,59,54,59,54)):
        pizz(175.08+i*.42,key,-32+(i%3==0)*2,.18,.53)
    piano(175.08,64,-26.4,-.14,2.63)
    piano(175.91,67,-28,-.18,2.04)
    piano(176.75,62,-27.2,-.16,2.16)
    section(178.77,2.1,(45,52,62,67),-32.9,.71,.67)
    wind(178.91,64,-30,1.46,flute=False)
    for i,key in enumerate((57,62,67,69)):
        harp(179.23+i*.31,key,-29+i*.63,.24-.16*i)

    # Three increasingly busy bars, each nine tenths of a second long.
    # Widen the intervals as each sweep of light crosses the glass.
    for i,(root,chord,top) in enumerate((
        (31,(43,50,59,62),71),
        (35,(47,54,62,66),74),
        (33,(45,52,61,67),76),
    )):
        at = 180.50+.90*i
        section(at-.17,1.39,chord,-31.4+1.24*i,.44,.48)
        bass(at,root,-26+i*1.2,1.37)
        strings(at-.08,1.38,top,-31+1.42*i,-.26,.21,.4,.48,4)
        horn(at-.04,top-12,-32+1.17*i,1.24)
        piano(at,top,-25.8+.6*i,-.17,1.84,.55)
        for k in range(5+i*2):
            u = k/(5+i*2)
            note = chord[(0,1,2,3,2,1,2,3,2)[k]]
            harp(at+.9*u+.021,note+12,-33.7+1.02*i,.52-u,1.48)

    # Resolution in D. The upper E hangs over the chord until the
    # lower instruments take it back at the change of scene.
    section(182.98,2.78,(38,50,57,66,76),-28.9,.47,.93)
    bass(183.20,38,-22.4,2.25)
    horn(183.08,62,-27.6,2.16)
    wind(183.14,78,-30.8,1.96)
    strings(183.06,2.38,81,-29.1,-.28,.23,.45,.83,5)
    piano(183.20,74,-23.3,-.1,2.97,.6)
    for i,key in enumerate((50,57,62,66,69,74,78,81)):
        harp(183.20+i*.051,key,-29-i*.61,.27-.072*i,2.05)

    # Project Glasswing. Let the high notes die away over a measured
    # line in the clarinet. The final open fifth stays under the key.
    section(184.78,2.96,(40,47,55,62),-33.2,.79,.87)
    section(186.92,2.9,(42,50,57,62),-34,.86,.79)
    for at,note,span in ((185.15,64,1.08),(186.22,59,.48),
                         (186.77,62,1.03),(187.82,57,1.14)):
        wind(at-.019,note,-30.4,span+.06,flute=False)
        piano(at,note,-27.2,-.13,2.44,.49)
    section(188.98,2.41,(43,50,59),-33.7,.72,.78)
    harp(189.04,67,-27.7,-.12,2.38)
    harp(190.09,62,-28.1,.14,2.14)
    section(190.51,2.43,(50,57,62),-34,.61,.91)
    piano(190.64,57,-27.2,.05,2.36)
    harp(191.28,62,-29,-.16,1.67)


def movement():
    # One pin contact as each downstroke begins. The air swells mid
    # stroke, with a longer release on the two braking strokes.
    for at,side,span,level in ((169.78,.23,.74,-34),(171.22,.36,.65,-36),
                               (172.74,.12,.74,-37),(186.62,.32,.79,-36),
                               (188.14,.17,.94,-34.5)):
        t = time(span)
        rate = uniform(.94,1.04)
        pin = resonance(t*rate,[(371,.51,.027),(935,.37,.041),
                                 (1834,.34,.037),(2940,.17,.023)])
        hinge = noise(t,720,3860)*np.exp(-t/.008)
        place(at,(pin+.27*hinge)*fade(t,.0015,.087),level,side,.28,.23)
        air = noise(t,220,1190)+.32*noise(t,1310,3280)
        place(at,air*fade(t,.46*span,.58*span),level-7.7,side,.08,.2)
    for side in (-.58,.58):
        o.air(169.49,5.83,-42,83,542,side,2.68,2.46,.27)
    landing(189.87)


def landing(at):
    # D belongs to both chords under the landing. One glass bell at
    # contact, then let the upper partials bloom with the flash at +45 ms.
    f = hz(86)
    t = time(2.56)
    bell = resonance(t,[(f,1,.618),(f+2.16,.24,.52),(f*.5,.48,.33),
                        (f*2.004,.29,.31),(f*2.693,.095,.136),
                        (f*3.032,.14,.096),(f*4.171,.056,.071)])
    place(at,bell*fade(t,.004,.37),-24.8,.21,.11,.61)

    # Swell, rather than strike, the harmonics. The octave and fifth
    # drift out to either side while the centre of the bell stays put.
    for i,(note,delay,side) in enumerate(((93,.021,.32),(98,.059,.07),
                                         (102,.139,.51),(105,.237,-.17),
                                         (110,.387,.36))):
        pitch = hz(note)
        halo = resonance(t,[(pitch,1,.315),(pitch+3.7,.32,.206),(pitch*2,.13,.095)])
        place(at+delay,halo*fade(t,.048+i*.012,.48),-33.2-i*1.32,side,.08,.8)


OPUS = ((177.60,81,-.4),(178.02,86,.3))


def glint_time(n):
    """Invert the accelerating sweep for the nth reflection."""
    assert 1 <= n <= 181
    return 180.50 + 2.70*(math.sqrt(.16**2+3.36*(n-1)/180)-.16)/1.68


def glass():
    # Keep these two short reflections close to the wings. Strong desk
    # echoes pull both notes to the right as their upper partials decay.
    t = time(2.70)
    for at,note,side in OPUS:
        f = hz(note)
        ring = resonance(t,[(f,1,.49),(1.003*f,.24,.35),(2.012*f,.22,.27),
                            (3.16*f,.09,.19),(4.46*f,.05,.08),(.5*f,.24,.17)])
        touch = .17*noise(t,460,2700)*np.exp(-t/.011)
        place(at,(ring+touch)*fade(t,.0035,.09),-25.9,side,.085,.25)
    # Rolling reflections follow the harmony. Overlapping grains have
    # shorter tails and lower individual levels as their density grows.
    pitches = ((71,74,78,79,83,86,91),(71,74,78,81,83,86,90),(69,73,76,79,81,85,88))
    for n in range(1,181):
        at = glint_time(n)
        u = (at-180.50)/2.70
        bar = min(2,int(3*u))
        sweep = 3*u-bar
        side = (1-2*(bar%2))*.81*(2*sweep-1)
        degree = min(6,int(6.8*sweep+uniform(0,.2)))
        f = hz(pitches[bar][degree])*uniform(.996,1.004)
        t = time(.33-.15*u)
        glint = resonance(t,[(f,1,.074-.039*u),(2.012*f,.47,.036),
                             (3.16*f,.137,.012),(4.46*f,.08,.008)])
        edge = noise(t,1670,5860)*np.exp(-t/.006)
        level = -30.8-8*math.log10(1+10.5*u)+4.3*u+uniform(-2,1.4)
        place(at,(glint+.16*edge)*fade(t,.002,.057),level,side,.13,.58)
    chime(glint_time(181),-26.9,.42,hz(90),.69,1.31)


FACTORS = ((198.18,2,-.14), (199.16,3,.07), (200.14,5,.29))


def graphite():
    # Single loop for 6, straight strokes for each 1, then the 0 and 5.
    # The short reversals of pressure come from the opening's pencil model.
    o.pencil(194.42,[(0,.19,.82,-31),(.158,.257,1.17,-30.5)])
    o.pencil(195.43,[(0,.133,1.08,-31),(.181,.313,.97,-30)])
    o.pencil(196.55,[(0,.13,1.1,-32),(.182,.12,.8,-33),
                     (.283,.195,1.23,-31),(.515,.112,1.33,-33)])


def factors():
    # Keep the open fifth from the brass key under the first piano notes.
    section(191.74,2.01,(50,57,62),-33,.46,.6)
    harp(191.98,57,-27.7,.1)
    piano(192.48,66,-27.3,-.17,2.19)
    # D3 is the common fundamental. Multiplying its frequency by 2, 3 and
    # 5 gives a pure major chord. Each new tone joins the previous ones.
    section(192.78,2.9,(45,52,61),-35,.76,.71)
    piano(193.09,69,-27,-.18,2.83)
    piano(193.61,64,-28,-.12,2.33)
    piano(194.047,61,-29,-.09,2.1)
    section(195.08,2.82,(45,52,59,62),-34,.74,.63)
    wind(195.06,57,-31.9,1.28,flute=False)
    piano(195.99,57,-28,-.1,2.06)
    harp(197.29,64,-28.2,-.17)
    bass(197.75,38,-28.5,3.67)
    section(197.51,4.15,(38,50,57),-35.5,.69,1.01)
    for at,factor,pan in FACTORS:
        f = hz(50)*factor
        t = time(201.72-at)
        modes = resonance(t,[(f,1,.78),(2*f,.32,.35),(3*f,.16,.18),
                             (4*f,.094,.1),(4.68*f,.129,.045)])
        hammer = .29*noise(t,830,2920)*np.exp(-t/.01)
        ring = .24*np.sin(TAU*f*t)*fade(t,.23,.78)
        level = {2:-22.4,3:-23.6,5:-25.5}[factor]
        place(at,(modes+hammer+ring)*fade(t,.0034,.51),level,pan,.25,.48)
    # A short answering phrase on the dominant leads directly into flight.
    section(200.73,2.38,(45,52,61,67),-31.2,.72,.52)
    for at,key in ((201.03,76),(201.46,73),(201.88,69),(202.34,64)):
        piano(at,key,-27,-.12,1.58,.52)
        pizz(at+.16,key-12,-32,.26,.48)


def flight():
    # January's six bars return at 1.3 seconds apiece. Keep the initial
    # D–A–E leap. Each incoming flock adds a new line to the orchestra.
    bars = (
        (38,(50,57,64,66),(74,69,76),(62,66,69,74)),
        (30,(42,57,62,69),(78,76,74),(62,69,74,78)),
        (31,(43,59,62,66),(79,78,76),(59,62,66,71)),
        (40,(52,59,62,67),(71,74,79),(59,62,67,74)),
        (35,(47,54,62,69),(78,81,83),(62,66,69,74)),
        (33,(45,52,61,67),(81,85,88),(57,61,64,69)),
    )
    for i,(root,chord,line,arp) in enumerate(bars):
        at = 202.8+1.3*i
        weight = (0,.24,.48,.73,1,.88)[i]
        bass(at,root,-27+5.6*weight,1.53)
        section(at-.13,1.82,chord,-33+5.6*weight,.42,.51)
        for k,key in enumerate(line):
            onset = at+1.3*(0,.5,.81)[k]
            length = 1.3*(.5,.31,.19)[k]
            piano(onset,key,-26+3.5*weight-k*1.9,-.16,1.54,.51)
            strings(onset-.075,length+.245,key,-32+5.45*weight-k*.9,
                    -.3,.22,.18,.175,4)
            if i>=2:
                wind(onset-.035,key-12,-34+3*weight,length+.14)
        if i>=3:
            horn(at-.036,line[0]-24,-32+3.15*weight,.87)
            horn(at+.61,line[1]-24,-33+3.03*weight,.84)
        n = (6,6,9,12,14,8)[i]
        for k in range(n):
            u = k/n
            pitch = arp[(0,1,2,3,2,1)[k%6]]
            pan = .72*math.sin((u+i)*TAU*.66)
            onset = at+1.3*u+uniform(.012,.024)
            pizz(onset,pitch-12,-34+4*weight,pan*.62,.424)
            if 1<=i<=4:
                harp(onset+.011,pitch+12,-39+6.7*weight,-pan,1.16)
        for k,pitch in enumerate((root+12,root+19,root+24)):
            strings(at+.43*k,.396,pitch,-36+6.8*weight,.22,.19,.083,.19,3)
    # The last paper glider crosses the frame. A common D rings over the desk.
    section(210.33,1.64,(50,57,62,66),-30,.27,.94)
    piano(210.59,74,-25,-.16,2.83,.6)
    bass(210.60,38,-26,1.78)

    # Resolve the flyby into the workshop on the same sustained D.
    # Keep the piano going under the headline before the press engages.
    section(210.98,2.63,(50,57,62,66),-33,.68,.94)
    strings(211.15,2.38,74,-36,.16,.2,.67,1.26,3)
    piano(211.89,69,-29,-.14,2.34,.48)
    bass(212.02,38,-32,1.84)


def pass_by(at, span, direction, level, width):
    """At closest approach air pressure peaks and the edge tone drops."""
    t = time(span)
    x = (t-span*.5)*2/span
    d = np.sqrt(x*x + width*width)
    pan = direction*.89*x/d
    doppler = 1-.23*x/d
    f = uniform(131,275)
    phase = TAU*f*np.cumsum(doppler)/SR
    turbulence = noise(t,76,342)+.69*noise(t,375,1440)
    edge = noise(t,1410,6720)*(.69+.31*o.drift(t,34))
    air = turbulence+.41*edge+.28*np.sin(phase)
    gain = (width/d)**1.76*fade(t,.28*span,.36*span)
    place(at-span*.5,gain*air,level,pan,.05,.29)


def wings():
    pass_by(203.53,1.02,1,-36,.32)
    pass_by(204.48,1.29,-1,-36,.31)
    # The first flock enters from the left and the second answers from
    # the right. Short individual passes cross a slower body of moving air.
    for i,start in enumerate((205.4,207.2)):
        direction = 1-2*i
        for dt,span,level in ((.34,.68,-35),(.68,1.01,-33),(1.06,.91,-32),(1.44,.72,-36)):
            pass_by(start+dt,span,direction,level-.9*i,.31)
        t = time(1.92)
        air = noise(t,82,511)+.55*noise(t,600,1940)
        pan = direction*(smooth(t/1.92)-.5)
        place(start,air*fade(t,1.06,.68),-32-i,pan,.075,.24)
    for side in (-.63,.63):
        o.air(207.66,3.39,-35,68,520,side,2.53,.84,.35)
    pass_by(209.51,1.24,-1,-31,.29)
    pass_by(210.48,1.34,1,-23.6,.31)
    # Three planes peel off the same row. The last wing carries the view
    # into the workroom. Leave the still press its original quiet lead-in.
    pass_by(211.46,.49,1,-32.4,.32)
    pass_by(211.713,.52,1,-30.5,.34)
    pass_by(212.015,.72,1,-23.7,.39)


# The press and its audio share a time origin, shaft speed and gear ratio.
# The instrument clock is PAN seconds earlier than the film clock.
DRIVE = json.loads((ROOT / "src/april/press-drive.json").read_text())
PRESS = DRIVE["sceneStart"]+DRIVE["leadIn"]-PAN
FIRST = PRESS+DRIVE["firstContact"]
MOTOR = PRESS+DRIVE["motorStart"]
FEED, RATE, LINES = DRIVE["feedDuration"], DRIVE["initialRate"], DRIVE["lines"]


def report_time(n):
    """Invert the roller's quadratic position for the nth contact."""
    assert 1 <= n <= LINES
    distance = (n-1)/(LINES-1)
    return FIRST + FEED*(math.sqrt(RATE**2 + 4*(1-RATE)*distance) - RATE)/(2*(1-RATE))


def rollers():
    # Match the linear spin-up, accelerating feed and coast in counter.ts.
    # Each visible gear tooth modulates the same mechanical sound.
    ramp, coast = FIRST-MOTOR, DRIVE["coast"]
    span = ramp+FEED+coast
    t = time(span)
    u = np.clip((t-ramp)/FEED,0,1)
    rate = (RATE+2*(1-RATE)*u)*np.minimum(t/ramp,1)*np.minimum((span-t)/coast,1)
    teeth = np.cumsum(rate)*(LINES-1)*DRIVE["teeth"]/(FEED*SR*DRIVE["linesPerTurn"])
    rotor = np.cumsum(26+66*rate/(2-RATE)+o.drift(t,2)*1.6)/SR
    phase = TAU*rotor
    hum = np.sin(phase)+.56*np.sin(2*phase)+.24*np.sin(3*phase)
    gears = (.13*np.sin(7*phase+.16*np.sin(phase))+.09*np.sin(12*phase))*(1+.2*np.cos(TAU*teeth))
    roller = noise(t,84,363)*.73 + noise(t,590,2140)*.22
    roller *= .78+.17*np.sin(phase/14)+.17*o.drift(t,21)
    place(MOTOR,(hum+gears+roller)*fade(t,.21,.23),-34.9,.19,.25,.055)

    # Individual type contacts seat against brass. Wider spacing early on
    # lets us hear the spring return. Leave the final impression distinct.
    t = time(.088)
    for n in range(1,LINES+1):
        at = report_time(n)
        rate = uniform(.89,1.12)
        density = 1+14.67*((at-FIRST)/FEED)
        level = -33.7 - 5.7*math.log10(density) + uniform(-1.25,1.3)
        if n%12 == 1:
            level += 1.9
        if n == LINES:
            level = -27
        pan = .21+.055*math.sin(1.97*n)
        x = resonance(t*rate,[(266,.59,.015),(481,.41,.016),(1082,.21,.013),
                              (1964,.17,.01),(3185,.09,.006)])
        x += .51*noise(t,670,5100)*np.exp(-t/.0033)
        place(at,x*fade(t,.00084,.019),level,pan,.21,.067)
        if n < 9:
            lift = resonance(t*rate,[(417,.56,.014),(1680,.41,.009)])
            place(at+.039,lift*fade(t,.001,.023),level-10,pan,.17)

    # One type block on the desk. Its wooden body, felt and brass face
    # share a single attack, with no separate release or second stamp.
    t = time(.45)
    block = resonance(t,[(119,.78,.044),(203,.62,.036),(405,.51,.024),
                         (784,.33,.018),(1218,.24,.016),(2778,.15,.012)])
    felt = noise(t,290,3560)*np.exp(-t/.0082)
    place(221.10,(block+.88*felt)*fade(t,.00083,.062),-21.4,.24,.32,.12)


def report():
    # A C natural turns the gliders' closing D toward G. A descending
    # bass line follows the long report as it leaves the roller.
    piano(213.02,62,-26,-.13,2.16)
    wind(212.86,60,-32,1.15,flute=False)
    section(212.83,1.66,(50,57,60,66),-34,.55,.54)
    for i,(root,chord,line) in enumerate((
        (31,(43,50,59,62),(67,71,74)),
        (30,(42,50,57,64),(66,69,76)),
        (28,(40,47,55,62),(67,71,78)),
        (33,(45,52,61,67),(69,73,76)),
    )):
        at = 214+1.40*i
        bass(at+.012,root,-27+i,1.66)
        section(at-.104,1.89,chord,-33+i*1.53,.48,.48)
        for n,key in enumerate(line):
            k = at+(.04,.575,.942)[n]
            piano(k,key,-27+i*.91-n*.46,-.19,1.53)
            if n==0:
                wind(k-.028,key-12,-31+i*.75,.63,flute=False)
            if n==2:
                strings(k-.072,.75,key,-35+i*1.36,-.29,.15,.28,.36,3)
        for n in range(4+2*i):
            u = n/(4+2*i)
            key = chord[(1,2,3,2,0,1,3,1,2,1)[n]]
            pizz(at+.026+1.4*u,key,-30.9+i*.72,.23-.43*u,.46)
    # Let the chord carry the last click and make room for the stamp.
    section(219.39,1.44,(47,54,62,66),-29,.36,.58)
    bass(219.63,35,-25,1.67)
    piano(219.67,74,-24,.11,1.82)
    section(220.49,2.87,(43,50,59,64),-32.5,.71,.83)
    for i,note in enumerate((71,69,66,64)):
        at = 220.59 + i*.51
        harp(at,note,-25-i,-.21,1.69)
        if i%2==0:
            wind(at-.022,note-12,-31,.94,flute=False)


# Event times and positions are in listener coordinates, positive to the
# near-right side. Ace drives the fourth shot straight toward the listener.
RALLY = (
    (223.62,"far", -.32,-25.1,1.03),
    (224.15,"table",.16,-26,.98),
    (224.57,"robot",.50,-23.2,1.08),
    (225.11,"table",-.11,-26.7,1.04),
    (225.54,"far",-.32,-24.3,1.01),
    (226.03,"table",.11,-25.5,1.025),
    (226.58,"robot",.42,-22.8,1.04),
)


def rally():
    for side in (-.76,.76):
        o.air(222.82,5.49,-49,75,462,side,.68,1.14,.39)
        o.air(222.95,4.83,-56,600,2450,side,.76,.86,.27)
    for at,kind,pan,level,rate in RALLY:
        # The ball shell supplies a shared, hollow high note. A paddle
        # recoils quickly while the laminated table top rings underneath.
        t = time(.25)
        shell = resonance(t*rate,[(1465,.46,.007),(2587,.61,.011),
                                  (3710,.29,.006),(4840,.08,.0047)])
        if kind == "table":
            body = resonance(t*rate,[(199,.35,.042),(373,.43,.034),(639,.32,.021),
                                     (835,.19,.015),(1064,.17,.009)])
            impact = body+.75*shell+.49*noise(t,1110,5580)*np.exp(-t/.0029)
        else:
            blade = resonance(t*rate,[(487,.35,.017),(748,.73,.013),
                                      (1028,.53,.018),(1858,.33,.011)])
            impact = blade+shell+.71*noise(t,920,6830)*np.exp(-t/.0035)
        if kind=="far":
            impact = o.band(impact,145,4370)
        x = impact*fade(t,.00048,.078)
        place(at,x,level,pan,.04,.55 if kind=="far" else .43)
        # Distinct floor and wall returns keep the action inside the hall.
        for dt,loss,side in ((.014,15.5,.61),(.033,18,-.73),(.056,21,-.39)):
            place(at+dt,x,level-loss,side*pan,0,.12)
    # Each servo sweep finishes as the racket meets the ball.
    for at,span,level in ((224.24,.33,-38),(226.25,.33,-38.5)):
        t = time(span)
        u=t/span
        phase = TAU*np.cumsum(296+264*np.sin(np.pi*u))/SR
        drive = np.sin(phase)+.42*np.sin(phase*2)+.81*noise(t,370,1900)
        place(at,drive*fade(t,.21,.09),level,.43,.09,.24)
    # Fur absorbs the catch. The ball gives one short, muffled knock.
    t = time(.25)
    glove = resonance(t,[(174,.81,.026),(289,.68,.021),(575,.36,.015)])
    glove += .35*noise(t,160,1310)*np.exp(-t/.015)
    place(227.04,glove*fade(t,.0018,.047),-28,.48,.22,.14)
    o.air(227.008,.23,-38,470,2410,.45,.047,.181,.12)


def scorecard():
    # One stiff score leaf on rings. Its edge flexes upward, the hinge
    # clicks once, then the card seats against the stack.
    t = time(.28)
    u = t/.28
    edge = noise(t,219,890)+.39*noise(t,1180,3610)
    flap = (.46+.54*np.sin(np.pi*u)**2)*fade(t,.089,.116)
    place(229.24,edge*flap,-32,.21-.08*u,.26,.13)
    pin = resonance(t,[(708,.61,.019),(1672,.44,.015),(2722,.12,.022)])
    place(229.342,pin*fade(t,.0013,.08),-33,.21,.3)
    o.tap(229.477,-29,.14,.39)
    # December gets one click. March counts each of the three players
    # on a separate flap, with a little less force on the middle turn.
    for at,side,speed in ((230.13,-.095,.93),(230.55,.21,.99),
                          (230.87,.21,1.027),(231.19,.21,1.08)):
        t=time(.146)
        digit = resonance(t*speed,[(321,.58,.014),(556,.54,.013),(1310,.37,.012)])
        digit += .62*noise(t,732,3990)*np.exp(-t/.0046)
        place(at,digit*fade(t,.001,.039),-29.6 if at==230.87 else -27.6,side,.22)
    # Follow the date underline in journal.ts from 8.11 to 8.41 seconds.
    # Only the flipping digits should click.
    o.pencil_stroke(231.11,.30,1.06,-30.5,travel=(.07,.33))


def journal():
    # Take the pulse out of the orchestra. Ball, bat and table supply it.
    # Keep a soft high A in the room against a changing bass underneath.
    section(222.84,2.81,(47,54,62,69),-34.6,.69,.83,3)
    strings(222.92,1.68,74,-36,-.21,.12,.41,.94,3)
    section(224.82,2.77,(43,50,59,69),-34.5,.71,.86,3)
    strings(223.52,3.51,76,-38,-.17,.17,1.31,.88,3)
    wind(223.07,62,-33,1.15,flute=False)
    wind(224.65,59,-33.5,1.06,flute=False)
    wind(225.87,57,-34,1.18,flute=False)
    # Wait for the paw catch. One short answer from the piano, then two
    # low string changes supporting the arrival of the match scores.
    section(226.89,2.03,(52,59,62,67),-33,.56,.69,3)
    piano(227.26,71,-26,-.12,2.12)
    harp(227.76,67,-29,.16)
    section(228.21,2.83,(45,52,61,67),-33.3,.74,.81)
    bass(228.69,33,-29,2.22)
    for at,key,level in ((228.66,64,-29),(229.22,61,-28.5),
                         (229.65,57,-29),(230.19,64,-28)):
        piano(at,key,level,-.15,1.91,.55)
    # A final D and A in the lower strings support the quiet journal.
    # The last melody descends onto an E that can continue into May.
    section(230.54,3.74,(50,57,62,66),-32.2,.68,1.48,4)
    bass(230.86,38,-28,2.87)
    wind(230.94,57,-33,1.74,flute=False)
    for at,key,level in ((230.87,62,-25.5),(231.41,69,-28.3),
                         (231.91,66,-29.7),(232.47,64,-31.2)):
        piano(at,key,level,.02,2.98,.58)


def perform(start, end, parts, positions, widths):
    j.START, j.END = start, end
    o.FRAMES = (end-start)*SR
    o.mix = np.zeros((o.FRAMES,2))
    o.room = np.zeros_like(o.mix)
    o.hall = np.zeros_like(o.mix)
    # Keep each part's performance stable if a scene moves along the timeline.
    for seed,play in parts:
        j.seed(seed)
        play()
    j.seed(20)
    o.reverb(o.room,.51,.008,.55)
    o.reverb(o.hall,2.83,.028,.46)
    x = o.band(o.mix,32,16150)
    t = time(end-start)+start
    width = np.interp(t,positions,widths)
    mid = x.mean(axis=1)
    side = (x[:,0]-mid)*width
    x[:,0] = mid+side
    x[:,1] = mid-side
    pickup = start+(PICKUP-START)
    x *= (smooth((t-pickup)/.075)*smooth((end-.035-t)/1.63)**1.16)[:,None]
    # Linked limiting preserves the moving contacts in the stereo field.
    envelope = ndimage.maximum_filter1d(np.max(np.abs(x),axis=1),int(.040*SR))
    gain = np.minimum(1,.4/np.maximum(envelope,1e-6))
    x *= ndimage.uniform_filter1d(gain,int(.010*SR))[:,None]
    print(f"Peak reduction {20*math.log10(1/gain.min()):.2f} dB")
    return x


def verify(path,original):
    y = j.decoded(path)
    assert len(y)==END*SR
    if path==WAV:
        prefix = round(PICKUP*SR)
        assert np.array_equal(original[:prefix],y[:prefix])
    loudness, lra, tp = o.meter(["-i",str(path)])
    print(f"{path.name} {len(y)/SR:.3f} s  {loudness} LUFS  {lra} LU LRA  {tp} dBTP")
    for a,b in ((167,169),(169,173),(173,179),(179,184),(184,189),(189,197),
                (197,207),(207,215),(215,217),(217,227),(227,231),(231,237)):
        block = y[a*SR:b*SR]
        floor = np.sqrt(np.mean(block.reshape(-1,SR//10,2)**2,axis=1)).min()
        mono = np.mean(block.mean(axis=1)**2)/np.mean(block**2)
        print(f"{a}–{b}s  Quietest channel in 100 ms {20*math.log10(floor):.1f} dBFS  "
              f"Mono change {10*math.log10(mono):+.2f} dB")
        assert floor>amp(-38)
        assert mono>amp(-5)
    assert tp < -1
    assert np.max(np.abs(y[-SR//50:]))<amp(-80)


def render():
    original = j.decoded(PREVIOUS)
    assert len(original)==169*SR
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    score = np.zeros((END*SR,2),dtype="<f4")
    score[:len(original)] = original
    # Mix independent performances. This keeps the later cues and their
    # dynamics intact while the workshop and the sketch overlap for 1.3 s.
    scenes = (
        (0,START,174,((313,across_the_table),),
         (167,169,171.5,174),(.92,.83,1.09,.95)),
        (PAN,START,SKETCH,((310,workshop),(311,movement),(312,glass)),
         (167,169,172,175,178,181,183.2,185,189,193),
         (.94,.84,1.09,.88,.94,1.04,1.21,1.08,.86,.94)),
        (PAN,SKETCH-2,TAIL,((302,factors),(306,graphite),(303,flight),(307,wings),
                      (301,report),(305,rollers),(304,journal),(308,rally),(309,scorecard)),
         (191,193,199,203,206,210.49,211.82,213.82,219,222.6,224,227,230,234),
         (.94,.81,.96,1,1.12,1.19,1.09,.91,1.04,.87,1.02,1.04,.87,.91)),
    )
    for shift,start,end,parts,positions,widths in scenes:
        x = perform(start,end,parts,positions,widths)
        loudness, _, peak = o.meter(raw,x.astype("<f4").tobytes())
        target = -20.7 if shift==0 else -17.9
        trim = min(target-loudness,-2.25-peak)
        print(f"{start+shift}–{end+shift} s  {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
        score[(start+shift)*SR:(end+shift)*SR] += amp(trim)*x
    for path in (WAV,AAC):
        path.parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(["ffmpeg","-v","error","-y",*raw,"-c:a","pcm_s24le",str(WAV)],
                   input=score.tobytes(),check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(WAV),"-c:a","aac",
                    "-profile:a","aac_low","-b:a","192k","-movflags","+faststart",str(AAC)],check=True)
    for path in (WAV,AAC):
        verify(path,original)


if __name__=="__main__":
    render()
