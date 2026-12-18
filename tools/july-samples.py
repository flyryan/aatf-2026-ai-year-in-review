"""Fetch the recorded instruments used in the July arrangement.

Source: https://versilian-studios.com/vsco-community/ (CC0).
Kit: https://shop.karoryfer.com/pages/free-big-rusty-drums (CC0).
The git tree pins each recording to its original git object. No individual
recordings or model weights are served by the film player.
"""
import hashlib
import json
from pathlib import Path
import re
from subprocess import run,check_output
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor

PIN='440300901dfe9275fd84e0b7763af1f8443ae62e'
ROOT=Path(__file__).resolve().parents[1]/'working/july/orchestra'
DST=ROOT/'samples'
REPO='sgossner/VSCO-2-CE'
KIT='sfzinstruments/karoryfer.big-rusty-drums'
EDITION='f07ce00df34a46b6b08375be56fe116cf15782bc'


def matches(path):
    return any(re.search(phrase,path) for phrase in (
        'Percussion/(BDrumNewhit_v[34567]|Snare2-Hit(NS|SN)_v[135]|Tamb1-Shake|susCymb1-cresc-Short|cymbal-crashshort|cymbal-crash1)',
        'Percussion/Timpani/Timpani[234]_Hit_v[34]',
        'Strings/Violin Section/(Spic|susVib)/.*_[ABCDEFG]#?[34]_v2',
        'Strings/Viola Section/spic/.*_[ABCDEFG]#?[23]_v2',
        'Strings/Cello Section/spic/.*_[ABCDEFG]#?[12]_v2',
        'Strings/Cello Section/susvib/.*_[ABCDEFG]#?[12]_v3',
        'Strings/Harp/.*_[ABCDEFG]#?[345]_mf',
        'Brass/F Horn/sus/.*_[ABCDEFG]#?[23]_v[23]|Brass/F Horn/sus/.*_[DF]4_',
        'Brass/Trumpet/susvib/.*_[ABCDEFG]#?[34]_v2',
        'Woodwinds/Flute/susvib/.*_[ABCDEFG]#?[345]_v1',
        'Keys/Upright Nr1/UR1_[A-G]#?[1-6]_(pp|mf)_RR[12]',
        'Strings/Violin Section/(susVib/.*_[A-G]#?[2-4]_v1|Pizz/.*_[A-G]#?[2-4]_v2)',
        'Strings/Viola Section/susvib/.*_[A-G]#?[2-4]_v[12]',
        'Strings/Cello Section/susvib/.*_[A-G]#?[1-3]_v1',
        'Strings/Solo Contrabass/SusNV/.*_[A-G]#?[01]_v[13]',
        'Percussion/(Glock|Marimba)/',
    ))


def kit(path):
    return any(re.search(phrase,path) for phrase in (
        r'kick_24/kick/kick/k_vl(7|10|12)_',
        r'snare_14/center/(top|oh)/sn_center_vl(4|7|9)_',
        r'snare_14/brush/top/sn_b_vl6_',
        r'hihat_14/(cl_brush|cl|qo|ho)/cl/ht_(cl_b|cl|qo|ho)_vl3_',
        r'tom_(14|18)/center/cl/.*_vl5_',
    ))


def fetch(row,source,dst):
    path=row['path']
    dest=dst/path
    dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.is_file():
        tmp=dest.with_suffix('.part')
        run(['curl','--retry','2','-fsSL',source+quote(path),'-o',str(tmp)],check=True)
    else:
        tmp=dest
    pcm=tmp.read_bytes()
    key=hashlib.sha1(b'blob '+str(len(pcm)).encode()+b'\0'+pcm).hexdigest()
    if key!=row['sha'] or pcm[:4] not in (b'RIFF',b'fLaC'):
        raise ValueError('Check the recording at '+str(path))
    if tmp!=dest:
        tmp.rename(dest)
    if dest.suffix=='.flac' and not dest.with_suffix('.wav').exists():
        run(['ffmpeg','-v','error','-nostdin','-i',str(dest),'-ar','48000','-c:a','pcm_s24le',
             str(dest.with_suffix('.wav'))],check=True)
    return len(pcm)


def acquire(repo,pin,dst,manifest,choose):
    ROOT.mkdir(exist_ok=True,parents=True)
    path=ROOT/manifest
    if not path.exists():
        path.write_bytes(check_output(['curl','-fsSL',f'https://api.github.com/repos/{repo}/git/trees/{pin}?recursive=1']))
    tree=json.loads(path.read_bytes())
    if tree['sha']!=pin or tree['truncated']:
        raise ValueError('Incorrect tree for '+repo)
    chosen=[r for r in tree['tree'] if r['path'].endswith(('.wav','.flac')) and choose(r['path'])]
    print(len(chosen),'samples',sum(r['size'] for r in chosen)//1000000,'MB',flush=True)
    source=f'https://raw.githubusercontent.com/{repo}/{pin}/'
    with ThreadPoolExecutor(3) as pool:
        print(sum(pool.map(lambda r: fetch(r,source,dst),chosen)),'bytes verified')


if __name__=='__main__':
    acquire(REPO,PIN,DST,'vsco-tree.json',matches)
    acquire(KIT,EDITION,ROOT/'kit','kit-tree.json',kit)
