# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Score the rewind and notebook, keeping one fingertip tap on the period."""
from pathlib import Path
import importlib.util
import json
import os
import subprocess
import numpy as np

root = Path(__file__).resolve().parents[1]
work = root / "working/previously"
work.mkdir(parents=True, exist_ok=True)
times = json.loads((root/"src/previously/times.json").read_text())
original = Path(os.environ.get("AATF_OPENING_WAV", root / "working/overture/score.wav"))
if not original.exists():
    original = root / "public/overture/score.m4a"
spec = importlib.util.spec_from_file_location("score", root/"tools/overture-score.py")
s = importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)
sr = s.SR
end = int(sr * times['lead'])
s.FRAMES = end + sr
s.mix, s.room, s.hall = (np.zeros((s.FRAMES, 2)) for _ in range(3))

# The last page, in reverse. Echo the five notes of the terminal windows
# in the opposite order on the way back to the start of 2025.
for pan in (-.7,.7):
    s.air(0, times['lead']+.53, -51, 76, 340, pan, .48,.78)
    s.air(0, times['lead']+.4, -60, 495, 1560, pan, .24,.59)
for t,n,v,p in [(.1,86,-29,.36),(.86,81,-28,.25),(1.62,78,-27,.06),(2.54,76,-28,-.09),(3.48,74,-26,-.2)]:
    s.piano(t,n,v,p,3.55,.5)
s.chime(.11,-31,.3,s.hz(86),late=.65,tail=1.2)
# The numeral rolls into the existing page. Only its landing rings.
s.air(.39,1.22,-34,220,1720,.24,.54,.49,.27)
s.chime(1.58,-33,.24,s.hz(78),late=.5,tail=.68)
s.air(2.45,2.15,-34,110,1240,.12,.99,.9,.34)
# Keep the note lengths acoustic. New voicings carry the two holds rather
# than slowing down the old recording or stretching the 52-second master.
for t,n,v,length,pan in [(.1,57,-35,5.25,-.28),(.9,62,-35,5.3,.27),(2.05,54,-34,4.96,-.18),
      (4.16,69,-36,4.9,.45),(5.6,59,-32,5.1,.12),(6.5,66,-33,4.35,-.24),
      (7.03,74,-35,4.35,.24),(9.22,55,-33,5.4,-.18),(10.33,62,-32,5.86,.17),
      (11.06,71,-35,4.77,.34),(12.46,64,-36,4.43,-.31),(14.35,57,-34,5.46,.2),
      (15.05,66,-35,4.37,-.18),(15.99,62,-33,4.96,-.1),(18.39,55,-34,4.38,-.24),
      (18.76,71,-36,4.9,.24),(19.87,62,-34,4.82,.13),(21.88,59,-34,4.45,-.14),
      (22.51,66,-36,4.43,.36),(23.91,62,-33,4.23,-.2),(25.41,57,-34,5.33,.2),
      (26.61,64,-37,3.17,-.29),(27.26,66,-35,4.93,.2),(28.32,62,-33,4.3,-.17)]:
    s.strings(t,length,n,v,pan,attack=1.03,release=1.2)
for when,n,db in [(4.36,50,-29),(5.62,57,-30),(6.51,62,-28),(7.43,66,-28),(8.34,69,-27),
      (9.22,71,-29),(10.08,74,-26),(10.86,78,-28),(11.52,81,-26),(12.09,78,-29),
      (12.94,55,-29),(13.67,62,-30),(14.97,69,-29),(15.81,71,-28),(16.78,74,-26),
      (17.98,81,-30),(18.84,79,-29),(19.82,74,-27),(20.61,71,-30),(21.41,67,-29),
      (22.25,62,-28),(23.09,66,-31),(23.93,69,-29),(24.76,71,-28),(25.58,69,-29),
      (26.42,64,-28),(27.24,57,-31),(28.12,69,-28),(29.45,66,-30),(30.81,74,-28)]:
    s.piano(when,n,db,pan=(n-65)/50,length=3.65,late=.45)
