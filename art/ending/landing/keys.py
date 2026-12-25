"""Him at the keys by night, as the big dot is about to come: lifted off the stool he was painted with and set on the room's own.
  python art/ending/landing/keys.py OUT     (needs numpy, scipy, Pillow)
Writes k-keys-night.webp and says where it lies in the painted room (`figure` in layout.json) and where its seat is.
How he moves everywhere else is made in art/ending/turns."""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

MASTERS = os.environ.get('LANDING_MASTERS', 'working/ending/build/landing/masters') + '/'
MASTER, STOOL = 'k-keys-dark-1', 'seat-dark-2'
SEAT = (1005, 1656)                     # of the stool alone, in its own 2048 pixels
SPOT, STAND = (821, 808.5), (820.8, 672.7)      # in the room: the lower edge of the seat's front rim, and the point seat.ts moves him by
DARK = dict(sure=(22, 14, 45), loose=(9, 8, -14), warm=118)
RIM = [(1228, 1428), (1330, 1438), (1345, 1660), (1120, 1660), (1120, 1515), (1180, 1478), (1215, 1440)]


def load(name):
    return Image.open(MASTERS + name + '.png').convert('RGBA')


def largest(mask):
    lab, n = nd.label(mask)
    return mask if n < 2 else lab == 1 + int(np.argmax(nd.sum(mask, lab, range(1, n + 1))))


def kept(im, floor, tone):
    """0..1 per pixel: 1 where the picture shows him, 0 where it shows wood or the ink round it."""
    a = np.asarray(im).astype(np.int16)
    r, g, b, al = (a[..., i] for i in range(4))
    solid = al > 40
    x, y, z = tone['loose']
    loose = solid & (r - b > x) & (r - g > y) & (g - b > z) & (r < 225) & (r * 100 > b * tone['warm'])
    loose[:floor] = False
    x, y, z = tone['sure']
    sure = loose & (r - b > x) & (r - g > y) & (r > z)
    loose = nd.binary_opening(loose, iterations=2)
    lab, n = nd.label(loose)
    hits, size = nd.sum(sure, lab, range(1, n + 1)), nd.sum(loose, lab, range(1, n + 1))
    wood = np.isin(lab, [i + 1 for i in range(n) if hits[i] > 1500 and hits[i] > .12 * size[i]])
    near = nd.binary_dilation(wood, iterations=22)
    near[:floor] = False
    other = solid & ~nd.binary_dilation(wood, iterations=1)
    core = largest(nd.binary_opening(other, iterations=11))
    keep = np.where(near, nd.binary_dilation(core, iterations=5) & other, solid)
    keep = largest(keep)
    soft = nd.gaussian_filter(keep.astype(np.float32), 1)
    return np.where(near, np.minimum(1, soft * 1.15) * nd.binary_dilation(keep, iterations=1), nd.binary_dilation(keep, iterations=3))


def lift(name, floor, tone, cut=()):
    im = load(name)
    k = kept(im, floor, tone)
    if cut:
        m = Image.new('L', im.size, 255)
        for q in cut:
            ImageDraw.Draw(m).polygon(q, fill=0)
        k = k * nd.gaussian_filter(np.asarray(m) / 255., 1)
    a = np.asarray(im).copy()
    a[..., 3] = (a[..., 3] * k).clip(0, 255).astype(np.uint8)
    return Image.fromarray(a)


def inked(im):
    """The half-clear pixels of an edge carry pale paint, a fine light line round him in the dark: they get the ink next to them."""
    a = np.asarray(im).copy()
    full = a[..., 3] > 236
    y, x = nd.distance_transform_edt(~full, return_distances=False, return_indices=True)
    a[..., :3] = np.where(full[..., None], a[..., :3], a[y, x, :3])
    # almost clear is clear and almost solid is solid: that noise weighed more than the drawing's edge
    a[..., 3] = np.where(full, 255, np.where(a[..., 3] < 10, 0, a[..., 3]))
    return Image.fromarray(a)


def cut(im):
    """The drawing without its empty border: left, top, right, bottom in steps of 16 px, so that the smaller copies on the graphics
    card fall on the same points as those of the whole square, and at least 16 clear px round the ink."""
    x0, y0, x1, y1 = im.getchannel('A').getbbox()
    return [max(0, (x0 - 16) // 16 * 16), max(0, (y0 - 16) // 16 * 16), min(2048, -(-(x1 + 16) // 16) * 16), min(2048, -(-(y1 + 16) // 16) * 16)]


if __name__ == '__main__':
    him = load(STOOL).convert('RGBa').convert('RGBA')      # clear pixels keep no paint of their own
    him.alpha_composite(lift(MASTER, 1400, DARK, [RIM]))
    him = inked(him)
    x0, y0, x1, y1 = box = cut(him)
    u = 1000 / 2048
    x, y = round(SPOT[0] - SEAT[0] * u, 1), round(SPOT[1] - SEAT[1] * u, 1)
    os.makedirs(sys.argv[1], exist_ok=True)
    him.crop(box).save(sys.argv[1] + '/k-keys-night.webp', quality=77, alpha_quality=80, method=6)
    print({'rect': [round(v, 4) for v in (x + x0 * u, y + y0 * u, (x1 - x0) * u, (y1 - y0) * u)], 'square': [x, y, 1000., 1000.], 'seat': list(STAND)})
