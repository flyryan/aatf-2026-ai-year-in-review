# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""AATF March score and foley. All positions are in absolute film seconds.

Run uv run --offline tools/march-score.py after rendering the February master.
The first 129.60 seconds are unchanged. The new instruments share the same
desk, room and hall as the first two chapters, all synthesized locally.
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
PREVIOUS = ROOT / "working/february/score.wav"
WAV = ROOT / "working/march/score.wav"
AAC = ROOT / "public/march/score.m4a"
START, PICKUP, END = 129, 129.60, 169

spec = spec_from_file_location("january", HERE / "january-score.py")
j = module_from_spec(spec)
previous_setting = sys.dont_write_bytecode
try:
    sys.dont_write_bytecode = True
    spec.loader.exec_module(j)
finally:
    sys.dont_write_bytecode = previous_setting
j.START, j.END = START, END
o = j.o
SR, TAU, hz, amp = o.SR, o.TAU, o.hz, o.amp
time, fade, smooth = o.time, o.fade, o.smooth
noise, uniform, resonance = o.noise, o.uniform, o.resonances
piano, strings, bass, chime = o.piano, o.strings, o.bass, o.chime
place, section, pizz, wind = j.place, j.section, j.pizz, j.wind


def harp(at, key, level, pan=-.22, length=1.9):
    """A plucked string coupled to a lightly resonant wooden body."""
    t = time(length)
    f = hz(key)
    x = np.zeros_like(t)
    touch = uniform(.155,.228)
    for h in range(1,1+min(14,int(6200/f))):
        phase = TAU*f*h*(t + .00029*(1-np.exp(-t/.042)))*(1+.000021*h*h)
        strength = math.sin(math.pi*h*touch)/h**1.68
        x += strength*np.sin(phase)*np.exp(-t*(1.48+f/680)*h**.69)
    x += resonance(t,[(174,.14,.047),(271,.066,.069),(403,.041,.055)])
    x += .096*noise(t,570,3300)*np.exp(-t/.014)
    place(at,x*fade(t,.0023,.2),level,pan,.19,.46)


def horn(at, key, level, length, pan=.25):
    """A rounded horn sound. The higher harmonics follow breath pressure."""
    t = time(length)
    f = hz(key)
    pressure = fade(t,min(.25,length*.34),min(.47,length*.33))
    pressure *= .92+.07*j.drift(t,3.3)+.042*np.sin(TAU*t*uniform(4.2,5.2))
    cents = j.drift(t,3.3)*5-19*np.exp(-t/.061)
    phase = TAU*f*np.cumsum(1+cents*.00057762)/SR
    x = np.zeros_like(t)
    for h, strength in enumerate((.85,1,.79,.41,.27,.13,.081,.04,.019,.011),1):
        x += strength * pressure**(.78+.24*h) * np.sin(h*phase+uniform(-.3,.3))
    place(at,x,level,pan,.15,.55)


def run_time(n):
    """The first three results stand apart. Then the rate doubles six times."""
    assert 1 <= n <= 100
    if n <= 3:
        return (132.25,133.25,134.)[n-1]
    return 134+4.4*math.log2(1+63*(n-3)/97)/6


def dial():
    # A toothed brass ratchet approaches a wooden stop. Its moving contact
    # shrinks as the wheel turns faster. The stop always hits on the result.
    for n in range(1,101):
        at = run_time(n)
        period = at-(run_time(n-1) if n>1 else 131.)
        lead = min(.104,period*.57)
        p = -.08+.15*math.sin(TAU*n/12)
        speed = uniform(.92,1.10)
        level = -30 if n<4 else -33+6.7*math.log10(period/.53)
        if n==100:
            level = -26
        t = time(lead)
        u = t/lead
        grit = noise(t,620,2320)*(.72+.28*np.cos(4*TAU*u))
        place(at-lead,grit*fade(t,.48*lead,.25*lead),level-8,p,.22)
        t = time(.108)
        pin = resonance(t*speed,[(342,.7,.021),(639,.56,.015),
                                 (1106,.26,.012),(2590,.22,.01)])
        pin += .54*noise(t,950,4600)*np.exp(-t/.0047)
        place(at,pin*fade(t,.0008,.029),level,p,.23,.09)
    # The last tooth seats. The first light in the room picks out the glint.
    o.tap(138.443,-32,-.08,.75)
    for u,key,level in ((0,86,-27),(.085,90,-31),(.214,93,-34)):
        chime(138.4+u,level,.16+u,hz(key),.58,1.46)


