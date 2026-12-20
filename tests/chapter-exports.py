"""Check the September and October chapter MP4s after both orientation exports.

Run python3 tests/chapter-exports.py september october or name one chapter.
"""
import json
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def check(chapter):
    assert chapter in ("september", "october")
    cues = json.loads((root / "art" / chapter / "cues.json").read_text())
    if chapter == "september":
        # Keep the musical clock exact even when a cut lands on a third of a second.
        bar = Fraction(60 * cues["beats"], cues["bpm"])
        starts = {s["id"]: s["bar"] * bar for s in cues["shots"]}
        length = cues["bars"] * bar
    else:
        starts = {s["id"]: s["start"] for s in cues["shots"]}
        length = cues["duration"]
    for suffix, size in [("", (1920, 1080)), ("-Portrait", (1080, 1920))]:
        film = root / f"AATF-2026-{chapter.title()}-Only{suffix}.mp4"
        data = json.loads(subprocess.check_output([
            "ffprobe", "-v", "error", "-select_streams", "v:0", "-of", "json", "-show_entries",
            "stream=width,height,avg_frame_rate,time_base,nb_frames:packet=pts,flags", film
        ]))
        video, = data["streams"]
        assert (video["width"], video["height"]) == size, film
        rate = Fraction(video["avg_frame_rate"])
        assert rate == 30 and int(video["nb_frames"]) == rate * length, film
        tick = Fraction(video["time_base"])
        keys = {packet["pts"] * tick for packet in data["packets"] if "K" in packet["flags"]}
        for name, t in starts.items():
            assert t in keys, f"{film.name} needs a keyframe at {name}, frame {rate*t}"
        print(f"{film.name} covers all {len(starts)} scene starts at the exact frames.")


if __name__ == "__main__":
    for chapter in sys.argv[1:] or ["september", "october"]:
        check(chapter)
