# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Perform the two new movements around the approved 36-bar interlude."""
import json
import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy import signal

nav = SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("navier-score.py"))))
s, pl, sr, play, fx = nav.s, nav.pl, nav.sr, nav.play, nav.fx
score = s.ROOT / "art" / "september"
sheet = json.loads((score / "cues.json").read_text())
beat = 60 / sheet["bpm"]
assert beat == nav.beat
start = sheet["start"]
duration = round(4 * sheet["bars"] * beat)
point = {i["id"]: i["bar"] * 4 * beat for i in sheet["shots"]}
first, last = point["navier"], point["audio"]
assert last - first == 60
chords, lead = nav.orch.read_sheet(score / "September.abc", sheet["bpm"], 84)
bars = [*range(22), *range(58, 120)]
# Instrumental dynamics. The actual time base is constant. Retreat from
# brass and high strings at both safety reports without losing the beat.
knots = [0, 2, 4, 7, 10, 12, 15, 17, 20, 22, 57, 59, 61, 62, 65, 68, 70, 72,
         74, 77, 81, 85, 88, 91, 94, 98, 100, 102, 105, 109, 112, 114, 115, 117, 119]
energy = [.955,.936,.94,1,.93,.72,.64,.74,.88,.47,.78,.95,.91,.56,.48,.7,.44,.33,
          .56,.86,.94,1,.89,.53,.39,.42,.62,.84,.92,1.01,1.12,1.07,.84,.93,1.03]
def intensity(bar):
    return float(np.interp(bar, knots, energy))


