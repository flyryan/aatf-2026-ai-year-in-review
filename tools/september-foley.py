"""Picture cues in September-local seconds, including the two-second pickup.

Use the July track mixer for level, panning and first reflections. Keep a
distinct random stream for each sequence so a change in one room cannot
change the sound in another. The orchestra stays on its own bus.
"""
from functools import cache
from pathlib import Path
import runpy

import numpy as np
from scipy import signal

july = runpy.run_path(str(Path(__file__).with_name("july-foley.py")))
sample, band, sec, ease = (july[k] for k in ("sample", "filter_band", "seconds", "ease"))
sr, tau = july["sr"], july["tau"]
library = Path(__file__).resolve().parents[1] / "art/september/foley"


@cache
def take(name, rate=1, lo=60, hi=12000, start=0, end=None):
    return sample(str(library/name), rate, start, end, (lo, hi))


def hz(pitch):
    return 440 * 2 ** ((pitch - 69) / 12)


def seat(f, at, db, side, frequency, decay=.04, hard=.5):
    """A contact excites the body and dies away first at high frequencies."""
    t = sec(6 * decay)
    hit = f.air(t, 98, 1100 + 5400 * hard)
    response = 0
    for mode, strength in ((1, 1), (1.58, .61), (2.49, .32), (4.31, .23), (7.51, .15)):
        freq = frequency * mode
        strength *= hard ** (.22 * (mode - 1))
        # A damped oscillator excited by the contact, with a little residual
        # scraping in the first few ms. The body is always heard in mono.
        excited = hit * np.exp(-t / (.009 - .006 * hard))
        b, a = signal.iirpeak(freq, np.pi * freq * decay / mode ** .68, fs=sr)
        part = signal.lfilter(b, a, excited)
        response += strength * part / np.max(abs(part))
    f.add(at, response, db, side, .0014, .028, .105)


def pass_by(f, at, span, db, side, high=4900, low=95):
    """Move the air's center of pressure past the lens at 'at'."""
    t = sec(span)
    u = t / span
    wind = f.air(t, low, high)
    wake = f.air(t, low / 2, 2.4 * low)
    crest = np.exp(-((u - .5) / .217) ** 2)
    f.add(at - span / 2, wind * crest + 3.1 * wake * np.sin(np.pi * u)**2,
          db, side, .04, .1, .12)


def luster(f, at, span, db, side, keys, density=17):
    """A shower of light. Scatter bowed and plucked partials in the current harmony."""
    # The gesture can last several bars. Short, overlapping decays avoid
    # starting and stopping a string of notes as individual flecks go by.
    t = sec(span)
    cloud = np.zeros_like(t)
    for u in f.rng.uniform(0, .91, round(density * span)):
        offset = round(u * len(t))
        pitch = keys[round(np.clip(u + f.rng.normal(0, .15), 0, 1) * (len(keys)-1))]
        decay = f.rng.uniform(.068, .27)
        q = t[:min(len(t) - offset, round(decay * sr * 4))]
        angle = tau * q * hz(pitch) * f.rng.uniform(.996, 1.004)
        glint = np.sin(angle) + .37 * np.sin(angle*2.016) + .18 * np.sin(angle*3.91)
        envelope = ease(q / f.rng.uniform(.009, .097)) * np.exp(-q / decay)
        cloud[offset:offset+len(q)] += f.rng.random() * glint * envelope
    f.add(at, cloud, db, side, .12, .19, .38)


def bloom(f, at, span, db, side, keys, crest=.71):
    """A breath sets the whole chord ringing, one register after another."""
    t = sec(span)
    u = t / span
    contact = f.rng.standard_normal(len(t))
    bed = 0
    for i, key in enumerate(keys):
        entry = crest * i / (len(keys) + 1)
        voice = 0
        for harmonic, q, gain in ((1, 203, 1), (2.003, 88, .41), (3.011, 49, .21)):
            b, a = signal.iirpeak(hz(key) * harmonic, q, fs=sr)
            bowed = signal.lfilter(b, a, contact)
            voice += gain * bowed / np.std(bowed)
        bed += ease((u-entry)/.25) * voice
    f.add(at, bed, db, side, .24, span*(1-crest), .36)


def thames(f):
    # The surface moves under the camera until the whale lifts free. The
    # first splash is on the spray, then a lower and wider sheet runs off it.
    f.add(-.46, take("river", .91, 106, 4930), -29.4, (.11, -.24), .97, 1.39)
    f.add(6.51, take("spray", .87, 125, 7350), -23.2, (.3, -.12), .056, .53)
    f.add(6.89, take("river", .63, 67, 2350, 4.11), -27, (.14, .42), .59, 2.73)
    pass_by(f, 3.39, 1.18, -24.7, (-.36, .35), 912, 65)


def hub(f):
    # The room opens up as the camera enters the station. The larger paper
    # gliders cross the microphone, then bank towards the same distant lamp.
    pass_by(f, 13.45, 2.99, -24.6, (.02, .34), 1050, 63)
    t = sec(7.45)
    rotation = (2.3 + .48 * ease(t / 6)) * t
    air = f.air(t, 52, 371) * (.72 + .21 * np.cos(tau * rotation))
    f.add(12.94, air, -30.2, (.33, .08), 1.03, 1.39)
    # At 28% of each 3.89 s flight, gliders 12, 10 and 5 enter the near
    # field from the left, right and left respectively (flight.ts).
    for at, side, rate in ((13.97, -.57, .85), (15.34, .73, 1.27),
                           (16.76, -.62, .97), (17.86, -.58, 1.36), (19.23, .66, .89)):
        f.gust(at, -24.7, (side, .25), rate, (149, 5900))
    luster(f, 13.55, 5.82, -29.7, (.38, .15), [79, 81, 83, 86, 90, 93], 11)
    pass_by(f, 19.99, 1.25, -25.5, (.49, -.18))


