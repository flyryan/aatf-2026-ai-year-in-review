# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Second July performance. VSCO 2 CE acoustic takes with the film's score.
Run tools/july-samples.py first. All takes stay off the public site.
"""
import re
import runpy
import warnings
from functools import lru_cache
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

parts=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name('july-parts.py'))))
score=parts.score
o=score.o
sr=score.sr
beat,bar=score.beat,score.bar
root=parts.dst/'samples'
rng=np.random.default_rng(71108)
take={
    'vln':'Strings/Violin Section/susVib',
    'bounce':'Strings/Violin Section/Spic',
    'viola':'Strings/Viola Section/spic',
    'bow':'Strings/Cello Section/susvib',
    'bass':'Strings/Cello Section/spic',
    'horn':'Brass/F Horn/sus',
    'trumpet':'Brass/Trumpet/susvib',
    'harp':'Strings/Harp','flute':'Woodwinds/Flute/susvib',
}
level={'vln':-.38,'bounce':-.43,'viola':-.21,'bow':.24,'bass':.38,'horn':.21,
       'trumpet':.29,'harp':-.26,'flute':.06}
register={}
for name,path in take.items():
    bank=register[name]={}
    for f in sorted((root/path).glob('*.wav')):
        # Preserve the dynamic layers used by the first study when the
        # quieter string recordings for the final score are also installed.
        if name in ('vln','bow') and '_v1' in f.stem:
            continue
        m=re.search(r'_([A-G])(#?)([0-9])_',f.name)
        num='C D EF G A B'.index(m[1])+int(bool(m[2]))+(int(m[3])+(1 if name=='harp' else 2))*12
        bank.setdefault(num,[]).append(f)
    if not bank:
        raise ValueError('Run tools/july-samples.py first')


@lru_cache(maxsize=180)
def wav(path):
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',wavfile.WavFileWarning)
        rate,x=wavfile.read(path)
    x=x.astype('f')
    if x.ndim==1:
        x=np.column_stack((x,x))
    x=x/max(abs(x.ravel()).max(),1e-8)
    if rate!=sr:
        x=signal.resample_poly(x,sr//100,rate//100,axis=0)
    # Remove leading room tone, retaining each player's attack.
    env=ndimage.uniform_filter1d((x*x).mean(axis=1),int(.008*sr))
    first=np.argmax(env>.0024*env.max())
    return x[max(first-340,0):]


def play(path,at,db,pan,hold,rel,bend=0,attack=.004,room=.39,early=.13):
    # Shift from the nearest recorded pitch, keeping the stereo pair
    # together. Recordings always enter on a room sample, never mid-note.
    x=wav(path)
    rate=2**(bend/12)
    n=min(round(sr*(hold+rel)),int((len(x)-2)/rate))
    y=np.arange(n,dtype='f')*rate
    k=y.astype('i')
    r=y-k
    samples=x[k]+(x[k+1]-x[k])*r[:,None]
    env=o.fade(np.arange(n)/sr,attack,min(rel,n/sr*.61))
    samples*=env[:,None]
    power=ndimage.uniform_filter1d((samples*samples).mean(axis=1),min(n,1900))
    direct=samples*(o.amp(db)/np.sqrt(2*max(1e-9,power.max())))
    direct[:,0]*=np.sqrt(1-pan)
    direct[:,1]*=np.sqrt(1+pan)
    a=round((at-score.START)*sr)
    b=min(a+len(samples),o.FRAMES)
    if a>b-1:
        return
    o.mix[a:b]+=direct[:b-a]
    o.hall[a:b]+=room*direct[:b-a]
    o.room[a:b]+=early*direct[:b-a]


def play_note(name,at,note,db,duration,room=.42,fast=False):
    bank=register[name]
    nearest=min(bank,key=lambda n: abs(note-n))
    sample=rng.choice(bank[nearest])
    delay=0 if name=='harp' else (.018 if name in ('bow','vln','flute','horn','trumpet') else .006)
    start=at-delay+rng.uniform(-.009,.008)
    release=min(.35*duration+.024,.195)
    if name=='harp':
        release=.51
    play(sample,start,db+rng.uniform(-.67,.51),level[name],max(.065,duration-release*.38),
         release, note-nearest+rng.uniform(-.051,.048),.004 if fast else min(.09,duration*.165),room)


def drum(name,t,db,side=0,hold=.27,rel=.46,bend=0,room=.32):
    play(root/'Percussion'/(name+'.wav'),t-.005+rng.uniform(-.005,.006),db,side,hold,rel,
         bend+rng.uniform(-.18,.17),.0011,room,.114)


def kettles(t,note,db,short=False):
    key=note
    while key<42:
        key+=12
    while key>56:
        key-=12
    n=min((2,3,4),key=lambda i:abs(key-(46.9,49.65,52.33)[i-2]))
    hit=3 if db< -25.8 else 4
    drum(f'Timpani/Timpani{n}_Hit_v{hit}_rr{rng.integers(1,3)}_Sum',t,db,.16,
         .16 if short else .41,.59,key-(46.9,49.65,52.33)[n-2],.48)


def drums():
    # Round-robin bass drum, timpani pick-ups at phrase endings and
    # brushed tambourine. Start with a low skin. Only bring in the noisy
    # side of the snare as the stands and strings take over.
    for i,(root,_,_) in enumerate(score.harmony):
        at,power=i*bar,score.energy[i]
        if power<.43:
            if i in (15,19,31):
                kettles(at,root,-28.1)
            continue
        if i in (0,4,8,11,15,20,24,28,31,35,39,43):
            drum('cymbal-crash1_'+('mf' if i in (8,24,35,43) else 'mp')+'_rr1',at,-32.12+2.1*power,-.31,1.15,1.74,-1.8)
        if i==43:
            kettles(at,root,-22.4)
            drum('BDrumNewhit_v7_rr1_Sum',at,-20.1,-.12,.71,1.02)
            continue
        full=i>=8 and power>.85
        for b in (0,1,2,3):
            when=at+b*beat
            if (i==14 or i==30) and b>=2:
                continue
            if b%2==0:
                # Roll alternate strokes into the offbeats.
                v=6 if power>.73 else 4
                rm=.37 if b==0 else .25
                drum(f'BDrumNewhit_v{v}_rr{rng.integers(1,3)}_Sum',when,
                     -23.7+power*2.45-b*.51,.032,.11,.292,-3.4,rm)
                score.u.pulse(when,-26.8+power*1.75)
                if i%2==0 and b==0:
                    kettles(when,root,-27.7+.65*power)
            elif power>.53:
                # Felt first, then snare wires. Leave the urgent passages
                # free of the quarter-note high frequency pulse.
                rr=1+(b//2+i)%2
                d=-27.65 if full else -29.51
                drum(f'Snare2-HitNS_v3_rr{rr}_Sum',when+.011,d,-.07,.085,.25,-2.2,.34)
                if full:
                    drum(f'Snare2-HitSN_v3_rr{rr}_Sum',when+.012,d-2.42,.085,.105,.28,-2.54,.39)
            if full and (b%2 or i>=35):
                drum(f'Tamb1-Shake_v1_rr{b%2+1}_Sum',when+beat*.46,-37.7+.52*(b%2),-.35,.116,.114,-1.19,.19)
        if i in (1,3,6,9,12,23,25,27,29,35,37,39,41):
            drum(f'BDrumNewhit_v5_rr{(i%2)+1}_Sum',at+beat*1.5,-26,.14,.083,.23,-2.7,.21)
        if i in (3,7,10,14,23,27,30,34,38,41,42):
            for n,b in enumerate((2.5,3,3.5)):
                kettles(at+beat*b,root+(7 if n==1 else 0),-29+1.52*n,True)
    for i in (4,8,11,15,24,28,31,35,39,43):
        drum('susCymb1-cresc-Short_v1',i*bar-1.46,-33.76 if i in (15,31) else -31.2,.37,2.4,1.53,-.6,.32)


def strings():
    for i,(root,chord,upper) in enumerate(score.harmony):
        at,power=i*bar,score.energy[i]
        play_note('bow',at-.069,chord[0],-30.5+2*power,bar+.31)
        play_note('vln',at-.086,upper[1],-31.63+1*power,bar+.25)
        if power<.45:
            score.u.axle(at,root,-28,.68)
            continue
        if i==43:
            score.drive(at,root,1.69,-22.41)
            break
        backbeat=((0,0,1.25),(1.5,12,.49),(2,0,.86),(3,7,.51),(3.5,12,.43))
        if i in (14,23,30,42):
            backbeat=((0,0,1.33),(1.5,12,.72),(2.5,0,1.39))
        for b,step,d in backbeat:
            when=at+max(0,b)*beat
            score.drive(when,root+step,d*beat+.063,-27+3.1*power-1.71*(step>0))
            play_note('bass',when,root+12+step,-29.38+power*2.1,d*.42+.11,.32,True)
        seq=(0,2,1,0,2,1,0,1) if i%2==0 else (1,2,0,1,2,0,1,2)
        for k,n in enumerate(seq):
            when=at+k*.5*beat
            level=-34+3.19*power-(k%2)*1.65
            if k%2==1:
                level+=1.2
            play_note('viola',when,upper[n]-12,level,.305,.32,True)
            if i>=7 and power>.6:
                play_note('bounce',when+.012,upper[n],level-2.31,.26,.29,True)
            if i>=27 and power>.77:
                play_note('bounce',when+.25*beat,upper[(n+1)%3],-35+.62*(k%4==2),.207,.28,True)
        if power>.79:
            for k in (1.5,3):
                for j,key in enumerate(upper[:2]):
                    score.electric(at+k*beat+j*.018,key,-35-j,-.27+.33*j,.73,.26)


def soloists():
    for start,phrase in score.themes:
        for i,(b,n,hold) in enumerate(phrase):
            t=start*bar+b*beat
            legato=hold>1.19
            d=beat*hold+.14
            db=-24.72+.61*legato-.41*(hold<.7)
            play_note('vln',t,n,db-.52,d+.041,.52)
            play_note('horn',t-.022,n-12 if n>=72 else n,db-1.45,d+.097,.57)
            if n>70:
                play_note('flute',t+.013,n,db-3.16,d,.54)
            if legato and start in (8,24,28,35,39):
                play_note('trumpet',t+.004,n,db-4.31,d+.082,.49)
            if i%3==0 or i==len(phrase)-1:
                play_note('harp',t,n+12 if n<75 else n,-32.6,1.19,.47,True)
            if hold>.8:
                score.piano(t+.021,n,-28.99,.08,1.28,.47)
        if start in (8,24,35,39):
            o.chime(start*bar,-32,.26,score.hz(86 if start<35 else 88),.51,.83)
    for i,key in enumerate((76,78,80,83,88)):
        t=bar*42+(0,.5,1,2,4)[i]*beat
        play_note('harp',t,key,-31+i*.57,1.76,.51,True)
        if i==4:
            o.chime(t,-29.8,.11,score.hz(key),.46,.81)


def performance():
    return score.a.perform(-2,80,((811,drums),(812,strings),(813,soloists),(643,score.investigation)),
       (-2,0,7,14,20,25,28,32,36,43,46,51,56,58,63,67,71,75,80),
       (.94,1.02,1.09,.96,1.24,1.17,.73,.69,.84,1.07,1.19,1.14,.9,.84,1,1.12,.96,1.24,1.15))


if __name__=='__main__':
    x=performance()
    parts.save(parts.dst/'ensemble-pickup.wav',x[:2*sr])
    parts.save(parts.dst/'ensemble.wav',x[2*sr:])
    fx=score.j.decoded(parts.dst/'foley.wav')
    mix=x+fx*.93
    parts.save(parts.dst/'ensemble-mix.wav',mix[2*sr:])
    print(o.meter(['-i',str(parts.dst/'ensemble-mix.wav')]))
