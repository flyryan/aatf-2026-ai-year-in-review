"""Follow the moving props in November. All times refer to the picture cut."""
import json
from pathlib import Path
from runpy import run_path
from subprocess import check_output
from types import SimpleNamespace

import numpy as np
from scipy import signal

from score import orch

here = Path(__file__).resolve().parent
october = SimpleNamespace(**run_path(str(here.parent/"october-foley.py")))
folder = here.parents[1]/"art/november/foley"
Track = october.sep.july["Track"]
sr, sec, tau = october.sr, october.sec, october.tau
band, hz, ease = october.band, october.hz, october.ease
trace, sample, take = october.trace, october.sample, october.take
seat, bloom = october.seat, october.bloom
haiku = (79, 81, 86)


def local(name, speed=1, start=0, end=None, limits=(70, 9400)):
    return sample(str(folder/name), speed, start, end, limits)


def motion(path, t):
    # Smooth physical traces sampled at twice the master frame rate.
    distance = np.linalg.norm(np.gradient(path, axis=0), axis=1)
    return trace(t, t[-1], distance/distance.max())


def brush(f, start, end, db, pan, weight, pitch, limits=(168, 3260)):
    # Friction excites a resonant surface. The hand or motor's velocity
    # drives the grains, so an object that is still cannot keep scraping.
    t = sec(end-start)
    velocity = trace(t, end-start, weight)
    friction = f.air(t, *limits)*velocity
    b, a = signal.iirpeak(hz(pitch), 19, fs=sr)
    body = signal.lfilter(b, a, friction)
    f.add(start, friction+body*(.85*np.std(friction)/np.std(body)), db, pan, .013, .049, .114)


def key(f, at, db, pan, scale=1):
    # Keep the two contacts in the original switch recording. The
    # leading touch is softer and the lever bottoms out on the frame.
    x = sample("switch", scale, 0, .146, (156, 5620))
    f.add(at-.0594/scale,x,db,pan,.039/scale,.043,.09)


def pluck(f, at, note, db, side, voice="harp", disc=False):
    # Keep the same players on both sides of the soundstage. A note
    # seen on the turntable comes back through the pickup as mono,
    # with a little wow at 33 1/3 rpm and a soft upper cutoff.
    bank = orch.banks[voice]
    nearest = min(bank,key=lambda k:abs(k-note))
    sound, lead = orch.source(f.rng.choice(bank[nearest]))
    rate = hz(note)/hz(nearest)
    t = sec(.49 if disc else .96)
    angle = tau*(100/3)/60*(t+at)
    pos = np.cumsum(rate*(1+.0027*np.sin(angle) if disc else np.ones_like(t)))
    x = np.interp(pos,np.arange(len(sound)),sound.mean(axis=1),right=0)
    if disc:
        x = band(np.tanh(x*.55),173,5920)
    f.add(at-lead/(rate*sr),x,db,side,.003,.24 if disc else .48,.13 if disc else .32)


def servo(f, start, end, db, pan, reach=True, reverse=False, path=None):
    # A larger geared motor than September's little hobby servos.
    # Run the bearing at the speed of the joint and keep the winding
    # noise inside the casing. At rest neither shaft draws current.
    t = sec(end-start)
    name = "reach" if reach else "wrist"
    shaft = take(name,1,151,4470)
    speed = motion(path,t) if path is not None else np.sin(np.pi*t/t[-1])
    # The bearings change speed only a little under load. More of the
    # difference in travel is heard in the pressure inside the cylinder.
    turn = np.cumsum(.91+.09*speed)
    rate = min(.44 if reach else .51, .75*len(shaft)/turn[-1])
    offset = f.rng.uniform(.062*sr,len(shaft)-turn[-1]*rate-.018*sr)
    idx = (turn[-1]-turn if reverse else turn)*rate+offset
    x = np.interp(idx,np.arange(len(shaft)),shaft)
    x = band(x,98,1681 if reach else 2213)
    # The floating plate underneath the drive picks up its vibrations.
    # Use the same pressure fluctuations for the plate and the motor.
    pitch = 231 if reach else 421
    ab = signal.iirpeak(pitch,7,fs=sr)
    body = signal.lfilter(*ab,x)
    air = f.air(t,142,1588)
    wave = x/np.std(x)+.81*body/np.std(body)+.41*air/np.std(air)
    f.add(start,wave*speed**1.42,db-1.4,pan,.021,.041,.081)


def receiver(f, times, sides, desk):
    # The same struck chime as October's three lines of poetry. Retune
    # its strongest mode and put its first crest on each visible flash.
    source = sample("chime")
    for at, pitch, pan in zip(times, haiku, sides):
        rate = hz(pitch)/2236.6
        t = sec(.71 if desk else .93)
        x = np.interp(t*sr*rate,np.arange(len(source)),source)
        if desk:
            # The desk speaker colours this first answer. Its surround
            # flexes with each note and the wooden base responds below.
            flex = .55+.45*np.cos((t+at-.0424/rate)*36)
            y = band(x,216,1740)*(.84+.16*flex)
            f.add(at-.0424/rate,y*np.exp(-3.19*t),-26.2,pan,.028,.21,.127)
            seat(f,at,-31.2,pan,hz(pitch-24),.079,.21)
        else:
            f.add(at-.0424/rate,band(x,102,3933),-26.5,pan,.042,.31,.25)
            f.gleam(at-.14,.62,-33.1,(pan,pan-.15),pitch-12)


