# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Record 53 bars over July's closing chord and mix the August effects."""
import argparse
import json
import runpy
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

import numpy as np

band = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name('august-orchestra.py'))))
s, fx, cues, beat, sr = band.s, band.fx, band.cues, band.beat, band.sr
out = s.ROOT / 'working/august'
mix = out / 'mix'
raw = ['-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-']
marks = [0, 6, 12, 20, 26, 32, 38, 46, 52, 58, 64, 70, 76, 84, 91]
save = band.july.parts.save
sample = fx.sample


def effects():
    f = fx.Track(np.zeros((sr * 94, 2)), 8013)
    # Wind beyond the carriage. A distinct glint at each day's marker.
    f.gust(.82, -24, (.67, -.32), .51, (75, 4600))
    f.gleam(1.22, 3.62, -34.7, (.02,.28), 62, 7)
    for i,t in enumerate(cues['results']):
        f.ring(t, (74,76,78,81,83,81,79,78,76,81)[i], -36.3+(.7 if i%2 else 0), -.18+.074*i, .56)
    f.gust(5.88, -26, (-.29, .22), .86)
    f.gleam(6.3, 3.49, -34, .24, 62, 7)
    for i, t in enumerate(cues['days']):
        f.ring(t, (81, 86, 93)[i], -27+i, .26+.09*i, .87)
    f.gust(11.96, -25, (.37, .02), .64)
    for i,t in enumerate(cues['workers']):
        f.add(t-.022, sample('switch', .86+.068*i), -28, .1+i*.098)
    # The leaves fan left from the binding at the top of the calendar.
    for k in range(cues['sheets']):
        u = k/(cues['sheets']-1)
        t = cues['flip'] + u * (cues['stop'] - cues['flip'])
        f.add(t-.052, sample('sheet', f.rng.uniform(1.27,1.72), .08,.82),
              -29.7 + 3.3*u, (.33, -.4), room=.085)
    f.add(cues['stop']+.12, sample('catch',.83), -25.1,.33)
    f.gust(20.03, -26, (.52,-.27), .76)
    f.gleam(20.3, 3.54, -30.7, (.07,.45), 66, 8)
    for t, key in zip(cues['starlight'],(81,86)):
        f.ring(t, key, -26, .39, 1.29)
    # The projector has its own quiet motor, out of the violins' range.
    f.add(cues['edit'],sample('switch',.78),-27.5,.34)
    roll = fx.seconds(5.02)
    pitch = 2*np.pi*np.cumsum(36+26*fx.ease(roll/1.8))/sr
    motor = (.68+.32*np.cos(pitch*.28))*f.air(roll,137,1720)+.08*np.sin(pitch*2)
    f.add(cues['edit'],motor,-33.9,.18,.49,.54)
    f.gust(cues['projector'], -26, (-.20,.43),.72)
    f.gust(31.94, -28, (.27,-.15),1.17)
    f.add(32.74,sample('switch', 1.12),-28.4,.4)
    for i,t in enumerate(cues['words']):
        f.gleam(t, .26, -34.6, .37, (78,81,83,81,86)[i])
    f.ring(35.4, 86, -30.3, .31, .84)
    f.gust(38.05, -28.4, (.42,-.14),.81, (150,2200))
    for i,t in enumerate(cues['compare']):
        f.add(t, sample('graphite',.78+i*.11,.23,1.54), -28.6, (.13,.45), .114, .138)
    f.add(45.94,sample('sheet',.74),-27.8,(-.28,.44))
    f.add(cues['ink'],sample('graphite',.87,.11,1.51), -28.6, (.08,.52), .082, .12)
    f.gleam(cues['lens'],2.77,-34,(.14,.53),59,5)
    # The ventilation slows as the selected machines go dark.
    t = fx.seconds(7)
    q = fx.ease((t-2)/3.6)
    fan = f.air(t, 55, 840) + .18 * f.air(t, 1900, 3500)
    phase = 2*np.pi*np.cumsum(123.47-49*q)/sr
    f.add(51.32, (fan*(1+.11*np.sin(.31*phase))+.09*np.sin(phase)+.047*np.cos(3*phase))*(1-.93*q),
          -27.7, .18, .82,.63)
    f.add(cues['pause']-.03,sample('bolts',.75,.15,1.23,band=(61,2600)),-25.5,.46)
    f.thump(53.91, 77, -24,.35, .24)
    f.gust(cues['return'],-27,(-.2,.34),.65)
    f.add(58.18,sample('switch',.92),-26.5,.23)
    for i in range(9):
        f.ring((134+i)*beat, (74,76,78,81,78,81,86,88,86)[i], -32.2+.49*i, .18+.05*(i%5), .61)
    f.add(cues['board']-.06,sample('catch',1.31),-25.2,.36)
    f.gust(63.92,-24.6, (.35,-.12), .91)
    f.add(63.62,sample('stands',1.016,band=(139,6000)),-25.7,(-.4,.29),.87,1.55)
    for i in range(28):
        t = cues['foot'] + i*beat/2
        v = min(1, min(i / 3, (28-i)/4))
        side = .2 + .013*i
        f.add(t-.018, sample('kick'+str(1+i%5),f.rng.uniform(1.02,1.24),0,.18,band=(86,1840)),
              -32.6 + 8*v + .7*(i%2), side,.005,.068,.12)
        f.thump(t,112+13*(i%2),-38+11*v, side,.041)
        # The unloaded ankle motor only spins on the upward swing.
        lift = fx.seconds(.14)
        servo = f.air(lift, 650, 2600) + .1*np.sin(2*np.pi*(570*lift + 1220*lift**2))
        f.add(t+.069,servo,-41+6*v,side,.045,.087,.065)
    f.gust(cues['finish'], -22.4, (-.41,.67),1.65)
    chip=cues['chip']
    for i,t in enumerate((chip['start'],chip['again'])):
        sec=(chip['first'] if not i else chip['next'])/chip['rate']
        f.add(t-.023,sample('switch',.8+.32*i), -27.2,.28)
        f.gleam(t, sec, -28.7, (.48,-.12), 62, 12)
        f.ring(t+sec, (81,88)[i], -26.6,.37,.77)
    f.add(73.15, sample('dial',-1.8,0,1.18),-26.1,(.2,.46),.054,.072)
    f.gust(76,-25.2, (.4,-.18),.54,(60,2060))
    # Narrow, uneven signal bursts across the hall, no musical reward.
    for i in range(19):
        t = cues['contact'] + (i/19)**.77 * 3.38
        f.add(t, sample('spark', f.rng.uniform(.68,1.44), 0,.21,band=(198,1850)),
              -40.7+f.rng.uniform(-2,3),f.rng.uniform(-.64,.64),.014,.054)
    f.gleam(77.82,3.78,-34.8,(.1,.52),54,-7)
    f.thump(cues['joined'],63,-24.1,.12,.38)
    f.gust(83.98,-30,(-.22,.29),.57,(96,1700))
    # The hospital image is quiet. No monitor warning or victory flourish.
    f.gleam(85.31,2.48,-32.4,.51,62,7)
    f.gleam(87.19,2.01,-34.4,.2,69,5)
    f.gust(89.24,-30,(.56,-.06),.52,(195,4400))
    f.ring(cues['focus']+.2,86,-30,.27,1.49)
    return f.bus


