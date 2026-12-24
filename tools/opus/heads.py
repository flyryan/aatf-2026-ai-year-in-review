# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Takes Skunky's head off his shoulders, for the tree that grows past it.

Four drawings, one body: he looks down at a seedling (low), straight ahead
(level) and up in awe. This cuts the three heads out, opens their eyes for
irises on a layer of their own, and packs all of it next to a body without a
head. Prints where each piece is and where it goes, for src/opus/bust.ts.
Everything is in the pixels of the 1500 px drawings.

  uv run tools/opus/heads.py [--look FILE]
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

root = Path(__file__).resolve().parents[2]
size = 1500


def read(name):
    im = Image.open(root / f'working/masters/{name}.png').convert('RGBA').resize((size, size), Image.LANCZOS)
    return np.asarray(im).astype(np.float32)


low, level, awe = read('opus-tree-low-a'), read('opus-tree-level-a'), read('opus-awe-a')
low0, level0 = read('opus-tree-low-blank'), read('opus-tree-level-blank')
# With his chin down, the scarf draws the last bit of his jaw. The head on its
# own needs a line there, running out like the others.
def stroke(im, line):
    a = np.zeros((size, size), np.float32)
    X, Y = np.meshgrid(np.arange(size), np.arange(size))
    for (x0, y0, r0), (x1, y1, r1) in zip(line, line[1:]):
        k = np.clip(((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
        a = np.maximum(a, np.clip(r0 + (r1 - r0) * k + .5 - np.hypot(X - x0 - k * (x1 - x0), Y - y0 - k * (y1 - y0)), 0, 1))
    im[..., :3] += (np.array([24, 20, 22]) - im[..., :3]) * a[..., None]


jaw = [(700, 854, 4.6), (662, 866.5, 3), (640, 873, .3)]
stroke(low, jaw)
stroke(low0, jaw)
low1, level1 = read('opus-tree-low-blink'), read('opus-tree-level-blink')


def area(points, soft=0.0):
    im = Image.new('L', (size * 2, size * 2))
    ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in points], fill=255)
    a = np.asarray(im.resize((size, size), Image.BOX)).astype(np.float32) / 255
    return nd.gaussian_filter(a, soft) if soft else a


# The outer side of the ink, from the ear over the cheek to the chin. Between
# the two ends of the jaw line his throat runs on into the scarf, and there the
# cut is soft instead.
high = [(100, 0), (1100, 0), (1100, 440), (1010, 460), (933, 474), (938, 500), (941, 530), (946, 565), (954, 580), (967, 600), (981, 625),
        (989, 645), (991, 659), (978, 652), (962, 646), (968, 662), (973, 690), (971, 715), (963, 736), (954, 749), (947, 741), (942, 720), (938, 736),
        (930, 753), (916, 769), (901, 781), (888, 788), (883, 783), (858, 798), (840, 806), (800, 818), (760, 826), (720, 833), (690, 840), (672, 846), (656, 846)]
high_end = [(500, 836), (470, 826), (440, 815), (400, 801), (340, 768), (300, 740), (100, 640)]
deep = [(100, 0), (1100, 0), (1100, 300), (960, 440), (881, 450), (894, 480), (904, 510), (914, 535), (931, 553), (946, 571), (954, 580), (967, 597),
        (976, 619), (961, 614), (950, 611), (957, 620), (964, 640), (968, 665), (966, 690), (956, 712), (949, 701), (942, 692), (939, 716), (926, 739),
        (911, 757), (897, 762), (893, 758), (883, 768), (870, 781), (850, 798), (830, 811), (800, 821), (760, 836), (720, 852), (690, 862), (655, 874), (604, 887)]
deep_end = [(527, 881), (500, 881), (480, 879), (440, 865), (400, 851), (360, 837), (320, 816), (260, 780), (100, 700)]


def head(drawing, right, left, drop=0):
    hard = area(right + left, .6)
    # The soft stretch, and only there.
    (x1, y1), (x0, y0) = right[-1], left[0]
    X, Y = np.meshgrid(np.arange(size), np.arange(size))
    line = y0 + (y1 - y0) * (X - x0) / (x1 - x0)
    fade = np.clip((line - drop - Y) / 20, 0, 1)
    fade = fade * fade * (3 - 2 * fade)
    inside = np.clip(np.minimum(X - x0, x1 - 14 - X) / 24, 0, 1)
    out = drawing.copy()
    out[..., 3] *= hard * (1 - inside * (1 - fade))
    # Not the stray dots around him.
    lump = nd.label(out[..., 3] > 8)[0]
    out[..., 3] *= nd.binary_dilation(lump == lump[500, 600], iterations=2)
    return out


def eyes(blank, seeds):
    # The white between the lids: as far as the ink around it.
    bright = blank[..., :3].min(-1) > 176
    ink = blank[..., :3].max(-1) < 150
    seen = nd.label(bright & ~nd.binary_dilation(ink, iterations=1))[0]
    mask = np.zeros((size, size), bool)
    for x, y in seeds:
        one = seen == seen[y, x]
        assert 4000 < one.sum() < 40000, (x, y, one.sum())
        mask |= nd.binary_fill_holes(one)
    return np.clip(nd.gaussian_filter(nd.binary_dilation(mask, iterations=2).astype(np.float32), 1.1) * 1.15 - .05, 0, 1)


def lids(blank, drawing, shut):
    change = np.abs(drawing[..., :3] - shut[..., :3]).sum(-1) > 70
    change &= (drawing[..., 3] > 250) & (shut[..., 3] > 250)
    change[int(size * .52):] = False
    change = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(change, iterations=2), iterations=6))
    soft = np.clip(nd.gaussian_filter(nd.gaussian_filter(change.astype(np.float32), 9) * 9, 4), 0, 1)
    out = shut.copy()
    out[..., 3] = np.minimum(out[..., 3], soft * 255)
    return out


