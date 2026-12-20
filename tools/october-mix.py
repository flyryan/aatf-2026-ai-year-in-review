# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Perform October. With --master, attach the two-second pickup to September."""
import argparse
import json
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory
from types import SimpleNamespace

import numpy as np


def load(name):
    return SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name(name))))


band, fx = load("october-orchestra.py"), load("october-foley.py")
start, duration, sr = band.sheet["start"], band.duration, band.sr
decode, save = band.s.j.decoded, band.july.parts.save
out, root = band.out, band.root
previous = root/"working/september/review.wav"
public = root/"public/october"
ffmpeg = ["ffmpeg", "-nostdin", "-v", "error"]


def record(cache_music):
    if not cache_music:
        band.record()
    music = np.concatenate([decode(out/"bridge.wav"), decode(out/"October-Music.wav")])
    effects = fx.perform()
    assert music.shape == effects.shape == ((duration+2)*sr, 2)
    fx.under_fox(music, -2.28)
    # Lower the orchestra on the approach, well before the first consonant.
    a = round(sr*(2+fx.voice_at-1))
    bed = music[a:a+round(sr*(fx.voice_span+2))]
    t = np.arange(len(bed))/sr - 1
    depth = fx.ease((t+.78)/.68)*fx.ease((fx.voice_span+.72-t)/.84)
    # The lead-in is spoken softly. Give it two beats of space, then
    # bring the strings back under the rest of the interview.
    dip = 7 + 3.5*fx.ease((.86-t)/.34)
    bed *= 10**(-(depth*dip)[:, None]/20)
    audio = band.july.master(music, effects)
    assert np.isfinite(audio).all() and np.max(abs(audio)) < .83
    assert np.max(abs(audio[-sr//50:])) < 1.e-6
    save(out/"October-Foley.wav", effects[2*sr:])
    save(out/"October-Preview.wav", audio[2*sr:])
    return audio


def length(path, seconds):
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=time_base,duration_ts,channels",
        "-of", "json", str(path)
    ])
    stream, = json.loads(data)["streams"]
    assert stream["time_base"] == f"1/{sr}" and stream["channels"] == 2, path
    assert stream["duration_ts"] == seconds*sr, (path, stream)


def prefix(path):
    # Compare decoded 24-bit samples, excluding the two-second pickup.
    return subprocess.check_output([
        *ffmpeg, "-i", str(path), "-t", str(start-2), "-c:a", "pcm_s24le",
        "-f", "hash", "-"
    ])


def assemble(audio):
    length(previous, start)
    join = str(start-2)
    tail = subprocess.check_output([
        *ffmpeg, "-ss", join, "-i", str(previous), "-f", "f32le", "-"
    ])
    audio[:2*sr] += np.frombuffer(tail, "<f4").reshape(2*sr, 2)
    audio[:3*sr] = band.july.limited(audio[:3*sr], 0)
    public.mkdir(parents=True, exist_ok=True)
    # Stream the unchanged opening directly to the new master. Keep
    # both exports in the work folder until all their checks have passed.
    with TemporaryDirectory(dir=out) as folder:
        wav, aac = Path(folder)/"review.wav", Path(folder)/"review.m4a"
        subprocess.run([
            *ffmpeg, "-t", join, "-i", str(previous), *band.raw,
            "-filter_complex", "[0:a][1:a]concat=n=2:v=0:a=1", "-c:a", "pcm_s24le", str(wav)
        ], input=audio.astype("<f4").tobytes(), check=True)
        length(wav, start+duration)
        assert prefix(wav) == prefix(previous), "Earlier soundtrack changed"
        # Leave space below the 25 MiB static asset limit for all of
        # Previously, even before the release packager removes the overlap.
        subprocess.run([
            *ffmpeg, "-i", str(wav), "-c:a", "aac", "-profile:a", "aac_low",
            "-b:a", "176k", "-movflags", "+faststart", str(aac)
        ], check=True)
        length(aac, start+duration)
        intro = root/"public/previously/intro.m4a"
        assert aac.stat().st_size + intro.stat().st_size < 25*1024**2
        for path in (wav, aac):
            for seek in (0, start):
                lu, lra, peak = band.o.meter(["-ss", str(seek), "-i", str(path)])
                print(path.name, seek, lu, "LUFS", lra, "LRA", peak, "dBTP", flush=True)
                assert -19.2 < lu < -16.75 and peak < -1
        wav.replace(out.parent/wav.name)
        aac.replace(public/aac.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-music", action="store_true", help="Reuse the last orchestral render")
    parser.add_argument("--master", action="store_true", help="Also write the full WAV and player AAC")
    args = parser.parse_args()
    mix = record(args.cache_music)
    if args.master:
        assemble(mix)