def night():
    # The end of February is D major. A common F sharp stays in the violas
    # as the bass falls toward B. Leave the clockwork space between attacks.
    section(129.64,2.37,(50,57,66),-32.7,.57,.71)
    piano(130.02,54,-29,.13,2.35,.57)
    piano(130.56,62,-27,-.18,2.34,.57)
    section(130.81,2.82,(47,54,62,69),-34,.59,.84)
    bass(131.06,35,-29,2.41)
    wind(131.16,59,-31,1.49,flute=False)
    for at,key,level in ((131.29,74,-26),(131.76,69,-29),
                         (132.37,66,-29),(132.84,64,-31),(133.39,62,-28)):
        harp(at,key,level,-.18)
    section(133.08,2.66,(43,50,59,66),-32,.46,.85)
    bass(133.28,31,-28,2.15)
    wind(133.48,55,-33,1.09,flute=False)

    # Shrinking bars and faster subdivisions under the accelerating dial.
    for i,(at,width,chord,root,line,count) in enumerate((
        (134.09,1.50,(43,50,59,66),31,(59,62,66,71),4),
        (135.59,1.14,(42,50,57,62),30,(62,66,69,74),5),
        (136.73,.90,(40,52,59,67),40,(64,67,71,76),6),
        (137.63,.77,(45,52,61,67),33,(64,69,73,76),8),
    )):
        if i:
            section(at-.14,width+.48,chord,-33+i*1.63,.32,.43)
            bass(at,root,-27+i,1.28)
        wind(at+.023,line[0],-32+i, width*.89,flute=False)
        for k in range(count):
            u=k/count
            key=line[(0,2,1,3,1,2,3,1)[k]]
            harp(at+width*u,key,-29+i*.72,.43*math.sin(TAU*(i+u)*.72),1.28)
            if i>0 and k%2:
                pizz(at+width*u+.021,key-12,-31+i,.23,.41)
        strings(at-.028,width+.21,line[3],-37+i*2.16,-.31,.16,.32,.28,3)
    # Daylight arrives on the high D, then the tune turns toward G.
    section(138.17,2.39,(50,57,62,66,69),-28,.4,.72)
    bass(138.39,38,-23,1.85)
    strings(138.29,1.61,74,-26.4,-.32,.2,.36,.58,4)
    for dt,key in ((.035,74),(.54,69),(.91,66),(1.25,64)):
        piano(138.40+dt,key,-24-dt*3,.06,2.11)


def daylight():
    # A gentle 3/4 rocking figure. The upper melody is quiet while the
    # glasses enter and the piano answers the prompt from across the kitchen.
    for i,(root,chord,melody) in enumerate((
        (31,(43,50,59,62),(71,69,66)),
        (30,(42,50,57,64),(74,69,66)),
        (40,(52,59,62,67),(67,71,76)),
        (33,(45,52,61,67),(73,69,64)),
    )):
        at = 140+2.25*i
        section(at-.23,2.92,chord,-34.1+i*.69,.74,.68)
        bass(at,root,-29,2.08)
        piano(at+.04,root+12,-29,.13,2.14)
        for beat,k in ((.39,1),(.77,2),(1.13,3),(1.53,2),(1.91,1)):
            harp(at+beat,chord[k],-34.6+.44*k,-.24,1.72)
        for k,(note,dt,span) in enumerate(zip(melody,(.18,1.29,1.68),(.93,.42,.6))):
            if (i,k) in ((1,0),(2,2)):
                continue
            wind(at+dt,note,-31+k*.65,span+.04)
            piano(at+dt+.055,note-12,-27.7-k*.7,-.19,1.74)
    # Only strings under the contact with the water.
    strings(145.27,2.03,71,-31,-.29,.21,.78,.62,3)
    strings(147.51,1.74,69,-30,-.29,.21,.57,.48,3)


