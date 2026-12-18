# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""AATF score through May. All cues use seconds from May's first frame.

Run uv run --offline tools/may-score.py with the 238 s April master in
place. Only the two May audio files are written. Negative times overlap
the final release of April's piano, starting after the last pencil stroke.
An optional prior WAV argument preserves the untouched passages bit for bit.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import math
import subprocess
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PREVIOUS = ROOT / "working/april/score.wav"
WAV = ROOT / "working/may/score.wav"
AAC = ROOT / "public/may/score.m4a"
MAY, START, LENGTH = 238, -2, 136
END = MAY + LENGTH

spec = spec_from_file_location("april", HERE / "april-score.py")
a = module_from_spec(spec)
previous_setting = sys.dont_write_bytecode
try:
    sys.dont_write_bytecode = True
    spec.loader.exec_module(a)
finally:
    sys.dont_write_bytecode = previous_setting
j, o = a.j, a.o
SR, TAU, hz, amp = o.SR, o.TAU, o.hz, o.amp
time, fade, smooth = o.time, o.fade, o.smooth
noise, uniform, resonance = o.noise, o.uniform, o.resonances
piano, strings, bass, chime = o.piano, o.strings, o.bass, o.chime
place, section, pizz, wind = j.place, j.section, j.pizz, j.wind
harp, horn = a.harp, a.horn

# D–A–B–F♯–E. Two falling fourths separated by a step. The five
# numbers introduce it in even beats, long before the strings take it up.
THEME = (74, 69, 71, 66, 64)
DOTS = (2.50, 3.05, 3.60, 4.15, 4.70)
POWER = (19.75, 21.25, 22.75, 24.25)
KEYS = "Make it snow.\n"
# Within the windmill shot, including the two spaces and Enter.
STRIKES = (1.58,1.75,1.90,2.04,2.24,2.42,2.56,2.72,2.95,3.09,3.25,3.39,3.66,4.15)
LINKS = (57, 62, 64, 66, 69, 71, 74)
REPORTS = (28.40,33.00)
DAWN = (57,64,66,71,74)
BREAKERS = (44.10,44.77,45.44)
GOLD = (98.65,99.22,99.72,100.15,100.52,100.84,101.12,101.37,101.60)


def paper():
    # Keep the final E from the journal and pass it down to the violas.
    section(-1.26,3.49,(50,57,64),-33.6,.51,.83)
    harp(-.85,57,-28.4,.14,2.32)
    piano(-.17,66,-27.8,-.16,2.58)
    wind(.21,62,-32.2,1.61,flute=False)
    piano(1.63,69,-28.2,-.16,1.79)
    section(1.53,3.29,(47,54,62),-34.3,.76,.78)
    section(3.92,2.75,(43,50,59,64),-33.9,.68,.77)

    # Each touch of ink rings at a different pitch. A felt attack and
    # two quiet upper modes make the effect part of the melody.
    for i,(at,note) in enumerate(zip(DOTS,THEME)):
        t = time(1.32)
        f = hz(note)
        nib = .21*noise(t,920,3820)*np.exp(-t/.006)
        wood = resonance(t,[(f,1,.26),(f*2.007,.38,.104),(f*3.92,.23,.038),
                            (f*5.37,.14,.026),(f*.501,.34,.11)])
        side = .015+.099*i
        place(at,(wood+nib)*fade(t,.0021,.14),-24.6+.18*i,side,.19,.41)
        harp(at+.009,note-12,-31.9,.1-i*.09,1.65)

    # The response has the same shape, with the second interval turned up.
    section(5.99,3.21,(42,50,57,62),-33.5,.79,.85)
    for at,note,span in ((5.26,62,.89),(6.28,57,.3),(6.62,59,.58),
                         (7.25,66,.66),(7.94,64,1.08)):
        piano(at,note,-27.1,-.14,2.03)
        wind(at+.016,note+12,-33.6,span+.12)


def duet():
    # Each arm gets half of the opening phrase. The two lines begin
    # separately, then move in thirds as the towel comes off the table.
    section(8.58,2.73,(43,50,59,66),-34.1,.81,.85)
    section(10.66,2.29,(45,52,59,62),-34.8,.61,.64)
    for i,(at,key) in enumerate(zip((9.04,9.43,9.82,10.21,10.6),THEME)):
        side = -.21 if i%2==0 else .31
        pizz(at,key-12,-27.8,side,.69)
        harp(at+.018,key,-28.7+.21*i,side,1.62)
    wind(9.31,59,-32.3,.72,flute=False)
    wind(10.12,66,-32.9,.81)
    piano(11.16,61,-28.9,-.11,1.82)
    # A rest in the treble lets the two jaws close on the same beat.
    section(12.17,2.79,(42,50,57,64),-33.8,.79,.72)
    section(14.22,2.01,(43,50,59,66),-33.3,.58,.68)
    for at,note,span in ((12.43,62,.58),(13.04,64,.26),(13.33,66,.76),
                         (14.18,67,.38),(14.6,66,.37),(15,64,.63)):
        wind(at,note,-32.2,span+.086,flute=False)
        harp(at+.023,note+(3 if note in (64,66) else 4),-29.3,.19,1.74)
    section(15.56,2.25,(47,54,62,69),-34,.53,.67)
    harp(16.59,62,-28.8,-.18,2.39)
    piano(16.91,66,-28.7,.17,2.19)
    section(17.12,2.97,(33,45,52,59,62),-32.8,.72,.93)
    piano(17.26,52,-26.6,-.17,2.67,.59)
    horn(17.287,52,-32.3,2.2,.18)
    harp(17.91,64,-28.3,.05,2.77)
    strings(17.9,2.54,69,-32.9,-.21,.18,1.12,.64,4)


def arm(at, end, hand, start_pan, end_pan, level):
    # Soft brushed motors under load. The gearing on the two arms is
    # slightly different. Both coast to a stop at the end of a stroke.
    t = time(end-at)
    u = t/(end-at)
    speed = np.sin(np.pi*u)**1.21
    if end-at>2:
        # Over the high point one pair of joints slows while the other
        # pair takes the weight of the towel on the way down.
        speed *= .78+.33*np.cos(TAU*(u-.33))**2
    rev = (121+258*speed)*(1+.046*hand+.024*o.drift(t,7))
    phase = TAU*np.cumsum(rev)/SR
    brush = .61*noise(t,174,637)+.31*noise(t,646,1690)
    gear = .51*np.sin(phase)+.27*np.sin(phase*2+.23*np.sin(.32*phase))
    gear += .16*np.sin(phase*3.08)+.22*noise(t,97,291)
    x = (gear+brush)*speed**.72*(1+.12*o.drift(t,27))
    pan = start_pan+(end_pan-start_pan)*smooth(u)
    place(at,x*fade(t,.093,.128),level,pan,.16,.057)


