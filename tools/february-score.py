# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Original score for the opening through February, 131 seconds.

Run uv run --offline tools/february-score.py with January's master in place.
All cues use absolute seconds. The first new sound enters under the last
second of January's fade. No earlier master is re-rendered or overwritten.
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
WAV = ROOT / "working/february/score.wav"
AAC = ROOT / "public/february/score.m4a"
START, END, PICKUP = 91, 131, 91.08

# One private copy of the previous instruments, room and exact windmill notes.
spec = spec_from_file_location("january", HERE / "january-score.py")
j = module_from_spec(spec)
previous_setting = sys.dont_write_bytecode
try:
    sys.dont_write_bytecode = True
    spec.loader.exec_module(j)
finally:
    sys.dont_write_bytecode = previous_setting
o = j.o
j.START, j.END = START, END
SR, TAU, hz, amp = o.SR, o.TAU, o.hz, o.amp
time, fade, smooth = o.time, o.fade, o.smooth
noise, uniform, resonance = o.noise, o.uniform, o.resonances
piano, strings, bass = o.piano, o.strings, o.bass
place, section, pizz, wind = j.place, j.section, j.pizz, j.wind


def spring(at, note, level, pan, depth=1.):
    """A brass key bottoms out against wood and the spring lifts it again."""
    t = time(.32)
    f = hz(note)
    body = resonance(t, [(178,.71,.037), (329,.44,.021), (456,.13,.044)])
    action = noise(t, 680, 4200) * np.exp(-t/.0046)
    reed = resonance(t, [(f,.43,.046), (2.05*f,.44,.036), (3.61*f,.25,.024),
                         (4.64*f,.27,.012), (6.32*f,.17,.021)])
    place(at, (depth*body+.57*action+reed)*fade(t,.0011,.07),
          level, pan, .25, .07)
    release = resonance(t, [(f*1.42,.67,.015),(f*3.15,.18,.014)])
    release += .51*noise(t, 480, 2600)*np.exp(-t/.004)
    place(at+.065*depth, release*fade(t,.001,.072), level-7, pan, .19)


def press():
    # Hold the fifth underneath the last rolled D on Mars. The alternating
    # A and E become the first moving parts of the typesetting machine.
    section(91.10, 1.86, (50,57,66,69), -32.8, .44, .64)
    piano(91.28, 69, -27.5, -.11, 1.85)
    piano(91.65, 76, -28, .13, 1.73)
    pizz(92.045, 57, -27, -.22)

    # Each of sixteen lanes enters one quarter note after its neighbour.
    # Strings take smaller subdivisions as the presses reach full speed.
    bars = (
        (38, (50,57,64,66), (74,69,76), (62,66,69,74)),
        (35, (47,54,62,69), (78,76,74), (59,62,66,69)),
        (31, (43,50,59,66), (71,69,74), (59,62,67,71)),
        (33, (45,52,59,64), (76,74,73), (57,61,64,69)),
    )
    for i, (root, chord, line, keys) in enumerate(bars):
        at = 92.45 + 1.6*i
        bass(at, root, -26+i, 1.78)
        section(at-.17, 2.17, chord, -33+1.5*i, .45, .56)
        for k, (dt, length, note) in enumerate(zip((0,.61,1.21), (.60,.56,.38), line)):
            piano(at+dt+.008, note, -26.3-k+i*.68, -.22, 1.61)
            wind(at+dt-.02, note-12, -30.8-k+i*.71, length+.085, flute=False)
        pulses = (4,8,12,16)[i]
        for n in range(pulses):
            u = n/pulses
            pitch = keys[(0,1,3,2,1,2,3,1)[n%8]]
            side = math.sin(TAU*(i+u)*.67)*.61
            pizz(at+1.6*u+uniform(.01,.02), pitch, -31+i*.77, side, .45)
            if i >= 2 and n%2:
                piano(at+1.6*u+.029, pitch+12, -38+i, -side, 1.03, .69)
        for k, pitch in enumerate(keys):
            lane = i*4+k
            spring(at+.40*k, pitch, -31+i*.54, -.59+lane*.079, .79)
            if i:
                strings(at+.4*k+.16,.328,chord[k],-36+i,.27,.13,.067,.16,3)

    # Three exposed strokes, each with its own key, pitch and position.
    # Leave the leading edge of the mechanism clear of the musical attacks.
    section(98.67, 1.31, (45,52,61,67), -29.5, .47, .31)
    piano(98.86, 69, -24.5, -.19, 1.47)
    piano(99.25, 73, -26, -.07, 1.58)
    for i, (at, root, chord, pitch, side) in enumerate((
        (99.65,38,(50,57,62,66),74,-.37),
        (100.45,30,(42,57,62,69),78,0),
        (101.25,31,(43,50,59,67),81,.37),
    )):
        spring(at,pitch,-22.3,side,1.29)
        bass(at+.03,root,-24+i,1.12)
        piano(at+.068,pitch,-24.2,side*.53,1.91)
        section(at-.09, 1.29, chord, -29+i, .34, .49)
        pizz(at+.43,chord[1],-28,-side)

    # One wide answer over the machine, falling back onto a single note.
    section(101.80, 1.77, (43,50,59,66), -27.5, .42, .6)
    section(102.91, 2.19, (45,52,59,64), -29, .47, .69)
    bass(102.06, 31, -24, 1.31)
    bass(103.22, 33, -26, 1.67)
    for at, key, span, level in (
        (102.05,83,.75,-23), (102.84,81,.38,-24), (103.24,76,.63,-24),
        (103.87,74,.43,-25), (104.34,73,.62,-27),
    ):
        piano(at,key,level,-.12,1.77)
        strings(at-.057,span+.18,key,level-6,-.29,.23,.19,.22,4)
        pizz(at+.18,key-24,level-5,.31)


