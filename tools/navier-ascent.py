"""Blender camera test. First run node --experimental-strip-types tools/navier-prep.mjs.
Run this script in a fresh Blender background process. Pass -- movie for every frame.
The two scenes are the view from the pool and the same flight seen from overhead.
"""
import json
from math import atan2, sin, cos, pi, sqrt
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("This study requires a fresh background session.")

root = Path(__file__).resolve().parents[1]
folder = root / 'working/september/blender'
out = root / 'working/qa/september/rig'
out.mkdir(parents=True, exist_ok=True)
data = json.loads((folder / 'ascent.json').read_text())
scene = bpy.context.scene
scene.name = 'ThroughThePool'
for ob in list(scene.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
for col in list(bpy.data.collections):
    bpy.data.collections.remove(col)
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.resolution_percentage = 100
scene.render.resolution_x, scene.render.resolution_y = 768, 432
scene.render.fps = data['fps']
scene.frame_start, scene.frame_end = 1, len(data['sweep'])
scene.view_settings.view_transform = 'Standard'
scene.world.color = (.008,.025,.05)
scene.view_settings.exposure = .68
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
style = scene.display.shading
style.light = 'STUDIO'
style.color_type = 'MATERIAL'
style.background_type = 'WORLD'
style.show_object_outline = False
style.show_cavity = True
style.cavity_type = 'WORLD'
scale = 4.5

def group(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col

def link(col, name, obj_data):
    ob = bpy.data.objects.new(name,obj_data)
    col.objects.link(ob)
    return ob

def pos(v):
    return scale * Vector((v[0],-v[2],v[1]))

def mat(name, color):
    m = bpy.data.materials.new('M_'+name)
    m.diffuse_color = (*color,1)
    m.roughness = .35
    return m

building, host, track = group('Gallery'),group('Poolside'),group('Cameras')
brass = mat('Brass',(.56,.243,.053))
steel = mat('DarkSteel',(.07,.09,.15))
water = mat('Water',(.026,.256,.34))
shine = mat('Wake',(.124,.777,.776))
cream = mat('Ivory',(.91,.81,.63))
ink = mat('Fur',(.026,.022,.025))
silk = mat('Scarf',(.65,.042,.013))
def tubes(name, lines, radius, material, group=building):
    c = bpy.data.curves.new(name,'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = radius * scale
    c.bevel_resolution = 1
    c.resolution_u = 1
    c.use_fill_caps = True
    for line in lines:
        spline = c.splines.new('POLY')
        spline.points.add(len(line)-1)
        spline.points.foreach_set('co',[v for p in line for v in (*pos(p),1)])
    c.materials.append(material)
    return link(group,name,c)

def ring(r,h):
    return [(r*cos(pi*i/128),h,r*sin(pi*i/128)) for i in range(257)]

def made_mesh(label, parts, materials, group, origin=(0,0,0)):
    geo = bpy.data.meshes.new(label)
    parts.normal_update()
    parts.to_mesh(geo)
    parts.free()
    for m in materials:
        geo.materials.append(m)
    for poly in geo.polygons:
        poly.use_smooth = True
    ob = link(group,label,geo)
    ob.location = pos(origin)
    return ob

def orb(bm,p,r,mt,rot=0.):
    # A closed ellipsoid, already oriented, with identity object transforms.
    m = Matrix.Translation(pos(p)) @ Matrix.Rotation(rot,4,'X')
    m @= Matrix.Diagonal((r[0]*scale,r[2]*scale,r[1]*scale,1))
    verts = bmesh.ops.create_uvsphere(bm,u_segments=22,v_segments=14,radius=1,matrix=m)['verts']
    for v in verts:
        for f in v.link_faces:
            f.material_index = mt

rail = [(p['x'],p['y'],p['z']) for p in data['rail']]
tubes('Rail',[rail+[rail[0]]],.009,brass)
tubes('Posts',[[(x,0,z),(x,h,z)] for x,h,z in rail[6::12]],.005,brass)
tubes('Profile',[ring(1,0),ring(1.11,-.005)],.011,brass)
tubes('Deck',[ring(1.16+k*.1,-.059) for k in range(29)],.051,steel)
tubes('Water',[ring(.993-k*.023,-.015) for k in range(44)],.013,water)
tubes('Pool centre',[ring(d,.001) for d in (.027,.058,.114,.21,.4,.65,.925)],.0025,shine)
tubes('Underwater',[ring(1,-d*.23) for d in range(23)],.008,shine)
R,H,S = data['wall'],data['apex'],data['slope']
angles = [pi*j/12 for j in range(24)]
tubes('Roof', [[(R*cos(a),0,R*sin(a)),(R*cos(a),H-S*R,R*sin(a)),(0,H,0)]
                for a in angles], .015, steel)
tubes('Windows',[ring(R,i*(H-S*R)/5) for i in range(6)] +
      [ring(r,H-S*r) for r in (.23,.86,1.38,2.5,3.1)],.009,brass)

# A three-dimensional stand-in to check the viewing angle and hand contact.
p = data['paw']
d = sqrt(p['x']**2+p['z']**2)
nx,nz = p['x']/d,p['z']/d
angle = atan2(nx,nz)+.65
tx,tz = sin(angle), cos(angle)
# Local +z points out of the pool. Feet are planted behind both paws.
center = (p['x']+.13*tx,0,p['z']+.13*tz)
bm = bmesh.new()
def part(x,y,z,a,b,c,mt):
    # Face across the pool. Both hands stay on the tangent of the railing.
    X,Z = tz*x+tx*z,tz*z-tx*x
    if y<.201 and z<.08:
        X,Z = nz*x+nx*z,nz*z-nx*x
    if y>.267 and z<.146:
        tip = .33
        Y = .33+cos(tip)*(y-.33)+sin(tip)*(z-.09)
        z = .09+cos(tip)*(z-.09)-sin(tip)*(y-.33)
        X,Z,y = tz*x+tx*z,tz*z-tx*x,Y
    orb(bm,(X-.13*tx,y,Z-.13*tz),(a,b,c),mt)

part(0,.158,.131,.082,.121,.073,0)
part(0,.157,.083,.067,.095,.041,1)
part(0,.256,.103,.095,.035,.086,2)
part(0,.329,.093,.105,.097,.096,0)
part(0,.364,.083,.052,.071,.095,1)
part(0,.311,.006,.09,.051,.048,1)
part(0,.307,-.043,.024,.013,.016,0)
for i in (-1,1):
    part(i*.083,.383,.101,.033,.039,.03,0)
    part(i*.044,.346,.025,.038,.047,.033,1)
    part(i*.042,.342,-.008,.012,.021,.009,0)
    part(i*.04,.347,-.017,.004,.005,.003,1)
    part(i*.05,.062,.137,.032,.059,.033,0)
    part(i*.051,.019,.105,.037,.019,.055,0)
    part(i*.077,.214,.105,.026,.041,.036,0)
    upper = Vector((tz*i*.077-tx*.025,.214,-tx*i*.077-tz*.025))
    wrist = Vector((nz*i*.068-tx*.13,p['y']+.006,-nx*i*.068-tz*.13))
    for j in range(1,8):
        pt = upper.lerp(wrist,j/8)
        pt.y -= .009*sin(j*pi/8)
        orb(bm,pt,(.021,.022,.023),0)
    part(i*.068,p['y']+.006,0,.032,.023,.026,0)
for j in range(10):
    a = j*pi/12
    size = .029+.05*sin(a)
    part(.065+.068*sin(a),.227-.124*cos(a),.173+.161*sin(a),size,size*1.22,size,0)
    part(.067+.077*sin(a),.231-.124*cos(a),.175+.202*sin(a),size*.71,size*1.21,size*.61,1)
model = made_mesh('SK_Witness',bm,[ink,cream,silk],host,center)
cam = link(track,'CAM_ThroughPool',bpy.data.cameras.new('Lens'))
cam.data.sensor_fit = 'VERTICAL'
cam.data.sensor_height = 24
cam.data.clip_start = .003
cam.rotation_mode = 'QUATERNION'
scene.camera = cam
last = None
for frame, shot in enumerate(data['sweep'],1):
    fwd = pos(shot['forward']).normalized()
    up = pos(shot['up']).normalized()
    q = Matrix((fwd.cross(up),up,-fwd)).transposed().to_quaternion()
    if last and q.dot(last)<0:
        q.negate()
    last = q
    cam.rotation_quaternion = q
    cam.location = pos(shot['eye'])
    cam.data.lens = shot['f']*24/data['h']
    cam.data.shift_x = (data['w']*.5-shot['u'])/data['h']
    cam.data.shift_y = (shot['v']-data['h']*.5)/data['h']
    for prop in ('location','rotation_quaternion'):
        cam.keyframe_insert(data_path=prop,frame=frame)
    for prop in ('lens','shift_x','shift_y'):
        cam.data.keyframe_insert(data_path=prop,frame=frame)

# A separate overhead view with the trajectory and the moving optical axis.
plan = scene.copy()
plan.name = 'Overhead'
bpy.context.window.scene = plan
plan.frame_set(1)
plan.display.shading.light = 'FLAT'
plan.render.resolution_x,plan.render.resolution_y = 512,512
guides = bpy.data.collections.new('Path')
plan.collection.children.link(guides)
# Exclude the outer structure in this view only.
plan.collection.children.unlink(building)
base = bpy.data.collections.new('Plan')
plan.collection.children.link(base)
for ob in building.objects:
    if ob.name not in ['Roof','Windows','Deck','Underwater']:
        base.objects.link(ob)
eyes = [s['eye'] for s in data['sweep']]
tubes('Travel',[[(x,.56,z) for x,y,z in eyes if y>=0]],.014,shine,guides)
tubes('Up',[[(-.065,.58,0),(.065,.58,0)],[(0,.58,-.065),(0,.58,.065)]],.015,cream,guides)
top = link(guides,'CAM_Overhead',bpy.data.cameras.new('Top'))
top.location = pos((-.5,6,1.2))
top.data.type = 'ORTHO'
top.data.ortho_scale = 5.12*scale
plan.camera = top
marker = tubes('Direction',[[(0,0,0),(0,0,-.64)],[(-.105,0,-.51),(0,0,-.64),(.105,0,-.51)]],.016,silk,guides)
for frame,(x,y,z) in enumerate(eyes,1):
    a,b,c = data['sweep'][frame-1]['forward']
    marker.location = pos((x,.59,z))
    marker.rotation_euler.z = -atan2(a,-c)
    for prop in ('location','rotation_euler'):
        marker.keyframe_insert(data_path=prop,frame=frame)

bpy.context.window.scene = scene
for s in [scene,plan]:
    s.frame_set(24)
for place,start in [('Surface',data['surfaceTime']),('Clear rail',31.6),('Wide',data['settled'])]:
    scene.timeline_markers.new(place,frame=round((start-data['first'])*data['fps'])+1)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Ascent.blend'))
frames = range(1,scene.frame_end+1) if 'movie' in sys.argv else [10,15,19,22,27,33,39,46,52,57,61,66,71,76,83,90,98,106]
for s in [scene,plan]:
    bpy.context.window.scene = s
    for f in frames:
        s.frame_set(f)
        s.render.filepath = str(out/(s.name+'-%03d.png'%f))
        assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=s.name)
