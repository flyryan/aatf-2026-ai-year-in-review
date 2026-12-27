#!/usr/bin/env python3
"""July's waterfront after the sun: public/ending/music/skyline.webp.

White is where the painting is sky, down to row 226. Below that, green is where it is water, up
to the quays and the piers. In the water, red is how much sky lies in it and not a house, and blue
the light of the windows and lamps. Each is mirrored at the waterline it stands on.

  python3 art/ending/music/skyline.py            write it
  python3 art/ending/music/skyline.py --check    compare it with the one that is there

Needs numpy and Pillow. In `music` the sun sets behind the painted city. The sky keeps
its light, the houses go dark, and the sun disappears behind them. The river does the same.
"""
from collections import deque
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[3]
painting = Image.open(root/'public/july/waterfront.webp').convert('RGB')
target = root/'public/ending/music/skyline.webp'
gray = lambda a: Image.fromarray((a*255).astype(np.uint8))
real = lambda im: np.asarray(im).astype(np.float64)/255


def flood():
    """Sky is a smooth wash, houses are lines: filled from the top, as far as it goes."""
    w, h = 1428, 612
    a = real(painting.resize((w, h), Image.LANCZOS)).astype(np.float32)
    light, bank = a@np.array([.3, .59, .11]), int(h*246/428.57)
    rough = np.abs(np.diff(light, axis=1, prepend=light[:, :1]))+np.abs(np.diff(light, axis=0, prepend=light[:1]))
    smooth = real(gray(np.clip(rough*4, 0, 1)).filter(ImageFilter.MaxFilter(3))) < .30
    sky = np.zeros((h, w), bool)
    sky[0] = True
    todo = deque((0, x) for x in range(w))
    while todo:
        y, x = todo.popleft()
        for v, u in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
            if 0 <= v < bank and 0 <= u < w and not sky[v, u] and (smooth[v, u] or v < bank*.16) and np.abs(a[v, u]-a[y, x]).max() < .045:
                sky[v, u] = True
                todo.append((v, u))
    return gray(sky).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))


def box(a, r):
    k = 2*r+1
    for ax in (0, 1):
        b = np.pad(a, [(r+1, r) if i == ax else (0, 0) for i in range(a.ndim)], mode='edge').cumsum(ax)
        a = (np.take(b, range(k, b.shape[ax]), ax)-np.take(b, range(0, b.shape[ax]-k), ax))/k
    return a


def refine(mask):
    """The edge follows the painting itself (a guided filter). Inside and outside the flood is right."""
    image = real(painting.filter(ImageFilter.GaussianBlur(.6)))
    p = real(mask.resize(painting.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(2.4)))
    p = np.clip((p-.10)/.35, 0, 1)  # the flood ends about four pixels too late
    r, eps = 9, 2e-4
    mean, mp = box(image, r), box(p, r)
    cov = box(image*p[..., None], r)-mean*mp[..., None]
    s = np.zeros(p.shape+(3, 3))
    for i in range(3):
        for j in range(3):
            s[..., i, j] = box(image[..., i]*image[..., j], r)-mean[..., i]*mean[..., j]+(eps if i == j else 0)
    a = np.linalg.solve(s, cov[..., None])[..., 0]
    q = (box(a, r)*image).sum(-1)+box(mp-(a*mean).sum(-1), r)
    near = box((np.abs(p-.5) < .49).astype(float), 7) > 0
    return gray(np.where(near, np.clip((q-.22)/.56, 0, 1), p > .5).astype(np.float64)).filter(ImageFilter.GaussianBlur(.7))


# Units of the painting: 1,000 wide. Where the water starts, and the line the city is mirrored at.
unit, size = 1000/2048, (2048, 878)
shore = [(0, 245), (104, 244.6), (106, 246), (184, 246), (187, 240), (210, 240), (214, 241), (291, 241), (293, 238), (335, 238), (380, 234), (455, 231.4), (458, 231.4),
         (460, 235), (469, 235), (471, 230.5), (590, 230.5), (597, 230.5), (598, 235), (608, 235), (610, 231.5), (660, 233), (735, 236), (822, 238), (824, 242.6), (865, 245), (1000, 245.6)]
