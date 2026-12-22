# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The lamp calls the train to life. Cut the rail joints to the wheelbase."""
import numpy as np

from acoustics import air, cut, bend
from pulse import bus, put, curve, time, sr, unit, fade, hz, beat, hits, save
from positions import positions, project


def move(track, start, sample, volume, space=.65):
    t = start + np.arange(len(sample))/sr
    pan, metres = project(positions()["train"], t)
    weight = curve(t, [(12.2, 0), (13.46, .17), (14.55, .76), (15.8, 1), (22.6, 1),
                       (26.4, .79), (28.45, .95), (29.6, .73), (30.28, .49), (31.9, 0)])
    weight *= np.minimum(1.16, (13 / metres)**.69)
    put(track, start, sample, volume*weight, space*pan)


def run(track):
    # The sound of crossing the truss, much wider and lower than the
    # pressure from each cylinder. Let the camera pass the train twice.
    t = time(19.5)
    _, metres = project(positions()["train"], t + 12.5)
    src = cut(517390, 3.48, 24.87, filters=(62, 6800), stereo=True)
    arrival = t - (metres-metres[0])/343
    rail = unit(bend(src, arrival*.91))
    move(track, 12.5, rail*fade(t, 1.08, 1.11)[:, None], .168, .48)
    far = cut(69005, 2.51, 19.62, .768, (.57, 1.05), (39, 212), True)
    move(track, 12.6, far, .18, .24)

    # Each wheel pair crosses the same bolted joint. With the first bar
    # on beat one, the joints are 6.4 m apart. Leave the rear bogie light.
    strikes = [9.110, 9.260, 9.410, 9.600, 9.710, 9.845, 10.295, 10.41,
               10.565, 10.705, 10.855, 10.99, 11.14, 11.385, 11.51]
    areas = [cut(69005, x-.035, x+.068, .79 + .022*(i%6), (.009, .032), (152, 3920))
             for i, x in enumerate(strikes)]
    for i in range(-7, 40):
        seam = hits["train"][0] + i*beat
        for j, (at, g) in enumerate(zip(positions()["axles"], [.52, .62, 1, .67, .79, .45, .53])):
            chunk = areas[(7*i + 3*j) % len(areas)]
            move(track, seam + at - .039, chunk, .069*g, .53)
    # In the source one exhaust beat lasts nearly twice as long as the
    # entire turn of the model's driving wheel. Keep the broader breath.
    period = positions()["wheel"]
    exhaust = [cut(125211, s-.082, s+.31, 1.38, (.046, .117), (103, 6051))
               for s in [50.615, 51.20, 51.835, 52.415, 53.005]]
    for i in range(-10, 54):
        at = hits["train"][0] + period*i
        # Rise out of the whistle for two bars. Make space as the keys
        # double up, then let the harp take the lead on the bridge.
        pressure = np.interp(at, [12,15,16,17,18.8,20.4,22.25,23.73,26.5,27.4,28.6,30,32],
                             [.4,.82,.83,1,1,.9,.87,.47,.32,.39,.44,.22,0])
        move(track, at - .058, exhaust[i % len(exhaust)], .056 + .061*pressure)


def whistle(track):
    # The lamp unlocks a B and an F♯ on the steam whistle. Leave its
    # upward inflection intact as the pitch rises into the first bar.
    for note, volume, offset in [(66, .177, 0), (59, .128, .037)]:
        speed = hz(note)/409
        signal = cut(71778, .39, .39+1.68*speed, speed, (.061, .699), (202, 10600))
        move(track, 15.8 + offset, signal, volume, .45)
    # A little steam rushes backwards in the wake of the rising keys.
    puff = cut(125211, 46.506, 47.215, .839, (.045, .24), (755, 11900))
    move(track, positions()["valve"], puff, .134)


def performance():
    ride = bus()
    run(ride)
    whistle(ride)
    return ride + .197*air(ride, "square")


if __name__ == "__main__":
    save("Rail", performance())
