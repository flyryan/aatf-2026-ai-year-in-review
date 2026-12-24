#!/usr/bin/env python3
"""Where July's waterfront is sky: public/ending/music/skyline.webp, white for sky.

  python3 art/ending/music/skyline.py            write it
  python3 art/ending/music/skyline.py --check    compare it with the one that is there

Needs numpy and Pillow. In `music` the sun sets behind the painted city. The sky keeps
its light, the houses go dark, and the sun disappears behind them.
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


out = refine(flood()).convert('RGB').resize((2048, 878), Image.LANCZOS)
if '--check' in sys.argv:
    d = np.abs(real(out)-real(Image.open(target).convert('RGB')))
    print(f'mean difference {d.mean():.5f}, more than a tenth apart: {(d.max(-1) > .1).mean():.5%}')
else:
    out.save(target, quality=60, method=6)
    print(target.relative_to(root), target.stat().st_size, 'bytes')
