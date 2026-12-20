"""Spot the fireflies, the waking galleries and the dive into the pool."""
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy import ndimage, signal


def note(key):
    return 440*2**((key-69)/12)


def couriers(f, fx, wings):
    """Hinged glass wings. Flex is greatest at maximum angular velocity."""
    for i, wing in enumerate(wings):
        knots = np.asarray(wing["steps"]).T
        t = fx.seconds((len(knots[0])-1)/120)
        x, y, size, phase = [np.interp(t*120, np.arange(len(k)), k) for k in knots]
        # Keep the lag between the insects even as their wing rates change.
        stroke = np.cos(phase)
        near = size/knots[2].max()
        stroke_level = np.maximum(0, -stroke)**3 + .32*np.maximum(0, stroke)**4
        pan = np.clip(x*.94, -.94, .94)
        # Tiny vanes flex under load. The second insect answers a fifth
        # above the first. Reflections live just past the return stroke.
        pitch = note((74,81)[i])*(1+.002*stroke+.002*y)
        q = fx.tau*np.cumsum(pitch)/fx.sr
        light = np.sin(q) + .49*np.sin(2.003*q) + .25*np.sin(3.002*q)
        reed = np.zeros_like(t)
        for p in np.flatnonzero(np.diff(np.sign(np.sin(phase)))):
            dt = t[:min(len(t)-p,round(fx.sr*.18))]
            angle = fx.tau*note((86,93)[i])*dt
            glass = np.sin(angle) + .37*np.sin(2.006*angle) + .23*np.sin(3*angle)
            reed[p:p+len(dt)] += glass*np.exp(-dt*23)*fx.ease(dt/.005)*(.57-.43*stroke[p])
        # The paper-thin upper edge only moves a little air at the very
        # top of the spectrum. There is no independent pass-by effect.
        tips = f.air(t, 5100, 9300)
        at = wing["start"]
        f.add(at, near*light*(.22+.78*stroke_level), -37.2-3*i, pan, .19, .14, .19)
        f.add(at, near*reed, -32.4-2.7*i, pan, .13, .12, .25)
        f.add(at, near**1.2*stroke_level*tips, -47.2-3*i, pan, .18, .12, .08)


# Pitch classes for bars 8 to 17, grouped in keyboard order. D is common
# to the whole passage and safe to sustain through each change of chord.
chords = ((71,74,78,79,83,86,90), (71,74,78,81,83,86,90),
          (71,74,78,79,83,86,90), (69,74,78,81,86,90,93),
          (69,74,76,81,86,88,93), (71,74,76,79,83,86,90),
          (71,74,78,79,83,86,90), (69,74,78,81,86,90,93),
          (69,74,76,81,86,88,93), (71,74,78,81,83,86,90))


def glints(f, fx, events, db):
    """Overlapping filaments of light ringing in the library's dome."""
    first, last = events[0][0], events[-1][0]
    track = np.zeros((round(fx.sr*(last-first+.91)),2))
    for at, degree, octave, pan, gain in events:
        bar = at/(4*60/144)
        chord = chords[int(bar)-7]
        key = chord[degree] if bar%1 < .86 else (74,86)[int(degree>3)]
        t = fx.seconds(.86)
        phase = fx.tau*note(key+12*octave)*t
        core = np.sin(phase) + .54*np.sin(2.003*phase)*np.exp(-t*16)
        rim = np.sin(phase*1.002+.2) + .31*np.sin(3*phase)*np.exp(-t*6)
        env = fx.ease(t/.012)*fx.ease((t[-1]-t)/.17)
        light = env*gain*(core*np.exp(-t*12)+.28*rim*np.exp(-t*4.9))
        start = round((at-first)*fx.sr)
        track[start:start+len(t)] += light[:,None]*np.sqrt([1-pan,1+pan])
    gain = fx.gain(db)/max(fx.level(a) for a in track.T)
    for ch in range(2):
        dry = track[:,ch]*gain
        f.send(first,dry,ch)
        f.send(first+.103+.009*ch,dry*.31,1-ch)
        f.send(first+.223-.012*ch,dry*.17,ch)
        f.send(first+.338+.018*ch,dry*.08,1-ch)


