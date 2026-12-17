# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Original AATF score through April. All times are absolute seconds.

Run uv run --offline tools/april-score.py with March's master in place.
The April instruments enter under the last 1.3 seconds of March's release.
This script only writes the two April audio files.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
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
START, PICKUP, END = 167, 167.70, 208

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


FACTORS = ((174.18,2,-.14), (175.16,3,.07), (176.14,5,.29))


def graphite():
    # Single loop for 6, straight strokes for each 1, then the 0 and 5.
    # The short reversals of pressure come from the opening's pencil model.
    o.pencil(170.42,[(0,.19,.82,-31),(.158,.257,1.17,-30.5)])
    o.pencil(171.43,[(0,.133,1.08,-31),(.181,.313,.97,-30)])
    o.pencil(172.55,[(0,.13,1.1,-32),(.182,.12,.8,-33),
                     (.283,.195,1.23,-31),(.515,.112,1.33,-33)])


def factors():
    # Hold March's open fifth until the first notes on the desk answer it.
    section(167.74,2.01,(50,57,62),-33,.46,.6)
    harp(167.98,57,-27.7,.1)
    piano(168.48,66,-27.3,-.17,2.19)
    # D3 is the common fundamental. Multiplying its frequency by 2, 3 and
    # 5 gives a pure major chord. Each new tone joins the previous ones.
    section(168.78,2.9,(45,52,61),-35,.76,.71)
    piano(169.09,69,-27,-.18,2.83)
    piano(169.61,64,-28,-.12,2.33)
    piano(170.047,61,-29,-.09,2.1)
    section(171.08,2.82,(45,52,59,62),-34,.74,.63)
    wind(171.06,57,-31.9,1.28,flute=False)
    piano(171.99,57,-28,-.1,2.06)
    harp(173.29,64,-28.2,-.17)
    bass(173.75,38,-28.5,3.67)
    section(173.51,4.15,(38,50,57),-35.5,.69,1.01)
    for at,factor,pan in FACTORS:
        f = hz(50)*factor
        t = time(177.72-at)
        modes = resonance(t,[(f,1,.78),(2*f,.32,.35),(3*f,.16,.18),
                             (4*f,.094,.1),(4.68*f,.129,.045)])
        hammer = .29*noise(t,830,2920)*np.exp(-t/.01)
        ring = .24*np.sin(TAU*f*t)*fade(t,.23,.78)
        level = {2:-22.4,3:-23.6,5:-25.5}[factor]
        place(at,(modes+hammer+ring)*fade(t,.0034,.51),level,pan,.25,.48)
    # A short answering phrase on the dominant leads directly into flight.
    section(176.73,2.38,(45,52,61,67),-31.2,.72,.52)
    for at,key in ((177.03,76),(177.46,73),(177.88,69),(178.34,64)):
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
        at = 178.8+1.3*i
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
    section(186.33,1.64,(50,57,62,66),-30,.27,.94)
    piano(186.59,74,-25,-.16,2.83,.6)
    bass(186.60,38,-26,1.78)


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
    pass_by(179.53,1.02,1,-36,.32)
    pass_by(180.48,1.29,-1,-36,.31)
    # The first flock enters from the left and the second answers from
    # the right. Short individual passes cross a slower body of moving air.
    for i,start in enumerate((181.4,182.7)):
        direction = 1-2*i
        for dt,span,level in ((.34,.68,-35),(.56,1.01,-33),(.78,.91,-32),(.96,.72,-36)):
            pass_by(start+dt,span,direction,level-.9*i,.31)
        t = time(1.42)
        air = noise(t,82,511)+.55*noise(t,600,1940)
        pan = direction*(smooth(t/1.42)-.5)
        place(start,air*fade(t,.86,.59),-32-i,pan,.075,.24)
    for side in (-.63,.63):
        o.air(183.66,3.39,-35,68,520,side,2.53,.84,.35)
    pass_by(185.51,1.24,-1,-31,.29)
    pass_by(186.48,1.34,1,-23.6,.31)


def report_time(n):
    """Invert the roller's quadratic position for the nth contact."""
    assert 1 <= n <= 271
    distance = (n-1)/270
    return 188 + 5.6*(math.sqrt(.12**2 + 3.52*distance) - .12)/1.76


