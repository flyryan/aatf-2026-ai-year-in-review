"""Build the singing whale, save the Blender source and pack its ring meshes.

Run headless from the repo root with a clean scene, e.g.
blender -b --factory-startup --python-exit-code 1 -P tools/astra/humpback.py -- --proof

A one-metre scene. X runs from flukes to rostrum. The source tuples here
use film coordinates (Y up, Z toward camera). The Blender scene is Z up.
The moving creature takes its neutral shape directly from the Blender
meshes. Loop order also supplies a coordinate for the moving light.
"""
import base64
import json
import random
import struct
import sys
from math import cos, sin, exp, pi, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

if not bpy.app.background or bpy.data.filepath or bpy.app.version < (4, 5, 0):
    raise RuntimeError("Use a new headless Blender 4.5+ session.")

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'working/december/astra/model'
WORK.mkdir(exist_ok=True, parents=True)
OUT = ROOT / 'art/astra/humpback.json'
SCALE = 3600
RNG = random.Random(20261211)
sc = bpy.context.scene
sc.name = 'Cantabile'
sc.unit_settings.system = 'METRIC'
sc.unit_settings.scale_length = 1.0
for ob in list(sc.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for collection in list(bpy.data.collections):
    bpy.data.collections.remove(collection)
bpy.data.orphans_purge(do_recursive=True)


def folder(name):
    group = bpy.data.collections.new(name)
    sc.collection.children.link(group)
    return group


body = folder('Humpback')
marks = folder('Rostrum and eyes')
stage = folder('Portrait rig')
creature = {'units': SCALE, 'forms': [], 'marks': []}


def paint(name, rgb, spec=.39, metallic=.15):
    m = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0):
        m.use_nodes = True
    m.diffuse_color = (*rgb, 1)
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = m.diffuse_color
    p.inputs['Roughness'].default_value = spec
    p.inputs['Metallic'].default_value = metallic
    return m


sea = paint('Starling blue', (.036, .132, .175))
deep = paint('Night blue', (.007, .024, .045))
chin = paint('Shell', (.731, .614, .461))
ice = paint('Ice', (.31, .576, .742))
dark = paint('Obsidian', (.0015, .0017, .0023), .17, .48)
amber = paint('Honey', (.665, .265, .037), .27, .5)
fleck = paint('Moon', (.895, .902, .835), .11)
swatches = [sea, deep, chin, ice, dark, amber, fleck]


