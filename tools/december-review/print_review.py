# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools[woff]>=4.50", "reportlab>=4.2", "Pillow>=10"]
# ///
"""Run uv run tools/december-review/print_review.py to build the phone PDF."""

from io import BytesIO

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as PDFfont
from reportlab.pdfgen.canvas import Canvas

from build import OUTPUT, ROOT, read_cut

WIDTH, HEIGHT, PAD = 430, 760, 24
LIVE = WIDTH - 2 * PAD
INK, MUTED, TEAL = "#0D273D", "#385366", "#096660"
PAPER, GOLD, LINE = "#FFFCF5", "#FFD17B", "#CED9D5"
TARGET = OUTPUT / "pdf/AATF-December-2026-Story-Choices.pdf"
# One-line descriptions for the linked running order.
SHORT = {
    "memory": "The robot and the drawer", "orbit": "72 GPUs designed for orbit",
    "choir": "The Lost Voice Choir", "hearing": "Jensen Huang in the Senate",
    "clay": "Who understands the proofs?", "grids": "ARC-AGI-2 jumps from 24% to 91%",
    "edit": "One scarf changes color", "planet": "A possible dwarf planet",
    "waymo": "Waymo’s injury claims", "astra": "Astra sees and hears",
    "scanner": "A historian’s microfilm scanner", "constants": "Can e + π equal a fraction?",
    "jalapeno": "Jalapeño meets Vera Rubin", "lyria": "Lyria 4 swaps the instrument",
    "agents": "43,000 agents at Anthropic", "espresso": "A robot adjusts the grind",
    "grants": "Up to $100 million for experiments", "oversight": "What did Codex do?",
    "resignation": "Neel Nanda leaves DeepMind", "bsd": "A third Millennium problem",
    "wedding": "A virtual wedding delays chip work", "claude": "Claude turns words into 3D",
    "wait": "Anthropic’s 14-day wait", "voyager": "Voyager, GPT-Ada and faster Astra"
}


def load_fonts():
    for name, weight in (("Body", 460), ("Bold", 680), ("Display", 770), ("Mono", 0)):
        source = "work.woff2" if weight else "jetbrains.woff2"
        # Preserve the source timestamp so the same cut produces the same PDF.
        font = TTFont(ROOT / "public/fonts" / source, recalcTimestamp=False)
        if weight:
            instantiateVariableFont(font, {"wght": weight}, inplace=True)
            # ReportLab deduplicates faces by PostScript name, even for different weights.
            for record in font["name"].names:
                if record.nameID == 6:
                    record.string = f"AATF-WorkSans-{weight}".encode(record.getEncoding())
        font.flavor = None
        stream = BytesIO()
        font.save(stream)
        stream.seek(0)
        pdfmetrics.registerFont(PDFfont(name, stream))


def stamp(t):
    return f"{t//600}:{(t%600)//10:02d}" + (f".{t%10}" if t%10 else "")


def runs(text, font):
    # The site's Latin fonts omit Greek. Use the PDF Symbol typeface only for pi.
    for index, word in enumerate(text.replace("–", "-").replace("—", "-").split("π")):
        if index:
            yield "π", "Symbol"
        if word:
            yield word, font


def measure(text, font, size):
    return sum(pdfmetrics.stringWidth(s, f, size) for s, f in runs(text, font))


def wrap(text, font, size, maxwidth=LIVE):
    result = []
    line = ""
    for word in text.split():
        test = (line + " " + word).strip()
        if line and measure(test, font, size) > maxwidth:
            result.append(line)
            line = word
        else:
            line = test
    if line:
        result.append(line)
    return result


def label(text, x, y, font="Body", size=12, color=INK, right=False):
    if right:
        x -= measure(text, font, size)
    c.setFillColor(HexColor(color))
    for part, face in runs(text, font):
        c.setFont(face, size)
        c.drawString(x, HEIGHT - y, part)
        x += pdfmetrics.stringWidth(part, face, size)
    if x > WIDTH - PAD + 1:
        raise ValueError(f"Overflow at {text}")
    return x


