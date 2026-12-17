# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Score and record the 92-second opening through January.

Run uv run --offline tools/january-score.py after creating working/overture/score.wav.
Times are absolute film seconds. The first 50.30 seconds of the WAV stay bit-identical
to the approved title. All instruments, room reflections and foley are synthesized.
"""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import math
import subprocess
import sys

import numpy as np
from scipy import ndimage

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WAV = ROOT / "working/january/score.wav"
AAC = ROOT / "public/january/score.m4a"

# Use the same instruments and acoustic spaces in the second chapter. Import
# privately so a standalone render of the opening and its files stay untouched.
spec = spec_from_file_location("overture", HERE / "overture-score.py")
o = module_from_spec(spec)
previous_setting = sys.dont_write_bytecode
try:
    sys.dont_write_bytecode = True
    spec.loader.exec_module(o)
finally:
    sys.dont_write_bytecode = previous_setting
SR, TAU, hz = o.SR, o.TAU, o.hz
time, amp, fade, smooth = o.time, o.amp, o.fade, o.smooth
uniform, noise, drift = o.uniform, o.noise, o.drift
piano, strings, bass, chime = o.piano, o.strings, o.bass, o.chime

# Only the last two seconds of the opening can overlap the new score.
START, END = 50, 92
o.FRAMES = (END - START) * SR
write = o.print_sound


def place(at, *args, **kwargs):
    assert START <= at < END
    write(at - START, *args, **kwargs)


o.print_sound = place


def seed(n):
    # Stable performances when the timing of a different scene is edited.
    o.RNG.bit_generator.state = np.random.default_rng(20260100 + n).bit_generator.state


def pizz(at, key, db, pan=.25, duration=.6):
    """A finger plucks a string off centre. The lower strings ring longer."""
    t = time(duration)
    f = hz(key)
    position = uniform(.18, .29)
    x = np.zeros_like(t)
    for h in range(1, min(15, int(5300 / f))):
        gain = math.sin(h * math.pi * position) / h**1.5
        phase = TAU * h * f * (t + .0009 * (1 - np.exp(-t / .043))) * (1 + .00007*h*h)
        x += gain * np.sin(phase) * np.exp(-t * (4 + f / 130) * h**.43)
    x += .13 * noise(t, 290, 2600) * np.exp(-t / .009)
    place(at, x * fade(t, .0019, .082), db, pan, .25, .32)


def wind(at, key, db, length, flute=True):
    """Soft woodwind solo. A tongue attack, a breath and the pitch settling."""
    t = time(length)
    f = hz(key)
    env = fade(t, min(.07, length * .29), min(.17, length * .38))
    rate = uniform(4.55, 5.52) + drift(t, 2.9) * .31
    pulse = np.sin(TAU * np.cumsum(rate) / SR)
    cents = (pulse * 9 * smooth(t/.32) + drift(t, 7)*3 - 31*np.exp(-t/.031))
    phase = TAU * f * np.cumsum(1 + cents*.00057762) / SR
    partials = (1, .29, .11, .032, .016) if flute else (1, .14, .49, .07, .23, .023, .084, .017, .03)
    x = np.zeros_like(t)
    for h, gain in enumerate(partials, 1):
        x += gain * env**(.35*h) * np.sin(h*phase + uniform(0, TAU))
    breath = noise(t, f*1.9, min(8400, f*6)) * (.033 + .14 * np.exp(-t/.038))
    place(at, env * (x + breath) * (1 + .052*pulse + .03*drift(t, 9)),
          db, -.18 if flute else .19, .13, .49)


def section(at, length, notes, db, attack=.51, release=.52, players=4):
    """Lay out the strings and overlap their bows across the bar line."""
    for i, key in enumerate(notes):
        strings(at, length, key, db-.76*i, (.39,.17,-.18,-.42,-.52)[i],
                spread=.18, attack=attack, release=release, count=players)


def proof():
    # Retain the third and fifth of the title, then pick up its melody before
    # the page turns. B minor leads to a small bright D major on the check.
    section(50.34, 2.96, (50,57,66,69), -35, .58, .63)
    for at, note, db in [(50.43,69,-30), (51.22,74,-28), (51.86,76,-28), (52.42,78,-26)]:
        piano(at, note, db, -.11, 2.42)
    # Six bars of 3/4. The second pair shadow the first at a new pitch.
    bars = [
        (35, (47,54,62), (71,74,73)),       # Bm9
        (31, (43,52,59), (69,67,71)),       # Em/G
        (30, (42,57,62), (74,76,78)),       # D/F#
        (31, (43,50,59), (71,69,66)),       # Gmaj9
        (40, (52,59,62), (67,71,74)),       # Em7
        (33, (45,52,59), (76,73,69)),       # Aadd9
    ]
    for bar, (root, inside, line) in enumerate(bars):
        at = 52.90 + 1.65*bar
        section(at-.19, 2.24, inside, -36 + .8*bar)
        piano(at+.013, root+12, -29, .16, 2.05)
        if bar >= 2:
            bass(at, root, -32 + .7*bar, 1.86)
        for j, key in enumerate((inside[1], inside[2], inside[1])):
            pizz(at+.28+j*.55, key, -32 + .5*bar, .3-j*.16)
        for j, (dt, note) in enumerate(zip((.02,.83,1.33), line)):
            piano(at+dt, note, (-26,-30,-31)[j]+.34*bar, -.16, 1.8)
        if bar in (0,1,4,5):
            wind(at-.02, line[0]-12, -32+bar*.65, .91, flute=False)
            wind(at+.80, line[1]-12, -34+bar*.65, .56, flute=False)
    # The note from the very first terminal comes back on the checked proof.
    chime(56.20, -25, .21, hz(74), late=.43, tail=1.22)
    chime(56.32, -32, .31, hz(81), late=.39, tail=.86)
    strings(61.06, 1.08, 62, -33, -.32, attack=.25, release=.29)
    strings(61.86, 1.19, 61, -31, -.32, attack=.28, release=.24)


def flight():
    # The paperwork opens up into six quick bars. Keep the large beat even
    # while the plucked pulse divides in twos, threes and finally fours.
    bars = [
        (38, (50,57,64,66), (74,69,76), (62,66,69,74)),
        (30, (42,57,62,69), (78,76,74), (62,69,74,78)),
        (31, (43,59,62,66), (79,78,76), (59,62,66,71)),
        (40, (52,59,62,67), (71,74,79), (59,62,67,74)),
        (35, (47,54,62,69), (78,76,74), (62,66,69,74)),
        (33, (45,52,59,64), (73,69,64), (57,61,64,69)),
    ]
    width = 9.2/6
    for i, (root, chord, tune, arp) in enumerate(bars):
        k = 62.80 + i*width
        weight = (0,.26,.68,1,.38,.09)[i]
        bass(k, root, -28 + 7*weight, 1.91)
        section(k-.12, width+.49, chord, -33 + 6*weight, .43, .47)
        for j, key in enumerate(tune):
            offset = (0,.5,.81)[j]
            duration = (.5,.31,.19)[j] * width
            piano(k + width*offset, key, -26.5 + 4*weight - j*1.9, -.18, 1.69)
            strings(k + width*offset - .062, duration+.23, key,
                    -32 + 6*weight - j*.9, -.29, .22, .19, .17, 3)
        n = (6,6,9,12,6,3)[i]
        for j in range(n):
            u = j/n
            pitch = arp[(0,1,2,3,2,1)[j%6]]
            pan = .69 * math.sin((u+i)*TAU*.66)
            at = k + u*width + uniform(.013,.026)
            pizz(at, pitch-12, -35 + 4*weight, pan*.61, .42)
            if i in (1,2,3):
                piano(at+.016, pitch+12, -40 + 7*weight, -pan, 1.05, .61)
        if i <= 3:
            for n, pitch in enumerate((root+12,root+19,root+24)):
                strings(k + n*width/3, .42, pitch, -36+7*weight, .23, .19, .071, .20, 3)
    for at, key, pan in [(69.11,78,-.24), (69.51,81,.25)]:
        chime(at, -28, pan, hz(key), .52, .98)
    chime(70.66, -28, 0, hz(76), .60, 1.31)


# Reprise score for the February, July and December windmill. Four bars in 4/4,
# quarter = 96. Each tuple is a beat counted from zero, MIDI pitch and duration
# in quarters. The first five attacks are the five windows, one octave lower.
MILL_LINE = (
    (0,62,1.46), (1.5,64,.5), (2,66,.89), (3,69,.75), (3.75,74,1.23),
    (5,71,.72), (5.75,69,.69), (6.5,66,.43), (7,71,.68), (7.75,76,1.62),
    (9.5,73,.46), (10,69,.68), (10.75,66,.62), (11.5,64,.48),
    (12,62,1.33), (13.5,64,.5), (14,67,.68), (14.75,66,.68), (15.5,64,.49)
)
MILL_BASS = ((0,38,4), (4,31,4), (8,37,4), (12,40,2), (14,33,2))


def mill(at=72.0, bpm=96, orchestral=True):
    q = 60/bpm
    for beat, key, beats in MILL_LINE:
        k = at + beat*q
        level = -25.4 + min(3, beats*2)
        piano(k+.008, key, level, -.09, min(3.6,1.74+beats*q), .52)
        if orchestral:
            wind(k-.038, key+12, level - (9 if beat<3.75 else 6), beats*q+.14)
    for beat, key, beats in MILL_BASS:
        bass(at+beat*q, key, -24 if beat==0 else -22, beats*q+.12)
    if not orchestral:
        return

    # The sketch and the colored scene share one melody. Lower strings take
    # the light first and the high octave arrives at the top of the sails.
    chords = [
        (50,57,64,66), (43,50,59,62), (49,57,64,69),
        (52,59,62,67), (45,52,61,67),
    ]
    for i, ((beat, _, beats), chord) in enumerate(zip(MILL_BASS, chords)):
        k = at+q*beat
        section(k-.29, beats*q+.84, chord, (-33,-26,-27,-29,-28)[i], .66, .76)
        for n in range(beats*2):
            j = (0,1,2,3,2,1,3,1)[n]
            piano(k+n*q/2+.017, chord[j], -31.5-j*.9, .19, 1.86)
    for beat, key, beats in MILL_LINE[4:]:
        strings(at+q*beat-.08, beats*q+.31, key+12, -31.5+.92*beats,
                -.35, .23, .26, .24, 4)
    for beat, key in ((3.76,86), (4.06,90), (7.79,88), (11.55,81)):
        chime(at+beat*q, -32, .33, hz(key), .63, 1.27)


def mars():
    # A deceptive cadence. The last E from the windmill settles onto D over
    # a B pedal. A borrowed B-flat in the bass bends the sky toward red.
    for i, (root, chord, solo) in enumerate([
        (35, (47,54,62,66), 74),
        (34, (46,55,62,67), 76),
        (33, (45,54,62,69), 78),
        (40, (52,59,62,67), 79),
        (33, (45,52,61,69), 76),
    ]):
        k = 82 + i*1.8
        # Leave a little air around the pin as the rover pauses.
        delay = .16 if i==3 else 0
        section(k-.16, 2.36 if i<4 else 1.88, chord, -31+.82*min(i,2), .64, .73)
        bass(k+delay, root, -24 if i<3 else -26, 2.03-delay)
        piano(k+.012+delay, solo, -24.7 if i<3 else -27, -.21, 2.35)
        piano(k+.66, chord[-1], -29, .1, 1.96)
        wind(k+.41, solo-24, -30, 1.3, flute=False)
        if i<4:
            pizz(k+1.20, chord[1], -32)
            piano(k+1.48, (69,67,69,74)[i], -30, .31, 1.97)
    chime(87.45, -27, .19, hz(74), .51, 1.07)
    # Final D resolves on the last waypoint before the player holds the page.
    for j, key in enumerate((38,57,62,66,74)):
        piano(90.54 + .045*j, key, (-24,-29,-26,-29,-26)[j], length=1.25)
    section(90.50, 1.33, (50,57,62,66), -31, .35, .84)
    chime(90.80, -27, -.06, hz(81), .63, 1.01)


def fold_and_fly():
    # Reuse the desk's paper stock and wood. Each fold moves with the page.
    for pan in (-.68,.68):
        o.air(50.32, 20.89, -55, 75, 370, pan, .81, 2.6)
    o.paper(52.025,.35,-33,.38,.25,.30)
    o.paper(52.21,.61,-29,.31,-.47,.78)
    o.tap(52.84,-30,-.25)
    for i, note in enumerate((62,66,69,74,78)):
        # A soft ratchet and keyed partials track the advancing proof checker.
        t = time(.13)
        f = hz(note)
        x = o.resonances(t, [(f,.75,.032), (f*2,.25,.037), (2380,.21,.008)])
        x += .20 * noise(t, 570, 2800) * np.exp(-t/.005)
        place(55.25+i*.19, x*fade(t,.002,.03), -35+i*.96, -.17+.093*i)
    o.paper(57.40,.43,-33,.38,.26,.28)
    o.paper(57.69,.83,-30,.26,-.27,.66)
    o.tap(58.5,-34,-.28)
    o.pencil(60.59, [(0,.145,1.37,-30.5),(.126,.311,.96,-28.5)])
    # The book stays open after the underline. Let the strings carry the
    # cut. Only the first plane leaving the paper should disturb the air.
    o.air(63.28, .72, -37, 245, 1120, -.09, .4, .32, .18)

    # Paper aircraft: shifting wind resonances and a lighter trailing edge.
    for i, (at, length, level) in enumerate([
        (63.88,.64,-33), (64.32,.88,-34), (65.16,.87,-32), (65.50,.62,-34),
        (65.91,1.1,-30), (66.60,1.20,-28), (67.58,.85,-30), (68.02,.91,-29)
    ]):
        t = time(length)
        u = t/length
        pan = (.86 if i%2 else -.86) * np.tanh(5*(u-.49))
        f = uniform(160,295) * (1.12 - .27*smooth((u-.4)/.27))
        edge = noise(t, 1400, 5100) * (.6+.37*drift(t, 23))
        x = noise(t, 216, 1070) + .34*noise(t,80,270) + .24*edge
        x += .33 * np.sin(TAU*np.cumsum(f)/SR) * (1+.28*drift(t,10))
        place(at, x*fade(t,.51*length,.47*length), level, pan, .02, .34)
    o.air(64.83,4.51,-33,260,1080,.42,3.41,1.16,.34)
    o.air(65.74,3.35,-30,80,236,-.42,2.43,.92,.25)
    for at, side in ((69.1,-.35),(69.5,.13)):
        # Two soft touchdowns, then puffs of smoke that open into the
        # map and sketch. The chimes in flight() supply the pitched attack.
        o.air(at-.32, .33, -37, 240, 1140, side, .24, .09)
        o.tap(at,-35,side,.61)
        t = time(.77)
        wisp = noise(t,220,1050)*.67 + noise(t,1080,3420)*.13
        plume = wisp * fade(t,.09,.69) * np.exp(-2.1*t)
        place(at+.018,plume,-30.5,side+.21*t,.08,.25)
    o.air(70.41,1.80,-40,110,610,.02,1.02,.78,.53)


def shore():
    # A swell breaks, then the bright foam slides back across the beach.
    for i, at in enumerate((71.80,74.24,77.10,79.32)):
        for pan in (-.77,.77):
            k = at + uniform(-.13,.13)
            rise = (.50,1.15,1.48,1.35)[i]
            level = (-42,-36,-35,-38)[i]
            o.air(k,2.76,level,73,416,pan,rise,2.7-rise,.25)
            o.air(k+.34,2.40,level-3,457,1830,pan,.82,1.57,.19)
            o.air(k+.58,2.01,level-7,2100,7700,pan,.57,1.46,.22)
    # Four broad pulses of air as the sails cross the wind, with quiet grass.
    t = time(8.1)
    u = smooth(t/2)*smooth((8.1-t)/1.45)
    for sign in (-1,1):
        gust = .76 + .24*np.sin(4.22*t + .38*sign + .052*t*t)
        sound = noise(t,120,453) * gust + .19*noise(t,1600,4900)*(1+.51*drift(t,8))
        place(74.19, sound*u, -37, sign*.81, .03, .26)


def waypoint():
    # The wind gives way to a narrow metal wheel and its individual cleats.
    # Soft contact Foley over the illustration, not audio from the rover.
    o.air(81.03,1.73,-31,45,171,-.17,1.04,.64,.42)
    o.air(81.37,1.25,-38,210,2630,.53,.67,.62,.48)
    for start, stop in ((82.03,85.50),(87.95,90.94)):
        at = start
        while at < stop:
            u = (at-start)/(stop-start)
            motion = math.sin(math.pi*u)**.55
            level = -47 + 9*motion
            t = time(.19)
            f = uniform(.93,1.08)
            steel = o.resonances(t*f, [
                (161,.63,.042),(415,.23,.044),(1126,.19,.018),(2721,.16,.019)
            ])
            gravel = .57*noise(t, 290,2600)*np.exp(-t/.015)
            place(at, (steel+gravel)*fade(t,.002,.04), level+uniform(-3,3),
                  .29-.51*(at-82)/9+uniform(-.09,.09), .19)
            at += uniform(.086,.148)*(1.7-.74*motion)
    o.tap(87.387,-24,.14,.97)
    t = time(.45)
    metal = o.resonances(t, [(301,.57,.039),(1211,.21,.067),(3490,.08,.037)])
    place(87.404, metal*fade(t,.0015,.08), -29, .16, .26, .24)


def decoded(path):
    buf = subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-f","f32le","-"])
    return np.frombuffer(buf, "<f4").reshape(-1, 2)


def render():
    # The per-scene seed makes an editorial change local to one performance.
    o.mix = np.zeros((o.FRAMES, 2))
    o.room = np.zeros_like(o.mix)
    o.hall = np.zeros_like(o.mix)
    for i, perform in enumerate((proof, flight, mill, mars, fold_and_fly, shore, waypoint)):
        seed(i+1)
        perform()
    seed(20)
    o.reverb(o.room,.51,.008,.55)
    o.reverb(o.hall,2.83,.028,.46)
    x = o.band(o.mix,32,16150)
    t = time(END-START)+START
    # Open out as the planes leave and again when the sea comes into view.
    width = np.interp(t, [50,52,61,66,68,70,72,75,80,82,87,92],
                      [1,.85,.85,1.05,1.18,.83,.93,1.11,1.16,.89,1,1])
    mid = x.mean(axis=1)
    side = width*(x[:,0]-mid)
    x[:,0] = mid+side
    x[:,1] = mid-side
    x *= (smooth((t-50.30)/.08)*smooth((91.965-t)/1.06)**1.55)[:,None]
    env = ndimage.maximum_filter1d(np.max(np.abs(x),axis=1), int(.040*SR))
    gain = np.minimum(1, .40/np.maximum(1e-6,env))
    x *= ndimage.uniform_filter1d(gain,int(.010*SR))[:,None]
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness, _, peak = o.meter(raw, x.astype("<f4").tobytes())
    trim = min(-17.6-loudness, -2.25-peak)
    print(f"January {loudness:.1f} LUFS, {peak:.1f} dBTP, trim {trim:+.1f} dB, maximum peak reduction {-20*math.log10(gain.min()):.2f} dB")
    x *= amp(trim)

    # Overdub only the title's release and retain its entire natural decay.
    original = decoded(o.WAV)
    assert len(original)==52*SR
    score = np.zeros((END*SR, 2), dtype="<f4")
    score[:len(original)] = original
    score[START*SR:] += x
    for path in (WAV, AAC):
        path.parent.mkdir(exist_ok=True, parents=True)
    subprocess.run(["ffmpeg","-v","error","-y",*raw,"-c:a","pcm_s24le",str(WAV)],
                   input=score.tobytes(), check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(WAV),"-c:a","aac",
                    "-profile:a","aac_low","-b:a","192k","-movflags","+faststart",str(AAC)], check=True)
    for path in (WAV, AAC):
        y = decoded(path)
        assert len(y)==END*SR
        if path==WAV:
            untouched = round(50.30*SR)
            assert np.array_equal(y[:untouched], original[:untouched])
        i, lra, tp = o.meter(["-i",str(path)])
        print(f"{path.name} {len(y)/SR:.3f}s  {i} LUFS  {lra} LU LRA  {tp} dBTP")
        for a, b in ((50,53), (53,63), (63,72), (72,82), (82,91)):
            windows = y[a*SR:b*SR].reshape(-1,SR//10,2)
            low = np.sqrt(np.mean(windows**2,axis=1)).min()
            print(f"Quietest channel in any 100 ms over {a}–{b}s: {20*math.log10(low):.1f} dBFS")
            assert low>amp(-38)
        assert tp < -1.0
        assert np.max(np.abs(y[-SR//50:])) < amp(-80)


if __name__ == "__main__":
    render()
