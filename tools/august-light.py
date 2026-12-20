"""The two payroll traces and the reconstruction in the server hall.

The brightest resonance is the tail of a real struck chime, bowed by
moving the read head through it. None of the hammer attack is used.
"""
import json
import subprocess
from pathlib import Path

import numpy as np


def glass(fx, hz):
    # A damped glass resonance with a whisper of the recording's
    # high partials. Keep the read head between its two strikes.
    x = fx.filter_band(fx.read("chime"), 1860, 4810)
    where = np.cumsum(hz/2236)
    pos = .07*fx.sr + where
    assert pos[-1] < .70*fx.sr
    y = np.interp(pos, np.arange(len(x)), x)
    return y * np.exp(2.35*where/fx.sr)


def diffusion(fx, hz, seed):
    # Several quietly beating reflections of the same bowed glass.
    # Bow pressure changes the register without moving the centre pitch.
    rng = np.random.default_rng(seed)
    t = np.arange(len(hz))/fx.sr
    base = fx.tau*np.cumsum(hz)/fx.sr
    y = np.zeros_like(t)
    for octave, weight in [(1,.42),(2,.53),(3.002,.25),(4.016,.1)]:
        for _ in range(4):
            modulation = np.sin(rng.uniform(3,8)*t+rng.uniform(0,fx.tau))*.61
            phase = base*octave*rng.uniform(.991,1.009)+rng.uniform(0,fx.tau)
            y += weight*np.cos(phase+modulation)
    return y


def pluck(fx, hz, span):
    # A damped point of contact as the plotted point stops.
    t = fx.seconds(span)
    return glass(fx, np.full_like(t, hz))*fx.ease(t/.012)*np.exp(-t*9.3)


def payroll(f, fx, cues):
    # The phone's home bar stretches to zero. The two markers travel
    # together to the right before one rises and the other falls.
    start, end = cues["baseline"]
    t = fx.seconds(end-start)
    u = fx.ease(t/(end-start))
    body = diffusion(fx, 293.66 + 2*u, 23)*np.sin(np.pi*u)
    f.add(start, body, -32.2, -.04 + .45*u, .13, .11, .14)

    lead, tail = cues["lineRise"]
    for at, semitones in zip(cues["compare"], (5, -5)):
        duration = tail-lead
        t = fx.seconds(duration+.53)
        u = fx.ease(t/duration)
        hz = 293.665 * 2**(semitones*u/12)
        # The motion carries the fundamental. At the stopping point,
        # a short second harmonic marks the settled percentage.
        body = glass(fx, hz*1.001)
        veil = diffusion(fx, hz, 604)
        contact = at+tail
        env = np.sin(np.pi*u)**.7
        f.add(at+lead, env*body, -33.8, .36, .18, .21, .21)
        f.add(at+lead, env*veil, -27.35, .36, .18, .21, .24)
        f.add(contact-.012, pluck(fx, hz[-1]*2, .56), -25.1, .36, .012, .17, .34)

    # On the next page, four lines of type resolve from top to bottom.
    # A restrained letterpress impression per line, carried by the page.
    for i in range(4):
        felt = fx.sample("board", .73-i*.034, .32, .488, band=(105, 993))
        f.add(cues["ink"]+.312*i, felt, -39.6-.36*i, .21+.025*i, .048, .14, .09)


