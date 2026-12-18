# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Write a 44-bar lead sheet and separate music and effects for audition."""
from pathlib import Path
import runpy
from types import SimpleNamespace
from itertools import groupby
import subprocess

import numpy as np

here=Path(__file__).resolve().parent
score=SimpleNamespace(**runpy.run_path(str(here/'july-score.py')))
dst=score.ROOT/'working/july/orchestra'
names={score.D:'Dadd9',score.A:'A',score.G:'Gmaj7',score.Bm:'Bm7',score.Em:'Em7',
       score.F:'D/F#',score.As:'Asus4',score.B:'B7',score.E:'E',score.Cs:'C#m7',score.Fs:'F#m7'}


def notes():
    # Quantize releases only in the printed reduction. The performance
    # keeps the durations and the staggered attacks specified in the score.
    lines=[None]*704
    def insert(at,key,hold):
        start=round(at*4)
        n=round((at+hold)*4)-start
        for i in range(start,start+max(n,1)):
            lines[i]=(start,key)
    for start,phrase in score.themes:
        for at,key,hold in phrase:
            insert(start*4+at,key,hold)
    for i,key in enumerate((47,47,43,40,47)):
        insert(15*4+i*4,key+12,3.5)
    for i,key in enumerate((71,69,66,62,64,67,71,74,76,74,71,69,64,69,73,76)):
        insert(20*4+i,key,.94)
    for at,key,hold in ((0,47,2),(2,49,1),(3,50,1.8),(5,55,2),
                        (7,54,.9),(8,52,1.8),(10,55,1.62),(12,54,1.39),(13.5,59,1.91)):
        insert(31*4+at,key+12,hold)
    return lines


def abc():
    pitch=('C','^C','D','^D','E','F','^F','G','^G','A','^A','B')
    header=['X:1','T:AATF 2026 - July','M:4/4','L:1/16','Q:1/4=132',
            'V: Vocal clef=treble name="Vocal Melody" snm="Vocal"',
            'V: Ins clef=treble name="Ins Melody" snm="Inst."','K:D']
    lead=notes()
    labels={0:'intro',4:'verse',8:'chorus',11:'bridge',15:'break',20:'build',
            24:'chorus',28:'verse',31:'break',35:'build',39:'outro',44:''}
    for start,end in zip(labels,list(labels)[1:]):
        bars=[]
        for i in range(start,end):
            txt='"'+names[score.harmony[i]]+'"'
            measure=lead[16*i:16*(i+1)]
            for key,group in groupby(measure):
                n=len(list(group))
                name='z'
                if key:
                    p=key[1]
                    name=pitch[p%12]
                    if name in ('C','F'):
                        name='='+name
                    if p>=72:
                        name=name.lower()+"'"*(p//12-6)
                    if p<60:
                        name+=','*(5-p//12)
                txt+=name+(str(n) if n>1 else '')
                if key and key==measure[-1] and 16*(i+1)<len(lead) and key==lead[16*(i+1)]:
                    txt+='-'
            bars.append(txt+'|')
        header+=['% '+labels[start],'V: Vocal','Z'+str(end-start)+'|','V: Ins',''.join(bars)]
    return '\n'.join(header)+'\n'


def save(path,wav):
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac','2','-i','-',
                    '-c:a','pcm_s24le',str(path)],input=wav.astype('<f4').tobytes(),check=True)


if __name__=='__main__':
    dst.mkdir(parents=True,exist_ok=True)
    # This is the early orchestration study. The film has its own lead sheet.
    (dst/'guide.abc').write_text(abc())
    stems=score.chapter(score.music)
    save(dst/'guide.wav',stems[2*score.sr:])
    save(dst/'pickup.wav',stems[:2*score.sr])
    save(dst/'foley.wav',score.chapter(score.effects))