def folding():
    o.paper(1.05,.49,-35.1,.34,.11,.14)
    for hand in (-1,1):
        home = .2+.42*hand
        near = .2+.19*hand
        arm(10.64,11.94,hand,home,near,-36.8)
        arm(12.34,15.94,hand,near,near-.09,-40.2)
        arm(16.48,17.78,hand,near-.09,home,-38)
        for at,opening in ((12.,False),(16.23,True)):
            t = time(.17)
            # Cotton damps the closing jaws. The release is a shade
            # higher, with less weight from the rubber pads.
            rate = (1+.056*hand)*(1.21 if opening else 1)
            pad = resonance(t*rate,[(271,.58,.022),(574,.52,.019),
                                    (1030,.32,.013),(1714,.12,.008)])
            pad += .53*noise(t,394,2410)*np.exp(-t/.007)
            side = near-.09 if opening else near
            place(at,pad*fade(t,.0019,.038),-33.8 if opening else -32.1,side,.2,.037)

    # A broad, soft fold. Friction under the hem comes first, air under
    # the rising cloth follows and the two layers meet in a single puff.
    t = time(3.6)
    u = t/3.6
    pressure = np.interp(u,(0,.16,.42,.77,1),(0,1,.32,.73,.18))
    fabric = (noise(t,237,807)+.32*noise(t,840,2760))*(1+.27*o.drift(t,65))
    place(12.34,fabric*pressure*fade(t,.17,.12),-35.4,.28-.17*smooth(u),.11,.046)
    o.air(13.36,2.58,-34.4,87,468,.14,2.03,.42,.09)
    t = time(.42)
    body = resonance(t,[(105,.45,.054),(186,.32,.038),(371,.17,.021)])
    fluff = noise(t,85,529)*np.exp(-t/.046)+.38*noise(t,528,1910)*np.exp(-t/.024)
    place(15.94,(fluff+body)*fade(t,.0064,.14),-27.5,.13,.18,.061)


def turbines():
    # A distant low wash resolves into four ranks of fans. Their pitched
    # blades settle on the harmonic series above a common A.
    for side in (-.64,.64):
        o.air(18.67,8.67,-39.8,62,486,side,2.68,1.79,.38)
    for i,at in enumerate(POWER):
        t = time(27.14-at)
        turn = smooth(t/1.18)
        f = 55*(2,3,4,6)[i]
        rev = (1+.0018*o.drift(t,1.7))*(.74+.26*turn)
        phase = TAU*f*np.cumsum(rev)/SR
        body = np.sin(phase)+.42*np.sin(phase*2)
        motor = .67*noise(t,97,462)+.43*noise(t,673,1460)
        rise = .74+.26*np.cos(np.minimum(t/1.73,1)*np.pi)
        side = -.62+.41*i+.14*turn
        place(at,(motor+body)*rise*fade(t,.72,1.25),-35.8+.62*i,side,.1,.33)
        # Four relays fade into each other as the camera pulls back.
        for k in range(4):
            s = time(.17)
            r = uniform(.95,1.06)
            relay = resonance(s*r,[(248,.73,.036),(477,.42,.022),(907,.19,.018)])
            relay += noise(s,336,2220)*.39*np.exp(-s/.0058)
            place(at+.119*k,relay*fade(s,.0017,.039),-33.7-k*.85,-.56+.33*k,.09,.39)


def aerial():
    # Four expanding chords share the A in the fan noise. The five-note
    # theme returns a bar later between bass and horn in contrary motion.
    piano(18.98,69,-24.7,-.15,2.48,.65)
    harp(19.42,73,-27.2,.12,1.77)
    bars = (
        (38,(50,57,62,66),(74,69)),
        (35,(47,54,62,69),(71,66,64)),
        (31,(43,50,59,66),(79,74,76)),
        (33,(45,52,61,67),(81,76,73)),
    )
    for i,(root,chord,line) in enumerate(bars):
        at = POWER[i]
        weight = (.13,.46,.79,1)[i]
        section(at-.24,2.13,chord,-31.4+3.64*weight,.61,.53)
        bass(at+.034,root,-25.7+2.8*weight,1.87)
        for k,key in enumerate(line):
            dt = (0,.73,1.13)[k]
            span = (.78,.82 if i==0 else .46,.43)[k]
            piano(at+dt,key,-25.7+weight*2.6-k,-.19,1.83,.57)
            strings(at+dt-.12,span+.38,key,-31+3.6*weight-k*.55,-.27,.2,.29,.29,4)
            horn(at+dt-.07,key-12,-31.8+2.9*weight-k*.59,span+.19)
        for k in range(4+i*2):
            u = k/(4+i*2)
            key = chord[(0,1,2,3,2,1,3,2,1,2)[k]]
            harp(at+.036+1.5*u,key+12,-35+3.2*weight,-.61+u*1.22,1.37)
    section(25.47,2.39,(50,57,64,66),-30.8,.46,1.16)
    bass(25.76,38,-25.1,1.85)
    piano(25.75,74,-24.3,.14,2.68,.57)
    wind(25.73,74,-29.9,1.39)


def dispatches():
    # The D at the end of Colossus stays in the piano. Drop the other
    # voices into the low B register and let the printer take the lead.
    piano(27.08,50,-27.7,-.14,2.51,.34)
    section(27.11,3.82,(35,47,54,62),-33.1,.81,1.06)
    wind(27.35,54,-32.7,1.54,flute=False)
    bass(28.43,35,-28.1,2.94)
    section(29.85,3.91,(40,47,54,55),-34.3,.88,1.03)
    for i,(at,key) in enumerate(zip((29.72,30.69,31.73),(54,52,50))):
        piano(at,key,-28.6-i*.52,-.11,2.09,.32)
        pizz(at+.397,47,-33.1-.58*i,.14,.49)

    # Both reports concern the same threat. The lower notes stay in
    # place when the second sheet arrives. Hold back the resolution.
    section(32.53,3.86,(35,47,50,54),-33.5,.86,1.1)
    section(35.17,3.98,(33,45,47,52),-34.3,1.06,1.08)
    bass(33.11,35,-28.7,2.68)
    wind(34.06,55,-32.9,1.53,flute=False)
    piano(34.37,47,-28.7,.09,2.83,.36)
    strings(34.89,4.23,54,-35.6,-.27,.18,1.14,1.14,3)
    piano(35.81,52,-29.2,-.15,2.44,.39)
    piano(36.97,50,-30.1,-.21,2.58,.31)


