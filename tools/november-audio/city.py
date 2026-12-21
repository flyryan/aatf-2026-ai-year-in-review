"""Two measures above the city, from Tomorrow's last E to No Push."""

from runpy import run_path

import numpy as np
from scipy.interpolate import PchipInterpolator

import score

sr, amp, smooth = score.sr, score.s.amp, score.s.smooth
path = score.out/"City.wav"
# The stem starts two seconds before the standalone feature ends.
lead, extra, follow = 2, 4, 6
length = lead+extra+follow
bend = PchipInterpolator(np.arange(9), [.370, .835, 1.340, 1.880, 2.425, 2.960, 3.460, 3.940, 4.370])


def at(q):
    # Relax from the last beat over the spire and pick up the original
    # pulse on the first glint. Both outer quarters are 427.5 ms.
    if q < 0:
        return .37+q*.4275
    if q >= 8:
        return 4.37+(q-8)*.4275
    return float(bend(q))


def note(inst, q, key, gain, beats, **kwargs):
    score.orch.voice(inst, at(q), key, gain, at(q+beats)-at(q),
                     clock=float, beat=1, **kwargs)


def strings():
    # Keep the E pedal under the changing thirds, on one bow.
    for inst,n,g,t,beats in [
        ("cellos",52,-27.0,-1.45,5.55), ("contrabass-soft",40,-27.7,-1.12,5.4),
        ("violins-soft",76,-28.2,-1.31,3.14), ("violas-soft",64,-27.6,-1.18,5.67),
    ]:
        note(inst,t,n,g,beats,attack=.52,tail=.45,room=.89,shape=2.7)
    harmony = [(59,64,68),(56,61,71),(57,61,69),(59,64,68)]
    for i,(lo,mid,hi) in enumerate(harmony):
        t = i*4
        bass = 44 if i==3 else 40
        note("cellos-soft",t-.16,lo,-29.35,4.16,attack=.30,tail=.42,room=.82,shape=2)
        note("violas",t-.14,mid,-29.9,4.16,attack=.24,tail=.36,room=.83,shape=2.5)
        note("violins-soft",t-.09,hi,-30.2,3.99,attack=.35,tail=.48,room=.9,shape=2.7,pan=.35)
        if i:
            note("contrabass-soft",t-.07,bass,-27.3,4,attack=.17,tail=.4,room=.65)
            note("cellos",t-.10,52,-27.85,4.13,attack=.18,tail=.39,room=.74,shape=2.7)
        note("piano-soft",t,bass,-31.6,2.5,tail=.73,room=.56)


def line():
    # A single horn descends B, G#, F#, E under the held soprano.
    for q,n,d,g in [(0,59,2,-21.4),(2,56,1,-22.2),(3,54,1,-22.8),(4,52,3.13,-20.95)]:
        note("horn",q-.18,n,g,d+.09,attack=.14,tail=.22,room=.97,shape=1.35)
        note("violins-soft",q-.14,n+12,g-2.8,d+.07,attack=.165,tail=.235,room=.83,shape=1.85)
        note("violins-soft",q-.08,n+24,g-7.2,d+.22,attack=.21,tail=.31,room=.91,shape=1.5,pan=.23)
    # Before that E lifts, the strings answer it. Play the beginning
    # of No Push an octave lower, with clarinet in place of trumpet.
    for q,n,d,g in [
        (5.5,66,.5,-26),(6,68,1,-24.8),(7,71,1,-24.1),(8,73,2,-23.38),
        (10,71,1,-24),(11,69,1,-24),(12,68,1.65,-24.5),
    ]:
        note("clarinet",q-.06,n,g-.5,d+.02,attack=.10,tail=.19,room=.79,shape=1.75)
        note("violins-soft",q-.12,n,g,d+.08,attack=.13,tail=.23,room=.78,shape=2)
        note("violas",q-.04,n-12,g-3,d+.1,attack=.12,tail=.2,room=.83,shape=2.4)
    note("piano-soft",4,64,-25.3,1.6,tail=.82,room=.84)
    note("piano-soft",6,68,-26.9,1.2,tail=.69,room=.83)
    note("piano-soft",7,71,-26.7,1.2,tail=.68,room=.83)
    note("piano-soft",8,73,-25.7,2,tail=.75,room=.83)
    note("horn",7.86,61,-26.8,2.65,attack=.28,tail=.33,room=.92,shape=2.9)


