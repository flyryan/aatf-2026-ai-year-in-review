# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Perform the standalone September feature using the July recording library."""
import argparse
from functools import partial
from pathlib import Path
import runpy
import subprocess
from types import SimpleNamespace

import numpy as np
from scipy import signal

july = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("july-mix.py"))))
orch, fx = july.orchestra, july.foley
s, pl, sr = orch.s, orch.pl, orch.sr
o, rate, duration = s.o, 144, 60
raw = ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"]
out = s.ROOT / "working/september"
stem = out / "mix"
beat = 60 / rate
play = partial(orch.voice, beat=beat, clock=lambda t: t * beat)
bars, tune = orch.read_sheet(s.ROOT / "art/september/Navier-Stokes.abc", rate, 36)
assert len(bars) * 4 * beat == duration
positions = [0, 2.86, 5, 7.3, 10.4, 11.85, 16.67, 21.67, 25, 28.6, 30, 32.85, 34.7,
             37.98, 38.34, 41, 44.85, 46.45, 47.3, 49.3, 52.2, 53.7, 56.9, 58.33, 60]
energy = [.53, .46, .39, .38, .55, .62, .8, .76, .91, .85, .43, .36, .58,
          .94, 1.1, 1., .9, .52, .58, .71, .85, .89, .99, 1.02, .95]


def pressure(t):
    return float(np.interp(t * beat, positions, energy))


def melody():
    # Alternate a close, felted attack with a bowed answer. Keep the
    # contour of the five-note phrase even when it changes register.
    for t, n, d in tune:
        j = t // 4
        swell = pressure(t)
        close = j < 5 or 17 <= j < 20 or 28 <= j < 30
        gain = -25.2 + 3.25 * swell + (0.83 if t % 4 == 0 else -0.36)
        key = n - 12 if n > 81 else n
        play("piano-soft" if close else "piano", t, key, gain + (0.53 if close else -2.35),
             d + .37, tail=.51, room=.68)
        if j < 16 or j >= 28:
            play("harp", t + .016, key, gain - 3.94, d + .57, room=.75)
        if d >= .74:
            register = max(50, n - 12 if n >= 67 else n)
            if n > 80:
                register -= 12
            play("cellos-soft" if close else "violas", t - .04, register, gain - 4.29,
                 d * .99, tail=.25, room=.73, shape=2.7)
            if j >= 5 and not close:
                play("violins", t - .03, n if n < 84 else n - 12, gain - 3.15,
                     d, tail=.24, room=.78, shape=2.2)
        if d > 1.18:
            if not close or j < 2:
                play("flute", t + .022, n + 12 if n < 68 else n,
                     gain - 7.82, .96 * d, tail=.33, room=.78, shape=2.37)
            if (j in (6, 7, 10, 13, 15, 20, 21) or 22 <= j < 27 or j >= 30):
                horn = n
                while horn > 65:
                    horn -= 12
                play("horn", t - .037, horn, gain - (5.33 if j >= 20 else 7.54),
                     d * .99, room=.88, shape=2.7)
                if j in (10, 22, 23, 25, 31, 33, 35):
                    pl.play_note("trumpet", t * beat, min(n, 74) if n < 75 else n - 12,
                                 gain - 11.7, d * beat * .99, room=.88)
    # Change bow under the long high D just before the text comes back.
    play("violins-soft", 91.83, 86, -31.1, 3.4, attack=.22, tail=.4, room=.82, shape=4.2)
    play("violins-soft", 94.79, 86, -30.96, 3.1, attack=.28, tail=.37, room=.83, shape=-2.8)
    # The cellos start with July's five notes at half speed under the high D.
    for t, n, d in [(84, 50, 3), (87, 52, 1), (88, 54, 3), (91, 57, 1), (92, 62, 7.4)]:
        play("cellos-soft", t + .011, n, -27.51, d, .46, room=.84, shape=2.54)