def melody():
    # Play a pickup over the falloff in August. At both cuts the oldest
    # voice in the tune sings across the edit while the new group enters.
    # August now plays all the way to the downbeat. Carry the open
    # fifth over from the other side, with the C-sharp on the last quaver.
    for i, n in enumerate([69, 71, 76, 73]):
        t = -2 + i * .5
        play("piano", t, n, -24.68 - (i % 2)*.87, .79, room=.67)
        play("harp", t+.017, n, -26.13, .96, room=.76)
        play("short-violas", t, n-12, -28.3, .38, .1, room=.49)
        play("short-cellos", t-.01, (45, 52, 57, 52)[i], -27.8, .4, .09, room=.49)
        play("short-violins", t+.24, (76, 73, 69, 76)[i], -31.3, .27, .091)
    play("horn", -2.11, 57, -30.92, 2.48, attack=.2, shape=2.31)
    play("violas", -2.06, 61, -28.91, 2.01, attack=.16, shape=1.86)
    pl.kettles(-2*beat, 45, -29.04, True)
    for j in [0, 58]:
        play("violins-soft", j*4 - 2.84, 76 if j == 0 else 74, -27.1, 4.7, attack=.35, shape=2.5, room=.76)
        play("cellos-soft", j*4 - 2.49, 57, -29.1, 4.1, attack=.31, shape=3.2)
    for t, key, length in lead:
        bar = bars[int(t//4)]
        t = t%4 + bar*4
        p = intensity(t/4)
        quiet = p < .65
        g = -25.36 + 3.13*p + (.62 if t%4 == 0 else -.32)
        close = quiet or 12 <= bar < 18
        play("piano-soft" if close else "piano",t,key if key<83 else key-12,
             g-(.12 if close else 2.5),length+.46,room=.67)
        if not quiet:
            play("harp", t+.027, key if key<80 else key-12,g-3.93,length+.53,room=.72)
        if length>=.74:
            low = key
            while low>64:
                low-=12
            play("cellos-soft" if close else "violas",t-.028,low,g-4.65,
                 length,tail=.29,shape=1.83,room=.74)
            if p >= .68:
                play("violins",t-.041,key,g-3.49,length+.04,tail=.28,shape=2.34,room=.79)
            if length>=1.35 and not quiet:
                play("flute",t+.012,key+12 if key<71 else key,g-7.22,length*.95,room=.78,shape=1.04)
        if p>=.8 and length>1.1:
            play("horn",t-.04,low,g-5.61,length,tail=.45,shape=2.86,room=.79)
            if bar in (6,9,58,77,84,109,111,112,114,118):
                pl.play_note("trumpet",t*beat,key-12 if key>76 else key,
                             g-12.4,beat*length,room=.86)
    # The lower voices take the opening theme under the last ascent,
    # four beats to every two in the first statement.
    for beat_no,key,d in [(0,50,3),(3,52,1),(4,54,3),(7,57,1),(8,62,6),
                          (16,64,3),(19,62,1),(20,57,4)]:
        play("cellos",436+beat_no,key,-26.3,d,tail=.48,room=.86,shape=2.63)


def rhythm():
    # Continue August's short bows over its closing D. Ease from its
    # 138 BPM to the new 144 in one bar. The same pickup joins the proof
    # to the tape machine as the last page comes across the lens.
    for j in (0,58):
        for k,n in enumerate((50,45,50,50,50,45,50,45)):
            off=k*.5-4
            t=4*j+off*(1+.022*(off/4)**2 if j==0 else 1)
            g=-29.65+1.93*(k in (0,3,6))+min(0,k-4)*1.36
            play("short-cellos",t-.011,n,g,.37,tail=.093,room=.41)
            play("short-violas",t+.01,(62,57,64,66,57,64,69,66)[k],
                 g-2.21,.36,tail=.11,room=.53)
            if k in (3,6):
                pl.kettles(t*beat,45 if k==3 else 38,-32.4,True)
        play("cellos-soft",j*4-3.65,50,-27.94,4.31,attack=.49,shape=2.14,room=.64)
        play("violas",j*4-3.47,66,-28.71,3.82,attack=.45,shape=2.61,room=.79)
        pl.drum("BDrumNewhit_v4_rr2_Sum",(j*4-2)*beat,-28.5,.04,.41,.59,-2.21,.46)
    for bar,chord in zip(bars,chords):
        bass,low,fifth,root,a,b,high=nav.orch.names[chord]
        for k in range(8):
            t=bar*4+k*.5
            if (bar==119 and k>=2) or (bar==21 and k>=6):
                break
            p=intensity(t/4)
            level=-32.44+6.47*p+(.72,-1.7,-1.22,.57,-1.83,-1.12,.25,-1.8)[k]
            primary=(low,fifth-12,low,root-12,low,fifth-12,root-12,fifth-12)[k]
            answer=(root,fifth,a,b,fifth,a,high,b)[k]
            play("short-cellos",t-.012,primary,level,.37,tail=.086,room=.39)
            if p<.66:
                play("piano-soft",t+.007,answer-12,level-3.2,.58,room=.47)
            else:
                play("short-violas",t+.011,answer,level-1.95,.346,tail=.096,room=.46)
                if 12<=bar<18 or 58<=bar<=61 or 101<=bar<=105:
                    play("plucked-violins",t+.02,answer+12,level-4.38,.5,room=.6)
            if p>.85 and (bar>=74 or k in (2,5,7)):
                play("short-violins",t+.249,answer+12,level-5.93,.242,
                     tail=.067,room=.53,pan=-.25 if k%2 else -.47)
        if bar in (3,7,11,20,60,76,81,86,100,108,113):
            for i,n in enumerate((low-12,fifth-12,root-12,a-12,b-12,high-12,root,a,b,high)):
                q=(i+1)/10
                play("harp",4*(bar+1)-1.81*(1-q)**1.17,n+12,-34.7+5.1*q,
                     1.64,room=.88,pan=-.33+.63*q)


def strings():
    for bar,name in zip(bars,chords):
        bass,low,fifth,root,a,b,high=nav.orch.names[name]
        t=bar*4
        p=intensity(bar)
        db=-34.1+5.72*p
        growth=1.32+7*(intensity(bar+1)-p)
        for inst,n,trim,shift in [
                ("contrabass-soft" if p<.67 else "contrabass",bass,1.6,-.081),
                ("cellos-soft",fifth,-.25,.024),("violas-soft",root,-1.3,-.05)]:
            play(inst,t+shift,n,db+trim,4.075,tail=.57,attack=.24,shape=growth)
        play("piano-soft",t,bass,db+.49,3.62,room=.46)
        if p>.56:
            play("violins-soft",t+.051,b,db-2.75,4,attack=.24,shape=growth)
        if p>.73:
            play("cellos",t-.063,low,db-1.83,4.03,tail=.56,room=.64,shape=growth)
            play("violins-soft",t+.044,high+12,db-5.63,4.08,attack=.31,room=.83,shape=growth)
        if p>.91:
            play("horn",t+.03,root if root<=61 else root-12,db-3,
                 4.02,tail=.6,attack=.25,room=.88,shape=3.01)
            play("violas",t+.04,a,db-2.55,3.97,tail=.56,attack=.28,room=.74,shape=3.11)


def percussion():
    for bar,chord in zip(bars,chords):
        bass,low,fifth,*_=nav.orch.names[chord]
        t=bar*4
        p=intensity(bar)
        g=-29.12+6.52*p
        if bar in (4,8,18,58,74,82,87,101,109,112,117,119):
            v="mf" if bar in (8,112,119) else "mp"
            pl.play(nav.orch.recordings/"Percussion"/f"cymbal-crash1_{v}_rr1.wav",
                    t*beat,g-12.41,-.18,.98,2.23,-.91,.006,.74)
        for k,v in [(0,0),(2,-2.15),(3.5,-6.86)]:
            if k and (p<.53 or bar in (21,119) or (k>3 and bar%2==0)):
                continue
            hit=6 if p>.65 else 4
            when=(t+k)*beat
            pl.drum(f"BDrumNewhit_v{hit}_rr{1+(bar+int(k>0))%2}_Sum",
                    when,g+v,.03,.47,.62,-2.52,.52)
            if p>.57:
                pl.kettles(when,fifth if k else bass,g+v-4.31,k!=0)
        if p>.72 and bar!=119:
            for k in [0,3,6]:
                pl.drum(f"BDrumNewhit_v3_rr{1+(bar+k)%2}_Sum",(t+.5*k)*beat+.005,
                        g-6.34-.23*k,-.15,.09,.21,3.03,.25)
        if bar in (3,7,11,17,57,73,77,81,85,100,108,111,114,118):
            for k in range(4):
                pl.kettles((t+2+k*.5)*beat,low if k%2 else fifth,g-12.8+1.89*k,True)


def perform():
    t=np.array(knots)*4*beat
    performance=s.a.perform(-2,duration,[(920,melody),(921,strings),(922,rhythm),(923,percussion)],
                            t,np.interp(energy,[.31,1.13],[.8,1.21]))
    mid=performance.mean(axis=1)
    side=performance[:,0]-mid
    sub=signal.sosfiltfilt(signal.butter(2,177,fs=sr,output="sos"),side)
    side=.955*(side-.85*sub)
    performance[:,0],performance[:,1]=mid+side,mid-side
    lu,_,peak=nav.o.meter(nav.raw,performance.astype("<f4").tobytes())
    print("New movements",lu,"LUFS",peak,"dBTP")
    return performance*s.amp(-18.68-lu)

if __name__ == "__main__":
    nav.stem.mkdir(exist_ok=True, parents=True)
    np.save(nav.stem / "overture.npy",perform())
