# /// script
# requires-python = ">=3.12"
# dependencies = ["reportlab>=4.4", "fonttools>=4.54", "brotli>=1.1", "pypdf>=5"]
# ///
"""Make a printable outline of the same cut as the private scene guide."""
import base64
from io import BytesIO
import json
from pathlib import Path
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as ReportFont
from reportlab.pdfgen.canvas import Canvas

W, H = letter
INK, GRAY, RED = '#192029', '#505a62', '#a92028'
width = pdfmetrics.stringWidth


def register(name, face, weight=None):
    # ReportLab needs an uncompressed, static face. Give each instance a
    # separate PostScript name so a PDF reader won't alias the three weights.
    font = TTFont(f'public/fonts/{face}.woff2')
    if weight:
        instantiateVariableFont(font, {'wght': weight}, inplace=True)
        for record in font['name'].names:
            if record.nameID == 6:
                record.string = ('WorkSans' + name).encode(record.getEncoding())
    font.flavor = None
    stream = BytesIO()
    font.save(stream)
    stream.seek(0)
    pdfmetrics.registerFont(ReportFont(name, stream))


def clock(ms):
    mins, sec = divmod(ms // 1000, 60)
    fraction = f'.{ms % 1000:03}'.rstrip('0').rstrip('.')
    return f'{mins}:{sec:02}{fraction}'


def image(data):
    return ImageReader(BytesIO(base64.b64decode(data)))


def text(c, words, x, y, face, size, color=INK, right=False):
    c.setFillColor(HexColor(color))
    c.setFont(face, size)
    draw = c.drawRightString if right else c.drawString
    draw(x, H-y, words)


def rule(c, y):
    c.setLineWidth(.55)
    c.setStrokeColor(HexColor('#cfd4d5'))
    c.line(30, H-y, W-30, H-y)


def sparkle(c, x, y):
    # Preserve the last character of the haiku even without an emoji font.
    c.setFillColor(HexColor('#996211'))
    c.addLiteral('/Span << /ActualText <FEFF2728> >> BDC')
    for dx, dy, radius in [(5, 0, 4.7), (1.6, 4, 2.1), (.9, -2.7, 1.85)]:
        c.saveState()
        c.translate(x+dx, H-y+dy)
        c.scale(radius*.77, radius)
        p = c.beginPath()
        p.moveTo(0, 1)
        for a, b in [(1, 1), (1, -1), (-1, -1), (-1, 1)]:
            if a == b:
                p.curveTo(.12*a, .29*b, .29*a, .12*b, a, 0)
            else:
                p.curveTo(.29*a, .12*b, .12*a, .29*b, 0, b)
        c.drawPath(p, fill=1, stroke=0)
        c.restoreState()
    c.addLiteral('EMC')


def scene(c, r, y, pitch):
    rule(c, y)
    h = min(116, pitch-24)
    w = h*16/9
    c.drawImage(image(r['image']), 30, H-y-(pitch+h)/2, w, h)
    x = 30+w+16
    limit = W-30-x
    title_size = min(14.5, limit / width(r['title'], 'Display', 1))
    poem = r.get('poem', [])
    # The quoted poem is printed in full, in the space usually occupied
    # by a description of the shot.
    words = r['detail'].replace('\u2011', '-')
    if poem:
        words = words.split('. ', 1)[0]+'.'
    for size in [11.4, 11.2, 11, 10.8, 10.6, 10.4, 10.2]:
        lines = simpleSplit(words, 'Text', size, limit)
        leading = size*1.28
        block = 33+len(lines)*leading+(6+len(poem)*14 if poem else 0)
        if block <= pitch-12:
            break
    else:
        raise ValueError('Shorten the print description for '+r['id'])
    if title_size < 12 or any(width(line, 'Text', size)>limit for line in lines):
        raise ValueError('Check the print width for '+r['id'])
    base = y+(pitch-block)/2+7
    tag = f"Scene {r['number']:02}    {clock(r['start'])} to {clock(r['end'])}"
    text(c, tag, x, base, 'Mono', 9.4, RED)
    text(c, r['day'], W-30, base, 'Mono', 9.4, GRAY, True)
    text(c, r['title'], x, base+20, 'Display', title_size)
    c.linkURL(r['ref'], (x, H-base-24, x+width(r['title'], 'Display', title_size), H-base-5), thickness=0)
    for n, line in enumerate(lines):
        text(c, line, x, base+38+n*leading, 'Text', size)
    for n, line in enumerate(poem):
        ly = base+38+len(lines)*leading+5+n*14
        verse = line.removesuffix(' ✨')
        text(c, verse, x, ly, 'Times-Roman', 13.3)
        if verse != line:
            sparkle(c, x+width(verse, 'Times-Roman', 13.3)+5, ly-4)


def render(data, dest):
    register('Mono', 'jetbrains')
    for name, weight in [('Text', 450), ('Bold', 705), ('Display', 795)]:
        register(name, 'work', weight)
    pages = []
    for row in data['rows']:
        # The film renders π with its math face. The two bundled print
        # faces are Latin subsets, so spell out the name in reading copy.
        row = {**row, 'title': row['title'].replace('π', 'pi'),
               'detail': row['detail'].replace('π', 'pi')}
        if row.get('section'):
            pages.append([])
        if not pages or len(pages[-1]) == 5:
            raise ValueError('Add a section heading at '+row['id'])
        pages[-1].append(row)
    release = data['title']
    runtime = clock(data['rows'][-1]['end'])
    out = BytesIO()
    c = Canvas(out, pagesize=letter, pageCompression=1)
    c.setTitle(release+' | Scene by scene')
    c.setAuthor('AI Acceleration Task Force')
    c.setSubject(f"{len(data['rows'])} scenes in the {runtime} landscape cut of AATF’s 2026 AI Year in Review")
    c.setKeywords(data['cut'])
    credit = image(data['credit'])
    for n, rows in enumerate(pages, 1):
        heading = rows[0]['section']
        span = clock(rows[0]['start'])+' to '+clock(rows[-1]['end'])
        key = 'section'+str(n)
        c.bookmarkPage(key)
        c.addOutlineEntry(clock(rows[0]['start'])+'   '+heading, key)
        c.drawImage('public/brand/favicon.png', 30, H-44, 24, 24, mask='auto')
        text(c, 'AATF’s 2026 AI Year in Review', 61, 36, 'Bold', 11.1)
        text(c, release, W-30, 36, 'Bold', 11.1, RED, True)
        rule(c, 53)
        if width(heading, 'Display', 20.5) + width(span, 'Mono', 10.5) > W-80:
            raise ValueError('Shorten '+heading)
        text(c, heading, 30, 82, 'Display', 20.5)
        text(c, span, W-30, 81, 'Mono', 10.5, GRAY, True)
        pitch = 648/len(rows)
        for k, row in enumerate(rows):
            scene(c, row, 96+k*pitch, pitch)
        c.setFillColor(HexColor(INK))
        c.rect(0, 0, W, 46, stroke=0, fill=1)
        c.drawImage(credit, 30, 21, 62, 62*190/935, mask='auto')
        text(c, release.split()[0]+'   /   '+runtime, 111, 768, 'Bold', 9.4, '#ffffff')
        text(c, 'Select a scene title to open its source.', 219, 768, 'Text', 9.4, '#ecede9')
        text(c, f'{n} / {len(pages)}', W-30, 768, 'Mono', 9.4, '#ffffff', True)
        c.showPage()
    c.save()

    # Verify titles, navigation and quotations before replacing an earlier copy.
    doc = PdfReader(out)
    assert len(doc.pages) == len(pages)
    for page, rows in zip(doc.pages, pages):
        body = page.extract_text()
        assert [link.get_object()['/A']['/URI'] for link in page['/Annots']] == [r['ref'] for r in rows]
        for r in rows:
            assert r['title'] in body and clock(r['start'])+' to '+clock(r['end']) in body
            assert all(verse.removesuffix(' ✨') in body for verse in r.get('poem', []))
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix('.pdf.tmp')
    tmp.write_bytes(out.getvalue())
    tmp.replace(dest)
    print(dest, '·', len(pages), 'pages')


if __name__ == '__main__':
    render(json.load(sys.stdin), Path(sys.argv[1]))