def iris(drawing, blank, seed, reach):
    change = np.abs(drawing[..., :3] - blank[..., :3]).sum(-1) > 110
    X, Y = np.meshgrid(np.arange(size), np.arange(size))
    x, y = seed
    change &= ((X - x) / reach[0]) ** 2 + ((Y - y) / reach[1]) ** 2 < 1
    parts, n = nd.label(nd.binary_closing(change, iterations=3))
    one = nd.binary_fill_holes(parts == parts[y, x])
    out = drawing.copy()
    out[..., 3] = 255 * np.clip(nd.gaussian_filter(one.astype(np.float32), .9) * 1.2 - .1, 0, 1)
    ys, xs = np.where(one)
    return out, (float((xs.min() + xs.max()) / 2), float((ys.min() + ys.max()) / 2)), (int(np.ptp(xs)), int(np.ptp(ys)))


h_low, h_level, h_awe = head(low0, deep, deep_end, 8), head(level0, high, high_end), head(awe, high, high_end)
sockets = {'low': [(375, 580), (640, 570)], 'level': [(420, 470), (685, 500)]}
open_low, open_level = eyes(low0, sockets['low']), eyes(level0, sockets['level'])
h_low[..., 3] *= 1 - open_low
h_level[..., 3] *= 1 - open_level

# The body: what nobody's head covers, and behind the heads the nearest thing
# that is known, so that no hole opens when they turn.
def solid(h):
    return nd.binary_dilation(h[..., 3] > 4, iterations=3)


full_high = head(awe, high, high_end)
full_low = head(low, deep, deep_end, 8)
body = awe.copy()
hidden = solid(full_high)
free = hidden & ~solid(full_low)
body[free] = low[free]
hidden &= ~free
# His throat stays as it is painted, up to where the jaw is soft.
hidden[820:, 516:640] = False
hidden[806:846, 628:668] = True
behind = area([(425, 806), (440, 795), (470, 760), (850, 740), (935, 600), (946, 566), (1010, 600), (1000, 800), (830, 830), (560, 890), (400, 850)]) > .5
fill = hidden & behind
known = ~hidden & (body[..., 3] > 250)
# Behind the jaw it is throat, until the shade at the back of his neck.
dark = body[..., :3].max(-1) < 120
known[800:872, 560:676] &= ~dark[800:872, 560:676]
near = nd.distance_transform_edt(~known, return_distances=False, return_indices=True)
smooth = np.stack([nd.gaussian_filter(body[near[0], near[1], k], 3) for k in range(4)], -1)
body[fill] = smooth[fill]
body[hidden & ~fill] = 0


pieces, places = [], {}


def box(im, pad=3):
    ys, xs = np.where(im[..., 3] > 3)
    return max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad), min(size, int(xs.max()) + pad), min(size, int(ys.max()) + pad)


def add(name, im, b=None):
    x0, y0, x1, y1 = b or box(im)
    pieces.append((name, im[y0:y1, x0:x1], (x0, y0)))


