"""Read the concert line. All note lengths here are expressed in beats."""
import re
from typing import NamedTuple

from pulse import root, sheet, pitches, hits, beat


class Note(NamedTuple):
    q: float
    midi: int
    span: float


def score(chart=None, bars=None):
    if chart is None:
        chart = (root / "art/astra/City.abc").read_text()
    if bars is None:
        bars = sheet["bars"]+2
    assert f'L:1/8\nQ:1/4={sheet["bpm"]}\nK:D\n' in chart
    lines = "".join(x for x in chart.splitlines() if x.startswith('"'))
    tune = []
    chords = []
    tied = False
    for measure in lines.rstrip("|").split("|"):
        chord, phrase = re.fullmatch(r'"([^"]+)"(.+)', measure).groups()
        q = len(chords)*4
        chords.append(chord)
        for token in phrase.split():
            name, octave, value, slur = re.fullmatch(r"([a-gA-Gz])([,']?)(\d*)(-?)", token).groups()
            span = int(value or 1)/2
            if name != "z":
                pitch = (61,62,64,66,67,69,71)["CDEFGAB".index(name.upper())]
                pitch += 12*(name.islower() + octave.count("'") - octave.count(","))
                if tied:
                    earlier = tune.pop()
                    assert earlier.midi == pitch and earlier.q+earlier.span == q
                    tune.append(Note(earlier.q,pitch,earlier.span+span))
                else:
                    tune.append(Note(q,pitch,span))
            else:
                assert not tied and not slur
            q += span
            tied = bool(slur)
        assert q == len(chords)*4, (len(chords), phrase)
    assert not tied and len(chords) == bars
    return chords, tune


chords, tune = score()


def phrase(first, last):
    return [note for note in tune if first*4 <= note.q < last*4]


def verify():
    # The sounding humpback is two octaves below the glass. Its spacing
    # is double, so the five notes occupy twice as much screen time.
    original = phrase(1, 3)
    reply = phrase(28, 32)
    assert len(original) == len(reply) == 5
    for a,b in zip(original,reply):
        assert a.midi - b.midi == 24
        assert (b.q - reply[0].q) == 2*(a.q - original[0].q)
    for name, start, end in (("glass",1,3), ("reply",3,5), ("bells",6,10), ("crown",26,28),
                             ("song",28,32), ("return",32,34)):
        voice = phrase(start, end)
        transpose = -12 if name == "song" else 0
        key = "reply" if name == "glass" else name
        assert [round(x.q*beat, 5) for x in voice] == hits[name], (name, voice)
        assert [x.midi for x in voice] == [n+transpose for n in pitches[key]], (name, voice)


if __name__ == "__main__":
    verify()
    print("Pencil, water, bells, towers, song and return match the lead sheet.")
