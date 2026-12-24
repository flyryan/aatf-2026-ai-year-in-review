# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
"""Make public/overture/arm.webp from the painted cels in art/overture/arm-*.webp.

  uv run tools/overture-arm.py

The arm is straightened along its middle line, so the film can bend it again in
any pose. The three paws keep their shape. All four pieces share one scale, and
each paw ends in a short soft piece of the same forearm. No model is called.
"""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
names = ('rest', 'half', 'point')
W, H = 1264, 848
k = W / 1000

def load(name):
    im = Image.open(root / f'art/overture/arm-{name}.webp').convert('RGBA')
    im = np.asarray(im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)).astype(float) / 255
    im[..., :3] *= im[..., 3:]
    return im

def sample(im, x, y):
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    out = np.zeros(x.shape + (4,))
    for i in (0, 1):
        for j in (0, 1):
            u, v = x0 + i, y0 + j
            inside = (u >= 0) & (v >= 0) & (u < im.shape[1]) & (v < im.shape[0])
            weight = (1 - np.abs(x - u)) * (1 - np.abs(y - v)) * inside
            out += im[np.clip(v, 0, im.shape[0] - 1), np.clip(u, 0, im.shape[1] - 1)] * weight[..., None]
    return out

# The middle of the arm from the wrist to the shoulder, on a picture 1000 wide.
line = np.array([(352, 293), (405, 338), (470, 392), (540, 444), (607, 484), (662, 494), (722, 470), (790, 421), (886, 350)], float) * k
def smooth(points, n=4000):
    """A smooth curve through the points, and the length along it."""
    p = np.vstack([2 * points[0] - points[1], points, 2 * points[-1] - points[-2]])
    out = []
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, n // len(points), endpoint=False)[:, None]
        a, b, c, d = p[i - 1:i + 3]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack(out + [points[-1:]])
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    return q, s
path, along = smooth(line)
length = along[-1]
wrist = along[np.argmin(np.hypot(*(path - line[1]).T))]
half = round(118 * k)
def at(u):
    p = np.c_[np.interp(u, along, path[:, 0]), np.interp(u, along, path[:, 1])]
    a = np.c_[np.interp(u - 14, along, path[:, 0]), np.interp(u - 14, along, path[:, 1])]
    b = np.c_[np.interp(u + 14, along, path[:, 0]), np.interp(u + 14, along, path[:, 1])]
    d = b - a
    return p, d / np.hypot(*d.T)[:, None]

pictures = {name: load(name) for name in names}
# The strip runs from left to right as from the wrist to the shoulder. It begins
# a little inside the paw.
start = wrist - 8 * k
columns = np.arange(int(length - start))
p, d = at(start + columns)
v = np.arange(-half, half)[:, None]
arm = pictures['point']
ribbon = sample(arm, p[:, 0] - v * d[:, 1], p[:, 1] + v * d[:, 0])

# Paws: turned so that the forearm leaves to the right on a level line, with the
# wrist at one fixed place.
size, foot = round(462 * k), (round(396 * k), round(215 * k))
origin, direction = at(np.array([wrist]))
origin, (cs, sn) = origin[0], direction[0]
yy, xx = np.mgrid[0:size, 0:size].astype(float)
xx -= foot[0]; yy -= foot[1]
paws = []
for key in names:
    cel = sample(pictures[key], origin[0] + xx * cs - yy * sn, origin[1] + xx * sn + yy * cs)
    cel *= np.clip((26 * k - xx) / (22 * k), 0, 1)[..., None]
    paws.append(cel)

gap = 6
width = max(ribbon.shape[1], 3 * size + 2 * gap)
sheet = np.zeros((2 * half + gap + size, width, 4))
sheet[:2 * half, :ribbon.shape[1]] = ribbon
for i, cel in enumerate(paws):
    sheet[2 * half + gap:, i * (size + gap):i * (size + gap) + size] = cel
alpha = sheet[..., 3:]
sheet[..., :3] = np.where(alpha > 0, sheet[..., :3] / np.maximum(alpha, 1e-6), 0)
picture = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('uint8'), 'RGBA')
picture.save(root / 'public/overture/arm.webp', quality=92, alpha_quality=100, method=6)
print(picture.size, 'ribbon', ribbon.shape[1], 'half', half, 'overlap', round(8 * k, 1), 'paw', size, 'foot', foot, 'gap', gap,
      'length', round(length - wrist, 1), 'elbow', round(along[np.argmin(np.hypot(*(path - line[5]).T))] - wrist, 1),
      'angle', round(float(np.degrees(np.arctan2(sn, cs))), 1))