def teacup():
    # The frame comes up on either side. A soft two-note reply through
    # the right temple shares D and F sharp with the score.
    for side in (-.65,.65):
        o.air(140.31,.89,-39,230,1350,side,.56,.34,.15)
    chime(142.15,-26.4,.39,hz(74),.26,.63)
    chime(142.34,-30.4,.43,hz(78),.32,.86)
    # The string swings inward and loses speed as it reaches the cup.
    t = time(.91)
    u = t/.91
    swish = noise(t,460,1890)+.31*noise(t,2250,5250)
    place(145.43,swish*fade(t,.55,.37),-42,.59-.25*smooth(u),.13)
    at = 146.34
    t = time(.49)
    wave = resonance(t,[(191,.48,.04),(274,.36,.037),(492,.22,.028)])
    wave += .73*noise(t,368,2310)*np.exp(-t/.044)
    place(at,wave*fade(t,.009,.05),-31,.35,.18,.06)
    # When the bag sinks, a few air pockets escape, then the little
    # reflected waves converge on the rim. The bubbles shrink as they rise.
    for delta, pitch, level in (
        (.007,493,-32),(.048,728,-34),(.078,1150,-37),(.131,565,-33),
        (.162,1505,-39),(.253,852,-35),(.395,624,-38),(.564,893,-39),
    ):
        t = time(.146)
        tau = uniform(.012,.026)
        x = np.sin(TAU*pitch*(t+.82*t*t))*np.exp(-t/tau)
        x += .24*noise(t,pitch*.5,pitch*2.9)*np.exp(-t/.01)
        place(at+delta,x*fade(t,.0029,.048),level-3,.35+uniform(-.046,.046),.18,.19)
    for i in range(47):
        t = time(.048)
        f = uniform(1060,4430)
        x = np.sin(TAU*f*t*(1+.87*t))*np.exp(-t/uniform(.004,.011))
        place(at+uniform(.011,.66)**1.6,x*fade(t,.001,.016),
              uniform(-52,-46),.34+uniform(-.073,.073),.21,.12)
    for k in range(3):
        o.air(at+.11+k*.176,.4,-43-1.2*k,695,2900,.31+.061*k,.077,.3,.09)
    # Porcelain rings briefly, damped by the liquid inside the cup.
    for delta,level in ((.236,-28.9),(.322,-36.8)):
        t = time(.68)
        ring = resonance(t,[(743,.77,.074),(1262,1,.114),(2016,.45,.06),
                            (3051,.21,.061),(4014,.13,.044)])
        ring += .41*noise(t,1500,4400)*np.exp(-t/.0043)
        place(at+delta,ring*fade(t,.0018,.11),level,.397,.33,.18)


