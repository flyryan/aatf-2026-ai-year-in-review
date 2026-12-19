"""August's lead sheet and the desks of the July orchestra, at the new tempo."""
import json
import runpy
from functools import partial
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import signal

lib = Path(__file__).parent
july = SimpleNamespace(**runpy.run_path(str(lib / 'july-mix.py')))
orch, fx = july.orchestra, july.foley
s, pl, sr = orch.s, orch.pl, orch.sr
o = s.o
score = s.ROOT / 'art/august'
cues = json.loads((score / 'cues.json').read_text())
beat = 60 / cues['tempo']
bars, tune = orch.read_sheet(score / 'August.abc', cues['tempo'], cues['bars'])
assert abs(len(bars) * 4 * beat - 92) < beat / 2
play = partial(orch.voice, beat=beat)
positions = [-2,0,4,7,11,18,24,28,32,35,37,39,43,46,49,51,53,55,57,58,63,67,73,75,77,82,84,87,90,92]
arc = [.21,.41,.58,.66,.69,.77,.9,.94,.83,.6,.44,.19,.13,.27,.36,.28,.12,.14,.21,.42,.81,1,.95,.8,.15,.08,.17,.52,.94,.85]

# Coordinate the orchestral entrances with each returning phrase. New
# material for the viaduct and editor builds on the first two desks.
def section(bar):
    if bar < 4:
        return -4 + bar
    if bar < 7:
        return bar - 4
    if bar < 22:
        return min(bar - 3,16)
    if bar < 26:
        return bar - 5
    if bar < 30:
        return 21 + (bar - 26) // 2
    return bar - 7


def pressure(t):
    return float(np.interp(t * beat, positions, arc))


