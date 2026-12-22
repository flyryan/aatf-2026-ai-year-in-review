"""Picture cues in September-local seconds, including the two-second pickup.

Use the July track mixer for level, panning and first reflections. Keep a
distinct random stream for each sequence so a change in one room cannot
change the sound in another. The orchestra stays on its own bus.
"""
from functools import cache
import json
from pathlib import Path
import runpy
import subprocess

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
    # Red gliders cross close to camera. The lane of ivory gliders
    # recedes towards the docking light between every other crossing.
    f.gust(13.11, -26, (.67, -.36), .78, (170, 5950))
    for at, side in ((14.21, -.52), (14.92, -.66), (15.89, -.52),
                     (16.89, .62), (18.1, -.57), (18.81, -.68), (19.78, -.57)):
        f.gust(at, -25, (side, .25), f.rng.uniform(.89, 1.34), (109, 5500))
    for at in (15.58, 19.47):
        pass_by(f, at, .68, -28.23, (.69, .22), 3100)
    bloom(f, 12.64, 3.12, -30.3, (.14, .34), [62, 67, 71], .36)
    luster(f, 13.55, 5.82, -29.7, (.38, .15), [79, 81, 83, 86, 90, 93], 11)
    pass_by(f, 19.75, 2.08, -24.9, (.49, -.18), 2130)


def recorder(f):
    # The lamp and capstan engage together, .51 s into the shot. Use both
    # spool radii from recording.ts for the modulation in the tape hiss.
    on = 96 + 2/3 + .51
    seat(f, on, -22, .14, 234, .028, .86)
    t = sec(6.4)
    ramp = 1 - np.exp(-t/.26)
    distance = 337 * (t - .26 * ramp)
    rustle = f.air(t, 92, 855)
    for radius, sign in ((70, -1), (46, 1)):
        angle = 2 * distance / (radius + np.sqrt(radius**2 + sign * .69 * distance))
        rustle *= 1 + .13 * np.sin(3 * angle)
    hiss = f.air(t, 1180, 4950)
    # Bring the spool body through the page turn. Compensate the tape's
    # top end before normalising the combined source in Track.add.
    f.add(on, (rustle + .23 * 10 ** (-2/20) * hiss) * ramp, -27.5, .13, .11, .94, .07)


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

def stream(f):
    # In papers.ts, 103 sheets travel upstream. The first reaches the
    # arch as it lights up. Bursts start low, sweep left and trail upwards.
    pass_by(f, 123.4, 1.6, -25.6, (.49, -.27), 2140)
    for j in range(3):
        start = 123.38 + j * 1.77
        pass_by(f, start + .69, 1.67, -29.5 + j * .67, (.59, -.08), 3400)
        glints = take("crystal", .33 + j*.053, 1090, 5400, .21 + j*.33, 1.11 + j*.33)
        f.add(start + .37, glints, -37.3 - j, (-.24, .52), .59, .87, .35)
    bloom(f, 123.92, 5.12, -26, (.21, .41), [62, 66, 69, 74, 79, 83], .5)
    luster(f, 124.08, 5.63, -32.2, (-.11, .41), [81, 86, 90, 93, 95], 58)
    pass_by(f, 129.55, 2.04, -24.6, (-.59, .36), 1310)


def value(f):
    # The coin falls, bounces once, and stops. Only the first sheet has a
    # coin. The spiral grows to 725, then fans back around the lens.
    f.add(130.244, take("coin", .46, 490, 4120, end=.193), -29.6, .33, .02, .21)
    seat(f, 130.34, -23.1, .32, 184, .043, .53)
    seat(f, 130.84, -29.8, .32, 215, .027, .28)
    t = sec(4.49)
    spin = ease(t / 3.4)
    f.add(130.88, f.air(t, 104, 931) * (.61+.23*np.sin(spin*tau*2)), -28.2,
          .2 + .36*np.cos(tau*spin), 1.2, 1.37, .19)
    bloom(f, 130.94, 4.93, -26.3, (.07, .42), [57, 62, 66, 69, 74, 81], .58)
    luster(f, 131.2, 4.1, -30, (.51, -.19), [81, 83, 86, 90, 93, 95], 35)
    pass_by(f, 136.49, 1.56, -22.5, (.65, -.17), 1980)


