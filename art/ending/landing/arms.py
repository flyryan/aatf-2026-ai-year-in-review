"""His arms from above, over the pad: every state of a paw is set on the one painted forearm of its side.
  python art/ending/landing/arms.py OUT [name ...]     (needs numpy, opencv, scipy, Pillow)
All work is done on one long canvas: the arm lies level, paw to the left, elbow to the right. The film turns it. Colours are
premultiplied from `cleaned` on. Writes the pictures and arms.json: where the tip or the grip is, and how the pencil lies in the paw."""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import splev, splprep

MASTERS = os.environ.get('LANDING_MASTERS', 'working/ending/build/landing/masters') + '/'
W, H = 6122, 2624
UNIT, SMALLER = 4.5175, .8              # canvas px to a unit of the page, and how much smaller the pictures are
FRAME = {'left': (160, 880, 5060, 1760), 'right': (300, 930, 5200, 1730)}

# The two approved paintings the others were made from: a point on the arm's axis, the axis' angle, where that point lies when the
# arm is level. Then the painting of the forearm alone, and where it takes over.
PAINTED = {'left': ('below-write-clean-2', (1770, 1700), 98.95, (1650, 1330), 'below-arm-left-2', 1455),
           'right': ('below-rest-1', (1754, 1600), 64.8, (1500, 1312), 'below-fur-right-2', 1495)}
WRIST = {'left': (932, 950), 'right': (996, 1014)}

# The pencil in the writing paw: its angle, a point on it, the size of its own picture, the tip in there
AXIS, ON_IT, PENCIL, POINT = np.radians(78.04), (557.9, 1367.9), (1300, 220), (20., 105.5)
TURN = np.float64([[np.cos(AXIS), np.sin(AXIS)], [-np.sin(AXIS), np.cos(AXIS)]])
LEVEL = np.hstack([TURN, (np.array([650, 110]) - TURN @ np.array(ON_IT))[:, None]])
SHAFT = [(15, 105), (30, 99), (200, 56.5), (1118, 59), (1134, 64), (1142, 75), (1142, 142), (1136, 153), (1122, 158), (206, 156.5), (30, 112)]
THUMB = [(462, 1030), (454, 1046), (451, 1066), (451, 1092), (457, 1114), (469, 1136), (484, 1151), (509, 1172), (540, 1194), (580, 1217),
         (620, 1237), (655, 1262), (700, 1262), (700, 1090), (640, 1056), (600, 1032), (560, 1017), (520, 1011), (490, 1013), (472, 1021)]
# While he lays it down: where the paw holds it, how far that is from the tip's end of the picture, its angle at the end
PIN, ALONG, LAID = (560, 1180), 360, 7

# The thumb that holds the leaf: where it meets its ball, and the line between finger and thumb
WEB = [(748, 1404), (766, 1452), (786, 1500), (800, 1545), (806, 1600)]
BETWEEN = {'carry': [(430, 1512), (505, 1511), (524, 1505), (539, 1493), (554, 1477), (570, 1462), (588, 1449), (640, 1430), (700, 1430), (736, 1408), (748, 1404)],
           'take': [(430, 1470), (520, 1462), (560, 1440), (640, 1425), (700, 1430), (736, 1408), (748, 1404)]}
# where finger and thumb touch each has a line of its own
FINGER = [(500, 1494), (520, 1491), (538, 1481), (553, 1467), (566, 1451), (576, 1435)]
BALL = [(533, 1508), (541, 1496), (554, 1484), (570, 1472), (588, 1462), (606, 1456)]
HOLD = (536, 1484)
INK = np.float32([6, 7, 12, 255])


def premul(a):
    a = a.astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    return a


def plain(a):
    rgb = np.where(a[..., 3:] > .5, a[..., :3] * 255 / np.maximum(a[..., 3:], 1), 0)
    return np.dstack([rgb, a[..., 3]]).clip(0, 255).round().astype(np.uint8)


def over(a, b):
    return a + b * (1 - a[..., 3:] / 255)


