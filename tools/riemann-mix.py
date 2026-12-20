# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The November crossing. Perform the effects to picture, print stems and master the film.

Build the instruments with july-samples.py and riemann-samples.py.
Pass --cache-music to keep the existing orchestral performance.
"""
import argparse
from functools import cache
import json
from pathlib import Path
import runpy
import subprocess
from types import SimpleNamespace

import numpy as np
from scipy import signal

here = Path(__file__).resolve().parent
music = SimpleNamespace(**runpy.run_path(str(here / "riemann-score.py")))
fx, sr, stems, duration = music.fx, music.sr, music.stems, music.duration
band, sec, smooth, tau = fx.filter_band, fx.seconds, fx.ease, fx.tau
save = music.orch.parts.save
edit = music.cuts


@cache
def read(name):
    path, = (music.s.ROOT / "art").glob("*/foley/" + name + ".flac")
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1",
                                   "-ar", str(sr), "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4").astype(float)


def clip(name, speed=1, low=65, high=8200, start=0, end=None):
    x = read(name)[round(sr*start):None if end is None else round(sr*end)]
    if speed < 0:
        x = x[::-1]
    if abs(speed) != 1:
        x = signal.resample_poly(x, 100, round(100*abs(speed)))
    return band(x, low, high)


def stereo_room(f, name, at, db, inside, outside):
    # Cross through a pane of glass. Preserve the actual stereo microphone
    # image, but muffle the sounds on the opposite side of the window.
    field = music.s.j.decoded(music.art / "foley" / (name + ".flac")).astype(float)
    t = np.arange(len(field)) / sr + at
    cross = smooth((t-4.045)/1.156)
    for i, channel in enumerate(field.T):
        x = band(channel, *inside)
        y = band(channel, *outside)
        mask = cross if name == "rain" else 1-cross
        air = (x*cross + y*(1-cross)) * (1-.63*mask)
        if name == "pub":
            air *= smooth((t-at)/.71) * (1-.29*smooth((t-8.3)/1.95))
        air *= smooth((t-at)/.22) * smooth((t[-1]-t)/1.69)
        f.send(at, air*fx.gain(db)/fx.level(air), i)


def crosswind(f, at, span, db, pan, edge=1700, weight=1):
    # Keep the pressure wave ahead of the wake. Both travel through the
    # listener at the moment of closest approach.
    t = sec(span)
    u = t/span-.428
    body = f.air(t, 56, 352) * np.exp(-33*u*u)
    sail = f.air(t, 315, edge) * np.exp(-49*(u-.06)**2)
    wake = f.air(t, 37, 108) * np.exp(-17*(u-.103)**2)
    sound = weight*(body+.97*wake) + .196*sail
    f.add(at-.428*span, sound, db, pan, .15*span, .25*span, .115)


def pressure(f, at, root, db, length):
    # The expanding front hits, then the room resonates at the bass note.
    # The octave and third harmonic leave a footprint on a phone speaker.
    t = sec(length)
    hz = 440*2**((root-69)/12)
    phase = tau*(hz*t + 2.21*(1-np.exp(-23*t)))
    pulse = np.sin(phase) + .52*np.sin(1.998*phase) + .28*np.sin(3.008*phase)
    f.add(at, pulse*np.exp(-3.9*t/length), db, 0, .012, .193, .08)
    for side in (-.56, .56):
        air = f.air(t, 37, 174) + .36*f.air(t, 153, 606)
        f.add(at+.009, air*np.exp(-4.52*t/length), db-5.2, side, .021, .33, .13)


@cache
def silver(key):
    # Let the partials and attack of a real chime come through. Isolate its
    # 2,235 Hz bell mode, then pitch the whole recording to the orchestra.
    ratio = 440*2**((key-69)/12)/2235
    x = clip("chime", 1, 1480, 6950, .003, .641)
    x *= smooth(sec(len(x)/sr)/.004)*smooth(sec(len(x)/sr)[::-1]/.041)
    return signal.resample(x, round(len(x)/ratio)), .017/ratio


def glint(f, at, key, db, pan, span=1.2, reverse=False):
    metal, delay = silver(key)
    x = metal[:round(sr*span)]
    if reverse:
        f.add(at-len(x)/sr+delay, x[::-1], db, pan, span*.51, .123, .22)
    else:
        f.add(at-delay, x, db, pan, .015, span*.29, .26)


def point(f, at, key, db, pan, length=.59, offset=0):
    # A damped glass note with a long, slightly wider halo. Every point has
    # its own resonant modes. No repeated sample at the fast end of a sweep.
    t = sec(length)
    rng = f.rng
    hz = (440*2**((key-69)/12)) * rng.uniform(.997, 1.003)
    a = tau*hz*t + offset
    modes = np.sin(a) + .29*np.sin((2+rng.uniform(-.011, .013))*a)
    modes += .113*np.sin(a*3.012)*np.exp(-13*t)
    modes += .34*np.sin(a*rng.uniform(.991, 1.009)+.37)
    f.add(at, modes*np.exp(-4.88*t/length), db, pan, min(.032, .06*length), .14*length, .31)


def path(f, start, end, keys, count, db, pan, legato=.9):
    times = np.linspace(start, end, count, endpoint=False)
    for j, t in enumerate(times):
        key = keys[j % len(keys)]
        where = pan[0]+(pan[1]-pan[0])*j/count
        peak = db-.53+f.rng.uniform(-2.25, 1.46)+2.52*np.sin(j*np.pi/count)
        point(f, t, key, peak, where, legato*f.rng.uniform(.57, 1.23), f.rng.uniform(0, tau))


def evening(f, _):
    stereo_room(f, "rain", 0, -31.4, (164, 780), (102, 8530))
    stereo_room(f, "pub", 3.93, -30.9, (133, 2880), (122, 539))
    f.add(0, clip("river", .95, 106, 2420), -35.9, (-.37, .34), .21, 2.97, .09)
    # Illuminate the first window and pass the leadwork. The sound of
    # the room arrives from inside, well before the camera gets there.
    crosswind(f, 4.637, 1.084, -36.9, (-.26, .22), 790)
    f.gleam(4.19, 1.08, -43.6, (-.31, .41), 83)
    # Once around the rim of the coaster. The pencil never moves.
    glint(f, 9.226, 81, -39.5, .21, .734)
    f.gleam(9.243, 1.269, -33.7, (.4, -.09), 74)
    glint(f, 10.478, 78, -32.2, .15, 1.85)
    # Take the room away with the switch. Keep both parts of the real
    # rocker mechanism. Its second contact is the start of raster collapse.
    off = music.edit["switchOff"]
    room = np.arange(len(f.bus)) / sr - 2
    f.bus *= (1-smooth((room-off+.037)/.048))[:, None]
    switch = clip("switch", 1, 71, 13900)
    contact = np.argmax(np.abs(switch)) / sr
    f.add(off-contact, switch, -20.4, -.025, .006, .046, .051)
    # The transformer unloads into the little line of light. Let the low
    # end die before the last speck of phosphor fades to black.
    t = sec(.429)
    run = np.exp(-t/.155)
    coils = tau * (43*t+16.4*(1-run))
    hum = np.sin(coils)+.41*np.sin(2*coils)+.16*np.sin(3*coils)
    f.add(off, hum*run, -31.6, 0, .012, .134, 0)
    t = sec(.336)
    field = np.exp(-((t-.156)/.085)**2)
    flyback = f.air(t, 875, 8420)*field + .61*f.air(t, 155, 726)*field
    f.add(off+.045, flyback, -39.8, 0, .026, .14, 0)
    # Leave space after the notification. One long swell follows the
    # change of ink, then settles with the camera before the name appears.
    turn = edit["letter"]
    t = sec(3.325)
    x = f.air(t, 123, 516) + .114*f.air(t, 765, 4030)
    f.add(turn-1.155, x, -46.2, (-.17, .24), 1.34, 1.96, .067)
    pressure(f, turn+.015, 26, -40.3, 2.14)
    t = sec(7.827+music.hold)
    f.add(20.23, f.air(t, 88, 366), -50, 0, 1.17, 1.26, 0)
    # A distant resonance creeps in under the long approach to the
    # footnote. Leave the first second of white type completely alone.
    for side in (-1, 1):
        f.gleam(edit["spark"]-8.08, 8.08, -47.6, .55*side, 38, .025*side)


def horizon(f, q):
    # The single D here is the first note in the orchestra. Nothing
    # else strikes it. Let the two harmonics blossom into the room.
    f.gleam(28.14, 2.399, -43.4, (.09, -.18), 74)
    f.gleam(28.78, 2.116, -43.3, (.09, .34), 81)
    crosswind(f, 30.795, 2.212, -35.4, (-.095, .1), 1410)
    # A pair of heavy brass rails, converging in the central light.
    stop = q["shut"]
    t = sec(stop-31.44)
    u = t/(stop-31.44)
    ease = smooth(u)
    for s in (-1, 1):
        speed = 4*u*(1-u)
        pressure_pan = s*.619*(1-ease)
        x = clip("roll", .66+.04*s, 82, 1733)[:len(t)]
        f.add(31.44, x*speed**1.1, -34.12, pressure_pan, .081, .134)
        f.gleam(q["leave"], stop-q["leave"], -41.2, (s*.46, 0), 69+12*(s>0))
    f.add(stop-.076, clip("catch", .61, 48, 2150, .089, .348), -30.2)
    f.add(stop-.048, clip("shut", .69, 39, 616, .847), -27.2, 0, .01, .354, .12)
    glint(f, 34.021, 86, -32.4, 0, 1.683, True)
    # Break into the dial. The outward spokes continue the voice of the
    # lamps high above the percussion in the score.
    pressure(f, music.cues["crossing"], 26, -20.87, 3.478)
    for side in (-1, 1):
        f.add(34.025, clip("crystal", .358+.073*side, 880, 9910, .036, 1.458),
              -33.3, (side*.045, side*.784), .29, 1.72, .28)
        x = clip("pane", .172+.018*side, 438, 7130, .032, .792)
        f.add(34.057, x, -32.9, (0, side*.822), .049, 1.246, .32)
        path(f, 34.11, 35.733, [78, 81, 86, 88, 90, 93, 98], 31, -41.8, (0, side*.863), 1.64)
    crosswind(f, 35.134, 2.227, -26.1, (-.12, .45), 4931)
    # The lens sends two glints out of the rails and into the open
    # paws. A short, closely voiced echo follows them into the coat.
    at = q["receive"]
    glint(f, at, 93, -43.9, (.29, .116), at-q["leave"], True)
    glint(f, at, 86, -41.2, (-.106, -.38), 1.484)
    point(f, at-.021, 86, -35.95, (-.117, -.352), 1.573)
    point(f, at-.014, 93, -40.24, (.117, .357), 1.116)
    f.gleam(at-.095, .633, -42.2, (.117, .04), 93)
    path(f, at+.071, at+.534, [81, 86, 93, 95, 98], 5, -48.32, (-.16, .169), .83)


def sweep(f, times, notes, level):
    # Date marks do not tick. Light excites a ring of differently pitched
    # pieces of glass. Carry the image's circular path around the listener.
    for i, t in enumerate(times):
        u = (i+1) / len(times)
        angle = tau*u
        pan = .137+.511*np.sin(angle)
        key = notes[i*7 % len(notes)]
        dip = 1.41*np.cos(angle)-2.14*np.sin(angle*.5)
        point(f, t, key, level+dip+f.rng.uniform(-1.33, 1.95),
              pan, f.rng.uniform(.56, 1.31), f.rng.uniform(0, tau))
    glint(f, times[-1], notes[0], level+12.2, .137, 1.557)


def clocks(f, q):
    sweep(f, q["years"], [86, 90, 93, 88, 97, 93, 95, 78, 83, 90, 86], -40.73)
    # Thrust the brass around both sides of the hall as the axle turns edge-on.
    at = q["turn"]
    crosswind(f, at, 1.683, -23.51, (.724, -.46), 3730)
    for side in (-1, 1):
        x = clip("spring", .47+.03*side, 106, 1817, .125, 1.379)
        f.add(at-.932, x, -31.39, (side*.774, -side*.533), .799, .744, .214)
    glint(f, at, 81, -34.57, (.56, .03), 1.147, True)
    glint(f, at+.11, 79, -33.96, (.14, -.46), 1.71)
    # The inner wire reads top to bottom over the much quicker sweep.
    # Those seven accents follow the turn in the melody from A to B minor.
    for i, (t, key) in enumerate(zip(q["meridian"], [97, 93, 88, 85, 83, 81, 78])):
        point(f, t-.024, key, -38.74-.43*i, .174, 1.272)
    last = q["meridian"][-1]
    glint(f, last, 90, -39.5, .24, 1.163)
    f.gleam(last-.13, .775, -43.7, (.22, .056), 81)


# Short reflections for the teeth and a longer decay for the catch.
def clock_room(f, layer, at, size, delay, wet):
    tail = sec(size)
    for ch, channel in enumerate(layer.T):
        impulse = f.air(tail, 178, 3100)*np.exp(-6.91*tail/size)
        impulse /= np.linalg.norm(impulse)
        early = .82*channel + .37*layer[:, 1-ch]
        echo = signal.fftconvolve(early, impulse)
        f.send(at, channel, ch)
        f.send(at+delay+.0024*ch, wet*echo, ch)


def teeth(f, q, t, pan):
    start, end = q["engage"], q["release"]
    case = np.zeros((round((end-start+2.22)*sr), 2))
    clicks = fx.Track(case, 20261120)

    # Use the dry onset of beads hitting wood for the teeth. Isolate
    # just one impact per number so the wood cannot rattle between stops.
    wood = clip("tiles", 1, 145, 7310)
    spring = clip("switch", 1, 119, 6210)

    def click(source, at, peak, rate, db, place, tail):
        span = sec(tail+.004)-.004
        index = (peak + span*rate)*sr
        x = np.interp(index, np.arange(len(source)), source)
        x *= smooth((span[-1]-span)/(.88*tail))
        # Pad to the meter’s 50 ms window after cutting the transient.
        clicks.add(at-start-.004, np.pad(x, (0, sr//20-len(x))), db, place, .0021, .002, .08)

    hits = [.3771, .5598, .2537, .7806, 1.1248, .9006, 1.2719]
    for bank, stops in enumerate(q["rewind"]):
        for i, at in enumerate(stops):
            if at == end:
                continue  # The latch replaces the last tooth on 36.
            seat = i == len(stops)-1
            hit = hits[(i*3+bank*2+i//7)%len(hits)]
            rate = .76+.09*np.sin(2.51*i+bank)
            place = np.interp(at-start, t, pan)
            click(wood, at, hit, rate, -34.4+.93*np.cos(1.91*i), place, .030)
            if seat:
                click(spring, at, .0602, .63+.05*bank, -28.1, place, .032)
            else:
                click(spring, at, .0295, rate, -39.8, place, .019)
    clock_room(f, .84*case, start-2, .34, .0087, .315)


def latch(f, at):
    # A short scrape of steel leads into one catch. Align by the contact
    # inside each recording, keeping the end of the key turn out of earshot.
    case = np.zeros((sr*3, 2))
    lock = fx.Track(case, 20261120)

    def contact(name, peak, speed, low, high, cut, time, db, tail):
        x = clip(name, speed, low, high, peak-.009, cut)
        lock.add(time-.009/speed, x, db, 0, .004, tail, 0)

    contact("shut", .806, .89, 537, 6123, .896, -.069, -28, .039)
    contact("catch", .117, .76, 306, 9270, .215, 0, -18, .063)
    contact("shut", .887, .70, 48, 645, 1.214, .001, -22.25, .22)
    contact("catch", .030, .66, 82, 3355, .083, .009, -24.9, .037)

    # Carry the impact out to either side with the sparks. Use a single
    # low resonance in the case and let the score through as it decays.
    t = sec(.592)
    for side in (-1, 1):
        air = lock.air(t, 161, 1083) + .22*lock.air(t, 1654, 4780)
        lock.add(.001, air*np.exp(-8*t), -29.4, (0, side*.96), .023, .20, 0)
    pressure(lock, 0, 26, -21.3, .859)
    clock_room(f, case, at-2, .976, .018, .245)


def starlight(f, q):
    # One small D above the latch, with just the first strike of the chime.
    hit = q["release"]
    bell, lead = silver(86)
    t = sec(len(bell)/sr)
    note = bell*np.exp(-1.25*t)*smooth((.79-t)/.46)
    f.add(hit+.035-lead, note, -30.3, .048, lead*.88, .37, .19)

    # Scatter small pieces of wind chimes to either side. The stars set
    # the time, position and strength of each grain as they leave the rim.
    cloud = np.zeros((sr, 2))
    rng = np.random.default_rng(20261136)
    glass = clip("crystal", 1, 2500, 14700, .037, 1.968)
    for p in q["starlight"]:
        length = rng.uniform(.109, .362)
        t = sec(length)
        rate = rng.uniform(.45, .914)
        start = rng.integers(0, len(glass)-int(len(t)*rate)-2)
        data = glass[start:start+round(len(t)*rate)+1]
        x = np.interp(sr*rate*t, np.arange(len(data)), data)/(np.std(data)+1e-6)
        hz = 440*2**((rng.choice([93, 98, 102, 105, 110, 114, 117])-69)/12)
        hz *= rng.uniform(.993, 1.007)
        x += .4*np.sin(tau*hz*t+rng.uniform(0, tau))
        x *= np.sin(np.pi*t/length)**1.65*p["weight"]
        pan = np.sqrt([1-p["pan"], 1+p["pan"]])
        i = round(p["at"]*sr)
        cloud[i:i+len(t)] += x[:, None]*pan
    cloud *= smooth((.61-sec(1))/.21)[:, None]
    cloud *= fx.gain(-32.4)/max(fx.level(ch) for ch in cloud.T)
    clock_room(f, cloud, hit, 1.77, .022, .78)


def wind_back(f, q):
    # Pass the same air around the listener with the pointer.
    # The blue wake falls away as the hand seats at twelve.
    start, end = q["engage"], q["release"]
    t = sec(end-start)
    phase = np.interp(t*60, np.arange(len(q["rotations"])), q["rotations"])
    turns = phase / phase[-1]
    pan = .17*(1-turns) + .58*np.sin(phase)
    drive = .42+.58*turns**.83
    front = .81-.19*np.cos(phase)
    for side in (-1, 1):
        wind = f.air(t, 64, 396) + (.26+.15*turns)*f.air(t, 322, 1640)
        f.add(start, wind*drive*front, -32.0, pan+.16*side, .28, .076, .21)
    teeth(f, q, t, pan)

    # The low string is already in motion on the turn out of 24 years.
    bow, _ = music.orch.source(music.orch.banks["cellos-soft"][50][0])
    note = bow[sr:sr+len(t)].mean(axis=1)
    f.add(start, note[::-1]*front, -33.7, pan*.7, .48, .12, .26)

    # Play the resonance of the harp backwards into each change of scale.
    # D and A hold under the acceleration. Leave out the harp attacks.
    one, two = q["unitChanges"]
    for at, length, key, db, place in [
            (one, one-start, 62, -32.0, -.28),
            (two, two-one+.53, 69, -33.6, .32),
            (end, end-two+.89, 62, -30.5, -.24),
            (end, end-two+.17, 69, -31.8, .29)]:
        note, _ = music.orch.source(music.orch.banks["harp"][key][0])
        air = note[round(.142*sr):round(.142*sr)+round(length*sr)].mean(axis=1)
        f.add(at-length, air[::-1], db, (place, .03), .74*length, .106, .27)

    # A suspended cymbal blooms into the low D at the stroke of twelve.
    roll = music.pl.wav(music.samples/"Percussion/susCymb1-cresc-Long_v1.wav")
    peak = np.argmax(signal.fftconvolve((roll**2).mean(axis=1), np.ones(round(.085*sr)), mode="same"))
    for side, channel in zip((-1, 1), roll.T):
        swell = channel[peak-len(t):peak+round(.48*sr)]
        f.add(start, band(swell, 261, 7070), -36.4, .73*side, 1.22, .5, .16)
    latch(f, end)
    starlight(f, q)


def numberphile(f, q):
    # The same room tone and all 224 frames. With one voice in the master
    # the speaker stays in sync during mute, seek and reduced motion.
    take = json.loads((music.art/"numberphile.json").read_text())
    voice = read("numberphile")
    assert len(voice)*take["fps"] == sr*take["frames"]
    at = music.edit["interview"]["at"] + take["lead"]
    f.add(at, voice, -13.8, 0, .004, .05, 0)
    wind_back(f, q)


def wings(f, peaks, chase):
    # Isolate the individual strokes of a real pigeon taking off. Re-space
    # them at the peak velocity of the animated wing, not at the pigeon's
    # own rate. The red swallow is lighter and a little higher in pitch.
    feather = clip("dove", 1, 121, 9830)
    brush = clip("ribbon", 1, 135, 3270)
    origami = clip("sheet", 1, 820, 7690)
    sources = np.arange(len(feather)), np.arange(len(brush)), np.arange(len(origami))
    crests = [.928, 1.042, 1.168, 1.298, 1.402, 1.512, 1.622, 1.738]
    last = [-1, -1]
    for beat in peaks:
        n, at, pan, z = [beat[k] for k in ["id", "t", "pan", "z"]]
        z = z/7.2 if chase else z
        rng = f.rng
        db = (-30.26 if chase else -30.18)-19*np.log10(z)+rng.uniform(-1.6, .5)
        near = np.clip((4.23-z)/3.2, 0, 1)
        span = (.384 if n else .462)*rng.uniform(.93, 1.05)
        t = sec(span)-span*.431
        flow = np.exp(-.5*(t/(.073*span/.4))**2)
        rate = (.879 if n else .671)*rng.uniform(.76, 1.21)
        crest = rng.choice([.232, 1.128, 1.614, 2.061, 2.658])
        stroke = np.interp(sr*(crest+t*rate), sources[1], brush, left=0, right=0)
        flex = np.interp(sr*(.792+(t-.018)*rate), sources[2], origami, left=0, right=0)
        index = (last[n]+rng.integers(1, len(crests))) % len(crests)
        last[n] = index
        # Duck the next stroke in the recording before it starts.
        u = t*rate*.88
        flap = np.interp(sr*(crests[index]+u), sources[0], feather, left=0, right=0)
        flap *= smooth((.064-np.abs(u))/.029)
        f.add(at-span*.431, flap, db-2.6+.56*near, pan, .032, .075, .154)
        f.add(at-span*.431, stroke*flow, db-7.21, pan, .043, .093, .123)
        f.add(at-span*.431, flex*flow**1.49, db-8.03+.82*near, pan, .068, .12, .083)
        wake = f.air(t, 93, 472) * np.exp(-.5*((t+.01)/.048)**2)
        f.add(at-span*.431, wake, db-4.23, pan, .054, .09, .09)


def waltz(f, q):
    # The folded pieces of the dial take off together. They meet three
    # times on their flight past the moon and reflect in Skunky's eye.
    crosswind(f, 51.203, 1.117, -27.16, (.19, -.21), 7670)
    wings(f, q["duet"], False)
    # Leave the first lift to the paper and air. The high notes enter
    # on the next pass, once the dial is clear of the frame.
    crosswind(f, 51.6035, 1.393, -32.43, (-.03, .62), 2460, .84)
    for a, b, first, second, key, db in (
            (53.157, 54.39, .47, -.45, 86, -39.56),
            (55.036, 56.14, .56, -.48, 90, -39.86),
            (57.773, 58.94, .56, -.52, 83, -38.46),
            (60.586, 61.504, .49, -.51, 88, -35.56),
            (62.68, 63.361, -.38, .75, 90, -40.23),
            (64.067, 64.612, -.37, -.91, 86, -35.19)):
        path(f, a, b, [key, 93, 86, 90, 95, 100], 9, db, (first, second))
        crosswind(f, (a+b)/2, b-a, db+5.6, (first, second), 2460, .84)
    # The antenna catches a spark from the gold bird. Each orbit opens
    # with a note of its own. The second pass picks the light back up.
    a, b = q["catchLight"], q["releaseLight"]
    glint(f, a, 83, -35.31, .51, .925)
    for i, key in enumerate([79, 86, 90]):
        point(f, a+.14+i*.18, key, -36.85, .61-.11*i, 1.32)
    path(f, b-.189, b+.67, [81, 85, 88, 93], 8, -42.12, (.151, .56))
    glint(f, b, 88, -34.59, .202, 1.15)
    # A last glimpse of each trail in the pupil, then a bloom of light.
    for side, pitches in [(-1, [83, 86, 90]), (1, [79, 83, 86])]:
        path(f, 66.267, 68.643, pitches, 10, -46.36, (.12+.3*side, .12-.09*side), .936)
    glint(f, 68.829, 86, -35.71, .052, 1.26)
    f.gleam(67.766, 2.255, -40.87, (.27, .023), 78)
    crosswind(f, 68.823, 1.49, -33.31, (.162, -.037), 1806)


def fracture(f, q):
    at = q["shatter"]
    # Under Saha's words the object is still intact. Let a single edge
    # of glass give way, then listen to the pieces fall away in depth.
    f.gleam(69.416, at-69.41, -39.2, (.11, .32), 86)
    f.add(69.642, clip("crystal", -.68, 918, 5904, .112, 1.487), -45.43, .27, .823, .35)
    f.add(at-.011, clip("pane", .774, 246, 10540), -24.78, .173, .002, .41, .251)
    pressure(f, at, 31, -27.33, 1.871)
    for s in (-1, 1):
        rate = .58+.123*s
        f.add(at+.038, clip("shards", rate, 377, 8970), -31.16,
              (.13, .78*s), .087, .62, .38)
        # Each piece keeps the note of the shell. Let one row of shards
        # pass the camera before the cold lights start filling the room.
        path(f, at+.118, at+1.941, [86, 83, 79, 93, 78, 86, 90], 12,
             -43.72, (.09, s*.867), 1.51)
        crosswind(f, at+.479+.074*s, .945, -36.04, (.132, .89*s), 4836)
    f.add(at+.533, clip("crystal", .41, 1071, 9848), -36.66, (.44, -.27), .33, 1.841, .36)


def events(*flags):
    return subprocess.check_output(["node", "--experimental-strip-types", str(here/"riemann-cues.mjs"), *flags])


def glass(f):
    # Sonify the same 175,187 points three times. A point excites a small
    # resonator at the exact instant it lights, then again on each check.
    # Height sets pitch, the warmer panes reach a partial higher, position
    # sets stereo balance and the seed gives each attack its own polarity.
    a, b, c, x, y, warmth, seed = np.frombuffer(events("--glass"), "=f8").reshape(-1, 7).T
    assert len(a) == 175187
    for times, db, shift in [(a, -31.67, 0), (b, -29.64, 2), (c, -28.1, 4)]:
        keys = np.array([59, 62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 90, 93, 98])
        steps = shift + np.floor(smooth((y+180)/408)*8 + warmth*1.72).astype(int)
        assert np.all((steps >= 0) & (steps < len(keys)))
        pan = .774*np.tanh(x/65)+.114
        sign = np.where(seed < .5, -1, 1)
        strength = (.32+warmth*.43+.66*seed**2)*sign
        # Accumulate each attack at audio rate. Convolving one bank per
        # pane is identical to playing a separate strike for every light.
        at = np.floor(times.min())
        frame = np.round(sr*(times-at)).astype(int)
        fade = 1.547
        part = np.zeros((frame.max()+round(fade*sr), 2))
        for k in np.unique(steps):
            indices = steps == k
            note = int(keys[k])
            metal, delay = silver(note)
            body = metal[round(delay*sr):round(delay*sr)+round(fade*sr)]
            # Soft mallets. Leave the short percussive edge to the shards.
            t = np.arange(len(body))/sr
            body = body*smooth(t/.031)*smooth((t[-1]-t)/.413)
            body *= (.88 if note > 80 else 1.11)/np.linalg.norm(body)
            for side in range(2):
                hits = strength[indices]*np.sqrt(1+(2*side-1)*pan[indices])
                force = np.bincount(frame[indices], hits, minlength=frame.max()+1)
                z = signal.fftconvolve(force, body)
                part[:len(z), side] += z
        crest = max(fx.level(x) for x in part.T)
        for ch in range(2):
            f.send(at, part[:, ch]*(fx.gain(db)/crest), ch)


def checks(f, q):
    glass(f)
    # A flash travels from the window to the outer walls and the answer
    # comes back. Keep the middle of each pass clear for the actual files.
    a, b = q["checks"]
    for n, side in enumerate((-1, 1)):
        path(f, 74.951+.17*n, 79.871, [71, 74, 78, 81, 83, 86, 90, 93], 22,
             -42.53, (.17, .74*side), 1.17)
        f.gleam(75.116, 5.371, -39.49, (.14, side*.576), [71, 78][n])
        crosswind(f, a+1.052, 1.953, -31.41, (.057, .862*side), 2674)
        crosswind(f, b-1.211, 1.973, -32.23, (.86*side, .093), 3646)
        path(f, a+.231, a+2.197, [76, 78, 83, 86, 90, 95], 17, -39.16, (.19, side*.9))
        path(f, b-2.381, b-.176, [93, 90, 86, 88, 81], 21, -39.96, (side*.93, .174))
    glint(f, a, 83, -30.44, .23, 1.432)
    glint(f, b, 81, -30.82, .23, 1.817, True)
    glint(f, b+.025, 86, -28.34, .23, 1.607)
    pressure(f, b, 33, -27.3, 1.863)
    # The window opens a little further with each change of harmony.
    for j, key in enumerate([83, 86, 90, 95]):
        t = 90.411+j*1.588
        f.gleam(t, 2.17, -37-j*.31, (.037, .284), key)
        path(f, t+.197, t+1.411, [key, 90, 93, 86], 8, -42.7, (-.27, .617), 1.213)


def anthem(f, _):
    # One breath, then the choir. The particles stream across the letters
    # from the P to the period. The rose window fills the whole frame.
    glint(f, 97.91, 81, -30.4, (.231, .015), 1.644, True)
    pressure(f, 97.922, 26, -21.73, 3.041)
    for side in (-1, 1):
        crosswind(f, 98.289, 1.476, -30.71, (.02, side*.847), 6360)
        f.add(97.96, clip("crystal", .43+.026*side, 1380, 9310, .028, 1.49), -31.54,
              (.031, side*.75), .178, 1.463, .34)
    path(f, 98.218, 99.675, [74, 78, 81, 86, 88, 90, 93, 98], 58,
         -38.64, (-.741, .744), 1.217)
    glint(f, 99.642, 86, -27.83, .61, 1.678)
    path(f, 99.74, 102.711, [93, 90, 86, 81, 86, 90], 19, -38.95, (-.626, .611), 1.52)
    f.add(103.938, clip("roll", .913, 123, 1402, .082, 1.846), -32.4, (.21, -.11), .41, .57)
    crosswind(f, 104.868, 1.429, -24.94, (.16, .027), 3824)
    glint(f, 105.334, 81, -32.63, .124, 1.1)


def pluck(f, at, name, key, level, pan, hold):
    bank = music.orch.banks[name]
    base = min(bank, key=lambda n: abs(n-key))
    x, lead = music.orch.source(bank[base][0])
    ratio = 2**((key-base)/12)
    y = x.mean(axis=1)
    t = sec(min(len(y)/sr/ratio, hold))
    z = np.interp(t*sr*ratio, np.arange(len(y)), y)
    f.add(at-lead/(ratio*sr), z, level, pan, .0029, .42*hold, .362)


def causeway(f, q):
    # The rhythm comes from prime spacing. On each hit the two grooves
    # sound together, harp on the left and luminous glass on the right.
    # Start with the four notes from the opening over the Cam.
    theme = [n+12 for _, n, _ in music.melody[:4]]
    pitches = theme + [71, 74, 78, 81]
    assert len(pitches) == len(q["primes"])
    for i, (lamp, key) in enumerate(zip(q["primes"], pitches)):
        at = lamp["t"]
        db = [-.17, -.23, -.79, .08, -.81, -.07, -.58, .89][i]
        pluck(f, at, "harp", key-12, -27.13+db, -.123, 1.69)
        pluck(f, at+.012, "bells", key, -31.78+db, .25, 1.957)
        point(f, at+.019, key+12, -35.34, .219, 1.519)
    # A continuous friction under the two runners keeps the unlit
    # spaces quiet without losing the sense of forward movement.
    t = sec(6.218)
    s = f.air(t, 157, 830) + .232*f.air(t, 1137, 3283)
    f.add(105.38, s*(.71+.15*np.cos(t*5.4)), -38.2, (.06, .13), .382, .63)
    for i, junction in enumerate(q["forks"]):
        a, b, side = [junction[k] for k in ["start", "end", "side"]]
        pan = (.124, side*(.584+.244*(i<2)))
        key = [78, 83, 86, 90, 95, 88][i]
        path(f, a, b, [key, 81, 83, 86, 90], 15, -43.72, pan, 1.049)
        f.gleam(a, b-a, -37.05, pan, key-12)
        # Six landings, two beats apart. Light runs up the glass while
        # the lower harp note spreads out over the water.
        glint(f, b, key, -32.78, pan[1], 1.217)
        pluck(f, b, "harp", key-12, -32.09, .66*pan[1], 1.344)
        f.gleam(b+.034, junction["top"]-b, -39.73, pan[1], key, .17)
        point(f, junction["top"], [86, 90, 95, 93, 93, 97][i], -37.64, .85*pan[1], 1.18)
    # The cross streets open in stereo. The high notes fold inward
    # from the same side as the light which is returning to the bridge.
    for i, deck in enumerate(q["crossings"]):
        for side in (-1, 1):
            f.gleam(deck["start"], deck["end"]-deck["start"], -45.7,
                    (.1, .78*side), [76, 81, 85][i])
    for i, ray in enumerate(q["echoes"]):
        a = ray["start"]
        note = [88, 93, 88, 93, 95, 98, 95, 90, 87, 90, 95, 99][i]
        point(f, a, note, -43.91, (ray["side"]*.68, .03), .78)
    # Ken Ono's words hold for a beat. The twelve replies meet at the foot
    # of the bridge on the first downbeat in E.
    at = q["impact"]
    for side in (-1, 1):
        path(f, 121.49, at-.043, [83, 86, 90, 95, 99, 102], 19, -40.12,
             (side*.738, .007), .868)
        crosswind(f, at-.318, 1.622, -32.64, (.806*side, 0), 1827, 1.341)
    glint(f, at-.009, 83, -29.63, .09, 2.041, True)
    pressure(f, at, 28, -20.41, 3.22)
    for side in (-1, 1):
        crosswind(f, at+.166, 1.122, -27.91, (0, .731*side), 3575)
        path(f, at+.014, at+1.231, [76, 80, 83, 88, 90, 92, 95], 21,
             -37.67, (.09, side*.723), 1.383)


def flight(f, q):
    # Camera rides the slipstream, pushed up by each of the three spans.
    wings(f, q["chase"], True)
    for s in (-1, 1):
        t = sec(12.78)
        air = f.air(t, 59, 420) + .157*f.air(t, 407, 2147)
        wave = .17*np.sin(t*3+s*.7) + .21*np.cos(t*1.42-s*1.37)
        f.add(124.547, air*(.79+wave), -32.36, s*.651, 2.645, 1.817, .166)
    for i, at in enumerate(q["arches"]):
        side = (1 if i != 1 else -1)*.56
        rate = .733+.128*i
        f.gust(at, -23.36, (side, -.85*side), rate, (51, 2648+353*i))
        crosswind(f, at+.045, 1.113/rate, -26.34, (-side, side), 5478)
        # Distant echo under the stone. The filtered water only reaches
        # the camera after the closest part of the sweep.
        x = clip("river", .793+.152*i, 119, 1196, 3.2+.4*i, 4.17+.4*i)
        f.add(at-.143, x, -33.72, (.76*side, -.85*side), .307, .471, .29)
        path(f, at+.017, at+.68, [88, 92, 95], 6, -39.31, (.018, side), .797)
    # Clear the bank of cloud and leave the cold air below. One skiff
    # overtakes on the right before the airship's carved prow answers.
    crosswind(f, 135.09, 2.416, -26.45, (-.214, .54), 1220)
    f.add(134.373, clip("crystal", -.46, 1040, 8237, .069, 1.412), -39.63, (-.448, .59), .37, .91)
    path(f, 135.851, 137.626, [80, 83, 88, 92, 95], 28, -39.67, (-.774, .825), 1.513)
    crosswind(f, 138.989, 1.149, -23.93, (.839, .281), 2419)
    f.add(138.529, clip("current", .991, 101, 1253, .065, 2.213), -31.63, (.712, .21), .528, 1.32)
    # The glow travels up the traces on his coat and out through the
    # raised paw. It takes another third of a second to reach the bow.
    a, b, c, d = (q[k] for k in ["wake", "elbowTime", "send", "cast"])
    f.gleam(a, c-a, -36.94, (-.58, -.356), 76)
    path(f, a, b, [76, 80, 85, 88], 13, -40.51, (-.586, -.421))
    pluck(f, b, "harp", 76, -32.73, -.46, 1.31)
    glint(f, c, 88, -34.65, -.38, .73)
    path(f, c, d, [81, 88, 92, 97], 7, -39.24, (-.41, -.315), .664)
    glint(f, q["cast"], 83, -28.24, -.322, 1.14)
    path(f, q["cast"], q["landing"], [83, 88, 92, 95], 17, -37.88, (-.346, .317), 1.08)
    pressure(f, q["landing"], 35, -26.51, 1.58)
    for key, side, t in zip([78, 83, 88], [-.19, .46, .211], q["rings"]):
        glint(f, t, key, -28.34, side, 1.38)
        point(f, t+.013, key+12, -34.44, (.21, side), 1.383)
    # When the signal reaches the top, a halo opens out in stereo.
    at = q["reply"]
    pressure(f, at, 28, -24.91, 1.68)
    for side, key in ((-1, 80), (1, 83)):
        f.gleam(at, 1.215, -38.21, (.281, .911*side), key, .18)
        path(f, at, at+.84, [key, 88, 92, 95, 100], 16, -40.26,
             (.258, .764*side), .826)
    pluck(f, at+.816, "harp", 83, -35.23, -.47, 1.122)


def effects():
    q = json.loads(events())
    # A fixed seed for each shot. A change at the pub must not change the
    # flight. Track uses two seconds of pre-roll for backward envelopes.
    bus = np.zeros(((duration+2)*sr, 2))
    for i, perform in enumerate((evening, horizon, clocks, waltz, fracture, checks, anthem, causeway, flight)):
        offset = 0 if perform is evening else music.hold
        if perform not in (evening, horizon, clocks):
            offset += music.insert
        perform(fx.Track(bus[offset*sr:], 20261119+i), q)
    numberphile(fx.Track(bus, 20261015), q)
    out = music.o.band(bus[sr*2:], 27, 15800)
    t = np.arange(len(out))/sr
    envelope = 1-smooth((t-15.921)/.076)+smooth((t-edit["post"])/.012)
    out *= (envelope*smooth((duration-.02-t)/.48))[:, None]
    # The supplied Twitter recording is already dry and at the mix rate.
    # Leave it out of the room filter. The short lead clears the blackout
    # and its first chirp precedes the first visible frame of the post.
    chirp = read("tweet")
    start = round((edit["post"]+.028)*sr)
    out[start:start+len(chirp)] += chirp[:, None] * (fx.gain(-26.5)/fx.level(chirp))
    assert np.isfinite(out).all() and np.max(abs(out)) < .92
    return out


def check_mix(x, foley):
    def rms(block):
        return 10*np.log10(max(1.e-14, np.mean(block*block)))

    assert len(x) == len(foley) == duration*sr
    assert np.isfinite(x).all()
    # Exact zeros from the blackout through the arrival of the tweet.
    assert not np.any(x[edit["black"]*sr:edit["post"]*sr])
    assert not np.any(x[-480:])
    marks = list(edit.values())+[duration]
    for a, b in zip(marks, marks[1:]):
        clip = slice(round(sr*a), round(sr*b))
        sfx = rms(foley[clip])
        level = rms(x[clip])
        loss = rms(x[clip].mean(axis=1))-level
        print(f"{a:6g}  mix {level:6.1f}   mono {loss:+.1f}   foley {sfx:6.1f} dB")
        if a == edit["black"]:
            assert level < -135
        elif a in (edit["post"], edit["letter"]):
            assert -71 < level < -38
        else:
            assert loss > -4.5 and sfx > -55 and level > -49
    for at in [34, 71.7, 89.51, 97.91, 123.75, 128.33, 130.92, 132.75, 142.66]:
        at += music.hold
        if at > edit["numberphile"]:
            at += music.insert
        assert rms(foley[round(sr*at):round(sr*(at+.19))]) > -37


def master():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-music", action="store_true")
    parser.add_argument("--preview", action="store_true", help="Leave masters in working/riemann/mix.")
    args = parser.parse_args()
    stems.mkdir(exist_ok=True, parents=True)
    orchestral = stems/"Music.wav"
    if not args.cache_music:
        score = music.perform()
        music.check_performance(score)
        save(orchestral, score)
        del score
    track = music.s.j.decoded(orchestral).astype(float)
    assert len(track) == duration*sr
    sound = effects()
    save(stems/"Foley.wav", sound)
    mix = music.july.master(track, sound)
    check_mix(mix, sound)
    wav, aac = stems/"score.wav", stems/"score.m4a"
    save(wav, mix)
    credit = (music.art/"credit.txt").read_text().strip()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "224k",
                    "-metadata", "comment="+credit, "-movflags", "+faststart", str(aac)], check=True)
    for path in [wav, aac]:
        loud, dynamic, peak = music.o.meter(["-i", str(path)])
        print(path.name, loud, "LUFS", dynamic, "LU LRA", peak, "dBTP")
        assert peak < -1.8 and abs(loud+17.8) < .42
    if not args.preview:
        wav.replace(music.out/wav.name)
        aac.replace(music.s.ROOT/"public/riemann"/aac.name)


if __name__ == "__main__":
    master()