def melody():
    # Two eighths before the bar, in the gap between July's last train and
    # the next low D. Keep the foreground melody in one register at first.
    play('harp', -2, 57, -32, 1.6)
    play('harp', -1, 64, -33.3, 1.15)
    play('flute', -1.6, 69, -34, 1.55, attack=.2, shape=5)
    for t, n, d in tune:
        bar = section(int(t // 4))
        p = pressure(t)
        db = -25.9 + 3.1 * p + (1.3 if t % 4 == 0 else 0)
        if 17 <= bar <= 25 or 37 <= bar <= 40:
            play('piano-soft', t, n, db - 3.8, d + .65, tail=.67, room=.8)
            if d > .75:
                play('cellos-soft', t + .02, n - 12 if n >= 60 else n, db - 7.2, d, room=.72, shape=2.3)
            continue
        play('piano-soft' if p < .65 else 'piano', t, n, db - .52, d + .45, room=.72)
        if bar < 14 or d >= 1 or bar > 40:
            play('harp', t + .008, n, db - 3.22, d + .62, room=.7)
        if d >= .9:
            play('flute', t, n + (12 if n < 71 else 0), db - (6.1 if bar < 14 else 9.2),
                 .93 * d, tail=.3, attack=.05, room=.65, shape=1.35)
        if -3 <= bar < 0 or 4 <= bar <= 16 or bar >= 27:
            play('violins-soft' if bar < 14 else 'violins', t - .014, n if n < 81 else n-12,
                 db - 5.35, .96 * d, tail=.24, room=.66, shape=2)
        if d >= 1.25 and bar >= 9:
            low = n
            while low > 65:
                low -= 12
            play('horn', t - .03, low, db - (8.7 if bar < 28 else 6.8), d, room=.73, shape=3.5)
        if d >= 1.4 and bar in (2, 6, 9, 12, 14, 29, 32, 34, 43, 45):
            play('bells', t + .02, n + (12 if n < 78 else 0), -42.3 + p * 2, 1.9, room=.9)


def motion():
    # The four desks swap off-beats. During the race the second violins
    # answer between the eighths. The stride is exactly one eighth.
    for physical, chord in enumerate(bars):
        j = section(physical)
        start = physical * 4
        bass, low, fifth, root, b, c, top = orch.names[chord]
        if j == 45:
            break
        quiet = 17 <= j <= 25 or 37 <= j <= 41
        for k, n in enumerate([root, fifth, b, c, fifth, root, top, c]):
            t = start + .5 * k
            p = pressure(t)
            db = -32 + p * 5.6 + [1, -1.65, -.8, .5, -1.55, -1.3, .23, -1.51][k]
            if quiet:
                if k % 2 == 0:
                    play('piano-soft', t, n - 12, db - 4, .82, room=.48)
                if k == 1 or k == 5:
                    play('plucked-violins', t, n, db - 9, .31, room=.44)
                continue
            play('harp', t + .01, n, db - 1.8, .98, room=.53)
            if j < 4 or 14 <= j < 17 or j == 26:
                play('plucked-violins', t, n, db - 4, .46)
            else:
                play('short-violas', t + .012, n - 12, db - 4, .36)
                play('short-violins', t - .012, n, db - 3, .39, room=.51)
            if k in (0, 3, 6):
                play('short-cellos', t - .022, low if k != 3 else fifth, db + .4, .53, room=.43)
            if 27 <= j < 37 or j in (12, 13, 43, 44):
                high = (b, c, top, c)[k % 4] + 12
                play('short-violins', t + .25, high, db - 9 + (2 if j >= 30 else 0), .26, pan=.32)
            if j in (30, 31, 32, 33, 34, 35) and k in (0, 4):
                play('cellos', t, low, db - 5, 1.32, tail=.24, shape=2.2)


def strings():
    for physical, chord in enumerate(bars):
        j = section(physical)
        t = physical * 4
        bass, low, fifth, root, b, c, top = orch.names[chord]
        p = pressure(t)
        g = -36 + 6.0 * p
        width = 4.02 if j < 45 else 3.7
        rise = (pressure(t + 4) - p) * 14 + 1.15
        play('contrabass-soft' if p < .56 else 'contrabass', t, bass, g + 2, width, tail=.51, shape=rise)
        play('cellos-soft', t, low, g + 1.25, width, tail=.55, attack=.28, shape=rise)
        play('violas-soft', t - .047, fifth, g - 1.6, width + .13, attack=.28, shape=rise)
        play('violins-soft', t, c, g - 2.4, width, attack=.38, room=.8, shape=rise)
        if p > .49 or j in (26, 42):
            play('violins', t+.09, b+12, g - 5.4, width-.13, tail=.46, attack=.36, shape=rise)
            play('violas', t, root, g - 3.6, width, tail=.46, attack=.17, shape=rise)
        if j in (5, 6, 9, 10, 11, 12, 13, 28, 29, 30, 31, 32, 33, 34, 35, 36, 43, 44, 45):
            play('horn', t, fifth, g - 3.8, width, tail=.45, room=.82, shape=3.1)
            play('cellos', t+.014, low, g - 2.6, width, tail=.33, attack=.25, shape=rise)
        if 30 <= j < 36 or j >= 43:
            # A warm real trumpet enters under the violins for the first time.
            pl.play_note('trumpet', t * beat, root, g - 6.6, width * beat * .77, room=.63)
        if j == 45:
            for i, n in enumerate((38, 50, 57, 62, 66, 69, 74, 76, 81, 86)):
                play('harp' if n > 48 else 'piano', t+i*.064, n, -30.2-i*.59, 2.92, room=.77)


def pulse():
    for physical, chord in enumerate(bars):
        j = section(physical)
        start = 4*physical
        bass, _, fifth, *_ = orch.names[chord]
        p = pressure(start)
        if p < .28 or j in (17, 37):
            continue
        db = -28.3 + p * 5.1
        if j in (1, 9, 27, 30, 43, 45):
            pl.play(orch.recordings/'Percussion'/'cymbal-crash1_mp_rr1.wav', start*beat, db - 12,
                    -.23, 1.21, 1.8, -1, .006, .72)
        for k, g in [(0, db), (2, db - 3.6), (3.5, db - 7.5)]:
            if k and (j == 45 or j >= 41 or (k == 3.5 and (p < .71 or not j % 2))):
                continue
            when = (start + k) * beat
            v = 4 if p < .51 else 6
            pl.drum(f'BDrumNewhit_v{v}_rr{1 + (j + int(k > 0)) % 2}_Sum', when, g, .07, .46, .59, -3, .51)
            if not k or p > .77:
                pl.kettles(when, fifth if k else bass, g-5.4, k != 0)
        if j in (4, 8, 12, 28, 32, 35, 43):
            for k in range(4):
                pl.kettles((start + 2 + k/2)*beat, fifth if k%2 else bass, db-12+1.58*k, True)


def music():
    mix = s.a.perform(-2, 92, [(823, melody),(827, motion),(829, strings),(831, pulse)],
                      positions, np.interp(arc, [0,1], [.79,1.19]))
    mid = mix.mean(axis=1)
    side = mix[:,0] - mid
    sub = signal.sosfiltfilt(signal.butter(2, 172, fs=sr, output='sos'),side)
    side = .95 * (side - .84 * sub)
    mix[:,0], mix[:,1] = mid+side, mid-side
    level, _, peak = o.meter(['-f','f32le','-ar',str(sr),'-ac','2','-i','-'],mix.astype('<f4').tobytes())
    print('Orchestra',level,'LUFS',peak,'dBTP')
    return mix * s.amp(-18.63-level)
