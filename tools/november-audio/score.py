# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Answer and No Push. One ensemble on either side of Tomorrow.

All note values in the parts are quarter beats. Times use the first
workbench frame and the first vortex frame respectively as zero.
"""
from pathlib import Path
import runpy
from types import SimpleNamespace

import numpy as np
from scipy import ndimage, signal
from scipy.interpolate import PchipInterpolator

import spire

october = SimpleNamespace(**runpy.run_path(str(Path(__file__).resolve().parents[1]/"october-orchestra.py")))
october.seats()
orch, pl, s, o, sr = october.orch, october.pl, october.s, october.o, october.sr
out = october.root / "working/november/audio"
art = october.root / "art/november/music"
out.mkdir(parents=True, exist_ok=True)

# Low bass, cello root and fifth, two inner voices and upper strings.
chords = {
    **october.notes,
    "Gmaj7/B": (35, 47, 50, 55, 59, 62, 66),
    "Gmaj7": (31, 43, 50, 55, 59, 62, 67),
    "G/A": (33, 45, 55, 59, 62, 67, 71),
    "D5": (38, 50, 57, 62, 69, 74, 81),
    "Bm9": (35, 47, 54, 59, 62, 66, 73),
    "Aadd9": (33, 45, 52, 57, 61, 64, 71),
}

# The first two bars and the three five-note entries are at 150 bpm.
# Stretch the line gently as the storm lifts. Half-second beats from
# the collapse through the chip. The last six pick up the pub's tempo.
workshop = {
    -4: -1.60, 0: -.15, 4: 1.45, 12: 4.65, 16: 6.25, 36: 14.55, 40: 16.20,
    44: 17.80, 49: 20, 57: 23.30, 60: 24.50, 66: 26.70, 76: 30.70,
    88: 35.90, 90: 36.70, 100: 40.70, 103: 42, 112: 45.50, 116: 47.35,
    129: 52.90, 139: 56.88, 146: 59.50, 152: 61.50, 159: 64.50,
    162: 65.75, 168: 68.25, 174: 70.50, 180: 73, 188: 76.5, 203: 84,
    220: 92.50, 228: 96.50, 232: 98.50, 242: 103.50, 248: 106, 252: 107.74,
}
# At the spire, bar 78 of Tomorrow starts at 164.660. The conductor
# gives us beats two, three and four before the camera leaves the city.
vortex = {
    -4: -1.34, -3: -.9125, 0: .370, 16: 7.210, 32: 14.050, 33: 14.50,
    40: 17.24, 48: 20.29, 56: 23.40, 68: 28.20, 104: 42.60,
    116: 47.40, 126: 51.40, 128: 52.20, 136: 55.40, 168: 68.20, 184: 74.60,
}

# These are bow pressures at bar lines. Do not level every bar. The
# trios in the pledge and filing must fall away from the larger tuttis.
arcs = [
    {0:.64, 1:.63, 3:.76, 4:.64, 6:.47, 8:.59, 9:.51, 11:.73, 12:.81,
     14:.84, 15:.86, 16.5:1, 17:.86, 18:.50, 19:.41, 21:.49, 22:.60,
     24:.75, 26:.86, 27:.80, 28:.91, 29:.63, 31:.68, 33:.86, 35:.94,
     36:.98, 37:.87, 38:.74, 39:.48, 41:.34, 43:.46, 44:.50, 45:.61,
     46.80:.88, 47:.76, 47.25:.44, 48:.42, 49:.49, 50:.59, 51:.74,
     52:.91, 53:1.08, 54:.98, 55:1.04, 56:.93, 57:.87, 58:.94,
     59:.79, 60:.69, 61:.51, 62:.46},
    {0:1.07, 1:.96, 3:.89, 4:.84, 5:.78, 7:.91, 8:.95, 9:.68,
     10:.57, 12:.66, 14:.82, 16:.90, 17:.91, 18:.93, 20:.84, 22:.72,
     23:.55, 25:.61, 26:.70, 27:.72, 28:.82, 29:.83, 30:.88, 31:.92,
     32:.96, 33:.92, 34:.78, 35:.57, 36:.55, 37:.75, 38:.92, 39:.98,
     40:1.02, 41:1.075, 42:1.10, 44:1.06, 46:.90},
]


class Movement:
    loudness = None                         # of the raw take in LUFS. Measured, unless a movement gives it.

    def __init__(self, second):
        self.second = second
        self.name, bpm, length = ("NoPush", 140, 46) if second else ("Answer", 150, 62)
        self.bars, self.tune = orch.read_sheet(art/(self.name+".abc"), bpm, length)
        marks = vortex if second else workshop
        self.curve = PchipInterpolator(list(marks), list(marks.values()))
        self.energy = PchipInterpolator(list(arcs[second]), list(arcs[second].values()))
        self.rise = (0, 8, 14, 18, 29, 32, 38, 42) if second else (4, 12, 16, 22, 26, 33, 37, 47, 52, 55)
        self.tutti = set(range(0, 4)) | set(range(38, 46)) if second else {16, 35, 36, *range(52, 58)}
        self.quiet = {10, 11, 12, 23, 24, 25, 35, 36} if second else {*range(18, 22), *range(39, 45), 48, 49, 61}
        # Check the principal statements against their physical actions.
        # The high D lands on the fifth grip, the marble and the first drop.
        for first, stop in ([(152,63.4)] if second else [(92,40.7), (200,85.25)]):
            phrase = [(q,n) for q,n,_ in self.tune if q>=first][:5]
            assert [n-phrase[0][1] for _,n in phrase] == [0,2,4,7,12]
            assert abs(self.at(phrase[-1][0])-stop) < .001

    def at(self, q):
        if self.second and q <= 32:
            return .37 + q*.4275
        if self.second and q >= 56:
            return 23.4 + (q-56)*.4
        if not self.second and 188 <= q <= 242:
            return 76.5 + (q-188)*.5
        return float(self.curve(q))

    def shift(self, bar):
        return 2 if self.second and bar < 10 else 0

    def voicing(self, bar):
        return tuple(k+self.shift(bar) for k in chords[self.bars[bar]])

    def play(self, voice, q, key, level, length=1, **kwargs):
        begin = self.at(q)
        orch.voice(voice, begin, key, level, self.at(q+length)-begin,
                   clock=float, beat=1, **kwargs)

    def pickup(self):
        # Scored through both fades in the earlier standalone prints.
        # The harp moves first. Let the sustained strings catch up with it.
        start = -3 if self.second else -3.5
        shift = self.shift(0)
        notes = (50,57,62,64,66,69) if self.second else (50,52,54,57,62,66)
        for i, n in enumerate(notes):
            q = start + .50*i
            self.play("harp", q, n+shift, -29.8+.77*i, .96, room=.89)
            self.play("short-cellos", q, n+shift-(12 if n>57 else 0), -29.9+.51*i, .37)
            if i > 1:
                self.play("short-violas", q+.25, n+shift, -35.4+i*.71, .23, tail=.071)
        for inst, key, db in [("violas",66,-28.4), ("cellos",50,-26.7),
                              ("contrabass",38,-28.7), ("violins-soft",74,-28.1)]:
            self.play(inst, start+.35, key+shift, db, -start+.12, attack=.22,
                      room=.81, tail=.41, shape=4.5)
        if self.second:
            self.play("horn", -2.67, 59, -27.8, 3.13, attack=.19, tail=.33,
                      room=.88, shape=3.19)
        pl.kettles(self.at(-1.05), 45+shift, -31.3, True)

    def line(self):
        """Sing through ties and longer bows. The piano can run underneath."""
        for q, written, d in self.tune:
            bar = int(q//4)
            n = written+self.shift(bar)
            energy = float(self.energy(q/4))
            base = -25.04+3.73*energy+(.65 if q%4 == 0 else -.25)
            key = n if n < 82 else n-12
            low = n if n <= 64 else n-12 if n <= 76 else n-24
            if (152 <= q < 158 if self.second else 200 <= q < 208):
                key, low = n-12, n-24
            quiet = bar in self.quiet
            broad = bar in self.tutti
            duet = (self.second and (10 <= bar < 17 or 26 <= bar < 32)
                    or not self.second and (bar < 4 or 8 <= bar < 12 or 22 <= bar < 26 or 29 <= bar < 33))
            if quiet:
                self.play("piano-soft", q, key, base-.31, d+.35, room=.73)
                self.play("cellos-soft", q-.03, low, base-2.2, d, tail=.27, room=.75, shape=1.81)
                if d >= 1.37:
                    self.play("clarinet", q-.06, key, base-5.6, d, attack=.14, room=.89, shape=2.49)
                continue
            if duet:
                # A plain, human line over the player's head switches.
                # Hand the opening statement in the cello to the oboe
                # and let the rest of the strings follow the ball.
                voice = ("oboe" if (bar%4 in (1, 2)) else "clarinet")
                if self.second and bar in (26, 27):
                    voice = "cellos-soft"
                self.play(voice, q-.05, n-12 if voice=="cellos-soft" else key,
                          base-1.27, d, tail=min(.25, .16*d), room=.73, shape=1.82)
                self.play("violas", q-.013, key, base-3.91, d+.03, tail=.24, room=.81, shape=2.19)
                self.play("piano", q+.012, key, base-2.08, d+.31, room=.64)
                if d >= .93:
                    self.play("violins-soft", q, n+12 if n<70 else n, base-4.55, d,
                              tail=.23, room=.82, shape=2.27)
                continue
            # The lead is in octaves at the largest moments. Keep the
            # whole five-note ascent together in the same horn register.
            high = n+12 if n < 69 else n
            self.play("violins", q-.07, high, base-.42, d+.04, tail=min(.27,.174*d),
                      attack=min(.125,.083*d), room=.82, shape=1.93)
            self.play("violas", q-.024, high-12, base-3.09, d+.024, tail=.22, room=.72, shape=2.31)
            self.play("piano", q+.01, key, base-2.97, d+.25, room=.65)
            if d >= .91:
                self.play("horn-forte" if broad else "horn", q-.063, low,
                          base-(2.12 if broad else 4.93), d, tail=.25, room=.85, shape=1.86)
                if broad or (bar%4 in (1, 3) and d >= 1.43):
                    self.play("flute", q+.048, high, base-7.02, d, room=.73, shape=1.47)
            if broad and d >= .93:
                self.play("violins-soft", q-.08, high, base-4.55, d+.13, tail=.31,
                          pan=.33, attack=.16, room=.93, shape=2.44)
                pl.play_note("trumpet", self.at(q), high-12, base-7.94,
                             self.at(q+d)-self.at(q), room=.96)

    def long_bows(self):
        for i, _ in enumerate(self.bars):
            q = 4*i
            e = float(self.energy(i))
            motion = float(self.energy(i+1))-e
            low, root, fifth, tenor, inner, top, high = self.voicing(i)
            base = -32.72+6.12*e
            # Carry common notes over a bar line on one bow. Never tie
            # a take past two bars or into the spire's change of key.
            parts = [("contrabass", low, .97, .16, .48), ("cellos", root, -.1, .15, .63),
                     ("cellos-soft", fifth, -1.52, .27, .72), ("violas-soft", tenor, -1.47, .22, .74),
                     ("violins-soft", top, -2.07, .23, .91)]
            for j, (name, n, level, attack, room) in enumerate(parts):
                if (j>=3 and i%2 and self.voicing(i-1)[(3,5)[j-3]]==n):
                    continue
                tie = (j>=3 and i%2==0 and i+1<len(self.bars) and self.voicing(i+1)[(3,5)[j-3]]==n)
                if j<2 and e<.58:
                    name+="-soft"
                self.play(name, q-.12+.045*j, n, base+level, 8 if tie else 4.07,
                          attack=attack, room=room, tail=.34, shape=2.1+motion*8.1)
            self.play("piano-soft", q, low, base-.26, 3.06, room=.49)
            if i in self.quiet:
                continue
            self.play("violas", q+.13, inner, base-3.47, 3.94,
                      attack=.36, room=.8, shape=3.4)
            if e>.73:
                self.play("violins-soft", q+.32, high, base-4.8, 3.61, attack=.40, pan=.34,
                          room=.91, shape=3.24)
                self.play("horn", q+.08, fifth, base-4.17, 3.97,
                          attack=.34, room=.89, shape=2.41)
            if i in self.tutti:
                self.play("trombone", q-.04, root, base-2.68, 4.02, attack=.18, room=.93, shape=2.8)
                self.play("tuba", q-.12, low, base-3.74, 4.04, attack=.21, room=.67, shape=1.61)

    def motion(self):
        # Three, three, two. The strings alternate bows under the harp.
        # The two clock hands are in canon two beats apart. In the
        # windmill, shift that figure to sixes until the sails turn.
        for i, _ in enumerate(self.bars):
            low, root, fifth, tenor, a, b, c = self.voicing(i)
            quiet = i in self.quiet
            full = i in self.tutti
            triplets = not self.second and 49 <= i < 54
            thin = not self.second and i in (47,48)
            cello = (root, fifth, root, tenor-12, root, fifth, tenor-12, fifth)
            descant = (tenor, fifth, a, b, fifth, a, c, b)
            if i%4 in (1, 3):
                descant = (b, tenor, fifth, a, c, b, a, tenor)
            if triplets:
                cello = (root, fifth, tenor, root, fifth, tenor)*2
                descant = (tenor, a, b, c, b, a)*2
            for k,(note, upper) in enumerate(zip(cello,descant)):
                q = 4*i + k*4/len(cello)
                e = float(self.energy(q/4))
                accent = (.93,-1.92,-.74,.61,-1.49,-1.09,.39,-1.73)[k%8]
                g = -32.24+6.82*e+accent
                if thin and k%4:
                    continue
                if quiet:
                    self.play("piano-soft", q, upper-12, g-.81, .86, tail=.36, room=.69)
                    if k in (0,3,6):
                        self.play("short-cellos", q, note, g-2.13, .42, tail=.11, room=.42)
                    continue
                self.play("short-cellos", q-.022, note, g, .34, tail=.098, room=.44)
                self.play("short-violas", q+.018, upper, g-1.96, .34, tail=.09, room=.57)
                if k%3==0 or e<.71:
                    self.play("harp", q+.019, upper, g-2.42, .84, tail=.32, room=.72)
                if (not self.second and (9<=i<=11 or 22<=i<=31)) or (self.second and 26<=i<=34):
                    self.play("plucked-violins", q-.004, upper+12, g-3.93, .51, tail=.16, room=.57)
                if not triplets and (full or (e>.79 and k%2)):
                    self.play("short-violins", q+.252, upper+12, g-5.31, .24, tail=.073,
                              room=.55, pan=-.41 if k%2 else .29)
                if triplets and k%3:
                    self.play("harp", q+.018, upper+12, g-5.62, .59, tail=.34, room=.74)
            if i+1 in self.rise and not thin:
                arc = (root, fifth, tenor, a, b, c, tenor+12, a+12, b+12)
                for k,n in enumerate(arc):
                    u = (k+1)/len(arc)
                    self.play("harp", 4*(i+1)-2.04*(1-u)**1.24, n, -36.4+6.51*u,
                              .89, tail=.43, room=.84, pan=-.37+.71*u)

    def replies(self):
        phrases = [
            # Starting bar, desk, level and counterline in concert pitch.
            (0,"cellos", -26.4, [54,57,55,59,54,57,52,47]),
            (12,"violas", -27.1, [59,62,64,66,67,71,69,66,64,62]),
            (12.5,"clarinet", -27.8, [71,74,76,78,79,83,81,78,76,74]),
            (22,"cellos", -26.3, [50,52,55,50,54,57,52,49,47,50,55,59]),
            (33,"horn", -25.9, [55,59,57,54,52,55,57,52]),
            (45,"violas-soft", -27, [55,59,62,64,69,74,70,67,66,64]),
            (50,"cellos", -26.6, [50,52,54,57,62,57,59,55,54,57,55,59]),
        ] if not self.second else [
            (0,"cellos", -25.8, [52,56,59,56,54,57,59,54]),
            (4,"horn", -26.6, [49,52,54,59,56,59,57,61,59,56]),
            (10,"violas-soft", -27.8, [57,61,59,54,55,59,57,54]),
            (18,"cellos", -25.9, [50,52,55,59,57,54,52,55,57,52]),
            (26,"clarinet", -27, [66,69,71,74,69,66,67,71,74,71,69,64]),
            (38,"horn-forte", -25.5, [50,52,57,49,47,54,55,59,57,61,59,55]),
        ]
        for bar, name, g, keys in phrases:
            for i,n in enumerate(keys):
                self.play(name, 4*bar+2*i-.04, n, g+.63*np.sin(i*.77), 2.08, attack=.116,
                          tail=.24, room=.81, shape=1.96)
        if self.second:
            # Centre first, then clockwise around the box.
            seats = (0,-1,0,1,1,1,0,-1,-1)
            for i,n in enumerate([62,66,69,74,69,66,62,59,55]):
                self.play("plucked-violins",128+i,n,-25.79,.59,room=.54,pan=.28*seats[i])
        else:
            for i,n in enumerate((45,50,52,54,57,62)):
                self.play("harp", 90+i*2, n, -26.12, .88, room=.67)

    def pulse(self):
        # Bass drum with a soft beater, timpani and suspended cymbal.
        # Leave all the fast percussive contacts to the objects in shot.
        rolls = [18, 32, 38] if self.second else [16, 33, 47, 52]
        for j, bar in enumerate(rolls):
            cymbal = orch.recordings/"Percussion/susCymb1-cresc-Short_v1.wav"
            if bar in (38, 52):
                cymbal = october.samples/"Percussion/susCymb1-cresc-Long_v1.wav"
            x = pl.wav(cymbal)
            speed = [.94,1.09,.98,1.04][j]
            crest = np.argmax(ndimage.uniform_filter1d((x*x).mean(axis=1), int(.082*sr)))/sr/speed
            pl.play(cymbal, self.at(bar*4)-crest, -34.31 if bar!=52 else -31.84,
                    .18, crest, 1.37, 12*np.log2(speed), crest*.43, .89)
        for i, _ in enumerate(self.bars):
            low, root, fifth, *_ = self.voicing(i)
            e = float(self.energy(i))
            q = 4*i
            if i in self.quiet or (not self.second and i in (47, 61)):
                continue
            g = -30.32+7.21*e
            if i in self.rise:
                rim = orch.recordings/f"Percussion/cymbal-crash1_mp_rr{1+i%2}.wav"
                pl.play(rim, self.at(q), g-13.89, -.19, .94, 1.94, -1.03, .007, .81)
            for k, trim in ((0, 0), (2, -2.43), (3.5, -6.72)):
                if k and (e<.64 or (k==3.5 and not (i%2 and e>.83))):
                    continue
                hit = 6 if e > .76 else 4
                pl.drum(f"BDrumNewhit_v{hit}_rr{1+(i+int(k>0))%2}_Sum",
                        self.at(q+k), g+trim, .05, .36, .65, -2.4, .51)
                if not k or e>.78:
                    pl.kettles(self.at(q+k), fifth if k else low, g+trim-5.01, bool(k))
            if i+1 in self.rise and (self.second or i!=46):
                for k in range(4):
                    pl.kettles(self.at(q+2+.5*k), root if k%2 else fifth, g-13.62+1.76*k, True)

    def run(self):
        # Keep the tied A on top. A second group of strings takes a run
        # at the note above it and doesn't get there until December.
        if not self.second:
            return
        strides = [
            (152, [50,54,57,62,54,57,62,66]),
            (156, [49,52,57,61,52,57,61,64]),
            (160, [47,50,54,59,50,54,59,62]),
            (164, [45,50,55,59,50,55,59,62]),
            (168, [45,52,57,61,52,57,61,64]),
            (172, [43,50,55,59,50,55,59,62]),
        ]
        for q, notes in strides:
            for i, note in enumerate(notes):
                t = q+.5*i
                weight = min(1,(t-152)/15,(176-t)/6)
                g = -28.6+6.1*weight+(1.47 if i in (0,3,6) else 0)
                self.play("short-cellos",t+.215,note,g,.32,tail=.081,pan=.19)
                self.play("short-violas",t+.228,note+12,g-1.51,.27,tail=.081,pan=-.22)
                self.play("piano",t+.251,note,g-2.04,.63,tail=.21,room=.54)
        climb = [59,62,66,69,67,69,71,74,71,74,76,79,83,81,76,73,69,71,73,76]
        for j,n in enumerate(climb):
            q = 162+.5*j
            g = -22.8+3.7*np.sin(np.pi*j/len(climb))
            self.play("violins-soft",q-.062,n,g,.56,attack=.061,tail=.154,room=.82,pan=.19)
            self.play("flute",q-.037,n,g-2.1,.52,attack=.052,tail=.12,room=.89)
            self.play("harp",q-.014,n-12,g-.81,.82,tail=.41,room=.76)

    def parts(self):
        """Every part with its own seed. A later change to one leaves the rest alone."""
        return [(20261100+10*self.second+i,fn) for i,fn in enumerate((
            self.pickup, self.line, self.long_bows, self.motion, self.replies, self.pulse, self.run, october.stage
        ))]

    def perform(self):
        # Play long enough for December to pick up the performance.
        # April's release envelope then lies outside the picture.
        end = 78 if self.second else 110
        def part(fn, seed):
            def play():
                for i, generator in enumerate((orch.rng, pl.rng)):
                    generator.bit_generator.state = np.random.default_rng(seed*8+i).bit_generator.state
                fn()
            return (seed, play)

        schedule = [part(fn, seed) for seed, fn in self.parts()]
        bars = list(arcs[self.second])
        width = np.interp(list(arcs[self.second].values()), [.3,1.11], [.81,1.25])
        x = s.a.perform(-2, end, schedule, [self.at(4*b) for b in bars], width)
        o.mix = o.room = o.hall = None
        center_bass(x)
        lufs = self.loudness
        if lufs is None:
            lufs, _, _ = o.meter(october.raw, x.astype("<f4").tobytes())
        trim = 3.18
        stem = october.july.limited(x, -18.75+trim-lufs)*s.amp(-trim)
        if self.second:
            overlap = spire.carry()
            stem[:len(overlap)] += overlap
        assert np.isfinite(stem).all() and np.max(np.abs(stem)) < .83
        target = out/f"{self.name}.wav"
        orch.parts.save(target, stem)
        print(self.name, o.meter(["-i", str(target)]), flush=True)


class Crossing(Movement):
    """No Push, played on into December without a seam.

    November's beat is .2 seconds behind December's when the picture changes.
    From the fifth drop in the lab the orchestra pushes a little for twenty
    beats and comes down on December's downbeat at `orbit`, 6.4 seconds into
    the month. arrive.py has December's players, who join on the way.

    The written parts stop after bar 41. The violins hold their A over the cut.
    Bars 42 to 45 are here: the five notes a fourth lower and then on D in horn
    and cellos, over a bass that walks from A to F sharp and back to A.
    """
    first = 42                              # the first bar of the crossing
    push, arrive, gain = 164, 184, .2       # quarter beats, and the seconds made up between them
    # The level of the first print. Everything before bar 38 stays as it was.
    loudness = -24.8
    # Bow pressure from bar 38. A long rise needs a lower start.
    levels = {38:.92, 39:.90, 40:.91, 41:.92, 42:.86, 43:1.17, 44:.98, 45:.92, 46:1.0}
    runs = -2.2                             # dB on the running notes, reached by bar 40
    chords = [(33,45,52,57,61,64,69), (31,43,50,59,62,67,71), (30,42,50,57,62,69,74), (33,45,55,59,62,67,76)]
    kettle = (45, 43, 42, 45)
    violins = [(172,83,4), (176,86,4), (180,85,2), (182,88,2.05)]
    strides = [(45,52,57,61,52,57,61,64), (43,50,55,59,50,55,59,62), (42,50,57,62,54,57,62,66), (45,52,55,59,52,55,57,61)]
    climb = [81,76,73,76,73,76,78,81, 79,74,71,74,74,79,81,83, 81,78,74,78,78,81,83,86, 83,79,76,79,81,83,85,88]

    def __init__(self):
        super().__init__(True)
        before, after = self.energy, PchipInterpolator(list(self.levels), list(self.levels.values()))
        self.energy = lambda bar: before(bar) if bar < 38 else after(bar)
        q = 4*self.first
        self.bars = self.bars[:self.first]
        self.answer = [n for n in self.tune if n[0] >= q]
        self.tune = [n for n in self.tune if n[0] < q]
        at, note, _ = self.tune[-1]
        self.tune[-1] = (at, note, 6)       # one bow, two beats into the new bar
        self.rise = tuple(b for b in self.rise if b < self.first)
        self.part = None

    def at(self, q):
        t = super().at(q)
        u = np.clip((q-self.push)/(self.arrive-self.push), 0, 1)
        return t-self.gain*float(u-np.sin(2*np.pi*u)/(2*np.pi))

    def play(self, voice, q, key, level, length=1, **kwargs):
        # The older parts run past bar 42. They count on in silence, a long way
        # off, so every take before it is the one they have always played.
        silent = self.part != "crossing" and q >= 4*self.first-.1
        if self.part == "replies":
            silent = q >= 175               # the horns finish their line over the cut
        if self.part == "run":
            level += self.runs*min(1, (q-152)/8)
        begin = self.at(q)
        orch.voice(voice, begin+500*silent, key, level, self.at(q+length)-begin,
                   clock=float, beat=1, **kwargs)

    def parts(self):
        def named(name, fn):
            def play():
                self.part = name
                fn()
                self.part = None
            return play
        seeds = super().parts()
        *written, (last, stage) = [(seed, named(fn.__name__, fn)) for seed, fn in seeds]
        return [*written, (last+1, named("crossing", self.cross)), (last, stage)]

    def cross(self):
        self.stand()
        self.drive()
        self.sing()
        self.land()

    def stand(self):
        # The harmony, one bow to a bar.
        for i, (low, root, fifth, tenor, inner, top, high) in enumerate(self.chords):
            q = 4*(self.first+i)
            e, after = float(self.energy(q/4)), float(self.energy(q/4+1))
            base, grow = -32.72+6.12*e, 8.1*(after-e)+2.4
            for j, (name, n, level, attack, room) in enumerate([
                    ("contrabass", low, .97, .16, .48), ("cellos", root, -.1, .15, .63),
                    ("cellos-soft", fifth, -1.52, .27, .72), ("violas-soft", tenor, -1.47, .22, .74),
                    ("violins-soft", top, -2.07, .23, .91)]):
                self.play(name, q-.12+.045*j, n, base+level, 4.07, attack=attack, room=room, tail=.34, shape=grow)
            if i == 3:
                # The fourth above A falls to the third for the last two beats.
                self.play("violas", q+.1, 62, base-2.9, 2.0, attack=.3, room=.8, tail=.2, shape=2.5)
                self.play("violas", q+2-.03, 61, base-1.9, 2.02, attack=.13, room=.8, tail=.26, shape=3)
                self.play("horn", q+.05, 57, base-3.4, 4, attack=.3, room=.89, tail=.3, shape=4)
            else:
                self.play("violas", q+.13, inner, base-3.47, 3.94, attack=.36, room=.8, shape=3.4)
                self.play("horn", q+.08, fifth, base-4.17, 3.97, attack=.34, room=.89, shape=2.41)
            self.play("violins-soft", q+.2, high, base-3.9, 3.76, attack=.40, pan=.34, room=.91, shape=3.8)
            self.play("trombone", q-.04, root, base-3.4+.25*i, 4.02, attack=.2, room=.93, shape=3)
            self.play("tuba", q-.12, low, base-4.2+.2*i, 4.04, attack=.21, room=.67, shape=2)
            self.play("piano-soft", q, low, base-.26, 3.06, room=.49)

    def drive(self):
        # Low strings, bass drum and kettles. The kettles speak more often in each bar.
        strokes = [((0,-1),(3,-4)), ((0,-1),(2,-4),(3.5,-5)), ((0,-1),(1.5,-4),(3,-3)),
                   ((0,-.5),(1,-3.5),(2,-2.2),(2.5,-4),(3,-1.8),(3.5,-1.2))]
        for i, (low, root, fifth, tenor, a, b, c) in enumerate(self.chords):
            q = 4*(self.first+i)
            cello = (root, fifth, root, tenor-12, root, fifth, tenor-12, fifth)
            descant = (b, tenor, fifth, a, c, b, a, tenor) if i%2 else (tenor, fifth, a, b, fifth, a, c, b)
            for k, (n, upper) in enumerate(zip(cello, descant)):
                t = q+.5*k
                g = -32.24+6.82*float(self.energy(t/4))+(.93,-1.92,-.74,.61,-1.49,-1.09,.39,-1.73)[k]
                if i == 3 and k >= 4 and upper == 62:
                    upper = 61
                self.play("short-cellos", t-.022, n, g+.4, .34, tail=.098, room=.44)
                self.play("short-violas", t+.018, upper, g-1.6, .34, tail=.09, room=.57)
                if k%3 == 0:
                    self.play("harp", t+.019, upper, g-2.42, .84, tail=.32, room=.72)
                self.play("short-violins", t+.252, upper+12, g-5.0, .24, tail=.073, room=.55, pan=-.41 if k%2 else .29)
            g = -30.32+7.21*float(self.energy(q/4))
            for k, trim in ((0,-.4), (2,-2.43), (3.5,-6)):
                if k == 3.5 and i%2 == 0:
                    continue
                pl.drum(f"BDrumNewhit_v6_rr{1+(i+int(k>0))%2}_Sum", self.at(q+k), g+trim-(1.2 if i==0 else 0),
                        .05, .36, .65, -2.4, .51)
            for k, trim in strokes[i]:
                pl.kettles(self.at(q+k), self.kettle[i], g-5+trim, k>0)

    def sing(self):
        def base(q):
            return -25.04+3.73*float(self.energy(q/4))+(.65 if q%4 == 0 else -.25)
        # The five notes, from the lead sheet.
        for q, n, d in self.answer:
            g = base(q)
            if q+d == self.arrive:
                d += .05                    # lean on the arrival
            self.play("horn-forte", q-.063, n, g-1.2, d, tail=.25, room=.85, shape=1.86)
            self.play("cellos", q-.05, n if n<62 else n-12, g-1.4, d, tail=.22, room=.75, shape=1.8)
            self.play("violas", q-.024, n, g-2.6, d+.024, tail=.22, room=.72, shape=2.31)
            self.play("piano", q+.01, n, g-3.0, d+.25, room=.65)
        # The violins leave their A and climb to the E above December's F sharp.
        for i, (q, n, d) in enumerate(self.violins):
            g = base(q)
            self.play("violins", q-.07, n, g-(.6 if i else 1.2), d+.04, tail=min(.27,.174*d),
                      attack=min(.125,.083*d), room=.82, shape=1.93)
            self.play("violins-soft", q-.08, n, g-4.55, d+.13, tail=.31, pan=.33, attack=.16, room=.93, shape=2.44)
            if q >= 176:
                self.play("violas", q-.03, n-12, g-2.8, d+.02, tail=.2, room=.8, shape=2)
                pl.play_note("trumpet", self.at(q), n-12, g-7.6, self.at(q+d)-self.at(q), room=.96)
        # The running notes of the last bars go on through the cut.
        for i, notes in enumerate(self.strides):
            for k, note in enumerate(notes):
                t = 4*(self.first+i)+.5*k
                g = -22.5+self.runs+.3*i+(1.47 if k in (0,3,6) else 0)
                self.play("short-cellos", t+.215, note, g, .32, tail=.081, pan=.19)
                self.play("short-violas", t+.228, note+12, g-1.51, .27, tail=.081, pan=-.22)
                self.play("piano", t+.251, note, g-2.04, .63, tail=.21, room=.54)
        for j, n in enumerate(self.climb):
            q = 4*self.first+.5*j
            g = -22.4+2*j/len(self.climb)+(.9 if j%8 == 0 else 0)
            self.play("violins-soft", q-.062, n, g, .56, attack=.061, tail=.154, room=.82, pan=.19)
            self.play("flute", q-.037, n, g-2.1, .52, attack=.052, tail=.12, room=.89)
            self.play("harp", q-.014, n-12, g-.81, .82, tail=.41, room=.76)

    def land(self):
        # The last bows come down on D with December's orchestra and ring under it.
        for name, n, g, d in [("contrabass",38,-26.2,2.2), ("cellos",50,-26.6,2.6), ("cellos-soft",57,-28.4,2.8),
                              ("violas-soft",62,-28.6,3), ("violins-soft",66,-29,3.2), ("violins-soft",90,-29.5,1.7),
                              ("horn",57,-29.8,2.4)]:
            self.play(name, self.arrive-.09, n, g, d, attack=.12, tail=.9, room=.95, shape=-3.5)
        self.play("harp", self.arrive-.01, 86, -27, 1.6, tail=.6, room=.9)


def center_bass(x):
    # Keep the low strings in the same place on both visits to the
    # desk and preserve the weight of the bass in a mono fold.
    mid = x.mean(axis=1)
    side = x[:,0]-mid
    mid += .42*signal.sosfilt(signal.butter(1, 144, fs=sr, output="sos"), mid)
    side -= .87*signal.sosfiltfilt(signal.butter(2, 172, fs=sr, output="sos"), side)
    x[:,0], x[:,1] = mid+.96*side, mid-.96*side


def record():
    Movement(False).perform()
    Crossing().perform()


if __name__ == "__main__":
    record()
