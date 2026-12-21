"""Two eight-second phrases inside the nameplate shots.

Both cuts fall partway through the same chord, a whole tone apart.
Keep the source performances intact and match their pulse on both sides.
"""
import numpy as np

import foley
import score

sr = score.sr


class Desk:
    def __init__(self, at, seconds, city):
        self.call = at > city
        self.length = seconds
        movement = score.Movement(self.call)
        beat = 31 if self.call else 158
        origin = city if self.call else 0
        self.offset = origin+movement.at(beat)-at
        self.period = (movement.at(beat+.01)-movement.at(beat-.01))/.02
        # Start in bar 39 of Answer or bar 7 of No Push. A bar of
        # three in the middle lets us land back on the same subdivision.
        assert 0 < self.offset < self.period and seconds == 8
        assert np.isclose(self.at(19)-self.at(0),seconds)
        self.shift = movement.shift(beat//4)

    def at(self, q):
        # The derivative at each end is the incoming quarter-note length.
        speed = self.length/19
        phase = 2*np.pi/19
        return self.offset+speed*q+(self.period-speed)*np.sin(phase*q)/phase

    def play(self, voice, q, n, db, span, **kw):
        score.orch.voice(voice, self.at(q), n+self.shift, db, self.at(q+span)-self.at(q),
                         beat=1, clock=float, **kw)

    def line(self):
        # On the first visit the piano asks a question in the middle
        # register. The high strings answer it on the return to the desk.
        # Pitches as written in D, starting with the note already sounding.
        tune = [
            (-2,67),(0,66),(1,62), (2,64),(3.5,66),(4,67),
            (6,69),(7.5,66),(8,62),(9,64), (10,67),(12,69),
            (13,74),(14.5,69),(15,66),(16,64), (17,67),(19,66)
        ] if not self.call else [
            (-1,78), (1,76),(2,74),(3,69), (5,71),(7,74),(8.5,76),
            (9,78),(10,74),(11,71), (12,69),(13,74),(15,76),
            (16,79),(18,78),(20,76)
        ]
        for (q,n),(end,_) in zip(tune,tune[1:]):
            length = end-q
            if self.call:
                gain = np.interp(q, [-1,3,8,13,16], [-21.1,-22.5,-23.5,-22.7,-21.1])
                self.play("violins",q-.07,n,gain,length+.04,shape=1.83,tail=.23,room=.83)
                self.play("violas",q-.03,n-12,gain-3.9,length+.04,shape=2.1,tail=.24,room=.76)
                self.play("piano",q+.01,n,gain-3.8,length+.23)
                if length>1:
                    self.play("horn",q-.06,n-24,gain-4.4,length,tail=.25,room=.82)
            else:
                gain = np.interp(q,[-2,5,13,18],[-23.5,-24.1,-22.8,-23.8])
                self.play("piano-soft",q,n,gain,length+.34,room=.73)
                self.play("cellos-soft",q-.03,n-12,gain-2.4,length,shape=2.3,tail=.27,room=.78)
                if length>1:
                    self.play("clarinet",q-.06,n,gain-5.6,length,attack=.14,tail=.24,room=.89)

    def strings(self):
        bars = [
            (-2,"Gmaj7"),(2,"Em9"),(6,"D/F#"),(10,"Gmaj7/B"),(13,"D/A"),(17,"Gmaj7"),(21,None)
        ] if not self.call else [
            (-3,"Gmaj7"),(1,"D/A"),(5,"Bm7"),(9,"Gmaj7/B"),(12,"D/F#"),(16,"Gmaj7"),(20,None)
        ]
        for (q,name),(end,_) in zip(bars,bars[1:]):
            length = end-q
            bass,root,fifth,mid,a,b,c = score.chords[name]
            for i,(voice,key,trim) in enumerate([
                ("contrabass",bass,.8),("cellos",root,.1),("cellos-soft",fifth,-1.7),
                ("violas-soft",mid,-1.5),("violins-soft",b,-2.1)
            ]):
                if not self.call and i<2:
                    voice += "-soft"
                self.play(voice,q-.12+.045*i,key,-30.7+trim,length+.08,attack=.2,
                          tail=.34,room=.72,shape=1.9)
            self.play("piano-soft",q,bass,-31,length-.92)
            if self.call:
                self.play("violas",q+.11,a,-33.9,length,attack=.34,room=.8,shape=2.4)
                self.play("horn",q+.08,fifth,-34,length,attack=.28,room=.9)
            # Keep the 3+3+2 bowing under both phrases. Only the two
            # groups of three are played in the short bar.
            pattern = [root,fifth,root,mid-12,root,fifth,mid-12,fifth]
            high = [b,mid,fifth,a,c,b,a,mid] if name.startswith("G") else [mid,fifth,a,b,fifth,a,c,b]
            for k in range(2*length):
                t = q+.5*k
                db = -28.6+(.93,-1.92,-.74,.61,-1.49,-1.09,.39,-1.73)[k]
                if self.call:
                    self.play("short-cellos",t-.022,pattern[k],db,.34,tail=.098,room=.44)
                    self.play("short-violas",t+.018,high[k],db-1.96,.34,tail=.09,room=.57)
                    if k%3==0:
                        self.play("harp",t+.019,high[k],db-2.42,.84,tail=.32,room=.72)
                    if k%2 and (q<4 or q>=12):
                        self.play("short-violins",t+.25,high[k]+12,db-5.31,.24,tail=.073,room=.55)
                else:
                    self.play("piano-soft",t,high[k]-12,db-1.1,.87,tail=.34,room=.69)
                    if k%3==0:
                        self.play("short-cellos",t,pattern[k],db-2.4,.42,tail=.11,room=.42)

    def perform(self):
        seed = 20261123 if self.call else 20261112
        score.orch.rng.bit_generator.state = np.random.default_rng(seed).bit_generator.state
        parts = [(seed,self.line),(seed+1,self.strings),(seed+2,score.october.stage)]
        width = 1.15 if self.call else .91
        x = score.s.a.perform(-2,self.length+3,parts,[0,self.length],[width,width])
        x = x[2*sr:(self.length+2)*sr]
        score.center_bass(x)
        lu, _, _ = score.o.meter(score.october.raw,x.astype("<f4").tobytes())
        target = -18.95 if self.call else -22.2
        return score.october.july.limited(x,target-lu)

    def effects(self):
        bus = np.zeros(((self.length+2)*sr,2),dtype="f4")
        f = foley.Track(bus,20261123 if self.call else 20261112)
        # Two different points in the same room. The ventilator recedes
        # behind the glass and the quiet mechanical sound of the desk.
        for side,start in [(-.53,.14),(.55,1.49)]:
            air = foley.local("office",1,start,start+self.length,(49,3490))
            f.add(0,air,-41.6,side,.32,.35,.12)
        if self.call:
            phone(f)
        else:
            manifest(f)
        return bus[2*sr:]


def manifest(f):
    # A slow reflection catches the metal. Each sweep finds a higher
    # harmonic. The second passes over the edge of the manifest.
    for at,pitch in [(1.4,83),(4.7,86)]:
        f.gleam(at-.68,1.26,-34.7,(.02,.46),pitch-24)
        foley.pluck(f,at-.19,pitch-12,-33.8,.12)
        foley.pluck(f,at-.09,pitch-5,-32.8,.18)
        foley.pluck(f,at,pitch,-30.4,.24)
    foley.october.paper(f,4.7,-30.3,.29,.81)
    # Leave the question open. A pencil traces the route on the sheet.
    x = foley.sample("graphite",.93,.67,1.42,(362,4290))
    t = np.linspace(0,1,len(x))
    f.add(6.19,x*np.sin(np.pi*t)**2,-30.2,(.14,.38),.17,.21,.09)
    foley.pluck(f,6.7,76,-28.7,.35,"plucked-violins")


def phone(f):
    # Two physical contacts. Nothing from a telephone conversation is
    # heard. The lamps reflect the upper notes of the string harmony.
    off = foley.local("pickup",.92,limits=(121,5140))
    f.add(.8-.1053/.92,off,-26.8,.23,.035,.09,.12)
    foley.seat(f,.8,-28.7,.23,181,.049,.32)
    for at,n,db in [(1.6,76,-25.9),(4.6,73,-27.5)]:
        foley.pluck(f,at,n,db,.27)
        foley.pluck(f,at,n-12,db-1.7,.28,"plucked-violins")
        foley.seat(f,at,db-4.8,.27,foley.hz(n-24),.053,.24)
    down = foley.local("cradle",.91,limits=(96,5017))
    f.add(7.3-.1268/.91,down,-23.7,.23,.047,.27,.16)
    foley.seat(f,7.3,-26.1,.23,143,.064,.53)


def seam(original, new, frame):
    # Use the incoming bow and the moving latch as handles. Both
    # crossfades stay entirely *inside* the new eight seconds so every
    # original sample is still present. No time stretching or looping.
    n = round(sr*.276)
    ramp = score.s.smooth(np.linspace(0,1,n))[:,None]*np.pi/2
    out,into = np.cos(ramp),np.sin(ramp)
    new[:n] = out*original[frame:frame+n]+into*new[:n]
    new[-n:] = out*new[-n:]+into*original[frame-n:frame]
    return new.astype(original.dtype,copy=False)


def extend(mix, effects, inserts, city):
    # Both source tracks begin two seconds before the first picture.
    sound, isolated = [], []
    previous = 0
    for cue in inserts:
        at = cue["at"]
        frame = round((at+2)*sr)
        desk = Desk(at,cue["seconds"],city)
        fx = desk.effects()
        part = score.october.july.limited(desk.perform()+fx,0)
        sound.extend([mix[previous:frame],seam(mix,part,frame)])
        isolated.extend([effects[previous:frame],seam(effects,fx,frame)])
        previous = frame
    return np.concatenate([*sound,mix[previous:]]),np.concatenate([*isolated,effects[previous:]])
