"""His dark fur under the lamp came out of the painting with green and violet patches. Here it becomes one warm dark brown.
Only the hue moves. Ink, circuit lines, light fur, the blue light at his back and everything red stay, and whatever lies in `keep`."""
import cv2
import numpy as np
from PIL import Image, ImageDraw

HUE = .42   # red against yellow in his lit forearm


def step(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def red_things(red, light, solid):
    """1 where the scarf, the pencil's lacquer and the inside of an ear are, with the dark lines in them."""
    m = ((red > 9.5) & (light > 14) & solid).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    m = np.isin(lab, [i for i in range(1, n) if stats[i, 4] > 500]).astype(np.uint8)
    round_ = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    m = cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_CLOSE, round_(9)), round_(3))
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)


def brown(im, keep=(), soft=13):
    a = np.asarray(im)
    lab = cv2.cvtColor(a[..., :3].astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    light, red, yellow = (lab[..., i] for i in range(3))
    alpha = a[..., 3] / 255.
    w = step(light, 5, 10) * (1 - step(light, 29, 36)) * (1 - step(-yellow, 6, 10)) * (alpha > 0)
    w = w * (1 - red_things(red, light, alpha > .5))
    if keep:
        m = Image.new('L', im.size, 0)
        for q in keep:
            ImageDraw.Draw(m).polygon(q, fill=255)
        w = w * (1 - np.clip(cv2.GaussianBlur(np.asarray(m).astype(np.float32) / 255, (0, 0), 3), 0, 1))
    # the yellow of the lamp is evened out over some px, the red follows it
    sure = (w > .6) & (alpha > .5)
    near = cv2.GaussianBlur(sure.astype(np.float32), (0, 0), soft) + 1e-4
    y = cv2.GaussianBlur((yellow * sure).astype(np.float32), (0, 0), soft) / near * .75 + yellow * .25
    y = np.where(y > 0, y, y * .6)
    r = np.where(y > 0, HUE * y + .4, .4 - .1 * y)
    lab[..., 1], lab[..., 2] = red + (r - red) * w, yellow + (y - yellow) * w
    out = a.copy()
    rgb = (cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).clip(0, 1) * 255).round()
    out[..., :3] = np.where((w > 0)[..., None], rgb, a[..., :3]).astype(np.uint8)
    return Image.fromarray(out)
