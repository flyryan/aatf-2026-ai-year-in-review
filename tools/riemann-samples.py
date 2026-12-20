"""Additional acoustic colours for the Riemann feature.

Run tools/july-samples.py first. These notes are for the offline orchestra.
Only the stereo performance goes into the film. Additional instruments (CC0)
https://github.com/sgossner/VSCO-2-CE
Choir samples derived from VocalSet (Wilkins, Seetharaman, Wahl, Pardo 2018),
CC BY 4.0, https://doi.org/10.5281/zenodo.1442513 — epic-choir by thepok
https://github.com/thepok/epic-choir, https://creativecommons.org/licenses/by/4.0/
The vocal recordings are retuned and sequenced for this performance.
"""
from hashlib import sha256
from subprocess import run
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

spec = spec_from_file_location("samples", Path(__file__).with_name("july-samples.py"))
lib = module_from_spec(spec)
spec.loader.exec_module(lib)
lib.ROOT = Path(__file__).resolve().parents[1] / "working/riemann/samples"
checks = {
    "S": "06943e75d638ccaf630eedff51cf177fe5bbd87b4ce7fe799c4db46b8df48209",
    "A": "a0ab193e78f45a9e8925280bc19b6dfee215b87f968481d14fd3dcbb2d58b7cf",
    "T": "72a8cbe9e7ee8e99a49ad0e771c70b4bcd0b7ac6f23cfd75bf8376c03257a26f",
    "B": "3f78e9b59018dc2ef45bb30d1b57cb68f22768d15e1f1c1a4f93d0b5e4b3002f",
}


def chorus():
    for section, expected in checks.items():
        path = lib.ROOT / (section + ".zip")
        piece = path if path.exists() else path.with_suffix(".part")
        if not path.exists():
            url = f"https://github.com/thepok/epic-choir/releases/download/v1.0/epic-choir-v1.0-{section}.zip"
            run(["curl", "--retry", "3", "-fsSL", url, "-o", str(piece)], check=True)
        digest = sha256()
        with piece.open("rb") as archive:
            while block := archive.read(2**20):
                digest.update(block)
        if digest.hexdigest() != expected:
            raise ValueError("Unexpected choir archive for " + section)
        if path != piece:
            piece.rename(path)
        print(section, "verified", flush=True)


def instruments(path):
    if path.startswith(("Brass/Tenor Trombone/sus/", "Brass/Tuba/sus/", "Woodwinds/Clarinet/susLong/")):
        return "_v2_" in path
    if path.startswith("Woodwinds/Oboe/Vib/"):
        return "_v1_" in path
    return path.startswith(("Keys/Organ/Loud/", "Percussion/gongHit_p.", "Percussion/susCymb1-cresc-Long"))


if __name__ == "__main__":
    lib.acquire(lib.REPO, lib.PIN, lib.ROOT, "vsco.json", instruments)
    chorus()
