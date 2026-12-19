# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.65.0"]
# ///
"""Keep the printed calendar legible on the roll. Run with uv run tools/august-ink.py."""
import json
from pathlib import Path

from fontTools.pens.recordingPen import RecordingPen
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
ink = {}
for weight, letters in (("Bold", "EstimateDayWith Codexyearsweeks"), ("Black", "0123456789")):
    font = TTFont(root / f"public/fonts/Gotham-{weight}.otf")
    assert font["head"].unitsPerEm == 1000
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    for char in sorted(set(letters)):
        glyph = glyphs[cmap[ord(char)]]
        pen = RecordingPen()
        glyph.draw(pen)
        # Keep cubic contours as curves. Only the three labels, two units
        # and ten figures used on the physical prop are needed.
        paths = []
        for operation, points in pen.value:
            assert operation in ("moveTo", "lineTo", "curveTo", "closePath")
            if operation == "closePath":
                continue
            if operation == "moveTo":
                paths.append([])
            paths[-1].append([v for point in points for v in point])
        ink[char] = {"width": glyph.width, "paths": paths}

(root / "art/august/ink.json").write_text(json.dumps(ink, separators=(",", ":"))+"\n")
