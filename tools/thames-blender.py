"""Blender camera study for the August / September shot.
node tools/thames-camera.mjs
blender -b --factory-startup --python-exit-code 1 -P tools/thames-blender.py [-- --proof]
"""
import bpy
import bmesh
import json
import sys
from math import pi
from mathutils import Vector, Quaternion
from pathlib import Path

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use a clean, headless session.")
root = Path(__file__).resolve().parents[1]
assets = root / 'working/september/blender'
qa = root / 'working/qa/september/thames-modelling'
qa.mkdir(parents=True, exist_ok=True)
motion = json.loads((assets/'thames.json').read_text())
scene = bpy.context.scene
for ob in list(scene.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
scene.name = 'Under Tower Bridge'
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.fps = motion['fps']
scene.render.resolution_x, scene.render.resolution_y = motion['width'], motion['height']
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
scene.world.color = (.89, .70, .485)
sh = scene.display.shading
sh.light, sh.color_type = 'STUDIO', 'MATERIAL'
sh.show_object_outline = False
sh.show_cavity = True
sh.cavity_type = 'WORLD'
sh.show_shadows = False
sh.background_type = 'WORLD'
scene.view_settings.exposure = .41
scene.frame_start, scene.frame_end = 1, len(motion['frames'])


def swatch(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    return mat


stone = swatch('Honey limestone', (.54,.374,.226))
roof = swatch('Slate', (.055,.078,.12))
steel = swatch('Blue enamel', (.068,.245,.36))
blue = swatch('Water', (.123,.298,.37))
red = swatch('Vermilion paper', (.913,.037,.006))
dark = swatch('Keel', (.215,.008,.004))


def add(name, data):
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    return o


def mesh(name, verts, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.materials.append(mat)
    data.update()
    return add(name, data)


def form(name, x, y, low, high, w, d, mat, taper=1):
    corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
    pts = [(x+u*w*k/2,y+v*d*k/2,z) for z,k in [(low,1),(high,taper)] for u,v in corners]
    faces = [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]
    return mesh(name,pts,faces,mat)


def bar(name,a,b,r,mat):
    a,b = Vector(a),Vector(b)
    length=(b-a).length
    item = form(name,0,0,-length/2,length/2,r,r,mat)
    item.location=(a+b)*.5
    item.rotation_mode='QUATERNION'
    item.rotation_quaternion=(b-a).to_track_quat('Z','Y')
    return item


px = motion['pierX']
slab = motion['slab']
half = motion['deckHalfWidth']
form('Thames',0,0,-2,0,1600,3250,blue)
for side in (-1,1):
    x = side*px
    form('Pier',x,0,-.4,slab-.23,34,34,stone,.89)
    form('Belfry',x,0,slab-.42,48.5,16.8,19.8,stone)
    form('Spire',x,0,48.41,64,16.84,19.83,roof,.24)
    for j in (-1,1):
        for k in (-1,1):
            xx,yy=x+j*7.29,k*8.65
            form('Turret',xx,yy,slab-.56,51.2,3.47,3.62,stone)
            form('Cap',xx,yy,51.1,59.7,3.8,3.96,roof,.04)
    for i in range(-9,16):
        form('Quay',side*192,i*77,-.2,17+11*((i*31)%7)/6,61,76.97,stone)
    for y in (-half,half):
        for i in range(12):
            def cable(s):
                return (side*(px+8+s*111),y,15+28*(1-s)**2)
            bar('Suspension',cable(i/12),cable((i+1)/12),.964,steel)
            X,Y,Z=cable(i/12)
            bar('Hanger',(X,Y,Z),(X,Y,slab-.06),.36,steel)
        for i in range(8):
            def soffit(s):
                return (side*s*31,y,9.57-5*s*s)
            bar('Arch',soffit(i/8),soffit((i+1)/8),.67,steel)
            X,Y,Z=soffit((i+1)/8)
            bar('Brace',(X,Y,Z),(X,Y,slab-.23),.46,steel)
form('Roadway',0,0,slab-1.12,slab,376,2*half,steel)
form('High walkways',0,0,39.2,41.78,85,14,steel)
for i in range(-6,7):
    form('Floor beams',0,i*1.6,10.71,11.62,62,.7,roof)

# Creased sheet with two separate wing planes. Local X is its nose, Y up.
s=motion['wing']
points=[(.664,0,0),(-.454,-.196,0),(-.478,-.012,-.038),(-.536,.105,-.438),
        (-.478,-.012,.038),(-.536,.105,.438)]
plane = mesh('Folded dart',[tuple(x*s for x in p) for p in points],
             [(0,1,2),(0,2,3),(0,4,1),(0,5,4)],red)
plane.data.materials.append(dark)
for ix in (0,2):
    plane.data.polygons[ix].material_index=1
sheet = plane.modifiers.new('Paper thickness','SOLIDIFY')
sheet.thickness=.003
sheet.offset=0
cam = add('Follow the dart',bpy.data.cameras.new('Thames lens'))
cam.data.clip_start = .095
cam.data.clip_end = 2900
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 24
scene.camera = cam
basis = Quaternion((1,0,0),pi*.5)


def pose(o, xyz, quat, frame):
    o.location = basis @ Vector(xyz)
    x,y,z,w = quat
    o.rotation_mode = 'QUATERNION'
    q=basis @ Quaternion((w,x,y,z))
    if frame>1 and q.dot(o.rotation_quaternion)<0:
        q.negate()
    o.rotation_quaternion = q
    for prop in ('location','rotation_quaternion'):
        o.keyframe_insert(data_path=prop,frame=frame)


for frame,p in enumerate(motion['frames'],1):
    pose(cam,p['eye'],p['look'],frame)
    pose(plane,p['paper'],p['point'],frame)
    cam.data.lens=p['lens']
    cam.data.shift_x,cam.data.shift_y=p['shift']
    for prop in ('lens','shift_x','shift_y'):
        cam.data.keyframe_insert(data_path=prop,frame=frame)
for mark,t in [('London',-2.43),('September',0),('Approach',3.12),('Bridge',5.39),('Open river',6.35)]:
    scene.timeline_markers.new(mark,frame=round((t+motion['lead'])*motion['fps'])+1)
scene.frame_set(94)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(assets / 'Tower-Bridge.blend'))
print('Thames study',len(scene.objects),'objects',len({m for ob in scene.objects for m in getattr(ob.data,'materials',[])}),'materials',
      sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH'),'base triangles')
if '--proof' in sys.argv:
    for i,t in enumerate([-2,-1.6,-1,0,.8,1.6,2.5,3.25,3.97,4.6,4.96,5.28,5.39,5.77,6.35,7.55]):
        scene.frame_set(round((t+motion['lead'])*motion['fps'])+1)
        scene.render.filepath = str(qa / ('frame-%02d.png' % i))
        assert 'FINISHED' in bpy.ops.render.render(write_still=True)
