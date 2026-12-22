# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Compare the decoded picture soundtrack with the studio master at every cue."""
from pathlib import Path
import sys
import numpy as np
from scipy import signal

from mix import check, dest
from pulse import read, out, sr, frames, duration, hits

master = read(out/"City.wav", 2)
assert master.shape == (frames(duration),2)
assert abs(master).max() < .876
assert not np.any(master[[0,-1]])
check(dest)
for target in [dest, *map(Path,sys.argv[1:])]:
    output = read(target, 2)
    assert output.shape == master.shape, (target,output.shape)
    shifts=[]
    for group,times in hits.items():
        for at in times:
            window = slice(frames(at-.05),frames(at+.14))
            x,y = (w[window].mean(axis=1) for w in (master,output))
            assert (np.mean(x*x)**.5) > .002, (at, group)
            delay = np.argmax(signal.correlate(x,y,mode="same")) - len(x)//2
            shifts.append(abs(delay))
            assert abs(delay)<4, (at,group,delay)
            assert np.corrcoef(x,y)[0,1]>.968, (at,group)
    print(f"{target.name}   {len(shifts)} cue windows, max offset {max(shifts)} samples")