def polygon(points, size=(W, H), q=4):
    xs, ys = zip(*points)
    x0, y0, x1, y1 = int(min(xs)) - 4, int(min(ys)) - 4, int(max(xs)) + 4, int(max(ys)) + 4
    m = Image.new('L', ((x1 - x0) * q, (y1 - y0) * q), 0)
    ImageDraw.Draw(m).polygon([((x - x0) * q, (y - y0) * q) for x, y in points], fill=255)
    whole = Image.new('L', size, 0)
    whole.paste(m.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    return np.asarray(whole).astype(np.float32) / 255


def master(name):
    return np.asarray(Image.open(MASTERS + name + '.png').convert('RGBA')).copy()


def only_him(a):
    """Without the crumbs the painter left beside the arm."""
    _, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype(np.uint8), connectivity=8)
    return cv2.dilate((lab == 1 + st[1:, 4].argmax()).astype(np.uint8), np.ones((5, 5), np.uint8))


def cleaned(name):
    a = master(name)
    a[..., 3] *= only_him(a)
    return a


# --- the two whole arms

def level(side):
    """The approved painting, turned until the arm lies level."""
    name, (x, y), deg, (X, Y) = PAINTED[side][:4]
    t = np.radians(-deg)
    c, s = np.cos(t), np.sin(t)
    a = master(name)
    a[..., 3] *= only_him(a)
    w = cv2.warpAffine(premul(a), np.float64([[c, -s, X - c * x + s * y], [s, c, Y - s * x - c * y]]), (W, H), flags=cv2.INTER_LANCZOS4).clip(0, 255)
    al = w[..., 3:]
    w[..., :3] = np.where(al > 0, w[..., :3] * 255 / np.maximum(al, 1), 0).clip(0, 255)
    return w.astype(np.uint8)


def whole(side):
    """The approved paw on the painted forearm. Its tone runs into the forearm's over 500 px."""
    paw, arm, a = level(side), cleaned(PAINTED[side][4]), PAINTED[side][5]
    blur = lambda m: cv2.GaussianBlur(m, (0, 0), 40)
    tone = lambda m: blur(m[..., :3].astype(np.float32) * (m[..., 3:] / 255.)) / np.maximum(blur(m[..., 3].astype(np.float32) / 255), .02)[..., None]
    apart = (tone(paw) - tone(arm))[:, a - 40:a - 39]
    ramp = np.clip(1 - (np.arange(W) - a) / 500, 0, 1)[None, :, None]
    u = arm.astype(np.float32)
    u[..., :3] = (u[..., :3] + apart * ramp * (u[..., 3:] > 0)).clip(0, 255)
    u, o = u.astype(np.uint8).astype(np.float32), paw.astype(np.float32)
    k = np.clip((a + 20 - np.arange(W)) / 60, 0, 1)[None, :, None].astype(np.float32)
    al = o[..., 3:] * k + u[..., 3:] * (1 - k)
    rgb = (o[..., :3] * o[..., 3:] * k + u[..., :3] * u[..., 3:] * (1 - k)) / np.maximum(al, 1)
    return premul(np.concatenate([rgb, al], 2).clip(0, 255).astype(np.uint8))


# --- a paw on the forearm

def edges(a, x):
    on = np.where(a[:, x, 3] > 128)[0]
    return int(on.min()), int(on.max())


def low(a, x, wide=36, soft=34):
    """The fur's colour along the height just before column x: without lines, ink and rims."""
    p = a[:, x - wide:x].astype(np.float32)
    light = p[..., :3].max(2)
    k = ((p[..., 3] > 250) & (light > 30) & (light < 92)).astype(np.float32)
    blur = lambda q: cv2.GaussianBlur(q.reshape(H, 1, -1).astype(np.float32), (1, 241), soft).reshape(H, -1)
    return blur((p[..., :3] * k[..., None]).sum(1)) / np.maximum(blur(k.sum(1)), .4)


def onto(paw, arm, side, ease=230, ramp=360):
    """The outlines meet exactly at the seam, and the paw's tone runs into the arm's before it."""
    a, b = WRIST[side]
    x = (a + b) // 2
    # the paw is drawn wider only towards the wrist
    (p0, p1), (q0, q1) = edges(paw, x), edges(arm, x)
    xs = np.arange(W, dtype=np.float32)
    u = np.clip((xs - (x - ease)) / ease, 0, 1)
    s = 1 + ((q1 - q0) / (p1 - p0) - 1) * (u * u * (3 - 2 * u))
    my = ((np.arange(H, dtype=np.float32)[:, None] - (q0 + q1) / 2) / s[None] + (p0 + p1) / 2).astype(np.float32)
    mx = np.broadcast_to(xs[None], my.shape).astype(np.float32)
    paw = cv2.remap(paw, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0).clip(0, 255)
    d = cv2.GaussianBlur((low(arm, b + 6) - low(paw, b + 6)).reshape(H, 1, 3), (1, 121), 20).reshape(H, 1, 3)
    d[:q0 + 30] = d[q0 + 30]
    d[q1 - 30:] = d[q1 - 30]
    k = np.clip((np.arange(W) - (x - ramp)) / ramp, 0, 1)
    k = (k * k * (3 - 2 * k))[None, :, None]
    fur = np.clip((paw[..., :3].max(2, keepdims=True) - 14) / 22, 0, 1)
    paw[..., :3] = (paw[..., :3] + d * k * fur * (paw[..., 3:] / 255)).clip(0, 255)
    k = np.clip((b - np.arange(W)) / (b - a), 0, 1)[None, :, None]
    return paw * k + arm * (1 - k)


