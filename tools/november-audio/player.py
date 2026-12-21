"""Keep the original AAC outside the two desk edits.

The encoder allocates bits according to previous frames. Even an insertion
of an exact number of AAC frames can change the sound of the interview a
minute later. Encode both timelines from the same lossless print and switch
between them where the two encoders produce an identical overlap frame.
"""
import json
import subprocess


def packets(path):
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_data_hash", "sha256",
        "-show_entries", "packet=pts,data_hash", "-of", "json", str(path)
    ])
    return {p["pts"]:p["data_hash"] for p in json.loads(data)["packets"]}


def encode(wav, target, sheet, credit, sr):
    original = target.with_name("original.m4a")
    extended = target.with_name("extended.m4a")
    # The editorial marks are on half seconds. Drop those blocks for
    # the first performance, leaving the second complete.
    cuts, omit, added = [], [], 0
    for cue in sheet["inserts"]:
        at = sheet["start"]+cue["at"]
        length = cue["seconds"]
        assert (2*at)%1 == 0 and (length*sr)%1024 == 0
        begin, end = at+added, at+added+length
        omit.append(f"gte(t,{begin})*lt(t,{end})")
        cuts.append((round(at*sr),length*sr))
        added += length
    keep = f"asetnsamples=n={sr//2}:p=0,aselect='not({'+'.join(omit)})',asetpts=N/SR/TB"
    codec = ["-c:a", "aac", "-profile:a", "aac_low", "-b:a", "128k"]
    subprocess.run([
        "ffmpeg","-v","error","-nostdin","-i",str(wav),
        "-map","0:a","-af",keep,*codec,str(original),
        "-map","0:a",*codec,str(extended)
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
    for at,length in cuts:
        left = match(at,offset,-1)
        right = match(at,offset+length,1)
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
