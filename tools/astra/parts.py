# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Print the two orchestra desk faders without an AAC encoder delay."""
import json
import numpy as np

from lead import tune, verify
from mix import balance, length, read, trim
from pulse import duration, out, sr, wavfile


def scaled(x):
    assert np.max(np.abs(x))<.96
    return x*32768


def record():
    master=np.rint(scaled(read("City",duration)))
    music=scaled(trim(balance(read("Orchestra",length))))
    places=scaled(trim(balance(read("Production",length))))
    band=np.rint(music)
    # Preserve the master's rounding residual in the city part. The two
    # 16-bit tracks then add exactly, even on a long hold.
    city=master-band
    assert np.max(np.abs(city-places)) < 1.02
    assert np.max(np.abs(city)) < 32767
    wavfile.write(out/"Music.wav",sr,band.astype(np.int16))
    wavfile.write(out/"Places.wav",sr,city.astype(np.int16))
    verify()
    (out/"Melody.json").write_text(json.dumps(tune,separators=(",",":")))


def check():
    total=read("Music",duration)+read("Places",duration)
    original=read("City",duration)
    assert np.array_equal(total,np.rint(original*32768))
    assert np.abs(total/32768-original).max()<=1/65536
    print(f"Two faders add exactly to {total.size:,} 16-bit samples at {sr:,} Hz.")


if __name__=="__main__":
    record()
    check()