def records():
    # The human checks a single change. A low D continues the press phrase.
    # No tick under the inspection. The wood block lands on its own.
    section(104.79,3.66,(47,54,62),-33,.77,.81)
    piano(105,62,-23.5,-.06,3.33)
    piano(105.026,47,-28,.16,2.81)
    wind(105.44,57,-33,1.75,flute=False)
    piano(106.53,66,-27,.17,2.02)
    t = time(.38)
    wood = resonance(t,[(107,.66,.051),(208,.54,.029),(356,.45,.022),(933,.14,.013)])
    rubber = noise(t,180,1680)*np.exp(-t/.012)
    place(107.55,(wood+.52*rubber)*fade(t,.0014,.074),-25,.04,.27,.12)
    o.tap(107.633,-37,.05,.38)

    # A thousand impressions. At high counts the short, soft individual
    # contacts fuse into the sound of rollers, while the melody stays legible.
    t = time(.048)
    for i in range(1000):
        u = i/999
        at = 108.15 + 3.75*math.log1p(250*u)/math.log(251)
        pan = .69*math.sin(11*at) + uniform(-.19,.19)
        x = resonance(t*uniform(.88,1.18),[(272,.48,.012),(463,.38,.007),(1215,.17,.006)])
        x += .27*noise(t,340,2750)*np.exp(-t/.0035)
        level = -31.5-8.8*math.log10(1+250*u)+uniform(-2.2,1.4)
        place(at,x*fade(t,.0009,.01),level,pan,.19,.055)
    for i, (at, length, root, chord) in enumerate((
        (108.15,1.43,31,(43,50,59,62)),
        (109.58,1.20,40,(52,59,62,67)),
        (110.78,1.16,33,(45,52,59,64)),
    )):
        section(at-.18,length+.59,chord,-31+i*2.1,.57,.59)
        bass(at,root,-27+i,1.56)
        count = (4,6,10)[i]
        for k in range(count):
            onset = at+length*k/count
            note = chord[(1,2,3,2,0,1,2,3,2,1)[k]]
            pizz(onset+.032,note,-29+i,.21)
            piano(onset+.047,note+12,-31+i,-.22,1.47,.55)
    section(111.56,1.73,(45,52,61,67),-30,.36,.84)
    piano(111.93,73,-24,-.13,1.94)
    piano(112.52,69,-29,.22,1.61)


# Reuse the original four bars at 120 bpm. The same times key the animation.
def events(line):
    return [(113+.5*beat, key, .5*length) for beat,key,length in line]


