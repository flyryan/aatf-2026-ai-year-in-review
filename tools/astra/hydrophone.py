"""Source takes for the whale's voice. No network is used during playback.

Listen at https://www.pmel.noaa.gov/acoustics/multimedia.html and
https://www.nps.gov/media/video/view.htm?id=BE11D958-C96F-40FF-9C46-F01030748CA1 .
See art/astra/voice.md for the field credits and treatment.
"""
from hashlib import sha256
from pathlib import Path
from subprocess import run

samples = Path(__file__).resolve().parents[2] / "working/december/astra/samples"
takes = {
    "samoa.wav": (
        "https://www.pmel.noaa.gov/acoustics/multimedia/HB-ship-AMSNP.wav",
        "2a6c7035808ae31576146d561e4ca08aea77f0851e4212530974cd6abd0bd0a1",
    ),
    "food.mp3": (
        "https://www.nps.gov/nps-audiovideo/audiovideo/cde82ded-68b8-4c67-b6c3-9ab190908357.mp3",
        "05ddc1eb1782bdce38be0a4e80cb306ce880b12a656311859100bddee0dd6710",
    ),
}


def get(name):
    url, digest = takes[name]
    target = samples / name
    if not target.is_file():
        samples.mkdir(parents=True, exist_ok=True)
        tmp = target.with_suffix(".part")
        run(["curl", "-fsSL", "--retry", "3", "--max-time", "90", url, "-o", tmp], check=True)
        if sha256(tmp.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Source take has changed at {url}. Check the recording before reuse.")
        tmp.replace(target)
    if sha256(target.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected sound file at {target}")
    return target


if __name__ == "__main__":
    for track in takes:
        print(get(track))