def wire():
    # A contact lifts the feed pawl. Consecutive typebars meet the
    # rubber roller, then the carriage relaxes against its felt stop.
    for i,at in enumerate(REPORTS):
        side = .34-.21*i
        level = -27.1-2.9*i
        t = time(.27)
        relay = resonance(t,[(202,.77,.031),(416,.61,.022),(883,.39,.018),
                             (1617,.28,.019),(2726,.13,.009)])
        relay += .56*noise(t,481,3853)*np.exp(-t/.005)
        place(at,relay*fade(t,.00095,.049),level,side,.21,.08)
        # Group the strikes by word. The Daybreak carriage moves more
        # slowly, on a lighter spring, as the second page emerges.
        pattern = ((.067,.141,.211,.289,.459,.543,.628,.756,.842,.925,1.013),
                   (.077,.16,.253,.417,.505,.59,.686,.773))[i]
        for k,dt in enumerate(pattern):
            t = time(.121)
            rate = uniform(.89,1.1)
            metal = resonance(t*rate,[(308,.68,.016),(612,.43,.012),
                                      (1131,.33,.012),(2262,.22,.009)])
            metal += .53*noise(t,772,4620)*np.exp(-t/.0033)
            pan = side-.17*k/len(pattern)
            db = level-5.1+uniform(-1.13,1.46)
            place(at+dt,metal*fade(t,.00084,.031),db,pan,.25,.053)
            tooth = resonance(t*rate,[(441,.54,.012),(1481,.22,.007)])
            place(at+dt+.028,tooth*fade(t,.001,.043),db-9,pan,.17)
        end = at+pattern[-1]
        o.paper(at+.054,pattern[-1]+.21,level-10.6,side,side-.24,.11)
        o.tap(end+.109,level-6,side-.18,.52)


def breaker(at,index):
    """A short latch, the heavy contact opening and its rubber stop."""
    t = time(.32)
    pan = (-.21,.11,.26)[index]
    r = (1.,1.025,.96)[index]
    plate = resonance(t*r,[(83,.87,.056),(149,.94,.039),(243,.74,.042),
                           (351,.46,.031),(728,.32,.024),(1359,.17,.009)])
    latch = noise(t,512,3300)*np.exp(-t/.0067)
    body = noise(t,75,443)*np.exp(-t/.042)
    level = (-23.9,-24.7,-23.3)[index]
    place(at,(plate+.63*latch+.54*body)*fade(t,.00087,.098),level,pan,.076,0)
    stop = resonance(t*r,[(104,.69,.041),(224,.74,.034),(451,.32,.018)])
    stop += .43*noise(t,230,1453)*np.exp(-t/.008)
    place(at+.049,stop*fade(t,.0018,.086),level-5.6,pan-.092,.063,0)


def tower():
    # The teleprinter's last notes recede into two slowly beating bows.
    # Neither the strings nor the fan starts a new note on a trip.
    section(37.78,4.99,(35,42,47,50),-34.2,1.17,1.79)
    strings(39.49,5.91,47,-32.7,.18,.16,1.53,2.01,4)
    strings(40.37,4.11,48,-36.3,-.26,.11,1.46,1.61,3)
    strings(40.76,5.36,35,-33.4,.07,.21,1.27,2.29,3)
    piano(38.49,47,-29.1,-.21,2.32,.32)
    wind(39.63,50,-33.4,1.91,flute=False)
    piano(41.57,42,-29.3,-.17,2.32,.32)

    # Each relay removes part of the transformer load. The windings
    # follow immediately. The fan blades spin down under their inertia.
    origin = 37.78
    t = time(10.96)
    load = np.ones_like(t)
    for i,at in enumerate(BREAKERS):
        breaker(at,i)
        load -= (.34,.29,.37)[i]*smooth((t-(at-origin))/.053)
    rpm = 1-.82*smooth((t-(BREAKERS[-1]-origin))/2.13)
    theta = TAU*np.cumsum(39.5*rpm)/SR
    blades = (.69+.25*np.sin(theta))*noise(t,93,527)
    blades += .32*np.sin(4*theta)+.15*np.sin(8*theta)
    motor = blades*(.39+.61*load)*rpm**1.4
    place(origin,motor*fade(t,1.26,1.08),-32.7,-.21,.17,.046)
    phase = TAU*50*t
    current = .66*np.sin(phase)+np.sin(2*phase+.3)+.38*np.sin(4*phase)
    current += .17*np.sin(6*phase)+.14*noise(t,128,341)
    place(origin,current*load*fade(t,1.01,.51),-30.6,.18,.14,.054)

    # Rain on the workshop windows is still audible once the plant
    # has gone quiet. A few impacts reach the sill through the glass.
    for side in (-.64,.64):
        t = time(12.38)
        gust = .8+.16*o.drift(t,1.8)+.11*o.drift(t,7.7)
        rain = .86*noise(t,155,814)+.58*noise(t,850,3280)+.21*noise(t,2710,6920)
        place(37.49,rain*gust*fade(t,2.31,1.07),-35.9,side,.12,.048)
    for _ in range(156):
        at = uniform(38.04,48.91)
        t = time(.111)
        body = noise(t,uniform(640,1150),uniform(1640,5310))*np.exp(-t/uniform(.004,.015))
        place(at,body*fade(t,.0017,.032),uniform(-50.3,-42.1),uniform(-.76,.76),.14,.078)


def lamplight():
    # Let the last breaker decay for a full beat. Follow the wing across
    # the wet window on one low A, then resolve to D as the bulb catches.
    strings(46.394,3.79,57,-33.1,-.18,.15,.96,1.44,3)
    piano(46.81,57,-28.8,-.16,2.53,.34)
    wind(47.12,64,-32.1,1.86,flute=False)
    strings(47.33,3.25,62,-34.2,.24,.12,.83,1.39,3)
    t = time(.117)
    switch = noise(t,562,1720)*np.exp(-t/.007)+.33*noise(t,126,305)*np.exp(-t/.024)
    place(48.12,switch*fade(t,.001,.033),-39.2,.16,.22,.035)
    piano(48.18,66,-27.8,.21,2.27,.34)
    harp(48.61,69,-30.1,.26,1.81)


