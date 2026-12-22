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

chapter = read(out/"City.wav", 2)
assert chapter.shape == (frames(duration),2)
assert abs(chapter).max() < .876
assert not np.any(chapter[[0,-1]])
check(dest)
for target in [dest, *map(Path,sys.argv[1:])]:
    output = read(target, 2)
    loop=target.name.endswith("-Loop.mp4")
    master=read(out/"Loop.wav", 2) if loop else chapter
    assert output.shape == master.shape, (target,output.shape)
    events=hits
    if loop:
        from loop import check as check_loop
        check_loop(master)
        d=np.diff(np.r_[output[-2048:],output[:2048]],axis=0)
        assert np.all(abs(d[2047])<4.2*np.std(d,axis=0)), "Click at repeat"
        assert abs(output[[0,-1]]).max() < .025
        events=dict(hits, latch=[58.4])
    shifts=[]
    for group,times in events.items():
        for at in times:
            window = slice(frames(at-.05),frames(at+.14))
            x,y = (w[window].mean(axis=1) for w in (master,output))
            assert (np.mean(x*x)**.5) > .002, (at, group)
            delay = np.argmax(signal.correlate(x,y,mode="same")) - len(x)//2
            shifts.append(abs(delay))
            assert abs(delay)<4, (at,group,delay)
            assert np.corrcoef(x,y)[0,1]>.968, (at,group)
    print(f"{target.name}   {len(shifts)} cue windows, max offset {max(shifts)} samples")
