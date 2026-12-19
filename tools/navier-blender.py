"""Camera study. Open a new background Blender session, never reset a live file."""
from pathlib import Path
from math import pi, cos, sin
import json
import bpy

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use a fresh background Blender instance.")

root = Path(__file__).resolve().parents[1]
folder = root / "working/september/blender"
output = root / "working/qa/september"
scene = bpy.context.scene
scene.name = "NavierStokes"
for ob in list(scene.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.resolution_percentage = 100
scene.render.resolution_x = scene.render.resolution_y = 800
scene.render.fps = 30
scene.view_settings.view_transform = 'Standard'
scene.world.color = (.003, .006, .011)
sh = scene.display.shading
sh.light = "STUDIO"
sh.color_type = 'MATERIAL'
sh.show_object_outline = False
sh.show_shadows = False
sh.show_cavity = True
scene.view_settings.exposure=.78
sh.cavity_type='WORLD'
sh.show_specular_highlight = True
sh.background_type = 'WORLD'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'


def group(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col


def obj(parent, name, data):
    item = bpy.data.objects.new(name, data)
    parent.objects.link(item)
    return item


def metal(name, color):
    m = bpy.data.materials.new("M_" + name)
    m.diffuse_color = (*color, 1)
    m.roughness = .29
    m.metallic = .5
    return m


water = group('Flow')
rig = group('Cameras')
metals = [metal("Gold", (1.0, .59, .17)), metal("Honey", (.77, .285, .043)),
          metal("Copper", (.38, .098, .018)), metal("Ivory", (1, .81, .45))]
model = json.loads((folder / 'streams.json').read_text())
angle = model['elevation']
for i, item in enumerate(model['streams']):
    curve = bpy.data.curves.new(f'Path_{i:03}', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = 1
    curve.bevel_resolution = 1
    curve.resolution_u = 1
    curve.use_fill_caps = True
    sp = curve.splines.new('POLY')
    pts = item['points']
    sp.points.add(len(pts) - 1)
    sp.points.foreach_set('co', [v for x, y, z, r in pts for v in (x, y, z, 1.)])
    sp.points.foreach_set('radius', [max(.00007, p[3]) for p in pts])
    label = ['Inflow', 'Lift', 'Axis'][item['family']]
    curve.materials.append(metals[3 if item['hue'] > .86 else item['family']])
    obj(water, f'{label}_{i:03}', curve)


def camera(name):
    c = obj(rig, name, bpy.data.cameras.new(name))
    c.data.clip_start = .02
    c.data.clip_end = 180
    return c


face = camera('FlowStudy')
face.location = (0, -26 * cos(angle), 26 * sin(angle))
face.rotation_euler = (pi / 2 - angle, 0, 0)
face.data.type = 'ORTHO'
face.data.ortho_scale = 11.18
scene.camera = face
scene.render.filepath = str(output / 'flow.png')
bpy.context.view_layer.update()
assert 'FINISHED' in bpy.ops.render.render(write_still=True)
bpy.data.orphans_purge(do_recursive=True)
bpy.context.preferences.filepaths.save_version=0
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'Observatory.blend'))
print(len(water.objects), 'paths', len(scene.objects), 'objects')
