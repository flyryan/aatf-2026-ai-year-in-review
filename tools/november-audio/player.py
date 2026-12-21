"""Keep the original AAC outside the cutaways and the river approach.

The encoder allocates bits according to previous frames. Even an insertion
of an exact number of AAC frames can change the sound of the interview a
minute later. Encode both timelines from their lossless prints and switch
between them where the two encoders produce an identical overlap frame.
"""
import json
from shutil import copyfile
import subprocess


def packets(path):
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_data_hash", "sha256",
        "-show_entries", "packet=pts,data_hash", "-of", "json", str(path)
    ])
    return {p["pts"]:p["data_hash"] for p in json.loads(data)["packets"]}


def encode(baseline, wav, target, sheet, rain, credit, sr, revision=None):
    original = target.with_name("original.m4a")
    extended = target.with_name("extended.m4a")
    # Start and stop are sample positions in the original film. The
    # river approach replaces audio in place. The cutaways add time.
    cuts, added = [(*rain,0)], 0
    for cue in sheet["inserts"]:
        at = sheet["start"]+cue["at"]
        length = cue["seconds"]
        assert abs(at*sr-round(at*sr)) < 1e-6 and (length*sr)%1024 == 0
        cuts.append((round(at*sr),round(at*sr),length*sr))
        added += length
    codec = ["-c:a", "aac", "-profile:a", "aac_low", "-b:a", "128k"]
    if revision:
        # In a foley-only revision the approved timeline is already
        # full length. Keep its compressed packets outside the retakes.
        reference, windows = revision
        copyfile(reference,original)
        cuts = [(round(a*sr),round(b*sr),0) for a,b in windows]
        added = 0
        subprocess.run(["ffmpeg","-v","error","-nostdin","-i",str(wav),*codec,str(extended)],
                       check=True)
    else:
        subprocess.run([
            "ffmpeg","-v","error","-nostdin","-i",str(baseline),"-i",str(wav),
            "-map","0:a",*codec,str(original),"-map","1:a",*codec,str(extended)
        ], check=True)
    base, edit = packets(original), packets(extended)
    end = (sheet["start"]+sheet["duration"]-added)*sr

    def match(at, shift, direction):
        p = at//1024*1024
        while abs(p-at)<4*sr:
            if base[p]==edit[p+shift]:
                return p
            p += direction*1024
        raise ValueError(f"No common AAC packet near {at/sr}")

    def stamp(samples):
        # Rounding up makes the concat demuxer include one extra frame.
        return str(samples*1_000_000//sr)+"us"

    lines, expected = [], []
    def copy(path, frames, first, stop):
        lines.append("file file:"+path.name)
        if first:
            lines.append("inpoint "+stamp(first))
        lines.append("outpoint "+stamp(stop))
        lines.append("duration "+stamp(stop-first))
        # Retain the negative encoder priming packet just once.
        expected.extend(frames[k] for k in range(first or -1024,stop,1024))

    cursor = offset = 0
    for start,stop,length in sorted(cuts):
        left = match(start,offset,-1)
        right = match(stop,offset+length,1)
        assert cursor <= left <= right
        copy(original,base,cursor,left)
        copy(extended,edit,left+offset,right+offset+length)
        cursor,offset = right,offset+length
    copy(original,base,cursor,end)
    subprocess.run([
        "ffmpeg","-v","error","-copyts","-protocol_whitelist","file,pipe",
        "-f","concat","-safe","0","-i","pipe:0","-c:a","copy",
        "-avoid_negative_ts","disabled","-movflags","+faststart",
        "-metadata","comment="+credit,target.name
    ],cwd=target.parent,input=("\n".join(lines)+"\n").encode(),check=True)
    assert packets(target)=={(i-1)*1024:p for i,p in enumerate(expected)}