def scan(audio, desk):
    def power(x):
        return 10*np.log10(max(np.mean(x*x),1e-14))
    for a,b in zip(marks, marks[1:]):
        part = audio[(a+2)*sr:(b+2)*sr]
        floor = np.min(np.mean(part.reshape(-1,sr//10,2)**2,axis=1))
        mono = power(part.mean(axis=1))-power(part)
        foley = power(desk[(a+2)*sr:(b+2)*sr].mean(axis=1))
        print(f'{a:2d}–{b:2d}s    floor {10*np.log10(floor):5.1f}   mono {mono:+.2f}   foley {foley:.1f} dB')
        assert floor > fx.gain(-41)**2 and mono > -5 and foley > -54
    assert np.max(abs(audio[-sr//50:])) < fx.gain(-80)


def waveform(music):
    # One cell per 20 ms of this score, including both channels. Only
    # the envelope ships, so scrubbing the film doesn't need Web Audio.
    track = music[28*sr:34*sr].reshape(300,-1,2)
    rms = np.sqrt(np.mean(track**2,axis=(1,2)))
    levels = np.rint(255*np.clip(rms/np.percentile(rms,99.7),0,1)**.7).astype(int)
    (s.ROOT/'art/august/waveform.json').write_text(json.dumps(levels.tolist())+'\n')


def join(x):
    previous = s.j.decoded(s.ROOT/'working/july/score.wav')
    assert len(previous)==578*sr
    full = np.zeros((670*sr,2),dtype='<f4')
    full[:len(previous)] = previous
    full[576*sr:] += x
    before = round(576.7*sr)
    assert np.array_equal(full[:before],previous[:before])
    public = s.ROOT/'public/august'
    public.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory(dir=out) as folder:
        wav, aac = Path(folder)/'score.wav', Path(folder)/'score.m4a'
        save(wav,full)
        del full
        subprocess.run(['ffmpeg','-v','error','-i',str(wav),'-c:a','aac','-profile:a','aac_low',
                        '-b:a','192k','-movflags','+faststart',str(aac)],check=True)
        for path in wav,aac:
            data = s.j.decoded(path)
            assert len(data)==670*sr
            if path==wav:
                assert np.array_equal(data[:before],previous[:before])
            del data
            for seek in (0,578):
                level, span, peak = s.o.meter(['-ss',str(seek),'-i',str(path)])
                print(path.name,seek,level,'LUFS',span,'LU',peak,'dBTP',flush=True)
                assert -19.2 < level < -16.8 and peak < -1
        wav.replace(out/wav.name)
        aac.replace(public/aac.name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--master',action='store_true')
    parser.add_argument('--cache-music',action='store_true')
    args = parser.parse_args()
    mix.mkdir(exist_ok=True,parents=True)
    cache = mix / 'session.npy'
    music = np.load(cache) if args.cache_music else band.music()
    if not args.cache_music:
        np.save(cache,music)
    waveform(music)
    foley = effects()
    audio = band.july.master(music,foley)
    scan(audio,foley)
    for label, track in [('August',audio),('Music',music),('Foley',foley)]:
        save(mix/(label+'.wav'),track[2*sr:])
    save(mix/'bridge.wav',audio[:2*sr])
    if args.master:
        join(audio)
