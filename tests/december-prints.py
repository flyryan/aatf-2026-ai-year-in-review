"""Check the actual December MP4, including the edits around Astra and Claude’s film."""
from argparse import ArgumentParser
from array import array
from json import loads
from pathlib import Path
import re
from subprocess import check_output


def read(path):
    return loads(Path(path).read_text())


def probe(path, *flags):
    return loads(check_output(['ffprobe', '-v', 'error', *flags, '-of', 'json', path]))


def decode(*args):
    return check_output(['ffmpeg', '-v', 'error', '-xerror', '-nostdin', *args, '-'])


def pictures(path, start, count):
    return decode('-ss', str(start), '-i', path, '-map', '0:v:0', '-frames:v', str(count),
                  '-pix_fmt', 'yuv420p', '-f', 'hash', '-hash', 'sha256')


def sound(path, t):
    samples = decode('-ss', str(t), '-i', path, '-map', '0:a:0', '-t', '0.4',
                     '-ac', '1', '-c:a', 'pcm_s16le', '-f', 's16le')
    return array('h', samples)


def captions(path):
    srt = decode('-i', path, '-map', '0:s:0', '-f', 'srt').decode().strip()
    result = []
    for cue in srt.split('\n\n'):
        _, timing, words = cue.split('\n')
        times = []
        for stamp in timing.split(' --> '):
            h, m, s, ms = map(int, re.split('[:,]', stamp))
            times.append(((h*60 + m)*60 + s)*1000 + ms)
        result.append((*times, words))
    return result


def sonnet():
    # Claude's sound captions live with its film, not in the chapter's list.
    return loads(check_output(['node', '--experimental-strip-types', '-e',
        "import('./src/opus/sounds.ts').then(m=>console.log(JSON.stringify(m.sounds())))"]))


def check(portrait):
    label = '-Portrait' if portrait else ''
    film = 'AATF-2026-December-Only' + label + '.mp4'
    source = 'AATF-2026-Astra' + label + '.mp4'
    mix = 'working/december/audio/December.wav'
    marks = read('art/december/cues.json')
    descriptions = read('art/december/guide.json')
    script = read('art/december/listen.json')
    start = {s['id']: s['start'] for s in marks['shots']}
    info = probe(film, '-show_streams', '-show_format', '-show_chapters')
    v, a, sub, chapter = info['streams']
    assert chapter['codec_type'] == 'data'
    assert v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p'
    assert (v['width'], v['height']) == ((1080, 1920) if portrait else (1920, 1080))
    assert v['color_space'] == v['color_transfer'] == v['color_primaries'] == 'bt709'
    assert v['r_frame_rate'] == v['avg_frame_rate'] == '60/1'
    assert v['time_base'] == '1/15360'
    assert a['codec_name'] == 'aac' and a['channels'] == 2 and a['sample_rate'] == '48000'
    assert v['disposition']['default'] == a['disposition']['default'] == 1
    assert sub['codec_name'] == 'mov_text' and sub['tags']['language'] == 'eng'
    assert sub['disposition']['default'] == 0
    credits = [Path(f'art/{name}/credit.txt') for name in ('astra', 'opus')]
    credits = '\n'.join(p.read_text().strip() for p in credits if p.exists())
    assert credits == info['format']['tags']['comment']
    assert float(info['format']['duration']) == marks['duration']
    for track in (v, a):
        assert float(track['start_time']) == 0 and float(track['duration']) == marks['duration']
    count = round(60 * marks['duration'])
    assert int(v['nb_frames']) == count
    pts = probe(film, '-select_streams', 'v:0', '-show_entries', 'packet=pts')['packets']
    assert sorted(p['pts'] for p in pts) == list(range(0, count*256, 256))
    assert len(info['chapters']) == len(start)
    expected = []
    for i, (key, t) in enumerate(start.items()):
        end = start[marks['shots'][i+1]['id']] if i+1 < len(start) else marks['duration']
        marker = info['chapters'][i]
        assert float(marker['start_time']) == t and float(marker['end_time']) == end, key
        assert marker['tags']['title'] == descriptions[key]['title'], key
        origin = round(1000*t)
        if key == 'astra':
            lines = captions(source)
        elif key == 'opus':
            # Its own clock starts one bar into the shot.
            wait = read('art/opus/sonnet.json')['prelude']
            lines = [(round(1000*(x+wait)), round(1000*(y+wait)), s) for x, y, s in sonnet()]
        else:
            lines = [(round(1000*x), round(1000*y), s) for x, y, s in script[key]]
        expected.extend((origin+x, origin+y, s) for x, y, s in lines)
    assert captions(film) == expected, 'Check timed text'
    print(f'{film} · {count} frames, {len(start)} chapters and {len(expected)} sound cues', flush=True)
    # Compare decoded audio to the PCM master on both sides of each edit.
    # A delay of even one video frame would be visible at the glass or projector.
    for t in [1.2, start['astra']-0.5, start['astra']+0.2, start['astra']+24,
              start['scanner']-0.5, start['scanner']+0.2, start['opus']-0.5, start['opus']+0.2,
              start['pretraining']-0.5, start['pretraining']+0.2, marks['duration']-1.2]:
        ref, out = sound(mix, t), sound(film, t)
        assert len(ref) == len(out) == 19200
        error = sum((x-y)**2 for x, y in zip(ref, out))
        assert error < .03*sum(x*x for x in ref), f'Check stereo mix or sync at {t}'
    n = round(60*(start['scanner']-start['astra']))
    assert pictures(film, start['astra'], n) == pictures(source, 0, n), 'Astra picture changed'
    print(f'Sample alignment OK. All {n} frames of Astra match the approved print.', flush=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--portrait', action='store_true')
    check(parser.parse_args().portrait)
