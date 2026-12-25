"""What the room's painting leaves out above its upper edge, and upright pictures show: the rest of the window. It has
four rows of panes, and the painting ends in the third. The rows above are the painted ones below, moved up as this
window's perspective says, under a sky that goes on getting darker; then its frame closes, and there is wall.
  python art/ending/landing/above.py OUT     (reads room-night.webp and sky.webp in public/ending/landing; needs numpy, scipy, Pillow)
above.webp: the picture, and under it the mask for the same place (red = open sky, green = all glass)."""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = 'public/ending/landing/'
X, Y, W, H = 690, -1010, 900, 660               # its place, in units of the room; the painting begins at -760, -350
SCALE, PAINTED = 1.2, 3840 / 2320
MASK = 700, -350, 860, 800
CORNER, POST = 708, 741                         # the wall's opening on the left, and where the first pane begins


def soft(a, b, v):
    u = np.clip((v - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def at(picture, x, y, x0, y0, k):
    where = [(y - y0) * k - .5, (x - x0) * k - .5]
    return np.stack([nd.map_coordinates(picture[..., c], where, order=1, mode='nearest') for c in range(picture.shape[2])], -1)


def edges(glass):
    """The lower edges of the two lowest bars: straight lines through what the mask says."""
    k, found = glass.shape[1] / MASK[2], [[], []]
    for x in range(790, 1500, 6):
        c = glass[:, round((x - MASK[0]) * k)] > .5
        starts = [i for i in np.nonzero(c[1:] & ~c[:-1])[0] if c[i + 1:i + 60].all()]
        for n, y in enumerate(sorted(starts, reverse=True)[:2]):
            found[n].append((x, y / k + MASK[1]))
    lines = []
    for points in found:
        p = np.array(points)
        for _ in range(4):
            line = np.polyfit(p[:, 0], p[:, 1], 1)
            off = np.abs(np.polyval(line, p[:, 0]) - p[:, 1])
            p = p[off <= max(1.5, 2 * np.median(off))]
        lines.append(line)
    return lines


if __name__ == '__main__':
    room = np.asarray(Image.open(HERE + 'room-night.webp').convert('RGB')).astype(np.float32)
    mask = np.asarray(Image.open(HERE + 'sky.webp').convert('RGB')).astype(np.float32)[..., :2] / 255
    one, two = edges(mask[..., 1])
    w, h = round(W * SCALE), round(H * SCALE)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = (x + .5) / SCALE + X, (y + .5) / SCALE + Y
    first, second = np.polyval(one, x), np.polyval(two, x)
    third = 2 * second - first                  # rows of one height; the painted end of it lies there too
    head = third + second - first               # the lower edge of the frame that closes it

    # from the third bar down: the second. Its snow and the panes over it: from the first, so that no two drifts look alike.
    # On the painted end of that bar lies no snow: there it begins.
    bare = 16 * (1 - soft(806, 872, x)) * (y < third - 13) * (1 - soft(30, 75, third - y))
    from_ = np.where(y > third - 6, y + second - third, y + first - third - bare)
    out = at(room, x, from_, -760, -350, PAINTED)
    open_ = at(mask, x, from_, *MASK[:2], mask.shape[1] / MASK[2])
    # the sky: as dark as it is where the painting ends, and on from there
    level = np.array([[np.median(row[m > .97], 0) if (m > .97).sum() > 60 else [np.nan] * 3] for row, m in
                      ((room[round((v + 350) * PAINTED)][round((MASK[0] + 760) * PAINTED):][:round(MASK[2] * PAINTED)],
                        np.interp(np.arange(round(MASK[2] * PAINTED)) / PAINTED, np.arange(mask.shape[1]) * MASK[2] / mask.shape[1], mask[min(mask.shape[0] - 1, round((v + 350) * 1.5)), :, 0]))
                       for v in range(-348, 124))])[:, 0]
    rows = np.arange(-348, 124)
    level = np.stack([nd.gaussian_filter1d(np.interp(rows, rows[~np.isnan(level[:, c])], level[~np.isnan(level[:, c]), c]), 6) for c in range(3)], -1)
    was = np.stack([np.interp(from_, rows, level[:, c]) for c in range(3)], -1)
    will = level[4] * (1 - .20 * np.clip((-350 - y) / 520, 0, 1))[..., None]
    out += (will - was) * open_[..., 1:2]

    # left of the panes everything stands upright: it goes on as it leaves the painting
    ends = np.stack([at(room, x[:1], np.full((1, w), v), -760, -350, PAINTED)[0] for v in np.arange(-349, -343, .6)]).mean(0)
    out = np.where((x < 777)[..., None], ends[None], out)

    # the frame that closes it: a dark bar, the opening's lighter edge, the wall
    wall = np.median(room[4:40, round((684 + 760) * PAINTED):round((702 + 760) * PAINTED)], (0, 1)) + np.zeros_like(out)
    edge = np.median(room[200:420, round((712 + 760) * PAINTED):round((721 + 760) * PAINTED)], (0, 1)) * .72
    bar, line = np.array([17., 22, 31]), np.array([8., 13, 21])
    deep = (first - second) / .37                # one metre up there
    up = (head - y) / deep                       # how far over the panes, in metres
    # to the left the frame goes down round the corner: its places have the same order there
    side = np.where(x < POST, .10 * (POST - x) / (POST - CORNER), 0)
    fine = 1.1 / SCALE / deep
    band = lambda a, b: soft(a - fine, a + fine, up) * (1 - soft(b - fine, b + fine, up))
    paint = lambda under, colour, share: under + (np.asarray(colour) - under) * share[..., None]
    out = paint(out, bar, band(0, .035) * (x > POST - 8))
    for a in (0, .035):
        out = paint(out, line, band(a - .003, a + .003) * (x > POST - 8))
    corner = up > np.maximum(.035, side)
    out = np.where((corner & (up <= .10))[..., None], paint(out, edge, band(.038, .10)), out)
    out = np.where((up > .10)[..., None], wall, out)
    out = paint(out, line, band(.097, .104) * (x > CORNER))
    along = np.abs(up - side) * deep
    out = paint(out, line, np.where((x > CORNER) & (side > .035) & (up < .10), 1 - soft(.6, 1.7, along), 0) * .8)
    open_ *= (1 - soft(-.004, 0, up))[..., None]
    grain = nd.gaussian_filter(np.random.default_rng(3).normal(0, 1, (h, w)), (.8, 1.6))
    out += (grain / grain.std() * .9)[..., None]

    # where it meets the painting both are the same
    edge_x = x[0]
    top = at(room, edge_x[None], np.full((1, w), -348.5), -760, -350, PAINTED)[0]
    off = top - out[-3:].mean(0)
    off *= np.abs(off).max(1, keepdims=True) < 8       # a bar that is a hair beside itself is no colour
    print('at the edge it is off by', np.median(np.abs(top - out[-3:].mean(0))).round(2))
    out += nd.gaussian_filter1d(off, 1.2, axis=0)[None] * soft(-400, -352, y)[..., None]
    both = np.concatenate([out.clip(0, 255), np.dstack([open_ * 255, np.zeros((h, w))])]).round().astype(np.uint8)
    Image.fromarray(both).save(sys.argv[1] + '/above.webp', quality=88, method=6)
    print(both.shape)
