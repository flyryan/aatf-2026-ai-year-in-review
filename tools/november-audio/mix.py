# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Print November and the complete authoring cut from the approved masters."""

import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np

import foley
import score

root = score.october.root
out = score.out
sheet = json.loads((root/"art/november/cues.json").read_text())
start, duration, sr = sheet["start"], sheet["duration"], score.sr
tail = 8
shots = {s["id"]:s["start"] for s in sheet["shots"]}
river, city = shots["riemann"], shots["unforced"]
wash, pickup = .69, .9125
october = root/"working/october/review.wav"
riemann = root/"working/riemann/score.wav"
credit = (root/"art/riemann/credit.txt").read_text().strip()
player = root/"public/november/review.m4a"
ffmpeg = ["ffmpeg", "-nostdin", "-v", "error"]
decode, save = score.s.j.decoded, score.orch.parts.save
master, limit = score.october.july.master, score.october.july.limited


def stereo(path, seconds):
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=time_base,duration_ts,channels",
        "-of", "json", str(path)
    ])
    stream, = json.loads(data)["streams"]
    assert stream["time_base"] == f"1/{sr}" and stream["channels"] == 2, path
    assert stream["duration_ts"] == seconds*sr, (path, stream)


def dub(sound):
    # Both performances have two seconds of pre-roll. Take the next four
    # measures past the lab arm into December at the same tempo.
    n, m = (river+3)*sr, (duration-city+2+tail)*sr
    first = decode(out/"Answer.wav")[:n].astype(float)
    last = decode(out/"NoPush.wav")[:m].astype(float)
    assert len(first)==n and len(last)==m
    assert sound.shape == ((duration+2+tail)*sr, 2)
    first = master(first, sound[:n])
    last = master(last, sound[city*sr:])
    assert len(last)==m
    # Leave the original print at unity throughout the entire scene.
    # A little of the reflection on the river reaches the first window.
    # The opening of No Push comes in on beat two over the final E.
    first[-sr:] *= score.s.smooth((wash-score.s.time(1))/.74)[:,None]
    last[:2*sr] *= score.s.smooth((score.s.time(2)-(2-pickup))/.37)[:,None]
    bus = np.zeros_like(sound)
    bus[:n] = first
    bus[-m:] = last
    stereo(riemann, city-river)
    approved = decode(riemann)
    a, b = (river+2)*sr, (city+2)*sr
    assert len(approved) == b-a
    bus[a:b] += approved
    bus[a:a+sr] = limit(bus[a:a+sr], 0)
    bus[b-sr:b] = limit(bus[b-sr:b], 0)
    intact = slice(round(wash*sr), -round(pickup*sr))
    assert np.array_equal(bus[a:b][intact], approved[intact])
    # October's northern lights close on D. Fill in the last bar of
    # the standalone fade, continuing through the workbench reveal.
    stereo(october, start)
    previous = subprocess.check_output([
        *ffmpeg, "-ss", str(start-2), "-i", str(october), "-f", "f32le", "-"
    ])
    bus[:2*sr] += np.frombuffer(previous, "<f4").reshape(2*sr, 2)
    bus[:3*sr] = limit(bus[:3*sr], 0)
    # Keep the full lab swing for the through edit. In the standalone
    # print, de-click just the final two AAC frames. A short guard
    # leaves the transform window room to settle before playback stops.
    save(out/"December-Pickup.wav", bus[-(2+tail)*sr:])
    bus = bus[:-tail*sr]
    release, guard = 2*1024, 384
    bus[-release:-guard] *= score.s.smooth(np.linspace(1,0,release-guard))[:,None]
    bus[-guard:] = 0
    assert np.max(np.abs(bus)) < .84 and np.isfinite(bus).all()
    save(out/"November-Preview.wav", bus[2*sr:])
    return bus


def digest(path, seconds, at=0):
    return subprocess.check_output([
        *ffmpeg, "-ss", str(at), "-i", str(path), "-t", str(seconds), "-c:a", "pcm_s24le",
        "-f", "hash", "-"
    ])


def assemble(chapter):
    # Stream the lossless prefix. Never decode and re-encode last
    # month's AAC. Check both deliverables before replacing either.
    with TemporaryDirectory(dir=out) as folder:
        wav, aac = Path(folder)/"review.wav", Path(folder)/"review.m4a"
        subprocess.run([
            *ffmpeg, "-t", str(start-2), "-i", str(october), *score.october.raw,
            "-filter_complex", "[0:a][1:a]concat=n=2:v=0:a=1", "-c:a", "pcm_s24le",
            "-metadata", "comment="+credit, str(wav)
        ], input=chapter.astype("<f4").tobytes(), check=True)
        stereo(wav, start+duration)
        assert digest(wav, start-2) == digest(october, start-2)
        assert digest(wav, duration, start) == digest(out/"November-Preview.wav", duration)
        unchanged = city-river-wash-pickup
        assert digest(wav, unchanged, start+river+wash) == digest(riemann, unchanged, wash)
        intro = (root/"public/previously/intro.m4a").stat().st_size
        subprocess.run([
            *ffmpeg, "-i", str(wav), "-c:a", "aac", "-profile:a", "aac_low",
            "-b:a", "128k", "-movflags", "+faststart", "-metadata", "comment="+credit, str(aac)
        ], check=True)
        stereo(aac, start+duration)
        print(f"{aac.stat().st_size+intro} bytes including Previously", flush=True)
        assert aac.stat().st_size + intro < 25*1024**2
        for path in (wav, aac):
            for seek in (0, start):
                lu, lra, peak = score.o.meter(["-ss", str(seek), "-i", str(path)])
                print(path.name, seek, lu, "LUFS", lra, "LRA", peak, "dBTP", flush=True)
                assert -19.2 < lu < -16.75 and peak < -1
        player.parent.mkdir(parents=True, exist_ok=True)
        wav.replace(out.parent/wav.name)
        aac.replace(player)


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-music", action="store_true", help="Reuse Answer.wav and NoPush.wav")
    parser.add_argument("--master", action="store_true", help="Write the complete authoring WAV and AAC")
    args = parser.parse_args()
    if not args.cache_music:
        score.record()
    sound = foley.effects(shots,duration+tail)
    save(out/"November-Foley.wav",sound[2*sr:(duration+2)*sr])
    chapter = dub(sound)
    if args.master:
        assemble(chapter)
