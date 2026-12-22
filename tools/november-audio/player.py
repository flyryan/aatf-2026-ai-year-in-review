"""Keep the approved AAC outside edited passages.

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


def encode(baseline, wav, target, sheet, rain, credit, sr, handoff, reference=None):
    original = target.with_name("original.m4a")
    extended = target.with_name("extended.m4a")
    cuts = []
    codec = ["-c:a", "aac", "-profile:a", "aac_low", "-b:a", "128k"]
    if reference:
        # The preceding master already includes the first desk and rain.
        source,windows = reference
        copyfile(source,original)
        cuts.extend((round(a*sr),round(b*sr),0) for a,b in windows)
        subprocess.run(["ffmpeg","-v","error","-nostdin","-i",str(wav),*codec,str(extended)],
                       check=True)
    else:
        # For a fresh build the short cut has neither. Use the long
        # version through the entire clamp movement, then return to
        # the short take on the identical chord.
        cuts.append((*rain,0))
        desk = sheet["inserts"][0]
        at = (sheet["start"]+desk["at"])*sr
        filing = next(s["start"] for s in sheet["shots"] if s["id"]=="filing")
        stop = (sheet["start"]+filing-desk["seconds"])*sr
        cuts.append((at,stop,desk["seconds"]*sr))
        subprocess.run([
            "ffmpeg","-v","error","-nostdin","-i",str(baseline),"-i",str(wav),
            "-map","0:a",*codec,str(original),"-map","1:a",*codec,str(extended)
        ], check=True)
    end = (sheet["start"]+sheet["duration"])*sr
    splice(original,extended,target,cuts,sr,end,credit,handoff)


def splice(original, extended, target, cuts, sr, end, credit="", handoff=None):
    """Splice matching AAC packets. All three files share one directory.

    Each cut is (start, stop, inserted length) in samples. When no new
    ending is supplied, return to the previous master after every cut.
    """
    assert original.parent == extended.parent == target.parent
    base, edit = packets(original), packets(extended)
    cuts = sorted(cuts)
    if handoff is None:
        assert base.keys() == edit.keys() and all(length == 0 for _,_,length in cuts)

    def match(at, shift, direction):
        p = at//1024*1024
        # After a series of short edits the rate controller can take
        # several seconds to reach the same frame size again.
        bound = 8 if handoff is None else 4
        while p in base and p+shift in edit and abs(p-at)<bound*sr:
            if base[p]==edit[p+shift]:
                return p
            p += direction*1024
        raise ValueError(f"No common AAC packet near {at/sr}")

    def stamp(samples):
        # Rounding up makes the concat demuxer include one extra frame.
        return str(samples*1_000_000//sr)+"us"

    lines, expected = [], []
    def copy(path, frames, first, stop):
        if first == stop:
            return
        lines.append("file file:"+path.name)
        if first:
            lines.append("inpoint "+stamp(first))
        lines.append("outpoint "+stamp(stop))
        # Subtract absolute timestamps to keep the rounding error
        # below one microsecond over dozens of edited sections.
        offset = max(0,len(expected)-1)*1024
        usec = (offset+stop-first)*1_000_000//sr - offset*1_000_000//sr
        lines.append(f"duration {usec}us")
        # Retain the negative encoder priming packet just once.
        expected.extend(frames[k] for k in range(first or -1024,stop,1024))

    cursor = offset = 0
    for start,stop,length in cuts:
        left = match(start,offset,-1)
        right = match(stop,offset+length,1)
        assert cursor <= left <= right
        copy(original,base,cursor,left)
        copy(extended,edit,left+offset,right+offset+length)
        cursor,offset = right,offset+length
    # Four seconds at 48 kHz span 187.5 AAC frames. Switch at a shared
    # frame just before the new horn line, then keep the long take all
    # the way through December's pickup, including its last half-frame.
    if handoff is None:
        copy(original,base,cursor,end)
    else:
        join = match(handoff-offset,offset,-1)
        assert join >= cursor
        copy(original,base,cursor,join)
        copy(extended,edit,join+offset,end)
    subprocess.run([
        "ffmpeg","-v","error","-copyts","-protocol_whitelist","file,pipe",
        "-f","concat","-safe","0","-i","pipe:0","-c:a","copy",
        "-avoid_negative_ts","disabled","-movflags","+faststart",
        *(["-metadata","comment="+credit] if credit else []),target.name
    ],cwd=target.parent,input=("\n".join(lines)+"\n").encode(),check=True)
    assert packets(target)=={(i-1)*1024:p for i,p in enumerate(expected)}