def para(text, y, size, leading, font="Body", color=MUTED, width=LIVE):
    for line in wrap(text, font, size, width):
        label(line, PAD, y, font, size, color)
        y += leading
    return y


def rect(x, y, width, height, color):
    c.setFillColor(HexColor(color))
    c.rect(x, HEIGHT - y - height, width, height, stroke=0, fill=1)


def jump(target, x, y, w, h):
    c.linkRect("", target, (x, HEIGHT - y - h, x + w, HEIGHT - y), thickness=0)


def begin(n, title, sub):
    rect(0, 0, WIDTH, HEIGHT, PAPER)
    c.bookmarkPage(f"p{n}")
    c.addOutlineEntry(title, f"p{n}")
    if n == 1:
        return
    rect(0, 0, WIDTH, 79, INK)
    label(sub, PAD, 26, "Mono", 10.5, GOLD)
    label(title, PAD, 58, "Display", 24, PAPER)


def end(n):
    rect(PAD, 715, LIVE, .8, LINE)
    for left, title, dest in ((PAD, "Overview", 1), (105, "Play order", 2), (202, "Alternates", 9)):
        label(title, left, 740, "Bold", 11.4, TEAL)
        jump(f"p{dest}", left - 4, 722, 78, 25)
    label(f"{n:02d} / 12", WIDTH-PAD, 740, "Mono", 11, MUTED, True)
    c.showPage()


def cover():
    begin(1, "December 2026", "")
    image = ImageReader(str(ROOT / "art/studies/december-city-study.webp"))
    c.drawImage(image, 0, HEIGHT - WIDTH * 9 / 16, WIDTH, WIDTH * 9 / 16)
    rect(0, 241, WIDTH, 134, INK)
    label("AATF    /    AI YEAR IN REVIEW    /    2026", PAD, 270, "Mono", 10.4, GOLD)
    label("December", PAD, 322, "Display", 48, PAPER)
    label("Story choices through December 21", PAD, 352, "Bold", 16, PAPER)
    for x, big, small in ((PAD,"24","stories"), (152,"2:16","proposed cut"), (294,"0:44","still open")):
        label(big, x, 420, "Display", 30)
        label(small, x, 440, "Mono", 11, MUTED)
    rect(PAD, 459, LIVE, 5, LINE)
    rect(PAD, 459, LIVE * 136 / 180, 5, TEAL)
    label("Keep #01 through #24", PAD, 501, "Bold", 21)
    para("Pick up November’s last movement at the lab bench. Keep the score at 150 beats a minute. By December 21, one AI has helped another do more work in the same time.", 525, 13.3, 17)
    label("Room for seven to nine more", PAD, 604, "Bold", 19)
    para("Use the remaining 44 seconds for late news. The closing gets its own scene, with its content and timing still open.", 626, 13.3, 17)
    para("Tap a title in Play order to jump to a shot. Use the story numbers to send changes. Underlined names open sources.", 681, 11.5, 14, color=TEAL)
    end(1)


def index(chosen):
    begin(2, "Play order", "24 PICKS    /    25 SHOTS    /    2:16")
    for i, s in enumerate(chosen):
        y = 108 + i * 24
        if i in (5, 14):
            rect(PAD, y-16, LIVE, 1.1, TEAL)
        dest = f"p{3+i//4}"
        label(stamp(s["start"]), PAD, y, "Mono", 10.4, MUTED)
        label(s["id"], PAD + 56, y, "Mono", 11.2, TEAL)
        label(SHORT[s["key"]], PAD + 92, y, "Bold", 12.8)
        label(f'{3+i//4:02d}', WIDTH-PAD, y, "Mono", 10, MUTED, True)
        jump(dest, PAD, y-15, LIVE, 22)
    rect(PAD, 674, LIVE, .7, LINE)
    label("2:16", PAD, 697, "Mono", 11, TEAL)
    label("Open for the rest of December", PAD + 92, 697, "Bold", 12.8, TEAL)
    end(2)


