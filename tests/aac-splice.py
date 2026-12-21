"""Exercise the film's AAC edits with two short, independent test tracks.

Run python3 tests/aac-splice.py with ffmpeg and ffprobe on PATH.
"""
import json
from pathlib import Path
import runpy
from struct import pack_into
import subprocess
from tempfile import TemporaryDirectory

player = runpy.run_path(str(Path(__file__).resolve().parents[1]/"tools/november-audio/player.py"))
packets, splice = player["packets"], player["splice"]
rate, frame = 48000, 1024


def record(path, length, marks):
    # Different pitches identify the takes. Leave silence around each
    # edit so there is a common AAC packet on both sides of every note.
    pcm = bytearray(length * frame * 4)
    for at, period in marks:
        for i in range(frame * 2):
            amplitude = 6400 if i % period < period // 2 else -6400
            pack_into("<hh", pcm, (at * frame + i) * 4, amplitude, amplitude)
    subprocess.run([
        "ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "2",
        "-i", "-", "-c:a", "aac", "-b:a", "128k", str(path)
    ], input=pcm, check=True)
    return packets(path)


def check(path, expected, credit=""):
    actual = packets(path)
    assert list(actual) == list(range(-frame, (len(expected)-1)*frame, frame))
    assert actual == expected
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=duration_ts:format_tags=comment",
        "-of", "json", str(path)
    ]))
    assert info["streams"][0]["duration_ts"] == (len(expected)-1)*frame
    assert info["format"].get("tags", {}).get("comment", "") == credit


with TemporaryDirectory() as tmp:
    root = Path(tmp)
    a, b, out = (root/name for name in ("original.m4a", "edited.m4a", "player.m4a"))
    # Both the edited and untouched intervals are 2 modulo 3 packets.
    # Rounding each duration to microseconds independently loses a
    # sample well before the last switch.
    blocks = range(0, 1320, 40)
    marks = [p+t for p in blocks for t in (17, 34)]
    base = record(a, 1320, [(t, 64) for t in marks])
    edit = record(b, 1320, [(t, 40) for t in marks])
    cuts = (((p+11)*frame, (p+28)*frame, 0) for p in reversed(blocks))
    splice(a, b, out, cuts, rate, 1320*frame)
    check(out, {t: (edit if 11 <= (t//frame)%40 < 28 else base)[t] for t in base})

    # November also inserts time before returning to the previous take,
    # then hands off permanently to the new ending, keeping its credit.
    a, b, out = (root/name for name in ("short.m4a", "long.m4a", "credited.m4a"))
    base = record(a, 120, [(t, 64) for t in (6, 22, 50, 80, 100)])
    edit = record(b, 144, [(t, 40) for t in (6, 22, 36, 74, 104, 124)])
    splice(a, b, out, [(16*frame, 32*frame, 24*frame)], rate, 144*frame, "Interview", 114*frame)
    expected = dict(edit)
    expected.update({t: base[t] for t in base if t < 16*frame})
    expected.update({t+24*frame: base[t] for t in base if 32*frame <= t < 90*frame})
    check(out, expected, "Interview")

print("Verified 33 short replacements and a longer edit with a credited ending.")