def ease(a, b, x):
    u = min(1, max(0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def profile(knots, x):
    """Monotone cubics through measured stations. No turning at a thin tip."""
    i = 0
    while i < len(knots) - 2 and knots[i + 1][0] < x:
        i += 1
    p, q = knots[max(0, i - 1)], knots[min(len(knots) - 1, i + 2)]
    a, b = knots[i:i + 2]
    h = b[0] - a[0]
    t = min(1, max(0, (x - a[0]) / h))
    result = []
    for j in range(1, len(a)):
        m = (b[j] - a[j]) / h

        def tangent(r, s):
            if s[0] == r[0]:
                return m
            n = (s[j] - r[j]) / (s[0] - r[0])
            return 2 * n * m / (n + m) if n * m > 0 else 0

        value = a[j] + (b[j] - a[j]) * t * t * (3 - 2 * t)
        value += h * (t * (1 - t)**2 * tangent(p, a) - t*t * (1 - t) * tangent(b, q))
        result.append(value)
    return result


def to_blender(v):
    return Vector((v[0], -v[2], v[1]))


def to_film(v):
    return [v.x, v.z, -v.y]


def shell(name, part, rows, sides, fn, color, mark=None):
    """Closed poles at each end. Row 1...rows-1 are closed rings."""
    points = [fn(0, 0)]
    faces, colors = [], []
    for row in range(1, rows):
        for k in range(sides):
            points.append(fn(row / rows, tau * k / sides))
    points.append(fn(1, 0))
    last = len(points) - 1
    for row in range(rows):
        off = 1 + sides * (row - 1)
        for k in range(sides):
            i, j = off + k, off + (k + 1) % sides
            if row == 0:
                faces.append([0, j+sides, i+sides])
            elif row == rows-1:
                faces.append([i, j, last])
            else:
                faces.append([i, j, j+sides, i+sides])
            colors.append(color((row+.5)/rows, tau*(k+.5)/sides))

    # Origins belong to the parts so an artist can inspect the rig in
    # isolation. The exchange mesh always reads final object coordinates.
    origin = to_blender(points[0]).lerp(to_blender(points[-1]), .5)
    mesh = bpy.data.meshes.new(name + ' shell')
    mesh.from_pydata([to_blender(p)-origin for p in points], [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    flipped = bm.calc_volume(signed=True) < 0
    if flipped:
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges), name
    assert bm.calc_volume(signed=True) > 0, name
    bm.free()
    assert not mesh.validate(verbose=True), name

    node = bpy.data.objects.new(name, mesh)
    (marks if mark else body).objects.link(node)
    node.location = origin
    palette = sorted(set(colors))
    for key in palette:
        mesh.materials.append(swatches[key])
    uv = mesh.uv_layers.new(name='Stream')
    for poly, tint in zip(mesh.polygons, colors):
        poly.use_smooth = True
        poly.material_index = palette.index(tint)
        base = (poly.index % sides)
        for loop in poly.loop_indices:
            v = mesh.loops[loop].vertex_index
            if v == 0 or v == last:
                coord = ((base+.5)/sides, int(v == last))
            else:
                j, k = divmod(v-1, sides)
                coord = (1 if k == 0 and base > 0 else k/sides, (j+1)/rows)
            uv.data[loop].uv = coord
    mesh.update()
    node['voice'] = part
    if mark:
        creature['marks'].append([part, *[round(q, 5) for q in mark]])
    else:
        vals = [round(SCALE * q) for v in mesh.vertices for q in to_film(v.co + origin)]
        assert len(set(zip(vals[::3], vals[1::3], vals[2::3]))) == len(mesh.vertices), name
        packed = struct.pack(f'<{len(vals)}h', *vals)
        creature['forms'].append(dict(name=name, part=part, rows=rows, sides=sides, flip=flipped,
                                      vertices=base64.b64encode(packed).decode('ascii')))
    return node


# Longitudinal stations: x, centreline height, half depth, half beam.
# Slightly flattened spoon at the jaw, full throat, high knuckle before
# the caudal peduncle and an elliptic, narrow section just before the tail.
outline = [
    (-7.062, .042, 0, 0), (-6.906, .057, .149, .165), (-6.48, .067, .293, .245),
    (-5.81, .094, .426, .256), (-5.17, .169, .546, .321), (-4.42, .202, .713, .429),
    (-3.47, .167, .936, .649), (-2.63, .121, 1.115, .831), (-1.52, .067, 1.305, 1.164),
    (-.664, -.046, 1.462, 1.386), (.54, -.072, 1.595, 1.487), (1.653, -.027, 1.682, 1.56),
    (2.78, -.075, 1.604, 1.482), (3.58, -.086, 1.451, 1.387), (4.39, -.129, 1.278, 1.293),
    (5.13, -.172, 1.063, 1.153), (5.93, -.134, .887, 1.02), (6.51, -.072, .74, .838),
    (6.91, -.061, .601, .63), (7.17, -.067, .462, .457), (7.34, -.067, .273, .248),
    (7.398, -.064, .147, .142), (7.419, -.061, 0, 0),
]


def station(s):
    return outline[0][0]+(outline[-1][0]-outline[0][0])*(.09*s+.455-.455*cos(pi*s))


def lip(x):
    return 1.461-.369*exp(-((x-4.9)/.785)**2)+.061*sin(x*1.18)


def hull(x, theta):
    h, depth, width = profile(outline, x)
    theta = abs((theta + pi) % tau - pi)
    nose = ease(2.86, 4.26, x) * ease(7.414, 7.24, x)
    q = theta-lip(x)
    # The lower jaw sits proud of the mouth and turns up at its corner.
    jaw = nose * (.071*exp(-((q-.132)/.127)**2)-.036*exp(-(q/.049)**2))
    jaw += .044 * nose * exp(-((q+.114)/.175)**2)
    throat = ease(-2.17, 1.37, x) * ease(7.37, 6.43, x) * ease(1.784, 2.06, theta)
    pleat = (.5+.5*cos(theta*32 + .06*sin(.862*x)))**3
    fold = .037*pleat*throat
    brow = .049 * exp(-((x-3.81)/.391)**2-((theta-1.094)/.058)**2)
    radius = 1+jaw-fold+brow
    return h+depth*radius*cos(theta), width*radius*sin(theta)


def flank(u, a):
    x = station(u)
    h, w = hull(x, a)
    return x, h, w if a < pi else -w


def coat(u, a):
    x = station(u)
    b = abs((a+pi) % tau - pi)
    if 3.65 < x < 7.374 and abs(b-lip(x)) < .036:
        return 1
    if b > 1.96-.181*ease(3.18, 6.01, x):
        return 2 if x > -2.044 else 3
    return 0


def pectoral(s, a, sign):
    # A tapered foil swept out from inside the shoulder. Small knobs
    # on the leading edge go round the tip, away from the trailing edge.
    u = .5 - .5*cos(pi*s)
    chord, thick = profile([(0, 0, 0), (.035, .469, .309), (.164, .605, .23),
                            (.385, .572, .154), (.65, .457, .113), (.9, .268, .068),
                            (.984, .106, .047), (1, 0, 0)], u)
    sweep = .521+.404*u
    x = 2.405-2.648*u**1.38-.535*u**4
    h = -.334-.985*u-.365*sin(pi*u)
    w = 1.186+3.806*u-.442*u*u
    bumps = (.5+.5*cos(10.71*tau*(u+.087*u*u)))**3
    bulge = ease(.121, .33, u)*ease(.976, .891, u)*max(0, sin(a))**5*bumps
    edge = chord*(sin(a)+.177*bulge)
    v = thick*cos(a)*(.97+.21*sin(a))-.047*chord*sin(a)**2
    return x+cos(sweep)*edge, h+v+edge*.12, sign*(w+sin(sweep)*edge)


def flipper(s, a):
    u = .5-.5*cos(pi*s)
    return 3 if u > .78 or (u > .16 and cos(a) < -.41) else 0


def fluke(s, a):
    d = (2*s-1)*.041-.959*cos(pi*s)
    v = abs(d)
    lead, trail, height, deep = profile([
        (0, -6.138, -7.043, -.044, .204), (.098, -6.16, -7.617, -.029, .189),
        (.34, -6.425, -7.692, -.037, .165), (.62, -6.925, -7.836, .036, .127),
        (.834, -7.55, -8.117, .112, .093), (.96, -8.207, -8.535, .228, .054),
        (1, -8.56, -8.56, .267, 0)
    ], v)
    # Round the very ends of the flukes. Pointed cone tips make opposing
    # normals meet at a shared pole when a fin flexes under a hard light.
    if v > .96:
        round_tip = max(0., 1.-((v-.96)/.04)**2)**.5
        middle = .5*(lead+trail)
        lead, trail = middle+.164*round_tip, middle-.164*round_tip
        deep = .054*round_tip
    trail += .041*(cos(v*62)**4)*ease(.052, .134, v)*ease(.975, .737, v)
    x = (lead+trail)/2 + (lead-trail)*sin(a)*.5
    h = height+deep*cos(a)*(1+.16*sin(a))+.113*(x-.5*(lead+trail))
    return x, h, 3.338*d


def dorsal(s, a):
    d = .5-.5*cos(pi*s)
    width, thick = profile([(0, 0, 0), (.094, 1.175, .286), (.23, 1.25, .285),
                            (.38, 1.08, .225), (.63, .461, .097), (.92, .15, .051), (1, 0, 0)], d)
    if d > .92:
        round_tip = max(0., 1.-((d-.92)/.08)**2)**.5
        width, thick = .15*round_tip, .051*round_tip
    x = -2.89-.248*d-.472*d**4+width*cos(a)
    return x, .729+1.034*d+.071*cos(a)*width, sin(a)*thick


def oval(name, part, xyz, scale, shade):
    x, h, w = xyz
    a, b, c = scale

    def bead(u, v):
        return x+a*sin(pi*u)*cos(v), h+b*cos(pi*u), w+c*sin(pi*u)*sin(v)

    nr, nc = (10, 21) if part > 5 else (6, 10)
    shell(name, part, nr, nc, bead, lambda *args: shade, [*xyz, *scale])


def features():
    for sign, side in [(1, 'Near'), (-1, 'Far')]:
        x = 3.837
        z, w = hull(x, 1.218)
        for label, code, size, offset, tint in [
            ('Lid', 6, (.276, .151, .075), (0, .005, -.015), 1),
            ('Eye', 7, (.156, .102, .065), (.012, 0, .029), 5),
            ('Pupil', 8, (.117, .093, .043), (.024, 0, .064), 4),
            ('Glint', 9, (.031, .031, .021), (.066, .032, .104), 6),
            ('Spark', 10, (.014, .014, .011), (-.036, -.037, .097), 6)
        ]:
            du, dv, dw = offset
            oval(side+' '+label, code, (x+du, z+dv, sign*(w+dw)), size, tint)
        for i in range(11):
            x = 4.434+.266*i
            a = .757+.142*sin(1.617*i)+.24*RNG.random()
            z, w = hull(x, a)
            r = .042+.043*RNG.random()
            oval(f'{side} ridge {i:02}', 5, (x, z, sign*w), (1.29*r, r, r), 3)
        for i in range(7):
            x = 5.667+.231*i
            a = 1.866+.17*RNG.random()
            z, w = hull(x, a)
            r = .039+.038*RNG.random()
            oval(f'{side} chin {i:02}', 5, (x, z, sign*w), (1.21*r, r, r), 2)
    for i in range(7):
        x = 4.638+i*.441
        z, w = hull(x, .036*sin(i*4.056))
        r = .059+RNG.random()*.028
        oval(f'Median {i:02}', 5, (x, z, w), (1.65*r, r, r), 3)


shell('Singer', 0, 129, 128, flank, coat)
shell('Starboard fin', 1, 79, 24, lambda s, a: pectoral(s, a, 1), flipper)
shell('Port fin', 2, 79, 24, lambda s, a: pectoral(s, a, -1), flipper)
shell('Flukes', 3, 105, 24, fluke, lambda u, a: 0 if cos(a) > 0 else 3)
shell('Dorsal', 4, 32, 20, dorsal, lambda *p: 0)
features()
OUT.write_text(json.dumps(creature, ensure_ascii=False, indent=1)+'\n')

# A neutral lighting stage for silhouettes, texture continuity and fin
# clearance. The city, movement and starlight are in the WebGL renderer.
sc.render.engine = 'CYCLES'
sc.cycles.samples = 10
sc.cycles.use_denoising = True
sc.render.resolution_x = 1184
sc.render.resolution_y = 666
sc.render.resolution_percentage = 100
sc.render.image_settings.media_type = 'IMAGE'
sc.render.image_settings.file_format = 'PNG'
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
if bpy.app.version < (5, 0, 0):
    sc.world.use_nodes = True
env = sc.world.node_tree.nodes.get('Background')
env.inputs[0].default_value = (.047, .079, .147, 1)
env.inputs[1].default_value = .741


def at(ob, location, target):
    ob.location = Vector(location)
    ob.rotation_euler = (Vector(target) - ob.location).to_track_quat('-Z', 'Y').to_euler()


def softbox(name, watts, color, size, location, target=(0, 0, 0)):
    light = bpy.data.lights.new(name, type='AREA')
    light.energy = watts
    light.color = color
    light.shape = 'DISK'
    light.size = size
    ob = bpy.data.objects.new(name, light)
    stage.objects.link(ob)
    at(ob, location, target)


softbox('Window', 4780, (.847, .939, 1.), 9, (6, -7, 8))
softbox('Twilight', 2970, (.284, .631, 1.), 10.3, (-7, -4, -.7))
softbox('Sodium rim', 5480, (1., .591, .223), 7., (3.1, 5.2, 3.8))
softbox('Harbour', 2610, (.334, .739, 1.), 9., (4, .61, -7.03))
camera = bpy.data.cameras.new('Studio 65')
cam = bpy.data.objects.new('Proof camera', camera)
stage.objects.link(cam)
camera.lens = 65.
sc.camera = cam
views = {
    'broadside': ((2.46, -35.35, -1), (-.593, 0, 0)),
    'bank': ((18.66, -24.52, 8.), (.41, 0, -.178)),
    'belly': ((3.72, -24.33, -25.64), (-.68, 0, -.032)),
    'crown': ((2.71, -7.33, 35.43), (-.443, 0, -.4)),
}
at(cam, *views['broadside'])
sc.render.fps = 60
sc.render.filepath = '//broadside.png'
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'Cantabile.blend'), compress=True)
if '--proof' in sys.argv:
    for name, view in views.items():
        at(cam, *view)
        sc.render.filepath = str(WORK/f'{name}.png')
        bpy.ops.render.render(write_still=True)
print(f'{len(body.objects)} main surfaces. {len(marks.objects)} features. Packed {OUT.stat().st_size} bytes.')
