"""Build the film's graph of local module imports from the published Lean project.

Read data only. No Lean compilation, untrusted code execution or extraction.
Start with NavierStokes.lean, not the Euler development or the project directory.
"""
import argparse
import json
import re
import tarfile
from collections import deque
from functools import lru_cache
from pathlib import Path

revision = "f9e8bc5b38b6e212696e8a30e3e91517af887bbd"
root = "NavierStokes"
archive = Path("working/september/research/ns-lean.tar.gz")
output = Path("src/september/imports.json")


def imports(path):
    """This snapshot uses one unqualified import directive per line."""
    project = {}
    with tarfile.open(path, "r:gz") as source:
        for item in source:
            if not item.isfile() or not item.name.endswith(".lean"):
                continue
            folder, relative = item.name.split("/", 1)
            if folder != "NavierStokesAndEuler-" + revision:
                raise ValueError("The source revision does not match this study")
            module = relative.removesuffix(".lean").replace("/", ".")
            if module != root and not module.startswith(root + "."):
                continue
            text = source.extractfile(item).read().decode("utf-8")
            project[module] = []
            for line in text.splitlines():
                if not re.match(r"^\s*(?:public\s+)?import\b", line):
                    continue
                name = re.fullmatch(r"(?:public )?import ([\w.]+)", line.strip())
                if not name:
                    raise ValueError((module, line))
                dep = name.group(1)
                if dep.startswith(root + "."):
                    project[module].append(dep)
                elif dep.split(".")[0] != "Mathlib":
                    raise ValueError((module, dep))
            if len(set(project[module])) != len(project[module]):
                raise ValueError(f"Duplicate import in {module}")
    return project


def index(project):
    # Shortest path sets the outgoing front. The longest chain of
    # prerequisites sets the return, from leaf modules up to the root.
    hops = {root: 0}
    queue = deque([root])
    while queue:
        m = queue.popleft()
        for child in project[m]:
            if child not in hops:
                queue.append(child)
                hops[child] = hops[m] + 1

    @lru_cache(None)
    def order(module):
        return max((order(a) + 1 for a in project[module]), default=0)

    ids = {m: i for i, m in enumerate(hops)}
    # Omit names at runtime. Keep the precise correspondence for QA.
    rows = [[hops[m], order(m), *[ids[a] for a in project[m]]] for m in ids]
    if len(rows) != 753 or sum(len(r) - 2 for r in rows) != 1986 or rows[0][1] != 66:
        raise ValueError("Unexpected dependency graph")
    return rows, list(ids)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    rows, files = index(imports(archive))
    encoded = "[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]\n"
    if args.check:
        assert output.read_text() == encoded
    else:
        output.write_text(encoded)
        (archive.parent / "module-key.txt").write_text("\n".join(files) + "\n")
    print(len(rows), "modules,", sum(len(r) - 2 for r in rows), "direct imports,", rows[0][1] + 1, "levels")