def pixel(at, key, span, level, side, softness):
    """A small pulse oscillator opening into the sound of the piano."""
    t = time(span)
    f = hz(key)
    # The little speaker rolls off high harmonics. Sum only the partials
    # that fit inside its passband. The upper voices decay first.
    phase = TAU*f*(t+.00029*(1-np.exp(-t/.031)))
    pulse = np.zeros_like(t)
    duty = uniform(.34,.46)
    for h in range(1,min(13,1+int(4600/f))):
        gain = math.sin(math.pi*h*duty)/h**(1.07+softness*1.06)
        pulse += gain*np.sin(h*phase)*np.exp(-t*(1.71+.91*h))
    beat = np.sin(phase*1.0024)*np.exp(-t*1.28)
    pulse += (.15+.39*softness)*beat
    place(at,pulse*fade(t,.004+.019*softness,min(.32*span,.54)),level,side,.17,.31+.21*softness)


def boot():
    # The printed dots are now five little square voices. Their response
    # divides into 88 shorter notes, moving across the CRT in rows.
    section(49.02,3.06,(47,54,62,66),-33.7,.55,.91)
    piano(49.09,59,-27.2,-.14,2.14,.56)
    for i,key in enumerate(THEME):
        at = 49.39+i*.31
        pixel(at,key,.55,-27.2-.21*i,-.21+.118*i,.09)
        pizz(at+.013,key-12,-31.4,.24-.103*i,.53)
    bars = (
        (31,(43,50,59,66),(67,71,74,78)),
        (30,(42,50,57,62),(66,69,74,78)),
        (40,(52,59,62,67),(67,71,74,76)),
        (33,(45,52,61,67),(69,73,76,81)),
    )
    for i,(root,chord,arp) in enumerate(bars):
        at = 50.90+1.33*i
        section(at-.18,1.95,chord,-32.9+.96*i,.51,.58)
        bass(at,root,-28.3+.91*i,1.58)
        for k,key in enumerate(arp[:3]):
            on = at+(.03,.69,1.01)[k]
            piano(on,key,-28.1+.82*i-.82*k,-.16,1.74,.55)
            if k==0:
                wind(on-.029,key-12,-32.6+i*.91,.86,flute=False)
        count = (10,18,26,34)[i]
        for k in range(count):
            u = k/count
            n = arp[(0,1,2,3,2,1,0,2)[k%8]]
            side = (2*u-1)*.52*(1-2*(i%2))
            level = -34.5-.78*i+uniform(-1,.89)
            pixel(at+1.33*u,n+12,.29-.036*i,level,side,.18+.12*i)
    # The machine starts on a warm D6/9. A short echo introduces
    # the opening of the windmill melody.
    section(56.12,2.78,(38,50,57,66,71),-30.8,.64,.94)
    bass(56.4,38,-24.7,2.08)
    for i,key in enumerate(DAWN):
        pixel(56.4,key,2.65,-29.5-.61*i,-.37+.187*i,1)
        harp(56.425+i*.034,key,-30.6-i*.56,.24-.13*i,2.41)
    piano(56.4,74,-25.2,-.12,2.52,.61)
    section(58.31,2.04,(45,52,59,64),-33.4,.57,.75)
    for i,key in enumerate((71,69,66,64)):
        at = 57.36+.56*i
        pixel(at,key+12,.87,-32.2-.73*i,.11,.43)
        piano(at+.027,key,-27.9-.58*i,-.13,2.07,.51)


def keyboard():
    # The two spaces and the return have lower body modes than the letters.
    for i,(letter,strike) in enumerate(zip(KEYS,STRIKES,strict=True)):
        enter = letter=="\n"
        at = 60+strike
        deep = enter or letter==" "
        side = (.31,.05,.35,.15,.23,.29,.21,.23,.09,.29,.34,.12,.35,.41)[i]
        t = time(.14)
        r = uniform(.94,1.07)*(.81 if deep else 1)
        cap = resonance(t*r,[(271,.67,.025),(579,.54,.017),(938,.37,.021),
                              (1797,.26,.009),(3011,.13,.006)])
        touch = .65*noise(t,600,4440)*np.exp(-t/.0034)
        level = -28.1 if enter else -31.3+uniform(-1.1,.75)
        place(at,(cap+touch)*fade(t,.0009,.034),level,side,.19,.026)
        up = resonance(t*r,[(726,.59,.014),(1264,.37,.011),(3094,.16,.006)])
        place(at+(.083 if deep else .061),up*fade(t,.00094,.037),level-9,side,.19)


def winter():
    # A new orchestration of January's four-bar windmill. A quiet piano
    # leaves the keys exposed. The snow brings the treble in an octave up.
    q = .64
    for beat,note,beats in j.MILL_LINE:
        at = 60.08+beat*q
        light = 64.5<=at<=68.8
        level = (-25.5 if light else -27.9)+min(1.49,beats)
        piano(at,note,level,-.14,1.82+q*beats,.55)
        if beat<3.75:
            wind(at-.029,note+12,level-6.8,beats*q+.13)
        if light:
            harp(at+.019,note+12,level-4.8,.32,1.84)
            wind(at-.029,note+12,level-5.9,beats*q+.13)
    for i,(beat,key,beats) in enumerate(j.MILL_BASS):
        at = 60.08+beat*q
        chord = ((50,57,66),(43,50,59),(49,57,64,69),(52,59,62),(45,52,61,67))[i]
        if i==0:
            # Repeat the same opening bow at the original cut. The
            # Colossus release contains its first 160 ms.
            state = o.RNG.bit_generator.state
            section(26.84,beats*q+.79,chord,-34.2,.61,.72)
            o.RNG.bit_generator.state = state
        section(at-.24,beats*q+.79,chord,(-34.2,-34.8,-31.8,-32.8,-33.4)[i],.61,.72)
        bass(at+.031,key,-29.8 if i<2 else -27.7,beats*q+.27)
    section(69.98,2.31,(47,54,62),-34,.54,.94)
    wind(70.39,62,-31.2,1.5,flute=False)