def galleries(f, fx, lamps):
    # As a tier lights up, hear the light travel around the galleries.
    # Average visible stations in short windows weighted by range.
    on, x, distance = np.asarray(lamps).T
    start = on.min()
    t = fx.seconds(on.max()-start+1.18)
    knots = np.arange(0,t[-1]+.01,.01)
    brightness, moments = [np.histogram(on-start, bins=knots, weights=w/distance)[0]
                           for w in (np.ones_like(x),x)]
    def blur(a):
        return np.interp(t-.19,knots[:-1],ndimage.gaussian_filter1d(a,11),left=0,right=0)
    glow = blur(brightness)
    pan = np.clip(blur(moments)/np.maximum(.005,glow),-.74,.74)
    weight = np.sqrt(glow/glow.max())
    # Pick a visible lamp from each small cluster. Match the attack to
    # the lamp's rise and pan the strike to that lamp on the curved shelf.
    events = []
    rng = np.random.default_rng(173)
    for i, lo in enumerate(np.arange(start, on.max(), .081)):
        group = np.flatnonzero((on>=lo)&(on<lo+.081))
        if not len(group):
            continue
        idx = group[np.argmin(distance[group])]
        index = round((on[idx]-start+.17)*fx.sr)
        energy = .31 + .69*weight[index]
        degree = (i*2+int(rng.integers(0,3)))%5 + (2 if i>32 else 1)
        events.append((on[idx]+.12,degree,0,x[idx]*.72,energy*rng.uniform(.71,1.1)))
    glints(f,fx,events,-28.4)
    q = fx.tau*note(74)*t
    bloom = np.sin(q) + .49*np.sin(q*2.003) + .37*np.sin(q*3)
    f.add(start,bloom*weight,-36.1,pan,.39,.69,.36)


def messages(f,fx,tracks):
    """Follow visible light paths past the camera, then down to the water."""
    events = []
    for j, route in enumerate(tracks):
        start, duration = route["start"], route["duration"]
        steps = np.asarray(route["steps"])
        x, y, distance, seen = steps.T
        # The projected trajectory contains the same 3D quadratic as the
        # renderer. Sparkle where a light actually passes into frame.
        previous = -1
        for k in range(len(steps)):
            if not seen[k]:
                continue
            at = start + duration*k/(len(steps)-1)
            gain = 1/np.maximum(distance[k],2.6)**.54
            # Follow the height and direction of travel, leaving space
            # between attacks when the point is moving slowly.
            lag = .061 + .074*(1-min(1, gain*1.98))
            if at-previous < lag:
                continue
            previous = at
            arc = (y[k]+1)*1.7 + .43*np.sign(x[k])
            degree = int(np.clip(np.round(arc)+((j+k)%3)-1+int(j<4), 0, 6))
            events.append((at,degree,-int(j==6),x[k]*.8,gain))
    glints(f,fx,sorted(events),-26.2)
    # Low rotating resonance ties the streams together as the camera dips.
    t=fx.seconds(11.85)
    u=t/t[-1]
    room=np.zeros_like(t)
    for i, frequency in enumerate([146.83,220,293.66,440]):
        drive=f.air(t,39,1206)
        resonant=signal.lfilter(*signal.iirpeak(frequency,36,fs=fx.sr),drive)
        room+=resonant*(.59+.24*np.sin(u*fx.tau+i))/(1+i*.54)
    f.add(15.44,room,-33.45,(-.22,.16),1.52,2.36,.35)


def flight(f,fx):
    data=json.loads(subprocess.check_output([
        "node","--experimental-strip-types",str(Path(__file__).with_name("navier-paths.mjs")),"--export"
    ]))
    couriers(f,fx,data["wings"])
    galleries(f,fx,data["lamps"])
    messages(f,fx,data["tracks"])