add('body', body)
add('low', h_low)
add('level', h_level)
add('awe', h_awe)


def around(mask, pad=8):
    ys, xs = np.where(mask > .02)
    return int(xs.min()) - pad, int(ys.min()) - pad, int(xs.max()) + pad, int(ys.max()) + pad


def white(blank, mask):
    out = blank.copy()
    out[..., 3] = 255 * np.clip(nd.gaussian_filter(nd.binary_dilation(mask > .02, iterations=3).astype(np.float32), .8), 0, 1)
    return out


add('low white', white(low0, open_low), around(open_low))
add('level white', white(level0, open_level), around(open_level))
add('low lids', lids(low0, low, low1))
add('level lids', lids(level0, level, level1))
centres = {}
for name, seed in (('far iris', (428, 480)), ('near iris', (662, 505))):
    im, c, wh = iris(level, level0, seed, (75, 90))
    add(name, im)
    centres[name] = [round(v, 1) for v in c] + list(wh)
for name, seed in (('low far', (387, 612)), ('low near', (612, 610))):
    _, c, wh = iris(low, low0, seed, (75, 90))
    centres[name] = [round(v, 1) for v in c] + list(wh)

# Two sheets: the body alone, everything else side by side on shelves.
sheets = {'tree-body': [pieces[0]], 'tree-heads': sorted(pieces[1:], key=lambda p: -p[1].shape[0])}
for sheet, list_ in sheets.items():
    wide = 1600
    if sheet == 'tree-body':
        wide = list_[0][1].shape[1]
    x = y = row = 0
    spots = []
    for name, im, at in list_:
        h, w = im.shape[:2]
        if x + w > wide:
            x, y, row = 0, y + row + 6, 0
        spots.append((x, y))
        places[name] = [x, y, w, h, *at]
        x += w + 6
        row = max(row, h)
    out = np.zeros((y + row, wide, 4), np.float32)
    for (name, im, at), (x, y) in zip(list_, spots):
        out[y:y + im.shape[0], x:x + im.shape[1]] = im
    Image.fromarray(np.clip(out + .5, 0, 255).astype(np.uint8), 'RGBA').save(root / f'public/opus/{sheet}.webp', quality=90, alpha_quality=95, method=6)
    print(sheet, out.shape[1], out.shape[0], round((root / f'public/opus/{sheet}.webp').stat().st_size / 1024), 'KB')
print(json.dumps(places))
print(json.dumps(centres))
if '--look' in sys.argv:
    from math import cos, sin, radians
    def over(a, b):
        k = b[..., 3:] / 255
        return np.concatenate([a[..., :3] * (1 - k) + b[..., :3] * k, np.maximum(a[..., 3:], b[..., 3:])], -1)
    def turned(im, deg, pivot=(820, 695)):
        r = radians(deg); c, s = cos(r), sin(r); px, py = pivot
        pre = im.copy(); pre[..., :3] *= pre[..., 3:] / 255
        M = np.array([[c, -s], [s, c]])  # output (y,x) to input
        off = np.array([py, px]) - M @ np.array([py, px])
        o = np.stack([nd.affine_transform(pre[..., k], M, off, order=1) for k in range(4)], -1)
        o[..., :3] = np.where(o[..., 3:] > 0, o[..., :3] * 255 / np.maximum(o[..., 3:], 1), 0)
        return o
    ground = np.zeros((size, size, 4), np.float32) + np.array([40, 80, 110, 255])
    cells = [over(ground, body)]
    for im, deg in ((full_low, -2), (full_low, 0), (full_low, 7.3), (head(level, high, high_end), -7.3), (head(level, high, high_end), 0), (full_high, 2.5), (full_high, 0)):
        cells.append(over(over(ground, body), turned(im, deg)))
    rows = [np.hstack([c[60:1000, 180:1120] for c in cells[i:i + 4]]) for i in (0, 4)]
    Image.fromarray(np.vstack(rows)[..., :3].clip(0, 255).astype(np.uint8)).resize((2400, 1200)).save(sys.argv[sys.argv.index('--look') + 1], quality=90)
    Image.fromarray(np.vstack([np.hstack([c[740:930, 330:930] for c in cells[i:i + 3]]) for i in (1, 4)])[..., :3].clip(0, 255).astype(np.uint8)).save(sys.argv[sys.argv.index('--look') + 1].replace('.', '-neck.'), quality=92)
