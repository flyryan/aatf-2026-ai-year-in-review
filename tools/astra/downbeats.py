# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Transfer the three wooden taps to skin, felt and the kettles."""
import numpy as np
from pit import Pit, load, july
from pulse import beat, sr, fade
from strings import chord

kit = july.parent / "kit/Samples"
drums = {
    "foot": "kick_24/kick/kick/k",
    "upper": "tom_14/center/cl/t14",
    "lower": "tom_18/center/cl/t18",
    "brush": "snare_14/brush/top/sn_b",
}


def hand(pit, q, name, db, v, stereo, turn, damping, late=0, space=.43):
    wav = kit / f"{drums[name]}_vl{v}_rr{1+turn%4}.wav"
    wave, centre = load(wav)
    take = wave[:round(damping*sr)]
    take = take*fade(np.arange(len(take))/sr,.0007,damping*.58)[:,None]
    pit.play(q, take, db, stereo, space, centre/sr-late)


def timpani(pit,q,key,db,turn,short=False):
    while key<42:
        key+=12
    while key>54:
        key-=12
    kettle, pitch = min(enumerate((46.9,49.65,52.33),2),key=lambda p:abs(p[1]-key))
    v = 3 if db < -30 else 4
    name=f"Timpani/Timpani{kettle}_Hit_v{v}_rr{1+turn%2}_Sum"
    pit.drum(name,q,db,pitch=key-pitch+.041*(-1)**turn,seat=.152,
             damping=.65 if short else 1.07,space=.713,lean=pit.rng.normal(0,.005))


def step(pit):
    # Low felt under the strings. The pedal reinforces only the front of
    # the pressure wave. Make room for the two close passes of the train.
    pressure = [
        -32,None,None,None,None,-34,  -28,-30,-27,-29,
        -24,-26,-24,-26,-25, -26,-24,-24,-26,None,
        None,None,-23,None,-26,-25, -28,-27,-23,-25,-26,None,
        None,None,-33,-29, -25,-26,
    ]
    for i,db in enumerate(pressure):
        if db is None:
            continue
        offbeats = i in (6,7,8,9,10,11,12,13,14,15,16,17,24,25,26,27,28,29,30,35,36,37)
        for j,b in enumerate([0,2] if offbeats else [0]):
            q,g = 4*i+b, db-2.58*j
            if i==26 and j:
                continue
            strike = 7 if g>=-24 else (5 if g>=-28 else 3)
            take = 1+(i+j)%2
            pitch = -2.75+pit.rng.uniform(-.37,.31)
            pit.drum(f"BDrumNewhit_v{strike}_rr{take}_Sum",q,g,pitch=pitch,seat=.041,
                     lean=.003,space=.66,damping=.81 if i!=22 else 1.868)
            if i in (10,11,12,13,14,15,16,17,24,25,27,28,29,30,35,36,37):
                hand(pit,q,"foot",g-3.88,10 if not j else 7,0.,i*3+j,.28,-.006,.196)
            if not j and i in (9,10,12,14,16,17,18,22,24,25,27,28,29,30,35,36,37):
                timpani(pit,q,chord(i)[0],g-5.36,i)
        if i in (10,11,12,13,14,15,16,17,24,25,27,28,29,30,35,36,37):
            # The bow accents are 3 + 3 + 2 over the low drum.
            turn = i%2
            hand(pit,i*4+1.5,"upper",db-6.52,5,-.23,i+turn,.46,.007)
            hand(pit,i*4+3,"lower",db-4.41,5,.31,i+1,.51,.004)
            if i in (10,12,13,16,24,25,28,29,36):
                hand(pit,i*4+2,"brush",db-13.92,6,.058,i,.288,.009)


def roll(pit):
    # Recapitulate the three pencil taps before the biggest entrances.
    for bar, db in [(5,-35),(9,-30.2),(13,-33.4),(17,-31),(21,-34),(23,-31),
                    (25,-32),(27,-27.5),(35,-30.4)]:
        k = chord(bar)[1]
        for j,(offset,trim) in enumerate(((2,-1.),(3,-.269),(3.5,.886))):
            q=bar*4+offset
            key = k + (7 if j<2 else 0)
            timpani(pit,q,key,db+trim,j+bar,True)
    for bar in (9,17,27):
        for j in range(5):
            hand(pit,4*bar+1.75+.25*j,"upper" if j<3 else "lower",
                 -39+j*1.59,5,.13*j-.22,j+3,.385,.011)


def bronze(pit):
    # Suspend a cymbal over the first light and over the high-water mark.
    # The printed alignment is the crest of the recording, not its onset.
    for bar,loud,db,rate in [(6,False,-40,.926),(10,False,-36.5,1.08),
                              (18,False,-38,1.19),(22,False,-34.1,.862),
                              (28,True,-35.1,1.07),(36,False,-37.5,1.1)]:
        crest, centre = (6.95,5.159) if loud else (1.2,.714)
        q=4*bar-(crest-centre)/(beat*rate)
        name="susCymb1-cresc-"+("Long" if loud else "Short")+"_v1"
        pit.drum(name,q,db,pitch=12*np.log2(rate),seat=.284,damping=(crest+2.43)/rate,space=.891)
    for i,(bar,v,db) in enumerate([(10,"mp",-36),(15,"pp",-40),(22,"mf",-34.93),
                                    (24,"pp",-38),(28,"mf",-35.2),(36,"mp",-38)]):
        pit.drum(f"cymbal-crash1_{v}_rr{1+i%2}",bar*4,db,seat=-.223,
                 pitch=-.4-.316*i,damping=2.67,space=.81)


def performance(**options):
    p=Pit(221206, **options)
    step(p)
    roll(p)
    bronze(p)
    return p


if __name__=="__main__":
    performance().record("Downbeats",level=.454)
