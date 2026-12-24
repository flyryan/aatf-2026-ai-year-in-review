"""Write art/ending/score/cues.json and music-notes.json from the last take."""
import json

import numpy as np

from july import CUTS, END, TAKES, bar, beat as pulse
from stage import art, at, picture, scene, duration, lasts, parts, root, work

CUE, CARDS = picture()
SNOW, POOL = scene("snow"), scene("pool")
LAND = json.loads((root/"art/ending/landing/cues.json").read_text())
# What the picture can hang on. Seconds of the station, what it is, how strong (0 to 1).
HITS = {
    "landing": [*zip(LAND["dots"], ("dot D", "dot E", "dot F sharp"), (.3, .3, .3)), (LAND["looksUp"], "A", .4), (LAND["digit"]["lands"], "high D", .6), (LAND["glow"], "the line's voice comes in", .2)],
    "open": [(0., "first long note of the credits", .3), (2.4, "line climbs", .3), (3.2, "line reaches F sharp", .4), (4.4, "twelve panes light up, .17 s apart", .3), (6.4, "line reaches A", .5), (scene("open")["open"], "the sheets come apart, harp", .3), (12.8, "harp opens upwards to the end", .5)],
    "snow": [(0., "two stiff sticks", .3), (4.4, "circle", .4), (6.4, "ten prints, one every .64 s", .4), (12.8, "joints, one every .2 s", .4), (16., "typed once", .5),
             (SNOW["paint"], "the fur grows, harp upwards", .3), (SNOW["furred"], "he is whole", .3), (SNOW["play"], "typed in the film", .6), (SNOW["enter"], "ENTER: strings, choir and harp open", 1.), (28.8, "second chord", .5), (30.4, "leaning towards the pool", .4)],
    "pool": [(0., "black water, B minor", .3), (4.8, "the line's voice", .3), (round(POOL["under"]-1.6, 2), "harp falls towards the water", .5), (POOL["under"], "UNDER: the whole mix goes under", .9), (POOL["plan"], "the plan, six notes", .3),
             (round(POOL["whole"]-.6, 2), "far back, the line looks at it", .4), (round(POOL["fly"]-.6, 2), "it falls", .5), *[(round(17.6+.4*j, 1), "frame "+n, .7) for j, n in enumerate(("D", "E", "F sharp", "A"))], (POOL["film"], "THE WORLD IS THERE, high D", .85),
             (20.4, "shaft", .6), (22.4, "held breath, the surface slides down", .2), (24.1, "over his eyes: high D on glass", .4), (25.2, "AIR", 1.), (26.8, "high D, the top of the sweep", .8), (28.8, "lamps rise", .4)],
    "swirl": [(0., "windows glitter", .2), (7.2, "STROKE through the model", .9), *[(round(9.6+.4*j, 1), "a street goes dark", .4) for j in range(7)], (12.95, "the last street goes dark", .4), (13.1, "black, the hall rings on", 0.),
              (13.8, "one window, high D", .5), *[(round(15.2+.08*k, 2), f"window {k+1} of ten", .4) for k in range(10)], (16., "a hundred", .5), (17.6, "lift-off", .8), (19.2, "WHIRL", 1.),
              (20.8, "turn, B minor", .8), (22.4, "turn, G", .8), (23.6, "one line is left", .3)],
    "music": [(0., "the line alone; somebody counts in the other tempo", .2), (CUTS[1], "VERSION 1, first score, synthesized", .6), (CUTS[2], "VERSION 2, recorded instruments", .7),
              (CUTS[3], "VERSION 3, in the film: the curtain. D E F sharp A", 1.), (CUTS[3]+6*pulse, "high D", 1.), (CUTS[3]+12*pulse, "G E, the phrase stays open", .7), (END, "the hall keeps the last chord", .3)],
    "films": [(2.4, "glass D", .4), (2.8, "glass E", .4), (3., "glass F sharp", .4), (3.6, "glass A", .5), (4.4, "glass high D", .5), (5.6, "bells", .6), (8., "train", .6), (9.6, "harp, 16 strings .1 s apart", .7), (11.2, "whale", .6),
              (15.2, "the whale's fifth note goes into the floor", .5), (16., "music box: So here's a little town", .5), (18.4, "open doors", .5), (22., "inside the hill, muffled", .2), (24.8, "both tunes together", .5), (26.4, "last note but one, held", .4)],
    "year": [*[(round(.4*k, 1), f"cover {k+1} of six", .3) for k in range(6)], *[(round(3.2+.2*m, 1), f"month {m+1}, the line runs", .3+.03*m) for m in range(12)], (6.4, "THE CITY STANDS: theme, choir", .85), (8., "theme F sharp", .6), (9.2, "theme A", .7), (11.2, "theme high D", .8),
             (CUE["first"], "52 small windows, .05 s apart", .6), (16., "SUMMIT", 1.), (17.6, "second chord", .9), (19.2, "surprise harmony, B flat", 1.), (20.8, "C, high D on top", 1.), (22., "HELD BREATH: only the violin", .1), (22.8, "windows leave", .5), (24., "SWIRL", .9), (25.4, "it draws itself up", .7), (27.4, "it lets go", .5)],
    "names": [(0., "the violin sings alone", .4), (8.6, "five notes on glass, for Astra", .4), (12.8, "all violins join it", .7), (14.8, "music box, for Claude", .4), (19.2, "top of the second wave", .8), (25.6, "choir", .8), (28.8, "highest note", .85), (CARDS["source"], "one violin and a piano", .3), (34.8, "21 covers arrive, .13 s apart", .2), (36.4, "the open E, into dawn", .2)],
    "dawn": [(0., "chord", .2), (1.6, "the line is home, its E ends", .2), (3.2, "chord", .2), (4.2, "the monitor wakes", .2), (6.4, "dot D", .3), (8., "dot E", .3), (9.6, "dot F sharp: the last sound", .3)],
}