def source(s, y):
    name, url = next(iter(s["sources"].items()))
    w = measure(name, "Bold", 10.6)
    x = WIDTH - PAD - w
    label(name, x, y, "Bold", 10.6, TEAL)
    rect(x, y + 1.8, w, .55, TEAL)
    c.linkURL(url, (x-2, HEIGHT-y-6, x+w+2, HEIGHT-y+12), relative=0, thickness=0)
    return x


def blocks(s, selected):
    if selected:
        return [(sh["line"], sh["move"]) for sh in s["shots"]]
    return [(s["title"], s["why"])]


def heights(group, selected, sizes):
    title, body = sizes
    result = []
    for s in group:
        size = 24
        for t, b in blocks(s, selected):
            size += len(wrap(t, "Bold", title)) * title * 1.12 + 4
            size += len(wrap(b, "Body", body)) * body * 1.23 + 9
        result.append(size)
    return result


def section(n, group, selected):
    first, last = group[0], group[-1]
    if selected:
        start, stop = stamp(first["start"]), stamp(last["start"] + last["duration"])
        heading = f'December {int(first["date"][-2:])}-{int(last["date"][-2:])}'
        begin(n, heading, f"PROPOSED ORDER     /     {start} - {stop}")
    else:
        begin(n, f'Alternates {first["id"]} to {last["id"]}', "BELOW THE CUTOFF    /    TIME IF ADDED")
    sizes = (16.2, 12.7) if selected else (13.5, 11.6)
    while sum(heights(group, selected, sizes)) > 618:
        sizes = (sizes[0] - .18, sizes[1] - .13)
    title, body = sizes
    if body < 10:
        raise ValueError(f"Too dense on page {n}")
    boxes = heights(group, selected, sizes)
    gap = (618 - sum(boxes))/len(boxes)
    top = 88
    for i, (s, box) in enumerate(zip(group, boxes)):
        if i:
            rect(PAD, top, LIVE, .7, LINE)
        y = top + 14 + gap * .40
        label(s["id"], PAD, y, "Mono", 12, TEAL)
        date = 'DEC ' + str(int(s["date"][-2:]))
        meta = date + '   /   ' + (stamp(s["start"]) + '  +  ' if selected else '') + f'{s["duration"]/10:g}s'
        right = label(meta, PAD+38, y, "Mono", 10.2, MUTED)
        if right + 6 > source(s, y):
            raise ValueError(f'Link overlaps date on {s["id"]}')
        y += title + 5
        for a, b in blocks(s, selected):
            y = para(a, y, title, title*1.12, "Bold", INK)
            y = para(b, y + body - title + 4, body, body*1.23)
            y += title - body + 9
        top += box + gap
        if y - title - 9 > top:
            raise ValueError(f'Content overlaps next story on {s["id"]}')
    print(f'Page {n:02}   title {title:.1f}   body {body:.1f}')
    end(n)


def main():
    global c
    stories = read_cut()
    chosen = sorted([s for s in stories if s["chosen"]], key=lambda s:s["start"])
    spare = [s for s in stories if not s["chosen"]]
    if len(chosen) != 24 or len(spare) != 24 or sum(s["duration"] for s in chosen) != 1360:
        raise ValueError("The cover and index need updating for the new selection.")
    load_fonts()
    TARGET.parent.mkdir(exist_ok=True, parents=True)
    c = Canvas(str(TARGET), pagesize=(WIDTH, HEIGHT), pageCompression=1, invariant=1)
    c.setTitle("December 2026 | Story choices")
    c.setAuthor("AATF")
    cover()
    index(chosen)
    for i in range(6):
        section(i+3, chosen[i*4:i*4+4], True)
    for i in range(4):
        section(i+9, spare[i*6:i*6+6], False)
    c.save()
    print(TARGET)


if __name__ == "__main__":
    main()
