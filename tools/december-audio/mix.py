# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Print just December and a through edit. No resampling or fades inside Astra.

The band's run is kept in Run.wav. To change only Claude's film, print a new
Sonnet.wav and use --guest. It joins the film to that run and encodes it.
"""
from argparse import ArgumentParser
from pathlib import Path
import os
import json
import sys
import subprocess
from tempfile import TemporaryDirectory
from shutil import copyfile

import numpy as np
from scipy import ndimage

from studio import root, sr, beat, bar, frames, read, splice, studio, take, print_take
import guest
from pulse import time, ramp, curve
from pit import gain

sys.path.append(str(Path(__file__).resolve().parents[1]/'november-audio'))
from player import splice as packets

# The levels below follow the band's clock, which has no pause for the film.
sheet, at, duration = guest.sheet, guest.played, guest.through
start = sheet['start']
# The last three stories. The desk is quiet to leave room for the whole
# orchestra, which stays under December's loudest place.
onward = [(240,6.4),(241.6,7.4),(244,6.4),(245.6,5.8),(246.4,5.4),(248,4.6),(249.6,5),
          (251.2,7),(254.4,6.4),(256,4.8),(258.4,2.2),(259.2,.8),(261.5,-1.1),(262.4,-2.1),(263.2,-1.5),(264,1.2),
          (265.6,5),(267.2,7),(269,8.9),(270.4,10),(272,10.4)]
late = [(240,4),(243.2,4),(251.2,3),(254.4,3.2),(258,4),(262.4,4.4),(264,4.6),(268,5.4),(270.4,6.2),(272,6.2)]
levels = dict(
    Kept=[(4.8,3.56),(6.38,3.41),(7.68,4.49),(12.8,4),(19.39,5.18),
          (27.2,4.89),(38.4,5.28),(41.6,4.02),(48.47,4.21),(53.2,4.4),
          (59.2,4.61),(64,4.84),(65.6,3.3)],
    Held=[(0,3.35),(5,3.32),(6.7,2.95),(11.6,3.72),(19,3.84),
          (27,3.07),(32,2.79),(38,2.98),(50.13,2.16),(55.2,2.59),(61.2,1.26),(65.2,1.65)],
    Carry=[(187.2,3.77),(192,3.44),(201.2,4.51),(206.4,4.35),
           (211.2,4.06),(216,4.25),(222.4,4.69),(224.9,4.06),
           (233.6,3.4),(237.8,3.62),(240,4.47)],
    Journey=[(188.8,3.12),(201.6,3.51),(206.4,4.05),(211.2,2.93),(216,3.52),
             (222.4,4.01),(224.7,3.55),(228.6,2.23),(234,3.68),(240,4.28)])
levels |= dict(Down=onward,Rails=late)
# What still rings when a passage begins, with the time each take starts at.
# Then the passage, music and effects, on its own clock.
passages = dict(
    locks=(at['edit'],dict(Kept=at['edit']-bar,Held=at['edit']-bar),
          dict(Locks=[(0,5.2),(1.6,4.7),(3,3.6),(3.3,1.8),(4.8,3.2),(6.4,3.9),(8,3.6),(9.6,3.6)],Brass=[(0,2.6),(9.6,2.6)])),
    vote=(at['metr'],dict(Carry=117*bar,Journey=at['bsd']),
          dict(Vote=[(0,4.8),(2.5,4.5),(2.8,3.2),(3.6,4.8),(4.8,4.6),(6.4,4.8)],Board=[(0,4),(6.4,4)])),
    ride=(at['slowdown']+4.8,dict(Down=at['slowdown']+4.8-bar,Rails=at['slowdown']+4.8-bar),
          dict(Ride=[(0,8.8),(1.6,10.2),(4.8,9.8),(6.4,8.8),(8,8.4),(9.6,5),(11.2,2),(12.4,4),(13.6,7),(14.4,8.8),(17,9.2)],Track=[(0,5.6),(1.6,6.2),(14.4,5.8),(17,5.6)])))
passages = {k:v for k,v in passages.items() if k in guest.later}
assert frames(at['scanner'])-frames(at['astra']) == 36*frames(bar)
assert frames(at['pretraining']) == 132*frames(bar)
assert at['edit'] == 44.8 and at['metr'] == 240
pre = root/'working/november/review.wav'
pickup = root/'working/november/audio/December-Pickup.wav'
concert = root/'working/december/astra/audio/Concert.wav'
# Claude's film only needs a line here if it borrows a recording.
credits = [root/'art'/n/'credit.txt' for n in ('riemann','astra','opus')]
credit = '\n'.join(p.read_text().strip() for p in credits if p.parent.name!='opus' or p.exists())
cmd = ['ffmpeg','-nostdin','-v','error']
# The web join only finds November's packets with the FFmpeg that made them.
# uv puts Homebrew's newer one first, so choose the saved copy here.
saved = root/'working/ffmpeg-9.0.2'
os.environ['PATH'] = f"{saved/'bin'}{os.pathsep}{os.environ['PATH']}"
os.environ['DYLD_FALLBACK_LIBRARY_PATH'] = str(saved/'lib')


def limiter(x):
    # A single stereo control keeps a moving source in its seat. Look ahead
    # over the next transient. Nothing below the ceiling sees compression.
    peaks = np.max(np.abs(x),axis=1)
    local = ndimage.maximum_filter1d(peaks,frames(.023))
    level = np.minimum(1., .731/np.maximum(local,1e-5))
    level = ndimage.uniform_filter1d(level,frames(.014))
    x *= level[:,None]
    assert np.max(abs(x)) <= .732


def tracks(folder, scene, loud, length, old, new):
    """The parts of a passage before the limiter, 24 bit. Every file starts on a bar
    line, one bar before its cut. Added up they are what let_in hears."""
    import wave
    n = guest.before+guest.after
    end,passage = guest.fades(length)
    here = frames(guest.opens[scene])-frames(bar)
    parts = {f'{scene}-{kind}':(x*passage,here,length+frames(bar)+2*frames(bar)) for kind,x in zip(('music','effects'),new)}
    parts |= {f'{scene}-ring-{kind}':(x*end,here,3*frames(bar)) for kind,x in zip(('music','effects'),old)}
    follows = loud[guest.before:-guest.before]-sum(old)*end
    parts[f'{scene}-next'] = (follows,here+length,3*frames(bar))
    folder.mkdir(parents=True,exist_ok=True)
    for name,(x,first,size) in parts.items():
        i = frames(bar)-guest.before
        whole = np.zeros((size,2))
        whole[i:i+len(x)] = x[:size-i]
        assert np.max(np.abs(whole)) < 1, name
        whole = np.round(whole*2**23).astype('<i4')
        with wave.open(str(folder/(name+'.wav')),'wb') as f:
            f.setnchannels(2); f.setsampwidth(3); f.setframerate(sr)
            f.writeframes(whole.reshape(-1,1).view('u1').reshape(-1,4)[:,:3].tobytes())
        print(f'{name}.wav starts at {first}, {size} samples, peak {np.max(np.abs(x)):.3f}')


def assembly(folder, separate=None):
    # Keep the full extra four bars as the head of the next edit. Work
    # in chunks to limit memory on machines also rendering the film.
    render = np.zeros((frames(splice+duration+6*bar),2),dtype='f4')
    def join(at,source,levels,trim=None):
        i = frames(at+splice)
        for p in range(0,len(source),sr*7):
            w = source[p:p+7*sr]
            t = at+(p+np.arange(len(w)))/sr
            vol = gain(curve(t,levels)) if isinstance(levels,list) else np.full(len(w),gain(levels))
            if trim:
                vol *= trim(t)
            render[i+p:i+p+len(w)] += w*vol[:,None]
    # The December pickup is the full level limited print, beginning
    # two seconds before November ends. Replace only its short exit fade.
    carry = read(pickup,2)
    last = np.frombuffer(subprocess.check_output([
        *cmd,'-sseof','-2','-i',str(pre),'-f','f32le','-'
    ]),dtype='<f4').reshape(-1,2)
    assert np.array_equal(carry[:len(last)-2560],last[:-2560])
    # November's players bring the band to the downbeat at 6.4 and ring out under it.
    join(-splice,carry,0,lambda t:ramp(t,7.98,6.7))
    join(4*bar-bar,take('Rise'),levels['Kept'],lambda t:ramp(t,at['astra'],at['astra']-.15)*gain(1.2*ramp(t,12.2,7.4)*ramp(t,4.9,6.2)))
    join(0,take('Arrive'),3.8,lambda t:ramp(t,15.9,14.9))
    join(0,take('Workshop'),levels['Held'])

    city = read(concert,2)
    n = frames(at['scanner']-at['astra'])
    assert len(city)==n+frames(3*bar)
    join(at['astra']-bar,city,0,lambda t:ramp(t,at['scanner']+2*bar,at['scanner']+1.68))
    join(78*bar,take('Relay'),[
        (124.8,4.39),(126.4,4.87),(129.6,5.34),(136.5,4.62),(140.68,4.8),
        (141.4,5.88),(145.3,5.86),(146.52,4.69),(149.73,4.61),(150.7,4.2),
        (156.8,4.3),(169.6,4.98),(184,5.11),(188.8,4.23)
    ])
    # Lyria's tune comes home on the D at 153.6. The towers' bells follow it.
    join(92*bar,take('Answer'),[(147.2,4.6),(160,4.6)])
    # Carry is Flight up to the end of the galaxies, sample for sample. Its
    # players stop there, and Onward takes over under their hall.
    join(117*bar,take('Carry'),levels['Carry'])
    join(149*bar,take('Onward'),onward)
    join(at['scanner'],take('Office'),[
        (123.2,3.27),(126.8,2.53),(130.6,3.94),(136.48,3.65),(140.6,2.35),
        (150.4,2.23),(156.4,3.16),(165.1,3.43),(174.4,3.78),(183.4,4.44),(188.8,3.81)
    ])
    join(at['bsd'],take('Journey'),levels['Journey'])
    join(at['metr'],take('Late'),late)

    # Two scenes and nine bars of train came later. The print is opened for them on
    # a downbeat. Take what is needed there before the limiter hears it.
    before,after = guest.before,guest.after
    loud = {k:render[frames(t+splice)-2*before:frames(t+splice)+after+before].astype(float) for k,(t,*_) in passages.items()}
    a,b = [frames(at[k]+splice) for k in ['astra','scanner']]
    limiter(render[frames(splice):a])
    limiter(render[b:])
    assert np.array_equal(render[a:b],city[frames(bar):frames(bar)+n])
    print(f'Astra preserved exactly across {n} stereo samples')
    # The later passage first, so that the earlier cut stays where it is.
    for scene,(opens,old,new) in sorted(passages.items(),key=lambda e:-e[1][0]):
        c,length = frames(opens+splice),frames(guest.later[scene])
        def sound(name,first,volume,start,n):
            t = start+np.arange(n)/sr
            i = frames(start-first)
            wave = np.zeros((n,2))
            piece = take(name)[max(0,i):i+n]
            wave[max(0,-i):max(0,-i)+len(piece)] = piece
            return wave*gain(curve(t,volume))[:,None]
        old = [sound(name,first,levels[name],opens-before/sr,before+after) for name,first in old.items()]
        new = [sound(name,-bar,volume,-before/sr,before+length+after) for name,volume in new.items()]
        if separate:
            tracks(separate,scene,loud[scene],length,old,new)
        render = guest.let_in(render,loud[scene],c,length,sum(old),sum(new),limiter)
        print(f'{scene} opens the print at {opens} s for {length} samples')
    print_take('Run',render,folder)
    return render


def prints(run, film, handles, folder, dry, arrival=None):
    render = guest.insert(run,*guest.load(film,handles,arrival),dry=dry)
    end = frames(splice+sheet['duration'])
    print_take('Next',render[end-2*sr:],folder)
    chapter = render[:end]
    chapter[-2560:-896] *= ramp(np.linspace(0,1,1664),1,0)[:,None]
    chapter[-896:] = 0
    print_take('Through',chapter,folder)
    solo = chapter[frames(splice):].copy()
    solo[:frames(.031)] *= ramp(time(.031),0,.03)[:,None]
    print_take('December',solo,folder)


def web(folder, target):
    version = subprocess.check_output(['ffmpeg','-version'],text=True).split()[2]
    assert version.startswith('9.0'), f'FFmpeg {version} can’t match November’s sound. Restore {saved}'
    length = frames(start+sheet['duration'])
    with TemporaryDirectory(dir=studio) as tmp:
        tmp = Path(tmp)
        original, extension, shared = [tmp/p for p in ('original.m4a','extended.m4a','chapter.m4a')]
        copyfile(root/'public/november/review.m4a',original)
        subprocess.run([*cmd,'-t',str(start-splice),'-i',str(pre),'-i',str(folder/'Through.wav'),
            '-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1',
            '-c:a','aac','-profile:a','aac_low','-b:a','128k',str(extension)],check=True)
        packets(original,extension,shared,[],sr,length,credit,frames(start-.071))
        probe = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
            'stream=duration_ts,sample_rate,channels:format_tags=comment','-of','json',shared]))
        fmt = probe['streams'][0]
        assert int(fmt['sample_rate'])==sr and fmt['channels']==2
        assert fmt['duration_ts']==length,fmt
        assert probe['format']['tags']['comment']==credit
        print(f'{shared.stat().st_size} bytes. Verified AAC handoff and credits.')
        print(target, round(length/sr,3), 'seconds')
        shared.replace(target)
    if target.is_relative_to(root/'public'):
        # Which picture each effect was printed for, for the test.
        times = json.loads((folder/'Between.json').read_text())|json.loads((folder/'Late.json').read_text())
        (root/'art/december/heard.json').write_text(json.dumps(times)+'\n')


if __name__=='__main__':
    film,around,early = guest.default_film()
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--guest',action='store_true',help='keep the band’s run and join the film again')
    parser.add_argument('--mix-only',action='store_true',help='print the WAVs without the web soundtrack')
    parser.add_argument('--web-only',action='store_true',help='encode the last print')
    parser.add_argument('--tracks',type=Path,help='also print the parts of the later passages, music and effects apart, in this folder')
    parser.add_argument('--film',type=Path,default=film)
    parser.add_argument('--handles',type=Path,help='defaults to Handles.wav beside the film, if there is one')
    parser.add_argument('--dry',action='store_true',help='leave the hall out after the band’s last note')
    parser.add_argument('--proof',type=Path,help='print everything in this folder and leave the film alone')
    args = parser.parse_args()
    folder = args.proof or studio
    folder.mkdir(parents=True,exist_ok=True)
    if not args.web_only:
        handles = args.handles or args.film.with_name(around.name)
        arrival = args.film.with_name(early.name)
        if not args.film.exists():
            raise SystemExit(f'Print Claude’s film first. {args.film} is missing')
        if not arrival.exists():
            raise SystemExit(f'Print the bar before the poem first, with tools/opus/arrival.py. {arrival} is missing')
        run = read(studio/'Run.wav',2) if args.guest else assembly(folder,args.tracks)
        prints(run,args.film,handles if handles.exists() else None,folder,args.dry,arrival)
    if not args.mix_only:
        web(folder,folder/'review.m4a' if args.proof else root/'public/december/review.m4a')