def rebuild(f):
    # A single page shrinks into position. Rain starts at its centre and
    # travels out to the corners as the other 1,023 agents settle. Each
    # landing has a slightly different mass and a very short decay.
    pass_by(f, 137.07, .79, -28, (-.05, .25), 1380, 186)
    idx = np.arange(1, 1024)
    col, row = idx % 32 - 15.5, idx // 32 - 15.5
    # Match rand(i*710+7) in src/stage/math.ts and the stagger in papers.ts.
    stagger = 3.44 * np.hypot(col, row) / 32 + .29 * np.mod(
        np.sin((idx*710+7)*31.753+19.413) * 45627.455, 1)
    for mask, side in ((col<0, -.14), (col>0, .58)):
        rain = np.zeros(round(sr*3.31))
        arrival = np.round(sr*stagger[mask]).astype(int)
        # Use the individual landings from a recording of wooden beads.
        # Vary their rates but keep each one under its own on-screen cell.
        taps = [.05, .228, .37, .553, .771, 1.111, 1.269]
        drops = [take("tiles", rate, 220, 3730, at-.012, at+.027)
                 for at in taps for rate in (.59, .86, 1.18)]
        for i in arrival:
            edge = drops[f.rng.integers(len(drops))]
            rain[i:i+len(edge)] += f.rng.random() * edge * np.hanning(len(edge))
        f.add(138.88, rain, -30.7, side, .08, .48, .21)
    # Each score draws from left to right. The second goes farther.
    for start, stop, side, keys, db in (
        (137.73, 139.12, .14, [64, 71, 76], -27.8),
        (140.05, 142.24, .32, [62, 69, 74, 78], -25),
    ):
        d = stop - start
        pass_by(f, start+d/2, d, db-4, (-.23, side), 3220)
        bloom(f, start, d+.72, db, (-.21, side), keys, d/(d+.72))
    pass_by(f, 144.91, 1.53, -24.9, (.39, -.33), 2700)


def picture(name="september-cues.mjs"):
    """Times and stereo positions straight from the drawing."""
    script = Path(__file__).with_name(name)
    return json.loads(subprocess.check_output(["node", str(script)], text=True))


# A struck wine glass: overtone, level and how much of the note it lasts.
goblet = ((1, 1, .52), (2.32, .38, .31), (4.25, .17, .16), (6.63, .09, .09))


def glass(f, at, key, db, side, length, bright=1):
    tap = take("crystal", 1.12, 420, 9800, 0, .06)
    modes = [(ratio, level * bright ** i, last) for i, (ratio, level, last) in enumerate(goblet)]
    f.resonate(at, key, db, side, length, tap, modes, .004)