def rollers():
    # Motor shaft, gear teeth and the broad band of friction on the rubber
    # roller. Match the motor spin-up to the changing speed of the paper.
    t = time(6.47)
    u = np.clip((t-.58)/5.6,0,1)
    speed = (.12 + .88*u)*smooth(t/.49)*smooth((6.47-t)/.29)
    rotor = np.cumsum(26+66*speed+o.drift(t,2)*1.6)/SR
    phase = TAU*rotor
    hum = np.sin(phase)+.56*np.sin(2*phase)+.24*np.sin(3*phase)
    gears = .13*np.sin(7*phase+.16*np.sin(phase))+.09*np.sin(12*phase)
    roller = noise(t,84,363)*.73 + noise(t,590,2140)*.22
    roller *= .78+.17*np.sin(phase/14)+.17*o.drift(t,21)
    place(187.42,(hum+gears+roller)*fade(t,.21,.23),-34.9,.19,.25,.055)

    # Individual type contacts seat against brass. Wider spacing early on
    # lets us hear the spring return. Leave the final impression distinct.
    t = time(.088)
    for n in range(1,272):
        at = report_time(n)
        rate = uniform(.89,1.12)
        density = 1+14.67*((at-188)/5.6)
        level = -33.7 - 5.7*math.log10(density) + uniform(-1.25,1.3)
        if n%12 == 1:
            level += 1.9
        if n == 271:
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
    place(194.14,(block+.88*felt)*fade(t,.00083,.062),-21.4,.24,.32,.12)


def report():
    # A C natural turns the gliders' closing D toward G. A descending
    # bass line follows the long report as it leaves the roller.
    piano(187.02,62,-26,-.13,2.16)
    wind(186.86,60,-32,1.15,flute=False)
    section(186.83,1.66,(50,57,60,66),-34,.55,.54)
    for i,(root,chord,line) in enumerate((
        (31,(43,50,59,62),(67,71,74)),
        (30,(42,50,57,64),(66,69,76)),
        (28,(40,47,55,62),(67,71,78)),
        (33,(45,52,61,67),(69,73,76)),
    )):
        at = 188+1.40*i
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
    section(193.39,1.44,(47,54,62,66),-29,.36,.58)
    bass(193.63,35,-25,1.67)
    piano(193.67,74,-24,.11,1.82)
    section(194.49,2.87,(43,50,59,64),-32.5,.71,.83)
    for i,note in enumerate((71,69,66,64)):
        at = 194.59 + i*.51
        harp(at,note,-25-i,-.21,1.69)
        if i%2==0:
            wind(at-.022,note-12,-31,.94,flute=False)


# Event times and positions are in listener coordinates, positive to the
# near-right side. Successive table bounces lose height and high frequencies.
RALLY = (
    (197.62,"far", -.32,-25.1,1.03),
    (198.15,"table",.16,-26,.98),
    (198.57,"robot",.50,-23.2,1.08),
    (199.11,"table",-.11,-26.7,1.04),
    (199.54,"far",-.32,-24.3,1.01),
    (200.03,"table",.11,-25.5,1.025),
    (200.58,"table",.41,-28.3,.96),
)


def rally():
    for side in (-.76,.76):
        o.air(196.82,5.49,-49,75,462,side,.68,1.14,.39)
        o.air(196.95,4.83,-56,600,2450,side,.76,.86,.27)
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
    # The servo moves into the forehand. One short sweep after the return
    # crosses empty air, leaving the second bounce exposed.
    for at,span,level in ((198.24,.33,-38),(200.10,.33,-41)):
        t = time(span)
        u=t/span
        phase = TAU*np.cumsum(296+264*np.sin(np.pi*u))/SR
        drive = np.sin(phase)+.42*np.sin(phase*2)+.81*noise(t,370,1900)
        place(at,drive*fade(t,.21,.09),level,.43,.09,.24)
    # Fur absorbs the catch. The ball gives one short, muffled knock.
    t = time(.25)
    glove = resonance(t,[(174,.81,.026),(289,.68,.021),(575,.36,.015)])
    glove += .35*noise(t,160,1310)*np.exp(-t/.015)
    place(201.04,glove*fade(t,.0018,.047),-28,.48,.22,.14)
    o.air(201.008,.23,-38,470,2410,.45,.047,.181,.12)


