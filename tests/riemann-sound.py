# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6"]
# ///
"""Check the printed stems and player master after uv run tools/riemann-mix.py."""
import json
from pathlib import Path
import subprocess
import numpy as np

root = Path(__file__).resolve().parents[1]
out = root/"working/riemann"
art = root/"art/riemann"
if not all((art/"foley"/f).exists() for f in ("numberphile.flac", "tweet.flac")):
    raise SystemExit("numberphile.flac and tweet.flac aren't in the public copy. art/riemann/foley/README.md says where they come from.")
sample_rate = 48000
edit = json.loads((art/"edit.json").read_text())
cuts = edit["cuts"]
duration = edit["duration"]


def read(path):
    # Decode from sample zero. Seeking by packet can miss the AAC priming edit.
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)
    ]))
    track, = info["streams"]
    assert track["channels"] == 2 and track["time_base"] == "1/48000"
    assert int(track["duration_ts"]) == duration*sample_rate
    if path.suffix == ".m4a":
        assert track["codec_name"] == "aac" and track["profile"] == "LC"
        assert float(track["start_time"]) == 0
        assert info["format"]["tags"]["comment"] == (art/"credit.txt").read_text().strip()
    else:
        assert track["codec_name"] == "pcm_s24le"
    data = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-t", str(duration), "-f", "f32le", "-"])
    audio = np.frombuffer(data, "<f4").reshape(-1, 2)
    assert audio.shape == (sample_rate*duration, 2) and np.isfinite(audio).all()
    assert abs(audio).max() < .95
    return audio


def span(a, b):
    return slice(round(a*sample_rate), round(b*sample_rate))


def db(x):
    return 10*np.log10(1.e-16+np.mean(x*x, dtype=float))


def check_master():
    x = read(out/"score.wav")
    y = read(root/"public/riemann/score.m4a")
    title, post = cuts["later"], cuts["post"]
    # One quiet beat before the title. The last reflections continue
    # under the words, well below the level of the incoming chirp.
    for track in (x, y):
        assert -68 < db(track[span(title-.35, title)]) < -60
        assert -74 < db(track[span(title, title+.2)]) < -64
        assert db(track[span(title, post)]) < -70
        assert db(track[span(post-.3, post)]) < -98
    # The actual reference chirp, including the gap between syllables.
    # Require the original waveform, speed and position in both masters.
    ref = np.frombuffer(subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(art/"foley/tweet.flac"), "-f", "f32le", "-"
    ]), "<f4")
    assert len(ref) == round(.524*sample_rate)
    for audio in (x, y):
        part = audio[span(post+.028, post+.552)]
        for channel in part.T:
            assert np.corrcoef(channel, ref)[0, 1] > .995
        attack = np.flatnonzero(abs(audio[span(post, post+.1), 0]) > .001)
        assert .01 < attack[0]/sample_rate < 2/60
        gap = db(audio[span(post+.123, post+.172)])
        for a, b in ((.045, .108), (.212, .310)):
            level = db(audio[span(post+a, post+b)])
            assert -32 < level < -21 and level > gap+14
        assert db(audio[span(post+.56, post+2)]) < -93
    assert abs(y[span(duration-.01, duration)]).max() < .0001
    for second in range(duration):
        a, b = (w[span(second, second+1)] for w in (x, y))
        if not a.any():
            assert db(b) < -95
            continue
        # Near the quantization floor an absolute error bound is more
        # useful than correlation between almost silent waveforms.
        if db(a) < -115:
            assert db(b-a) < -115, second
            continue
        assert np.corrcoef(a.ravel(), b.ravel())[0, 1] > .986, second
        # The small speaker mix must keep the motion and the melodic line.
        assert db(b.mean(axis=1)) > db(b)-4.6, second
    print("24-bit master, AAC credit, alignment, mono and blackout OK")
    return y


