# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Print just December and a through edit. No resampling or fades inside Astra."""
from pathlib import Path
import json
import sys
import subprocess
from tempfile import TemporaryDirectory
from shutil import copyfile

import numpy as np
from scipy import ndimage

from studio import assets, root, sr, beat, bar, frames, read, splice, studio, take, print_take
from pulse import time, ramp, curve
from pit import gain

sys.path.append(str(Path(__file__).resolve().parents[1]/'november-audio'))
from player import splice as packets

sheet = json.loads((assets/'cues.json').read_text())
start, duration = sheet['start'],sheet['duration']
at = {e['id']:e['start'] for e in sheet['shots']}
assert frames(at['scanner'])-frames(at['astra']) == 36*frames(bar)
assert frames(at['pretraining']) == 132*frames(bar)
pre = root/'working/november/review.wav'
pickup = root/'working/november/audio/December-Pickup.wav'
concert = root/'working/december/astra/audio/Concert.wav'
credit = '\n'.join((root/'art'/n/'credit.txt').read_text().strip() for n in ('riemann','astra'))
cmd = ['ffmpeg','-nostdin','-v','error']


def limiter(x):
    # A single stereo control keeps a moving source in its seat. Look ahead
    # over the next transient. Nothing below the ceiling sees compression.
    peaks = np.max(np.abs(x),axis=1)
    local = ndimage.maximum_filter1d(peaks,frames(.023))
    level = np.minimum(1., .731/np.maximum(local,1e-5))
    level = ndimage.uniform_filter1d(level,frames(.014))
    x *= level[:,None]
    assert np.max(abs(x)) <= .732


def assembly():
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
    join(-splice,carry,0,lambda t:ramp(t,7.62,6.01))
    join(4*bar-bar,take('Rise'),[
        (4.8,3.56),(6.38,3.41),(7.68,4.49),(12.8,4),(19.39,5.18),
        (27.2,4.89),(38.4,5.28),(41.6,4.02),(48.47,4.21),(53.2,4.4),
        (59.2,4.61),(64,4.84),(65.6,3.3)
    ],lambda t:ramp(t,at['astra'],at['astra']-.15))
    join(0,take('Workshop'),[(0,3.35),(5,3.32),(6.7,2.95),(11.6,3.72),(19,3.84),
        (27,3.07),(32,2.79),(38,2.98),(50.13,2.16),(55.2,2.59),(61.2,1.26),(65.2,1.65)])

    city = read(concert,2)
    n = frames(at['scanner']-at['astra'])
    assert len(city)==n+frames(3*bar)
    join(at['astra']-bar,city,0,lambda t:ramp(t,at['scanner']+2*bar,at['scanner']+1.68))
    join(78*bar,take('Relay'),[
        (124.8,4.39),(126.4,4.87),(129.6,5.34),(136.5,4.62),(140.68,4.8),
        (141.4,5.88),(145.3,5.86),(146.52,4.69),(149.73,4.61),(150.7,4.2),
        (156.8,4.3),(169.6,4.98),(184,5.11),(188.8,4.23)
    ])
    join(117*bar,take('Flight'),[
        (187.2,3.77),(192,3.44),(201.2,4.51),(206.4,4.35),
        (211.2,4.06),(216,4.25),(222.4,4.69),(224.9,4.06),
        (233.6,3.4),(237.8,3.62),(240,4.47)
    ])
    join(at['scanner'],take('Office'),[
        (123.2,3.27),(126.8,2.53),(130.6,3.94),(136.48,3.65),(140.6,2.35),
        (150.4,2.23),(156.4,3.16),(165.1,3.43),(174.4,3.78),(183.4,4.44),(188.8,3.81)
    ])
    join(at['bsd'],take('Journey'),[
        (188.8,3.12),(201.6,3.51),(206.4,4.05),(211.2,2.93),(216,3.52),
        (222.4,4.01),(224.7,3.55),(228.6,2.23),(234,3.68),(240,4.28)
    ])

    a,b = [frames(at[k]+splice) for k in ['astra','scanner']]
    limiter(render[frames(splice):a])
    limiter(render[b:])
    assert np.array_equal(render[a:b],city[frames(bar):frames(bar)+n])
    print(f'Astra preserved exactly across {n} stereo samples')
    end = frames(splice+duration)
    print_take('Next',render[end-2*sr:])
    chapter = render[:end]
    chapter[-2560:-896] *= ramp(np.linspace(0,1,1664),1,0)[:,None]
    chapter[-896:] = 0
    print_take('Through',chapter)
    solo = chapter[frames(splice):].copy()
    solo[:frames(.031)] *= ramp(time(.031),0,.03)[:,None]
    print_take('December',solo)


def web():
    target = root/'public/december/review.m4a'
    with TemporaryDirectory(dir=studio) as tmp:
        tmp = Path(tmp)
        original, extension, shared = [tmp/p for p in ('original.m4a','extended.m4a','chapter.m4a')]
        copyfile(root/'public/november/review.m4a',original)
        subprocess.run([*cmd,'-t',str(start-splice),'-i',str(pre),'-i',str(studio/'Through.wav'),
            '-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1',
            '-c:a','aac','-profile:a','aac_low','-b:a','128k',str(extension)],check=True)
        packets(original,extension,shared,[],sr,frames(start+duration),credit,frames(start-.071))
        probe = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
            'stream=duration_ts,sample_rate,channels:format_tags=comment','-of','json',shared]))
        fmt = probe['streams'][0]
        assert int(fmt['sample_rate'])==sr and fmt['channels']==2
        assert fmt['duration_ts']==frames(start+duration),fmt
        assert probe['format']['tags']['comment']==credit
        print(f'{shared.stat().st_size} bytes. Verified AAC handoff and credits.')
        shared.replace(target)


if __name__=='__main__':
    if '--web-only' not in sys.argv:
        assembly()
    if '--mix-only' not in sys.argv:
        web()
