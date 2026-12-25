# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["numpy==2.2.6", "scipy==1.15.3", "pillow==11.3.0"]
# ///
"""Blow the glass torus for Birch and Swinnerton-Dyer.

An elliptic curve over the complex numbers is a torus. Trace one in glass in
the light of December’s library. donut.ts draws the curve's points over the
print using the same orthographic camera, so TILT and MINOR are shared with it.

The picture in the film was drawn before rays that only creep past the glass
stopped counting as hits. Its dark outline is a little wider than this one's.
"""
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage
from PIL import Image

TILT, MINOR = .66, .43
W, H, SPAN = 1500, 1060, 1.5
root = Path(__file__).resolve().parents[1]


def sdf(p):
    q = np.hypot(p[0], p[2])-1
    return np.hypot(q, p[1])-MINOR


def march(p, d, sign, far=4.6, steps=78):
    t = np.zeros(p.shape[1:])
    live = np.ones_like(t, bool)
    for _ in range(steps):
        s = sign*sdf(p+d*t)
        t = np.where(live, t+np.maximum(s, 2e-4), t)
        live &= (s > 4e-4) & (t < far)
    # A ray that is still on its way has not hit anything.
    return t, ~live & (t < far)


def normal(p):
    q = np.hypot(p[0], p[2])
    k = (q-1)/np.maximum(q, 1e-6)
    n = np.stack([p[0]*k, p[1], p[2]*k])
    return n/np.maximum(np.linalg.norm(n, axis=0), 1e-6)


def smooth(a, b, x):
    u = np.clip((x-a)/(b-a), 0, 1)
    return u*u*(3-2*u)


def hexa(s):
    return np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255


def room(d):
    """Tall windows at left, lamps on the shelves at right, a warm desk below."""
    x, y, z = d
    out = np.zeros((3,)+x.shape)
    sky = smooth(-.2, .95, y)
    out += (hexa('#0b2136')[:, None, None]*(1-sky)+hexa('#24566a')[:, None, None]*sky)
    # Three arched panes with glazing bars.
    a = np.arctan2(x, z)
    for c in (-1.2, -.78, -.36):
        u = (a-c)/.17
        top = .9-.13*u*u
        pane = smooth(1.02, .9, np.abs(u))*smooth(.16, .22, y)*smooth(top, top-.05, y)
        bar = np.maximum(smooth(.09, .04, np.abs(u)), smooth(.035, .015, np.abs(y-.52)))
        out += pane*(1-.72*bar)*hexa('#fff1cd')[:, None, None]*1.9
    for c, h in ((.72, .5), (1.18, .34), (1.5, .62)):
        r = np.hypot((a-c)*1.2, y-h)
        out += np.exp(-(r/.085)**2)*hexa('#ffc873')[:, None, None]*1.9
        out += np.exp(-(r/.3)**2)*hexa('#b56d2f')[:, None, None]*.33
    wood = smooth(-.05, -.75, y)
    out += wood*hexa('#d98436')[:, None, None]*.5
    return out


def main(scale):
    w, h = W*scale, H*scale
    x, y = np.meshgrid((np.arange(w)+.5-w/2)/(w/2)*SPAN, -(np.arange(h)+.5-h/2)/(w/2)*SPAN)
    cs, sn = np.cos(TILT), np.sin(TILT)
    # Screen right, screen up, and towards the lens, in the torus frame.
    up, eye = np.array([0, cs, -sn]), np.array([0, sn, cs])
    p0 = np.stack([x, y*up[1]+eye[1]*2.3, y*up[2]+eye[2]*2.3])
    d = -np.broadcast_to(eye[:, None, None], p0.shape)
    # Along the rim a ray creeps past the glass. It takes this many steps to tell
    # the ones that touch it from the ones that miss.
    t, hit = march(p0, d, 1, steps=400)
    p = p0+d*t
    n = normal(p)
    cosine = np.clip(-(d*n).sum(0), 0, 1)
    fres = .1+.9*(1-cosine)**3.3
    refl = d+2*cosine*n
    surface = room(refl)
    eta = 1/1.32
    k = np.sqrt(np.maximum(0, 1-eta*eta*(1-cosine**2)))
    bent = eta*d+(eta*cosine-k)*n
    bent /= np.linalg.norm(bent, axis=0)
    t2, _ = march(p-n*.004, bent, -1, 2.2)
    q = p+bent*t2
    m = -normal(q)
    cos2 = np.clip(-(bent*m).sum(0), 0, 1)
    inner = room(bent+2*cos2*m)
    # Longer paths through the glass hold more of its colour.
    depth = np.exp(-t2*1.35)
    tint = hexa('#073a55')[:, None, None]*(1-depth)+hexa('#45d3cb')[:, None, None]*depth
    lit = smooth(-.85, 1, .72*n[1]-.45*n[0]+.3*n[2])
    body = tint*(.1+.62*lit*lit)+inner*(.2+.75*(1-cos2)**1.4)
    # The key light gathers along the far inside of the rim, as it does in a lens.
    caustic = smooth(.25, 1, -(.72*m[1]-.45*m[0]))*depth
    glow = hexa('#6ff7df')[:, None, None]*(1-cosine)**2.1*.55+hexa('#ffd27e')[:, None, None]*caustic*.3
    colour = body*(1-fres)+surface*(fres*1.5+.16)+glow
    colour = 1-np.exp(-colour*1.7)
    colour = np.clip(colour, 0, 1)**1.3
    edge = smooth(.2, .03, cosine)
    colour = colour*(1-.86*edge)+hexa('#0a1d2c')[:, None, None]*.86*edge
    alpha = np.clip(.74+.3*fres+.55*edge+.25*(surface.mean(0)*fres > .4), 0, .985)*hit
    rgba = np.concatenate([colour*alpha, alpha[None]])
    rgba = rgba.reshape(4, H, scale, W, scale).mean((2, 4))
    a = np.maximum(rgba[3], 1e-5)
    out = np.dstack([*(rgba[:3]/a), rgba[3]])
    image = Image.fromarray((np.clip(out, 0, 1)*255+.5).astype('u1'))
    target = root/'public/december/torus.webp'
    image.save(target, quality=90, method=6, alpha_quality=100)
    image.save(target.with_suffix('.avif'), quality=82, speed=4, subsampling='4:4:4')
    print(target, image.size, target.stat().st_size)
    check = Image.new('RGBA', image.size, '#243140')
    check.alpha_composite(image)
    proof = root/'working/december/torus-check.jpg'
    proof.parent.mkdir(parents=True, exist_ok=True)
    check.convert('RGB').resize((W//2, H//2)).save(proof, quality=90)


if __name__ == '__main__':
    main(1 if '--draft' in sys.argv else 2)
