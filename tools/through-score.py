# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Alternate performances at the chapter boundaries of the long cut.

Keep the self-contained chapter endings in their original masters. Play
pickups and replacement bars here, preserving the action and room sounds.
"""
import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np

lib = Path(__file__).parent
root = lib.parent
out = root / "working/september/mix"
out.mkdir(exist_ok=True, parents=True)


# Each passage starts mid-phrase, singing *across* the picture cut.
# The score is in D. Figures are times in seconds from the change of
# month. The different rates follow the conductor in the incoming scene.
phrases = {
    # Hold back for the title, then a viola takes the piano's A up to
    # the first D of January. The lower line reaches B after the page.
    52: (-28.7, [
        ("violas-soft", [(-3.68, 62), (-2.47, 64), (-1.58, 66), (-.79, 69), (.55, 66), (1.3, 62), (2.8, None)]),
        ("cellos-soft", [(-3.36, 50), (-1.8, 57), (-.79, 54), (.9, 47), (2.65, None)]),
    ], [(-2.94, .55, [57,62,66,57,64,69,62,66,71])]),
    # An answering line under the close of the Mars chapter.
    92: (-30.1, [
        ("violas-soft", [(-2.3, 57), (-1.41, 62), (-.73, 64), (.05, 66), (.82, 62), (2, None)]),
        ("cellos-soft", [(-1.74, 50), (-.59, 57), (.49, 50), (1.63, None)]),
    ], [(-1.54, .4, [50,57,62,66,64,69,57,62])]),
    # February's music box slows, but a second triplet keeps winding.
    # The F sharp lasts while the bass changes to B at the desk.
    131: (-27.6, [
        ("cellos", [(-2.95, 50), (-2.09, 54), (-1.52, 57), (-.45, 62), (.74, 59), (2.2, None)]),
        ("violins-soft", [(-2.43, 69), (-1.69, 71), (-1.15, 74), (-.68, 76), (-.15, 78), (.81, 74), (1.98, None)]),
    ], [(-2.43, .54, [62,66,69,64,66,74,71,66,62])]),
    # March's windmill plays the tune down to D. Answer with ascending
    # violas against its last three notes, carrying a ninth into April.
    169: (-25.6, [
        ("violas", [(-3.39, 57), (-2.83, 62), (-2.3, 64), (-1.78, 66), (-.96, 69), (.32, 66), (1.12, 62), (2.96, None)]),
        ("cellos-soft", [(-2.71, 50), (-1.84, 54), (-1.29, 57), (-.61, 54), (.04, 47), (2.56, None)]),
        ("violins-soft", [(-2.56, 74), (-1.25, 76), (.42, 74), (2.26, None)]),
    ], [(-2.46, .538, [57,62,66,64,69,74,69,66,62,59])]),
    # Let the journal's E hang over the next page. No struck note on
    # the pencil stroke, and no new beat on the first frame of May.
    238: (-26.3, [
        ("violins-soft", [(-3.12, 69), (-1.96, 74), (-1.35, 76), (.61, 74), (1.64, 71), (3.09, None)]),
        ("cellos-soft", [(-2.88, 50), (-2.16, 54), (-1.5, 57), (-.52, 62), (1.06, 57), (1.68, 47), (3.19, None)]),
    ], [(-2.64, .613, [54,57,62,66,64,69,74,69,66,62])]),
    # Catch June's 144 bpm with the turn of the cover in May.
    374: (-25.9, [
        ("violas", [(-2.39, 57), (-1.6, 62), (-1.16, 64), (-.74, 66), (.46, 69), (1.23, 66), (2.08, None)]),
        ("violins-soft", [(-2.28, 69), (-1.29, 74), (-.58, 76), (.57, 78), (1.8, None)]),
    ], [(.05-5*5/12, 5/12, [50,57,62,69,64,66,69,62])]),
    # Split the last arpeggio between June's piano and July's live
    # strings. Keep the engine free to set the pace of the next bar.
    498: (-23.45, [
        ("violas", [(-2.9, 64), (-2.43, 69), (-1.91, 66), (-1.35, 64), (-.89, 62), (-.49, 66), (.45, 69), (1.34, 66), (2.29, 62), (3.15, 66), (3.63, 67), (4.82, None)]),
        ("violins", [(-2.29, 69), (-1.83, 74), (-1.11, 76), (-.46, 78), (.78, 76), (1.56, 74), (2.74, 76), (3.14, 78), (3.68, 79), (4.34, 78), (4.88, None)]),
        ("cellos", [(-2.02, 50), (-1.24, 54), (-.89, 57), (-.42, 62), (.5, 57), (1.35, 50), (2.68, 57), (3.59, 55), (4.73, None)]),
    ], [(-4*60/132, 60/132, [50,57,64,66,57,64,62,57,50,57,64,66,57,64,62,57,50,57,64,66,57,64,62,57,55,59,62,67,59,62])]),
}


def passages():
    # A separate orchestra instance keeps the same room and tuning, but
    # recording these joins never advances the seed for September.
    orch = SimpleNamespace(**runpy.run_path(str(lib / "july-orchestra.py")))
    sr = orch.sr

    def play(inst, t, n, g, seconds, **kw):
        orch.voice(inst, t, n, g, seconds, beat=1, clock=lambda x: x+4, **kw)

    for cut, (level, lines, figures) in phrases.items():
        def take():
            for i, (instrument, notes) in enumerate(lines):
                for (t, key), (end, _) in zip(notes, notes[1:]):
                    play(instrument, t, key, -24.6-1.6*i, end-t+.04, attack=.115, tail=.24,
                         room=.82, shape=1.58 if t<.1 else -.54)
            for t0, pulse, notes in figures:
                for i, n in enumerate(notes):
                    t = t0 + .5*pulse*i
                    g = -26.6 - (0,3.2,1.46,0,2,1.66,1,2.5)[i%8]
                    play("harp", t+.012, n, g, .58, tail=.29, room=.66)
                    if cut == 498 or (cut in (169,374) and i%3==0):
                        play("short-cellos", t-.01, max(38,n-12), g-.63, .179, tail=.102, room=.47)
                    if cut == 498:
                        play("short-violins", t+.247*pulse, n+12, g-4.02, .13, tail=.079, room=.58)
                        if i%4==0:
                            play("contrabass", t, 38, g+.63, .84, attack=.15, tail=.31, room=.51)

        cue = orch.s.a.perform(-2, 10, [(cut, take)], [-2, 10], [1,1])
        # Normalize per phrase, never per beat. Keep the musicians'
        # phrasing and the transients of the existing performance.
        centre = cue[5*sr:7*sr]
        cue *= orch.amp(level)/np.sqrt(np.mean(centre**2))
        if cut == 498:
            # Start low under the last ascending figure. Build toward the
            # locomotive, and let its movement take over the eighth notes.
            cue *= np.interp(np.arange(len(cue))/sr-6, [-2,-.4,.46,2.23,3.6,5],
                             [.55, 1.16, 1.14, .97, .67, .09])[:,None]
        np.save(out / f"phrase-{cut}.npy", cue[2*sr:].astype("f4", order="C"))


def thames():
    # Reorchestrate the cadence on the tower. Release the August players
    # into the new shot instead of releasing everyone on the same frame.
    august = SimpleNamespace(**runpy.run_path(str(lib / "august-orchestra.py"),
                            init_globals={"lead_in": root / "art/september/Thames.abc"}))
    sr = august.sr
    assert abs(august.time_of(212) - 1 + 2*60/144 - 93) < 1e-8
    music = august.music()[87*sr:]
    assert len(music) == 10*sr
    foley = root / "working/august/mix/Foley.wav"
    if foley.exists():
        music[:8*sr] += august.s.j.decoded(foley)[-8*sr:]
    else:
        music[:8*sr] += runpy.run_path(str(lib / "august-mix.py"))["effects"]()[-8*sr:]
    return august.july.limited(music, .5)


def write(cache=False):
    if not cache or not all((out / f"phrase-{t}.npy").exists() for t in phrases):
        passages()
    file = out / "london.npy"
    if not cache or not file.exists():
        np.save(file, thames())


def join(full, sr):
    def replace(at, sound, seconds):
        k = round(seconds*sr)
        p = round(at*sr)
        gain = np.linspace(0, 1, k, endpoint=True)
        gain = gain*gain*(3-2*gain)
        into = full[p:p+len(sound)]
        into[:k] += gain[:,None] * (sound[:k]-into[:k])
        into[k:] = sound[k:]

    for t in phrases:
        cue = np.load(out / f"phrase-{t}.npy")
        full[(t-4)*sr:(t+6)*sr] += cue
    replace(665, np.load(out / "london.npy"), 1.18)


if __name__ == "__main__":
    # Fast audition of just the counterlines. The main mix always
    # includes the Thames variation and checks the whole print.
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--passages-only", action="store_true")
    if parser.parse_args().passages_only:
        passages()
    else:
        write()