def enzyme(f):
    q = picture()
    found = q["found"]
    # The camera sinks into the liquid around the strand. Hundreds of lights
    # rush along it, then thin out as one of them stops.
    f.add(143.97, take("current", .81, 52, 640), -33.6, (.02, .3), 1.1, 1.9)
    t = sec(found - 144.05)
    u = t / t[-1]
    rush = f.air(t, 880, 5200) + .8 * f.air(t, 210, 1300)
    flutter = .74 + .26 * np.sin(tau * (3.1 * t + .6 * np.sin(1.9 * t)))
    f.add(144.05, rush * flutter * (1 - .82 * ease((u - .66) / .34)), -31.6, (-.34, .57), .62, .34)
    luster(f, 144.2, 3.45, -31.2, (-.3, .55), [86, 88, 90, 93, 95, 98], 34)
    # Each base passes the middle of the picture with a small glass tick.
    # The four kinds have four notes, so the search is irregular as well as
    # quick. The ticks spread out as the strand comes to rest.
    for i, base in enumerate(q["bases"]):
        near = ease((base["at"] - 144) / 1.3)
        glass(f, base["at"], (81, 83, 86, 88)[base["kind"]], -39.5 + 4.6 * near,
              .3 + .16 * np.cos(i * 2.4), .24, .8)
    # The gold light has one sustained voice. It overshoots, comes back and
    # settles over the repeats.
    way = q["light"]
    for a, b, key, shift in zip(way, way[1:], (74, 76, 78), (2, 2, 3)):
        f.gleam(a["at"] - .06, b["at"] - a["at"] + .3, -30.4, (a["side"], b["side"]), key, shift)
    f.ring(found, 81, -29.5, (way[-1]["side"], q["repeats"][0]["side"]), .85, reverse=True)
    # The find. Every repeat then answers with the same three notes, evenly
    # spaced and further away each time.
    here = q["repeats"][0]["side"]
    f.ring(found, 86, -25.2, here, 1.5)
    glass(f, found, 62, -28.6, .7 * here, 2.3)
    for r in q["repeats"]:
        for i, key in enumerate((74, 81, 78)):
            glass(f, r["at"] + .038 * i, key, -31.2 - 1.9 * r["step"] - .8 * i, r["side"], 1.05)
    # The small amber protein comes forward first, then the large one with a
    # lower, wider body of glass. Its warm pocket keeps the chord sounding.
    glass(f, found + .47, 76, -31.4, .08, 1.7)
    glass(f, found + .56, 81, -33.6, .1, 1.5)
    for i, key in enumerate((50, 57, 66)):
        glass(f, found + .83 + .07 * i, key, -29.6 - 1.5 * i, q["enzyme"] * .8, 2.6, .7)
    bloom(f, found + .28, 3.1, -28.6, (.26, q["enzyme"] * .7), [62, 66, 69, 74, 78], .34)
    # The lens closes on that pocket and passes through it into the hall.
    pass_by(f, 151.52, 1.81, -28.3, (.53, -.47), 1510)


def hearing(f):
    # The hall is empty. Reflections, a low room tone and the sound of
    # the folder settling are enough. The microphone lamp is silent.
    t = sec(8.8)
    for side in [-.54, .6]:
        f.add(151.44, f.air(t, 72, 277), -40.6, side, 1.01, .86, .27)
    f.add(152.79, take("file", 1.34, 148, 3150), -26.2, (.06, .29), .17, .136, .21)
    seat(f, 153.31, -29.4, .25, 122, .038, .14)
    # The single soft imprint lands on the PROPOSAL contact.
    f.add(156.582, take("press", .65, 168, 1820, 0, .27), -26.9, .25, .034, .18, .21)
    seat(f, 156.704, -29.1, .23, 143, .04, .17)


def cabinet(f):
    # Stops at full extension, then a tab flexes free. The desk camera
    # tracks that one folder for three seconds before it slips back inside.
    pass_by(f, 159.94, 1.5, -30.7, (.24, -.16), 805)
    f.add(159.73, f.air(sec(8.56), 85, 514), -40.7, .19, .49, .83)
    f.add(160.67, take("drawer", .94, 76, 3720), -24, (.42, .12), .092, .27, .14)
    seat(f, 161.449, -24.5, .14, 108, .042, .29)
    f.add(161.55, take("fibre", 1.05, 201, 3900, 1.19, 2.344), -28.5, (.21, .37), .169, .39, .09)
    f.add(162.28, take("card", .79, 164, 3010, .041, .508), -35, .41, .13, .24)
    f.add(166.59, take("fibre", .88, 198, 3500, 0, .84), -27, (.41, .21), .19, .148)
    seat(f, 167.393, -27.7, .21, 178, .035, .12)
    # The first part of the cabinet recording is the slide. Its stop is
    # 809 ms into the take, at 168.12 in the shortened closing movement.
    f.add(167.48, take("shut", 1.27, 74, 2500), -24.2, (.14, .35), .08, .23, .14)


