"""His two paws above the page, cut into the parts that bend. paws.json says how each part is cut; here they get their pictures,
one sheet for each side, and paws.json learns where on the sheet each part is.
  python art/ending/landing/paws.py OUT [--from DIR]     (needs numpy, opencv, Pillow; arms.py paints the arms, or DIR has them)"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
FILE, GAP, WIDE = HERE + '/paws.json', 8, 3272
INK = np.float32([6, 7, 12, 255])


def polygon(points, w, h, q=4):
    m = Image.new('L', (w * q, h * q), 0)
    ImageDraw.Draw(m).polygon([(x * q, y * q) for x, y in points], fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255


def line(points, w, h, q=4):
    m = Image.new('L', (w * q, h * q), 0)
    d = ImageDraw.Draw(m)
    for (x, y, r), (i, j, s) in zip(points, points[1:]):
        for u in np.linspace(0, 1, 40):
            a, b, c = (x + (i - x) * u) * q, (y + (j - y) * u) * q, (r + (s - r) * u) * q / 2
            d.ellipse([a - c, b - c, a + c, b + c], fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255


def premul(a):
    a = a.astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    return a


def plain(a):
    rgb = np.where(a[..., 3:] > .5, a[..., :3] * 255 / np.maximum(a[..., 3:], 1), 0)
    return np.dstack([rgb, a[..., 3]]).clip(0, 255).round().astype(np.uint8)


def ramp(u):
    u = np.clip(u, 0, 1)
    return (u * u * (3 - 2 * u))[..., None]


def cut(a, p):
    """One part: inside its outline, and running out softly where paws.json says so."""
    x, y, w, h = p['rect']
    b = np.zeros((h, w, 4), np.float32)
    H, W = a.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    b[y0 - y:y1 - y, x0 - x:x1 - x] = a[y0:y1, x0:x1]
    if 'ink' in p:
        b = line([(i - x, j - y, r) for i, j, r in p['ink']], w, h)[..., None] * INK
    b *= polygon([(i - x, j - y) for i, j in p['cut']], w, h)[..., None]
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32) + x, np.arange(h, dtype=np.float32) + y)
    if 'fade' in p:
        b *= ramp((p['fade'][1] - X) / (p['fade'][1] - p['fade'][0]))
    if 'left' in p:
        b *= ramp((X - p['left'][0]) / (p['left'][1] - p['left'][0]))
    if 'soft' in p:
        # from a line inwards, and wider from its one end to the other
        (ax, ay), (bx, by), (r, s) = p['soft']
        long = np.hypot(bx - ax, by - ay)
        u = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / long ** 2, 0, 1)
        b *= ramp(((Y - ay) * (bx - ax) - (X - ax) * (by - ay)) / long / (r + (s - r) * u))
    return b


def beneath(a, parts):
    """The writing hand without its thumb and its index finger: once they move, one sees what lies under them."""
    w, h = 1300, a.shape[0]
    top = plain(a[:, :w])
    t = polygon([q for q in parts['thumb']['cut'] if q[0] < 560] + [(545, 215)], w, h, 1) > .5
    t = cv2.dilate(t.astype(np.uint8), np.ones((9, 9), np.uint8))
    t[:, 540:] = 0
    i = polygon([(190, 150), (262, 150), (262, 300), (246, 318), (190, 330)], w, h, 1) > .5
    rgb, al = top[..., :3].copy(), top[..., 3].copy()
    rgb = cv2.inpaint(rgb, ((t > 0) & (al > 0)).astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA)
    # beside the index finger it is dark, and that runs out softly
    al = np.where(i, np.maximum(al * (i == 0), 255 * ramp((np.arange(w) - 186) / 34)[None, :, 0]), al)
    k = cv2.GaussianBlur(i.astype(np.float32), (0, 0), 3)[..., None]
    rgb = rgb * (1 - k) + np.float32([36, 30, 26]) * k
    out = a.copy()
    out[:, :w] = premul(np.dstack([rgb, al]))
    return out


def drawings(names, folder):
    if folder:
        for n in names:
            yield n, premul(np.asarray(Image.open(folder + '/' + n + '.webp').convert('RGBA')))
        return
    import arms
    for name, a, (x0, y0, x1, y1), _, _ in arms.pictures(names):
        if name in names:
            b = a[y0:y1, x0:x1].copy()
            b[b[..., 3] < 12] = 0
            yield name, cv2.resize(b, (round((x1 - x0) * arms.SMALLER), round((y1 - y0) * arms.SMALLER)), interpolation=cv2.INTER_AREA).clip(0, 255)


if __name__ == '__main__':
    out, folder = sys.argv[1], sys.argv[3] if '--from' in sys.argv else None
    told = json.load(open(FILE))
    os.makedirs(out, exist_ok=True)
    for side in ('left', 'right'):
        mine = {d['file']: d for d in told[side]['drawings'].values() if d['parts'].keys() != {'pencil'}}
        found = {}
        for name, a in drawings(list(mine), folder):
            under = beneath(a, mine[name]['parts']) if 'base' in mine[name]['parts'] else a
            for n, p in mine[name]['parts'].items():
                found[name, n] = p, cut(under if n in ('base', 'ball') else a, p)
        x = y = high = 0
        places = []
        # the largest first, from left to right in rows; the same place each time, wherever the paintings come from
        for _, (p, b) in sorted(found.items(), key=lambda e: (-e[1][1].shape[0], e[0])):
            h, w = b.shape[:2]
            if x + w > WIDE - GAP:
                x, y, high = 0, y + high + GAP, 0
            places.append((p, b, x, y))
            x, high = x + w + GAP, max(high, h)
        sheet = np.zeros((y + high, WIDE, 4), np.float32)
        for p, b, x, y in places:
            sheet[y:y + b.shape[0], x:x + b.shape[1]] = b
            p['in'] = [x, y]
        told[side]['size'] = [sheet.shape[1], sheet.shape[0]]
        file = out + '/paw-' + side + '.webp'
        Image.fromarray(plain(sheet)).save(file, quality=90, method=5, alpha_quality=100)
        print(side, *told[side]['size'], os.path.getsize(file) // 1024, 'KB', flush=True)
    json.dump(told, open(FILE, 'w'), separators=(',', ':'))
