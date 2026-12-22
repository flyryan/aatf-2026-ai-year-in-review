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
assert at['scanner'] - at['astra'] == 36*bar
assert frames(at['pretraining']) == 117*frames(bar)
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
        (27.2,4.89),(38.4,5.28),(41.6,4.02),(47,4.21),(50,4.4),
        (56,4.61),(60.8,4.84),(62.4,3.3)
    ],lambda t:ramp(t,at['astra'],at['astra']-.836))
    join(0,take('Workshop'),[(0,3.35),(5,3.32),(6.7,2.95),(11.6,3.72),(19,3.84),
        (27,3.07),(32,2.79),(38,2.98),(48,2.16),(52,2.59),(58,1.26),(62,1.65)])

    city = read(concert,2)
    n = frames(at['scanner']-at['astra'])
    assert len(city)==n+frames(3*bar)
    join(at['astra']-bar,city,0,lambda t:ramp(t,at['scanner']+2*bar,at['scanner']+1.68))
    join(76*bar,take('Relay'),[
        (121.6,4.39),(123.2,4.87),(126.4,5.34),(133.3,4.62),(137.48,4.8),
        (138,5.88),(140.6,5.86),(141.41,4.69),(143.55,4.61),(144.3,4.2),
        (150.4,4.3),(157.6,4.98),(166.4,5.11),(171.2,4.23)
    ])
    join(106*bar,take('Flight'),[
        (169.6,3.77),(172.8,3.44),(177.4,4.51),(182.4,4.35),
        (187.2,4.06),(192,4.25),(198.4,4.69),(200.9,4.06),
        (209.6,3.4),(213.8,3.62),(216.1,4.47)
    ])
    join(at['scanner'],take('Office'),[
        (120,3.27),(123.6,2.53),(127.4,3.94),(133.28,3.65),(137.4,2.35),
        (144,2.23),(150,3.16),(155.35,3.43),(160,3.78),(166,4.44),(171.2,3.81)
    ])
    join(at['bsd'],take('Journey'),[
        (171.2,3.12),(177.6,3.51),(182.4,4.05),(187.2,2.93),(192,3.52),
        (198.4,4.01),(200.7,3.55),(204.6,2.23),(210,3.68),(216,4.28)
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
