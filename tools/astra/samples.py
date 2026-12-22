"""Additional colours for City. Use the film's pinned VSCO 2 CE library."""
from pathlib import Path
from runpy import run_path


def requested(path):
    if path.startswith("Strings/Cello Section/pizzT/"):
        return "_v1_" in path
    if path.startswith(("Strings/Violin Section/Trem/", "Woodwinds/Bassoon/sus/")):
        return "_v1" in path
    return False


if __name__ == "__main__":
    film = Path(__file__).resolve().parents[2]
    vsco = run_path(str(film / "tools/july-samples.py"))
    vsco["acquire"](vsco["REPO"], vsco["PIN"], film / "working/december/astra/players",
                    "vsco-tree.json", requested)