def write(version="sketch"):
    from score import loudness
    from stage import load, sr
    stations, whole = {}, load("Ending").astype(float)
    level = loudness(whole)[1]
    for name in at:
        info = json.loads((parts/f"{name}.json").read_text())
        voices = {}
        for n in info["notes"]:
            voices.setdefault(f"{n['group'].rstrip('2')}/{n['name']}", []).append([n["t"], n["note"], n["hold"], n["db"]])
        stations[name] = dict(start=at[name], lasts=lasts[name], hits=[dict(t=t, what=w, strength=s) for t, w, s in HITS[name]],
                              entries={k: v[0][0] for k, v in voices.items()}, notes=voices)
    log = json.loads((parts/"effects.json").read_text())
    data = dict(version=version, clock="seconds; `start` counts from the ending's first frame, every other t from its station",
                beat=.4, bar=3.2, duration=duration,
                notes="[t, midi, hold in seconds, level in dB before the mix], by player. red = the line's voice, gold = its answers, band = everybody else",
                loudness=dict(step=.1, first=.2, lufs=[round(float(v), 1) for v in level]),
                stations=stations, effects=[dict(e, t=round(float(e["t"]), 3)) for e in log])
    art.mkdir(parents=True, exist_ok=True)
    (art/"cues.json").write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False))
    rows = [r for k in TAKES for r in json.loads((work/f"July-{k}.json").read_text())]
    (art/"music-notes.json").write_text(json.dumps(dict(
        clock="seconds of the station `music`; 132 beats a minute, the recordings' own tempo",
        cues=dict(first=CUTS[1], second=round(CUTS[2], 4), third=round(CUTS[3], 4), thin=round(END, 4), bar=round(bar, 7), beat=round(pulse, 7)),
        notes=sorted(rows, key=lambda r: r["t"])), separators=(",", ":")))
    print("cues", {k: sum(map(len, v["notes"].values())) for k, v in stations.items()}, "July", len(rows))


if __name__ == "__main__":
    import sys
    write(*sys.argv[1:])
