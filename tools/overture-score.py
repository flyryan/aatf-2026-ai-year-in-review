# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Original 52-second AATF opening cue. Run 'uv run --offline tools/overture-score.py'
with FFmpeg on PATH and the two Python wheels cached. The pencil uses a close recording.
The same struck D5 returns at the start of the pullback and on the title.
"""

from functools import cache
from pathlib import Path
import math
import re
import subprocess

import numpy as np
from scipy import signal, ndimage

ROOT = Path(__file__).resolve().parents[1]
WAV = ROOT / "working/overture/score.wav"
AAC = ROOT / "public/overture/score.m4a"
SR = 48000
FRAMES = 52 * SR
TAU = 2 * np.pi
# Window times from terminals.ts and the note each window sounds.
WINDOWS = ((7.25,74), (8.17,76), (8.94,78), (9.60,81), (10.20,86))
RNG = np.random.default_rng(20261216)
uniform = RNG.uniform
mix = np.zeros((FRAMES, 2))
room = np.zeros_like(mix)
hall = np.zeros_like(mix)


def amp(db):
    return 10 ** (db / 20)


def time(d):
    return np.arange(round(d * SR)) / SR


def smooth(x):
    u = np.clip(x, 0, 1)
    return u * u * (3 - 2 * u)


def fade(t, attack, release):
    return smooth(t / attack) * smooth((t[-1] - t) / release)


def band(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], "bandpass", fs=SR, output="sos"), x, axis=0)


def noise(t, lo, hi, order=2):
    w = band(RNG.normal(size=len(t)), lo, hi, order)
    return w / np.std(w)


def drift(t, rate):
    # Band-limited movement without quantized changes in pressure.
    n = max(2, round(t[-1] * rate) + 2)
    return np.interp(t, np.linspace(0, t[-1], n), uniform(-1, 1, n))


def print_sound(start, x, level, pan=0, early=.16, late=0):
    # Level is the strongest ~30 ms of a single sound before equal-power panning.
    # Dry, table reflections and concert hall each retain the moving stereo image.
    gain = amp(level) / math.sqrt(ndimage.uniform_filter1d(x*x, min(len(x), 1440), mode='constant').max())
    stereo = np.column_stack((x * np.sqrt(.5 - .5 * pan), x * np.sqrt(.5 + .5 * pan))) * gain
    i = round(start * SR)
    j = min(FRAMES, i + len(x))
    mix[i:j] += stereo[:j-i]
    if early:
        room[i:j] += stereo[:j-i] * early
    if late:
        hall[i:j] += stereo[:j-i] * late


def resonances(t, modes):
    x = np.zeros_like(t)
    for freq, strength, decay in modes:
        x += strength * np.sin(TAU * freq * t) * np.exp(-t / decay)
    return x


# Foley. The desk is heard through the page, the pencil and the key bed.
def tap(start, db, x, weight=1):
    t = time(.33)
    pitch = uniform(.92, 1.04)
    wood = resonances(t * pitch, [
        (134, .8 * weight, .055), (231, .63 * weight, .044),
        (338, .38, .026), (625, .26, .023), (1103, .09, .018)
    ])
    hit = noise(t, 280, 2800) * np.exp(-t/.005)
    print_sound(start, fade(t, .0009, .05) * (.53 * hit + wood), db, x, .24)


def paper(start, length, db, pan0, pan1, bend):
    t = time(length)
    u = t / length
    pan = pan0 + (pan1-pan0) * smooth(u)
    # A flexing sheet radiates in several changing bands. The edges chatter
    # independently, with very small buckles after each pressure change.
    corrugation = 1 + .33 * drift(t, 29) + .18 * drift(t, 106)
    body = (.52+.36*bend)*noise(t, 150, 610) + .52*noise(t, 670, 1230) + .46*noise(t, 1540, 3300)
    tip = .23 * noise(t, 4000, 7900) * (.6 + np.sin(u*math.pi))
    flap = np.sin(np.pi * u)**.66 * (1 + .28 * np.sin(u * TAU * 2.5))
    print_sound(start, flap * corrugation * (body + tip), db, pan, .19)
    for j in range(round((11 + 19*bend)*length)):
        a = uniform(.04, .96)
        s = time(uniform(.04, .12))
        f = uniform(370, 790)
        buckle = 1.12 * noise(s, 950, 4700) + resonances(s, [
            (f, 1, .009), (f*2.33, .69, .006), (f*3.5, .23, .004)])
        press = fade(s, uniform(.0005, .004), .016) * np.exp(-s/uniform(.005, .017))
        print_sound(start + length*a, press*buckle,
                    db - uniform(16, 25) + 10*bend, pan0+(pan1-pan0)*a)


@cache
def lead():
    # No tip knocks in this passage. Keep only the fine grain of the
    # long draw, then contour each stroke independently in pencil_stroke.
    wav = ROOT / "art/overture/foley/leads.flac"
    x = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(wav), "-f", "f32le", "-"])
    return band(np.frombuffer(x, "<f4").astype(float), 651, 5370)


def pencil_stroke(start, length, speed, level, *, travel=None):
    """Graphite moving across paper, independent of the tip touching down."""
    t = time(length)
    u = t / length
    # Use the original sequence for the fibres of the paper so the
    # room impulse and every subsequent instrument keep their take.
    graphite = .67*noise(t, 1050, 4380) + .3*noise(t, 4370, 7130)
    fibre = .87*noise(t, 420, 835) + .49*noise(t, 1450*speed, 2140*speed)
    friction = (1 + .32*drift(t,99) + .24*drift(t,311)) * (1 + .19*drift(t,37))
    motion = speed * (1.12+.08*drift(t,25)+.21*np.sin(TAU*u))
    path = np.cumsum(motion)
    source = lead()
    at = (start*SR*2.719) % (len(source)-path[-1]-1)
    take = np.interp(at+path, np.arange(len(source)), source)
    touch = np.sin(np.pi * u)**.64
    if travel is None:
        pan = .31 + .05*np.sin(TAU*u)
    else:
        touch *= .73+.27*smooth(3*u)
        pan = travel[0] + (travel[1]-travel[0])*smooth(u)
    dry = take/np.std(take) + .36*(graphite + fibre)*friction
    print_sound(start, touch*dry, level-4.85, pan, .12)


def pencil(start, durations):
    tap(start, -35, .28, .2)
    for offset, length, speed, level in durations:
        pencil_stroke(start+offset, length, speed, level)


def air(start, length, db, lo, hi, pan, attack, release, late=.0):
    t = time(length)
    x = noise(t, lo, hi, 3) * fade(t, attack, release) * (1 + .19 * drift(t, 3))
    print_sound(start, x, db, pan, .12, late)


def desk():
    for pan in [-.73, .73]:
        air(0, 39.5, -52, 75, 373, pan, .18, .72)
        air(0, 39.5, -65, 410, 1690, pan, .22, .72)
        air(42.5, 9.32, -55, 75, 373, pan, .75, 2.8)
    paper(.08, .59, -34, -.18, -.3, .28)
    paper(.43, 1.22, -27, -.34, .21, .44)
    paper(1.48, .29, -33, .21, .17, .18)
    tap(1.72, -31, .16)
    # Skunky follows the quote, hesitates and taps the period.
    paper(2.05, .75, -37, -.2, .09, 0)
    tap(2.84, -36, .1, .51)
    tap(4.74, -28, .17, .56)
    # An accelerating D major phrase follows the five terminals across the desk.
    for i, (at, key) in enumerate(WINDOWS):
        chime(at, (-24, -29, -28, -27, -26)[i], -.29 + i*.117, hz(key), late=.32, tail=.67 if 0<i<4 else 1)
    pencil(12.4, [(0,.24,1.13,-31), (.21,.19,.85,-32), (.45,.21,1.05,-30), (.62,.24,.9,-33)])
    # A single lateral stroke under the number.
    pencil(13.7, [(0,.89,1.08,-30)])
    # Pencil dropped flat. A pair of wood impacts, then the flats roll to rest.
    for dt, db in [(0, -25), (.019,-28), (.109,-33), (.178,-37), (.271,-40)]:
        tap(16.3 + dt, db, .29+dt*.3, .53)
        t = time(.175)
        rod = resonances(t, [(779,1,.023),(1944,.6,.02),(3540,.28,.013)])
        print_sound(16.3+dt, rod * fade(t, .0006,.012), db-8, .3)
    paper(16.45, .24, -41, .29, .39, .1)
    # He rolls the pencil off the page before taking the corner.
    paper(43.57, .94, -40, .24, .35, .08)
    for offset, level in ((0,-39),(.19,-37),(.34,-36),(.48,-37),(.66,-38),(.87,-41)):
        tap(43.68+offset, level, .23+offset*.11, .25)
    # A doubled edge as the sheet bends up, traverses the frame and lands.
    paper(45.025, .45, -29, .46, .29, .49)
    paper(45.37, .97, -24, .33, -.55, 1)
    air(45.41, .92, -29, 95, 280, -.13, .43, .37)
    paper(46.11, .47, -26, -.41, -.18, .73)
    tap(46.39, -24, -.26)
    tap(46.50, -32, -.19)


def chime(start, db, pan=0, f=587.3295, late=.31, tail=1):
    # Tuned glass, struck with felt. A strong D5 and quiet, non-harmonic edge.
    t = time(2.55 * tail)
    x = resonances(t, [
        (f,1,.47*tail), (f*1.003,.26,.33*tail),
        (f*2.012,.20,.26*tail), (f*3.165,.093,.19*tail),
        (f*4.46,.048,.075*tail), (f*.5,.24,.16*tail)
    ])
    x += .19 * noise(t, 460, 2700) * np.exp(-t/.011)
    print_sound(start, x*fade(t,.0035,.09), db, pan, .29, late)


def water():
    # The desk's first transition is made of air and small, rising resonances.
    for side in (-1, 1):
        air(19.88, 2.78, -32, 66, 285, .57*side, 1.93, .77, .38)
        air(20.67, 1.91, -41, 430, 1460, .81*side, 1.3, .66, .48)
    for i in range(38):
        start = uniform(20.65, 22.41)
        t = time(.2)
        f = math.exp(uniform(math.log(317),math.log(2160)))
        bubble = np.sin(TAU * f * (t+.85*t*t)) * np.exp(-t/uniform(.008,.024))
        print_sound(start, bubble*fade(t,.001,.02), uniform(-48,-35),uniform(-.82,.82),.13,.52)
    for side in (-1, 1):
        # Water rush circles the listener, with a growing band of high spray.
        t = time(9.6)
        pan = side * .88 * np.sin(TAU*(t*.23+.011*t*t))
        gust = fade(t, 9.25, .47)*(1 + .2*drift(t, 5))
        body = noise(t, 94, 463) + .42*noise(t, 860, 2600) + .13*noise(t, 2550, 7240)
        print_sound(26.62, gust*body, -29, pan, .02, .41)
        air(32.65, 3.48, -32, 1800, 8530, side*.69, 3.15, .36, .38)
        air(34.03, 2.16, -24, 52, 166, side*.43, 1.76, .29, .33)
    # The vortex recedes into his eye. A trace of the suspended chord survives the room change.
    chime(36.22, -24, .09, 880, .4, 1.25)
    chime(36.40, -32, -.38, 1318.51, .5, 1.15)
    t = time(3.84)
    shimmer = np.sin(TAU*440*t) + .59*np.sin(TAU*441.07*t) + .18*np.sin(TAU*1320*t)
    print_sound(36.14, shimmer*fade(t, .63, 1.56), -33, .23, .17, .36)


def hz(midi):
    return 440 * 2 ** ((midi-69)/12)


def piano(start, key, level, pan=None, length=3.5, late=.44):
    # Stiff strings have progressively sharper overtones. Multiple strings per
    # key give a slow beat after a brief, noisier hammer attack.
    f = hz(key)
    if pan is None:
        pan = np.clip((key-60)*.012, -.4, .4)
    t = time(length)
    x = np.zeros_like(t)
    stiffness = .00021 + .00060 * (f/1050)**2
    tau = min(1.7, 1.1*(270/f)**.52)
    for h in range(1, min(17, 1 + int(5900/f))):
        partial = f*h*np.sqrt(1 + stiffness*(h*h-1))
        # Mute the first hammer-position node near harmonic seven.
        strength = np.sin(h*np.pi/7.3) / (h**1.66 * (1 + (partial/2150)**2))
        phase = TAU*partial*t + 1.05*np.sin(key*21.29 + h*2.61)
        beat = TAU * partial * .00145*t
        # Two decay rates for each wire. The prompt, brighter vibration dies
        # before the sympathetic motion of the other strings.
        decay = .39*np.exp(-t*h**.94/tau) + .61*np.exp(-t*2.85*h**.86/tau)
        x += strength * decay * np.sin(phase) * (.68+.31*np.cos(beat))
    x += noise(t, 230, 2100) * np.exp(-t/.014) * .078
    x += resonances(t, [(117,.098,.023),(243,.084,.026),(418,.056,.018)])
    print_sound(start, x * fade(t, .0037,.18), level, pan, .17, late)


def bass(start, key, db, length):
    t = time(length)
    # The short attack falls onto the pitch of the basses.
    phase = TAU*hz(key)*(t + .005*(1-np.exp(-t/.039)))
    body = np.sin(phase)+.42*np.sin(2*phase+.23)+.19*np.sin(3*phase+.85)
    x = .8*body*np.exp(-t/1.28) + .23*noise(t, 65, 157)*np.exp(-t/.068)
    print_sound(start, x*fade(t,.015,.35), db, 0, .11, .11)


def strings(start, length, key, db, pan, spread=.24, attack=.47, release=.35, count=5):
    # Individual bow changes, vibrato rates, detuning and bridge resonances.
    # Each desk has its own waveform and moves independently in the stereo image.
    f = hz(key)
    span = 2048
    period = np.arange(span)*TAU/span
    t = time(length)
    for i in range(count):
        detune = (i/(count-1)-.5)*11 + uniform(-1, 1)
        bend = uniform(5, 11) * np.sin(TAU*t*uniform(4.75,6.04)+uniform(0,TAU))
        cents = detune + drift(t, 3)*4 + bend*smooth(t/.35) + uniform(-19,9)*np.exp(-t/.063)
        cycles = np.cumsum(f * (1 + .0005776*cents) / SR)
        position = (cycles + uniform(0, 1)) % 1 * span
        n = position.astype(int)
        wave = np.zeros(span)
        bright = np.zeros_like(wave)
        for h in range(1, 1 + min(45, int(6900/f))):
            freq = f*h
            body = 1 + .48*math.exp(-((freq-560)/210)**2) + .64*math.exp(-((freq-2450)/860)**2)
            strength = uniform(.69,1.27)*body / (h**1.05*(1+(freq/2200)**1.68))
            dest = wave if freq < 1390 else bright
            dest += strength*np.sin(period*h + uniform(0,TAU))
        fraction = position - n
        b = (n + 1) % span
        low = wave[n] + (wave[b]-wave[n])*fraction
        high = bright[n] + (bright[b]-bright[n])*fraction
        env = fade(t, attack*uniform(.63,1.27),release*uniform(.8,1.2))
        ros = .033*noise(t,820,4700) * (1 + np.exp(-t/.16))
        tone = low + high*(.32 + .68*env) + ros
        swell = env*(.79+.21*t/t[-1])*(1 + .13*drift(t, 5))
        print_sound(start+uniform(-.019,.019), tone*swell, db-10*math.log10(count),
                    pan+uniform(-spread,spread), .16, .56)


def pullback():
    # Eight bars of three. A single D5 grows into a string ensemble. The pulse
    # stays put while the subdivision and stereo width increase around it.
    bar = 1.75
    q = bar/3
    chime(22.0, -25, 0, late=.67)
    # Bass, upper piano roll, inside voicing (celli up to violins), staggered
    # glints of reflected light. The A pedal withholds the answer until 42.5.
    bars = [
        (38, [50,57,64,66], [50,57,64,66], [62,64,66,69,74,76]),  # Dadd9
        (30, [42,57,62,69], [54,57,62,69], [57,62,66,69,74,78]),  # D/F#
        (31, [43,50,59,66], [50,59,62,66], [55,59,62,66,69,74]),  # Gmaj9
        (35, [47,54,62,69], [54,57,62,73], [59,62,66,69,73,78]),  # Bm9
        (37, [49,57,59,64], [52,57,61,71], [57,61,64,69,71,76]),  # Aadd9/C#
        (31, [43,50,59,66], [50,59,66,74], [55,59,62,66,69,74]),  # Gmaj9
        (33, [45,57,62,66], [52,57,62,66], [57,62,66,69,74,78]),  # D/A
        (33, [45,52,59,62], [52,59,62,67], [57,62,64,67,71,76]),  # A9sus4
    ]
    for i, (root, roll, colors, lights) in enumerate(bars):
        k = 22 + bar*i
        w = i/7
        bass(k, root, -26+10*w, 1.91)
        for j, key in enumerate(roll):
            at = k + (.005,.087,.285,.577)[j] + uniform(-.009,.009)
            piano(at, key, -29 - j*1.4 + 5*w, length=2.51)
        for j, key in enumerate(colors):
            strings(k-.08, 2.17, key, -35 + 11*w - .92*j,
                    (.46,.18,-.23,-.45)[j]*(.25+.88*w), attack=.75-.46*w)
        if i >= 2:
            # Articulated cellos pick up a rocking counter-rhythm.
            for n, pitch in zip((.96,1.55,2.04,2.52), (root+12,root+19,root+24,root+19)):
                strings(k+q*n, .362, pitch, -40+11*w, .34, .15, .086,.17, 3)
        if i >= 4:
            strings(k-.05,2.12,root+12,-34+11*w, .13, attack=.30)
        # Little reflections travel in opposing orbits. Only the top of each
        # arc is glass, the rest is a lightly felted piano, with pedal.
        scale = (0,2,3,1,3,4,2,3,4,5,4,2)
        subdivisions = (2,3,4,6,6,8,12,12)[i]
        for j in range(subdivisions):
            u = j/subdivisions
            pan = (.11+.76*w) * math.sin((i + u) * TAU*.87)
            at = k + u*bar + uniform(.023,.045)
            key = lights[scale[j]] + 12
            db = -42+11*w + uniform(-1.5, 1.5)
            if j%6 == 4:
                chime(at, db-2, -pan, min(1568,hz(key)), .71, .71)
            else:
                piano(at, key, db, pan, 1.2, .68)

    # A three-note figure from the chime. Its last statement is carried
    # above the counter-rhythm by the first violins.
    line = [
        (0,74), (1.54,69), (2.5,76),
        (3,78), (4.98,76), (5.48,74),
        (6,71), (7.49,69), (8.02,74),
        (9,78), (10.44,76), (11.05,73),
        (12,71), (12.98,73), (14,76),
        (15,79), (16.54,78), (17.01,76),
        (18,81), (19.57,78), (20.01,74),
        (21,79), (22.02,81), (22.98,83)
    ]
    for ix, (beat, key) in enumerate(line):
        k = 22+q*beat
        piano(k+.008, key, -24.5 + 4*beat/24, -.17, 1.93, .55)
        if beat >= 8:
            span = ((line[ix+1][0] if ix+1<len(line) else 24)-beat)*q
            strings(k-.084,span+.28,key,-34+.46*beat,-.26,.19,.22,.17,5)
    # Dim the suspended strings as the camera returns to the desk. The glass
    # rings on a quiet open fifth until the reflection vanishes from the glass.
    for i, key in enumerate((45,52,59,64,69,74)):
        strings(35.71,4.25,key,-36-i*.67,(i-2.5)*.09,attack=.44,release=1.38,count=4)


def comparison():
    # Recall the five windows an octave lower. Keep the accelerating rhythm,
    # landing the last D just as the amber 10,000 comes into focus.
    reveal = 40.56
    for i, (at, key) in enumerate(WINDOWS):
        piano(reveal + at - WINDOWS[-1][0], key-12, (-29,-29,-29,-28.5,-25)[i],
              -.12 + .05*i, length=3.1, late=.57)
    chime(reveal+.025, -31, .15, hz(WINDOWS[-1][1]), late=.58, tail=1.13)

    # Keep a common D through the change from D/A to Gmaj9. Let the lower
    # strings lead back to A before the title piano resolves to D major.
    for start, length, keys, level, attack, release in [
        (38.04, 2.94, (50,57,66), -35, 1.32, .96),
        (39.94, 2.18, (43,59,62,69), -33, .84, .92),
        (41.17, 2.10, (45,52,57,64), -34, .74, .91),
    ]:
        for j, key in enumerate(keys):
            strings(start, length, key, level-.8*j, (.31,.10,-.16,-.36)[j],
                    attack=attack, release=release, count=4)
    bass(40.48, 43, -31, 1.63)
    piano(40.51, 55, -32, .20, length=2.45)
    piano(41.48, 69, -30, -.08, length=2.4)
    piano(42.01, 73, -29, -.10, length=1.55)
    for pan in (-.73, .73):
        air(38.55, 4.90, -54, 75, 373, pan, .86, .94)


def title():
    # D major, completing the piano phrase. The page supplies the downbeat
    # at 45. The full voicing arrives together with the crest.
    for t, key, db in [
        (42.52,50,-25), (42.56,57,-30), (42.61,66,-29), (42.67,74,-24.5),
        (43.52,69,-26), (44.09,76,-24), (44.67,78,-22),
        (45.05,43,-26), (45.15,59,-30), (45.28,67,-29),
        (45.94,76,-25), (46.37,69,-26), (46.91,73,-24),
        (47.51,38,-21), (47.52,57,-26), (47.55,62,-24),
        (47.60,66,-27), (47.63,76,-29), (47.65,81,-31),
    ]:
        piano(t,key,db,length=4.1,late=.49)
    for i, keys in enumerate(([50,57,64,66], [50,59,62,67], [52,57,61,69], [50,57,66,69])):
        k = (42.52,44.82,46.23,47.41)[i]
        length = (2.95,1.91,1.66,4.14)[i]
        for j, key in enumerate(keys):
            strings(k,length,key,(-34,-32,-30,-26)[i]-j*.8,
                    (.35,.16,-.19,-.42)[j], attack=(1.27,.63,.52,.36)[i],
                    release=(.51,.51,.42,3.45)[i])
    bass(47.50,38,-21,3.2)
    chime(47.56,-25,.07,late=.67,tail=1.07)


def reverb(bus, seconds, predelay, wet):
    # Two independent impulse responses with a few early directional returns.
    # High frequencies die out first. Low end stays centered in the dry mix.
    t = time(seconds)
    for side in range(2):
        source = bus[:,side]*.8 + bus[:,1-side]*.46
        delay = predelay*uniform(.88,1.16)
        ir = np.zeros_like(t)
        for lo, hi, factor, strength in [(192,630,1,.56),(580,2490,.84,1),(2200,6300,.51,.75)]:
            decay = np.exp(-6.91 * (t-delay) / (seconds*factor))
            x = noise(t,lo,hi) * decay * smooth((t-delay)/(.036*seconds))
            ir += strength*x
        ir *= .87/np.linalg.norm(ir)
        for j in range(6):
            i = round((delay + (.7+j)*.0065*uniform(.79,1.09))*SR)
            ir[i] += (-1)**j * (.35-.035*j)
        mix[:,side] += wet * signal.fftconvolve(source,ir)[:FRAMES]


def meter(source, samples=None):
    # Use the integrated gating and inter-sample peak measurement in FFmpeg.
    result = subprocess.run(["ffmpeg","-hide_banner","-nostats",*source,
                             "-af","ebur128=peak=true","-f","null","-"],
                            check=True, input=samples, capture_output=True)
    report = result.stderr.decode().split("Summary:")[-1]
    return tuple(float(re.search(tag + r"\s+(-?[.0-9]+)",report)[1])
                 for tag in ("I:","LRA:","Peak:"))


def master():
    reverb(room,.51,.008,.55)
    reverb(hall,2.83,.028,.46)
    t = np.arange(FRAMES)/SR
    x = band(mix,32,16150)
    # Carry the small sounds of the desk on laptop speakers. Leave the room
    # tone in place and pull the first strings back before the expansion.
    desk_level = ((1-smooth((t-2.94)/.27)) + smooth((t-6.95)/.24)
                  - smooth((t-17.05)/.68))
    opening = smooth((t-21.7)/.46) - smooth((t-24.55)/9)
    lift = smooth((t-30)/3) - smooth((t-34.12)/1.69)
    x *= amp(1.85*desk_level - 1.6*opening - 1.02*lift)[:,None]
    # The first chord fits inside the glass. Open the stereo field gradually
    # across the room, with the widest moment just before coming back inside.
    width = np.interp(t, [21.6,22,24,29,33,35.9,36.14,39.5,42.5],
                       [1,.51,.59,.93,1.05,1.23,.75,.62,1])
    mid = x.mean(axis=1)
    side = width * (x[:,0]-mid)
    x[:,0] = mid + side
    x[:,1] = mid - side
    # Let the wash fall away almost instantly on the return to the glass.
    x *= (1 - .43*smooth((t-35.89)/.24) + .43*smooth((t-36.22)/1.36))[:,None]
    x *= smooth((51.77-t)/1.51)[:,None]
    # Transparent linked peak control with a short lookahead and hold.
    env = ndimage.maximum_filter1d(np.max(np.abs(x),axis=1), int(.044*SR))
    gain = np.minimum(1, .51 / np.maximum(1e-6, env))
    gain = ndimage.uniform_filter1d(gain, int(.012*SR))
    x *= gain[:,None]
    print(f"Maximum peak reduction {-20*np.log10(gain.min()):.2f} dB")
    WAV.parent.mkdir(exist_ok=True,parents=True)
    AAC.parent.mkdir(exist_ok=True,parents=True)
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness, _, peak = meter(raw,x.astype("<f4").tobytes())
    x *= amp(min(-17.5-loudness, -2.1-peak))
    subprocess.run(["ffmpeg","-loglevel","error","-y",*raw,"-c:a","pcm_s24le",str(WAV)],
                   input=x.astype("<f4").tobytes(), check=True)
    subprocess.run(["ffmpeg","-loglevel","error","-y","-i",str(WAV),
                    "-c:a","aac","-profile:a","aac_low","-b:a","192k",
                    "-movflags","+faststart",str(AAC)], check=True)
    for path in (WAV,AAC):
        i,lra,tp = meter(["-i",str(path)])
        decoded = subprocess.check_output(["ffmpeg","-loglevel","error","-i",str(path),
                                           "-f","f32le","-"])
        samples = np.frombuffer(decoded,"<f4").reshape(-1,2)
        assert len(samples) == FRAMES, f"Unexpected duration in {path.name}"
        # A running transport alone cannot catch a gap baked into the score.
        # Check both channels in 100 ms windows from the eye through the title.
        windows = samples[36*SR:45*SR].reshape(-1, SR//10, 2)
        floor = np.sqrt(np.mean(windows**2, axis=1)).min()
        assert floor > amp(-38), f"Music drops out during the comparison in {path.name}"
        print(f"{path.name}  quietest 100 ms at 36–45s  {20*math.log10(floor):.1f} dBFS")
        assert np.max(np.abs(samples[round(51.8*SR):])) < amp(-90), f"Check tail in {path.name}"
        print(f"{path.name}  {len(samples)/SR:.3f}s   {i} LUFS   {lra} LU LRA   {tp} dBTP")


if __name__ == "__main__":
    desk()
    water()
    pullback()
    title()
    # Keep the seeded room and hall impulses identical outside this passage.
    reverb_state = RNG.bit_generator.state
    comparison()
    RNG.bit_generator.state = reverb_state
    master()
