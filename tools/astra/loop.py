# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""A one-bar turn back to the opening, for the repeatable short alone."""
import numpy as np

from concert import chairs
from acoustics import bend
from mix import balance, read, ride, orchestra, city
from pit import gain, length, lead_in
from projector import performance as machine
from pulse import duration, frames, beat, sr, save, ramp, time

period = duration+4*beat
end = frames(lead_in+period)
start = frames(lead_in)


def take():
    # The ordinary print runs on into the next chapter. Make a second
    # take that releases the B minor seventh under the returning D major.
    # The real tails must sound over the next lap, across the splice.
    x = read("Production", length)
    i = start+frames(duration)
    x[start:i] -= read("Projector", duration)*gain(city["Projector"])
    x[i:] = 0
    x[start:end] += machine(loop=True)*gain(city["Projector"])
    for name, play, level, room in chairs:
        if name == "Windows":
            part = read(name+"-full", length)
        else:
            print("Playing", name, "to the repeat",flush=True)
            part = play(stop=period/beat).hall(level=level,size=room)
        x += ride(part,orchestra[name],lead_in)
    return balance(x)


def repeat(x):
    # Add the tails across the edit. The entrance contains the bow changes
    # and wind-up to beat one. The other side contains only the release.
    result = x[start:end].copy()
    post = x[end:]
    result[:len(post)] += post*ramp(np.arange(len(post))/sr,1.59,1.01)[:,None]
    result[-start:] += x[:start]*ramp(time(lead_in),0,.15)[:,None]
    # A looping player traverses the joint. A one-shot player stops here.
    # Find a quiet cut in both ears within a millisecond. Move that part
    # of the bow stroke gently, leaving every picture cue on its sample.
    n = frames(.001)
    pair = np.r_[result[-n-1:],result[:n+1]]
    centres = .5*(pair[:-1]+pair[1:])
    i = np.argmin(np.sum(centres**2, axis=1))
    side = frames(.226)
    u = (np.arange(-side,side)+.5)/sr
    window = .5+.5*np.cos(np.pi*u/.226)
    around = np.r_[result[-side-2*n:],result[:side+2*n]]
    local = bend(around,(np.arange(len(u))+2*n+(i-n)*window)/sr)
    local -= centres[i]*ramp(abs(u),.0026,0)[:,None]
    result[-side:],result[:side] = np.split(local,2)
    return result


def check(x):
    assert x.shape == (frames(period),2)
    assert np.isfinite(x).all() and abs(x).max() < .876
    assert len(x)%1024 == 0
    # Compare the splice with the surrounding waveform, in both ears.
    d = np.diff(np.r_[x[-2048:],x[:2048]],axis=0)
    assert abs(x[[0,-1]]).max() < .012
    assert np.all(abs(d[2047]) < 4.2*np.std(d,axis=0))
    chapter = read("City",duration)
    # A bow begins just over 100 ms before the repeat bar. The full
    # program holds it one bar longer, changing the player’s attack.
    common = slice(frames(lead_in),frames(duration-.14))
    assert abs(x[common]-chapter[common]).max()<1e-6
    print("The two scores agree through the last frame line. Repeat at",len(x),"samples.")


if __name__ == "__main__":
    x = repeat(take())
    check(x)
    save("Loop",x)
