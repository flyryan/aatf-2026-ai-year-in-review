"""Ride a crest into the well, break the surface and circle the rail."""
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy import signal

here = Path(__file__).resolve().parent
library = here.parent / "art/september/foley"


def crossing(f, fx):
    cues = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", str(here/"navier-portal.mjs"), "--export"
    ]))
    start, opening, through, surface, settled = (
        cues["marks"][name] for name in ("start", "open", "through", "surfaceTime", "settled")
    )
    sr, band, ease = fx.sr, fx.filter_band, fx.ease
    t = start + fx.seconds(settled+.5-start)
    steps = [row["t"] for row in cues["wide"]]

    def path(key):
        a,b = [np.array([frame[key] for frame in cues[k]]) for k in ("wide","phone")]
        return np.interp(t,steps,(a+b)*.5)

    def rise(a,b):
        return ease((t-a)/(b-a))

    def envelope(*marks):
        env = np.zeros(len(t))
        for (a,lo),(b,hi) in zip(marks,marks[1:]):
            env += (hi-lo)*rise(a,b)
        return env

    def unit(x):
        return x/np.std(x)

    def field(name, position, lo, hi):
        take = fx.read(str(library/name))
        x = np.interp(position*sr,np.arange(len(take)),take,left=0,right=0)
        x *= ease(position/.026)*ease((len(take)/sr-position)/.046)
        return band(x,lo,hi)

    def send(x, gain, side=0, room=.13):
        f.add(start,x,gain,side,.052,.17,room)

    def pressure(x, frequency, q):
        return unit(signal.lfilter(*signal.iirpeak(frequency,q,fs=sr),x))

    # The near wall carries spray. The pressure in the well stays centred.
    crest, height, air = path("crest"), path("pos"), path("air")
    speed = -np.gradient(height)*sr
    speed = np.maximum(speed,0)/speed.max()
    fall = path("depth")
    deep = rise(opening-.06,through+.10)*(1-air)
    travel = np.cumsum(.53+.33*fall+.77*speed)/sr
    near = np.sqrt(.5+.5*np.clip(crest,-1,1))
    water = field("river",6.98-travel,115,6550)
    rush = unit(f.air(t,94,1370))
    flow = unit(band(water,182,2100))+.42*rush
    body = unit(field("current",.02+travel*.76,44,516))
    grow = envelope((start,0),(26.2,.26),(28.58,.63),(opening,1),
                    (through,.52),(surface+.07,.32),(surface+.98,0))
    send((.73*body+.51*unit(band(rush,49,463))+.41*pressure(rush,146.83,3.8))*grow,-25.1)
    comb = envelope((start,0),(26.51,.19),(28.19,.53),(opening-.09,1),
                    (through,.63),(surface-.12,.40),(surface+.11,0))
    send(flow*comb*(.53+.63*speed)*(1-.68*deep),-23.9,.91*crest,.17)
    # A bright breaking edge and a softer return from the opposite wall.
    edge = field("spray",1.99-(travel-2.5)*.48,833,7680)
    send((unit(edge)*.52+.58*unit(water))*comb*(.61+.39*near)*(1-.96*deep),
         -26.4,.93*crest)
    back = field("river",.12+travel*.86,274,3190)
    send(unit(back)*comb*(.87-.51*near)*(1-.87*deep),-29.8,-.65*crest,.27)

    # Pass through the submerged opening. Keep moving water audible
    # below the surface, where the fine high spray is occluded.
    wet = envelope((opening-.41,0),(opening+.05,.54),(through,1),
                   (surface-.18,.74),(surface+.05,0))
    bubbles = field("drops",.06+(t-opening+.45)*1.37,137,2170)
    bend = 1-.57*rise(opening+.02,through)
    pressure_wave = field("current",.6+(t-opening+1.8)*1.2,55,752)
    send((.58*unit(pressure_wave)+.67*pressure(body,220,4.3))*wet,-23.8,.21*crest,.09)
    send(unit(bubbles)*wet,-27.3,.58*crest,.11)
    lens = field("river",1.63+(t-opening)*1.22,118,2693)
    send((unit(lens)+.58*pressure(rush,440,2.7))*wet*bend,-26.4,.78*crest)

    # Let the high frequencies return as the glass clears. The wake
    # moves left as the camera crosses the rim of the pool.
    pool, orbit, distance = path("pool"), path("orbit"), path("distance")
    skin = envelope((surface-.25,0),(surface+.015,1),(surface+.21,.66),
                    (surface+.60,.24),(surface+1.39,0))
    peel = field("spray",.052+(t-surface)*1.13,187,9100)
    wash = field("river",.71+(t-surface)*1.51,73,2280)
    send((unit(peel)*.42+unit(wash)*.52)*skin*(.18+.82*air),-22.2,.56*pool,.21)
    send(field("current",1.66+(t-surface),77,703)*skin,-25.1,.17*pool,.08)
    retreat = field("river",4.17+(t-surface)*.81,136,5770)
    send(retreat*air*(1-rise(settled-.49,settled+.32))/(1+.64*distance),
         -29.7,.82*pool,.20)

    # Bank around the observer. The near post passes on the right while
    # the water recedes on the left. Track actual tangential velocity
    # and angular displacement without triggering another impact.
    velocity = np.hypot(np.gradient(path("x")),np.gradient(path("z")))*sr
    velocity /= velocity.max()
    spin = abs(np.gradient(path("yaw")))*sr
    spin /= spin.max()
    bow = np.sin(np.pi*orbit)
    slip = f.air(t,81,1683)
    skirt = field("river",2.94+(t-surface)*.86,367,3340)
    side = -.81*np.cos(np.pi*orbit)
    sweep = .38*velocity+.38*spin+.24*bow
    send((unit(slip)*.97+.30*unit(skirt))*sweep**1.54,-26.6,side,.25)
    send((pressure(slip,293.66,6)+.66*pressure(slip,440,4))*sweep,-30.1,side*.62,.26)
    # Let the last reflection carry into the first glow of the field.
    rim = np.exp(-((distance-1)/.67)**2)*air
    send((unit(f.air(t,762,3781))+.62*unit(skirt))*rim,-30.2,.66-.82*orbit,.21)
