"""The camera plan of December 19, 2:32 AM, taken out of Ascent.blend as it was saved then.
Nothing is modelled here. Round tubes keep every second point of their centre line.

/Applications/Blender.app/Contents/MacOS/Blender -b working/september/blender/Ascent.blend \
  --python-exit-code 1 --python art/ending/pool/plan.py -- public/ending/pool/plan.bin
"""
import json
import struct
import sys

import bpy
from mathutils import Vector

out = sys.argv[sys.argv.index('--') + 1]
S, unit = 4.5, 5000
scene = bpy.data.scenes['ThroughThePool']
kinds = ['M_Brass', 'M_DarkSteel', 'M_Water', 'M_Wake', 'M_Fur', 'M_Ivory', 'M_Scarf']
back = lambda v: (v[0] / S, v[2] / S, -v[1] / S)
points, verts, faces = bytearray(), bytearray(), bytearray()
def put(to, p):
    to += struct.pack('<3h', *(round(x * unit) for x in p))
head = {'unit': unit, 'colors': [[round(c, 4) for c in bpy.data.materials[k].diffuse_color[:3]] for k in kinds],
        'tubes': [], 'world': [round(c, 4) for c in scene.world.color], 'exposure': round(scene.view_settings.exposure, 3)}
for name in ['Rail', 'Posts', 'Profile', 'Deck', 'Water', 'Pool centre', 'Underwater', 'Roof', 'Windows']:
    c = bpy.data.objects[name].data
    lines = [[back(p.co) for p in s.points] for s in c.splines]
    lines = [l[::2] if len(l) > 200 else l for l in lines]
    head['tubes'].append({'name': name, 'kind': kinds.index(c.materials[0].name), 'radius': round(c.bevel_depth / S, 5), 'lines': [len(l) for l in lines]})
    for l in lines:
        for p in l:
            put(points, p)
ob = bpy.data.objects['SK_Witness']
me = ob.data
me.calc_loop_triangles()
for v in me.vertices:
    put(verts, back(v.co))
kind = [kinds.index(m.name) for m in me.materials]
order = sorted(me.loop_triangles, key=lambda t: t.material_index)
for t in order:
    faces += struct.pack('<3H', *t.vertices)
head['figure'] = {'at': [round(x, 5) for x in back(ob.location)], 'verts': len(me.vertices),
                  'parts': [[kind[i], sum(t.material_index == i for t in order)] for i in range(len(kind))]}
cam = bpy.data.objects['CAM_ThroughPool']
head['fps'], head['lens'] = scene.render.fps, []
for f in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(f)
    m = cam.matrix_world
    q = m.to_quaternion()
    a = [x * S for x in back(q @ Vector((0, 0, -1)))]
    b = [x * S for x in back(q @ Vector((0, 1, 0)))]
    d = cam.data
    head['lens'].append([round(x, 5) for x in (*back(m.translation), *a, *b, d.lens / d.sensor_height, d.shift_x, d.shift_y)])
text = json.dumps(head, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(out, 'wb') as file:
    file.write(struct.pack('<I', len(text)) + text + points + verts + faces)
print('points', len(points) // 6, 'verts', len(verts) // 6, 'faces', len(faces) // 6, 'header', len(text))
