# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Light passing through water, from a pencil-sized world to the stars."""
import numpy as np
from acoustics import air, cut, bend
from pulse import bus, unit, sr, put, hits, pitches, time, curve, fade, ramp, hz, save
from tide import resonator
from positions import project, positions, stationary
from room import rim
from players import strike


def threshold(track, room, returning=False):
    # Wind in two scales. At entry it fans out from the centre of the
    # glass. In the return the room closes around a single high note.
    at = hits["song"][-1] if returning else hits["reply"][-1]
    span = 2.64 if returning else 2.0
    t = time(span+.62)
    wind = cut(181801, 37 if returning else 9, 44 if returning else 15, filters=(80, 7700), stereo=True)
    if returning:
        u = 1.53*t-.188*t*t
        breath = curve(t, [(0,0),(.87,.52),(1.18,1),(1.89,.4),(2.56,0)])
        pos = .18-.13*t
    else:
        u = .26*t+.46*t*t
        breath = curve(t, [(0,0),(.967,.23),(1.424,.61),(1.81,1),(2.22,.28),(2.58,0)])
        pos = np.sin(1.67*t-1.6)*.23
    cloth = unit(bend(wind,u))
    roll = cut(789889, .31, 3.5, filters=(131,800))
    deep = unit(bend(roll, .33*u+.114*t))
    weight = .72 if returning else 1.
    put(track, at, cloth, .133*weight*breath, pos)
    put(track, at, deep, .176*weight*breath, -pos*.31)
    # Instead of a second impact, draw resonance from the air in front
    # of the lens. The upper octave opens as the city comes into view.
    chord = [74, 81, 86] if returning else [74, 81, 86, 90, 93, 98]
    for j, note in enumerate(chord):
        base = cloth.mean(axis=1)
        wave = resonator(base, hz(note), 1.04)
        end = at + .53 + .113*j if returning else at + 1.69 + .087*j
        halo = ramp(t+at, end-1.074, end)*ramp(t+at, end+.754, end+.04)
        source = wave*halo*fade(t, .19, .49)*weight
        x = (-1)**j*(.12+.125*j)*ramp(t, .02, span)
        put(room, at, source, .106, x)
        put(track, at, source, .048, x)


def castle(track, room):
    # The first grains of roof appear well before the five pinnacles
    # light. Make the sound of forming stone out of their own tails.
    mics = positions()["towers"]
    for j, (at, note) in enumerate(zip(hits["crown"], pitches["crown"])):
        glass = rim(j, note, 2.45)
        steel = strike("glock", note+12, .28, .315, -.82+.46*j)
        timbre = strike("harp", note, .71, .34, -.9+j*.37)
        timbre[:len(steel)] += .38*steel
        n = min(len(glass),len(timbre))
        timbre[:n] += .57*glass[:n]
        stroke = unit(timbre)
        # The second spire finishes only an eighth before its neighbour.
        # Dampen the E as the F sharp sounds.
        if j == 1:
            stroke *= .18+.82*ramp(np.arange(len(stroke))/sr, .254, .119)
        width = 1.89
        stationary(track, mics[j], at, stroke, [.32, .25, .26, .31, .38][j], width)
        stationary(room, mics[j], at, stroke, .152, width)
        span = [.935, .83, .716, .94, .63][j]
        t = time(span)
        fragment = bend(stroke, .61*(span-t)+.028)
        x = mics[j][0][1]
        grain = cut(181801, 20+j*3, 21+j*3, .94, (.124, .219), (1270, 8800))
        grains = .18*grain[:len(t)] + fragment
        swell = unit(grains*fade(t, .39, .04)*ramp(t,-.1,span))
        put(track, at-span, swell, .059, 2*x)
        put(room, at-span, swell, .072, 2*x)


def shoot(track, room):
    for j, (at, trace, note) in enumerate(zip(hits["song"],positions()["stars"],pitches["song"])):
        # Spark at the top of the tower, then a trail of ice that follows
        # the star out over the city. Vary both speed and size of the grain.
        span = trace[-1][0]-at
        t = time(span+.144)
        pan, distance = project(trace, t+at)
        onset = strike("harp", note+12, .194, .17, j-.93)
        frost = cut(181801, 6+7*j, 10+7*j, filters=(1074, 17200))
        dust = unit(bend(frost, 1.126*t-.141*t*t + .012*j*t))
        sun = cut(635918, 81+4*j, 84+4*j, filters=(1105, 9090))
        vapour = unit(bend(sun, .37*t+.26*t*t))
        pressure = fade(t, .167, .54) * (distance[0]/distance)**1.08
        atmo = (.132*dust+.069*vapour)*pressure
        for k, strength in [(0, .094),(12, .051),(19,.037)]:
            wave = resonator(dust, hz(note+12+k), .8-.015*k)
            atmo += strength*wave*pressure
        launch = .18*onset*fade(np.arange(len(onset))/sr, .005, .209)
        atmo[:len(launch)] += launch
        put(track, at, atmo, 1., 1.42*pan)
        put(room, at, atmo, .55, 1.47*pan)
        for i in range(9):
            # Tiny irregular glints live in the trail behind the head.
            moment = .093*i+.012*np.sin(i*14+j)
            offset = .032 + .031*j
            key = int(note+24+[0,7,12][i%3])
            ring = strike("harp", key, .086, .092, .71*np.sin(5*i+2*j))
            ring *= fade(np.arange(len(ring))/sr, .041, .102)
            x = np.interp(moment,t,pan)
            put(room, at+offset+moment, ring, .036*(1.-.084*i), x*1.25)


def performance():
    direct, high = bus(), bus()
    threshold(direct, high)
    castle(direct, high)
    shoot(direct, high)
    threshold(direct, high, True)
    return direct + .16*air(direct,"stage") + .64*air(high,"heights")


if __name__ == "__main__":
    save("Lights", performance())