def snowfall():
    # The snow moves in an arc. Short bowed harmonics have no attack
    # transient, so the final keyboard contact remains distinct.
    for d in (-1,1):
        t = time(3.5)
        u = t/3.5
        side = d*.68*np.sin(TAU*(u-.19))
        air = noise(t,123,632)+.48*noise(t,1050,4160)
        air *= (.84+.16*o.drift(t,4))*fade(t,1.34,1.76)
        place(64.5,air,-35.8,side,.05,.46)
    pitches = (93,88,90,85,81,88,97,93,88,85,81,76)
    for i in range(62):
        u = i/62
        at = 64.5+3.5*u
        note = pitches[i%len(pitches)]
        f = hz(note)*uniform(.997,1.003)
        t = time(uniform(.25,.56))
        flake = np.sin(TAU*f*t)+.27*np.sin(TAU*(f+3.41)*t)
        side = .81*math.sin(TAU*u*1.7)+uniform(-.14,.14)
        level = -47.7+5.61*math.sin(np.pi*u)+uniform(-2,1.6)
        place(at,flake*fade(t,.114,.235),level,side,.04,.7)


def drawing():
    # The low B from the snow scene stays underneath the compass.
    # Delay the piano's response until the metal tips have both sounded.
    section(71.21,2.63,(47,54,62,69),-33.8,.72,.63)
    section(73.27,2.79,(43,50,59,66),-34.6,.54,.68)
    harp(71.26,54,-27.4,.03,2.53)
    piano(71.72,62,-26.5,-.14,2.98)
    piano(72.36,66,-28.7,-.17,2.76)
    wind(72.6,59,-31.2,1.52,flute=False)
    piano(74.72,67,-26.4,-.16,1.93)
    piano(75.23,66,-27.3,-.14,1.92)
    harp(75.7,64,-27.7,.16,1.87)
    section(75.46,2.08,(45,52,61,67),-33.1,.63,.67)
    section(76.99,2.93,(38,50,57,66),-34.4,.68,.83)
    bass(76.1,33,-28.5,1.65)

    # Seven plucks, no additional downbeat on the board. Each new edge
    # supplies a higher open string, beginning at A3 and ending at D5.
    for i,note in enumerate(LINKS):
        at = 77.4+.26*i
        side = (-.035,.16,.345,.41,.27,.08,.19)[i]
        pizz(at,note,-23.3-.31*i,side,.96)
    # Lower strings bend the harmony while the pins slide. The last
    # two notes complete the ascent as the new links settle into place.
    section(79.32,2.08,(43,50,59,66),-32,.48,.61)
    section(80.86,2.09,(45,52,61,67),-31.9,.63,.59)
    wind(79.43,59,-30.7,1.51,flute=False)
    wind(80.92,61,-31.2,1.47,flute=False)
    strings(80.06,2.77,76,-35,-.27,.17,1.72,.39,4)
    for i,note in enumerate((55,59,62,66,64,61,57)):
        harp(79.62+.39*i,note,-30+.52*i,-.31+.053*i,1.71)
    section(82.27,3.11,(50,57,62,66),-30.6,.71,.92)
    bass(82.64,38,-25.1,2.78)
    for i,(at,note,side) in enumerate(((82.5,78,.06),(82.82,81,.34))):
        pizz(at,note,-24.6-.4*i,side,.93)
        chime(at+.004,-27.2,side,hz(note),.47,1.26)
    horn(83.17,62,-29.1,1.67)
    wind(83.26,78,-31.2,1.17)
    for i,note in enumerate((57,62,66,69,74,76,78,81)):
        harp(83.27+.201*i,note,-31.4+.58*i,.43-.14*i,1.84)


def compass():
    for i,at in enumerate((73.36,74.38)):
        t = time(.31)
        tip = resonance(t*(1-.057*i),[(317,.53,.028),(781,.35,.017),
                                       (1702,.27,.023),(2976,.11,.012)])
        point = noise(t,891,5960)*np.exp(-t/.0029)
        place(at,(tip+.47*point)*fade(t,.00057,.041),-28.1-i*.45,.021+.153*i,.24,.064)
    # Give each of the seven original and two additional links one contact.
    for i in range(9):
        at = 77.4+.26*i if i<7 else (82.5,82.82)[i-7]
        side = (-.035,.16,.345,.41,.27,.08,.19,.06,.34)[i]
        t = time(.23)
        metal = resonance(t*uniform(.94,1.05),[(327,.46,.023),(803,.53,.018),
                                                (1937,.43,.026),(3310,.14,.011)])
        metal += .53*noise(t,643,4120)*np.exp(-t/.0041)
        place(at,metal*fade(t,.00096,.05),-34.5 if i<7 else -29.8,side,.24,.078)
    t = time(2.25)
    u = t/2.25
    for i in (-1,1):
        # The same steady push on both pins. Grit catches independently.
        pressure = np.sin(np.pi*u)**.82*(.71+.28*o.drift(t,44))
        friction = .61*noise(t,195,545)+.21*noise(t,823,2330)
        edge = np.sin(TAU*(476+13*i)*t+.73*o.drift(t,19))
        side = .21+.142*i-.21*smooth(u)
        place(80.20,(friction+.061*edge)*pressure*fade(t,.17,.15),-36.1,side,.19,.08)