def voice(f, w):
    a, b = w.signal, w.speaker[0]
    f.gleam(a-.13, b-a+.13, -32.1, (.14,.33), 86)
    f.gleam(a-.06, b-a+.19, -28.1, (.17,.33), 74)
    f.add(a-.65, take("river", .81, 90, 1773, 3.3, 4.96), -35.6, (-.34,.24), .59, .64)
    receiver(f,w.speaker,[.33,.32,.31],True)
    a,b = w.flip
    fast = abs(np.gradient(w.case))
    brush(f, a,b, -30.2, (.21,.35), fast/fast.max(), 54)
    f.add(a+.22, sample("board", .68, .57, 1.22, (95, 932)), -30.1, (.19,.34), .27, .27)
    seat(f, b, -24.4, .34, 169, .054, .42)
    key(f, b+.009, -27.1, .34, .86)
    # Harmonics of the copper trace shift at every change of direction.
    a,b = w.trace
    t = sec(b-a)
    x,y = np.transpose(w.copper)
    speed = motion(w.copper,t)
    slide = trace(t,b-a,(x-x.min())/np.ptp(x))
    tone = np.zeros_like(t)
    for n in (2,3,5,8):
        pressure = np.exp(-.75*(n-2-6*slide)**2)
        tone += pressure*np.sin(tau*hz(50)*n*t)
    f.add(a, (tone+.24*f.air(t, 291, 3892))*speed, -29.2, .17+.27*slide, .12,.11)
    seat(f, b, -29.2, .25, 113, .065, .32)


def linux(f, w):
    # Each count adds a grain of pencil lead. The illustrated leaves
    # are larger, so their 13 contacts carry the individual attacks.
    marks = [(v,0) for v in w.proposal]
    october.flecks(f, marks, -34.5, (.19,.39), (), .056, october.fibre())
    for i,at in enumerate(w.tray):
        k = (.372, .692, 1.02, .085)[i%4]
        rate = f.rng.uniform(.82,1.22)
        october.impression(f, at, "press", k, rate, -31.7+.16*i, .41, 4900)
        seat(f, at, -35.9+.11*i, .41, 251-5*i, .024,.34)
    time = sec(5.78)
    tube = f.air(time, 87, 1328)+.36*np.sin(2*np.pi*120*time)
    f.add(7.87, tube, -42.6, .21, .47, .62)
    f.add(13.09, take("card",1.04,223,3602,.08,1.177), -32.1, (.37,.06), .22,.37)


def diode(f, w):
    for i,(at,pan,n) in enumerate(zip(w.boot, (-.23,.16,.45), (55,57,62))):
        key(f, at, -28.2, pan, .83+.17*i)
        # The first speaker opens out. The hub has a lower, rounder
        # resonance. The tiny pet's motor winds up with its own voice.
        t = sec(.46)
        phase = tau*hz(n)*(t+.014*np.exp(-23*t))
        cone = np.sin(phase)+np.cos(2.005*phase)*.41+.24*np.sin(3.01*phase)
        f.add(at, cone*np.exp(-10*t), -27.9, pan, .029, .14)
    for i,at in enumerate(w.chase):
        side = .31+.09*i
        key(f, at, -29.8, side, 1.34-.1*i)
        t = sec(.25)
        speed = motion(w.leaps[i],t)
        x = np.array(w.leaps[i])[:,0]
        pan = .26+.0048*trace(t,.25,x)
        # A virtual pet, springing on the next tick of the clock.
        # Each leap catches a little friction from its moving feet.
        f.add(at+.04,f.air(t,274,2841)*speed,-34.1,pan,.029,.034,.076)
        seat(f,at+.236,-30.3,pan[-1],384-i*43,.026,.29)


def fermat(f, w):
    for i,run in enumerate(("september","november")):
        marks = w.hands[run]
        a,b = getattr(w, run)
        t = sec(b-a)
        turns = (11 if i==0 else 1.25)*t/(12*(b-a))
        pan = .211+.32*np.sin(tau*turns)
        wind = sample("board", .68, 0, 2.59, (97,1806))
        gear = np.interp((.22+turns*3.42)*sr, np.arange(len(wind)), wind)
        f.add(a, gear, -32.8, pan, .105,.09)
        # The escape wheel alternates tick and tock in both takes.
        # Locate each tooth in the recordings, then place it exactly
        # on its mark in the picture. Even at the faster hourly rate
        # no second tooth can ring inside the same frame.
        name,first,period = ("days",.085,.200) if not i else ("hours",.205,.223)
        watch = local(name,limits=(356,8690))
        for j,at in enumerate(marks):
            side = .211+.32*np.sin(tau*turns[min(len(t)-1,round((at-a)*sr))])
            center = round((first+j*period)*sr)
            window = watch[center-1920:center+1920]
            hit = (center-1920+np.argmax(abs(window)))/sr
            speed = (.68 if not i else .89)*f.rng.uniform(.965,1.035)
            click = local(name,speed,hit-.016,hit+(.085 if not i else .051),(314,6280))
            db = -32.9 if not i else -37.2
            f.add(at-.016/speed,click,db+(j%2)*1.41,side,.007,.031,.065)
            if j+1<len(marks) and (not i or (j+1)%6==0):
                seat(f,at,-33.1 if not i else -32.9,side,259-24*(j%2),.025,.25)
        # One stop on the last tick, damped by the clock case.
        seat(f,b,-25.5,pan[-1],157+13*i,.057,.33)
        tick = local(name,.49,hit-.016,hit+.077,(176,3510))
        f.add(b-.016/.49,tick,-28.5,pan[-1],.013,.091,.145)
    bloom(f, w.november[-1]-.12, 1.92, -31.2, (.32,.08), [43,50,59,62,67], .38)


def paris(f, w):
    # Nothing strikes the switch. The only contact here is on paper.
    october.paper(f, 30.2, -28.8, .26, .82)
    a,b = w.pen
    t = sec(b-a)
    x,y = np.transpose(w.ink)
    speed = motion(w.ink,t)
    # A downstroke carries more pressure than a returning line.
    angle = np.arctan2(np.gradient(y),np.gradient(x))
    speed *= trace(t,b-a,.72+.26*np.sin(angle))
    pen = october.nib(f,t,speed)
    edge = band(pen,684,4190)+.15*pen
    pan = .06+.27*trace(t,b-a,(x-x.min())/np.ptp(x))
    f.add(a,edge*speed,-28.9,pan,.016,.024,.017)
    # Listen through the window at the rain while the hand pauses.
    t = sec(5.34)
    for side in (-.26,.43):
        rain = f.air(t,342,4410)+1.14*f.air(t,193,624)
        rain *= .86+.14*np.sin(2.77*t+side)
        f.add(a,rain,-43.1,side,1.09,1.28,.08)


