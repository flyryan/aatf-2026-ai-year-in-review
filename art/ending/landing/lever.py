"""The lever on the lamp's foot. It is painted three times, on, half way and off, each by lamp and by night, and each with the
small shadow it throws on the foot: all in one frame, together with the collar it stands in. Here they become one sheet and
the measures lever.ts reads. empty.py takes the foot without the old button from here into both paintings of the room.
  python art/ending/landing/lever.py OUT     (writes lever.webp and lever.json beside this file; needs numpy, Pillow)"""
import json
import os
import sys

import numpy as np
from PIL import Image

KEYS = os.environ.get('LANDING_KEYS', 'working/ending/build/landing/keys') + '/lever/'
WAYS = 'on', 'mid', 'off'
SHARP = 3                               # pixels of the sheet for one of the room's painting
EDGE = 3                                # free pixels round each piece


def footed(picture, night):
    """The room's painting with the lamp's foot as the lever needs it."""
    x, y, w, h = json.load(open(KEYS + 'points.json'))['frame']
    foot = premultiplied(f'foot{"-night" * night}', (w, h))
    out = picture.copy()
    out[y:y + h, x:x + w] = out[y:y + h, x:x + w] * (1 - foot[..., 3:]) + foot[..., :3] * 255
    return out


def premultiplied(name, size):
    a = np.asarray(Image.open(KEYS + name + '.png').convert('RGBA')).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:]
    return np.stack([np.asarray(Image.fromarray(a[..., c]).resize(size, Image.LANCZOS)) for c in range(4)], -1).clip(0, 1)


def plain(a):
    """Colours as a file has them, without their share of cover."""
    a = a.copy()
    cover = a[..., 3]
    a[..., :3] = np.where(cover[..., None] > .004, a[..., :3] / np.maximum(cover[..., None], .004), 0)
    return (a.clip(0, 1) * 255).round().astype(np.uint8)


if __name__ == '__main__':
    told = json.load(open(KEYS + 'points.json'))
    left, top, wide, high = told['frame']
    size = wide * SHARP, high * SHARP
    rows = [[premultiplied(f'{kind}-{w}{light}', size) for w in WAYS] + [premultiplied('foot' + light, size) * (kind == 'lever')]
            for kind in ('lever', 'shadow') for light in ('', '-night')]
    # The foot is in the paintings already. Of it only the collar is drawn again, for that is as near as the lever.
    x, y = (v / told['pxPerRoomPixel'] * SHARP for v in told['base'])
    Y, X = np.mgrid[0:size[1], 0:size[0]]
    ring = np.hypot((X - x) / (18 * SHARP), (Y - y + 1.5 * SHARP) / (9 * SHARP))
    for r in rows:
        r[3] = r[3] * (1 - np.clip((ring - .9) / .1, 0, 1))[..., None]
    seen = np.max([p[..., 3] for r in rows for p in r], 0) > .01
    ys, xs = np.nonzero(seen)
    x0, y0, x1, y1 = xs.min() - EDGE, ys.min() - EDGE, xs.max() + 1 + EDGE, ys.max() + 1 + EDGE
    sheet = np.concatenate([np.concatenate([p[y0:y1, x0:x1] for p in r], 1) for r in rows], 0)
    path = sys.argv[1] + '/lever.webp'
    im = Image.fromarray(plain(sheet))
    im.save(path, quality=90, method=6, alpha_quality=100)
    unit = 2320 / 3840                  # units of the room for one pixel of its painting, which begins at -760, -350
    room = lambda px, py: [round((left + px) * unit - 760, 3), round((top + py) * unit - 350, 3)]
    foot, leans = told['pivot'], [told['positions'][w]['degrees'] for w in WAYS]
    a, b = room(x0 / SHARP, y0 / SHARP), room(x1 / SHARP, y1 / SHARP)
    json.dump({'box': [*a, round(b[0] - a[0], 3), round(b[1] - a[1], 3)],
               'foot': room(*(v / told['pxPerRoomPixel'] for v in foot)), 'leans': leans},
              open(os.path.dirname(os.path.abspath(__file__)) + '/lever.json', 'w'))
    print('lever', im.size, os.path.getsize(path) // 1024, 'KB')