# --- the writing paw in three: the arm with the empty paw, the pencil, the thumb before it

def writing():
    held, bare = whole('left'), premul(cleaned('below-paw-left-1'))
    p = cv2.warpAffine(held, LEVEL, PENCIL, flags=cv2.INTER_CUBIC).clip(0, 255)
    # thumb and fingers cover the shaft from 222 to 545: it is the same all along
    a, b = np.median(p[:, 222:240], 1), np.median(p[:, 560:600], 1)
    for x in range(218, 548):
        k = np.clip((x - 222) / 320, 0, 1)
        p[:, x] = a * (1 - k) + b * k
    p *= polygon(SHAFT, PENCIL)[..., None]
    band = cv2.GaussianBlur(polygon([(-10, 40), (1160, 40), (1160, 175), (-10, 175)], PENCIL), (0, 0), 6)
    band = cv2.warpAffine(band, LEVEL, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)[..., None]
    return held * (1 - band) + bare * band, p, held * polygon(THUMB)[..., None]


# --- the thumb that holds the leaf lies over it, the paw behind it

def curve(points, n=60):
    k, _ = splprep(np.array(points, float).T, s=0, k=min(3, len(points) - 1))
    return [tuple(map(float, p)) for p in np.array(splev(np.linspace(0, 1, n), k)).T]


