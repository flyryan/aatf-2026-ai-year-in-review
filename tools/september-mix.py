# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Join the September orchestral movements, location sounds and feature."""
import argparse
import json
import runpy
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace

import numpy as np

band=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("september-orchestra.py"))))
sound=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("september-foley.py"))))
s,sr,fx,nav=band.s,band.sr,band.fx,band.nav
start,duration=band.start,band.duration
first,last=band.first,band.last
beat,point,sample=band.beat,band.point,fx.sample
save,decode=nav.orch.parts.save,s.j.decoded
out,stem=nav.out,nav.stem
through=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("through-score.py"))))


def london(f):
    # Paper crosses the railing while August's final line is still in view.
    # The first pass starts inside the two-second pickup of this movement.
    f.gust(-1.49,-25.5,(.71,-.07),1.02,(178,5250))
    f.add(-1.82,sample("sheet",1.46,.12,.86,(510,5900)),-32.1,(.7,.01),.082,.136,.07)
    f.gust(.42,-28.5,(.49,-.42),.63)
    f.gleam(.43,2.24,-31,(.45,.16),74,7)
    f.ring(2.36,81,-28,.31,.95)
    sound.thames(f)
    f.gust(4.63,-27.2,(.6,.26),.51,(45,920))
    f.gust(5.39,-23.7,(.59,-.58),.91,(176,4200))
    # Spilling water follows the camera over the river. A rising blow and
    # a low, curved call pass left to right with the whale.
    nav.water(f,3.34,4.66,-34.8,.27,82081)
    for i in range(2):
        t=fx.seconds(3.36)
        wash=f.air(t,107,957)+.39*f.air(t,616,3810)
        crest=fx.ease(t/.92)*np.exp(-.87*t)
        f.add(6.74+.16*i,crest*wash,-26.8,.11 if i else -.38,.26,.94,.26)
    t=fx.seconds(2.94)
    phase=fx.tau*np.cumsum(119+81*fx.ease(t/1.12)-51*fx.ease((t-1.17)/1.71)+.92*np.sin(t*7))/sr
    voice=np.sin(phase)+.42*np.sin(phase*2.002)+.19*np.sin(phase*3.008)
    f.add(7.31,voice,-26.2,(-.09,.47),.72,1.34,.47)
    f.ring(8.75,86,-25.4,.18,1.32)
    f.gleam(8.67,3.5,-32.9,(-.12,.31),74,12)
    sound.hub(f)
    fx.wheels(f,"september")
    f.add(25.18,sample("bolts",1.51,0,.75,(109,3602)),-24.8,.43,.031,.125)
    f.thump(25.61,119,-24.9,.36,.147)
    f.ring(25.62,81,-29.14,.36,.98)
    f.gust(30,-26.42,(-.13,.37),.85)
    for i in range(11):
        f.add(30.25+i*.235,sample("graphite",1.47+.066*(i%3),.21,.59,(225,5700)),
              -32.3,.24+.015*i,.038,.067,.08)
    f.gleam(30.54,5.48,-31.58,(.34,-.19),69,12)
    for i,k in enumerate((71,74,78,81,86)):
        f.ring(31.63+i*.81,k,-31.9+1.13*i,.44-.1*i,1.32)
    for t,pan in [(first,(.54,-.5)),(last,(-.52,.52))]:
        f.gust(t,-26.1,pan,.82)
        f.add(t-.397,sample("sheet",1.03,.006,.93),-24.58,pan,.091,.159)


def library(f):
    f.gust(123.43,-26,(.49,-.59),.54)
    for i in range(10):
        f.add(124.21+.52*i,sample("sheet",1.33+.18*(i%4),.088,.857),
              -32.38+1.29*(i%3),(-.51,.36),.047,.096)
    f.gleam(125.78,3.66,-31.4,(.11,.27),66,8)
    f.gust(129.92,-23.95,(-.46,.45),.77)
    f.ring(130.33,74,-23.84,.28,1.3)
    f.ring(130.388,86,-28.68,.21,1.24)
    f.gleam(131.2,4.42,-30.61,(.05,.28),71,12)
    for i in range(3):
        f.gust(132.14+1.45*i,-29.5,(-.28,.23),.86,(161,4430))
    f.add(136.75,sample("sheet",.91,.17,.79),-25.4,.18,.05,.13)
    for i in range(6):
        f.add(137.45+.28*i,sample("sheet",1.81+i*.14,.09,.87),-31+i*.79,(-.42,.39),.022,.11)
    for k,t in [(66,138.44),(74,140.81),(81,142.95)]:
        f.ring(t,k,-26.49,.27,1.48)
    f.gust(144.91,-25.37,(.45,-.51),.51)
    nav.water(f,145.12,5.61,-31.27,.11,1294)
    f.gleam(145.73,4.57,-31,(.31,.05),71,11)
    f.ring(148.24,83,-25.42,.32,2.35)
    f.gust(151.52,-26.84,(-.51,.49),.61,(90,1700))


