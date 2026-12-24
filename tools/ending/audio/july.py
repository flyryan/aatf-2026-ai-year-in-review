# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3"]
# ///
"""Which notes sound when in July's three versions. For the picture only.

    uv run --python 3.10 --offline tools/ending/audio/july.py

The credits play the recordings themselves, at July's own 132 beats a minute:
print.py cuts them on the bar. This runs their three programs once, writes down
every note they ask for and throws their sound away. The cuts below are the only
place where the switch times stand.
"""
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import json
import runpy
import sys

root = Path(__file__).resolve().parents[3]
out = root/"working/ending/build/score"
beat = 60/132
bar = 4*beat
START = 4.5                                     # seconds of the station: the written note comes first
# version: (recording, its first bar in the credits)
TAKES = {1: ("working/july/orchestra/guide.wav", 0),
         2: ("working/july/orchestra/ensemble.wav", 4),
         3: ("working/july/mix/Music.wav", 24)}
BARS = 4
CUTS = {k: START+BARS*bar*(k-1) for k in TAKES}
END = START+3*BARS*bar


def play(version):
    sys.dont_write_bytecode = True
    tools, log = root/"tools", []

    def listen(where, name, part, row):
        real = where[name] if isinstance(where, dict) else getattr(where, name)

        def heard(*a, **kw):
            t, n, hold, level = row(a, kw)
            log.append((float(t), part if isinstance(part, str) else part(a), int(n), float(hold), float(level)))
            return real(*a, **kw)
        if isinstance(where, dict):
            where[name] = heard
        else:
            setattr(where, name, heard)

    skin = lambda a: "kick" if "BDrum" in a[0] else "snare" if "Snare" in a[0] else "cymbal" if "ymb" in a[0] else "shaker"   # noqa: E731
    if version == 1:
        s = runpy.run_path(str(tools/"july-score.py"))
        g = s["melody"].__globals__
        for name, part, row in (("brass", "lead", lambda a, k: (a[0], a[1], a[2], a[3])), ("drive", "bass", lambda a, k: (a[0], a[1], a[2], a[3])),
                                ("electric", "keys", lambda a, k: (a[0], a[1], .5, a[2])), ("horn", "horn", lambda a, k: (a[0], a[1], a[3], a[2])),
                                ("harp", "harp", lambda a, k: (a[0], a[1], 1.2, a[2])), ("kick", "kick", lambda a, k: (a[0], 36, .1, a[1])),
                                ("bloom", "snare", lambda a, k: (a[0], 38, .1, a[1])), ("rush", "hat", lambda a, k: (a[0], 42, .08, a[1]))):
            listen(g, name, part, row)
        listen(g["u"], "clav", "arpeggio", lambda a, k: (a[0], a[1], .2, a[2]))
        s["chapter"](s["music"])
    elif version == 2:
        s = runpy.run_path(str(tools/"july-arrangement.py"))
        g = s["strings"].__globals__
        listen(g, "play_note", lambda a: {"vln": "violins", "bounce": "violins", "viola": "violas", "bow": "cellos", "bass": "bass"}.get(a[0], a[0]),
               lambda a, k: (a[1], a[2], a[4], a[3]))
        listen(g, "kettles", "timpani", lambda a, k: (a[0], a[1], .4, a[2]))
        listen(g, "drum", skin, lambda a, k: (a[1], 36, .1, a[2]))
        s["performance"]()
    else:
        s = runpy.run_path(str(tools/"july-orchestra.py"))
        g = s["theme"].__globals__
        listen(g, "voice", lambda a: a[0], lambda a, k: (g["puzzle"](a[1]), a[2], (a[4] if len(a) > 4 else k.get("d", 1))*beat, a[3]))
        listen(g["pl"], "kettles", "timpani", lambda a, k: (a[0], a[1], .4, a[2]))
        listen(g["pl"], "drum", skin, lambda a, k: (a[1], 36, .1, a[2]))
        s["performance"]()
    first = TAKES[version][1]*bar
    rows = [dict(version=version, part=p, t=round(max(0, t-first)+CUTS[version], 3), hold=round(d, 3), midi=n, level=v)
            for t, p, n, d, v in log if first-.1 <= t < first+BARS*bar-.05]
    top = max(r["level"] for r in rows)
    for r in rows:                              # how loud it was written, 1 for the loudest of its version
        r["level"] = round(max(.15, 1+(r["level"]-top)/24), 2)
    return version, sorted(rows, key=lambda r: r["t"])


def main():
    out.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(3) as pool:
        notes = dict(pool.map(play, TAKES))
    for k, rows in notes.items():
        (out/f"July-{k}.json").write_text(json.dumps(rows))
        print(k, len(rows), sorted({r["part"] for r in rows}))


if __name__ == "__main__":
    main()
