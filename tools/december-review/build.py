"""Build an offline ballot from the December edit without touching the film.

From the repository root, run python3 tools/december-review/build.py.
"""
from base64 import b64encode
from json import dumps, loads
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CHECKS = ROOT / "research/checks"
OUTPUT = ROOT / "working/december/output"
BUDGET = 1800  # Tenths of a second, so the 1.6-second bars always add up.


def rows(text, heading):
    part = text.split("\n## " + heading + "\n", 1)[1].split("\n## ", 1)[0]
    return [line[2:-2].split(" | ") for line in part.splitlines()
            if re.match(r"^\| (#\d|\d:)", line)]


def timecode(value):
    minutes, seconds = value.split(":")
    return int(minutes) * 600 + round(float(seconds) * 10)


def read_cut():
    text = (CHECKS / "december-story-options.md").read_text(encoding="utf-8")
    book = loads((CHECKS / "december-sources.json").read_text(encoding="utf-8"))
    lookup = {item["finding"]: (key, item) for key, item in book["stories"].items()}
    notes = {rank: lookup[finding] for rank, finding, _ in rows(text, "Sources and qualifications")}
    stories = {}
    for section in ("Ranked list", "Below the cutoff"):
        for rank, day, length, title, why in rows(text, section):
            key, item = notes[rank]
            if rank in stories or int(item["date"][-2:]) != int(day):
                raise ValueError(f"Check date or repeated rank for {rank}")
            stories[rank] = dict(item, key=key, id=rank, title=title, why=why,
                                 chosen=section == "Ranked list", shots=[],
                                 duration=round(float(length.removesuffix("s")) * 10))
    cursor = 0
    for interval, day, label, line, move in rows(text, "Proposed running order"):
        story = stories[label.rstrip("ab")]
        start, stop = map(timecode, interval.split("–"))
        if start != cursor or start >= stop or int(day) != int(story["date"][-2:]):
            raise ValueError(f"Check time or date at {interval}")
        story.setdefault("start", start)
        story["shots"].append(dict(line=line, move=move, length=stop - start))
        cursor = stop
    if set(stories) != set(notes) or {s["key"] for s in stories.values()} != set(book["stories"]):
        raise ValueError("Every source needs one numbered story")
    for s in stories.values():
        if s["chosen"] != bool(s["shots"]) or (s["chosen"] and
                s["duration"] != sum(shot["length"] for shot in s["shots"])):
            raise ValueError(f'Check shot duration for {s["id"]}')
    return list(stories.values())


def inline(path):
    return b64encode((ROOT / path).read_bytes()).decode("ascii")


def build():
    data = {"budget": BUDGET, "stories": read_cut()}
    page = (HERE / "review.html").read_text(encoding="utf-8")
    for name, path in {"WORK": "public/fonts/work.woff2", "MONO": "public/fonts/jetbrains.woff2",
                       "ART": "art/studies/december-city-study.webp"}.items():
        page = page.replace(f"%%{name}%%", inline(path))
    page = page.replace("%%DATA%%", dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    target = OUTPUT / "AATF-December-Story-Review.html"
    target.write_text(page, encoding="utf-8")
    print(target)


if __name__ == "__main__":
    build()