def foundation():
    # Let the strings overhang the bass changes. Drop the upper register
    # while we pass through the surface and bring it back in the gallery.
    for j, name in enumerate(bars):
        t = 4*j
        bass, low, fifth, root, a, b, high = orch.names[name]
        p = pressure(t)
        slope = 1.24 + 8 * (pressure(t+4) - p)
        db = -34.16 + 5.71 * p
        play("contrabass-soft" if p < .66 else "contrabass", t - .075, bass,
             db + 1.69, 4.02, tail=.48, attack=.19, shape=slope)
        play("piano-soft", t, bass, db + .6, 3.67, room=.46)
        play("cellos-soft", t + .027, fifth, db - .24, 4.05,
             attack=.18, tail=.49, room=.58, shape=slope)
        play("violas-soft", t - .04, root, db - 1.24, 4.12, attack=.23, tail=.51, shape=slope)
        if j not in (2, 3, 4, 17, 18):
            play("violins-soft", t + .057, b, db - 2.76, 4, attack=.19, tail=.41, shape=slope)
        if p >= .69:
            play("cellos", t - .077, low, db - 1.71, 3.95, tail=.55, room=.64, shape=slope)
            play("violins-soft", t + .036, high + 12, db - 5.51, 4, attack=.3, room=.78, shape=slope)
        if 20 <= j <= 26 or 31 <= j <= 35:
            play("horn", t + .03, root - 12 if root > 61 else root, db - 3.17,
                 3.88, tail=.62, attack=.24, room=.89, shape=3.19)
            play("violas", t + .06, a, db - 2.58, 3.94, tail=.58, attack=.29, room=.73, shape=3.09)


def current():
    # A continuous 3+3+2 figure in the low strings. Stagger the answering
    # desks so it grows into sixteenths without accelerating the beat.
    for j, name in enumerate(bars):
        bass, low, fifth, root, a, b, high = orch.names[name]
        phrase = (root, fifth, a, b, fifth, a, high, b)
        response = (low, fifth-12, low, root-12, low, fifth-12, root-12, fifth-12)
        for k, n in enumerate(phrase):
            t = j * 4 + k * .5
            if j == 35 and k > 1:
                break
            p = pressure(t)
            accent = k in (0, 3, 6)
            g = -32.4 + p * 6.7 + (.73, -1.81, -1.3, .37, -1.52, -1.2, .23, -1.7)[k]
            play("short-cellos", t - .011, response[k], g, .36, .086, room=.39)
            if 2 <= j <= 4 or 17 <= j < 20:
                play("piano-soft", t + .017, n - 12, g - 2.17, .81, room=.52)
            else:
                play("harp", t + .004, n, g - 1.12, .81, tail=.31, room=.52)
            if p > .54 or accent:
                play("short-violas", t + .017, n, g - 2.45, .38, .11, room=.39)
            if p > .7 and (k % 2 == 1 or accent):
                play("short-violins", t, min(83, n + 12), g - 4.42, .36, .11, room=.56)
            if (j in (9, 10, 14, 15, 16) or 21 <= j <= 26 or 30 <= j <= 34):
                echo = phrase[(k + 3) % 8] + 12
                play("short-violins" if k % 2 else "harp", t + .249, echo, g - 6.3,
                     .215, .12, room=.58, pan=.34 if k % 2 else .41)
    for final, pattern in [(40, (50, 54, 57, 62, 64, 66, 69, 74)),
                           (92, (50, 57, 62, 64, 66, 69, 74, 76, 78, 81)),
                           (128, (50, 57, 62, 64, 66, 69, 74))]:
        for i, n in enumerate(pattern):
            u = i / len(pattern)
            play("harp", final - 1.72 * (1 - u)**1.39, n, -33.19 + 4.49*u,
                 1.8, .63, room=.91, pan=-.24+.57*u)


