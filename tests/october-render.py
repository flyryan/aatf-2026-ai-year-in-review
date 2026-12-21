"""Check a local October or November chapter MP4 against the picture edit and guide.

Run from the root after tools/overture-render.py --october --chapter, or
pass --november after rendering the November chapter.
Pass --portrait to check the phone export. No screen, network or notes needed.
"""
import argparse
import json
from pathlib import Path
import subprocess


def probe(path, *options):
    return subprocess.check_output(["ffprobe", "-v", "error", *options, path])


def check(portrait, month="october"):
    art = Path("art")/month
    guide = json.loads((art/"guide.json").read_text())
    edit = json.loads((art/"cues.json").read_text())
    path = Path(f"AATF-2026-{month.title()}-Only"+("-Portrait" if portrait else "")+".mp4")
    shots, length = edit["shots"], edit["duration"]
    meta = json.loads(probe(path, "-of", "json", "-show_streams", "-show_chapters", "-show_format"))
    assert len(meta["chapters"]) == len(shots)
    for index, (shot, chapter) in enumerate(zip(shots, meta["chapters"])):
        end = shots[index+1]["start"] if index+1 < len(shots) else length
        assert float(chapter["start_time"]) == shot["start"], chapter
        assert float(chapter["end_time"]) == end, chapter
        assert chapter["tags"]["title"] == f"{index+1:02} · "+guide[shot["id"]]["title"], chapter

    # The embedded chapter index can add a third data stream.
    (video,) = [v for v in meta["streams"] if v["codec_type"] == "video"]
    (audio,) = [a for a in meta["streams"] if a["codec_type"] == "audio"]
    assert (video["width"], video["height"]) == ((1080, 1920) if portrait else (1920, 1080))
    assert video["codec_name"] == "h264" and video["pix_fmt"] == "yuv420p"
    assert all(video[key] == "bt709" for key in ("color_space", "color_transfer", "color_primaries"))
    assert video["avg_frame_rate"] == "60/1" and int(video["nb_frames"]) == length*60
    assert (audio["codec_name"], audio["channels"], int(audio["sample_rate"])) == ("aac", 2, 48000)
    for stream in (video, audio):
        assert abs(float(stream["start_time"])) < .001
        assert abs(float(stream["duration"])-length) < .001
    with path.open("rb") as movie:
        header = movie.read(2**20)
        assert 0 < header.index(b"moov") < header.index(b"mdat")

    packets = json.loads(probe(path, "-of", "json", "-select_streams", "v:0",
                               "-show_entries", "packet=pts_time,flags"))["packets"]
    frames = [round(float(p["pts_time"])*60) for p in packets]
    assert sorted(frames) == list(range(60*length)), "Missing or duplicate frame times"
    keys = {i for i, p in zip(frames, packets) if "K" in p["flags"]}
    for shot in shots:
        assert round(shot["start"]*60) in keys, shot
    if month == "november":
        feature = json.loads(Path("art/riemann/edit.json").read_text())
        starts = {shot["id"]: shot["start"] for shot in shots}
        city = edit["inserts"][1]
        assert city["seconds"] == 4
        assert starts["unforced"]-starts["riemann"] == feature["duration"]+city["seconds"]
        assert meta["format"]["tags"]["comment"] == Path("art/riemann/credit.txt").read_text().strip()
        for name, t in feature["cuts"].items():
            assert round((starts["riemann"]+t)*60) in keys, name
    print(f"{path} · {length} s · {len(frames):,} frames · {len(shots)} chapter starts verified")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--portrait", action="store_true")
    parser.add_argument("--november", action="store_true")
    args = parser.parse_args()
    check(args.portrait, "november" if args.november else "october")