def constellation():
    # Now the five small ink notes span almost six seconds. A rising horn
    # under each fall in the violins gives the figure a new direction.
    bars = (
        (31,(43,50,59,66),(55,59,62,67)),
        (30,(42,50,57,62),(54,57,62,66)),
        (28,(40,47,55,62),(52,59,62,67)),
        (33,(45,52,59,64),(57,59,64,69)),
    )
    for i,(root,chord,arp) in enumerate(bars):
        at = 85+1.75*i
        db = (0,1.1,1.58,-1.9)[i]
        bass(at,root,-24.2+db,2.14)
        section(at-.29,2.44,chord,-29.7+db,.64,.76)
        for k in range(12):
            key = arp[(0,1,2,3,2,1,0,2,3,1,2,3)[k]]
            u = k/12
            pos = math.sin(TAU*(u+i)*.55)
            harp(at+.016+u*1.75,key+12,-35.4+db,.63*pos,1.56)
            if k%2==0:
                pizz(at+.029+u*1.75,key,-34.3+db,-.39*pos,.59)
        for k,key in enumerate((root+12,root+19,root+24)):
            strings(at+.58*k,.62,key,-35.1+db,.24,.2,.11,.27,3)
    line = (85,86.18,86.75,88.28,88.82,90.56)
    for i,key in enumerate(THEME):
        at = line[i]
        span = line[i+1]-at
        level = (-22.8,-24.2,-22.5,-23.8,-23.4)[i]
        piano(at,key+12,level-1.1,-.16,2.46,.62)
        strings(at-.19,span+.55,key+12,level-6.7,-.26,.25,.34,.41,5)
        wind(at-.039,key,level-6.8,span+.19)
        horn(at-.079,(59,62,66,57,59)[i],level-5.4,span+.39,.22)
    # Let the arpeggios fall away as the lattice comes to rest.
    piano(90.62,69,-25.2,-.18,2.61,.69)
    wind(90.6,64,-31.1,1.61,flute=False)
    for side in (-.74,.74):
        o.air(84.51,6.94,-38.9,83,639,side,2.21,3.12,.43)

    # Four more seconds on the star field. The open A resolves to D,
    # leaving only held strings under the last two notes of the flute.
    # An inner voice holds the ninth into the larger field of proofs.
    section(91.56,4.94,(38,50,57,66),-32.1,.92,1.51)
    strings(91.63,4.58,76,-35.4,-.24,.19,1.24,1.36,3)
    piano(91.98,62,-25.6,-.11,4.14,.71)
    harp(92.07,69,-30.2,.23,3.71)
    wind(92.49,78,-32.9,1.09)
    wind(93.47,76,-33.8,1.88)
    strings(93.89,2.62,57,-34.5,.17,.19,.91,.93,3)


def proofs():
    # Stay on the low D and keep the lattice's E in the flute as the
    # next field appears. The horn answers with Daybreak an octave down.
    section(95.56,2.08,(43,50,59,66),-33.5,.69,.67)
    section(97.04,2.17,(42,50,57,64),-32.1,.73,.68)
    wind(96.03,76,-33.7,1.16)
    for i,key in enumerate(DAWN):
        at = 96.18+.47*i
        harp(at,key,-29.2+.59*i,-.18+.09*i,2.16)
        if i<4:
            horn(at-.063,key-12,-33.4+.6*i,.71,.23)
    # Bring the short plucks from the seven brass rods back under the
    # glass. The last two gold points complete the climb to D6.
    for i,(at,key) in enumerate(zip(GOLD,(62,69,71,74,76,78,81,83,86))):
        side = (-.33,.11,.48,-.08,-.44,.21,-.26,.36,.04)[i]
        chime(at,-24.5-.26*i,side,hz(key),.47+.028*i,.79+.04*i)
        pizz(at,key-12,-27.1-.25*i,side,.72)
        harp(at+.013,key,-29.3-.34*i,side*.5,1.51)
        # As on the board, a point of brass gives the attack an edge.
        # Keep it especially short where the last three tones overlap.
        t = time(.18)
        edge = resonance(t,[(hz(key)*2.013,.51,.028),
                            (1786+49*i,.38,.018),(2981+61*i,.21,.012)])
        place(at,edge*fade(t,.0011,.056),-33.4-.34*i,side,.11,.15)
    # Widen the accompaniment under the nine proofs. The piano gives
    # way to strings and horn as the intervals between attacks shrink.
    for i,(at,root,chord) in enumerate((
        (98.39,40,(52,59,62,67)),
        (99.54,35,(47,54,62,69)),
        (100.48,33,(45,52,61,67)),
    )):
        section(at,1.72,chord,-31.8+1.21*i,.59,.53)
        bass(at+.16,root,-27.1+1.06*i,1.65)
        horn(at+.02,(55,59,61)[i],-32.1+1.18*i,1.27,.29)
    # The five ink notes return in long bows. Each one takes a little
    # more time, opening a space for the glass butterfly to cross.
    section(101.38,2.64,(38,50,57,66,69),-28.1,.57,.97)
    section(103.3,2.98,(43,50,59,64),-30.1,.82,1.28)
    bass(101.63,38,-22.9,2.69)
    bass(103.78,31,-26.7,2.01)
    ritard = (101.6,101.95,102.49,103.28,104.31,105.79)
    for i,key in enumerate(THEME):
        at = ritard[i]
        span = ritard[i+1]-at
        level = (-23.7,-23.9,-22.8,-24.8,-27.7)[i]
        strings(at-.16,span+.57,key+12,level-4.9,-.31,.23,.34,.43,5)
        horn(at-.089,key-12,level-4.17,span+.34,.24)
        wind(at-.031,key,level-6.03,span+.21)
        piano(at+.062,key,level-.93,-.13,2.37,.67)
    for i,note in enumerate((62,69,74,78,81,86)):
        harp(101.66+i*.103,note,-29.5-.65*i,.41-.16*i,2.53)
    wind(104.94,59,-32.1,1.29,flute=False)
    strings(101.71,3.17,74,-32.5,.36,.16,1.08,1.37,3)


