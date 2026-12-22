# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The canal plays back the falling note. All exciters are water or cloth."""
import numpy as np
from scipy import signal

from acoustics import air, cut, bend
from pulse import band, bus, put, curve, time, sr, unit, fade, hz, hits, save, ramp
from positions import positions, project


def flight(track, wet):
    # When the last wire lets go, the ringing travels over the water
    # with the bead. The wind picks up on the downward curve.
    start = hits["harp"][-1]
    span = hits["plunge"][0] - start
    t = time(span+.18)
    pan, _ = project(positions()["droplet"], t+start)
    wind = cut(181801, 29.5, 32.8, filters=(60, 9800), stereo=True)
    wind = unit(bend(wind, .29*t+.321*t*t))
    body = cut(789889, 1.15, 2.18, filters=(95, 1250))
    body = unit(bend(body, .36*t + .082*t*t))
    breeze = .088*wind + .24*body[:,None]
    put(track, start, breeze*fade(t, 1.52, .26)[:,None], 1., .55*pan)
    for j, pitch in enumerate((90, 88, 86, 81, 76, 74, 69)):
        offset = .134 + .218*j
        point = cut(181801, 12+j, 14+j, filters=(100, 4500))
        ring = resonator(point[:len(t)], hz(pitch), .91)
        halo = ring*ramp(t, offset-.24, offset+.03)*ramp(t, offset+.68, offset+.17)
        halo *= fade(t, .12, .23) * (.079 - .004*j)
        put(track, start, halo, 1., .96*pan)
        put(wet, start, halo, 1., (-1)**j*.53)


def plunge(track):
    start, = hits["plunge"]
    # A close attack, followed by the hollow below and then the collapse
    # of the crown. The second take is much higher up the bank.
    bead = cut(389987, .182, 2.14, 1.37, (.001, .24), (240, 14100))
    body = cut(436792, 0, 1.66, .77, (.001, .21), (41, 9400), True)
    put(track, start, bead, .255, .056)
    body *= (.60+.40*ramp(np.arange(len(body))/sr, 0, .091))[:, None]
    put(track, start, body, .376, .07)
    ring = cut(789889, 2.09, 3.88, .62, (.072, .64), (36, 282))
    put(track, start, ring, .287)
    sprinkle = cut(635918, 7.85, 9.11, 1.18, (.082, .11), (1800, 15300), True)
    put(track, start+.51, sprinkle, .141, -.09)
    drop = cut(451126, .134, .72, .88, (.002, .14), (740, 12000))
    put(track, start+1.21, drop, .08, -.21)


def resonator(wave, tone, life):
    # Re-excite with every ripple. Resonant decay to -60 dB in life seconds.
    b, a = signal.iirpeak(tone, tone * life * np.pi / 6.908, fs=sr)
    return unit(signal.lfilter(b, a, wave))


def streams(track, wet):
    start = hits["plunge"][0] + .52
    stop = hits["breach"][0]
    t = time(stop-start+.25)
    for i, (trace, note) in enumerate(zip(positions()["currents"], (57, 64, 71, 81, 88))):
        # Two waves of bubbles at different depths feed the same five
        # resonators. The light turns towards the middle of the canal.
        pan, metres = project(trace, t+start)
        at = [162.8, 23.4, 45, 112, 151][i]
        wash = cut(349884, at, at+7.44, filters=(79, 5250))
        swim = t * (.843 + .243*i + t*.047) - (metres-metres[0]) / 343
        wash = unit(bend(wash, swim)) * fade(t, .30+.045*i, .45)
        f = hz(note)
        harmonic = resonator(wash, f, .73)
        splash = resonator(wash, 2.0015*f, .59)
        ebb = curve(t, [(0, 0), (.55, .71), (1.41, .45), (2.47, 1), (2.88, 0)])
        wave = (.086*harmonic + .033*splash + .053*wash)*ebb
        put(track, start, wave, 1., pan*1.47)
        put(wet, start, wave, .78, pan)


def surface(track):
    # A big first surge. The exhale starts as the head rises free of
    # the spray. Let the song carry the bottom and the air carry the top.
    start, = hits["breach"]
    body = cut(533985, 6.25, 10.73, .898, (.41, .51), (308, 14500), True)
    t = np.arange(len(body))/sr
    direction, distance = project(positions()["whale"], start-.79+t)
    body *= curve(t, [(0, .45), (.77, .7), (1, 1), (1.85,.79),
                      (2.84, .56), (3.63, .93), (4.12, .49), (5, 0)])[:,None]
    put(track, start-.79, body, .37*np.minimum(1.08, 24/distance), .60*direction)
    rise = cut(635918, 33.79, 38.1, .71, (.6, .59), (56, 13600), True)
    put(track, start-.24, rise, .334, -.079)
    heave = cut(789889, .03, 3.7, .51, (.76, 1.71), (57, 302))
    put(track, start-1.41, heave, .312, -.128)
    for at, begin, speed, x in [(35.74, 39.79, .82, .45), (36.29, 61.42, .96, -.49)]:
        drops = cut(635918, begin, begin+3.43, speed, (.49, .81), (1800, 14900))
        put(track, at, drops, .119, x)


def sweep(track):
    # Use a retarded read head for the falling edge of each flipper.
    # Peak pressure belongs to the near one, not the centre of the screen.
    for i, trace in enumerate(positions()["fins"]):
        x = np.array(trace)
        contact = x[x[:,2].argmin(),0]
        start = contact-1.46
        wind = cut(449990, 0, 2.67, filters=(34, 5600), stereo=True)
        rain = cut(635918, 36.01, 40.86, filters=(920, 14250))
        t = time(3.46)
        pan, dist = project(trace, start+t)
        velocity = t - (dist-dist[0])/343
        pressure = fade(t, .61, .97)*(np.min(dist)/dist)**1.04
        close = bend(wind, velocity*(.647+.049*(1-i)))
        # Keep the low pressure wave intact when a phone folds to mono.
        centre = close.mean(axis=1, keepdims=True)
        close = unit(centre + .67*band(close-centre, 168, 8100, 2))
        spray = unit(bend(rain, velocity*.89))
        put(track, start, close, (.187+.269*i)*pressure, .83*pan)
        put(track, start, spray, .097*pressure, .94*pan)
    # Water continues to stream from both edges of the fin as the camera
    # pulls back. Let the close-up dissolve into the distant waterfalls.
    at = 39.54
    trail = cut(635918, 41.2, 51.55, 1.08, (.29, 1.83), (1670, 13200), True)
    t = np.arange(len(trail))/sr
    pan, _ = project(positions()["whale"], at+t)
    stream = curve(t, [(0,.061), (.72,.137), (2.8,.08), (5.4,.058), (9.5,.028)])
    put(track, at, trail, stream, .57*pan)


def performance():
    spray, shine, echoes = bus(), bus(), bus()
    flight(spray, echoes)
    plunge(spray)
    streams(shine, echoes)
    surface(spray)
    sweep(spray)
    return spray + shine + .32*air(spray, "river") + .60*air(echoes, "heights")


if __name__ == "__main__":
    save("River", performance())
