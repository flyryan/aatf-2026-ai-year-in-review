# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Check the lead and recording libraries before rendering the sections."""
import numpy as np
from lead import verify
from pit import player, slow, pan
from players import register, seating
from pulse import sr

verify()
for chair in seating:
    if chair in ("glock", "bars"):
        continue
    bank = sorted(register(chair))
    assert chair.split("-")[0] in pan
    for pitch in [bank[0], bank[len(bank)//2], bank[-1]]:
        for legato in ([False, True] if slow(chair) else [False]):
            delay, x = player(chair, pitch, .36, None, legato, 1, 0., 0.)
            assert x.shape[1] == 2 and len(x) > sr/5
            assert np.isfinite(x).all()
            downbeat = round(sr*delay)
            assert abs(x[downbeat:downbeat+sr//6]).max() > .074, (chair,pitch)
            assert abs(x[0]).max()+abs(x[-1]).max() < 1e-6
print("The lead matches the animation. All desks speak and release.")