def percussion():
    # Hide no ticks in the music. The beat is skin, resonant kettles
    # and short bows, with a single roll under each large change in scale.
    for j, name in enumerate(bars):
        t = j * 4
        bass, low, fifth, *_ = orch.names[name]
        db = -29.26 + 6.48 * pressure(t)
        if j in (6, 10, 14, 20, 23, 28, 32, 35):
            velocity = "mf" if j == 23 else "mp"
            pl.play(orch.recordings / "Percussion" / f"cymbal-crash1_{velocity}_rr1.wav",
                    t * beat, db - 11.9, -.24, 1.02, 2.21, -1.24, .008, .82)
        quiet = j in (2, 3, 17, 18, 19, 28)
        for k, offset in [(0, 0), (2, -2.54), (3.5, -6.62)]:
            if k and (quiet or j == 35 or (k == 3.5 and j % 2 == 0)):
                continue
            when = (t + k) * beat
            v = 4 if quiet else 6
            pl.drum(f"BDrumNewhit_v{v}_rr{1+(j+int(k>0))%2}_Sum",
                    when, db + offset, .032, .45, .6, -2.71, .51)
            if not quiet:
                pl.kettles(when, fifth if k else bass, db + offset - 4.25, k != 0)
        if not quiet and j != 35:
            for k in (0, 3, 6):
                pl.drum(f"BDrumNewhit_v3_rr{1+(j+k)%2}_Sum", (t+k*.5)*beat+.006,
                        db-6.22-k*.26, -.15, .09, .21, 3.12, .27)
        if j in (5, 9, 13, 16, 21, 25, 31, 34):
            for k in range(4):
                pl.kettles((t+2+k*.5)*beat, fifth if k % 2 else low, db-12.5+1.84*k, True)
    # Long lead into the D. No drum machine backbeat.
    for k in range(9):
        pl.kettles((89.75+k*.25)*beat, 45, -38.8+1.21*k, True)


