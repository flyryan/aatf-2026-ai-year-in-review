# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
"""Make public/overture/arm.webp from the painted parts in art/overture/arm-parts.webp.

  uv run tools/overture-arm.py

The painting holds a straight arm without digits, straight fingers and a thumb. The
film bends them, src/overture/far-arm.ts. Here every part gets the thickness it has in
the film. The ink and the light along its edge keep their own width, and only what is
between them is squeezed or stretched. No model is called.
"""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
Image.MAX_IMAGE_PIXELS = None
Q = 5            # points of the picture for one unit of the desk
INK = .058       # units of the desk for one point of the painting, along the edges
EDGE = 3.2       # so far in from the outline nothing is squeezed, in units

art = np.asarray(Image.open(root / 'art/overture/arm-parts.webp').convert('RGBA')).astype(np.float32) / 255
art = np.dstack([art[..., :3] * art[..., 3:], art[..., 3]])
WIDE = art.shape[1] / 5440   # the coordinates below are those of the original painting

def sample(x, y):
    x, y = x * WIDE - .5, y * WIDE - .5
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    out = np.zeros(x.shape + (4,), np.float32)
    for i in (0, 1):
        for j in (0, 1):
            u, v = np.clip(x0 + i, 0, art.shape[1] - 1), np.clip(y0 + j, 0, art.shape[0] - 1)
            out += art[v, u] * ((1 - np.abs(x - x0 - i)) * (1 - np.abs(y - y0 - j)))[..., None]
    return out

def outline(x0, x1, y0, y1, smooth):
    """The upper and the lower edge of a part, without its tufts."""
    a = art[int(y0 * WIDE):int(y1 * WIDE), int(x0 * WIDE):int(x1 * WIDE), 3] > .5
    top = a.argmax(0) / WIDE + y0
    low = y1 - a[::-1].argmax(0) / WIDE
    n = int(smooth * WIDE) | 1
    def calm(e, worst):
        pad = np.pad(e, n, mode='edge')
        kept = np.array([worst(pad[i:i + 2 * n + 1]) for i in range(len(e))])
        pad = np.pad(kept, n, mode='edge')
        return np.convolve(pad, np.hanning(2 * n + 1) / np.hanning(2 * n + 1).sum(), 'valid')
    middle = lambda q: lambda p: np.percentile(p, q)
    return np.arange(len(top)) / WIDE + x0, calm(top, middle(60)), calm(low, middle(40))

def strip(x, top, low, half, tall):
    """Columns at x of the painting, each with its two edges, `half` units thick to either side."""
    v = (np.arange(-tall * Q, tall * Q) + .5)[:, None] / Q
    x, top, low, half = (np.broadcast_to(a, (v.shape[0], len(x))) for a in (x, top, low, half))
    d = half - np.abs(v)                                    # how far inside, in units
    e = np.minimum(EDGE, half * .6)
    mid = (low - top) / 2
    inner = e / INK + (d - e) / (half - e) * (mid - e / INK)
    p = np.where(d < e, d / INK, inner)
    return sample(x, np.where(v < 0, top + p, low - p))

def fade(a, x0, x1):
    """Runs out softly from x0 to x1, in units from the left."""
    u = np.clip(((np.arange(a.shape[1]) + .5) / Q - x0) / (x1 - x0), 0, 1)
    return a * (1 - u * u * (3 - 2 * u))[None, :, None]

def arm(length, tall):
    x, top, low = outline(560, 4900, 600, 1620, 130)
    # wrist, middle of the forearm, elbow, middle of the upper arm, shoulder
    places, stops, halves = (1880, 2620, 3260, 4060, 4890), (0, 64, 120, 172, 226), (16.6, 22, 27, 28.5, 29.5)
    s = (np.arange(length * Q) + .5) / Q
    at = np.interp(s, stops, places)
    return strip(at, np.interp(at, x, top), np.interp(at, x, low), np.interp(s, stops, halves), tall)

def palm(length, tall):
    x, top, low = outline(560, 4900, 600, 1620, 130)
    s = (np.arange(length * Q) + .5) / Q
    at = np.interp(s, (0, length), (1010, 2090))
    a = strip(at, np.interp(at, x, top), np.interp(at, x, low), np.full(len(s), 16.6), tall)
    a = fade(a, length - 9, length - 1)
    return fade(a[:, ::-1], length - 12, length - 2)[:, ::-1]

def digit(x0, x1, y0, y1, half, length, tall, soft):
    """Its round tip keeps its shape: only what follows is stretched later."""
    x, top, low = outline(x0, x1, y0, y1, 60)
    r = (np.interp(x0 + 260, x, low) - np.interp(x0 + 260, x, top)) / 2
    cap = 1.25
    s = (np.arange(length * Q) + .5) / Q
    at = np.interp(s, (0, cap * half, length), (x0, x0 + cap * r, x1 - 6))
    held = np.maximum(at, x0 + cap * r)
    a = strip(at, np.interp(held, x, top), np.interp(held, x, low), np.full(len(s), half), tall)
    return fade(a, length - soft, length - .5)

def curled(finger):
    """A finger that is folded under: from the second joint on, what was its underside is on top."""
    under = finger[::-1].copy()
    under[..., :3] *= .82
    u = np.clip(((np.arange(finger.shape[1]) + .5) / Q - 24) / 16, 0, 1)
    return under + (finger - under) * (u * u * (3 - 2 * u))[None, :, None]

finger = digit(414, 1500, 2100, 2500, 9.2, 62, 11, 12)
parts = {   # and where each lies on the picture: src/overture/far-arm.ts has the same numbers
    'arm': (0, 0, arm(226, 36)),
    'palm': (0, 366, palm(66, 20)),
    'finger': (336, 366, finger),
    'curled': (336, 482, curled(finger)),
    'thumb': (652, 366, digit(4090, 4930, 2040, 2570, 9.4, 50, 13, 12)),
}
sheet = np.zeros((592, 1130, 4), np.float32)
for name, (x, y, a) in parts.items():
    sheet[y:y + a.shape[0], x:x + a.shape[1]] = a
alpha = sheet[..., 3:]
sheet[..., :3] = np.where(alpha > 1e-3, sheet[..., :3] / np.maximum(alpha, 1e-6), 0)
picture = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('uint8'), 'RGBA')
picture.save(root / 'public/overture/arm.webp', quality=92, alpha_quality=100, method=6)
print(picture.size, (root / 'public/overture/arm.webp').stat().st_size // 1024, 'KB')