def records(f):
    f.add(152.43,sample("switch",.69),-26.48,.33,.017,.067)
    f.add(153.34,sample("sheet",.748,.16,.88,(127,3800)),-27.97,.31,.032,.17)
    f.add(155,sample("graphite",.91,0,1.16),-30.72,(.12,.37),.133,.33)
    f.thump(156.71,166,-24.61,.28,.108)
    f.gust(160,-28.18,(-.38,.36),.74)
    f.add(160.66,sample("bolts",.874,1.18,2.37,(95,3530)),-26.63,.32,.012,.19)
    f.add(161.54,sample("sheet",.904,.1,.87),-25.34,(-.12,.29),.05,.13)
    f.gleam(162.54,2.28,-36.65,(.06,.26),54,4)
    f.add(166.71,sample("sheet",-.84,.12,.84),-28.9,.32,.024,.192)
    f.gust(168.31,-26.57,(-.26,.43),.54)
    for at,d,n in [(168.81,1.21,145),(170.14,1.72,196),(172.89,1.27,134)]:
        t=fx.seconds(d)
        hum=np.sin(fx.tau*n*(t-.061*np.sin(np.pi*t/d)))
        noise=f.air(t,338,2277)+.5*hum+.17*np.sin(t*fx.tau*n*2.01)
        f.add(at,noise,-31.7,(.01,.39),.19,.29,.094)
    f.add(170.01,sample("catch",1.34),-26.7,.17)
    f.add(171.05,sample("bolts",1.43,.01,.59),-29.65,.26)
    f.add(172.03,sample("sheet",1.5,.21,.87),-27.1,.24,.041,.13)
    f.thump(172.519,138.6,-23.68,.24,.074)
    f.add(172.47,sample("board",1.37,.23,.56),-25.44,.19)
    f.add(173.404,sample("catch",.853),-24.18,.27)
    f.gust(174.92,-27.6,(.4,-.44),.681)
    for i in range(6):
        t=175.69+.79*i
        f.add(t,sample("graphite",1.41+i*.048,.162,.955),-30.57,.25,.062,.147)
        f.add(t+.417,sample("marble",.78,.04,.23),-29.65,.24,.018,.09)
    f.gleam(179.93,1.91,-32.67,(.24,.46),74,7)


def city(f):
    f.gust(181.65,-24.32,(-.74,.35),.51)
    f.ring(182.14,74,-26.17,.21,2.05)
    for i in range(3):
        f.gust(183.2+2.03*i,-29.71,(-.6,.59) if i%2 else (.64,-.53),.65)
    f.gleam(183.27,5.76,-30.78,(.55,-.35),66,15)
    for t,key in [(184,74),(186.5,81),(188.38,86)]:
        f.ring(t,key,-28.39,.27,1.85)
    f.gust(191.52,-25.18,(.49,-.41),.66)
    f.gleam(192.5,3.61,-32.18,(-.34,.28),57,9)
    f.ring(195.71,71,-25,.31,1.41)
    f.ring(195.776,78,-29.61,.28,1.67)
    f.gleam(196.73,2.26,-32.45,(.25,.42),69,5)
    f.ring(198.32,86,-28.72,.16,1.48)