def music_box():
    # Close piano and bass alone. The attack includes the wooden escapement
    # and a little extra brightness when the small hammer touches the wire.
    for at, key, hold in events(j.MILL_LINE):
        level = -24.1+min(3.4,hold*5.5)
        pan = (key-67)*.026
        piano(at,key,level,pan,hold+.47,.35)
        t = time(hold+.43)
        f = hz(key)
        wire = resonance(t,[(2.000*f,.68,.265),(2.003*f,.24,.325),(4.009*f,.32,.144),
                            (5.91*f,.25,.068),(8.22*f,.16,.036),(12.32*f,.066,.049)])
        hammer = resonance(t,[(231,.52,.013),(492,.41,.011)])
        hammer += .31*noise(t,930,4580)*np.exp(-t/.004)
        place(at,(wire+hammer)*fade(t,.0019,.19),level-6.4,pan,.24,.35)
    for at, key, hold in events(j.MILL_BASS):
        bass(at,key,-22.9,hold+.18)
        # Carry the bass on small speakers with its second and third partials.
        t = time(hold+.27)
        f = hz(key)
        body = resonance(t,[(2*f,.69,.62),(3*f,.38,.46),(4*f,.19,.19)])
        place(at,body*fade(t,.028,.29),-30,-.12,.15,.24)


# Each entry is the first tile of a new quarter-turn. Match mosaic.ts.
SAILS = (2.38, 3.63, 4.13, 6.38)
SEATED = .344
LOCK = 7.25


def enamel(at, level, pan, speed=1.):
    """An enamel tile lands against its wooden stop, with a small brass click."""
    t = time(.138)
    wood = resonance(t*speed, [(381,.77,.019),(584,.47,.013),(1109,.11,.018)])
    pin = resonance(t*speed, [(1734,.28,.016),(3604,.14,.01)])
    contact = noise(t,640,5600)*np.exp(-t/.0037)
    place(at,(wood+pin+.54*contact)*fade(t,.0007,.026),level,pan,.25,.08)


def puzzle():
    # Resolve the box's last E on D. The orchestra takes over on the same
    # pulse. The octave exchange repeats the shape of the windmill melody.
    piano(121.01,62,-24,-.07,2.85,.52)
    bass(121.02,38,-25,1.96)
    section(120.86,2.68,(50,57,62,66),-33,.52,.73)
    wind(121.49,69,-32,.47)
    wind(121.93,66,-32,.74)
    o.tap(121.899,-34,.11,.73)

    # The diagonal sweep follows the same map as the 13 by 9 pivots in the lid.
    # Vary the strike, not the contact time. Keep the individual ticks quiet.
    for x in range(13):
        for y in range(9):
            at=121+.69+x*.057+(8-y)*.069+SEATED
            enamel(at,uniform(-48,-44),-.31+.063*x,uniform(.76,1.21))
    enamel(123.01+SEATED,-31,.16,.73)
    section(122.66,2.35,(43,50,59,66),-31,.71,.57)
    section(124.44,2.52,(47,54,62,69),-30.7,.49,.75)
    section(126.23,2.03,(45,52,61,67),-30,.43,.56)
    for at,root in ((123,31),(124.75,35),(126.5,33)):
        bass(at,root,-26,2.04)

    # Echo the opening three notes at a different pitch for each new sail.
    cells=((0,1),(1,1),(0,2),(1,2),(2,2),(0,3),(1,3),(2,3),(3,3),(1,4),(2,4))
    for i,notes in enumerate(((62,64,66),(66,69,71),(69,71,74),(73,76,78))):
        start=121+SAILS[i]
        side=(.27,.39,.06,-.08)[i]
        for jn,(x,y) in enumerate(cells):
            accent=jn==len(cells)-1
            r=math.hypot(x,y)
            # Only the three inner tiles on sails 2 and 3 settle before
            # the 3.1 Pro score. The other 16 arrive in two quick waves.
            contact=(126.54+(i-1)*.38+.133*(r-math.sqrt(5))
                     if i in (1,2) and r>2 else start+.106*(r-1))
            enamel(contact+SEATED,-33 if accent else -41,side,uniform(.84,1.28))
        if i==2:
            start+=.5  # Keep the melody on its original beat.
        for k,note in enumerate(notes):
            at=start+.12+.25*k
            pizz(at,note,-29+i*.83,side,.66)
            piano(at+.016,note+12,-33+i*.94,-.5*side,1.36,.53)
        wind(start+.36,notes[2],-31+i*.91,(.76,.61,1.25,.64)[i])
    wind(126.7,76,-29,.85)
    # The spindle catches the light. Let the bass and upper strings breathe
    # through the pullback, leaving a D and an A to carry into March.
    at=121+LOCK
    section(at-.19,2.91,(50,57,62,66,69),-28.9,.42,1.12)
    bass(at,38,-22.8,2.49)
    o.chime(at,-31,.24,hz(86),.61,1.74)
    piano(at,74,-23,-.16,2.78)
    for offset,key,level in ((.235,69,-28),(.506,66,-29),(.743,62,-27),(1.235,57,-31)):
        piano(at+offset,key,level,-.08,2.7,.55)


