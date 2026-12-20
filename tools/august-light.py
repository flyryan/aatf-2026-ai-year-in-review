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
    # Ventilation at a distance. Back rows appear first, then the front
    # rows. A gentle pressure change leads into the red group.
    start = 76.78
    t = fx.seconds(7.73)
    alarm = fx.ease((start+t-cues["joined"]+.12)/1.06)
    machine = str(Path(__file__).resolve().parents[1]/"art/september/foley/current")
    hum = fx.sample(machine, .71, band=(76,380))[:len(t)]
    power = (.46 + .54*alarm)*fx.ease(t/1.49)
    f.add(start, hum*power, -31, (.22,.03), .5, 1.46, .34)

    # Nineteen groups of lights. Let the resonance of the hall absorb
    # their arrivals, so the five foreground arcs have room to travel.
    hall = f.rng.random((19,3))
    wash = np.zeros_like(t)
    for j, (delay, brightness, width) in enumerate(hall):
        when = cues["contact"] + (j/19)**.77*3.38 + .16*delay
        wash += (.36+.4*brightness) * np.exp(-((t+start-when-.42)/(.51+width*.34))**2)
    f.add(start, wash*diffusion(fx, 123.47-13.47*alarm, 192), -32.6, .14, .47, .9, .33)
    f.gleam(78.82, 3.78, -39, (.1,.52), 54, -7)
    for j, path in enumerate(paths):
        duration = path["travel"]
        t = fx.seconds(duration+.23)
        u = np.minimum(t/duration, 1)
        arch = 4*u*(1-u)
        pan = ((1-u)*path["x"]+u*path["endX"]-680)/366+.17
        pitch = (370, 293.66, 246.94, 293.66, 164.81)[j]
        # The long curve is heard as a soft transfer from the sending
        # side to the receiving side. Only the endpoints are in focus.
        hz = pitch * (1+arch*path["lift"]*.0007-.062*u)
        env = np.sin(np.pi*u)**1.72
        thread = diffusion(fx, hz*(1.003-.083*u), 760+j)
        f.add(path["start"], env*thread, -28.25-.35*j, pan, .073, .18, .32)
        f.add(path["start"], env*glass(fx, hz*.5), -34, pan, .14, .18, .36)
        for end, ratio in enumerate((2.0, 1.5)):
            at = path["start"] + end*duration
            tip = pluck(fx, pitch*ratio, .41)
            tip += .35*pluck(fx,pitch*ratio*1.502,.41)
            f.add(at, tip, -28.9-j*.33-end*2.1, pan[-1 if end else 0], .009, .1, .43)

    # The warning spreads across the floor rather than hitting like a
    # drum. Keep harmonics above 120 Hz audible in a phone speaker.
    t = fx.seconds(2.44)
    u = fx.ease(t/1.06)
    phase = fx.tau*np.cumsum(82.41-27.41*u)/fx.sr
    weight = np.sin(phase)+.61*np.sin(phase*2)+.38*np.sin(phase*3.01)
    f.add(cues["joined"]-.12, weight, -26.25, .09, .52, 1.87, .27)
