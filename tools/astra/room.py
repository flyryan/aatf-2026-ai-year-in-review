# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Two close microphone passages. Skunky asks, then the water answers."""
import numpy as np
from acoustics import cut, bend, air
from pulse import hits, pitches, bus, put, hz, sr, save, time, unit, band, ramp, fade

# First sample of pressure on the desktop. The same table starts the
# projector. Keep three further strikes for the wood in the rim contact.
desk = [1.66442, 3.83598, 5.19492, 7.56608, 2.91648, 4.90469, 8.21121]
# Starts and measured ringing frequencies of five separate strokes on glass.
strokes = [(.2789, 711), (11.49635, 710), (4.84092, 713), (21.34229, 708), (17.13644, 699)]


def pencil(i, speed=1, top=9000):
    at = desk[i % len(desk)]
    return cut(596550, at - .001, at + .162, speed, (.0006, .036), (108, top))


def rim(i, note, body=.84):
    at, pitch = strokes[i % len(strokes)]
    # The pencil is softer than a metal striker. Leave the attack small
    # and let the glass carry the pitch after the wood has bounced away.
    speed = hz(note) / pitch
    x = cut(179354, at - .0011, at + .78, speed, (.0005, .093), (200, 9450))
    t = np.arange(len(x)) / sr
    ring = band(x, hz(note)*.73, hz(note)*1.35, 2)
    x = x * (.57 + .43 * ramp(t, .002, .052))
    return unit(x + body * ramp(t, .003, .024) * ring)


def reply(i, note):
    # A small cavity popping on the water, a bead touching the glass and
    # a brief resonant pitch rising to the played note.
    x = cut(197871, .772, 1.318, 1, (.001, .113), (400, 10540))
    gr = hz(note) / 965
    t = time(.496 / gr)
    wet = unit(bend(x, gr * (t - .0036 * (1 - np.exp(-t/.024)))))
    wet *= fade(t, .001, .128)
    micro = [.3815, 1.389, 1.602, .3815, 1.389][i]
    spray = cut(197871, micro, micro+.14, .86+.08*i, (.0006, .051), (1800, 16000))
    pop = cut(166321, .31, .576, .93*hz(note)/536, (.0008, .058), (147, 9300))
    resonant = rim(4 if i in (0, 3, 4) else 0, note, 1.53)
    r = np.arange(len(resonant))/sr
    resonant = unit(resonant*ramp(r, .001, .061)) * np.exp(-r/1.42)
    a = np.zeros(max(map(len, (wet, spray, pop, resonant))))
    for shape, gain in ((wet, .57), (spray, .125), (pop, .73), (resonant, .50)):
        a[:len(shape)] += gain*shape
    return unit(a)


def damp(x, i):
    # Light pressure damps the lip between strokes. In the quick turn
    # through E in particular, the first D must leave room for the F♯.
    t = np.arange(len(x)) / sr
    gap = np.diff(hits["glass"])[i] if i < 4 else .93
    shut = ramp(t, gap+.046, gap*.46)
    return x * shut * np.exp(-t / (.72 if i<4 else 1.17))


def performance():
    dry, magic = bus(), bus()
    for j, at in enumerate(hits["desk"]):
        put(dry, at, pencil(j, [1, .98, 1.05][j]), [.395, .293, .354][j], .085)
    put(dry, hits["film"][0], pencil(3, .94), .425, .02)
    for j, at in enumerate(hits["glass"]):
        note = pitches["reply"][j]
        light = [.34, .34, .40, .38, .29][j]
        put(dry, at, pencil(4+j, 1.12, 5130), .33*light, -.045)
        chime = damp(rim(j, note, 1.99 if j == 2 else .84), j)
        put(dry, at, chime, light, -.06)
        put(magic, at, chime, light*(.17 + j*.069), .04)
    for name in ("reply", "return"):
        home = name == "return"
        for i, (at, note) in enumerate(zip(hits[name], pitches[name])):
            pan = (-.29 if home else -.22)+i*.041
            volume = [.385, .32, .36, .43, .45][i] * (.92 if home else 1)
            bead = damp(reply(i, note), i)
            put(dry, at, bead, volume, pan)
            put(magic, at, bead, .55*volume, pan)
            if i < 4:
                # Each jet splashes back at the end of its own arc.
                # There is no impact at the top of the jump.
                down = at + .46 + .052*i
                hit = [3.125, 2.039, 4.105, 4.937][i]
                drop = cut(156907, hit, hit+.194, 1.26+.04*i, (.001, .066), (230, 12500))
                put(dry, down, drop, [.029, .049, .042, .065][i], pan)
            elif home:
                # Follow the last water bead to the nose. Bend the tail of
                # the glass note without moving its attack.
                src = rim(3, note)
                t = time(.397)
                flick = unit(bend(src, .019 + .79*t+.09*t*t+.034*(np.cos(9*t)-1)))
                put(dry, at, flick * fade(t, .064, .14), .034, np.linspace(pan, .26, len(t)))
    plip = cut(156907, .157, .45, 1.05, (.0009,.077), (120, 12700))
    sparks = cut(451126, .154, .491, 1.246, (.003,.131), (1050, 13300))
    put(dry, hits["nose"][0], plip, .36, .215)
    put(dry, hits["nose"][0], sparks, .144, .21)
    put(magic, hits["nose"][0], sparks, .058, .25)
    return dry + .23*air(dry, "studio") + .67*air(magic, "stage")


if __name__ == "__main__":
    save("Pencil", performance())
