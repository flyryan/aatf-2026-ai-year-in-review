"""Camera study. Open a new background Blender session, never reset a live file."""
from pathlib import Path
from math import pi, cos, sin, tan
from mathutils import Quaternion, Vector, Matrix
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
# Separate, editable storyboard. Import the exact browser camera including
# the off-axis view that leaves room for text, then verify against a frame
# from the interactive scene. A rail and cupola study needs no baked light.
hall = json.loads((folder / 'camera.json').read_text())
study = scene
scene = bpy.data.scenes.new('LibraryFlight')
bpy.context.window.scene = scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
scene.world = study.world
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.resolution_x, scene.render.resolution_y = 960, 540
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.fps = 30
scene.frame_start = 1
scene.frame_end = len(hall['shots'])
scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.show_object_outline = False
scene.display.shading.background_type = 'WORLD'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = .65
rig = group('Tracking')
building = group('Rotunda')
gallery = metal('Gunmetal', (.062, .099, .136))


def rails(name, lines, color, rad):
    core = bpy.data.curves.new(name, 'CURVE')
    core.dimensions = '3D'
    core.bevel_depth = rad
    core.bevel_resolution = 1
    core.resolution_u = 1
    for line in lines:
        spline = core.splines.new('POLY')
        spline.points.add(len(line) - 1)
        spline.points.foreach_set('co', [s for p in line for s in (*p, 1)])
    core.materials.append(color)
    obj(building, name, core)


def ring(r, z):
    return [(r * sin(i*pi/100), -r*cos(i*pi/100), z) for i in range(201)]


R, H, dy = hall['radius'], hall['ceiling'], hall['floorHeight']
floors = [k*dy for k in range(hall['levels']+1)]
rails('Decks', [ring(21.26,z-.22) for z in floors], gallery, .36)
rails('Guards', [ring(20.95,z+y) for z in floors for y in (.04,.84)], metals[0], .046)
rails('Levels', [ring(R,z+.68*k) for z in floors[:-1] for k in range(1,6)], metals[2], .052)
rails('Pool', [ring(15.2,.01),ring(15.6,.01)], metals[0], .08)
rails('Ribs', [[(R*sin(a)*cos(i*pi/64),-R*cos(a)*cos(i*pi/64),H+12*sin(i*pi/64))
                for i in range(33)] for a in (k*pi/16 for k in range(32))],metals[1],.14)
rails('Lantern', [ring(R*cos(j*1.412/6), H+12*sin(j*1.412/6)) for j in range(1,7)], metals[0], .11)
rails('Piers', [[(21.925*sin(a),-21.925*cos(a),h) for h in (0,H)]
                for a in (k*2*pi/hall['bays'] for k in range(hall['bays']))], metals[2], .124)
dolly = camera('Follow_the_agents')
dolly.data.sensor_fit = 'VERTICAL'
dolly.data.sensor_height = 24
dolly.rotation_mode = 'QUATERNION'
scene.camera = dolly
last = None


def xyz(values):
    x, y, z = values
    return Vector((x, -z, y))


for frame, view in enumerate(hall['shots'], 1):
    pos = xyz(view['position'])
    fwd = (xyz(view['target'])-pos).normalized()
    a, p = view['heading'], view['pitch']
    up = xyz([-sin(p)*cos(a), cos(p), sin(p)*sin(a)])
    rotation = Matrix((fwd.cross(up), up, -fwd)).transposed().to_quaternion() @ Quaternion((0,0,1),view['roll'])
    if last and rotation.dot(last) < 0:
        rotation.negate()
    last = rotation
    dolly.location, dolly.rotation_quaternion = pos, rotation
    dolly.data.lens = 12/tan(view['fov']*pi/360)
    dolly.data.shift_x = -view['shiftX']*16/9
    dolly.data.shift_y = view['shiftY']
    for prop in ('location','rotation_quaternion'):
        dolly.keyframe_insert(data_path=prop,frame=frame)
    for prop in ('lens','shift_x','shift_y'):
        dolly.data.keyframe_insert(data_path=prop,frame=frame)
for t, name in ((10,'Follow'),(12,'Ignition'),(18.6,'The agents'),(23,'Messages'),(26.8,'Dive')):
    scene.timeline_markers.new(name,frame=round((t-8)*30)+1)
    scene.frame_set(round((t-8)*30)+1)
    sample = hall['shots'][scene.frame_current - 1]
    assert (dolly.location-xyz(sample['position'])).length < .0001
    scene.render.filepath = str(output / f'library-{t}.png')
    assert 'FINISHED' in bpy.ops.render.render(write_still=True)
scene.frame_set(319)
bpy.context.window.scene = study
bpy.data.orphans_purge(do_recursive=True)
bpy.context.preferences.filepaths.save_version=0
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'Observatory.blend'))
print(len(water.objects), 'paths', len(scene.objects), 'library objects')