def network(f, fx, cues):
    paths = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", str(Path(__file__).with_name("august-paths.mjs")), "--export"
    ]))
    # The score here is Bm7, Gmaj7, Em9, Asus4, Gmaj7. Keep D as a
    # common thread and move the lights between speakers, never in pitch.
    beat = 60/cues["tempo"]
    chords = ((71, 74, 78, 83, 86, 90, 95),
              (71, 74, 79, 83, 86, 91, 95),
              (71, 76, 79, 83, 86, 88, 95),
              (69, 74, 76, 81, 86, 88, 93),
              (71, 74, 79, 83, 86, 91, 95))
    start = 76.78
    span = 7.98
    cloud = np.zeros((round(span*fx.sr),2))
    rnd = np.random.default_rng(726)
    def point(at, degree, pan, power, decay):
        chord = min(4,max(0,int(at/(4*beat))-44))
        # Reflections at the tail carry into G major. Keep those last
        # highlights on D, which both harmonies share.
        key = (74,86)[degree%2] if 48*4*beat-.52 <= at < 48*4*beat else chords[chord][degree]
        hz = 440*2**((key-69)/12)
        if degree < 4 and rnd.random() < .56 and key<86:
            hz *= 2
        i = round((at-start)*fx.sr)
        t = fx.seconds(min(4.2*decay, span-(i+1)/fx.sr))
        phase = fx.tau*hz*t
        # A short bright core, two moving reflections and a much longer
        # afterimage. The overtones fade first, as on a struck glass rod.
        core = .72*np.sin(phase)+.61*np.sin(2*phase)*np.exp(-t*21)
        core += .23*np.sin(3.004*phase)*np.exp(-t*28)
        glow = np.sin(phase*1.0013+rnd.uniform(0,1))
        env = fx.ease(t/rnd.uniform(.004,.017))*fx.ease((t[-1]-t)/.085)
        voice = power*env*(core*np.exp(-2.42*t/decay)+.26*glow*np.exp(-t/decay))
        p = np.clip(pan,-.91,.91)
        cloud[i:i+len(t)] += voice[:,None]*np.sqrt([1-p,1+p])

    # The grid materialises back to front. Tiny individual starts bloom
    # into one wide chord before any of the links cross the floor.
    for j in range(34):
        u = j/33
        point(start+.15+u*1.49, (j*3+j//7)%6+1, rnd.uniform(-.54,.73),
              (.19+.38*u)*rnd.uniform(.6,1), .14+.15*u)
    colors = f.rng.random((19,3))
    for j, path in enumerate(paths):
        depth, volume, trail = colors[j//5]
        u = np.clip((path["lift"]-18)/97,0,1)
        a = path["start"]
        b = a+path["travel"]
        left = (path["x"]-651)/286+.08
        right = (path["endX"]-651)/286+.08
        crossing = j%5 == 0
        energy = (.29+.47*u)*(.73+volume*.48)
        degree = (int(u*2+depth*5)+j*2)%5+1
        point(a, degree, left, energy, .104+.064*trail)
        # A few of the tallest arcs sparkle at the summit as well.
        if u>.62 or crossing:
            point((a+b)/2, min(degree+2,6), (left+right)/2, energy*.65, .11)
        point(b, max(0,degree-1), right, energy*.58, .174+.115*trail)

    # Echo the constellation into the upper gallery. All delays use
    # musical subdivisions. Use linked gain to retain the original pans.
    dry = cloud.copy()
    for taps, amount in ((.375,.32),(.75,.19),(1.125,.12),(1.5,.073)):
        n = round(taps*beat*fx.sr)
        cloud[n:] += amount*dry[:-n,::-1]
    t = fx.seconds(span)
    cloud *= (.99-.23*fx.ease((t+start-81.63)/1.07))[:,None]*fx.ease((span-t)/.59)[:,None]
    peak = max(fx.level(ch) for ch in cloud.T)
    cloud *= fx.gain(-24.6)/peak
    for ch in range(2):
        f.send(start,cloud[:,ch],ch)
    f.gleam(78.82,3.78,-39.7,(.1,.52),74)
    # The red group lights up in a lower register of the same chord.
    for k,hz in enumerate((220,293.665,329.628)):
        t = fx.seconds(1.82)
        q = np.full_like(t,hz)
        f.add(cues["joined"]-.07+k*.184,glass(fx,q),-34.8-k,(-.43+.37*k,.12),.29,1.12,.38)
