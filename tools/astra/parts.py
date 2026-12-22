# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Print the two orchestra desk faders without an AAC encoder delay."""
import json
import numpy as np

import cantabile
from lead import verify
from mix import balance, length, read, trim
from pulse import beat, duration, hits, out, pitches, sr, wavfile


def scaled(x):
    assert np.max(np.abs(x))<.96
    return x*32768


class Soloists:
    """Trace the actual cues the conductor gives the featured players."""
    def __init__(self):
        self.entries = {}

    def note(self, chair, q, pitch, level, beats, **_):
        if q * beat >= duration:
            return
        # Where two chairs double one another, keep the leading part.
        if q not in self.entries or self.entries[q][0] < level:
            self.entries[q] = (level, pitch, beats)


def score():
    verify()
    lead = Soloists()
    for passage in (cantabile.opening, cantabile.train, cantabile.lift, cantabile.release):
        passage(lead)
    line = [(q, pitch, length) for q, (_, pitch, length) in sorted(lead.entries.items())]
    # In the last answer the violin starts on high D and finishes on
    # the lower D. The blue line below it shows the animal going up.
    a = hits["song"][0]
    b = hits["song"][-1]
    descant = [pitch for q, pitch, _ in line if a <= round(q * beat, 6) <= b]
    assert descant == pitches["reply"][::-1], descant
    return line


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
    (out/"Solos.json").write_text(json.dumps(score(),separators=(",",":")))


def check():
    total=read("Music",duration)+read("Places",duration)
    original=read("City",duration)
    assert np.array_equal(total,np.rint(original*32768))
    assert np.abs(total/32768-original).max()<=1/65536
    print(f"Two faders add exactly to {total.size:,} 16-bit samples at {sr:,} Hz.")


if __name__=="__main__":
    record()
    check()