def recorder(f):
    # The lamp and capstan engage together, .51 s into the shot. Use both
    # spool radii from recording.ts for the modulation in the tape hiss.
    on = 96 + 2/3 + .51
    seat(f, on, -24, .14, 234, .028, .86)
    t = sec(6.4)
    ramp = 1 - np.exp(-t/.26)
    distance = 337 * (t - .26 * ramp)
    rustle = f.air(t, 92, 855)
    for radius, sign in ((70, -1), (46, 1)):
        angle = 2 * distance / (radius + np.sqrt(radius**2 + sign * .69 * distance))
        rustle *= 1 + .13 * np.sin(3 * angle)
    hiss = f.air(t, 1180, 4950)
    f.add(on, (rustle + .23 * hiss) * ramp, -29.2, .13, .11, .94, .07)


def throttle(f):
    # The wheel bed decelerates all the way through the gauge response.
    # Integrate speed before interpolating so the rail joints slow as well.
    path = library.parents[1] / "june/rail"
    rails = sample(str(path/"rolling"), start=.05, band=(50, 2980))
    t = sec(7.68)
    speed = 1.06 - .52 * ease((t + 102.64 - 105.27) / 2.65)
    train = np.interp(np.cumsum(speed), np.arange(len(rails)), rails)
    f.add(102.64, train * (.21 + .79 * speed), -23.6, (-.22, .11), .9, 1.02)
    # The groove rubs for the whole throw. One detent takes the load.
    t = sec(1.25)
    pressure = np.sin(np.pi * t / 1.25)
    rail = f.air(t, 82, 591) + .31 * f.air(t, 751, 2580)
    f.add(105.16, rail * pressure * (1 + .16 * np.sin(tau * 13 * t)), -27.5, (.2, -.08))
    valve = sample(str(path/"valve"), .61, 0, 1.29, (311, 5510))
    f.add(105.37, valve, -30.5, .18, .32, .57)
    seat(f, 106.41, -19.3, -.06, 113, .068, .83)
    f.add(106.389, sample("catch", .92, 0, .21, (300, 4150)), -23.1, -.06, .012, .075)
    pass_by(f, 109.85, 1.64, -26.6, (.25, -.18), 2125)


def tower(f):
    # One window, a pause, then twenty-five windows in a climbing spiral.
    f.add(110.42, take("metal", .48, 580, 5920, end=.96), -29.1, .11, .235, .63, .33)
    t = sec(3.72)
    # Alternate left to right as the light turns each corner. Leave the
    # air ringing until the dome is in the foreground.
    pan = np.interp(t, [0, .52, 1.14, 1.66, 2.08, 2.39, 2.6], [.03, .4, .09, .41, .17, .33, .26])
    glass = take("crystal", .4, 1100, 5700)[:len(t)]
    f.add(111.82, glass, -35.4, pan, .47, 1.22, .32)
    bloom(f, 111.38, 4.49, -26.9, (.09, .37), [62, 67, 71, 74, 76, 83], .67)
    pass_by(f, 116.6, 1.72, -25.5, (.49, .11), 1140)


def firefly(f):
    # Flutter accelerates on approach. A shift in the wingbeat and in the
    # turbulent air follows the same near pass. No impact at the lens.
    t = sec(5.91)
    times = [0, .72, 1.25, 1.77, 2.48, 2.89, 3.49, 4.14, 4.38, 5.22, 5.91]
    rate = np.interp(t, times, [116, 145, 159, 125, 148, 186, 162, 205, 125, 121, 105])
    pan = np.interp(t, times, [.11, .28, .21, .02, .15, .39, .54, .61, .52, .21, .24])
    near = np.interp(t, times, [.03, .48, .43, .27, .4, .37, .33, .99, .91, .19, 0])
    phase = tau * np.cumsum(rate * (1 + .028*np.sin(t*32) + .017*np.sin(t*76))) / sr
    membrane = sum(a*np.sin(h*phase) for h, a in ((1, .36), (2, .68), (3, .28), (5, .19)))
    # See firefly.ts. The wings fold against the shell to clear the rods.
    wing = tau*4.24*(t+.9) + .64*np.sin(6.1*(116.9+t))
    tuck = ease((116.9+t-119.57)/.29) * (1-ease((116.9+t-120.17)/.21))
    buzz = band(membrane, 235, 2000) * (.68 + .24*np.sin(wing))
    flutter = f.air(t, 420, 3350) * (.62 + .21*np.cos(wing))
    flutter += f.air(t, 1490, 2720) * (.5 + .5*np.sin(2*wing)) * np.cos(phase)
    f.add(116.9, (buzz + .41 * flutter) * near * (1-.93*tuck), -24, pan, .18, .22, .09)
    # Two brass rods under tension give together. A short metallic attack
    # opens into the recorded pitch decay of the spring, never broken glass.
    f.add(119.741, take("break", 1.53, 220, 7890, end=.68), -19.5, .34, .012, .23, .11)
    f.add(119.792, take("spring", 1.46, 400, 5600, end=.77), -28.7, (.27, .44), .026, .31)
    pass_by(f, 121.15, 1.12, -26.1, (.27, .68), 4400, 162)
    pass_by(f, 122.55, 1.5, -29.6, (.58, .06), 3130, 190)
    f.add(121.87, take("crystal", .48, 1711, 8400, end=1.06), -32, (.56, .19), .4, .63, .27)
