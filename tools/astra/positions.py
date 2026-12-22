"""Listen to projected sources in the moving city."""
from functools import lru_cache
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
from pulse import put, sr


@lru_cache(maxsize=1)
def positions():
    return json.loads(check_output(["node", str(Path(__file__).with_name("listener.mjs"))]))


def project(track, t):
    at, pan, metres = np.asarray(track).T
    return np.interp(t, at, pan), np.interp(t, at, metres)


def stationary(mix, point, at, note, gain, width=.72, rolloff=.86):
    assert point[0][0] == at
    t = at + np.arange(len(note))/sr
    pan, distance = project(point, t)
    # Pan the resonance as the source falls behind. The strike stays on
    # the visual frame. An extra speed-of-sound delay would drag the tempo.
    g = np.minimum(1.24, ((distance[0]+1) / (distance+1)) ** rolloff)
    put(mix, at, note, gain*g, width*pan)
