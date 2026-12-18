# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""July drum performance and mix. All instruments share the 132 BPM clock."""
import argparse
import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import ndimage, signal

players=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name('july-arrangement.py'))))
parts=players.parts
s=parts.score
sr,beat,bar=s.sr,s.beat,s.bar
folder=parts.dst
rng=np.random.default_rng(97143)
kit=folder/'kit'/'Samples'
sections={
    'foot':'kick_24/kick/kick/k',
    'wire':'snare_14/center/top/sn_center',
    'air':'snare_14/center/oh/sn_center',
    'brush':'snare_14/brush/top/sn_b',
    'tip':'hihat_14/cl/cl/ht_cl',
    'hiss':'hihat_14/cl_brush/cl/ht_cl_b',
    'part':'hihat_14/qo/cl/ht_qo',
    'open':'hihat_14/ho/cl/ht_ho',
    'up':'tom_14/center/cl/t14',
    'down':'tom_18/center/cl/t18',
}


def stroke(name,at,db,vel,rr,pan,tail,room=0.12):
    sample=kit/f'{sections[name]}_vl{vel}_rr{rr}.wav'
    players.play(sample,at,db,pan,tail*.42,tail*.58,0,
                 .0007 if name=='foot' else .0019,room,.07)


def pocket():
    # The pedal, closed hat and backbeat are different takes of a real
    # kit. Start the snare a hair behind the pedal. Keep the pulse between
    # scenes without reusing any of the rail or scoreboard effects.
    for i,power in enumerate(s.energy):
        start=bar*i
        quiet=i in range(15,20) or i in range(31,34)
        for b in range(4):
            when=start+b*beat
            if i==43 and b:
                continue
            if quiet and b%2==1:
                continue
            light=b>=2 and i in (14,30)
            if light and b==3:
                continue
            rr=(2*b+i+b//2)%4+1
            strong=b%2==0
            gain=-26.2+12.77*power-.84*(not strong)-3.82*light
            vel=7 if power<.62 else 12 if strong and not light else 10
            stroke('foot',when,gain,vel,rr,0,.348)
            if quiet or i==43 or light:
                continue
            if not strong:
                # Preserve the relative arrival of the top and overhead mics.
                x=when+rng.uniform(.008,.014)
                vel=9 if i>=35 and b==3 else 7 if power>.68 else 4
                db=-26.65+8.2*power+.87*(b==3)
                stroke('wire',x,db,vel,rr,-.057,.367,.225)
                stroke('air',x,db-5.52,vel,rr,.124,.437,.15)
            if power<.48:
                continue
            loose=when+beat*.50+rng.uniform(.002,.013)
            lift= b==3 and i%2==1
            hat='open' if lift else 'part' if power>.89 or strong else 'hiss'
            stroke(hat,loose,-39.5+10.13*power+1.16*lift,3,rr,.29,.272 if lift else .205,.086)
            if power>.76:
                stroke('tip',when+.004,-36.14-.55*(b%2),3,(rr%4)+1,.273,.154,.049)
            if i>=35 and b%2==0:
                stroke('hiss',when+.745*beat,-34.16,3,rr,-.27,.16)
            if i>=8 and power>.88 and b in (0,2) and (i+b)%3==1:
                stroke('brush',when+.742*beat,-33.3,6,rr,-.161,.179)
        if i in (3,7,10,14,23,27,30,34,38,41,42):
            for j,(b,hit) in enumerate(((2.5,'up'),(2.75,'up'),(3.5,'down'))):
                db=-26.7+1.72*j-2.8*(i in (14,30))
                stroke(hit,start+b*beat+rng.uniform(-.006,.006),db,5,1+(i+j)%4,.17-.217*j,.44,.31)


def rhythm():
    x=s.a.perform(-2,80,((1120,pocket),),(-2,80),(1.,1.))
    # Control the large 24-inch shell without shaving off its attack.
    thump=signal.sosfilt(signal.butter(2,131,'low',fs=sr,output='sos'),x,axis=0)
    drive=np.tanh(5.3*thump)/5.3
    skin=signal.sosfilt(signal.butter(2,98,'high',fs=sr,output='sos'),drive+.92*drive**2,axis=0)
    return x+.48*(drive-thump)+.91*skin


def breathing():
    t=np.arange(80*sr)/sr
    frac=(t+.004)%beat
    weight=np.interp(t,np.arange(44)*bar,s.energy)
    return (1-.293*weight*np.exp(-frac/.124)*s.smooth(frac/.008))[:,None]


def combine(band,fx,kit,gain=0):
    music=band*breathing()
    # Reintroduce June's locomotive when the red light clears. Only the
    # accompaniment recedes. Keep the kit and crossing whistle in front.
    train=s.u.Locomotive(music,0,1.64)
    train.departure(4*beat,3.05,7-4*beat,-.88)
    mix=music+fx*.93+kit*s.amp(gain)
    env=ndimage.maximum_filter1d(np.max(np.abs(mix),axis=1),int(.019*sr))
    scale=np.minimum(1,.68/np.maximum(env,1e-7))
    return mix*ndimage.uniform_filter1d(scale,int(.007*sr))[:,None]


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--master',action='store_true',help='Rebuild the full film soundtrack')
    args=parser.parse_args()
    x=rhythm()[2*sr:]
    parts.save(folder/'drummer.wav',x)
    fx=s.j.decoded(folder/'foley.wav')
    mix=combine(s.j.decoded(folder/'ensemble.wav'),fx[2*sr:],x)
    parts.save(folder/'pulse.wav',mix)
    print(s.o.meter(['-i',str(folder/'pulse.wav')]))
    if args.master:
        pickup=s.j.decoded(folder/'ensemble-pickup.wav')+.93*fx[:2*sr]
        s.render(np.concatenate([pickup,mix]))
