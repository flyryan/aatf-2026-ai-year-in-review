"""Fetch the one violin that plays the red line.

    python3 tools/ending/audio/violin.py            fetch what is missing, then check
    python3 tools/ending/audio/violin.py --check    only check, no network

Source: Versilian Studios Chamber Orchestra 2, Community Edition, CC0,
https://github.com/sgossner/VSCO-2-CE at the commit of the other instruments.
Only "Strings/Solo Violin/Arco Vib": 30 files, 74 MB. They go to a folder of
their own. Every file must match its git object in the saved tree of that commit.
"""
from hashlib import sha1
import json
from pathlib import Path
from subprocess import run
import sys
from urllib.parse import quote
import wave

root = Path(__file__).resolve().parents[3]
PIN = "440300901dfe9275fd84e0b7763af1f8443ae62e"
FOLDER = "Strings/Solo Violin/Arco Vib/"
library = root/"working/july/orchestra"
target = library/"solo-violin"
SOURCE = f"https://raw.githubusercontent.com/sgossner/VSCO-2-CE/{PIN}/"


def rows():
    tree = json.loads((library/"vsco-tree.json").read_text())
    assert tree["sha"] == PIN and not tree["truncated"]
    found = [r for r in tree["tree"] if r["type"] == "blob" and r["path"].startswith(FOLDER)]
    assert len(found) == 30 and sum(r["size"] for r in found) == 74355212, found
    return found


def right(path, row):
    if not path.is_file() or path.stat().st_size != row["size"]:
        return False
    data = path.read_bytes()
    return sha1(b"blob %d\0" % len(data)+data).hexdigest() == row["sha"] and data[:4] == b"RIFF"


def fetch(row):
    path = target/Path(row["path"]).name
    if right(path, row):
        return
    part = path.with_suffix(".part")
    run(["curl", "--retry", "2", "-fsS", "--max-filesize", str(row["size"]), SOURCE+quote(row["path"]), "-o", str(part)], check=True)
    if not right(part, row):
        part.unlink()
        raise ValueError("This is not the pinned recording: "+row["path"])
    part.rename(path)


def main():
    todo = rows()
    if "--check" not in sys.argv:
        target.mkdir(exist_ok=True)
        for row in todo:
            fetch(row)
    for row in todo:
        path = target/Path(row["path"]).name
        assert right(path, row), path
        with wave.open(str(path)) as w:
            seconds = w.getnframes()/w.getframerate()
            assert w.getnchannels() in (1, 2) and seconds > 2, path
            print(f"{path.name:28s} {w.getnchannels()} ch {w.getframerate()} Hz {8*w.getsampwidth()} bit {seconds:5.1f} s")
    print(len(todo), "recordings match the pinned commit")


if __name__ == "__main__":
    main()