def cleanup(f):
    script = Path(__file__).with_name("september-reach.mjs")
    cues = json.loads(subprocess.check_output(["node", "--experimental-strip-types", str(script), "--export"]))
    frames = cues["move"]
    steps = [v["t"] for v in frames]
    # Drive two small motors with the movement of the arm. Slow down
    # and ease off as the gripper dwells over the table and the bin.
    for i, (at, end, name, part, db) in enumerate([
        (168.72, 169.97, "reach", "elbow", -31.1),
        (170.09, 170.83, "wrist", "wrist", -32.6),
        (170.64, 171.97, "reach", "elbow", -32.2),
        (172.18, 172.86, "wrist", "wrist", -36.7),
        (172.83, 174.32, "reach", "elbow", -32.1),
    ]):
        t = at + sec(end-at)
        speed = np.interp(t, steps, [v[part] for v in frames])
        velocity = ease((t-at)/.142)*ease((end-t)/.179) * np.sqrt(speed/speed.max())
        pos = np.interp(t, steps, [v["x"] for v in frames])
        source = take(name, 1, 153, 5120)
        clock = np.cumsum(.83+.32*velocity)
        # Use different stretches of the gripped and unloaded recordings.
        u = (i*.017 + (.91-i*.019)*clock/clock[-1]) * (len(source)-1)
        drive = np.interp(u, np.arange(len(source)), source)
        bearing = band(drive, 147, 776)
        phase = tau * (217 if name == 'reach' else 258) * clock / sr
        gears = np.sin(phase) + .36*np.sin(2.015*phase)
        bus = .62*drive/np.std(drive) + .86*bearing/np.std(bearing) + .85*gears
        f.add(at, bus*velocity, db, .032+(pos-253)*.0031, .052, .071, .12)
    grip, release, impact = cues["contact"], cues["release"], cues["impact"]
    # The fingers press the sides of a light folded carton, then let go.
    f.add(grip-.095, take("card", .92, 279, 3850, .59, .878), -26.1, .19, .034, .16)
    seat(f, grip, -26, .19, 224, .022, .18)
    f.add(release-.018, take("press", .84, 477, 4160, .081, .233), -31.8, .37, .023, .062)

    # The opening take has two contacts, the catch and the stop, 498 ms
    # apart. Leave the lid up until the carton is down.
    rate = round(.498/(cues["clear"]-cues["lift"]), 2)
    up = take("bin", rate, 91, 3670, 0, .671)
    f.add(cues["clear"]-.553/rate, up, -22.8, (.38,.47), .022, .077, .14)
    # The cardboard brushes the lip in flight. The drop itself excites
    # the hollow interior, with a light crumple and little rebound.
    f.add(cues["enter"]-.052, take("fibre", 1.38, 292, 4380, .217, .472),
          -29.3, .38, .038, .066, .047)
    knock = take("bin", .82, 106, 1910, .829, 1.159)
    f.add(impact-(.938-.829)/.82, knock, -23.4, .38, .09, .185, .11)
    t = sec(.418)
    shell = sum(g*np.sin(tau*freq*t)*np.exp(-t/tail)
                for g,freq,tail in ((1,147,.079), (.69,226,.083), (.4,509,.052), (.17,918,.033)))
    f.add(impact, shell, -25.4, .39, .006, .126, .192)
    # A quieter drag on the hinge during the return, then the gasket
    # closes and the enamel cover rattles once.
    duration = cues["shut"] - cues["close"]
    hinge = take("bin", -.78, 314, 2650, .123, .482)[:round(duration*sr)]
    f.add(cues["close"], hinge, -32.3, (.48,.395), .137, .087, .091)
    lid = take("lid", 1.12, 103, 4700)
    f.add(cues["shut"]-.145/1.12, lid, -22, .39, .033, .169, .18)


