# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Rescore the actual 24 Hz intermittent mechanism to the measured film feed."""
import numpy as np
from scipy.interpolate import PchipInterpolator

from acoustics import air, cut, bend
from pulse import time, sr, bus, frames, hits, duration, beat, fade, ramp, put, save
from positions import positions

rack = hits["film"][0]


def sprockets(t, loop=False):
    mark, holes = np.array(positions()["loop" if loop else "stock"]).T
    return PchipInterpolator(mark, holes)(t)


def performance(loop=False):
    # Keep a bar of wild sound for the microfilm scan beyond the edit.
    track = bus(duration + 1.6)
    release = cut(412145, .233, .495, 1, (.004, .065), (111, 10100))
    put(track, rack+.056, release, .295, .045)
    t = time(len(track)/sr - rack)
    feed = sprockets(t+rack, loop)
    # The original motor is steady at 24 pulls/sec after 0.64 seconds.
    # Its loudest stroke in each cycle is 14 ms past this mark.
    source = cut(412145, .642, 4.76, filters=(83, 12800), stereo=True)
    motor = bend(source, .014+feed/24)
    # Share a gain reference. The faster exit contains a louder stroke
    # after the edit which the stopped projector never reaches.
    reference = bend(source, .014+sprockets(t+rack)/24) if loop else motor
    motor /= np.max(np.abs(reference))
    drive = fade(t, .342, .227)*(.59+.41*ramp(t, .201, .40))
    if loop:
        # The governor unloads the motor on the last eight holes. Match
        # the photographed stop to the real machine's last engagement.
        stop = duration+2*beat
        drive *= ramp(t+rack,stop-.079,stop-.618)
        release = cut(412145,95.455,95.86,1.079,(.003,.052),(124,11300))
        put(track,stop-(95.76-95.455)/1.079,release,.274,-.045)
    put(track, rack, motor, .241*drive)
    # Tension at the frame lines. Each line crosses the centre of the
    # open gate as the next note starts. Do not pulse on every tooth.
    for i, at in enumerate(hits["film"][1:]):
        pos = [.370,.494,.322,.251,.396][i]
        strike = cut(412145, pos-.008, pos+.049, 1.127-.051*i, (.003,.031), (146, 4820))
        put(track, at-.005, strike, .119, .037)
    return track + .236*air(track,"studio")


if __name__ == "__main__":
    machine = performance()
    save("Projector", machine[:frames(duration)])
    save("Projector-handle", machine[frames(duration):])
