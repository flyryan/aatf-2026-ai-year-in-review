"""A drum machine and a detuned saw for one turn of the music box."""
import numpy as np
from scipy import signal

from pulse import band, fade, hz, sr, time, unit


def stereo(a):
    return np.column_stack((a,a)) if a.ndim == 1 else a


def kick():
    t = time(.31)
    pitch = 47+118*np.exp(-t*31)+190*np.exp(-t*210)
    body = np.sin(2*np.pi*np.cumsum(pitch)/sr)*np.exp(-t*9.2)
    return stereo(unit(np.tanh(2.1*body)*fade(t,.001,.05)))


def clap(rng):
    t = time(.23)
    env = np.exp(-t*21)
    for late in (.011,.023):
        env += np.where(t>late,np.exp(-(t-late)*95),0)
    return stereo(unit(band(rng.normal(size=len(t)),880,6400)*env*fade(t,.001,.05)))


def hat(rng, length):
    t = time(length)
    return stereo(unit(band(rng.normal(size=len(t)),7200,15500)*np.exp(-t*3.6/length)*fade(t,.0007,length*.2)))


def saw(keys, length, bright, attack=.004, voices=5):
    # Sum partials below the filter instead of filtering a naive ramp, so the
    # top notes don't alias. Each side hears a different set of the voices.
    t = time(length)
    out = np.zeros((len(t),2))
    cutoff = bright*(.42+.58*np.exp(-t*5.5))
    for key in keys:
        for v,cents in enumerate(np.linspace(-11,11,voices)):
            f = hz(key)*2**(cents/1200)
            wave = np.zeros_like(t)
            for m in range(1,min(48,int(15000/f))+1):
                level = 1/(m*np.sqrt(1+(m*f/cutoff)**4))
                wave += level*np.sin(2*np.pi*m*f*t+v*1.7*m)
            side = v/(voices-1) if voices>1 else .5
            out += wave[:,None]*[np.cos(side*np.pi/2),np.sin(side*np.pi/2)]
    return unit(out*fade(t,attack,min(.05,length*.3))[:,None])