def seals(f):
    # A light runs across each name, then a red wax seal compresses on
    # the vellum. A short, warm contact without a snare or pencil stroke.
    pass_by(f, 174.91, 1.08, -28.2, (.37, -.18), 1710)
    # Slight movement in the parchment while the light crosses the page.
    f.add(175.48, take("fibre", .51, 390, 2680), -36.9, (.22, .36), .27, .72, .08)
    contacts = [("press", .372, .88, 217), ("stack", .128, .79, 196),
                ("press", .692, .84, 205), ("stack", .46, .75, 184),
                ("press", 1.02, .82, 201), ("stack", .819, .78, 192)]
    for i, (name, peak, rate, base) in enumerate(contacts):
        start = 175.69 + .79*i
        at = start + .417
        f.add(at-.083/rate, take(name, rate, 255, 2790, peak-.083, peak+.181),
              -27.4 + .22*i, .41, .048, .107, .09)
        seat(f, at, -33.5 + .55*i, .37, base, .026, .18)
    bloom(f, 179.83, 2.91, -26.4, (.28, .09), [57, 62, 69, 76], .69)



def brass(f, stop, pitch, side, friction):
    """The moving rim excites the brass and leaves a soft ringing tail."""
    t = sec(1.9)
    force = np.zeros_like(t)
    # Dampen the contact pressure as the carrier stops. Carry the lower
    # modes past the endpoint instead of cutting the source there.
    n = round(.36 * sr)
    force[:n] = friction[-n:] * np.sin(np.pi * t[:n] / .36)**2
    voice = 0
    for ratio, strength, decay in [(1, 1, .42), (1.006, .3, .37), (2.012, .63, .27),
                                   (3.025, .28, .21), (4.17, .13, .14)]:
        freq = hz(pitch) * ratio
        b, a = signal.iirpeak(freq, np.pi * freq * decay, fs=sr)
        mode = signal.lfilter(b, a, force)
        voice += strength * mode / np.max(abs(mode))
    f.add(stop-.36, voice, -30.7, side, .24, .58, .36)


def sol(f):
    # The seal grows into the sun. A wide arc of burnished metal opens
    # out to both sides as the armillary assembles over the water.
    f.add(180.32, take("metal", -.46, 340, 3800, 0, .919), -26.9, (.13, .29), .62, .37)
    pass_by(f, 181.89, 2.03, -22, (-.46, .39), 3150, 75)
    bloom(f, 181.59, 2.83, -25.9, (.09, .41), [50, 57, 62, 66, 74], .57)
    # The two brass carriers move 27.6% and 57% of one revolution. Use
    # the orrery's common zero and its tilt to put the far side farther away.
    for start, stop, score, lo, key, rim in ((182.14, 184, .276, 390, 74, 62),
                                            (184.12, 186.5, .57, 190, 81, 66)):
        dt = stop - start
        t = sec(dt)
        u = ease(t / dt)
        phase = tau * (score * u - .255)
        depth = np.sin(phase) * .68
        side = .15 + .51*np.cos(phase)
        friction = f.air(t, lo, 3700) + 1.98*f.air(t, lo*.55, lo)
        velocity = np.sin(np.pi*t/dt)
        f.add(start, friction * velocity * (1+.63*depth), -25.5, side, .07, .16, .22)
        # The bright highlight is at rest on the last tick of each scale.
        bloom(f, start, dt+.57, -26.4, (.16, side[-1]), [key-12, key-7, key], dt/(dt+.57))
        brass(f, stop, rim, side[-1], friction)
    # The scale keeps turning while the scores are held for comparison.
    # Let the city and the river come forward as the instrument leaves.
    t = sec(5.55)
    f.add(186.53, f.air(t, 186, 1720)*(.66+.3*np.cos(t*4.2)), -29.3,
          .18+.46*np.sin(1.52*t), .28, 1.9, .31)
    luster(f, 186.44, 4.68, -28.7, (.33, -.16), [83, 86, 90, 95, 93], 43)
    pass_by(f, 191.63, 2.75, -24.2, (.43, -.35), 1440, 54)


