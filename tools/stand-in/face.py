# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.65.0"]
# ///
"""Make the typeface that stands in for Gotham in the public copy, out of Montserrat.

  uv run face.py <folder with Montserrat-Black.otf and Montserrat-Bold.otf>

The two files come from fonts/otf in https://github.com/JulietaUla/Montserrat and are
under the SIL Open Font License. The film's lines leave a little less room than
Montserrat takes, so its letters are drawn narrower here. It keeps the characters the
film prints, sets lines at the height the scenes expect and goes by a name of its own.
"""
import sys
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.misc.transform import Transform
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

to = Path(__file__).resolve().parent
SIGNS = "ƒȘșəˆˇ˘˙˚˛˜˝ẀẁẂẃẄẅỲỳ–—‘’‚“”„†‡•…‰‹›⁄€™−"
WANTED = {*range(0x20, 0x7F), *range(0xA0, 0x180), *map(ord, SIGNS)}-{0xAD}
NAME = "Year in Review Stand-in"

for weight, narrow in (("Black", .935), ("Bold", .973)):
    font = TTFont(Path(sys.argv[1])/f"Montserrat-{weight}.otf")
    cut = Subsetter(Options(layout_features=["kern"], notdef_outline=True, desubroutinize=True, hinting=False))
    cut.populate(unicodes=WANTED)
    cut.subset(font)
    lacks = WANTED-font.getBestCmap().keys()
    assert not lacks, lacks

    glyphs, drawn, widths = font.getGlyphSet(), {}, {}
    for glyph in font.getGlyphOrder():
        wide = round(font["hmtx"][glyph][0]*narrow)
        pen = T2CharStringPen(wide, None)
        glyphs[glyph].draw(TransformPen(pen, Transform(narrow, 0, 0, 1, 0, 0)))
        drawn[glyph], widths[glyph] = pen.getCharString(), wide
    full = f"{NAME} {weight}"
    file = full.replace(" ", "")
    new = FontBuilder(font=font)
    new.setupCFF(file, {"FullName": full, "FamilyName": NAME, "Weight": weight}, drawn, {})
    boxes = {g: s.calcBounds(None) or (0, 0, 0, 0) for g, s in drawn.items()}
    new.setupHorizontalMetrics({g: (widths[g], round(boxes[g][0])) for g in drawn})
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for pairs in lookup.SubTable:
            pairs = getattr(pairs, "ExtSubTable", pairs)
            rows = ([p for s in pairs.PairSet for p in s.PairValueRecord] if pairs.Format == 1 else
                    [c for r in pairs.Class1Record for c in r.Class2Record])
            for row in rows:
                for value in (row.Value1, row.Value2):
                    if value and getattr(value, "XAdvance", 0):
                        value.XAdvance = round(value.XAdvance*narrow)

    line, os2 = font["hhea"], font["OS/2"]
    line.ascent, line.descent, line.lineGap = 800, -200, 200
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = 800, -200, 200
    os2.usWinAscent, os2.usWinDescent = 960, 240
    names = font["name"]
    notice = names.getDebugName(0)
    names.names = []
    for i, text in {0: f"{notice}. Narrowed for AATF’s 2026 AI Year in Review.", 1: full, 2: "Regular", 3: file, 4: full, 5: "Version 1.0", 6: file,
                    13: "This Font Software is licensed under the SIL Open Font License, Version 1.1.", 14: "https://openfontlicense.org"}.items():
        names.setName(text, i, 3, 1, 0x409)
    font["head"].created = font["head"].modified = 0
    font.recalcTimestamp = False
    font.save(to/f"{weight}.otf")
    print(weight, (to/f"{weight}.otf").stat().st_size, "bytes")