def perform():
    o.FRAMES = (END-START)*SR
    o.mix = np.zeros((o.FRAMES,2))
    o.room = np.zeros_like(o.mix)
    o.hall = np.zeros_like(o.mix)
    for i,play in enumerate((press,records,music_box,puzzle)):
        j.seed(101+i)
        play()
    j.seed(20)
    o.reverb(o.room,.51,.008,.55)
    o.reverb(o.hall,2.83,.028,.46)
    x = o.band(o.mix,32,16150)
    t = time(END-START)+START
    width = np.interp(t,[91,93,99,102,105,107.8,111.85,113,121,124,131],
                      [.92,.89,1.08,1.13,.76,.76,1.14,.83,.84,.98,.98])
    mid = x.mean(axis=1)
    side = (x[:,0]-mid)*width
    x[:,0] = mid+side
    x[:,1] = mid-side
    x *= (smooth((t-PICKUP)/.056)*smooth((130.965-t)/1.44)**1.36)[:,None]
    # Share gain across ears to keep the moving presses in place.
    envelope = ndimage.maximum_filter1d(np.max(np.abs(x),axis=1),int(.040*SR))
    gain = np.minimum(1,.40/np.maximum(envelope,.000001))
    x *= ndimage.uniform_filter1d(gain,int(.010*SR))[:,None]
    print(f"Peak reduction {20*math.log10(1/gain.min()):.2f} dB")
    return x


def verify(path,original):
    y = j.decoded(path)
    assert len(y)==END*SR
    if path == WAV:
        prefix = round(PICKUP*SR)
        assert np.array_equal(original[:prefix],y[:prefix])
    loudness, lra, tp = o.meter(["-i",str(path)])
    print(f"{path.name} {len(y)/SR:.3f} s  {loudness} LUFS  {lra} LU LRA  {tp} dBTP")
    for a,b in ((90,93),(93,105),(105,113),(113,121),(121,130)):
        block = y[a*SR:b*SR]
        floor = np.sqrt(np.mean(block.reshape(-1,SR//10,2)**2,axis=1)).min()
        collapse = np.mean(block.mean(axis=1)**2)/np.mean(block**2)
        print(f"{a}–{b}s  Quietest channel in 100 ms {20*math.log10(floor):.1f} dBFS  "
              f"Mono change {10*math.log10(collapse):+.2f} dB")
        assert floor>amp(-38)
        assert collapse>amp(-5)
    assert tp < -1.0
    assert np.max(np.abs(y[-SR//50:]))<amp(-80)


def render():
    original = j.decoded(j.WAV)
    assert len(original)==92*SR
    x = perform()
    raw = ["-f","f32le","-ar",str(SR),"-ac","2","-i","-"]
    loudness, _, peak = o.meter(raw,x.astype("<f4").tobytes())
    trim = min(-18.2-loudness,-2.25-peak)
    print(f"February {loudness:.1f} LUFS  {peak:.1f} dBTP  trim {trim:+.1f} dB")
    score = np.zeros((END*SR,2),dtype="<f4")
    score[:len(original)] = original
    score[START*SR:] += amp(trim)*x
    for path in (WAV,AAC):
        path.parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(["ffmpeg","-v","error","-y",*raw,"-c:a","pcm_s24le",str(WAV)],
                   input=score.tobytes(),check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(WAV),"-c:a","aac",
                    "-profile:a","aac_low","-b:a","192k","-movflags","+faststart",str(AAC)],check=True)
    for path in (WAV,AAC):
        verify(path,original)


if __name__=="__main__":
    render()
