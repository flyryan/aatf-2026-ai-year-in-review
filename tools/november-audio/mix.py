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

import city as skyline
import controls
import foley
import office
import score
from player import encode

root = score.october.root
out = score.out
sheet = json.loads((root/"art/november/cues.json").read_text())
start, duration, sr = sheet["start"], sheet["duration"], score.sr
tail = 8
shots = {s["id"]:s["start"] for s in sheet["shots"]}
wash, pickup = .69, .9125
october = root/"working/october/review.wav"
riemann = root/"working/riemann/score.wav"
credit = (root/"art/riemann/credit.txt").read_text().strip()
player = root/"public/november/review.m4a"
ffmpeg = ["ffmpeg", "-nostdin", "-v", "error"]
decode, save = score.s.j.decoded, score.orch.parts.save
master, limit = score.october.july.master, score.october.july.limited


def rain_lead():
    # Start on the bell. The next 400 ms in the continuous field take
    # cover the standalone print's 220 ms fade from silence.
    lead = decode(foley.folder/"rain-lead.flac").astype(float)
    rain = decode(root/"art/riemann/foley/rain.flac").astype(float)
    before = round(2.5*sr)
    overlap = len(lead)-before
    assert np.array_equal(lead[before+sr//10:],rain[sr//10:overlap])
    # Match the open-air microphone filters and channel levels in
    # riemann-mix.stereo_room. Both loudest 50 ms windows are before
    # the glass. Tomorrow's master adds 1.4 dB to the room bus.
    outside = score.o.band(rain[:4*sr],102,8530)
    outside *= foley.ease(score.s.time(4)/.22)[:,None]
    level = foley.october.sep.july["level"]
    gain = 10**((-31.4+1.4)/20) / np.array([level(x) for x in outside.T])
    delta = score.o.band(lead,102,8530)
    # Ride the rain over the last of the strings and the river wake.
    # Settle at the printed level before reaching the original edit.
    t = np.arange(len(lead))/sr
    delta *= (foley.ease(t/.8)*(1+.48*foley.ease((2.33-t)/1.25)))[:,None]
    # Fill only what the print leaves out, so no drop sounds twice.
    delta[before:] -= outside[:overlap]
    delta = score.o.band(delta*gain,27,15800)
    assert np.max(abs(delta[-sr//20:])) < 1e-8
    return before, delta


def stereo(path, seconds):
    data = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "stream=time_base,duration_ts,channels",
        "-of", "json", str(path)
    ])
    stream, = json.loads(data)["streams"]
    assert stream["time_base"] == f"1/{sr}" and stream["channels"] == 2, path
    assert stream["duration_ts"] == seconds*sr, (path, stream)


def seam(original, new, frame, fades):
    # Use the incoming bow and its reflections as handles. Both
    # crossfades stay entirely *inside* the new eight seconds so every
    # original sample is still present. No time stretching or looping.
    def blend(x,y):
        ramp = score.s.smooth(np.linspace(0,1,len(x)))[:,None]*np.pi/2
        return np.cos(ramp)*x+np.sin(ramp)*y
    a,b = (round(sr*t) for t in fades)
    new[:a] = blend(original[frame:frame+a],new[:a])
    new[-b:] = blend(new[-b:],original[frame-b:frame])
    return new.astype(original.dtype,copy=False)


def extend(mix, effects, picture):
    # Both source tracks begin two seconds before the first picture.
    sound, isolated = [], []
    previous = 0
    stage = picture["stage"]["shots"]
    city = stage["unforced"]
    for cue in sheet["inserts"]:
        at = cue["at"]
        frame = round((at+2)*sr)
        if at == city-skyline.lead:
            assert cue["seconds"] == skyline.extra
            end = (city+2+skyline.follow)*sr
            part,fx = skyline.join(mix[frame:end],effects[frame:end])
            sound.extend([mix[previous:frame],part])
            isolated.extend([effects[previous:frame],fx])
            previous = end
            continue
        elif at == stage["link"]:
            # Let the record keep spinning under the glint, then
            # return to the original cello bow inside the last eighth.
            passage = controls.Link(cue,city,picture["link"])
            fades = (.36,.114)
        else:
            passage = office.Desk(at,cue["seconds"],city)
            fades = (.276,.276)
        fx = passage.effects()
        part = limit(passage.perform()+fx,0)
        sound.extend([mix[previous:frame],seam(mix,part,frame,fades)])
        isolated.extend([effects[previous:frame],seam(effects,fx,frame,fades)])
        previous = frame
    return np.concatenate([*sound,mix[previous:]]),np.concatenate([*isolated,effects[previous:]])


def plates(chapter, effects, picture):
    # Place each take by its contact, including the approach that begins
    # inside the desk scene. Keep Answer's and No Push's approved fader
    # positions. Both the take and playback buses have two seconds of lead.
    for name,contact,trim in [("departure","unlatch",.7),("return","reseat",.4)]:
        hit = picture["crossing"][contact]
        delay = sum(c["seconds"] for c in sheet["inserts"] if c["at"]<hit)
        frame = (picture["stage"]["shots"][name]+delay)*sr
        take = foley.plate(picture,name)
        chapter[frame:frame+len(take)] += take*score.s.amp(trim)
        effects[frame:frame+len(take)] += take


def dub(sound, picture):
    stage = picture["stage"]
    # Both performances have two seconds of pre-roll. Take the next four
    # measures past the lab arm into December at the same tempo.
    river, city = stage["shots"]["riemann"], stage["shots"]["unforced"]
    n, m = (river+3)*sr, (stage["duration"]-city+2+tail)*sr
    first = decode(out/"Answer.wav")[:n].astype(float)
    last = decode(out/"NoPush.wav")[:m].astype(float)
    assert len(first)==n and len(last)==m
    assert sound.shape == ((stage["duration"]+2+tail)*sr, 2)
    first = master(first, sound[:n])
    # The fader of the first print. The crossing into December is longer and
    # louder, and measuring it again would move everything before it.
    last = limit(last+sound[city*sr:], .4)
    assert len(last)==m
    # Preserve the original short cut as the reference for the extra
    # city measures. The new handoff replaces the last pickup in extend.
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
    # print, the new end falls halfway through an AAC frame. Leave its
    # extra 512 samples clear of the tail of the transform window.
    save(out/"December-Pickup.wav", bus[-(2+tail)*sr:])
    bus = bus[:-tail*sr]
    release, guard = 2*1024+512, 384+512
    bus[-release:-guard] *= score.s.smooth(np.linspace(1,0,release-guard))[:,None]
    bus[-guard:] = 0
    chapter, effects = extend(bus, sound[:len(bus)], picture)
    plates(chapter, effects, picture)
    before, delta = rain_lead()
    onset = (shots["riemann"]+2)*sr-before
    chapter[onset:onset+len(delta)] += delta
    effects[onset:onset+len(delta)] += delta
    cut = (river+start)*sr-before
    return chapter, effects, bus, (cut,cut+len(delta))


def digest(path, seconds, at=0):
    return subprocess.check_output([
        *ffmpeg, "-ss", str(at), "-i", str(path), "-t", str(seconds), "-c:a", "pcm_s24le",
        "-f", "hash", "-"
    ])


def size_with_opening(path):
    # Previously replaces the first 16 seconds with 48 seconds. Count
    # both complete headers but only the AAC payload that actually plays.
    intro = root/"public/previously/intro.m4a"
    packets = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-read_intervals", "%17",
        "-show_entries", "packet=pts,size", "-of", "json", str(path)
    ]))["packets"]
    replaced = sum(int(p["size"]) for p in packets if 0 <= p["pts"] < 16*sr)
    return path.stat().st_size + intro.stat().st_size - replaced


