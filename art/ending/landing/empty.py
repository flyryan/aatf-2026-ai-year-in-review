"""The empty room of the closing, by lamp and by night: both paintings cut to 3840 pixels, with one calm sky behind all
nine panes instead of a painted cloud in each. The bursts are drawn there. The town behind the glass is the same picture in
both, that of the night: the click of the lamp must not light a window across the street. The monitor's glass mirrors the
window on the side where this room has it, and the right wall meets the floor on one line in both (foot.py). The lamp's foot
has a collar for the lever in place of the button it was painted with (lever.py).
  python art/ending/landing/empty.py MASK OUT     (MASK: sky.webp, red = open sky, green = all glass; needs numpy, scipy, opencv, Pillow)"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from foot import footed as walled
from lever import footed
from mirrored import mirrored

MASTERS = os.environ.get('LANDING_MASTERS', 'working/ending/build/landing/masters') + '/'
WIDE, TALL, UNITS = 3840, 2160, 2320
PANES = 700, -350, 860, 800             # the mask's place, in units of the room; the painting begins at -760, -350


def glass(path, channel):
    x, y, w, h = PANES
    k = WIDE / UNITS
    m = Image.open(path).convert('RGB').getchannel(channel).resize((round(w * k), round(h * k)), Image.LANCZOS)
    whole = Image.new('L', (WIDE, TALL))
    whole.paste(m, (round((x + 760) * k), round((y + 350) * k)))
    return np.asarray(whole).astype(np.float32) / 255


def calm(picture, sky):
    a = np.asarray(picture).astype(np.float32)
    inside = nd.binary_erosion(sky > .95, iterations=5)
    y, x = np.nonzero(inside)
    pick = np.random.default_rng(1).choice(len(y), 60000, replace=False)
    yy, xx = y[pick] / 1000, (x[pick] - 3000) / 1000
    around = lambda v: nd.gaussian_filter(v * inside, 9) / np.maximum(nd.gaussian_filter(inside.astype(np.float32), 9), .02)
    Y, X = np.mgrid[0:TALL, 0:WIDE].astype(np.float32)
    Y, X = Y / 1000, (X - 3000) / 1000
    out = a.copy()
    for c in range(3):
        # how the sky grows lighter towards the roofs, and a little from left to right
        fit, *_ = np.linalg.lstsq(np.stack([np.ones_like(yy), yy, yy ** 2, yy ** 3, xx], 1), a[y[pick], x[pick], c], rcond=None)
        plain = fit[0] + fit[1] * Y + fit[2] * Y ** 2 + fit[3] * Y ** 3 + fit[4] * X
        grain = np.where(inside, a[..., c] - around(a[..., c]), 0).clip(-6, 6)
        out[..., c] = a[..., c] * (1 - sky) + (plain + grain) * sky
    return Image.fromarray(out.round().clip(0, 255).astype(np.uint8))


if __name__ == '__main__':
    mask, out = sys.argv[1:3]
    sky, panes = glass(mask, 'R'), glass(mask, 'G')
    # lit windows and roofs' edges are holes in that mask: they belong to the town
    town = nd.gaussian_filter(nd.binary_erosion(nd.binary_closing(panes > .5, iterations=16), iterations=2).astype(np.float32), 1.2)[..., None]
    rooms = {name: calm(Image.open(MASTERS + master + '.png').convert('RGB').resize((WIDE, TALL), Image.LANCZOS), sky)
             for name, master in (('room', 'room-lamp-2'), ('room-night', 'room-dark-1'))}
    lit, dark = (np.asarray(rooms[n]).astype(np.float32) for n in ('room', 'room-night'))
    lit = lit * (1 - town) + dark * town
    glow = np.stack([nd.gaussian_filter(lit[..., c] - dark[..., c], 34) for c in range(3)], -1)
    place = UNITS, -760, -350
    lit, dark = mirrored(lit, *place, glow), mirrored(dark, *place)
    lit, dark = walled(lit, dark, *place), walled(dark, dark, *place)
    lit, dark = footed(lit, False), footed(dark, True)
    rooms = {'room': Image.fromarray(lit.round().astype(np.uint8)), 'room-night': Image.fromarray(dark.round().astype(np.uint8))}
    for name, im in rooms.items():
        path = out + '/' + name + '.webp'
        im.save(path, quality=84, method=6)
        print(name, im.size, os.path.getsize(path) // 1024, 'KB')