start=times['startScroll']
travel=times['endScroll']-start
s.air(start,travel,-33,126,720,-.14,3.3,2.4,.15)
s.air(start+.43,travel-.65,-39,830,4060,.21,3.41,2.16,.17)
s.chime(times['settle'],-32,.16,s.hz(81),late=.51,tail=1.08)
# A soft felt stroke travels with the gold mark, without an extra tap.
dt=times['marked']-times['mark']
st=s.time(dt)
s.print_sound(times['mark'],s.fade(st,.23,.24)*(.6*s.noise(st,220,780)+.22*s.noise(st,850,2700)),
              -35,-.42+.84*s.smooth(st/dt),.14)
s.air(times['exit'],4.33,-36,110,1130,.16,2.17,1.96,.21)
s.air(times['book'],3.47,-35,125,850,-.2,1.5,1.69,.26)
s.paper(times['overhead']-.21,.84,-34,.14,-.18,.24)
# The tip makes a short graphite mark, never a knock on the wood.
# Use the same noise buffer length for each touch so later strings, paper
# and room reflections retain their original seeded performance.
def touch(at, x, duration, db, lo=1100, hi=6600):
    t = s.time(.33)
    grain = s.noise(t, lo, hi*s.uniform(.92,1.04))
    pressure = np.sin(np.pi*np.clip(t/duration,0,1))**2
    s.print_sound(at, grain*pressure, db, x, .12)

# Each pencil stroke ends before the tip lifts to start another letter.
for i,(start,stop) in enumerate(times['letters']):
    start = times['write'] + start
    length = times['write'] + stop - start
    x = -.34 + i*.09
    if i==6:
        touch(start, x, length, -35)
    else:
        touch(start, x, min(length,.058), -39)
        spans = (0.,.57,1.) if i in [0,1,3,7] else (0.,1.)
        for j in range(len(spans)-1):
            s.pencil_stroke(start+length*spans[j],length*(spans[j+1]-spans[j]),.98+.07*((i+j)%4),-27-j,
                            travel=(x,x+.058))
s.paper(times['ink']+.07,.51,-33,.23,.57,.36)
touch(times['lead']-.71, .56, .19, -44, 340, 1750)
s.paper(times['lead']-.45,.37,-35,.16,-.23,.12)
s.reverb(s.room,.51,.008,.55)
s.reverb(s.hall,2.83,.028,.46)
x = s.band(s.mix,32,16150)
t = np.arange(s.FRAMES)/sr
x *= (s.smooth(t/.034)*(1-s.smooth((t-times['lead']+.32)/1.28)))[:,None]
def decode(file):
    raw = subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(file),'-ar',str(sr),'-ac','2','-f','f32le','-'])
    return np.frombuffer(raw,dtype='<f4').reshape(-1,2)
body=decode(original)[:52*sr]
assert body.shape==(52*sr,2)
# Hold the previous music gain fixed when adjusting the pencil sounds.
x *= s.amp(min(2.130974784443751, -4.5-20*np.log10(abs(x).max())))
out=np.zeros((end+len(body),2))
out[end:]=body
out[:len(x)]+=x
# Mix one leaf at the desk, sweeping with the fold from right to left.
# Leave the fifth chime and the pencil's first stroke on the original clock.
turn = times['notebook']
duration = turn['settle'] - turn['lift']
s.FRAMES = round((duration + .13)*sr)
s.mix, s.room, s.hall = (np.zeros((s.FRAMES, 2)) for _ in range(3))
s.paper(0, .32*duration, -39, .46, .33, .31)
s.paper(.18*duration, .66*duration, -39, .36, -.52, .92)
s.paper(.63*duration, .34*duration, -38, -.38, -.61, .62)
# Keep a little of the original quiet buckling under the actual leaf.
# Its weight shifts towards the spine just before the page settles.
recording = root/"art/overture/foley/leaf.flac"
sample = decode(recording).mean(axis=1)
t = np.arange(s.FRAMES)/sr
leaf = s.band(np.interp(.035*sr+1.206*t*sr, np.arange(len(sample)), sample), 122, 5260)
s.print_sound(0,leaf*s.fade(t,.044,.131),-28.7,.49-1.02*s.smooth(t/duration),.16)
s.reverb(s.room, .27, .008, .45)
foley = s.band(s.mix, 85, 13500)
foley *= s.fade(np.arange(s.FRAMES)/sr, .013, .078)[:,None]
lift = round(turn['lift']*sr)
finish = lift + len(foley)
assert finish < round(12.4*sr)
out[end+lift:end+finish] += foley