def write_film(wav, chapter):
    subprocess.run([
        *ffmpeg, "-t", str(start-2), "-i", str(october), *score.october.raw,
        "-filter_complex", "[0:a][1:a]concat=n=2:v=0:a=1", "-c:a", "pcm_s24le",
        "-metadata", "comment="+credit, str(wav)
    ], input=chapter.astype("<f4").tobytes(), check=True)


def city_revision(wav, reference, handoff):
    # The changed pen, arm and marble paths update three effects. Verify
    # sample identity everywhere else up to the new hall release before
    # asking the encoder to reuse the corresponding compressed packets.
    previous = reference/"review.wav"
    stereo(previous,start+duration-skyline.extra)
    stereo(reference/"review.m4a",start+duration-skyline.extra)
    windows = [(start+a,start+b) for a,b in [(30.69,32.19),(42,46.56),(91.91,93.64)]]
    cursor = 0
    for a,b in [*windows,(handoff,None)]:
        span = round(a-cursor,6)
        assert digest(previous,span,cursor) == digest(wav,span,cursor)
        cursor = b
    return reference/"review.m4a", windows


def assemble(chapter, original, rain, reference):
    # Stream the lossless prefix. Never decode and re-encode last
    # month's AAC. Check both deliverables before replacing either.
    with TemporaryDirectory(dir=out) as folder:
        wav, aac = Path(folder)/"review.wav", Path(folder)/"review.m4a"
        baseline = Path(folder)/"original.wav"
        write_film(wav, chapter)
        river, city = shots["riemann"], shots["unforced"]
        handoff = start+city-skyline.extra-pickup
        if reference:
            reference = city_revision(wav,reference,handoff)
        else:
            write_film(baseline, original)
        stereo(wav, start+duration)
        assert digest(wav, start-2) == digest(october, start-2)
        assert digest(wav, duration, start) == digest(out/"November-Preview.wav", duration)
        unchanged = city-river-skyline.extra-wash-pickup
        assert digest(wav, unchanged, start+river+wash) == digest(riemann, unchanged, wash)
        encode(baseline, wav, aac, sheet, rain, credit, sr, round(handoff*sr), reference)
        stereo(aac, start+duration)
        maximum = size_with_opening(aac)
        print(f"At most {maximum} bytes including Previously", flush=True)
        assert maximum < 25*1024**2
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
    parser.add_argument("--cache-music", action="store_true", help="Reuse Answer.wav, NoPush.wav and City.wav")
    parser.add_argument("--master", action="store_true", help="Write the complete authoring WAV and AAC")
    parser.add_argument("--city-reference", type=Path, help="Folder with the approved 25:36 WAV and AAC before the city extension")
    args = parser.parse_args()
    if not args.cache_music:
        score.record()
    if not args.cache_music or not skyline.path.exists():
        skyline.record()
    picture = foley.picture()
    chapter, fx, original, rain = dub(foley.effects(picture,tail),picture)
    assert chapter.shape == fx.shape == ((duration+2)*sr,2)
    assert np.max(np.abs(chapter)) < .84 and np.isfinite(chapter).all()
    with TemporaryDirectory(dir=out) as folder:
        for stem, track in [("November-Foley.wav",fx), ("November-Preview.wav",chapter)]:
            file = Path(folder)/stem
            save(file,track[2*sr:])
            file.replace(out/stem)
    if args.master:
        assemble(chapter, original, rain, args.city_reference)
