"""Write art/ending/score/cues.json and music-notes.json from the last take."""
import json

import numpy as np

from july import CUTS, END, TAKES, bar, beat as pulse
from stage import art, at, beat, duration, flakes, flights, lasts, parts, scene, work

LAND, OPEN, SNOW, SWIRL, POOL, FILMS, LAMP, YEAR, CARDS, DAWN = (scene(n) for n in ("landing", "open", "snow", "swirl", "pool", "films", "lamp", "year", "names", "dawn"))
M = SNOW["more"]                                             # the two bars of his second note
FIVE = ("D", "E", "F sharp", "A", "high D")
r = lambda t: round(float(t), 3)                            # noqa: E731
# What the picture can hang on. Seconds of the station, what it is, how strong (0 to 1).
HITS = {
    "landing": [*zip(LAND["dots"], ("dot D", "dot E", "dot F sharp"), (.3, .3, .3)), (LAND["looksUp"], "A", .4), (LAND["digit"]["lands"], "high D", .6),
                *[(LAND["room"]["overhead"]+d, n, .2) for d, n in ((0, "last year's page: the first minute's A"), (1.2, "its F sharp"))], *[(f["at"], "a burst: light and bang", .9) for f in LAND["flashes"]], (LAND["keys"], "paws on the keys, the monitor wakes", .3), (r(LAND["end"]-1.6), "the line's voice comes in", .2)],
    "open": [(0., "first long note of the credits", .3), (OPEN["finds"], "the ink finds the way out", .3), (OPEN["edge"], "the line leaves the page, F sharp", .4), (OPEN["panes"], "twelve panes light up, .155 s apart", .3),
             (6.4, "line reaches A", .5), (OPEN["open"], "the sheets come apart, harp", .3), (12.8, "harp opens upwards to the end", .5)],
    "snow": [(0., "two stiff sticks", .3), (3.2, "the sticks type on: a second note", .2), (4.4+M, "circle", .4), (6.4+M, "ten prints, one every .64 s", .4), (12.8+M, "joints, one every .2 s", .4), (16.+M, "typed once", .5),
             (SNOW["paint"]+M, "the fur grows, harp upwards", .3), (SNOW["furred"]+M, "he is whole", .3), (SNOW["play"]+M, "typed in the film", .6), (SNOW["enter"]+M, "ENTER: strings, choir and harp open", 1.), (28.8+M, "second chord", .5),
             *[(t, "a flake lands on a string", .3) for t, _ in flakes() if t < lasts["snow"]]],
    "music": [*[(r(t-lasts["snow"]), "a flake lands on a string", .3) for t, _ in flakes() if t >= lasts["snow"]], (CUTS[1], "VERSION 1, first score, synthesized", .6), (CUTS[2], "VERSION 2, recorded instruments", .7),
              (CUTS[3], "VERSION 3, in the film: the curtain. D E F sharp A", 1.), (CUTS[3]+6*pulse, "high D", 1.), (CUTS[3]+12*pulse, "G E, the phrase stays open", .7), (END, "the hall keeps the last chord, evening", .3)],
    "swirl": [(max(0., SWIRL["lamps"]), "windows come on", .2), (3.2, "the clockwork starts", .3), (SWIRL["pause"], "PAUSE: the music stands still", .9), (SWIRL["play"], "PLAY: it goes on from the same note", .8), (SWIRL["stroke"], "STROKE through the model", .9),
              (SWIRL["one"], "one window, high D", .5), *[(r(SWIRL["ten"]+.08*k), f"window {k+1} of ten", .4) for k in range(10)], (SWIRL["hundred"], "a hundred", .4), (SWIRL["thousands"], "thousands", .5), (SWIRL["whirl"], "WHIRL, G", 1.),
              *[(r(SWIRL["whirl"]+1.6*k), "turn, "+n, .8 if k < 3 else .5) for k, n in ((1, "A"), (2, "B minor"), (3, "G"))], (r(SWIRL["whirl"]+6.4), "it turns faster, A", .8), (SWIRL["green"], "it is water, E minor", .4)],
    "pool": [(0., "the whirl turns on, B minor", .3), (POOL["calm"], "the water is calm", .2), (r(POOL["under"]-1.6), "harp falls towards the water", .5), (POOL["under"], "UNDER: the whole mix goes under", .9), (POOL["plan"], "the plan, six notes", .3),
             (r(POOL["whole"]-.6), "far back, the line looks at it", .4), (r(POOL["fly"]-.6), "it falls", .5), *[(r(beat*q), "frame "+n, .7) for q, n in zip(flights(), FIVE)], (POOL["film"], "THE WORLD IS THERE, high D", .85),
             (r(POOL["line"]-2), "shaft", .5), (POOL["line"], "held breath, the surface slides down", .2), (POOL["eyes"], "over his eyes: high D on glass", .4), (POOL["out"], "AIR", 1.), (r(POOL["out"]+1.6), "high D, the top of the sweep", .8), (r(POOL["out"]+3.6), "still water, a long A", .3), (r(lasts["pool"]+FILMS["arrives"]), "the spark reaches the glass", .3)],
    "films": [(2.4, "glass D", .4), (2.8, "glass E", .4), (3., "glass F sharp", .4), (3.6, "glass A", .5), (4.4, "glass high D", .5), *[(c["from"], n, .6) for c, n in zip(FILMS["cuts"][1:], ("bells", "train", "harp, 16 strings .1 s apart", "whale"))],
              (FILMS["whale"]["dive"], "the whale's fifth note goes into the floor", .5), (FILMS["write"][0], "music box: So here's a little town", .5), (r(FILMS["write"][0]+2.4), "open doors", .5), (FILMS["fold"]["lift"], "the tune comes apart", .3), (FILMS["fold"]["flat"], "flat, silence", .1),
              *[(r(FILMS["fold"]["back"]+(FILMS["fold"]["stands"]-FILMS["fold"]["back"])*k/4), f"wall {k+1}", .3) for k in range(5)], (FILMS["fold"]["down"], "the house stands", .3), *[(t, f"camera move {k+1}, three beats", .4) for k, t in enumerate(FILMS["scene"]["moves"])],
              (FILMS["scene"]["become"][0], "into its lens, harp", .4), (FILMS["street"], "inside the hill, muffled", .2), (r(FILMS["street"]+2.8), "both tunes together", .5), (r(FILMS["street"]+4.4), "last note but one, held", .4)],
    "lamp": [*[(LAMP[k], n, .3) for k, n in (("study", "study clip: one plucked note for each picture"), ("figure", "3D figure: marimba"), ("painting", "painting: the violins"), ("film", "in the film"))],
             (LAMP["back"][0], "back, faster and faster", .3), (LAMP["click"], "CLICK: everybody stops, G and D are left", 1.), *[(t, f"row {k+1} of the nine", .3) for k, t in enumerate(LAMP["rows"])],
             (LAMP["circle"][0], "red circle, the violin goes round B", .5), (LAMP["page"][0], "down to the page", .2), (LAMP["up"][0], "the light climbs, the B leaves the chord", .3), (LAMP["down"][1], "the B is back", .4),
             (LAMP["rocket"], "a rocket", .3), (LAMP["burst"], "BURST: G with its B, and the high D", 1.), (r(LAMP["burst"]+1.6), "second chord", .5), (r(lasts["lamp"]-2.4), "the open A, into `year`", .2)],
    "year": [*[(r(.4*k), f"cover {k+1} of six", .3) for k in range(6)], *[(r(3.2+.2*m), f"month {m+1}, the line runs", .3+.03*m) for m in range(12)], (6.4, "THE CITY STANDS: theme, choir", .85), (8., "theme F sharp", .6), (9.2, "theme A", .7),
             *[(t, f"day {k+1}: {n}", .4+.05*k) for k, (t, n) in enumerate(zip(YEAR["days"], ("D", "E", "F sharp", "G", "A", "B", "C sharp", "high D")))], (YEAR["made"], "MADE IN EIGHT DAYS, the summit", 1.), (r(YEAR["made"]+1.6), "second chord, F sharp on top", .9),
             (r(YEAR["made"]+3.2), "surprise harmony, B flat", 1.), (r(YEAR["made"]+4.8), "C, high D on top", 1.), (r(YEAR["lift"]-.8), "HELD BREATH: only the violin", .1), (YEAR["lift"], "windows leave", .5), (YEAR["full"], "SWIRL", .9), (r(YEAR["full"]+1.4), "it draws itself up", .7), (YEAR["release"], "it lets go", .5)],
    "names": [(0., "the violin sings alone", .4), (8.6, "five notes on glass, for Astra", .4), (12.8, "all violins join it", .7), (14.8, "music box, for Claude", .4), (19.2, "top of the second wave", .8), (25.6, "the cellos have it, in G", .5), (28.8, "the line answers", .4), (32., "C", .4),
              (38.4, "everybody", .8), (41.6, "highest note", .85), (CARDS["source"], "the last card, on the downbeat: everybody, and the five notes", .7), (46.4, "one violin and a piano", .3),
              (r(YEAR["last"]+YEAR["lastWay"]-lasts["year"]), "December's covers arrive", .2), (49.2, "the open E, into dawn", .2)],
    "dawn": [(0., "chord", .2), (1.6, "the line is home, its E ends", .2), (4., "chord", .2), (DAWN["wakes"], "the monitor wakes", .2), *zip(DAWN["dots"], ("dot D", "dot E", "dot F sharp"), (.3, .3, .3)), (12.8, "A, as slow as the dots", .3), (14.4, "high D: the last sound", .3)],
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
            voices.setdefault(f"{n['group'].rstrip('23')}/{n['name']}", []).append([n["t"], n["note"], n["hold"], n["db"]])
        stations[name] = dict(start=at[name], lasts=lasts[name], hits=[dict(t=t, what=w, strength=s) for t, w, s in sorted(HITS[name])],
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