def line(points, wide, q=4):
    xs, ys = zip(*points)
    x0, y0, x1, y1 = int(min(xs)) - 30, int(min(ys)) - 30, int(max(xs)) + 30, int(max(ys)) + 30
    m = Image.new('L', ((x1 - x0) * q, (y1 - y0) * q), 0)
    d = ImageDraw.Draw(m)
    for i, (x, y) in enumerate(points):
        r = wide(i / (len(points) - 1)) * q / 2
        d.ellipse([(x - x0) * q - r, (y - y0) * q - r, (x - x0) * q + r, (y - y0) * q + r], fill=255)
    whole = Image.new('L', (W, H), 0)
    whole.paste(m.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    return np.asarray(whole).astype(np.float32)[..., None] / 255


def without_thumb(a, state):
    """The paw without its thumb, and the thumb with its ball."""
    off, web = BETWEEN[state], curve(WEB, 120)
    rest = a * (1 - polygon(off[:-1] + web + [(806, 1700), (430, 1700)])[..., None])
    ink = line(web, lambda u: 4 + 8 * min(1, u * 3))
    rest = rest * (1 - ink) + INK * ink * (a[..., 3:] / 255)
    # with the palm beside it, so that no paper comes past the web; it fades out inside the ball
    top = polygon(off[:-2] + [(728, 1407), (742, 1394), (752, 1330), (772, 1200), (1000, 1200), (1000, 1720), (430, 1720)])[..., None]
    k = np.clip((985 - np.arange(W)) / 70, 0, 1)[None, :, None]
    up = np.clip((np.arange(H) - 1205) / 50, 0, 1)[:, None, None]
    thumb = a * top * k * up
    if state == 'carry':
        ink = line(curve(FINGER), lambda u: 10)
        rest = rest * (1 - ink) + INK * ink
        ink = line(curve(BALL), lambda u: 10)
        thumb = thumb * (1 - ink) + INK * ink
    return rest, thumb


# --- the pictures

def pictures(wanted):
    """name, picture, its frame on the canvas, the point it is held by, what else the film has to know"""
    L, R = FRAME['left'], FRAME['right']
    s = lambda v: round(float(v) * SMALLER, 1)
    if any(n in wanted for n in ('arm-write-paw', 'arm-write-thumb', 'arm-pencil', 'arm-swing-paw', 'arm-lay-paw', 'arm-free')):
        arm, pencil, thumb = writing()
        tip = (np.linalg.inv(np.vstack([LEVEL, [0, 0, 1]])) @ [*POINT, 1])[:2]
        laid = PIN[0] - (ALONG - POINT[0]) * np.cos(np.radians(LAID)), PIN[1] - (ALONG - POINT[0]) * np.sin(np.radians(LAID))
        pinch = {'pinch': [s(PIN[0] - L[0]), s(PIN[1] - L[1])]}
        yield 'arm-write-paw', arm, L, tip, {'note': 'without the pencil', 'pinch': [s(490 - L[0]), s(1090 - L[1])], 'pencil': {
            'angle': 78, 'pinch': [s(v) for v in LEVEL @ np.array([490, 1090, 1.])], 'may turn': 6}}
        yield 'arm-write-thumb', thumb, (400, 960, 760, 1300), tip, {'note': 'over the pencil'}
        yield 'arm-pencil', pencil, (0, 0, 1180, 220), POINT, {'pinch': [s(ALONG), s(POINT[1])]}
        for name, paw, flip, at, more in (
                ('arm-swing-paw', 'below-lay-grip-1', True, PIN, {'note': 'over the pencil', **pinch, 'pencil': {'angle': '62 to 7'}}),
                ('arm-lay-paw', 'below-lay-paw-1', False, laid, {'note': 'over the pencil', **pinch, 'pencil': {'angle': LAID}}),
                ('arm-free', 'below-lay-open-2', False, laid, pinch)):
            if name in wanted:
                a = premul(cleaned(paw))
                yield name, onto(a[::-1].copy() if flip else a, arm, 'left'), L, at, more
        del arm
    if any(n in wanted for n in ('arm-carry', 'arm-thumb', 'arm-take', 'arm-thumb-take', 'arm-open', 'arm-smooth', 'arm-rest')):
        arm = whole('right')
        for state, paw, name in (('carry', 'below-leaf-pinch-1', 'arm-thumb'), ('take', 'below-leaf-near-2', 'arm-thumb-take')):
            if 'arm-' + state in wanted or name in wanted:
                rest, thumb = without_thumb(onto(premul(cleaned(paw)), arm, 'right'), state)
                yield 'arm-' + state, rest, R, HOLD, {'note': 'without the thumb'}
                yield name, thumb, (430, 1200, 1000, 1620), HOLD, {}
        for name, paw, at in (('arm-open', 'below-leaf-open-2', HOLD), ('arm-smooth', 'below-leaf-flat-1', (355, 1262))):
            if name in wanted:
                yield name, onto(premul(cleaned(paw)), arm, 'right'), R, at, {}
        yield 'arm-rest', arm, R, (370, 1290), {}


def small(a, box):
    x0, y0, x1, y1 = box
    b = a[y0:y1, x0:x1].copy()
    b[b[..., 3] < 12] = 0
    b = cv2.resize(b, (round((x1 - x0) * SMALLER), round((y1 - y0) * SMALLER)), interpolation=cv2.INTER_AREA).clip(0, 255)
    return Image.fromarray(plain(b))


NAMES = ['arm-write-paw', 'arm-write-thumb', 'arm-pencil', 'arm-swing-paw', 'arm-lay-paw', 'arm-free',
         'arm-carry', 'arm-thumb', 'arm-take', 'arm-thumb-take', 'arm-open', 'arm-smooth', 'arm-rest']

if __name__ == '__main__':
    out, wanted, told = sys.argv[1], sys.argv[2:] or NAMES, {}
    os.makedirs(out, exist_ok=True)
    for name, a, box, at, more in pictures(wanted):
        if name not in wanted:
            continue
        im = small(a, box)
        # the pencil is small and has the finest lines
        im.save(out + '/' + name + '.webp', quality=92 if name == 'arm-pencil' else 90, method=5, **({} if name == 'arm-pencil' else {'alpha_quality': 100}))
        told[name] = {'size': list(im.size), 'tip': [round(float(at[i] - box[i]) * SMALLER, 1) for i in (0, 1)], 'along': 0,
                      'scale': round(UNIT * SMALLER, 3), **more}
        print(name, *im.size, os.path.getsize(out + '/' + name + '.webp') // 1024, 'KB', flush=True)
    json.dump(told, open(out + '/arms.json', 'w'), indent=1)