def record(music, stems=stem):
    effects = np.zeros_like(music)
    for seed, play in [(50905, london), (50910, sound.recorder), (50912, sound.throttle),
                       (50917, sound.tower), (50920, sound.firefly),
                       (50921, library), (50923, records), (50929, city)]:
        play(fx.Track(effects, seed))
    a,b=[round((2+t)*sr) for t in (first,last)]
    proof=decode(out/"score.wav")
    assert len(proof)==b-a
    # An actual pickup rides the last note of each preceding section.
    # Keep the whole middle of the approved performance bit identical.
    audio=nav.july.master(music,effects)
    audio[a:b]+=proof
    audio[a+2*sr:b-2*sr]=proof[2*sr:-2*sr]
    audio=nav.july.limited(audio,0)
    for t in [0,first,last,duration]:
        if t==duration:
            continue
        p=round((2+t)*sr)
        rms=np.array([np.mean(audio[i:i+sr//10]**2)**.5 for i in range(p-sr//3,p+sr//3,sr//10)])
        print("Crossing",round(t,2),np.round(20*np.log10(rms),1))
        assert rms.min()>.004
    for name,at in point.items():
        if name=="navier":
            continue
        end=next((t for t in point.values() if t>at),duration)
        idx=slice(round((2+at)*sr),round((2+end)*sr))
        scene=audio[idx]
        db=20*np.log10(np.mean(scene**2)**.5)
        mono=20*np.log10(np.mean(scene.mean(axis=1)**2)**.5)
        foley=20*np.log10(np.mean(effects[idx]**2)**.5)
        print(name,round(db,1),"dB, mono",round(mono-db,2),"dB, effects",round(foley,1))
        assert db>-35 and mono-db>-4.5 and foley>-46
    assert np.all(np.isfinite(audio))
    assert abs(audio[-sr//50:]).max()<.00001
    save(stems/"September-Foley.wav",effects[2*sr:])
    save(stems/"September-Music.wav",music[2*sr:])
    return audio


def meters(x, folder=band.score):
    # Ballistic VU needles, both driven by the stereo sound hitting the
    # tape. The browser can reconstruct the same reading on a random seek.
    i=round((2+point["audio"])*sr)
    readings=[]
    v=np.zeros(2)
    for chunk in np.split(x[i:i+8*sr],8*30):
        power=20*np.log10(np.maximum(.001,np.mean(chunk**2,axis=0)**.5))
        goal=np.clip((power+36)/24,0,1)
        v+=(goal-v)*np.where(goal>v,.52,.215)
        readings.append(np.round(v*100).astype(int).tolist())
    (folder/"meter.json").write_text(json.dumps(readings)+"\n")


def assemble(x):
    previous=decode(s.ROOT/"working/august/score.wav")
    assert len(previous)==start*sr
    full=np.zeros(((start+duration)*sr,2),dtype="<f4")
    full[:len(previous)]=previous
    # The gold wing wipe postdates the August master. Carry its three
    # close passes forward without replacing the later transition cues.
    april=decode(s.ROOT/"working/april/score.wav")
    left,right=214*sr,218*sr
    blend=fx.ease(np.minimum(np.arange(right-left),np.arange(right-left)[::-1])/(sr*.365))
    full[left:right]+=(april[left:right]-previous[left:right])*blend[:,None]
    p=(start-2)*sr
    through.join(full, sr)
    full[p:]+=x
    windows = [(left,right)]+[((t-4)*sr,(t+6)*sr) for t in through.phrases]
    a = 0
    for b, after in sorted(windows + [(665*sr, p)]):
        assert np.array_equal(full[a:b],previous[a:b])
        a = after
    for t in through.phrases:
        idx = slice((t-4)*sr,(t+6)*sr)
        full[idx]=nav.july.limited(full[idx],0)
    full[p:p+sr*3]=nav.july.limited(full[p:p+sr*3],0)
    del previous, april
    public=s.ROOT/"public/september"
    with TemporaryDirectory(dir=out) as folder:
        wav,aac=Path(folder)/"review.wav",Path(folder)/"review.m4a"
        save(wav,full)
        del full
        subprocess.run(["ffmpeg","-v","error","-i",str(wav),"-c:a","aac","-profile:a","aac_low",
                        "-b:a","192k","-movflags","+faststart",str(aac)],check=True)
        for file in [wav,aac]:
            with subprocess.Popen(["ffmpeg","-v","error","-i",str(file),"-f","s16le","-"],
                                  stdout=subprocess.PIPE) as reader:
                size=sum(len(block) for block in iter(lambda:reader.stdout.read(2**18),b""))
                assert reader.wait()==0 and size==(start+duration)*sr*4
            for seek in [0,start]:
                lu,span,peak=s.o.meter(["-ss",str(seek),"-i",str(file)])
                print(file.name,seek,lu,"LUFS",span,"LRA",peak,"dBTP",flush=True)
                assert -19.2<lu<-16.75 and peak < -1
        wav.replace(out/wav.name)
        aac.replace(public/aac.name)


if __name__ == "__main__":
    args=argparse.ArgumentParser()
    args.add_argument("--cache-music",action="store_true")
    args.add_argument("--candidate", action="store_true",
                      help="Write September only, with isolated stems and tape meter, to working/september/soundstage")
    cache=stem/"overture.npy"
    stem.mkdir(exist_ok=True,parents=True)
    args=args.parse_args()
    if not args.candidate:
        through.write(args.cache_music)
    if args.cache_music:
        music=np.load(cache)
    else:
        music=band.perform()
        if not args.candidate:
            np.save(cache,music)
    assert len(music)==(duration+2)*sr
    if args.candidate:
        candidate = out / "soundstage"
        candidate.mkdir(exist_ok=True)
        audio = record(music, candidate)
        meters(audio, candidate)
        # Start at the chapter marker. The two-second lead-in belongs to August.
        save(candidate/"September-Preview.wav", audio[2*sr:])
    else:
        audio=record(music)
        meters(audio)
        assemble(audio)
