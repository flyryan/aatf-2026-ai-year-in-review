# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""The files the page plays.

    uv run --python 3.10 --offline tools/ending/audio/join.py

    public/ending/score.m4a     the ending alone, from the landing
    public/ending/review.m4a    December's sound and the ending behind it
    public/ending/landing.m4a   December's sound and the landing, for a film that ends there

print.py and alone.py may run on another machine. Then only Handles.flac and
Alone.flac come here, and nothing here writes a large file.

December's packets are copied, not encoded again. The joint lies on a packet a
second before the landing, where both recordings are the same music. December's
own file is only read.
"""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np

from stage import duration, load, read, root, sr, work

december = root/"public/december/review.m4a"
out = root/"public/ending"
PACKET = 1024
START, alone = map(float, subprocess.check_output(["node", "--experimental-strip-types", "--no-warnings", "-e", "import('./src/ending/timing.ts').then(m=>console.log(m.start,m.alone))"],
                                                  cwd=root, text=True).split())  # the landing on December's clock, and its length when nothing follows
JOINT = round(START*sr)//PACKET-46                          # in packets
RUN = 32                                                    # packets of run-up for the encoder


def packets(path):
    rows = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_packets", "-show_data_hash", "md5",
                                               "-show_entries", "packet=pts,data_hash", "-of", "json", str(path)]))["packets"]
    return [(int(r["pts"]), r["data_hash"]) for r in rows]


def info(path):
    d = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
                                            "stream=codec_name,profile,channels,sample_rate,start_time,duration,nb_frames:format_tags=comment", "-of", "json", str(path)]))
    return dict(d["streams"][0], comment=d["format"].get("tags", {}).get("comment"))


def decode(path, start=0., length=None):
    """FFmpeg's decoder, from the beginning of the file."""
    x = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(x, "f4").reshape(-1, 2)
    return x[round(start*sr):None if length is None else round((start+length)*sr)]


def apple(path, around, reach=400):
    """The decoder of macOS and iOS, which Safari uses too, `reach` packets before
    and behind a packet. Gives the sound and the sample it begins at."""
    first = around-reach
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{(first+.5)*PACKET/sr:.9f}", "-i", str(path), "-frames:a", str(2*reach), "-c:a", "copy", "-f", "adts", d+"/a.aac"], check=True)
        subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16", d+"/a.aac", d+"/a.wav"], check=True)
        return read(Path(d)/"a.wav", 2), first*PACKET


def main(source="Handles", length=duration, name="review.m4a"):
    out.mkdir(parents=True, exist_ok=True)
    new = work/name                                         # it takes its place in the film when it is proved
    before = info(december)
    assert (before["codec_name"], before["profile"], before["channels"], before["sample_rate"]) == ("aac", "LC", 2, "48000")
    handles = load(source)                                  # two seconds before the landing are December's own
    first = round(START*sr)-(JOINT-RUN)*PACKET              # samples before the landing
    assert 0 < first <= 2*sr
    x = handles[2*sr-first:2*sr+round(length*sr)]
    tool = root/"working/ffmpeg-9.0.2"
    env = dict(os.environ, DYLD_FALLBACK_LIBRARY_PATH=str(tool/"lib"))
    with tempfile.TemporaryDirectory() as d:
        tail = Path(d)/"tail.m4a"
        subprocess.run([str(tool/"bin/ffmpeg"), "-y", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-", "-c:a", "aac", "-profile:a", "aac_low",
                        "-b:a", "128k", "-movflags", "+faststart", str(tail)], input=x.astype("<f4").tobytes(), check=True, env=env)
        cut = JOINT*PACKET/sr
        parts = [f"file 'file:{december}'", f"outpoint {cut:.9f}", f"duration {cut:.9f}", f"file 'file:{tail}'", f"inpoint {RUN*PACKET/sr:.9f}"]
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-copyts", "-protocol_whitelist", "file,pipe", "-f", "concat", "-safe", "0", "-i", "pipe:0", "-c:a", "copy",
                        "-avoid_negative_ts", "disabled", "-movflags", "+faststart", "-metadata", "comment="+before["comment"], str(new)],
                       input="\n".join(parts)+"\n", text=True, check=True)
        mine = packets(tail)
    theirs, joined = packets(december), packets(new)
    a = [p for p in theirs if p[0] < JOINT*PACKET]
    b = [(t+(JOINT-RUN)*PACKET, h) for t, h in mine if t >= RUN*PACKET]
    assert joined[:len(a)] == a, "December's packets have changed"
    assert joined[len(a):] == b, "the ending's packets are not where they belong"
    after = info(new)
    assert after["comment"] == before["comment"]
    assert float(after["start_time"]) == 0 and abs(float(after["duration"])-START-length) < .022, after
    print(f"packets: {len(a)} of December, untouched, then {len(b)} of the ending. {after['duration']} s")
    # What comes out at the joint, against December before it and the print after it.
    ref = decode(december)
    for by, (y, start) in (("FFmpeg", (decode(new), 0)), ("Apple", apple(new, JOINT))):
        want, i = ref[JOINT*PACKET-sr:JOINT*PACKET], JOINT*PACKET-start
        want = np.concatenate((want, x[RUN*PACKET:RUN*PACKET+sr])).astype(float)
        off = min(range(-2200, 2201, 1), key=lambda k: np.abs(y[i-600+k:i+600+k].astype(float)-want[sr-600:sr+600]).sum())
        e = (y[i-sr+off:i+sr+off]-want).reshape(-1, 480, 2).std(axis=(1, 2))
        e = 20*np.log10(e+1e-9)
        level = 20*np.log10(want.std())
        near = e[96:104].max()
        print(f"{by}: offset {off} samples, music {level:.1f} dB, coding noise within 40 ms of the joint {near:.1f} dB, elsewhere at most {max(e[:90].max(), e[110:].max()):.1f} dB, length {len(y)/sr:.3f} s")
        assert near < max(e[110:].max(), -30)+3, "the joint can be heard"
    os.replace(new, out/name)                               # nobody ever finds half a file
    if name == "review.m4a":
        import print as desk_
        desk_.encode()
        shutil.copyfile(work/"Ending.m4a", work/"score.m4a")
        os.replace(work/"score.m4a", out/"score.m4a")
    print({p.name: f"{p.stat().st_size/1e6:.1f} MB "+hashlib.sha256(p.read_bytes()).hexdigest()[:12] for p in sorted(out.glob("*.m4a"))})


if __name__ == "__main__":
    main()
    main("Alone", alone, "landing.m4a")