def motion():
    groups = [(52,59,64,68,71,68,64,59),(52,56,61,64,68,71,73,76),
              (52,57,61,64,69,64,61,57),(52,56,59,64,68,64,59,56)]
    for k,row in enumerate(groups):
        for j,n in enumerate(row):
            q = 4*k+j*.5
            gain = -28.9+.33*q+(1.3 if j%4==0 else 0)
            note("harp",q,n,gain,.97,tail=.69,room=.74)
            if j in (0,3,6):
                note("short-cellos",q,n if n<64 else n-12,gain-1.3,.47,tail=.17,room=.7)
            if q>=4:
                note("short-violas",q+.25,n if n<69 else n-12,gain-5.3,.24,tail=.128,room=.79)
            if q>=6 and j%2:
                note("piano-soft",q,n,gain-1.7,1.21,room=.77)


def perform():
    for i,g in enumerate((score.orch.rng,score.pl.rng)):
        g.bit_generator.state = np.random.default_rng(20261128+i).bit_generator.state
    parts = [(20261129,strings),(20261130,line),(20261131,motion),(20261132,score.october.stage)]
    x = score.s.a.perform(-lead,12,parts,[-2,0,2,6,9],[1.25,1.23,1.12,1.18,1.17])
    score.center_bass(x)
    region = x[round(.32*sr)+lead*sr:(5+extra)*sr]
    lu,*_ = score.o.meter(score.october.raw,region.astype("<f4").tobytes())
    return x[:length*sr]*amp(-20.65-lu)


def ramp(a,b):
    t = np.arange(length*sr)/sr-lead
    return smooth((t-a)/(b-a))[:,None]


def release():
    # Print the very same performance to a longer, private buffer. The
    # public standalone's last 657 ms fade out during the sustained E.
    # Here the singers lift together on the next beat and the symphony
    # hall rings out naturally. No repeats or slowed-down samples.
    play = run_path(str(score.october.root/"tools/riemann-score.py"))["perform"]
    end = play.__globals__["duration"]
    play.__globals__["duration"] = end+follow
    held = play()[(end-lead)*sr:]
    decode = score.s.j.decoded
    folder = score.october.root/"working/riemann"
    source = decode(folder/"mix/Music.wav")[-lead*sr:]
    assert np.max(abs(held[:sr]-source[:sr])) < 2**-22
    # Ride the hall return below the horn. Preserve both the original
    # bell above the city and its decay as recorded on the effects bus.
    x = np.zeros((length*sr,2))
    x[:len(held)] = held
    x *= amp(3.6*ramp(.23,.69)+4.3*ramp(.64,1.52)-7.9*ramp(1.64,3.1))
    x[:lead*sr] += decode(folder/"mix/Foley.wav")[-lead*sr:]
    x *= amp(1.4)
    old = decode(folder/"score.wav")[-lead*sr:]
    x[:lead*sr] = old+ramp(-.86,-.67)[:lead*sr]*(x[:lead*sr]-old)
    return x


def record():
    x = release()
    reply = perform()
    reply *= 1+.26*ramp(1.09,2.52)-.14*ramp(4.8,6.0)
    x += reply*ramp(-.9,-.48)*np.cos(ramp(extra+1.43,extra+4.46)*np.pi/2)
    # Take the earlier choir pickup out of the No Push stem. Bring the
    # rest of the strings back gradually under the clarinet.
    pickup = score.spire.carry()
    original = score.s.j.decoded(score.out/"NoPush.wav")[:(lead+follow)*sr]
    orchestra = original-pickup[:len(original)]
    enter = np.sin(ramp(extra+.99,extra+4.33)*np.pi/2)
    x[extra*sr:] += orchestra*amp(.4)*enter[extra*sr:]
    assert np.max(abs(x)) < .83 and np.isfinite(x).all()
    score.orch.parts.save(path,x)
    print(path.name,score.o.meter(["-i",str(path)]),flush=True)


def join(mix,effects):
    # Give the spire glint a quieter stroke and let the motion of the
    # water take over as the camera enters the vortex.
    fx = np.pad(effects,[(extra*sr,0),(0,0)])
    near = .26+.34*ramp(extra+.28,extra+1.22)+.4*ramp(extra+1.22,extra+4.56)
    near *= ramp(extra-.9125,extra-.54)
    blend = ramp(extra+3.86,extra+5.67)
    x = score.s.j.decoded(path)+fx*amp(.4)*near
    x += blend*(np.pad(mix,[(extra*sr,0),(0,0)])-x)
    return x, (fx*(near+blend*(1-near))).astype(effects.dtype)