def dispatch():
    # Two voices in different rooms. A plucked line approaches the phone.
    # The piano and lower woodwind answer it from the desk.
    for i,(at,span,root,chord,keys) in enumerate((
        (149,2.45,35,(47,54,62,69),(62,66,71,74)),
        (151.45,1.8,31,(43,50,59,66),(59,64,67,71)),
        (153.25,1.72,40,(52,59,62,67),(59,64,67,74)),
        (154.97,1.68,33,(45,52,61,67),(61,64,69,73)),
    )):
        section(at-.19,span+.63,chord,-33+i*.65,.5,.65)
        bass(at+.032,root,-27,span+.31)
        pan = (.36,.43,-.13,-.24)[i]
        for k,idx in enumerate((0,2,3,1,2,0)):
            dt = (.17,.41,.55,.68,.81,.93)[k]*span
            pitch = keys[idx]
            pizz(at+dt,pitch,-28.5+i*.43,pan,.58)
            if k in (0,2,4):
                piano(at+dt+.014,pitch+12,-31.7+.66*i,pan,1.39)
        wind(at+.23,keys[0],-30,span*.43,flute=False)
        wind(at+.52*span,keys[1],-31,span*.37,flute=False)
    # The opened photograph has the windmill's first three notes.
    for at,key in ((155.27,62),(155.92,64),(156.32,66)):
        harp(at,key,-24,-.15)
        strings(at-.04,.87,key+12,-33.3,-.26,.17,.34,.39,3)
    # A sustained high A takes us through the photo.
    section(156.44,2.16,(50,57,64,66),-29.3,.61,.79)
    bass(156.62,38,-25,1.83)
    strings(156.57,1.73,81,-28.5,-.13,.23,.71,.53,4)
    piano(156.72,69,-25,-.17,2.21)
    for i,note in enumerate((62,66,69,74,78,81)):
        harp(156.71+(.212*i-.006*i*i),note,-34+.68*i,.29-i*.13,1.38)


def devices():
    # The phone's haptic motor and a short rising send sound.
    t = time(.13)
    pulse = resonance(t,[(178,1,.058),(356,.39,.038),(805,.17,.011)])
    pulse += .24*noise(t,660,3000)*np.exp(-t/.005)
    place(151.45,pulse*fade(t,.003,.021),-26,.51,.17)
    t = time(.265)
    phase = TAU*hz(71)*np.cumsum(1-.33*np.exp(-t/.044))/SR
    reply = (np.sin(phase)+.19*np.sin(2*phase))*fade(t,.026,.231)
    place(151.47,reply,-29,.48-.58*smooth(t/.21),.21,.19)
    # A mouse switch against the desk. A much lighter click on release.
    for at,level,speed in ((153.25,-26.3,.99),(154.97,-26,1.04),(155.11,-26.6,1.01)):
        for dt,db,rate in ((0,level,speed),(.051,level-5.8,speed*1.25)):
            t = time(.076)
            x = resonance(t*rate,[(406,.57,.012),(927,.76,.01),(2201,.42,.008)])
            x += .73*noise(t,1530,6200)*np.exp(-t/.0046)
            place(at+dt,x*fade(t,.0007,.03),db,-.095,.26)


def shore():
    # The wind in January's sails returns at the edge of the photograph.
    # Close ripples on the tray give way to wider breakers as the mill grows.
    for sign in (-1,1):
        o.air(156.65,1.89,-33,92,343,.41*sign,1.32,.59,.34)
        o.air(156.88,1.82,-39,560,1630,.66*sign,.96,.86,.29)
        for i,(at,level) in enumerate(((157.65,-39),(159.81,-39),(161.72,-41),
                                       (163.29,-37),(165.18,-34.5),(166.86,-39))):
            k = at+uniform(-.12,.12)
            width = (.47,.5,.56,.69,.82,.84)[i]
            pan = sign*width
            rise = (.56,.77,.69,.96,.81,.52)[i]+uniform(-.09,.11)
            o.air(k,2.52,level,71,406,pan,rise,2.42-rise,.25)
            o.air(k+.24,2.14,level-2.1,400,1620,pan,.66,1.46,.27)
            o.air(k+.52,1.68,level-7,1570,7350,pan,.55,1.12,.21)
        t = time(3.61)
        breath = noise(t,97,432)+.22*noise(t,1040,4120)
        gust = .71+.28*np.cos(TAU*(.42*t+.099*t*t)+.38*sign)
        place(165.35,breath*gust*fade(t,.91,1.78),-36,sign*.73,.08,.21)


