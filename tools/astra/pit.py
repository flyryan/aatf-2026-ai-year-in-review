"""Players can breathe around the fixed pulse of the photographed objects."""
import numpy as np
from scipy import signal

from acoustics import air
from players import sample, july, concert, load
from pulse import beat, bus, duration, sr, frames, put, save, fade, ramp

lead_in = 4*beat
overlap = 8*beat
length = lead_in + duration + overlap

# Left to right in the hall. The harp by the audience plays separately
# from the strings of the bridge that pass the camera overhead.
pan = {
    "bass": .12, "cello": .29, "viola": -.055, "violin": -.38, "tremolo": -.47,
    "trumpet": .115, "trombone": .305, "tuba": .145, "horn": -.214,
    "flute": -.23, "clarinet": .136, "oboe": -.113, "bassoon": .244,
    "harp": .36, "piano": -.105, "felt": -.105,
}


def gain(db):
    return 10.**(db*.05)


def slow(name):
    return name not in ("harp","piano","felt") and not name.endswith(("-sp","-pizz"))


def player(name, pitch, length, release, slur, variant, cents, glide):
    # Each string section has its own time to speak. Start the bow before
    # the beat, shorten the articulation for two notes in the same bow.
    key, recording, attack = sample(name, pitch, variant)
    speed = 2**((pitch-key+cents*.01)/12)
    delay = attack/(sr*speed)
    if slow(name):
        pre = min(.149, length*.38, delay+.026) if not slur else min(.091, length*.35)
        start = max(0, delay-pre+.013)
        if slur:
            start += .403+.085*(variant%4)
        rise = min(length*.32, pre+.051 if slur else .115)
        tail = min(length*.58, .217 if slur else .249)
    else:
        pre = min(delay,.079)
        start = max(0., delay-pre-.003)
        rise = .004
        tail = min(length*.74, .154)
        if name in ("piano","felt","harp"):
            tail = .372
            rise = .001
    if release is not None:
        tail = release
    n = min(frames(pre+length+tail), int((len(recording)-8)/(speed*1.007)-sr*start))
    if n < frames(min(.094, length*.65)):
        raise ValueError(f"Short sample for {name} {pitch} at {length:.2f}s")
    # Local rubato only. No cyclic pitch LFO or sustain loops. A small
    # approach from the preceding pitch is appropriate on a connected slur.
    t = np.arange(n)/sr
    curve = (2**(glide/1200)-1)*.029*(1-np.exp(-t/.029))
    index = (t+start+curve)*(sr*speed)
    base = index.astype(int)
    frac = (index-base)[:,None]
    voice = recording[base] + (recording[base+1]-recording[base])*frac
    env = fade(t, rise, min(tail, t[-1]*.57))
    if slow(name):
        # Establish the dynamic from this stroke, preserving changes
        # within it and relative weight across soft and strong takes.
        ref = np.sqrt(np.mean(voice**2))
        env *= .34 + .66/np.clip(ref, .295, 1.04)
    return pre, voice*env[:,None]


class Pit:
    def __init__(self, seed, stop=np.inf):
        self.stop = stop
        self.dry = bus(length)
        self.room = bus(length)
        self.rng = np.random.default_rng(seed)
        self.last = {}

    def play(self, q, sound, db, x=0., space=.63, start=0.):
        if q >= self.stop:
            return
        t = lead_in + beat*q - start
        level = gain(db)
        put(self.dry,t,sound,level,x)
        put(self.room,t,sound,space*level,.63*x)

    def note(self, name, q, pitch, db, beats, *, release=None, lean=0., slope=0.,
             space=.64, seat=None, slur=False, glide=0., cents=0.):
        chair = name.split("-")[0]
        long = slow(name)
        rng = self.rng
        variant = self.last.get(name, int(rng.integers(12))) + 1
        self.last[name] = variant
        # Release any bow that would tie over the repeat. Rests beyond
        # the repeat still count as takes so the players before it keep
        # their original seats, articulation, breath and intonation.
        if q < self.stop < q+beats:
            beats = self.stop-q-.13
        delay, sound = player(name, pitch, beats*beat, release, slur, variant,
                              cents+rng.normal(0, 1.21 if long else .53), glide)
        if long:
            u = np.arange(len(sound))/(len(sound)-1)
            contour = slope*(ramp(u, .09, .86)-.5)
            contour += 1.17*np.sin(np.pi*u)-.9
            sound *= gain(contour)[:,None]
        db += rng.uniform(-.41,.39)
        x = (pan[chair] if seat is None else seat)+rng.normal(0,.012)
        # A bass or solo reed can be much wider than its chair in the
        # original recording. Anchor the player before the room opens up.
        centre = sound.mean(axis=1,keepdims=True)
        width = .23 if pitch<42 else (.82 if chair in ("violin","viola","cello","tremolo") else .49)
        sound = centre + (sound-centre)*width
        jitter = rng.normal(0,.0055 if long else .0037)
        self.play(q, sound, db, x, space, delay-lean-jitter)

    def drum(self, name, q, db, *, pitch=0., seat=.03, damping=None, space=.45, lean=0.):
        folder = concert if name.startswith("susCymb1-cresc-Long") else july
        recording, delay = load(folder / "Percussion" / f"{name}.wav")
        speed = 2**(pitch/12)
        duration = (len(recording)-4)/(sr*speed)
        span = min(duration, damping or duration)
        t = np.arange(int(span*sr))/sr
        index = t*(sr*speed)
        j = index.astype(int)
        sound = recording[j] + (recording[j+1]-recording[j])*(index-j)[:,None]
        sound *= fade(t,.001,min(.59,span*.4))[:,None]
        self.play(q,sound,db,seat,space,delay/(speed*sr)-lean)

    def hall(self, level=.48, size="stage"):
        # Let each section share reflections. Keep the room in the
        # upper strings and centre the pressure from the low strings.
        wet = air(self.room,size)
        joined = self.dry + level*wet
        mid = joined.mean(axis=1)
        side = (joined[:,0]-joined[:,1])*.5
        bottom = signal.sosfiltfilt(signal.butter(2, 153, fs=sr, output="sos"), side)
        side -= .76*bottom
        return np.column_stack((mid+side,mid-side))

    def record(self, name, **kw):
        track = self.hall(**kw)
        save(name+"-full", track)
        save(name, track[frames(lead_in):frames(lead_in+duration)])
