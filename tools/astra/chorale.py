# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""A reply from the windows. See art/astra/music.md for VocalSet credits."""
from functools import lru_cache
from io import BytesIO
from zipfile import ZipFile
import re
import warnings

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d

from pit import Pit, concert, gain
from pulse import ramp, fade, frames, beat, sr


@lru_cache(maxsize=4)
def folders(part):
    archive = ZipFile(concert/f"{part}.zip")
    bank = {}
    for path in archive.namelist():
        m = re.fullmatch(r"samples/./._(ah|oh|ee|eh|oo)_(p|mf|f)_([A-G])(s?)(\d)\.wav",path)
        if m:
            key = 12*(int(m[5])+1)+"C D EF G A B".index(m[3])+len(m[4])
            bank.setdefault((m[1],m[2]),{})[key] = path
    return archive, bank


@lru_cache(maxsize=12)
def breath(part, vowel, voice, key):
    archive, book = folders(part)
    singers = book[vowel,voice]
    root = min(singers,key=lambda n:abs(n-key))
    with warnings.catch_warnings():
        warnings.simplefilter("ignore",wavfile.WavFileWarning)
        rate, wave = wavfile.read(BytesIO(archive.read(singers[root])))
    a = signal.resample_poly(wave.astype(float), sr, rate, axis=0)
    intensity = uniform_filter1d((a*a).mean(axis=1),frames(.067))
    ref = np.percentile(intensity,93)
    start = np.argmax(intensity>ref*.162)
    return a/np.sqrt(ref), start, root


def line(pit,q,parts,beats,db,vowel,dynamic,change=0,one_breath=""):
    for j,(letter,key) in enumerate(zip("BTAS",parts)):
        if not key:
            continue
        x, start, k = breath(letter,vowel,dynamic,key)
        u = 2**((key-k+pit.rng.normal(0,.011))/12)
        tied = letter in one_breath
        pre = .146 if tied else .31
        offset = max(0,start+frames((.472 if tied else .041) - pre*u))
        n = min(int((len(x)-offset-3)/u), frames(beats*beat+pre+.393))
        where = offset + np.arange(n)*u
        base = where.astype(int)
        note = x[base]+(x[base+1]-x[base])*(where-base)[:,None]
        t = np.arange(len(note))/sr
        env = fade(t,.23 if tied else .381,.513)
        env *= gain(change*(ramp(t,.14,beats*beat)-.5))
        pan=(.304,.48,-.38,-.585)[j]
        pit.play(q,note*env[:,None],db-j*.39,pan,1.058,pre+pit.rng.normal(0,.018))


def performance():
    p=Pit(5611)
    # Close vowels under the glass. Two voices continue the breath
    # over the surface as the upper lights come together.
    line(p,82,(0,57,64,0),5.87,-35.7,"oo","p",6)
    line(p,88,(0,57,69,74),5.9,-32.6,"oh","mf",2.9,"T")
    line(p,94,(0,0,66,0),1.85,-32.3,"oh","mf",-1,"A")
    line(p,96,(43,59,67,74),3.9,-32,"oh","p",-1,"AS")
    line(p,100,(42,57,66,76),3.84,-32.8,"oo","mf",-3.7,"BTA")
    # The growing lights have a breath of their own. Let the whale
    # sing the first note unaccompanied by voices.
    line(p,108,(45,55,62,0),2.7,-34.9,"oh","mf",2.4)
    line(p,113,(0,57,66,74),2.95,-30.2,"ah","mf",2.1)
    line(p,116,(47,54,62,78),3.92,-29.6,"ah","mf",1.6,"TAS")
    line(p,120,(43,59,67,76),3.81,-29.9,"ah","mf",-1.4,"BS")
    line(p,124,(45,57,66,74),3.75,-32,"oh","mf",-6.2,"TA")
    return p


if __name__ == "__main__":
    performance().record("Windows",size="river",level=.766)