def marble(start,end,pan0,pan1,level):
    """Glass on two rails. Surface roughness and rail joints track distance."""
    length=end-start
    t = time(length)
    u = t/length
    # The marble picks up speed quickly then coasts to the end of the rail.
    distance = u*u*(1.76-.76*u)
    speed = u*(3.52-2.28*u)
    pan = pan0+(pan1-pan0)*distance
    turns = 8.75*length*distance
    wobble = .84+.23*np.sin(TAU*turns)+.17*j.drift(t,53)
    rumble = noise(t,93,349)*.37+noise(t,370,910)*.32+noise(t,1760,3670)*.103
    rail = np.sin(TAU*np.cumsum(173+90*speed+3.4*j.drift(t,15))/SR)
    x = (rumble+.14*rail)*wobble*(.34+.57*speed)
    place(start,x*fade(t,.12,.082),level,pan,.25,.12)
    # A tiny imperfection in the glass returns once every revolution.
    # The pitch of the two rails changes as the ball approaches each joint.
    for i in range(1,int(turns[-1])+1):
        ix = np.searchsorted(turns,i)
        s = time(.052)
        tone = resonance(s,[(402,.46,.011),(1284,.23,.014),(2480,.13,.01)])
        place(start+t[ix],tone*fade(s,.001,.021),level-12.8,pan[ix],.22,.09)
    for joint in (.08,.346,.633,.89):
        ix = np.searchsorted(distance,joint)
        s = time(.122)
        tone = resonance(s,[(389,.55,.017),(802,.29,.034),(1921,.17,.019)])
        place(start+t[ix],tone*fade(s,.001,.033),level-2.5,pan[ix],.22,.17)


def mechanism():
    # The first rail ends. A slight bounce before the pivot engages.
    o.tap(159.12,-30,-.16,.43)
    marble(159.12,160.80,-.16,.11,-30.2)
    for at,level in ((160.80,-25.5),(160.925,-35)):
        t = time(.29)
        clink = resonance(t,[(318,.74,.032),(678,.43,.036),(1475,.26,.052),
                             (2653,.23,.043),(4133,.11,.025)])
        place(at,clink*fade(t,.0011,.077),level,.11,.22,.26)
    # Ten teeth of the brass gear engage the pinion during the swing.
    # Inverse cosine spaces the ticks over the eased quarter rotation.
    o.tap(161.92,-30,.25,.47)
    for i in range(1,11):
        u = math.acos(1-2*i/11)/math.pi
        t = time(.104)
        cog = resonance(t*uniform(.86,1.13),[(187,.51,.027),(324,.62,.018),
                                              (886,.21,.012),(1512,.15,.01)])
        cog += .41*noise(t,580,2850)*np.exp(-t/.005)
        place(161.92+.9*u,cog*fade(t,.0018,.023),-32.5,.14+.13*u,.23,.09)
    o.air(161.92,.9,-41,121,579,.27,.44,.46)
    o.tap(162.82,-24,.27,1.04)
    t = time(.19)
    bolt = resonance(t,[(473,.64,.029),(998,.46,.023),(1841,.21,.019)])
    place(162.844,bolt*fade(t,.0012,.036),-27,.27,.25,.18)
    marble(163,165.65,.11,.49,-29.5)
    o.tap(165.65,-27,.49,.65)