def grasp(f,w):
    servo(f,36.01,w.grasp-.174,-33.7,(.33,.24))
    for i,at in enumerate((w.grasp,*w.examples)):
        # Clamp, lift, return the cylinder to the bench, open the jaw.
        # The first clamp is a baseline. The next five are lifts.
        seat(f,at,-25.3,.24,218,.035,.37)
        f.add(at-.031,sample("marble",.89,0,.104,(156,3164)),-31.4,.24,.012,.029,.081)
        if i:
            path = w.lifts[i-1]
            side = .24+.0032*(np.array(path)[len(path)//2,0]-616)
            servo(f,at,at+.424,-31.4,(.24,side),path=path)
            seat(f,at+.424,-28.9,.24,139,.041,.27)
        t = sec(.152)
        x = f.air(t,350,2140)*np.exp(-9*t)
        f.add(at+.429,x,-36.2,.24,.024,.063,.031)
    servo(f,w.match-.168,w.match,-35.4,.24,False)


def apollo(f, w):
    a,b = w.match,w.landing
    key(f, a, -26.6, .19,.69)
    f.add(a-.055, take("metal",.89,162,2580,0,.518), -31.4,.19,.014,.148)
    t = sec(4.92)
    belt = sample("board",.48,0,2.63,(91,923))
    # Slats 42 units apart pass the drive. Read the actual position
    # of the tray so the rhythm follows the speed of the belt.
    rhythm = .69+.31*np.cos(tau*trace(t,4.92,w.belt)/42)
    f.add(a, belt[:len(t)]*rhythm, -30.9, (-.19,.35),.41,.48)
    servo(f,a,w.release,-30.9,(.11,.41),path=w.carry)
    # The two fingers part while the wrist is already lifting. Keep
    # following the joint as the arm folds back behind the belt.
    servo(f,w.release,w.retractEnd,-33.5,(.42,.33),False,True,w.retract)
    servo(f,w.release,w.release+.216,-35.4,.41,False,True,w.open)
    f.add(b-.049, take("metal",1,94,6453), -24.1, .36,.004,.46,.19)
    f.add(b-.21, take("shut",.92,66,2133,.615,1.192), -25.9,.37,.051,.19)
    f.add(b-.118,sample("catch",1,0,.247,(188,5033)),-26.3,.36,.067,.079,.085)
    seat(f, b, -23.7, .36, 167,.08,.84)
    seat(f,b+.088,-30.5,.37,294,.044,.65)


def brief(f,w):
    for i,at in enumerate(w.plans):
        pan = .02+.21*i
        rate = (1.39,1.08,1.23)[i]
        f.add(at-.417,sample("sheet",rate,.19,.77,(203,4560)),-32.7,pan,.12,.112,.071)
        october.impression(f,at,"stack",(.128,.819,1.194)[i],rate,-27.5,pan,3961)
    a = 51.77
    t = sec(w.fold-a)
    x = take("card",1,116,4780)[:len(t)]
    f.add(a,x*trace(t,t[-1],w.cover),-28.6,(.09,.38),.043,.099)
    october.impression(f,w.fold,"stack",.46,.79,-25.7,.38,4652)


def routes(f,w):
    f.add(54.37, take("river",1.08,292,2481,2.16,5.61), -36.6,(-.09,.28), .68,.71)
    t = sec(3.11)
    air = f.air(t,40,197)+.231*f.air(t,158,581)
    f.add(54.1, air,-31.3,(.39,.11),.75,.99)
    key(f,w.accept,-25,.16,1.14)
    seat(f,w.accept,-30.1,.16,183,.033,.61)
    # As the illustrated plane takes off from the turning paper, draw
    # out the arrival of the same jet that will pass overhead.
    t = sec(w.flyby-52.98)
    x = np.array(w.plane)[:,0]
    path = trace(t+52.98-54,w.flyby+.61-54,x)
    side = np.clip(.31+.002*(path-x[0]),.11,.54)
    u = ease(t/1.03)
    warm = local("overhead",.74,limits=(45,1509))
    f.add(52.98,warm[:len(t)]*u,-34.6,side,.23,1.9,.16)
    plane = local("overhead",1.28,limits=(57,7215))
    t = sec(len(plane)/sr)-3.049/1.28
    # Its recorded Doppler shift happens at closest approach. The
    # apparent angular velocity rises as it passes the listener.
    side=.56*np.tanh(t*1.74)
    f.add(w.flyby+t[0], plane*np.exp(-.76*t*t),-23.6,side,.39,.94,.17)


def tile(f, at, path, neon):
    # Both enamel tiles enter the same rack. The smaller reveal on the
    # second visit has the lower note, but the same two lips touch.
    t = sec(1.41)
    pan = np.clip(.26+trace(t,1.41,np.array(path)[:,0])*.00103,-.64,.74)
    brush(f,at-1.41,at,-31.6,pan,motion(path,t),63 if neon else 66)
    rate = .92 if neon else 1.05
    f.add(at-.028/rate, sample("marble", rate, 0,.221,(176,5019)), -24.7,pan[-1],.002,.079)
    seat(f, at, -23.3,pan[-1],164*rate,.064,.72)
    # First rebound of the sprung rack, now losing most of its energy.
    seat(f,at+np.pi/27, -34.1,pan[-1],281*rate,.022,.76)


def hydrogen(f,c):
    tile(f, c.hydrogen, c.rack[0], False)


def neon(f,c):
    tile(f, c.neon, c.rack[1], True)


def plate(data, name):
    # Record the whole movement on a separate track. The grab and the
    # lowering start before the music rejoins, so neither can share the
    # orchestra's crossfades. The first two seconds are pre-roll.
    origin = data["stage"]["shots"][name]
    bus = np.zeros((6*sr,2),dtype="f4")
    f = Track(bus,20261100+origin)
    c = SimpleNamespace(**data["crossing"])
    returning = name == "return"
    at = (c.reseat if returning else c.unlatch)-origin
    a,b = (c.lowerAt-origin,at) if returning else (at,c.clear-origin)
    lift = c.lower if returning else c.lift
    fast = abs(np.gradient(lift))
    weight = fast/fast.max()
    if not returning:
        servo(f,at-.98,at-.062,-31.1,(.42,.29),path=c.reach)
        key(f, at, -26.3, .28,.75)
        seat(f, at,-25.2,.27,186,.043,.68)
    brush(f, a,b,-30.3,.26,weight,59,(180,3447))
    if returning:
        # Keep the approved catch, spring, retreat and glint takes
        # independent of the new travel time. In the original recording
        # the rail drew 1.325 seconds of noise before those sounds.
        f = Track(bus,20261100+origin)
        f.rng.normal(size=round(1.325*sr))
    rail = take("drawer", 1, 221,3239)
    t = sec(b-a)
    x = np.interp(trace(t,b-a,lift)/560*(len(rail)-1),np.arange(len(rail)),rail)
    f.add(a,x*trace(t,b-a,weight),-32.7,.26,.083,.091)
    # The brass slips out of the base and rings freely until damped.
    friction = f.air(sec(.47), 163, 1898)
    october.sep.brass(f, at+.17, 62, .24, friction)
    if returning:
        f.add(at-.108, sample("catch", 1.09, 0, .249, (148,6317)), -24.1,.26,.061,.085)
        seat(f, at, -22.8, .26, 137,.066,.75)
        seat(f, at+np.pi/31,-32.9,.26,208,.029,.51)
        key(f, at+.239, -32.3, .28, .75)
        servo(f,at+.15,at+.88,-33.1,(.29,.41),reverse=True,path=c.retreat)
        f.gleam(c.glint-origin-.21,.62,-30.7,(.43,.19),76)
    onset = round((2+(a if returning else at-.98))*sr)
    assert not np.any(bus[:onset]) and np.any(bus[onset:onset+sr//1000])
    assert not np.any(bus[-sr//8:])
    return bus


def filing(f,c):
    # The plate's empty groove resolves into the original July pane.
    # Here the impact is a small illustration behind the court filing.
    f.add(66.46, take("card", .91, 97, 4328), -31.1, (.12,.27), .29,.71)
    at = c.fracture
    f.add(at-.017, sample("pane", band=(196,6420)), -24.5, .13,.002,.17,.193)
    f.add(at-.005, sample("shards",.81,0,.231,(140,6946)), -29.4,.13,.002,.085)
    f.add(at+.232,sample("shards",.91,.32,1.38,(448,6891)),-32.8,(.28,.08),.068,.296)
    october.impression(f,c.stamp,"stack",.128,.81,-22.9,.39,4103)
    seat(f,c.stamp,-22.4,.36,122,.077,.45)
    f.add(c.stamp+.1, take("fibre",.82,391,5701,.16,.52),-34.3,.36,.051,.216)


def collapse(f,c):
    at = c.collapse
    t = sec(at-73.2)
    u = ease(t/t[-1])
    # Rising pressure. Drain the high frequencies on the exact frame
    # the rim appears. Keep the bass slowly falling beneath the light.
    for sign in (-1,1):
        grains = f.air(t,364,4415)*u**3
        thermal = f.air(t,67,391)*(.2+.8*u)
        x = (thermal+.194*grains)*(.61+.39*np.sin(9*t+sign)**2)
        f.add(73.2,x,-26.8,.22+sign*.39*(1-u),.48,.037,.064)
    t = sec(3.1)
    phase = tau*(hz(26)*t+3.3*(1-np.exp(-22*t))+2.8*(1-np.exp(-3.66*t)))
    x = np.sin(phase)+.77*np.sin(phase*2.002)+.71*np.sin(3*phase)*np.exp(-t)
    # A short band of upper partials keeps the abrupt change audible
    # on a phone even when the fundamental is below its speaker range.
    x += (.66*np.sin(5*phase)+.37*np.sin(8*phase))*np.exp(-7*t)
    f.add(at,x*np.exp(-2.5*t),-20.2,.02,.014,.57,.137)
    for side in (-.76,.76):
        air = f.air(t,47,276)+.27*f.air(t,241,1731)*np.exp(-4*t)
        f.add(at+.006,air*np.exp(-2.79*t),-23.3,(.18,side),.013,.86,.23)
    bloom(f,at+.18,3.93,-29.7,(.13,.31),[38,50,57,62,69],.53)
    # Listen from inside the rim while the drawing turns edge-on.
    f.add(78.18,take("crystal",-.83,465,4681,.139,1.935), -35.6,(.38,.04),.82,.36)
    f.gleam(79.5,1.42,-32.6,(.08,.22),69)


def windmill(f,c):
    # The recording and glass contacts are the same ones used for
    # moves 2–23. Map the bridge's curved path into playback speed.
    a,b = c.roll,c.land
    t = sec(b-a)
    pan = trace(t, b-a, np.array(c.marble)[:,0]*2-1)
    path = np.linalg.norm(np.gradient(np.array(c.marble),axis=0),axis=1)
    velocity = trace(t,b-a,path/np.mean(path))
    source = sample("roll",1,.11,2.209,(85,4600))
    pos = np.cumsum(.3+.753*velocity)
    texture = np.interp(pos,np.arange(len(source)),source)
    f.add(a,np.tanh(16*texture)*np.sqrt(velocity),-23.1,pan,.04,.093,.15)
    f.add(a-.022,sample("marble",1.21, end=.128),-25.9,pan[0])
    f.add(b-.029,sample("marble",.96),-21.7,pan[-1])
    seat(f,b,-22.1,pan[-1],134,.06,.46)
    # The bells were already lit. The axle turns now, and every sail
    # sends a different fold of air over the microphone on its way down.
    size = 5.89
    t = sec(size)
    phase = trace(t,size,c.sails)
    rate = np.gradient(phase)*sr/1.47
    for i in range(4):
        angle = phase+i*tau/4
        swing = (.5+.5*np.sin(angle))**12
        wind = f.air(t,76,1080)+.121*f.air(t,1241,4067)
        side = .25+.31*np.cos(angle)
        f.add(b,wind*rate*swing,-26.4,side,.21,.83,.146)
    axle = sample("board",.39,0,2.76,(83,1259))
    gear = np.interp(np.cumsum(rate), np.arange(len(axle)), axle)
    f.add(b,gear*rate,-30.4,.31,.08,.74)
    f.gleam(b+.08,.79,-33.3,(.44,.29),78)
    bloom(f,c.turn-.69,1.34,-29.1,(.31,.23),[54,57,62,69,74],.48)
    f.gleam(c.turn,c.spindle-c.turn,-30.3,(.46,.29),78)
    october.sep.brass(f,c.spindle,66,.29,f.air(sec(.42),141,2048))


def pulse(f, at, note, level, side):
    # A passing clock edge makes a single stroke against an enclosed
    # circuit board, bringing the whole board briefly into resonance.
    t = sec(.48)
    phase = tau*hz(note+12)*(t+.003*(1-np.exp(-76*t)))
    body = np.cos(phase)+.54*np.sin(1.998*phase)+.08*np.sin(4.01*phase)
    f.add(at,body*np.exp(-16*t),level-.97,side,.004,.14,.121)
    seat(f,at,level-4.8,side,251,.021,.68)
    pluck(f,at,note+24,level-5.4,side,"plucked-violins",True)
    f.gleam(at-.11,.36,level-10.2,side,note+36)


def chip(f,c):
    for at,side in zip(c.multiplier, (.11,.39,.39)):
        f.gleam(at-.51,.54,-30.9,(side-.17,side),66)
        pulse(f,at,45,-21.1 if at==c.multiplier[-1] else -22.5,side)


def bell(f,c):
    # Match the roller speed to the moving strip. The last feed ends
    # at a perforation, then the ticket tears free under its own weight.
    at = c.bell
    ticker = local("tape",end=2.34,limits=(188,6184))
    t = sec(2.34)
    rate = abs(np.gradient(c.ticket))
    velocity = trace(t,2.34,rate/rate.max())**.53
    f.add(c.ticker-.34,ticker*velocity,-27.9,(.49,.24),.063,.014,.11)
    paper = take("fibre",1,201,3713)[:len(t)]
    f.add(c.ticker-.34,paper*velocity,-33.7,(.45,-.23),.18,.11)
    tear = c.ticker+2
    october.flecks(f,[(tear-.071+.0041*j,0) for j in range(32)],-30.2,
                   (.32,.28),(),.056,sample("sheet"))
    seat(f,tear,-29.7,.34,233,.031,.39)
    f.add(tear,take("file",1.14,220,4601,.12,.499),-31.7,(.29,.15),.04,.089)
    # Wind up the arm along its arc and set the real strike on contact.
    t = sec(.58)
    brush(f, at-.58, at, -31.4,.42,motion(c.hammer,t),57,(152,2810))
    # Two lightly detuned modes of a larger brass bell. The wooden
    # carriage takes the first impulse. Reflections travel into the river.
    for rate,db,pan in ((.48,-23.3,.33),(.24,-27.6,.31),(.97,-33.8,.32)):
        x = local("clapper", rate, 0, min(2.42,3.32*rate))
        t = sec(len(x)/sr)
        f.add(at-.0739/rate, x*np.exp(-.37*t),db,pan,.031,.73,.29)
    seat(f, at,-24.1,.32,163,.117,.66)
    f.add(at+.29, take("river",.92,130,3881,2.79,5.62),-30.6,(.38,-.34),.91,.74)
    for i in range(3):
        side = (.51,.06) if i%2==0 else (.04,-.33)
        f.gleam(at+.45+.18*i,1.59,-36.1-i,side,(69,76,81)[i])


def unforced(f,q):
    # The streamlines have been moving since September. Their first
    # sweep comes in under the answering strings above the city.
    a,b = q.spire-1.2825,q.ruler+.45
    t = sec(b-a)
    age = t+a
    turns = age-274.34
    core = ease((age-275.39)/2.17)
    phase = tau*(6+.39*turns+.024*turns**2+.44*core**2)
    gain = np.interp(age, [a,q.spire,q.night,275.6,q.throat,q.throat+.66,b],
                   [.14,1,.86,.71,.96,1.41,0])
    for sign in (-1,1):
        front = (.5+.5*sign*np.cos(phase))**2.21
        width = .06+.59*ease((age-a)/2.37)*(1-.76*core)
        side = .12+.13*core+sign*width*np.sin(phase)
        # One current brings the low, close sound of the river. The
        # other carries finer droplets past the listener's shoulder.
        raw = take("current" if sign==1 else "river",.73,128,3800)
        stream = raw[:len(t)]/np.std(raw)
        wind = f.air(t,49,602)+(.14+.38*core)*f.air(t,922,5330)
        x = stream*.46+wind/np.std(wind)
        f.add(a,x*(.36+.64*front)*gain,-25.1,side,.52,.25,.28)
        f.gleam(a,2.7,-31.7,(.13,.56*sign),76+sign*5,7 if sign<0 else 0)
    bloom(f,a,2.19,-28.9,(.04,.25),[40,47,56,64,71,76],.61)
    october.swell(f,q.spire,28,-23.1,-8.7)
    bloom(f,q.night,3.98,-31.2,(.43,-.09),[47,52,59,64,68,71,76],.63)
    f.gleam(q.throat-1.01,2.04,-28.7,(-.16,.22),71,12)
    f.add(q.throat+.23, take("metal",-.65,331,4710,0,.81),
          -32.6,(-.03,.31),.46,.33,.29)


def horizon(f,q):
    # Motes stretch across a line and settle into graduations in brass.
    t = sec(1.19)
    brush(f,q.ruler-.43,q.ruler+.76,-30.4,(-.12,.57),np.sin(np.pi*t/t[-1]),64)
    key(f,q.ruler,-27.4,.13,.86)
    october.sep.brass(f,q.ruler+.19,64,.22,f.air(t,104,2603))
    seat(f,278.59,-27.5,.58,172,.063,.57)
    for i,(at,part) in enumerate(zip(q.doubles,q.carriage)):
        t = sec(.80)
        marks = part["scale"]
        fast = np.gradient(marks)
        side = .24+.087*(trace(t,.8,marks)-4)
        brush(f,at-.8,at,-31.1+i*.89,side,fast/fast.max(),59,(159,2591))
        for stamp in part["pins"]:
            pan = side[min(len(side)-1,round((stamp-at+.80)*sr))]
            speed = f.rng.uniform(.84,1.01)
            tick = sample("dial", speed,.606,.685,(610,4400))
            # Lighten the final graduations as the carriage brakes.
            # Leave the stronger catch for the instant it locks.
            weight = -33.8-5.8*ease((stamp-at+.15)/.08)
            f.add(stamp-.019/speed,tick,weight,pan,.005,.03,.091)
        side = side[-1]
        key(f,at,-26.9,side,.79+.04*i)
        seat(f,at,-23.7,side,213-24*i,.062,.68)
        f.gleam(at-.143,.61,-30.7,side,71+2*i)
    f.add(284.08,take("card",1.16,96,2812),-32.2,(.52,.25),.11,.34)
    october.sep.brass(f,285.02,64,.26,f.air(sec(.58),89,2047))


def kepler(f,q):
    # Hear the two light curves from different sides of the star.
    # Attenuate the same chord at the two minima. Pull both curves
    # to a single image and let their partials beat together.
    bloom(f,q.star-.51,1.25,-27.4,(.13,.29),[45,52,57,61,69,76],.48)
    for i in range(2):
        a,b = q.star,q.together+.89
        t = sec(b-a)
        dip = trace(t,q.together-a,q.flux)
        join = ease((t+a-q.dips[1]-.32)/(q.together-q.dips[1]-.32))
        side = .23+(-.38 if i==0 else .38)*(1-join)
        light = 0
        for j,n in enumerate([59,66,71,74,78]):
            phase = tau*t*hz(n)*(1+.0017*(2*i-1))
            breath = f.air(t,9,31)
            light += np.sin(phase)*(1+.37*breath/np.std(breath))/(1+.41*j)
        x = light*(1-.924*dip)*(.91+.64*join)
        f.add(a,x,-31.1,side,.41,.73,.27)
    for i,(at,pan) in enumerate(zip(q.dips,(.064,.396))):
        # The moving trace excites the low register as it dips.
        t = sec(.67)
        low = f.air(t,61,397)+.15*f.air(t,610,1684)
        f.add(at-.335,low*np.sin(np.pi*t/.67)**4,-32.1,pan,.064,.13,.11)
        descent = (88,85,81) if not i else (90,86,83)
        for n,offset,trim in zip(descent,(-.192,-.092,0),(-6.2,-3.2,0)):
            pluck(f,at+offset,n,-26.5+trim,pan)
        f.gleam(at-.36,.61,-32.4,pan,descent[0],-7)
    for i,n in enumerate((67,71,74,79,83,86)):
        side = .23+(.36 if i%2 else -.36)*(1-i/5)
        pluck(f,q.together-.31+.062*i,n,-33.1+1.15*i,side)
    f.gleam(q.together-.19,1.05,-31.6,.23,86)
    bloom(f,q.together-.36,1.73,-29.3,.23,[43,50,55,62,67,74],.40)


def orbit(f,q):
    _,b = q.orbits
    bloom(f,q.sunrise-.61,1.48,-27.3,(-.08,.34),[43,50,59,62,67,74,81],.49)
    receiver(f,q.haiku,[.24+x*.0012 for x in q.antenna],False)
    # Higher orbits enter in succession. Hear a continuous ribbon of
    # reflected light as the clouds of points flatten onto the page.
    for i,ring in enumerate(q.bands):
        start = ring["a"]
        length = q.lines-start
        t = sec(length)
        x,z,depth = (trace(t,length,col) for col in np.transpose(ring["points"]))
        near = (.5+.5*z/292)*(1-depth)
        side = .17+.00169*x
        grain = .32+.68*(.5+.5*np.sin(.76*t*104+.17*i))**3
        air = f.air(t,12,37)
        key = (74,81,78,83,86,90,81,86,88)[i]
        dust = f.air(t,394,3810)
        light = np.sin(tau*hz(key)*t+.77*near)
        flicker = light*air/np.std(air)+(.17+depth)*grain*dust/np.std(dust)
        f.add(start,flicker*(.41+.59*near),-35.1-i*.46,side,.67,.39,.29)
    october.grains(f,b-.09,q.lines-b+.53,97,-31.3,(-.14,.51),
                  take("fibre",1,314,4900),(.036,.14),(.65,1.34))


def shorter(f,q):
    a,b = q.compact
    thickness = np.array(q.pages)
    speed = -np.gradient(thickness)
    speed /= speed.max()
    # Put a page turn on each sixteenth of the original thickness.
    # The last few flutter more slowly as the moving cover decelerates.
    for i in range(1,16):
        u = np.interp(i/16,1-thickness,np.linspace(0,1,len(thickness)))
        v = speed[round(u*(len(speed)-1))]
        rate = 1.04+.97*v
        page = sample("sheet",rate,.083,.78,(234,6257))
        f.add(a+u*(b-a)-.114,page,-33.7+v*2.57,(.43,.04),.041,.171,.096)
    brush(f,a,b,-28.7,.24,speed,48,(86,1390))
    october.impression(f,b,"stack",.819,.73,-24.3,.23,3128)
    seat(f,b,-23.2,.23,132,.063,.36)
    october.paper(f,b+.14,-30.1,.27)


def request(f,q):
    # The second arrival shares its frame with an orchestral accent.
    # Let the same clock pulse speak through that extra bow pressure.
    for at,db in zip(q.requests,(-22.5,-21.1)):
        pulse(f,at,45,db,.22)
    a,b = q.requests[0]-.18,q.rest
    t = sec(b-a)
    u = trace(t,b-a,q.gauge)*.01
    pan = .23+.31*np.cos(-2.926+2.711*u)
    travel = abs(np.gradient(q.gauge))
    travel /= travel.max()
    brush(f,a,b,-29.9,pan,travel,59,(116,3386))
    x = sample("board",1,.41,.87,(169,2310))
    y = np.interp((len(x)-1)*u,np.arange(len(x)),x)
    f.add(a,y*trace(t,b-a,travel),-31.1,pan,.041,.077,.091)
    # The first move seats at 100. On the second, the pointer dips
    # just past 30 before the spring draws it back to equilibrium.
    seat(f,q.requests[0]+.27,-25.1,pan.max(),196,.036,.87)
    spring = take("spring",1.13,176,3381,.048,.825)
    f.add(q.requests[1]+.29,spring,-27.9,pan[-1],.052,.37,.18)
    seat(f,q.requests[1]+.39,-27.6,pan[-1],196,.043,.52)
    october.sep.brass(f,b,62,pan[-1],f.air(t,207,3912))


def record(f,q):
    # A single motor, then a needle tracing the record all the way
    # round. Keep the stylus noise through the four lit grooves.
    a,b = q.spin-.39,314.17
    t = sec(b-a)
    phase = trace(t,b-a,q.turntable)
    rumble = f.air(t,51,234)*(.69+.31*np.sin(phase))
    motor = np.sin(108*phase)+.23*np.sin(217*phase)
    f.add(a,rumble+.34*motor*np.std(rumble),-33.7,.22,.39,.53,.09)
    x = local("needle",end=.56,limits=(79,3469))
    f.add(q.needle-.1106,x,-22.7,.41,.017,.23,.109)
    rough = local("needle",start=.57,limits=(271,6119))
    t = sec(len(rough)/sr)
    side = .43-.055*t
    f.add(q.needle,rough,-42.3,side,.18,.46,.076)
    # A few isolated dust specks against the stylus. Keep them away
    # from the attack of each of the four strings.
    for dt in (.073,.108,.264,.685,1.04,1.73,2.17,2.58,2.83):
        dust = local("needle",f.rng.uniform(1.7,2.1),.101,.242,(951,7678))
        f.add(q.needle+dt,dust,f.rng.uniform(-45.4,-41),.42-.05*dt,.002,.051,.018)
    # One picked note per lit groove. The B minor arpeggio opens
    # onto G major without changing the surface sound of the vinyl.
    for i,(at,n) in enumerate(zip(q.grooves,(74,78,83,86))):
        pan = .43-.054*i
        pluck(f,at,n,-24.7,pan,disc=True)
        pluck(f,at,n-12,-27.6,pan,"plucked-violins",True)


def putt(f,q):
    # Move and select are two physical switches on opposite sides of
    # the player's head. Let their pins and springs sound different.
    for i,at in enumerate(q.aim):
        # The near switch bottoms out with the weight of the head.
        speed = (.89,.84,.92,.86)[i]
        x = sample("switch",speed,.009,.158,(125,4490))
        f.add(at-.0504/speed,x,-26.2+.27*(i%2),.074,.046,.057,.08)
        seat(f,at,-30.2,.074,181-4*i,.039,.27)
    for i,at in enumerate((q.select,q.strength)):
        # A shorter travel on the far side. The leading spring is
        # audible before this switch reaches the base.
        key(f,at,-25.7-.4*i,.32,1.14-.06*i)
        seat(f,at,-29.9,.32,233-5*i,.035,.35)
    f.add(q.strike-.0577,local("putter"),-22.2,.16,.012,.181,.11)
    # A decelerating roll with a single bank and no sound of contact
    # outside the four seconds on the green. Follow the same ball
    # through the impact instead of triggering a second rolling take.
    t = sec(q.cup-q.strike)
    rotation,x,size = (trace(t,t[-1],col) for col in np.transpose(q.green))
    v = np.gradient(rotation)
    v /= v.mean()
    pan = .24+.0023*x
    roll = sample("roll",.48,0,2.29,(76,2301))
    path = (len(roll)-1)*rotation/rotation[-1]
    x = np.interp(path,np.arange(len(roll)),roll)
    grass = f.air(t,331,2683)
    spin = .74+.26*np.sin(rotation)
    scrub = (x/np.std(x)+.29*grass/np.std(grass))*np.sqrt(v*size/size[0])*spin
    f.add(q.strike,scrub,-28.1,pan,.081,.063,.063)
    seat(f,q.bank,-24.4,.56,272,.039,.57)
    f.add(q.bank-.026,sample("marble",1.08,0,.137,(145,3680)),-26.7,.56,.008,.039,.081)
    f.add(q.cup-.0545,local("cup",end=.824),-21.6,.31,.012,.162,.16)


def pizza(f,q):
    # One pizza in the open box, then two stacks of closed cartons.
    # Let each stack absorb a little more of the next impact.
    height = {False:0,True:0}
    for i,at in enumerate(q.pizzas):
        pan = .23+.00121*q.order[i]
        carton = (.070,1.727,3.155)[i%3]
        if i:
            right = q.order[i]>0
            tier = height[right]
            height[right] += 1
            rate = 1.22-.051*tier+f.rng.uniform(-.047,.047)
            box = local("carton",rate,carton-.052,carton+.23,(118,4547))
            # Bring out the folded edge, especially on the first take.
            box += (1.03 if i%3==0 else .31)*band(box,1720,4470)
            f.add(at-.052/rate,box,-25.2-.36*tier,pan,.017,.089,.064)
            continue
        rate = 1.18+f.rng.uniform(-.048,.048)
        box = local("carton",rate,carton-.052,carton+.274,(73,3913))
        f.add(at-.052/rate,box,-24.9,pan,.017,.103,.076)
        hit = .121
        rate = f.rng.uniform(.68,.85)
        dough = local("dough",rate,hit-.069,hit+.193,(113,2690))
        f.add(at-.069/rate+.009,dough,-32.3,pan,.024,.107,.055)
        # The crust rebounds once before its crumbs settle on the liner.
        crumb = sample("sheet",1.47,.61,.84,(1067,6115))
        f.add(at+np.pi/36,crumb,-40.1,pan,.037,.089,.054)


def delay(f,q):
    # The box lid rolls into paper. Second appearance of the Paris
    # switch. The hand hovers over it and never presses it.
    f.add(q.calendar-.19,take("card",1.03,127,4071),-28.8,(.42,.23),.19,.23)
    october.paper(f,q.calendar+.59,-25.7,.25,.92)
    for i,(at,leaf) in enumerate(zip(q.months,q.dates)):
        t = sec(.584)
        page = sample("sheet",1.28-.16*i,0,.94,(191,5269))
        speed = motion(leaf,t)
        f.add(at-.584,page[:len(t)]*speed,-27.8,(.28,.11),.063,.072,.101)
        october.paper(f,at,-27.7,.19,1.09-.23*i)


def drive(f,q):
    # The drive turns through all five wells. Follow both the wrist
    # and the elbow so the motor recedes as each pipette stops to drip.
    a,b = 333.88,340.74
    t = sec(b-a)
    rig = np.array(q.arm)
    side = .24+.00126*trace(t,b-a,rig[:,0])
    speed = .61*motion(rig[:,:2],t)+.39*motion(rig[:,2:],t)
    shaft = take("reach",1,177,5170,.052,.511)
    turns = np.cumsum(.237+.048*speed)/len(shaft)
    # Two staggered sections of the same bearing allow a long turn
    # with no click at the recording boundary.
    x = np.zeros_like(t)
    for offset in (0,.5):
        pos = (turns+offset)%1
        x += np.interp(pos,np.linspace(0,1,len(shaft)),shaft)*np.sin(np.pi*pos)**2
    f.add(a,band(x,114,1828)*speed,-31.3,side,.116,.23,.11)
    t = sec(b-338.735)
    air = f.air(t,41,392)+.21*f.air(t,275,1862)
    f.add(338.735,air*np.sin(np.pi*t/t[-1])**2,-30.3,side[-len(t):],.26,.42,.137)


def lab(f,q):
    a,b = q.tray
    f.add(a,take("drawer",1.26,95,4410),-29.1,(.03,.33),.072,.085,.11)
    f.add(b-.073,take("metal",.67,93,3180,0,.51),-30.9,.34,.013,.32)
    key(f,b,-28.4,.34,1.1)
    seat(f,b,-24.8,.33,148,.068,.71)
    drive(f,q)
    # Preserve five different little envelopes. The robot's return
    # stroke travels into the next bar, well past the November frame.
    marks = (.1380,.9818,1.5219,4.2418,4.7486)
    ripples = (.3223,1.298,2.154,2.7835,4.7252)
    for i,(stamp,k,under) in enumerate(zip(q.droplets,marks,ripples)):
        side = .24+.00126*q.wells[i]
        speed = (.81,.86,.98,.87,.91)[i]
        drop = local("pipette",speed,k-.056,k+.19,(157,5720))
        trim = (-2.1,.3,-1.4,-2.8,-.5)[i]
        f.add(stamp-.056/speed,drop,-24.3+trim,side,.018,.071,.165)
        speed = 2.27+.16*i
        ripple = take("drops",speed,265,5870,under-.09,under+.35)
        f.add(stamp-.09/speed+.009,ripple,-25.1,side,.009,.078,.139)


def picture():
    return json.loads(check_output(["node","--experimental-strip-types",str(here/"cues.mjs")]))


def effects(data, tail):
    # Independent seeds keep a change on one prop from affecting the
    # others. Each function draws on the corresponding shot's clock.
    shots = data["stage"]["shots"]
    duration = data["stage"]["duration"] + tail
    sound = np.zeros(((duration+2)*sr,2),dtype="f4")
    applied = set()
    for section, actions in [
        ("work",[voice,linux,diode,fermat,paris,grasp,apollo,brief,routes]),
        ("crossing",[hydrogen,filing,collapse,windmill,neon,chip,bell]),
        ("flight",[unforced,horizon,kepler,orbit,shorter,request,record,putt,pizza,delay,lab])
    ]:
        cues = SimpleNamespace(**data[section])
        for action in actions:
            name = action.__name__
            action(Track(sound,20261100+shots[name]),cues)
            applied.add(name)
    # Tomorrow, both plate movements and the virtual controls are
    # printed separately on the final playback clock.
    assert applied == set(shots)-{"riemann","departure","return","link"}
    assert np.isfinite(sound).all() and abs(sound).max() < 1
    return sound