def check_opening(music):
    # In the two bars over the blue shutters, both halves of each long
    # violin note must still come through the moving piano on a phone.
    mono = music.mean(axis=1)
    edges = np.linspace(13.08, 15.923, 5)
    for note, a, b in zip((83, 86, 85, 81), edges, edges[1:]):
        pitch = 440 * 2**((note - 69) / 12)
        for phase in (.15, .55):
            start = a + phase * (b-a)
            block = mono[span(start, start + .36 * (b-a))]
            hz = np.fft.rfftfreq(len(block), 1/sample_rate)
            power = abs(np.fft.rfft(block * np.hanning(len(block))))**2
            melody = power[abs(hz-pitch) < pitch*.019].sum()
            band = power[(hz > 390) & (hz < 1350)].sum()
            assert melody > .02 * band, (note, start)
    assert db(mono[span(13.08, 15.923)]) > db(mono[span(8, 10)]) + 1


def check_stems(player):
    q = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", "tools/riemann-cues.mjs"
    ], cwd=root))
    music = read(out/"mix/Music.wav")
    check_opening(music)
    assert db(music[span(cuts["post"], cuts["spark"])]) < -110
    # The line of light emerges from silence, without a full orchestra underneath it.
    assert db(music[span(cuts["spark"], cuts["iris"])])+14 < db(
        music[span(cuts["crossing"], cuts["years"])])
    fx = read(out/"mix/Foley.wav")
    assert not fx[span(cuts["black"], cuts["post"])].any()

    # The two physical clicks are 33 ms apart. The louder, second
    # contact starts the vertical scan collapse.
    off = edit["switchOff"]
    snap = np.abs(fx[span(off-.08, off+.17)]).max(axis=1)
    assert abs(snap.argmax()/sample_rate-.08) < .002
    assert db(fx[span(off-.04, off+.03)]) > db(fx[span(off+.25, off+.4)]) + 9
    # Only the strings carry over into black. Check the room after the
    # picture goes dark in both stereo and a single speaker downmix.
    for track in (music, music.mean(axis=1)):
        held = db(track[span(off-.11, off)])
        early = db(track[span(off+.03, off+.12)])
        room = db(track[span(off+.26, off+.35)])
        dark = db(track[span(cuts["black"], off+.78)])
        late = db(track[span(off+.84, off+1.02)])
        # Check the decay across both former gates (1.25 and 1.80 s)
        # and into the title, without forcing the room to a hard stop.
        tail = [db(track[span(off+t, off+t+.2)])
                for t in (1.18, 1.78, 2.28, 2.78, 3.28, 3.78, 4.28, 4.78)]
        assert held-8 < early < held
        assert early-13 < room < early-3
        assert -50 < dark < room-3
        assert -58 < late < dark-3
        assert -57 < tail[0] < late-2
        assert all(2 < a-b < 14 for a, b in zip(tail, tail[1:])), tail

    def gain(at):
        return db(fx[span(at+.01, at+.105)])-db(fx[span(at-.1, at-.01)])

    # Compare the actual dialogue against the source, including the
    # pauses and the last question. Never infer sync from file lengths.
    take = json.loads((art/"numberphile.json").read_text())
    first = cuts["numberphile"]
    last = first+take["frames"]/take["fps"]
    region = span(first, last)
    source = np.frombuffer(subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(art/"foley/numberphile.flac"), "-f", "f32le", "-"
    ]), "<f4")
    speech = fx[region].mean(axis=1)
    for chunk in np.array_split(np.arange(len(source)), 4):
        assert np.corrcoef(source[chunk], speech[chunk])[0, 1] > .97
    # Keep the orchestra through the answer, even when folded to mono.
    # Bring the held chord forward only after the last two words.
    question = first + take["questionAt"]
    assert first < question < last < off
    for t in np.arange(cuts["quasi"], last, .1):
        assert db(music[span(t, t+.2)].mean(axis=1)) > -45, t
    answer = span(first, question)
    margin = db(fx[answer]) - db(music[answer])
    assert 5 < margin < 14, margin
    under_question = db(music[span(question, last)])
    assert db(fx[span(question, last)]) > under_question+4
    rise = [db(window) for window in np.array_split(music[span(last, off)], 3)]
    assert rise[0] < rise[1] < rise[2]
    assert 6 < rise[-1] - under_question < 11
    # Check the player too. An isolated music stem can pass even if it
    # has been accidentally muted under the dialogue in the master.
    for start, end in [(cuts["quasi"], first), (first, question), (question, last),
                       (last, off), (off, cuts["black"]), (cuts["black"], cuts["later"]),
                       (cuts["later"], cuts["post"])]:
        window = span(start, end)
        combined = music[window] + fx[window]
        assert np.corrcoef(combined.ravel(), player[window].ravel())[0, 1] > .985
    print(f"Numberphile at {first:.2f}, voice {margin:.1f} dB above score, "
          f"swell to {off:.2f}, natural hall decay through the title")

    # Two continuous passes under the score. Check the whole span for
    # gaps, then require one sharp attack where both colours meet.
    start, answer = [line["start"] for line in q["threads"]]
    stop = q["release"]
    assert cuts["ideas"] < start < answer < stop == cuts["join"]
    for t in np.arange(start+.1, stop-.11, .10):
        assert db(fx[span(t,t+.10)]) > -54
    def edge(a, b):
        return db(np.diff(fx[span(a, b)], axis=0))

    earlier = max(edge(at, at+.009) for at in np.arange(start, stop-.021, .009))
    assert edge(stop-.002, stop+.007) > earlier+4
    impact = abs(np.diff(fx[span(stop-.09, stop+.4)], axis=0)).max(axis=1)
    assert abs(impact.argmax()/sample_rate-.09) < .004

    # A short D6 over the catch, with high, wide sparkles that clear
    # before the wings enter. A mono hit alone must not pass this test.
    note = fx[span(stop+.09, stop+.27)].mean(axis=1)
    freqs = np.fft.rfftfreq(len(note), 1/sample_rate)
    spectrum = abs(np.fft.rfft(note*np.hanning(len(note))))
    band = (freqs > 1000) & (freqs < 1350)
    assert abs(freqs[band][spectrum[band].argmax()]-1175) < 10
    left, right = fx[span(stop+.25, stop+.45)].T
    assert db(np.diff((left-right)*.5)) > -49
    assert db(fx[span(stop+.84, stop+1.30)]) < -46

    # The image and sound both move from the first petal into the hub.
    left, right = fx[span(start+.54, answer-.4)].T
    assert db(left) > db(right)+1
    print(f"Two threads, one catch at {stop:.2f}, D6 and stereo sparks OK")
    offset = edit["hold"]["duration"] + edit["leadIn"]
    assert gain(q["receive"]+offset) > 2.1
    assert gain(q["shatter"]+offset) > 23
    assert gain(q["impact"]+offset) > 6
    for lamp in q["primes"]:
        assert gain(lamp["t"]+offset) > 1.55, lamp
    for fork in q["forks"]:
        t = fork["end"] + offset
        hit = fx[span(t+.01, t+.156)]
        assert db(hit)-db(fx[span(t-.14, t-.01)]) > 3, fork
        assert fork["side"]*(db(hit[:, 1])-db(hit[:, 0])) > 1.5, fork
    for flight in ["duet", "chase"]:
        t = min(q[flight], key=lambda b: b["z"])["t"] + offset
        assert db(fx[span(t-.05, t+.05)]) > db(fx[span(t-.17, t-.08)])+1.1
    for onset in q["arches"]+q["rings"]:
        t = onset + offset
        assert db(fx[span(t-.07, t+.14)]) > -34
    print("Shutters, birds, sphere, numbered lights, wave, arches and spire in sync")


if __name__ == "__main__":
    check_stems(check_master())
