"""The dark glass of the monitor mirrors a window. In May's room that one was on the left; here it stands in the wall on
the right, so the glass is turned about its own middle, in its own perspective. Its frame and the ink around it stay.
Used by empty.py (needs numpy, opencv)."""
import cv2
import numpy as np

# The corners of the glass in units of the room, from the upper left one around, and how full its corners are.
CORNERS = np.float32([[277.6, 127.6], [509.0, 117.8], [521.6, 304.6], [288.6, 332.6]])
FULL = 6.0


def mirrored(picture, wide, x, y, lamp=None, corners=CORNERS):
    """picture: the room in float, `wide` units of it, beginning at x, y; the same with the glass turned. lamp: what the
    lamp adds to the glass, in long soft shapes; that one stands where it stood, and its glow stays where it is."""
    h, w = picture.shape[:2]
    k = w / wide
    quad = (corners - np.float32([x, y])) * k
    square = np.float32([[0, 0], [1, 0], [1, 1], [0, 1]])
    into, back = cv2.getPerspectiveTransform(quad, square), cv2.getPerspectiveTransform(square, quad)
    # only the box around the glass is touched
    (l, t), (r, b) = (np.maximum(quad.min(0) - 8, 0)).astype(int), (quad.max(0) + 9).astype(int)
    Y, X = np.mgrid[t:b, l:r].astype(np.float32)
    q = into @ np.stack([X.ravel(), Y.ravel(), np.ones(X.size, np.float32)])
    u, v = q[0] / q[2], q[1] / q[2]
    p = back @ np.stack([1 - u, v, np.ones_like(u)])
    mx, my = ((p[i] / p[2]).reshape(X.shape).astype(np.float32) for i in (0, 1))
    own = 0 if lamp is None else lamp
    turned = cv2.remap(np.ascontiguousarray(picture - own), mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    if lamp is not None:
        turned = turned + lamp[t:b, l:r]
    rim = (np.abs(2 * u - 1) ** FULL + np.abs(2 * v - 1) ** FULL) ** (1 / FULL)
    inside = np.clip((.985 - rim) / .025, 0, 1).reshape(X.shape + (1,))
    inside = inside * inside * (3 - 2 * inside)
    out = picture.copy()
    out[t:b, l:r] = out[t:b, l:r] * (1 - inside) + turned * inside
    return out.clip(0, 255)
