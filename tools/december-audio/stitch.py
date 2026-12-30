# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Let the later passages into a finished web soundtrack without encoding it again.

    uv run --python 3.10 tools/december-audio/stitch.py <old.m4a> <new.m4a>

Old is any soundtrack from before the passages, with the closing or without. Only
the passages and their joins are encoded, from Through.wav. All other AAC packets
are copied, later by a whole number of packets. Any FFmpeg will do.
"""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np

import guest
from studio import frames, read, splice, sr, studio

PACKET, RUN, SPARE = 1024, 32, 8            # samples, the encoder's run-up and some air, in packets
start = frames(guest.sheet['start'])
cmd = ['ffmpeg','-nostdin','-y','-v','error']


def packets(path):
    rows = json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_packets',
        '-show_data_hash','md5','-show_entries','packet=pts,data_hash','-of','json',str(path)]))['packets']
    return {int(r['pts']):r['data_hash'] for r in rows}


def decode(path, a, b):
    x = subprocess.run([*cmd,'-i',str(path),'-af',f'atrim=start_sample={a}:end_sample={b}','-f','f32le','-ac','2','-'],
                       stdout=subprocess.PIPE,check=True).stdout
    return np.frombuffer(x,'f4').reshape(-1,2).astype(float)


def main(old, new):
    through = read(studio/'Through.wav',2)
    base = packets(old)
    stop = max(base)+PACKET
    lines,expected,joints,shift,cursor = [],[],[],0,-PACKET
    us = lambda n: n*1_000_000//sr
    def copy(path, first, last, found):
        # As in player.py: rounding up would let the concat demuxer take one packet more.
        lines.append(f"file 'file:{path.resolve()}'")
        if first > 0:
            lines.append(f'inpoint {us(first)}us')
        lines.append(f'outpoint {us(last)}us')
        done = max(0,len(expected)-1)*PACKET
        lines.append(f'duration {us(done+last-max(0,first))-us(done)}us')
        expected.extend(found[k] for k in range(first,last,PACKET))
    with TemporaryDirectory() as folder:
        for scene in sorted(guest.later,key=guest.opens.get):
            length = frames(guest.later[scene])
            assert length%PACKET == 0, f'{scene} is no whole number of packets'
            c = start+frames(guest.opens[scene])                      # on the new clock
            a = (c-guest.before)//PACKET-SPARE
            b = -(-(c+length+guest.after)//PACKET)+SPARE
            first = (a-RUN)*PACKET
            i = first-start+frames(splice)
            sound = through[i:i+(b-a+RUN+4)*PACKET]
            part = Path(folder)/f'{scene}.m4a'
            subprocess.run([*cmd,'-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','aac','-profile:a','aac_low',
                            '-b:a','128k',str(part)],input=sound.astype('<f4').tobytes(),check=True)
            copy(old,cursor,a*PACKET-shift,base)
            copy(part,RUN*PACKET,(b-a+RUN)*PACKET,packets(part))
            shift += length
            cursor = b*PACKET-shift
            joints += [(f'into {scene}',a*PACKET),(f'out of {scene}',b*PACKET)]
        copy(old,cursor,stop,base)
        comment = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format_tags=comment','-of','json',str(old)]))
        comment = comment['format'].get('tags',{}).get('comment','')
        subprocess.run([*cmd,'-copyts','-protocol_whitelist','file,pipe','-f','concat','-safe','0','-i','pipe:0','-c:a','copy',
                        '-avoid_negative_ts','disabled','-movflags','+faststart','-metadata','comment='+comment,str(new)],
                       input=('\n'.join(lines)+'\n').encode(),check=True)
    made = packets(new)
    right = {(i-1)*PACKET:h for i,h in enumerate(expected)}
    wrong = sorted(k for k in made.keys()|right.keys() if made.get(k) != right.get(k))
    assert not wrong, f'{len(wrong)} packets are missing or in the wrong place, the first at {wrong[0]/sr} s'
    print(f'{new}: {len(made)} packets, {len(base)} before. {shift} samples longer')
    # At each joint: the decoded web file against the master, 40 ms around it and a second on both sides.
    for name,at in joints:
        want = through[at-sr-start+frames(splice):][:2*sr].astype(float)
        got = decode(new,at-sr,at-sr+len(want))
        e = 20*np.log10((got-want)[:len(want)//480*480].reshape(-1,480,2).std(axis=(1,2))+1e-9)
        here = 100
        print(f'{name} at {(at-start)/sr:.3f} s: coding noise {e[here-4:here+4].max():.1f} dB at the joint, '
              f'{np.percentile(np.r_[e[:here-4],e[here+4:]],95):.1f} dB around it (95 %), music {20*np.log10(want.std()):.1f} dB')


if __name__ == '__main__':
    main(*map(Path,sys.argv[1:3]))
