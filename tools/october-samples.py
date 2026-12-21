"""Verify the extra VSCO 2 CE recordings for October and fetch any missing takes.

Reuse the Riemann instrument cache and the July download and integrity checks.
All five additions are CC0. https://github.com/sgossner/VSCO-2-CE
"""
from pathlib import Path
from runpy import run_path


def october(path):
    return path.startswith(("Brass/", "Woodwinds/", "Percussion/susCymb1-cresc-Long"))


if __name__ == "__main__":
    shared = run_path(str(Path(__file__).with_name("riemann-samples.py")))
    lib = shared["lib"]
    lib.acquire(lib.REPO, lib.PIN, lib.ROOT, "vsco.json",
                lambda path: october(path) and shared["instruments"](path))
