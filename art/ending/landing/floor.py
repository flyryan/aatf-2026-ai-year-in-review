"""What the stool and he take from the light on the floor, measured in the model of the room (art/ending/stage-4/floor.py
makes the pictures: straight from above, two metres round the stool). Here they become one picture of tiles, as the camera
looks: right is right, up is away from it.
The painted stool is seen a little flatter than the model's and stands a little turned. Near its legs the shadow turns with
them, so that it is darkest exactly at the painted feet; further away it keeps the model's direction.
The floor of the paintings shows the window's light and none of the lamp's. So the hard shadow in front of the desk, where
in the model the lamp reaches the floor, has nothing to lie on and stays out.
  python art/ending/landing/floor.py PICTURES OUT     (writes floor.webp; needs numpy, opencv, Pillow)"""
import json
import sys

import cv2
import numpy as np
from PIL import Image

NIGHT, LAMP = ('22.60', '23.40', '24.50', '39.30', '40.00'), ('0.50', '5.95', '6.80', '20.00', '22.00')
TILE, ACROSS = 256, 5                  # pixels of a tile, tiles in a row
SIDE = 2.0                             # metres of the model's pictures, and of a tile
AWAY = 35.64                           # the camera's heading, from +Y towards +X, in degrees
MODEL, PAINTED = .140, .1285           # how far the feet are from the middle
DRAWN = 275.5                          # where the painted front foot stands, in degrees: right is 0, away from us 90
WINDOW = .50                           # how much of the shadow is the window's own; the rest comes from all round
FRONT = -.24, -.14                     # from the stool towards us: from here on the lamp reaches the floor


def smooth(v, a, b):
    v = np.clip((v - a) / (b - a), 0, 1)
    return v * v * (3 - 2 * v)


def read(name):
    return cv2.imread(f'{sys.argv[1]}/{name}.png', cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255


def whole(a, stool):
    """Desk legs and the wall are no floor and came out white: what lies round them goes on there."""
    n = a.shape[0]
    y, x = np.mgrid[0:n, 0:n]
    X, Y = (x + .5) / n * SIDE - 1 + stool[0], 1 - (y + .5) / n * SIDE + stool[1]
    hole = np.zeros(a.shape, bool)
    hole |= (abs(X + .06) < .055) & (abs(Y + .74) < .055)
    # behind the near leg there is no light to take away
    hole |= (X < 0) & (abs(Y + .74 - (X + .06) * -.16) < .07)
    a = cv2.inpaint((a * 255).astype(np.uint8), hole.astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32) / 255
    # from the far leg and the walls on: the last there is
    column = np.clip((1.42 - stool[0] + 1) / SIDE * n, 0, n - 1)
    row = np.clip((1 - (-.02 - stool[1])) / SIDE * n, 0, n - 1)
    return cv2.remap(a, np.minimum(x, column).astype(np.float32), np.maximum(y, row).astype(np.float32), cv2.INTER_LINEAR)


def tile(a, legs):
    """legs: how far the model's stool is turned, in degrees; 45 stands on the diagonals."""
    n = a.shape[0]
    y, x = np.mgrid[0:TILE, 0:TILE].astype(np.float32)
    right, back = (x + .5) / TILE * SIDE - 1, 1 - (y + .5) / TILE * SIDE
    far, way = np.hypot(right, back), np.arctan2(back, right)
    # from the model's foot in front to the painted one
    turn = (DRAWN - (legs + 180 + AWAY) + 45) % 90 - 45
    way = way - np.radians(AWAY + turn * (1 - smooth(far, .17, .42)))
    k = MODEL / PAINTED
    X, Y = far * k * np.cos(way), far * k * np.sin(way)
    out = cv2.remap(a, ((X + 1) / SIDE * n - .5).astype(np.float32), ((1 - Y) / SIDE * n - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    out = np.maximum(out, .22)
    # it is over before the tile is
    return 1 - (1 - out) * (1 - smooth(far, .50, .96))


def ahead(light, night):
    """By lamp: where its own light reaches the floor, the shadow in the window's light, as by night."""
    n = light.shape[0]
    y = 1 - (np.mgrid[0:n, 0:n][0] + .5) / n * SIDE
    k = smooth(y, *FRONT)
    return light * k + night * (1 - k)


if __name__ == '__main__':
    about = {k: {f"{m['t']:.2f}": m for m in json.load(open(f'{sys.argv[1]}/{k}.json'))['moments']} for k in ('night', 'lamp')}
    dark = {}
    for t in NIGHT:
        m, every, window = about['night'][t], read('night-' + t), read(f'night-{t}-sky')
        share = m['share']['sky']
        air = np.clip((every - share * window) / (1 - share), 0, 1)
        dark[t] = whole(np.where(every > .999, 1, WINDOW * window + (1 - WINDOW) * air), m['stool'])
    tiles = [tile(dark[t], about['night'][t]['legs']) for t in NIGHT]
    beside = {'0.50': dark['40.00'], '5.95': (dark['40.00'] + dark['22.60']) / 2}
    for t in LAMP:
        m = about['lamp'][t]
        tiles.append(tile(ahead(whole(read('lamp-' + t), m['stool']), beside.get(t, dark['22.60'])), m['legs']))
    sheet = np.concatenate([np.concatenate(tiles[i:i + ACROSS], 1) for i in range(0, len(tiles), ACROSS)], 0)
    # a little noise, so that no steps are seen in the dark
    sheet = sheet * 255 + np.random.default_rng(1).normal(0, .5, sheet.shape)
    path = sys.argv[2] + '/floor.webp'
    im = Image.fromarray(sheet.round().clip(0, 255).astype(np.uint8)).convert('RGB')
    im.save(path, quality=88, method=6)
    print('floor', im.size)
