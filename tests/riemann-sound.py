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
    assert not x[span(cuts["black"], cuts["post"])].any()
    # AAC can carry a little of the shutdown into the first 1024-sample frame.
    assert not y[span(cuts["black"]+.03, cuts["post"])].any()
    # The actual reference chirp, including the gap between syllables.
    # Require the original waveform, speed and position in both masters.
    ref = np.frombuffer(subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(art/"foley/tweet.flac"), "-f", "f32le", "-"
    ]), "<f4")
    post = cuts["post"]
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
        assert np.corrcoef(a.ravel(), b.ravel())[0, 1] > .986, second
        # The small speaker mix must keep the motion and the melodic line.
        assert db(b.mean(axis=1)) > db(b)-4.6, second
    print("24-bit master, AAC credit, alignment, mono and blackout OK")


def check_stems():
    q = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", "tools/riemann-cues.mjs"
    ], cwd=root))
    music = read(out/"mix/Music.wav")
    assert db(music[span(cuts["black"], cuts["spark"])]) < -95
    # The line of light emerges from silence, without a full orchestra underneath it.
    assert db(music[span(cuts["spark"], cuts["iris"])])+14 < db(
        music[span(cuts["crossing"], cuts["years"])])
    fx = read(out/"mix/Foley.wav")
    assert not fx[span(cuts["black"], cuts["post"])].any()

    # The two physical clicks are 33 ms apart. The louder, second
    # contact kills the room and starts the vertical scan collapse.
    off = edit["switchOff"]
    snap = np.abs(fx[span(off-.08, off+.17)]).max(axis=1)
    assert abs(snap.argmax()/sample_rate-.08) < .002
    assert db(music[span(off+.01, cuts["black"])]) < -95
    assert db(fx[span(off-.04, off+.03)]) > db(fx[span(off+.25, off+.4)]) + 9

    def gain(at):
        return db(fx[span(at+.01, at+.105)])-db(fx[span(at-.1, at-.01)])

    # Compare the actual dialogue against the source, including the
    # pauses and the last question. Never infer sync from file lengths.
    take = json.loads((art/"numberphile.json").read_text())
    first = edit["interview"]["at"] + take["lead"]
    region = span(first, first+take["frames"]/take["fps"])
    source = np.frombuffer(subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(art/"foley/numberphile.flac"), "-f", "f32le", "-"
    ]), "<f4")
    speech = fx[region].mean(axis=1)
    relative = db(speech) - db(music[region])
    for chunk in np.array_split(np.arange(len(source)), 4):
        assert np.corrcoef(source[chunk], speech[chunk])[0, 1] > .97
    assert relative > 8
    print(f"Numberphile in sync at {first:.2f}, voice {relative:.1f} dB above orchestra")

    # Every tooth has one short attack on the visible step. Compare the
    # high frequencies with the gap immediately before it to exclude the
    # continuous cello and air.
    start, stop = q["engage"], q["release"]
    one, two = q["unitChanges"]
    assert db(fx[span(cuts["outlook"]+.3, start)]) < -85
    sections = [db(fx[span(a, b)]) for a, b in ((start, one), (one, two), (two, stop))]
    assert sections[0] < sections[1] < sections[2] < db(fx[span(stop, stop+.20)])

    def edge(a, b):
        return db(np.diff(fx[span(a, b)], axis=0))

    assert [len(roll) for roll in q["rewind"]] == [23, 10, 24]
    for roll in q["rewind"]:
        for at in roll:
            assert edge(at-.002, at+.007) > edge(at-.017, at-.007)+4, f"Missing click at {at}"

    # The last contact is the latch itself. It must seat as the hand
    # stops, with a stronger attack than any of the preceding teeth.
    earlier = max(edge(at-.002, at+.007) for roll in q["rewind"] for at in roll if at < stop)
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

    body = fx[span(start+.22, stop-.03)]
    width = sample_rate//20
    power = np.mean(body[:len(body)//width*width].reshape(-1, width, 2)**2, axis=1)
    side = (power[:, 1]-power[:, 0]) / power.sum(axis=1)
    t = .22+(np.arange(len(side))+.5)*width/sample_rate
    pointer = np.interp(t*60, np.arange(len(q["rotations"])), q["rotations"])
    assert np.corrcoef(side, np.sin(pointer))[0, 1] > .7
    print(f"56 clicks, one catch at {stop:.2f}, D6 and stereo sparks OK")
    hold = edit["hold"]["duration"]
    offset = hold+edit["interview"]["duration"]
    assert gain(q["receive"]+hold) > 2.1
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
    check_master()
    check_stems()