def scorecard():
    # One stiff score leaf on rings. Its edge flexes upward, the hinge
    # clicks once, then the card seats against the stack.
    t = time(.28)
    u = t/.28
    edge = noise(t,219,890)+.39*noise(t,1180,3610)
    flap = (.46+.54*np.sin(np.pi*u)**2)*fade(t,.089,.116)
    place(203.24,edge*flap,-32,.21-.08*u,.26,.13)
    pin = resonance(t,[(708,.61,.019),(1672,.44,.015),(2722,.12,.022)])
    place(203.342,pin*fade(t,.0013,.08),-33,.21,.3)
    o.tap(203.477,-29,.14,.39)
    for at,side,speed in ((204.13,-.095,.93),(204.55,.21,1.08)):
        t=time(.146)
        digit = resonance(t*speed,[(321,.58,.014),(556,.54,.013),(1310,.37,.012)])
        digit += .62*noise(t,732,3990)*np.exp(-t/.0046)
        place(at,digit*fade(t,.001,.039),-27.6,side,.22)
    o.tap(205.41,-28,.14,.63)


def journal():
    # Take the pulse out of the orchestra. Ball, bat and table supply it.
    # Keep a soft high A in the room against a changing bass underneath.
    section(196.84,2.81,(47,54,62,69),-34.6,.69,.83,3)
    strings(196.92,1.68,74,-36,-.21,.12,.41,.94,3)
    section(198.82,2.77,(43,50,59,69),-34.5,.71,.86,3)
    strings(197.52,3.51,76,-38,-.17,.17,1.31,.88,3)
    wind(197.07,62,-33,1.15,flute=False)
    wind(198.65,59,-33.5,1.06,flute=False)
    wind(199.87,57,-34,1.18,flute=False)
    # Wait for the paw catch. One short answer from the piano, then two
    # low string changes supporting the arrival of the match scores.
    section(200.89,2.03,(52,59,62,67),-33,.56,.69,3)
    piano(201.26,71,-26,-.12,2.12)
    harp(201.76,67,-29,.16)
    section(202.21,2.83,(45,52,61,67),-33.3,.74,.81)
    bass(202.69,33,-29,2.22)
    for at,key,level in ((202.66,64,-29),(203.22,61,-28.5),
                         (203.65,57,-29),(204.19,64,-28)):
        piano(at,key,level,-.15,1.91,.55)
    # A final D and A in the lower strings support the quiet journal.
    # The last melody descends onto an E that can continue into May.
    section(204.54,3.74,(50,57,62,66),-32.2,.68,1.48,4)
    bass(204.86,38,-28,2.87)
    wind(204.94,57,-33,1.74,flute=False)
    for at,key,level in ((204.87,62,-25.5),(205.41,69,-28.3),
                         (205.91,66,-29.7),(206.47,64,-31.2)):
        piano(at,key,level,.02,2.98,.58)


def perform():
    o.FRAMES = (END-START)*SR
    o.mix = np.zeros((o.FRAMES,2))
    o.room = np.zeros_like(o.mix)
    o.hall = np.zeros_like(o.mix)
    # Keep each part's performance stable if a scene moves along the timeline.
    parts = ((302,factors), (306,graphite), (303,flight), (307,wings),
             (301,report), (305,rollers), (304,journal), (308,rally), (309,scorecard))
    for seed,play in parts:
        j.seed(seed)
        play()
    j.seed(20)
    o.reverb(o.room,.51,.008,.55)
    o.reverb(o.hall,2.83,.028,.46)
    x = o.band(o.mix,32,16150)
    t = time(END-START)+START
    # Give the gliders room to bank. Narrow the field to a desk and then
    # open it again for the hall before coming back to the journal.
    width = np.interp(t,[167,169,175,179,182,186.49,187.82,193,196.6,198,201,204,208],
                      [.94,.81,.96,1,1.12,1.19,.91,1.04,.87,1.02,1.04,.87,.91])
    mid = x.mean(axis=1)
    side = (x[:,0]-mid)*width
    x[:,0] = mid+side
    x[:,1] = mid-side
    x *= (smooth((t-PICKUP)/.075)*smooth((207.965-t)/1.63)**1.16)[:,None]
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
    for a,b in ((167,170),(170,179),(179,187),(187,197),(197,201),(201,207)):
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
    x = perform()
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness, _, peak = o.meter(raw,x.astype("<f4").tobytes())
    trim = min(-17.9-loudness,-2.25-peak)
    print(f"April {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
    score = np.zeros((END*SR,2),dtype="<f4")
    score[:len(original)] = original
    score[START*SR:] += amp(trim)*x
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
