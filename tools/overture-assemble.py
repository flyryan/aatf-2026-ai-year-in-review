"""Join the new chapter to the video before it with no re-encoding.

Run python3 tools/overture-assemble.py May [--portrait] after rendering
the chapter. It needs the film through the month before, which isn't kept:
render that first with tools/overture-render.py. The new full-length score replaces the audio on both clips.
If the video formats differ, use the full render in overture-render.py.
"""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess as sp


def streams(path):
    return json.loads(sp.check_output([
        'ffprobe','-v','error','-show_data_hash','sha256','-show_entries',
        'stream=codec_name,width,height,profile,level,time_base,r_frame_rate,extradata_hash,nb_frames,start_time,duration',
        '-of','json',path]))['streams']


def run(*args):
    sp.run(['ffmpeg','-v','error','-xerror','-nostdin','-threads','2',*args],check=True)


def digest(path,track,*,start=None,frames=None):
    # Hash packet payloads directly. Re-exporting the two spans for
    # validation would write another copy of the whole film to disk.
    seek=[] if start is None else ['-ss',str(start)]
    span=[] if frames is None else ['-frames:v',str(frames)]
    return sp.check_output(['ffmpeg','-v','error','-nostdin',*seek,'-i',path,'-map','0:'+track,
                            *span,'-c','copy','-f','hash','-hash','sha256','-'])


def verify_video(path,frames,cut):
    packets=sp.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','packet=pts,dts,flags,duration','-of','csv=p=0',path],text=True)
    rows=[line.split(',') for line in packets.splitlines()]
    # H.264 with two frames of reorder delay, 30 fps on a 15360 Hz time base.
    assert len(rows)==frames and 'K' in rows[cut][-1]
    assert sorted(int(r[0]) for r in rows)==[512*i for i in range(frames)]
    assert all(int(r[1])==512*(i-2) and int(r[2])==512 for i,r in enumerate(rows))


def assemble(edition,portrait):
    months=['Opening','January','February','March','April','May','June','July','August']
    suffix='-Portrait.mp4' if portrait else '.mp4'
    root=Path(__file__).resolve().parents[1]
    lead=root/('AATF-2026-'+months[months.index(edition)-1]+suffix)
    chapter=root/('AATF-2026-'+edition+'-Only'+suffix)
    combined=root/('AATF-2026-'+edition+suffix)
    audio=root/'public'/edition.lower()/'score.m4a'
    first,second=streams(lead)[0],streams(chapter)[0]
    soundtrack=streams(audio)[0]
    assert first['r_frame_rate']=='30/1' and first['time_base']=='1/15360'
    for key in ['width','height','profile','level','time_base','start_time','r_frame_rate','extradata_hash']:
        assert first[key]==second[key],(key,first[key],second[key])
    offset=int(first['nb_frames'])
    frames=offset+int(second['nb_frames'])
    assert offset/30==float(first['duration']) and frames/30==float(soundtrack['duration'])
    assert frames/30==float(first['duration'])+float(second['duration'])
    with TemporaryDirectory(dir=root/'working'/edition.lower()) as folder:
        temp=Path(folder)
        # The concat demuxer sees AAC encoder delay even when the audio
        # isn't mapped. Feed it video-only tracks so the first PTS stays zero.
        for name,source in [('lead.mp4',lead),('new.mp4',chapter)]:
            run('-i',source,'-map','0:v:0','-c:v','copy',temp/name)
        listing=temp/'cut.ffconcat'
        listing.write_text("ffconcat version 1.0\n"+"".join(
            "file '"+path+"'\nduration "+track['duration']+"\n"
            for path,track in [('lead.mp4',first),('new.mp4',second)]))
        joined=temp/combined.name
        run('-f','concat','-safe','0','-auto_convert','0','-i',listing,'-i',audio,
            '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-metadata',
            'title=AATF’s 2026 AI Year in Review · '+edition,'-c','copy','-movflags','+faststart',joined)
        video,score=streams(joined)
        assert int(video['nb_frames'])==frames and video['duration']==score['duration']
        verify_video(joined,frames,offset)
        assert digest(joined,'a')==digest(audio,'a')
        assert digest(lead,'v')==digest(joined,'v',frames=offset)
        assert digest(chapter,'v')==digest(joined,'v',start=first['duration'])
        run('-i',joined,'-f','null','-')
        joined.replace(combined)
        print(combined.name,frames,'contiguous frames. Both videos and the full score match their inputs.')


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('edition',choices=['January','February','March','April','May','June','July','August'])
    parser.add_argument('--portrait',action='store_true')
    opts=parser.parse_args()
    assemble(opts.edition,opts.portrait)