def crossing():
    # On the small board the basses rock while each pluck follows the ball.
    section(157.89,1.95,(47,54,62,69),-32,.53,.66)
    bass(158.06,35,-26,1.81)
    section(159.23,1.83,(43,50,59,66),-31,.52,.47)
    bass(159.46,31,-25,1.43)
    for i,key in enumerate((62,66,69,74,71,67,62,59)):
        at=158.12+.335*i
        pizz(at,key,-27.6-i*.12,-.16+.04*i,.54)
        if not i%2:
            wind(at-.016,key-12,-31,.58,flute=False)
        else:
            piano(at+.013,key,-29,.18,1.36)
    # Against the gap the high E hangs over an A pedal. The pivot resolves
    # a suspension from D to C sharp just before the bolt drops.
    section(160.54,1.86,(45,52,59,62),-33,.33,.51)
    strings(160.47,2.13,76,-34,-.25,.21,.58,.62,4)
    piano(160.95,64,-26,-.18,2.07)
    section(161.79,1.49,(45,52,61,67),-30,.47,.42)
    bass(161.95,33,-26,1.32)
    for i,key in enumerate((52,57,61,64,69)):
        harp(161.99+.143*i,key,-31+.97*i,.24-.11*i,1.17)

    # Five notes for the five terminals in the opening. Stretch the January
    # windmill phrase so its upper D lands exactly with the red glass marble.
    for i,(at,root,chord) in enumerate((
        (163.00,30,(42,50,57,62)), (164.01,31,(43,50,59,66)),
        (164.85,33,(45,52,61,67)),
    )):
        span = (1.01,.84,.80)[i]
        bass(at,root,-25+i*1.35,span+.48)
        section(at-.16,span+.55,chord,-30+1.19*i,.44,.46)
        for k in range(4+i*2):
            note = chord[(0,1,2,3,1,2,3,2)[k]]
            harp(at+span*k/(4+i*2)+.022,note+12,-34+1.66*i,.16+.43*math.sin(TAU*k/7),1.09)
    line = ((163.,62),(164.06,64),(164.41,66),(165.12,69),(165.65,74))
    assert tuple(p for _,p in line)==tuple(p for _,p,_ in j.MILL_LINE[:5])
    for i,(at,key) in enumerate(line):
        span = (line[i+1][0]-at) if i<4 else 1.58
        level = -24.4+i*.73
        piano(at,key,level,-.17,span+1.38,.59)
        horn(at-.061,key-12,level-5.6,span+.25)
        strings(at-.087,span+.39,key+12,level-6.4,-.35,.21,.29,.34,4)
        wind(at-.029,key+12,level-9.3,span+.15)
    # The sails turn. The major ninth relaxes into the tonic as the strings
    # and surf decay together. Leave the open fifth clear for April.
    section(165.39,3.66,(50,57,62,66,69),-28.4,.53,2.15)
    bass(165.65,38,-21.6,2.99)
    chime(165.65,-28.7,.41,hz(86),.63,1.62)
    for i,key in enumerate((50,57,66,69,74,78)):
        harp(165.67+.062*i,key,-29.9-.65*i,.25-.083*i,2.47)
    # The falling B A F sharp from the second bar answers the five rising
    # notes. Close on E and D as the room falls away and the waves return.
    for at,key,span,level in ((166.31,71,.37,-26.5),(166.68,69,.29,-27.5),
                              (166.97,66,.22,-29),(167.19,64,.27,-29.6),
                              (167.46,62,.84,-27.8)):
        piano(at,key,level,.04,1.87,.56)
        wind(at-.018,key+12,level-7,span+.084)


def perform():
    o.FRAMES = (END-START)*SR
    o.mix = np.zeros((o.FRAMES,2))
    o.room = np.zeros_like(o.mix)
    o.hall = np.zeros_like(o.mix)
    for i,play in enumerate((night,daylight,dispatch,crossing,dial,teacup,devices,shore,mechanism)):
        j.seed(201+i)
        play()
    j.seed(20)
    o.reverb(o.room,.51,.008,.55)
    o.reverb(o.hall,2.83,.028,.46)
    x = o.band(o.mix,32,16150)
    t = time(END-START)+START
    # The night machine sits near the center. Open the room at sunrise,
    # again at the edge of the photograph and finally with the turning sails.
    width = np.interp(t,[129,132,136,139,142,149,153,157.8,161,165.72,169],
                      [.94,.77,.82,1.13,.96,.91,.84,1.22,.89,1.17,1])
    mid = x.mean(axis=1)
    side = (x[:,0]-mid)*width
    x[:,0] = mid+side
    x[:,1] = mid-side
    x *= (smooth((t-PICKUP)/.075)*smooth((168.965-t)/2.08)**1.16)[:,None]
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
    for a,b in ((128,132),(132,140),(140,149),(149,158),(158,163),(163,168)):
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
    assert len(original)==131*SR
    x = perform()
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness, _, peak = o.meter(raw,x.astype("<f4").tobytes())
    trim = min(-17.9-loudness,-2.25-peak)
    print(f"March {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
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