# The archived opening has a sheet flapping from +0.08, with two knocks
# at +1.72 and +2.84. Here he is just following the line with his finger.
# Rebuild the desk sound for that gesture only. Cross back to the original
# room well before the single visible contact at +4.74.
reading_length = 3.66
s.FRAMES = round(reading_length*sr)
s.mix, s.room, s.hall = (np.zeros((s.FRAMES, 2)) for _ in range(3))
for pan in (-.73,.73):
    s.air(0,reading_length,-50,75,373,pan,.036,.15)
    s.air(0,reading_length,-63,410,1690,pan,.036,.15)

def glide(start, length, left, right, level):
    t = s.time(length)
    # Soft friction builds with motion, losing pressure at either end.
    u = t/length
    pressure = np.sin(np.pi*u)**1.42 * (1 + .08*s.drift(t,7))
    paper = .74*s.noise(t,390,1140) + .4*s.noise(t,1350,3600)
    s.print_sound(start, pressure*paper, level, left+(right-left)*s.smooth(u), .14)

glide(.36, 1.23, -.24, .32, -40)
glide(1.86, 1.30, -.32, .14, -41)
s.reverb(s.room,.38,.008,.47)
reading = s.band(s.mix,65,7900)
blend = s.fade(np.arange(s.FRAMES)/sr, .065, .49)[:,None]
out[end:end+s.FRAMES] += blend * (reading - body[:s.FRAMES])
rejoin = s.FRAMES
assert np.max(abs(out))<1
wav=work/'score.wav'
aac=work/'score.m4a'
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-',
                '-c:a','pcm_s24le',str(wav)],input=out.astype('<f4').tobytes(),check=True)
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-c:a','aac','-b:a','224k','-movflags','+faststart',str(aac)],check=True)
# The release resumes the through-score at 16 s, exactly on an AAC
# packet boundary. Keep the negative priming packet and the same edit list.
duration = times["lead"] + 16
assert duration*sr % 1024 == 0
intro = work / "intro.m4a"
subprocess.run(["ffmpeg","-v","error","-y","-copyts","-i",str(aac),"-t",str(duration),
                "-c:a","copy","-avoid_negative_ts","disabled","-movflags","+faststart",str(intro)],check=True)
assert np.array_equal(decode(intro),decode(aac)[:duration*sr])
# Outside the reading gesture and page rustle the original master must survive
# exactly. Decoded AAC needs one 24-bit rounding step.
render = decode(wav)[end:]
delta = max(float(np.max(np.abs(render[a:b] - body[a:b]))) for a,b in [(rejoin,lift),(finish,len(body))])
assert np.max(np.abs(render[lift:finish] - body[lift:finish])) > .005
assert delta <= (2**-23 if original.suffix.lower() == '.m4a' else 0)
# The last piano note fades while the hand arrives. From there to the
# camera cut, only the tap on the period should break the soft paper bed.
def check_reading(samples):
    windows = samples[:6*sr].reshape(600, sr//100, 2)
    levels = np.mean(windows**2, axis=(1,2))
    loud = np.flatnonzero(levels[55:] > s.amp(-36)**2) + 55
    # Align to the pressure peak in Paper.draw, allowing one AAC window.
    assert len(loud) and 473 <= loud[0] <= 475 and loud[-1] < 490, \
        f"Check fingertip contact at +4.74 s. Loud windows (centiseconds) {loud}"
    assert levels[474:478].max() > s.amp(-31)**2, 'Missing final tap'
    print('Single contact at', times['lead'] + loud[0]/100, 's')

check_reading(render)
check_reading(decode(aac)[end:])
match = 'sample-identical to' if delta == 0 else 'within one 24-bit step of'
print('Preview duration',len(out)/sr, 's. Master outside the hand sweep and paper turn is',match,original.name)
print('First seconds, RMS dBFS',np.round(10*np.log10((out[:end+sr*2].reshape(-1,2*sr)**2).mean(axis=1)),2))
print('LUFS, LRA, true peak',s.meter(['-i',str(aac)]))