stands = [(0, 245), (180, 245), (215, 241), (290, 240), (340, 238), (400, 235.4), (455, 235), (608, 235), (735, 236.5), (815, 239), (850, 244), (1000, 245.6)]


def blur(a, r):
    """A box as wide as `r` says, row by row down the picture."""
    out = np.empty_like(a)
    for y in range(a.shape[0]):
        k = max(1, int(round(r[y])))
        out[y] = np.convolve(np.pad(a[y], k, mode='edge'), np.ones(2*k+1)/(2*k+1), 'valid')
    return out


def river(sky):
    """The sky, the water, and what the dark city leaves in it."""
    w, h = size
    c = real(painting)
    wide = [real(painting.filter(ImageFilter.GaussianBlur(q)))[..., 0] for q in (10, 24)]
    step = lambda a, b, x: (lambda u: u*u*(3-2*u))(np.clip((x-a)/(b-a), 0, 1))
    # A lit window is brighter than the wall around it, as in the scene itself.
    lit = step(.15, .33, c[..., 0]-np.minimum(*wide))*step(.10, .30, c[..., 0]-c[..., 2])*step(.45, .70, c[..., 0])
    small = lambda a: real(gray(np.clip(a, 0, 1)).resize(size, Image.LANCZOS))
    lit = small(lit)*(1-sky)
    x, y = (np.arange(w)+.5)*unit, (np.arange(h)[:, None]+.5)*unit
    # What glows below the deck of the bridge is the evening, not a window.
    lit = lit*~((y > 222) & (x > 452) & (x < 614))
    edge, line = (np.interp(x, *zip(*q)) for q in (shore, stands))
    line = np.convolve(np.pad(line, 12, mode='edge'), np.ones(25)/25, 'valid')
    water = np.clip((y-edge)/unit+.5, 0, 1)
    # From where the light comes that lies here: as far above the line as this is below it
    up = np.clip((np.minimum(line-.6, 2*line-y))/unit-.5, 0, h-2)
    row, column = np.floor(up).astype(int), np.arange(w)
    fetch = lambda a: a[row, column]*(1-(up-row))+a[row+1, column]*(up-row)
    deep = np.clip(y[:, 0]-238, 0, None)
    parts = []
    for a, first, tall, broad in ((fetch(sky), .5, .045, .012), (fetch(lit), .7, .10, .012)):
        for _ in range(2):
            a = blur(a, (.4+broad*deep)/unit)
            # Up and down it is softer still. Every depth takes its share of a few steady blurs.
            steps = [a]
            for r in (2, 4, 8, 16):
                steps.append(box_down(a, r))
            want = np.clip(np.log2(np.maximum((first+tall*deep)/unit, 1)), 0, 3.999)
            i = np.floor(want).astype(int)
            a = np.stack([steps[i[v]][v]*(1-want[v]+i[v])+steps[i[v]+1][v]*(want[v]-i[v]) for v in range(h)])
        parts.append(a)
    seen, lights = parts
    above = sky*(1-water)
    # Close to us there is only the sky.
    seen = seen+(1-seen)*step(150, 182, y-246)
    return Image.merge('RGB', [gray(np.clip(a, 0, 1)) for a in (above+seen*water, above+water, above+1.6*lights*water)])


def box_down(a, r):
    b = np.pad(a, ((r+1, r), (0, 0)), mode='edge').cumsum(0)
    return (b[2*r+1:]-b[:-(2*r+1)])/(2*r+1)


out = river(real(refine(flood()).resize(size, Image.LANCZOS)))
if '--check' in sys.argv:
    d = np.abs(real(out)-real(Image.open(target).convert('RGB')))
    print(f'mean difference {d.mean():.5f}, more than a tenth apart: {(d.max(-1) > .1).mean():.5%}')
else:
    out.save(target, quality=82, method=6)
    print(target.relative_to(root), target.stat().st_size, 'bytes')