def scan(f, start, end, level, side):
    # Keep the pitches on D while the descending beam sweeps the upper
    # partials into the body of the note. Follow the beam's easing in pan.
    t = sec(end-start)
    u = ease(t/(end-start))
    movement = 4*u*(1-u)
    voice = np.zeros_like(t)
    for order in (1,2,3,4,6,8,12,16):
        phase = tau*hz(50)*order*t
        pressure = np.exp(-((np.log2(order)-3.75*(1-u))/.9)**2)
        colour = .67*np.sin(phase+.14*np.cos(t*3.1))+.33*np.sin(phase*1.0013)
        streak = .59 + .41*np.sin(tau*(8*u+order*.083))**2
        voice += colour*pressure*streak*(.60+.40*movement)
    f.add(start, voice, level, side[0]+(side[1]-side[0])*u, .29, .19, .18)


def argon(f):
    f.add(189.72, take("river", .77, 58, 877), -31.8, (-.19, .13), 1.8, 1.53)
    scan(f, 192.49, 195.71, -27.0, (.41, .17))
    # The image in the glass resolves at this window. No bolts or latch.
    bloom(f, 195.71, 1.17, -27.6, (.17, .21), [50, 59, 66], .48)
    scan(f, 196.37, 198.37, -31.2, (.19, .36))
    # A low, soft double pulse follows the reticle as it focuses on the
    # exposed edge. Let the orchestra alone carry the last held image.
    for at, level, release in [(197.37, -24.4, .114), (197.62, -28.1, .147)]:
        t = sec(5*release)
        phase = tau*hz(38)*t
        attack = ease(t/.023)*np.exp(-t/release)
        # A short upper reflection makes the focus audible on a phone.
        edge = np.sin(phase*8)+.47*np.sin(phase*12)+.23*np.sin(phase*16)
        finding = np.sin(phase)+.76*np.sin(2*phase)+.49*np.sin(4*phase)
        finding += .88*edge*ease(t/.034)*np.exp(-t/.113)
        f.add(at, attack*finding, level, .36, .019, .14, .18)


def handoffs():
    """New moves in chapters whose own masters are finished.

    Yield a window of the film in whole seconds and its effects. The long
    cut adds each one over the earlier master and leaves the rest alone.
    """
    q = picture("handoff-cues.mjs")

    def window(left, right, seed, play):
        bus = np.zeros(((right - left) * sr, 2))
        play(july["Track"](bus, seed), left + 2)
        return left, right, bus

    def shadow(k):
        # A paper plane between the lamp and the page. Air, and no contact.
        def play(f, zero):
            p = q["shadows"][k]
            pass_by(f, p["at"] + p["run"] / 2 - zero, 1.05 * p["run"], -36.5, tuple(p["sides"]), 3400, 150)
        return play

    def pin(f, zero):
        # Air rushes in as the red pin fills the lens. The cut lands on the
        # knob of the press, and the room opens out behind it.
        at, close = np.transpose(q["push"])
        t = sec(at[-1] - at[0])
        level = np.interp(t, at - at[0], close)
        body = f.air(t, 120, 900) * level ** .7 + .62 * f.air(t, 900, 4300) * level ** 1.5
        f.add(at[0] - zero, body, -29.5, (.34, .16), .05, .2, .12)
        seat(f, q["knob"] - zero, -28.5, .05, 247, .06, .62)
        f.thump(q["knob"] - zero, 74, -28, .04, .15)

    def whip(f, zero):
        # The rooms stream past from right to left, fastest at the door.
        at, speed = np.transpose(q["whip"])
        t = sec(at[-1] - at[0])
        v = np.interp(t, at - at[0], speed / speed.max())
        air = f.air(t, 95, 620) * v + .81 * f.air(t, 620, 2700) * v ** 1.7 + .5 * f.air(t, 2700, 7400) * v ** 3
        f.add(at[0] - zero, air, -26.5, (.55, -.55), .03, .08, .16)
        f.thump(q["post"] - zero, 88, -27.5, 0, .11)

    yield window(48, 52, 50931, shadow(0))
    yield window(60, 63, 50932, shadow(1))
    yield window(90, 94, 50933, pin)
    yield window(226, 229, 50934, whip)
