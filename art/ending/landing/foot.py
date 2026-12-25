"""Where the right wall meets the floor. The night painting has that line where the measured room has it; the one by lamp
had it up to 130 units higher, and in the night painting the wall's colour ended there too. The wall is drawn down to the
one line in both, so that nothing moves when the lamp goes out. The desk's far leg stands before it and stays.
Used by empty.py (needs numpy, scipy)."""
import numpy as np
from scipy import ndimage as nd

# In units of the room: a point on the line and how steeply it falls. PAINTED: where the wall's
# colour ended.
PAINTED, FOOT = (1080, 666, .3817), (1080, 750, .4806)
LEG = 995, 1062                        # the far leg: from, to
DESK = (700, 521, -.3033)              # the lower side of the desk's front edge
UNDER = 500                            # below the window sill the wall is even


def at(line, x):
    return line[1] + line[2] * (x - line[0])


def footed(picture, night, wide, left, top):
    """picture: the room in float, `wide` units of it, beginning at left, top. night: the one that has the line."""
    h, w = picture.shape[:2]
    k = w / wide
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = x / k + left, y / k + top
    was, foot = at(PAINTED, x), at(FOOT, x)
    out = picture.copy()
    # right of the leg: the wall, a little longer than it was
    from_ = UNDER + (y - UNDER) * (was - 9 - UNDER) / (foot - 3 - UNDER)
    wall = np.stack([nd.map_coordinates(picture[..., c], [(from_ - top) * k, (x - left) * k], order=1, mode='nearest') for c in range(3)], -1)
    soft = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)
    there = soft(x, LEG[1], LEG[1] + 2) * soft(y, UNDER, UNDER + 14) * soft(foot - 2 - y, 0, 1.5)
    out += (wall - out) * there[..., None]
    # left of the leg, below the desk, the night's painting is right as it is
    near = soft(x, 700, 780) * (1 - soft(x, LEG[0] - 5, LEG[0])) * soft(y - at(DESK, x), 6, 14) * (1 - soft(y - foot, 14, 40))
    tone = lambda v: nd.gaussian_filter(v, (16 * k, 16 * k, 0))
    if picture is not night:
        out += (night * np.clip((tone(picture) + 1) / (tone(night) + 1), .7, 1.4) - out) * near[..., None]
        # the line itself, as dark as it is by night
        beside = np.maximum(nd.percentile_filter(night[..., 1], 70, size=(round(13 * k), 1)), 1)
        line = np.clip(night[..., 1] / beside, .2, 1)
        on = soft(x, LEG[1], LEG[1] + 2) * (1 - soft(np.abs(y - foot), 4, 6))
        out *= (1 - on * (1 - line))[..., None]
    return out.clip(0, 255)
