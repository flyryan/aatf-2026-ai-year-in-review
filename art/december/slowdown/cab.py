"""September's cab at night, out of September's own painting. No model paints here.

  python3 art/december/slowdown/cab.py      (needs pillow, numpy and scipy)

cab-night   the room by night, the glass cut out
cab-right, cab-middle, cab-left   what a lamp beside the track adds to it through each window
cab-ember   what the brake sparks add, from below the side window
The lights are added to the room, so black means nothing.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
out = os.path.join(root, 'public/december/slowdown')
im = Image.open(os.path.join(root, 'public/september/cab.webp')).convert('RGB')
W, H = im.size
src = np.asarray(im).astype(np.float32) / 255
lin = np.where(src <= .04045, src / 12.92, ((src + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - .055)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# The three panes, traced on the painting. The ink around them is the edge.
panes = {
    'left': [(669, 600), (669, 215), (676, 200), (692, 191), (722, 198), (766, 218), (812, 247), (855, 285), (890, 325), (922, 371), (946, 421), (965, 473), (975, 521), (977, 550), (971, 570), (955, 584), (930, 594), (690, 605), (676, 604)],
    'middle': [(927, 244), (929, 234), (941, 227), (1225, 130), (1242, 137), (1255, 155), (1273, 182), (1296, 220), (1318, 265), (1341, 320), (1360, 385), (1373, 450), (1381, 510), (1385, 552), (1381, 571), (1367, 580), (1290, 573), (1190, 563), (1080, 554), (1062, 548), (1050, 534), (1042, 505), (1030, 460), (1017, 420), (1002, 380), (985, 345), (965, 310), (945, 280), (930, 256)],
    'right': [(1326, 108), (1333, 96), (1345, 90), (1460, 47), (1600, 1), (1605, -30), (1830, -30), (1830, 0), (1850, 45), (1868, 100), (1885, 170), (1902, 245), (1915, 320), (1925, 390), (1932, 465), (1936, 540), (1936, 590), (1932, 615), (1915, 626), (1860, 622), (1710, 606), (1580, 594), (1495, 588), (1481, 583), (1468, 570), (1460, 550), (1452, 497), (1443, 453), (1435, 410), (1425, 370), (1414, 330), (1403, 297), (1392, 263), (1378, 227), (1363, 193), (1347, 162), (1333, 140), (1327, 126)],
}
def smoothed(points, fine=8):
    """The same outline without corners: a closed curve through every point."""
    p = np.array(points, float); n = len(p); u = np.linspace(0, 1, fine, endpoint=False)[:, None]
    parts = []
    for i in range(n):
        a, b, c, d = (p[(i + k) % n] for k in (-1, 0, 1, 2))
        parts.append(b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))))
    return [tuple(q) for q in np.concatenate(parts)]
m = Image.new('L', (W * 3, H * 3))
for points in panes.values(): ImageDraw.Draw(m).polygon([(x * 3 + 1, y * 3 + 1) for x, y in smoothed(points)], fill=255)
hole = np.asarray(m.resize((W, H), Image.BOX)).astype(np.float32) / 255
hole = smooth(.12, .78, nd.gaussian_filter(hole, .9))
if '--mask' in sys.argv:
    show = src.copy(); show[..., 0] = np.maximum(show[..., 0], hole); show[..., 1] *= 1 - .6 * hole
    Image.fromarray((show * 255).astype(np.uint8)).save(sys.argv[-1]); sys.exit()

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) * 600 / W
near = lambda x, y, rx, ry: np.exp(-(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2))
grey = (lin @ np.array([.2126, .7152, .0722], np.float32))[..., None]
# Where the evening sun lay on the painting, light from outside lies at night.
lit = smooth(.02, .22, grey[..., 0])[..., None]
cool = lin * .45 + grey * .55
night = cool * np.array([.50, .74, 1.12]) * .19 / (1 + 2.2 * grey)
# Snow in the headlamp throws its light back through the big window.
away = np.maximum(near(500, 130, 150, 120), .5 * near(330, 150, 130, 80))[..., None]
night += cool * lit * np.array([.66, .92, 1.16]) * .34 * away
# The small lamp of the gauge.
night += lin * np.array([1.5, .92, .46]) * (1.05 * near(407, 262, 72, 52) + .22 * near(380, 250, 150, 90))[..., None]
# The signal lamps on the walls burn on their own.
own = np.maximum.reduce([near(598, 128, 11, 16), near(598, 182, 11, 16), near(1, 187, 7, 8)])[..., None]
night = night * (1 - own) + lin * .8 * own
base = srgb(night)

os.makedirs(out, exist_ok=True)
def save(name, a, width, q):
    pic = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    if width != W: pic = pic.resize((width, round(width * H / W)), Image.LANCZOS)
    pic.save(f'{out}/{name}.webp', quality=q, method=6, alpha_quality=95)
    pic.save(f'{out}/{name}.avif', quality=q - 12, speed=4, subsampling='4:4:4')
    print(name, pic.size, os.path.getsize(f'{out}/{name}.webp'), os.path.getsize(f'{out}/{name}.avif'))
# Under the glass the color runs on, so that no light seam shows at the edge.
idx = nd.distance_transform_edt(hole > .02, return_distances=False, return_indices=True)
filled = base[idx[0], idx[1]]
save('cab-night', np.dstack([filled, 1 - hole]), W, 93)

solid = (1 - smooth(.0, .5, hole))[..., None]
def light(name, tint, where, gain):
    full = srgb(night + lin * (.25 + .75 * lit) * np.array(tint) * gain * where[..., None])
    save('cab-' + name, (full - base) * solid, W // 2, 86)
sodium = (1.22, .86, .50)
parts = [near(520, 170, 120, 170), near(350, 170, 105, 170), near(190, 190, 125, 190)]
total = sum(parts) + .25
for name, part in zip(('right', 'middle', 'left'), parts): light(name, sodium, part / total, 1.9)
light('ember', (1.7, .62, .16), np.maximum(near(235, 150, 85, 95), .8 * near(120, 170, 110, 120)), 1.7)