def scatter():
    # Each point contributes one quiet strand to a bowed chord. An
    # overlapping set of 44 smaller chimes crosses it in two directions.
    rows = ((67,71,74,78),(66,69,74,76),(67,71,74,76),(66,69,71,74),
            (64,69,73,76),(66,69,74,78),(67,71,74,76))
    for i in range(353):
        u = i/353
        at = 96+8.19*u
        chord = rows[min(6,int((at-96)/1.21))]
        key = chord[i%4]+12*(i%3==1)
        t = time(uniform(.43,.97))
        f = hz(key)*uniform(.994,1.006)
        bow = np.sin(TAU*f*t)+.19*np.sin(TAU*2.003*f*t)
        side = uniform(-.88,.88)
        level = -56.5+5.61*math.sin(np.pi*u)+uniform(-2,1.34)
        place(at,bow*fade(t,.28,.43),level,side,.064,.73)
    for i in range(44):
        u = i/43
        at = 99.01+5.48*(.49*u+.51*u*u)
        chord = rows[min(6,int((at-96)/1.21))]
        f = hz(chord[(i//2)%4]+12)
        t = time(.79)
        x = resonance(t,[(f,1,.173),(f*1.003,.27,.143),
                         (f*2.008,.24,.067),(f*3.08,.09,.023)])
        side = math.sin(TAU*u*1.13-.89)*.78
        level = -40.3+4.88*math.sin(np.pi*u)+uniform(-1.1,1.17)
        place(at,x*fade(t,.011,.26),level,side,.09,.63)


def atrium():
    # April's A–D–E–F♯ phrase returns, first in the glass and then in
    # the lower orchestra. No key or landing in this scene.
    section(105.56,2.37,(43,50,59,66),-32.6,.76,.76)
    section(107.21,2.33,(42,50,57,64),-32.2,.73,.81)
    for i,key in enumerate((69,74,76,78)):
        at = 106.13+.7*i
        duration = 1.13 if i==3 else .83
        harp(at,key,-26.6+.29*i,-.17,2.58)
        wind(at+.014,key-12,-31,duration,flute=False)
        chime(at,-30.7,-.33+i*.22,hz(key+12),.6,1.04)
    # Four successive galleries light up. The resonant notes go on
    # ringing after the light has moved on to the next row.
    bars = (
        (31,(43,50,59,62),(67,71,74,79),57),
        (35,(47,54,62,66),(66,71,74,78),62),
        (40,(52,59,62,67),(67,71,76,79),64),
        (33,(45,52,61,67),(64,69,73,76),66),
    )
    for i,(root,chord,notes,line) in enumerate(bars):
        at = 109+i
        section(at-.22,1.62,chord,-31.9+.87*i,.49,.65)
        bass(at+.018,root,-26+.72*i,1.54)
        horn(at-.085,line,-30.4+.82*i,1.34)
        piano(at,line+12,-26.7+.83*i,-.15,1.76,.64)
        strings(at-.18,1.61,line+12,-32.4+.95*i,-.25,.22,.48,.63,4)
        for k in range(4):
            harp(at+.03+k*.25,notes[k],-32+.58*i,.44-.31*k,1.78)
    section(112.75,2.72,(38,50,57,66,69),-29.5,.57,.96)
    bass(113.04,38,-23.7,2.02)
    wind(112.98,74,-28.9,1.37)
    piano(113,74,-23.8,-.16,2.97,.68)
    for i,key in enumerate((81,78,76,74)):
        harp(113.31+.48*i,key,-27.2-.72*i,.35-.19*i,2.19)


def illumination():
    # The distant walls answer each note once. Sustained glass travels
    # around the listener in four passes.
    chords = ((79,83,86,90),(78,83,86,90),(79,83,86,88),(81,85,88,91))
    for i,chord in enumerate(chords):
        for k in range(24):
            u = k/24
            at = 109+i+u
            side = (1-2*(i%2))*.87*math.sin((u-.5)*np.pi)
            key = chord[(k//4)%4]+(12 if k%4==3 else 0)
            f = hz(key)*uniform(.996,1.004)
            t = time(.59)
            x = resonance(t,[(f,1,.147),(f*1.004,.29,.129),
                             (f*2.012,.23,.069),(f*3.161,.09,.026)])
            level = -38.3+i*.49+uniform(-2.32,1.33)
            pulse = x*fade(t,.006,.16)
            place(at,pulse,level,side,.11,.63)
            place(at+.079,pulse,level-12,-.76*side,.02,.49)
    for side in (-.67,.67):
        o.air(107.74,7.71,-40.8,67,328,side,4.61,2.78,.45)


def newspaper():
    # A little bass figure in three under the financial page. Keep the
    # strings low and bring back the piano as the columns come into view.
    section(114.79,2.04,(47,54,62),-33.1,.71,.76)
    wind(115.07,62,-30.7,1.41,flute=False)
    o.paper(116.18,.66,-34.9,.5,-.18,.19)
    bars = (
        (35,(47,54,62,69),(66,64)),
        (31,(43,50,59,66),(62,59)),
        (40,(52,59,62,67),(64,67)),
        (33,(45,52,61,67),(69,73)),
    )
    for i,(root,chord,notes) in enumerate(bars):
        at = 116.04+1.74*i
        section(at-.19,2.41,chord,-34+.42*i,.73,.77)
        bass(at,root,-29+.43*i,1.98)
        piano(at+.044,notes[0],-26.7,-.14,2.43)
        piano(at+1.16,notes[1],-28.3,-.14,1.97)
        pizz(at+.58,chord[1],-30.4,.24,.74)
        pizz(at+1.16,chord[2],-32.9,.16,.63)
        if i>0:
            wind(at+.033,notes[0]-12,-32.6,1.21,flute=False)


def flight():
    # The first two bars pick up January's flight. The gliders then
    # turn in five quicker circles, each beginning with one ink note.
    for i,(root,chord,phrase) in enumerate((
        (38,(50,57,64,66),(74,69,76)),
        (30,(42,57,62,69),(78,76,74)),
    )):
        at = 123+1.6*i
        section(at-.21,2.12,chord,-32.5+1.36*i,.55,.52)
        bass(at+.013,root,-26.8+i,1.83)
        for k,note in enumerate(phrase):
            onset = at+(0,.80,1.30)[k]
            span = (.82,.53,.34)[k]
            piano(onset,note,-25.3+i-k*1.28,-.14,1.71,.56)
            strings(onset-.085,span+.35,note,-32+i-k*.81,-.24,.23,.25,.32,4)
        for k,n in enumerate((0,1,2,3,2,1)):
            pizz(at+.023+1.6*k/6,chord[n],-32+i,.39-.118*k,.55)

    for i,(root,chord,answer,arp) in enumerate((
        (31,(43,50,59,66),(71,67),(59,62,67,71)),
        (30,(42,50,57,62),(74,76),(57,62,66,69)),
        (35,(47,54,62,69),(74,78),(59,62,66,71)),
        (31,(43,50,59,66),(71,69),(59,62,67,71)),
        (33,(45,52,61,67),(69,73),(57,61,64,69)),
    )):
        at = 126.2+1.3*i
        weight = (.34,.62,.94,1,.61)[i]
        note = THEME[i]
        section(at-.16,1.84,chord,-31.7+4.1*weight,.47,.51)
        bass(at,root,-26.8+4.3*weight,1.64)
        strings(at-.16,1.72,note+12,-32.5+4.8*weight,-.27,.18,.39,.47,4)
        wind(at-.032,note,-32.2+3.7*weight,1.38)
        piano(at,note+12,-26.8+3.3*weight,-.17,1.97,.61)
        horn(at-.081,chord[2],-32.2+3.3*weight,1.03,.23)
        for k,n in enumerate(answer):
            piano(at+.63+.34*k,n,-28.4+3.2*weight-k,.13,1.37,.57)
        count = (6,8,10,12,8)[i]
        for k in range(count):
            u = k/count
            side = .71*math.sin(TAU*(u+i)*.73)
            pitch = arp[(0,1,2,3,2,1)[k%6]]
            onset = at+1.3*u+uniform(.012,.023)
            harp(onset,pitch+12,-37.1+4.6*weight,-side,1.31)
            pizz(onset+.009,pitch-12,-34.3+3.8*weight,side*.67,.44)
    # The final falling E hangs in the air until the cover lands. Feel
    # the impact on the wood before the piano resolves to D.
    section(132.44,1.63,(45,52,57,61),-32,.39,.55)
    wind(132.53,64,-29.3,1.19,flute=False)
    harp(132.71,69,-27.1,.15,1.77)
    harp(133.17,64,-27.6,.1,1.45)
    section(133.54,2.82,(38,50,57,66,69),-30.6,.52,1.16)
    piano(133.86,62,-23.9,-.06,3.11,.6)
    horn(133.75,57,-31.5,2.24,.19)
    for i,n in enumerate((57,62,66,69,74)):
        harp(133.9+.087*i,n,-29.5-.36*i,-.29+.113*i,2.44)
    piano(134.248,74,-26.2,.16,2.94,.65)
    wind(134.219,74,-32.9,1.54)


def binding():
    # Each group crosses the page more closely. Short overlapping paper
    # contacts gradually replace the sound of the air moving past.
    for i,(at,direction) in enumerate(((126.2,-1),(127.5,1),(128.8,-1),(130.1,1),(131.4,-1))):
        a.pass_by(at+.57,1.14,direction,(-36,-34,-33,-32,-34)[i],.38)
        for k in range(2+i):
            dt = .34+.74*(k+uniform(.02,.68))/(2+i)
            o.paper(at+dt,.197,-42.9+i*.66,.18*direction,-.11,.09)
    o.paper(132.38,.32,-33.4,.27,-.05,.25)
    # One hardback closes on the bookstand. The air escapes before the
    # low thump. The short brass latch resonance belongs to that one hit.
    o.air(133.38,.38,-34,117,851,.07,.27,.089,.095)
    t = time(.53)
    board = resonance(t,[(92,.64,.057),(163,.81,.052),(267,.56,.037),
                          (441,.44,.029),(734,.21,.022),(1646,.11,.038)])
    paper_edge = noise(t,248,2670)*np.exp(-t/.012)
    felt = .24*noise(t,101,467)*np.exp(-t/.042)
    place(133.75,(board+.74*paper_edge+felt)*fade(t,.0012,.13),-23.6,.035,.28,.119)


def verify(path,previous):
    y = j.decoded(path)
    assert len(y)==END*SR and np.isfinite(y).all()
    if path==WAV:
        prefix = round((MAY+START+a.PICKUP-a.START)*SR)
        assert np.array_equal(y[:prefix],previous[:prefix])
    loudness, lra, peak = o.meter(["-i",str(path)])
    print(f"{path.name}  {len(y)/SR:.3f} s  {loudness} LUFS  {lra} LU LRA  {peak} dBTP")
    assert peak < -1
    assert np.max(np.abs(y[-SR//50:])) < amp(-80)
    for start,end in ((-2,0),(0,9),(9,19),(19,27),(27,38),(38,49),
                      (49,60),(60,71),(71,85),(85,92),(92,96),(96,106),
                      (106,116),(116,123),(123,133),(133,135)):
        x = y[(MAY+start)*SR:(MAY+end)*SR]
        floor = np.mean(x.reshape(-1,SR//10,2)**2,axis=1).min()
        mono = np.mean(x.mean(axis=1)**2)/np.mean(x**2)
        print(f"May {start}–{end} s  Quietest 100 ms {10*math.log10(floor):.1f} dBFS  "
              f"Mono change {10*math.log10(mono):+.2f} dB")
        assert floor>amp(-38)**2 and mono>amp(-5)


def retain_pcm(score,reference,spans):
    """Retain approved 24-bit samples when a reverb edit moves a rounding boundary."""
    if reference is None:
        return
    approved = j.decoded(reference)
    for start,end in spans:
        original = approved[start*SR:end*SR]
        region = score[start*SR:end*SR]
        # Refuse to paper over a timing, performance or level change.
        if original.shape!=region.shape or np.max(abs(original-region))>2**-23:
            raise ValueError(f"Master differs by more than one 24-bit step in {start}–{end} s")
        region[:] = original


def render(reference=None):
    previous = j.decoded(PREVIOUS)
    assert len(previous)==MAY*SR
    # Independent performances share April's stereo room and hall.
    # Open up for the aerial, the night sky and the server galleries.
    parts = ((401,paper),(402,duet),(403,aerial),(404,winter),
             (405,drawing),(406,constellation),(407,atrium),
             (408,newspaper),(409,flight),(410,folding),(411,turbines),
             (412,keyboard),(413,snowfall),(414,compass),(415,illumination),(416,binding),
             (417,dispatches),(418,wire),(419,tower),(420,boot),(421,proofs),(422,scatter),(423,lamplight))
    positions = (-2,1,9,16,20,25,28,32,36,39,44,48,51,55,57,61,64,67,71,77,81,86,89,91.5,
                 95.5,98,101.6,103.3,105.5,107,112,115,117,123,129,132,134,136)
    widths = (.92,.85,.91,.86,1.05,1.18,.87,.86,1.02,.91,.84,.91,.89,1.03,.99,.87,.86,
              1.15,.91,.85,.94,1.17,1.22,1.1075,1.1075,1.09,1.23,1.24,1.1075,
              1.04,1.21,1.07,.91,.95,1.17,1.09,.88,.97)
    x = a.perform(START,LENGTH,parts,positions,widths)
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness, _, peak = o.meter(raw,x.astype("<f4").tobytes())
    # Keep the approved fader position outside the security reports.
    trim = min(4.4,-2.25-peak)
    print(f"May  {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
    score = np.zeros((END*SR,2),dtype="<f4")
    score[:len(previous)] = previous
    score[(MAY+START)*SR:] += amp(trim)*x
    del x
    retain_pcm(score,reference,((0,265),(293,374)))
    for path in (WAV,AAC):
        path.parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(["ffmpeg","-v","error","-y",*raw,"-c:a","pcm_s24le",str(WAV)],
                   input=score.tobytes(),check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(WAV),"-c:a","aac",
                    "-profile:a","aac_low","-b:a","192k","-movflags","+faststart",str(AAC)],check=True)
    for path in (WAV,AAC):
        verify(path,previous)


if __name__=="__main__":
    render(*sys.argv[1:])