def music():
    mix = s.a.perform(-2, duration, [(909, melody), (910, foundation), (911, current), (912, percussion)],
                      positions, np.interp(energy, [.34, 1.1], [.78, 1.22]))[sr*2:]
    mid = mix.mean(axis=1)
    side = mix[:, 0] - mid
    sub = signal.sosfiltfilt(signal.butter(2, 177, fs=sr, output="sos"), side)
    side = .957 * (side - .89 * sub)
    mix[:, 0], mix[:, 1] = mid + side, mid - side
    mix[:sr//24] *= fx.ease(np.arange(sr//24)/(sr//24))[:, None]
    lu, _, peak = o.meter(raw, mix.astype("<f4").tobytes())
    print("Orchestra before master", lu, "LUFS", peak, "dBTP")
    return mix * s.amp(-18.7-lu)


def water(f, start, length, db, side, seed):
    # Overlapping decays from small resonant air pockets. Give the largest
    # ones a brief upward pitch bend as they leave the surface.
    rng = np.random.default_rng(seed)
    t = fx.seconds(length)
    cloud = np.zeros_like(t)
    for _ in range(int(length * 62)):
        i = rng.integers(0, len(t))
        radius = rng.uniform(1.4, 11.5)
        freq = 3260 / radius
        q = t[:min(len(t) - i, round((.073 + .014 * radius) * sr))]
        phase = fx.tau * freq * (q + .067 * (q - .018 * (1 - np.exp(-q/.018))))
        pulse = np.sin(phase) * np.exp(-q * (24 + freq * .031)) * fx.ease(q / .002)
        cloud[i:i+len(q)] += pulse * rng.uniform(.024, 1) * radius**.24
    f.add(start, cloud, db, side, .19, .53, .23)
    f.add(start, f.air(t, 55, 542), db - 2.2, side, .68, .79)


def effects():
    f = fx.Track(np.zeros((sr * (duration + 2), 2)), 98261)
    # A single light reflected in the glass, then the small impact
    # at the meniscus, then the camera itself changes medium.
    f.gleam(.33, 2.55, -36.1, (-.212, -.13), 81, -7)
    f.ring(2.864, 86, -26.2, -.14, 1.82)
    f.ring(2.883, 74, -31, -.17, 1.42)
    drop = fx.seconds(.39)
    f.add(2.867, np.sin(fx.tau*(590*drop+1260*drop**2))*np.exp(-drop*16),
          -28.7, -.17, .0018, .097, .28)
    f.gust(4.54, -24.8, (-.18, .14), .73, (65, 1870))
    f.thump(4.6, 73.42, -28.36, .11, .18)
    water(f, 4.3, 5.72, -31.21, (.18, -.32), 212)
    water(f, 4.43, 3.67, -33.3, (-.47, .44), 671)
    f.gleam(6.71, 3.13, -33.26, (.43, .21), 71, 3)
    f.ring(9.77, 81, -32.2, (.47, .19), 1.57, True)
    f.gust(9.97, -26.94, (.55, -.36), .83, (154, 4600))
    # The glass wings beat at the angular rate used by emissary.ts.
    for i in range(2):
        t = fx.seconds(5.33)
        q = 9.04 + t
        phase = fx.tau*4.27*q + .78*np.sin(q*5.12)
        flutter = (.5 + .5*np.sin(phase))**3.5 + .32*(.5 - .5*np.sin(phase))**3.8
        air = f.air(t, 670, 4810) + 1.31*f.air(t, 122, 547)
        f.add(9.04+.61*i, air*flutter*np.exp(-.33*t), -31.7-1.8*i,
              (.7, -.11), .86, 1.41, .18)
    for i, at in enumerate([11.82, 12.25, 12.71, 13.42, 14.14, 14.95, 15.67, 16.44]):
        f.ring(at, (74, 76, 78, 81, 83, 86, 90, 86)[i], -34.3 + i*.58,
               -.1 + .58*np.sin(i*1.42), 1.17)
    f.gleam(11.63, 4.91, -33.5, (.38, -.39), 66, 8)
    f.gust(16.53, -26.38, (.49, -.49), .55, (70, 4400))
    # Light crosses the reading room in both directions. Let the air
    # move between speakers as our line of sight swings past the roof.
    for i in range(24):
        m = i / 24
        at = 15.4 + 10.29 * m + f.rng.uniform(-.22,.22)
        side = (.62 if i % 2 else -.65)*f.rng.uniform(.58, 1)
        f.gust(at, -36.6 + 4.33*m + f.rng.uniform(-1.9,1.74),
               (side, -side), f.rng.uniform(.97, 2.19), (330, 6100))
    for at, key, side in [(17.47, 78, .39), (19.56, 81, -.22), (21.89, 83, .29),
                          (24.21, 81, .24), (24.4, 86, .32)]:
        f.ring(at, key, -30.2, side, 1.17)
    f.gust(24.76, -26, (-.32, .39), .41, (90, 2060))
    water(f, 25.91, 5.91, -33.94, (-.49, .34), 852)
    f.gust(28.95, -23.28, (.45, -.48), .36, (59, 2240))
    f.thump(29.04, 77, -25.47, .12, .29)
    f.gust(31.07, -28.21, (.13, -.28), .71, (220, 4620))
    f.gleam(30.85, 2.84, -35.27, .12, 62, 0)
    # A quiet eddy at the surface. The whorl grows from two opposed
    # swells, then widens to stereo as the camera moves into the center.
    f.ring(33.675, 83, -26.5, .225, 1.79)
    f.ring(33.721, 76, -29.1, .198, 2.44)
    f.gust(35.25, -27.4, (.28, -.28), .32, (82, 3400))
    f.gleam(33.61, 5.07, -31.44, (.24, -.29), 71, 10)
    for i in (0, 1):
        t = fx.seconds(12.66)
        speed = np.clip((t - 7.12) / 5.44, 0, 1)
        phase = fx.tau*(.32*t+.021*t**2+1.71*speed**3) + np.pi*i
        swell = .14 + .86 * (.5 + .5*np.cos(phase))**2.21
        air = f.air(t, 123, 975) + .34*f.air(t, 1170, 4700)
        f.add(33.77, air*swell*(.74+.33*speed), -32.3, -.46 if i else .46, 1.83, .21, .32)
    f.gust(38.29, -26.74, (-.44, .55), .41, (90, 4600))
    f.ring(38.324, 86, -28.18, (-.21, .33), 2.71)
    f.ring(38.391, 81, -31.64, (.32, -.25), 2.22)
    f.gleam(40.24, 5.94, -33.11, (.25, .08), 74, 7)
    f.ring(46.391, 86, -29.81, (-.32, .21), 1.434, True)
    f.gust(46.36, -23.88, (.049, .14), .66, (118, 5800))
    f.thump(46.55, 73.42, -23.12, .12, .23)
    f.ring(46.582, 86, -25.82, .23, 2.47)
    # The same chime runs out along imports and back in verification order.
    for at, key, side in [(47.12,74,-.02),(47.69,76,.17),(48.27,79,.4),
                          (48.94,83,.56),(49.52,86,.49),(50.24,83,.23),
                          (51.31,81,.12),(52.13,86,.24),(52.26,93,.34)]:
        f.ring(at, key, -34.05 if at < 52 else -26.97, side, 1.54 if at > 52 else .76)
    f.gust(48.32, -29.23, (.42, -.23), .74)
    f.gleam(49.31, 2.89, -31.9, (-.32, .31), 71, 10)
    # Overlapping clusters of real pages, followed by the weight of
    # the cover settling. Let the string line carry the final seconds.
    for i in range(13):
        u = i / 12
        f.add(52.48 + 2.14*u, fx.sample("sheet", 1.9-.83*u, .09, .87),
              -33.62 + 3.1*u, (.48, .067), .019, .101, .16)
    f.gust(55.18, -29.63, (.14, .44), .78, (269, 3680))
    f.add(55.12, fx.sample("sheet", .69, .21, .96), -29.88, .21, .086, .22)
    f.thump(55.334, 112, -26.77, .18, .121)
    f.gleam(55.51, 3.69, -37.4, .19, 69, 5)
    return f.bus[sr*2:]


def verify(x, foley):
    def power(a):
        return 10*np.log10(max(np.mean(a*a), 1.e-14))

    marks = [0, 3.31, 5.1, 10.5, 15.34, 21.77, 26.89, 30, 33.41, 38.22, 41, 46.49, 52.33, 56, 59]
    for a, b in zip(marks, marks[1:]):
        seg = slice(round(a*sr), round(b*sr))
        block = x[seg]
        mono = power(block.mean(axis=1)) - power(block)
        cues = power(foley[seg].mean(axis=1))
        print(f"{a:5.2f} s   level {power(block):5.1f}   mono {mono:+.2f}   effects {cues:.1f} dB")
        assert mono > -4.5 and cues > -55 and power(block) > -34
    assert len(x) == sr*duration
    assert abs(x[-sr//50:]).max() < 1.e-5
    assert np.all(np.isfinite(x))


def master():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-music", action="store_true")
    opts = parser.parse_args()
    stem.mkdir(exist_ok=True, parents=True)
    cache = stem / "music.npy"
    track = np.load(cache) if opts.cache_music else music()
    if not opts.cache_music:
        orch.parts.save(stem / "Music.wav", track)
        np.save(cache, track)
    foley = effects()
    orch.parts.save(stem / "Foley.wav", foley)
    x = july.master(track, foley)
    verify(x, foley)
    public = s.ROOT / "public/september"
    wav, aac = stem / "score.wav", stem / "score.m4a"
    orch.parts.save(wav, x)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", str(aac)], check=True)
    for file in [wav, aac]:
        level, dynamic, peak = o.meter(["-i", str(file)])
        print(file.name, level, "LUFS", dynamic, "LU LRA", peak, "dBTP")
        assert peak < -1.8 and abs(level+17.8) < .42
    wav.replace(out / wav.name)
    aac.replace(public / aac.name)


if __name__ == "__main__":
    master()
