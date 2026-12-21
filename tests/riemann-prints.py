# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6"]
# ///
"""Validate the standalone prints, or check the interview inside --november."""
import argparse
import json
from pathlib import Path
import subprocess as sp

import numpy as np

root = Path(__file__).resolve().parents[1]
art = root/"art/riemann"
edit = json.loads((art/"edit.json").read_text())
duration, cuts = edit["duration"], edit["cuts"]
fps = 60


def probe(path, *args):
    return json.loads(sp.check_output(["ffprobe", "-v", "error", "-of", "json", *args, str(path)]))


def soundtrack(path):
    return sp.check_output(["ffmpeg", "-v", "error", "-xerror", "-i", str(path),
                            "-vn", "-c:a", "copy", "-f", "hash", "-hash", "sha256", "-"])


def check_timeline(path, portrait):
    data = probe(path, "-show_streams", "-show_format")
    v, a = data["streams"]
    assert (v["width"], v["height"]) == ((1080, 1920) if portrait else (1920, 1080))
    assert v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p"
    assert v["color_space"] == "bt709" and v["color_range"] == "tv"
    assert v["avg_frame_rate"] == v["r_frame_rate"] == f"{fps}/1"
    assert int(v["nb_frames"]) == duration*fps
    assert a["codec_name"] == "aac" and a["channels"] == 2 and int(a["sample_rate"]) == 48000
    for stream in (v, a, data["format"]):
        assert float(stream["start_time"]) == 0 and float(stream["duration"]) == duration
    assert data["format"]["tags"]["comment"] == (art/"credit.txt").read_text().strip()
    assert soundtrack(path) == soundtrack(root/"public/riemann/score.m4a"), "Player soundtrack differs"

    # Check presentation order, even for B-frames. Every cut must be independently seekable.
    packets = probe(path, "-select_streams", "v", "-show_packets", "-show_entries", "packet=pts,flags")
    n, d = map(int, v["time_base"].split("/"))
    frames = sorted((int(p["pts"]), "K" in p["flags"]) for p in packets["packets"])
    assert len(frames) == duration*fps
    assert all(pts*n*fps == index*d for index, (pts, _) in enumerate(frames))
    for name, t in cuts.items():
        assert frames[round(t*fps)][1], name


def check_picture(path, portrait):
    # Decode every frame. A 60 fps label alone won't catch a duplicated 30 fps capture.
    width, height = (144, 256) if portrait else (256, 144)
    command = ["ffmpeg", "-v", "error", "-xerror", "-threads", "3", "-i", str(path),
               "-filter_threads", "3", "-vf", f"scale={width}:{height}:flags=area,format=gray",
               "-an", "-f", "rawvideo", "-"]
    dark, previous = [], None
    with sp.Popen(command, stdout=sp.PIPE) as process:
        for i in range(duration*fps):
            t = i/fps
            picture = np.frombuffer(process.stdout.read(width*height), dtype=np.uint8)
            assert picture.size == width*height, t
            if picture.max() < 3:
                dark.append(i)
            if cuts["dawn"] <= t < cuts["dawn"]+5:
                assert np.abs(picture.astype(np.int16)-previous).mean() > .05, f"Stalled flight at {t}"
            previous = picture
        assert not process.stdout.read(1) and process.wait() == 0
    assert dark and dark[0] == cuts["black"]*fps
    assert cuts["later"]*fps <= dark[-1]+1 <= (cuts["later"]+.15)*fps
    assert len(dark) == dark[-1]+1-dark[0], "Interrupted blackout"


def check_interview(path, portrait, feature_start=0):
    # Match the movement in the glass to the documentary. A valid decoder
    # and a moving background alone won't detect a frozen fallback poster.
    take = json.loads((art/"numberphile.json").read_text())
    start = feature_start+cuts["numberphile"]
    length = take["frames"]/take["fps"]
    width, height = (1080, 1920) if portrait else (1920, 1080)
    cx, cy = width*(.5 if portrait else .714), height*(.628 if portrait else .43)
    ring = min(width*(.43 if portrait else .238), height*(.217 if portrait else .371))
    size = round(612*ring/410)
    x, y = round(cx-size/2), round(cy-size/2)
    yy, xx = np.mgrid[:96, :96]
    inside = (yy-47.5)**2 + (xx-47.5)**2 < 35**2

    def movement(clip, seek=0, filters=""):
        raw = sp.check_output(["ffmpeg", "-v", "error", "-xerror", "-threads", "3",
                               "-ss", str(seek), "-i", str(clip), "-filter_threads", "3",
                               "-vf", filters+"scale=96:96:flags=area,format=gray",
                               "-an", "-f", "rawvideo", "-"])
        images = np.frombuffer(raw, np.uint8).reshape(-1, 96, 96)
        return np.diff(images[:, inside].astype(float), axis=0)

    original = movement(root/"public"/take["movie"])
    film = movement(path, start, f"trim=duration={length},crop={size}:{size}:{x}:{y}:exact=1,")
    # At 60 fps each 25 fps source frame should last two or three exposures.
    exposures = np.arange(len(film)+1)*take["fps"]//fps
    assert exposures[-1] == len(original) == take["frames"]-1
    changes = np.flatnonzero(np.diff(exposures))
    delta = np.abs(film).mean(axis=1)
    assert np.all(delta[changes] > np.maximum(delta[changes-1], delta[changes+1])), "Interview cadence"
    motion = film[changes]
    similarity = (motion*original).sum(axis=1)/(np.linalg.norm(motion, axis=1)*np.linalg.norm(original, axis=1))
    assert similarity.min() > .5, f"Interview out of sync at source frame {similarity.argmin()+1}"


def check_print(portrait):
    path = root/("AATF-2026-Riemann"+("-Portrait" if portrait else "")+".mp4")
    check_timeline(path, portrait)
    check_interview(path, portrait)
    check_picture(path, portrait)
    print(f"{path.name} · {duration*fps:,} frames, chapter seeks, audio, credit, interview, blackout and flight OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--november", action="store_true")
    parser.add_argument("--portrait", action="store_true")
    args = parser.parse_args()
    if args.november:
        shots = json.loads((root/"art/november/cues.json").read_text())["shots"]
        feature = next(s["start"] for s in shots if s["id"] == "riemann")
        movie = root/("AATF-2026-November-Only"+("-Portrait" if args.portrait else "")+".mp4")
        check_interview(movie, args.portrait, feature)
        print(movie.name, "· Numberphile frame sequence and cadence OK")
    else:
        if not args.portrait:
            check_print(False)
        check_print(True)
