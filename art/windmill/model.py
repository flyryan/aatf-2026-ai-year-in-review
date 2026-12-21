"""Editable tabletop mechanism in millimeters. From the repository root run

    blender -b --factory-startup --python-exit-code 1 -P art/windmill/model.py
    node --experimental-strip-types --test tests/windmill-model.mjs
    node prototypes/windmill/preview.mjs

Use Blender 5.2 or later. The first command writes the editable assembly to
working/qa/windmill3d/Mechanism.blend and the evaluated profiles to
art/windmill/sections.json. Change dimensions here and regenerate both files.
The film and playable puzzle import the same profiles. The painted tray and
the tower stay in the film so that the March reveal and November axle match.
The browser projects only the visible sections of each solid. Mated faces
inside the clutch bearings and the sockets are retained only in the model.
"""
import json
from math import acos, atan2, cos, hypot, pi, sin, sqrt, tan, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[2]
output = root / 'working/qa/windmill3d'
output.mkdir(parents=True, exist_ok=True)
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Use a fresh --background --factory-startup session')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'

# +Y in our drawings goes down the page. Blender's +Y points away.
pitch, teeth = 90, 28
right, down = (88, 25.5), (-34, 66)
origin = (665, 269)
scale = hypot(right[0], down[0]) / pitch
rise = scale * sqrt(1 - .75**2)
base = 17

def on_tray(dx, dy):
    det = right[0]*down[1] - down[0]*right[1]
    return ((dx*down[1]-dy*down[0])*pitch/det, (dy*right[0]-dx*right[1])*pitch/det)

# The tower, red marble and final socket position are shared with other cuts.
mill = on_tray(862-origin[0], 258-origin[1])
cup = (-pitch-88, pitch)
glass = 15.159 / scale
ball_z = 13.02 / rise
lip = glass*sin(pi/8)
lip_z = ball_z - sqrt(glass**2 - lip**2)
model = dict(pitch=pitch, teeth=teeth, origin=origin, right=right, down=down,
             cup=cup, mill=mill, rise=rise, glass=glass, ballZ=ball_z)
materials, meshes, objects = {}, {}, {}
for name, rgb in dict(Brass='e8ac45', Bronze='96411c', Walnut='863d21',
                      Enamel='07545a', Lacquer='cc261b', Inlay='ffd975').items():
    mat = materials[name] = bpy.data.materials.new('M_'+name)
    mat.diffuse_color = [pow(v/255, 2.2) for v in bytes.fromhex(rgb)] + [1]

def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group

def xyz(x=0, y=0, z=0):
    return Vector((x/1000, -y/1000, z/1000))

def solid(name, path, bottom, top, bore=0):
    """Extrude an XY contour. Shared meshes keep every bearing concentric."""
    n = len(path)
    loops = [path]
    if bore:
        loops.append([(bore*x/hypot(x,y),bore*y/hypot(x,y)) for x,y in path])
    verts = [xyz(x,y,z) for loop in loops for z in (bottom,top) for x,y in loop]
    faces = []
    for i in range(n):
        j = (i+1)%n
        for k in range(len(loops)):
            faces.append([2*k*n+t for t in (i,j,j+n,i+n)])
        if bore:
            for k in range(2):
                faces.append([k*n+t for t in (i,j,j+2*n,i+2*n)])
    if not bore:
        faces += [list(range(n)), list(range(n,2*n))]
    mesh = meshes[name] = bpy.data.meshes.new('SM_'+name)
    mesh.from_pydata(verts, [], faces)
    assert not mesh.validate()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts)>4])
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh['points'] = n

def disk(name, radius, bottom, top):
    solid(name, [(radius*cos(i*tau/80),radius*sin(i*tau/80)) for i in range(80)], bottom, top)
    meshes[name]['round'] = True

def part(name, at, material='Brass', angle=0, z=0):
    mesh = meshes[name]
    obj = bpy.data.objects.new(group.name+'_'+name+'_'+str(len(group.objects)), mesh)
    group.objects.link(obj)
    obj.location = xyz(*at, base+z)
    obj.rotation_euler.z = -angle
    if not mesh.materials:
        mesh.materials.append(materials[material])
    obj.material_slots[0].link = 'OBJECT'
    obj.material_slots[0].material = materials[material]
    objects.setdefault(name, obj)
    return obj

def sphere(name, radius, segments):
    ball = meshes[name] = bpy.data.meshes.new('SM_'+name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=segments//2, radius=radius/1000)
    bm.to_mesh(ball)
    bm.free()

# 20 degree involute, relieved by 0.21 mm on each flank. Each 90 degree
# turn advances seven teeth. The opposite bank starts half a tooth later.
pressure = pi/9
pitch_radius = pitch/2
base_radius = pitch_radius*cos(pressure)
def involute(r):
    angle = acos(min(1,base_radius/r))
    return tan(angle)-angle

def crown():
    flank = []
    for r in [41.25, base_radius, 44, 46, 47.9]:
        half = pi/(2*teeth)+involute(pitch_radius)-involute(r)-.21/pitch_radius
        flank.append((r,half+.006 if r<base_radius else half))
    for i in range(teeth):
        for sign, side in [(-1,flank),(1,reversed(flank))]:
            for r, half in side:
                a = tau*i/teeth + sign*half
                yield r*cos(a),r*sin(a)

lift = model['lift'] = 3.9
solid('crown',list(crown()),-13,-9.8,12)
disk('axle',12,-base,-5.6)
disk('rim',38.5,-5.6,-2.8)
disk('deck',33.4,-2.8,-2.3)
disk('hub',12.55,-2.3,1.1)
disk('cup',17.25,-base,1.1)
for name,radius in [('seat',9),('cradle',13.1)]:
    solid(name,[(radius*cos(i*tau/64),radius*sin(i*tau/64)) for i in range(64)],1.1,lip_z,lip)
    meshes[name]['round'] = True
disk('hinge',5.35,-base,5.7)
disk('cap',4.25,8.9,9.9)
solid('sill',[(-3,-15.6),(3,-15.6),(3,15.6),(-3,15.6)],-5.5,-2.85)
solid('bar',[(-2.35,0),(2.35,0),(2.35,20),(-2.35,20)],5.7,8.9)

# The bridge leaves the turntable along its tangent. Bend only the fixed
# section. Sampling its normal keeps both lips the same distance apart.
length = mill[0]-pitch-pitch_radius
bend = mill[1]+pitch
def bridge(t, width):
    theta = atan2(2*bend*t,length)
    seam = pitch_radius-sqrt(pitch_radius**2-width**2)
    return (pitch_radius+length*t-width*sin(theta)-seam*(1-t)**2, bend*t*t+width*cos(theta))

def strip(kind, y):
    if kind == 'arm':
        return [(sqrt(12.64**2-y*y),y),(sqrt(pitch_radius**2-y*y),y)]
    if kind == 'launch':
        return [(sqrt(pitch_radius**2-y*y),y),(-cup[0]-pitch-sqrt(17.25**2-y*y),y)]
    # Trim both lips at the socket. No part of the track covers the cup.
    lo,hi = 0,1
    for _ in range(26):
        t = (lo+hi)/2
        u,v = bridge(t,y)
        if hypot(u-pitch_radius-length,v-bend)>17.25:
            lo = t
        else:
            hi = t
    return [bridge(i*t/15,y) for i in range(16)]

def channel(kind, suffix, lo, hi, bottom, top):
    # Arc ends keep both corners inside the turntable's swept diameter.
    a,b = strip(kind,lo), strip(kind,hi)
    steps = 16 if suffix=='Bed' else 6
    ends = [strip(kind,lo+(hi-lo)*i/steps) for i in range(1,steps)]
    path = a+[s[-1] for s in ends]+b[::-1]+[s[0] for s in ends[::-1]]
    solid(kind+suffix,path,bottom,top)

for kind in ('arm','launch','bridge'):
    model[kind] = strip(kind,0)
    channel(kind,'Bed',-8.65,8.65,-2.3,0)
    channel(kind,'Left',-8.65,-lip,0,lip_z)
    channel(kind,'Right',lip,8.65,0,lip_z)

def rail(kind, at, angle):
    for suffix, mat in [('Bed','Inlay'),('Left','Brass'),('Right','Brass')]:
        part(kind+suffix,at,mat,angle)

for i, turn in enumerate([3,3,3,0,2,0,3,3,3]):
    group = collection('Wheel_'+str(i))
    at = ((i%3-1)*pitch,(i//3-1)*pitch)
    part('axle',at,'Bronze')
    part('crown',at,angle=(i%2)*pi/teeth,z=(i%2)*lift)
    part('rim',at)
    part('deck',at,'Enamel' if i in (0,8) else 'Walnut')
    part('hub',at,'Bronze')
    part('seat',at)
    for n in range(3 if i==4 else 2):
        rail('arm',at,(turn+n-1)*pi/2)

group = collection('Crossing')
part('cup',cup,'Bronze')
part('cup',mill,'Enamel')
part('cradle',cup)
part('cradle',mill)
rail('launch',(-pitch,pitch),pi)
rail('bridge',(pitch,-pitch),0)
t = .30
model['gate'] = dict(point=bridge(t,0), angle=atan2(2*bend*t,length), width=20)
u,v = model['gate']['point']
part('sill',(pitch+u,v-pitch),'Bronze',model['gate']['angle'])
for i in range(2):
    delta = 20*(2*i-1)
    x,y = model['gate']['point']
    x -= delta*sin(model['gate']['angle'])
    y += delta*cos(model['gate']['angle'])
    at = (x+pitch,y-pitch)
    part('hinge',at)
    part('bar',at,'Lacquer',model['gate']['angle']+i*pi)
    part('cap',at)

# Spin a closed, hollow shell. Its front lip is struck by a spring-loaded
# hammer. The rear bracket stands clear of the full arc of the skirt.
def lathe(profile):
    rings = profile + [(2.35,55),(2.35,53),(6,52),(9,49),(10,45),
                       (10.6,39),(11.8,32),(13.8,27),(15.6,24)]
    n = 48
    verts = [xyz(r*cos(i*tau/n),r*sin(i*tau/n),z) for r,z in rings for i in range(n)]
    faces = []
    for j in range(len(rings)):
        a,b = j*n,(j+1)%len(rings)*n
        for i in range(n):
            k = (i+1)%n
            faces.append((a+i,b+i,b+k,a+k))
    shell = meshes['bell'] = bpy.data.meshes.new('SM_Bell')
    shell.from_pydata(verts,[],faces)
    assert not shell.validate()
    shell['rings'] = len(profile)
    shell['segments'] = n

lathe([(16.5,23.5),(17.2,24),(17.2,25),(16.4,25.8),(15.5,26.4),
       (14,28),(13.1,30),(12.2,33.8),(11.8,38),(11.4,43),(10.8,46.8),
       (9.5,49.5),(7.8,51.5),(5.6,52.9),(3.8,53.6),(3.65,55)])
disk('bellFoot',14.5,-base,0)
disk('joint',2.8,55,60)
# Bend the yoke out around the skirt. Its heel bolts into the plinth.
solid('bracket',[(13.6,0),(14,5.2),(29,14),(31.1,18.2),(31.1,56.3),
                 (29.7,60.3),(26.4,63.1),(22,64),(-1.5,64),(-1.5,59.5),
                 (21,59.5),(24,58),(26,55),(26,19),(24,16),(10,8),(8,5),(8,0)],
      -2.8,2.8)
for point in meshes['bracket'].vertices:
    x,y,z = point.co
    point.co = (-z,x,-y)
meshes['bracket'].update()
solid('lug',[(-2,-3.3),(13,-3.3),(13,3.3),(-2,3.3)],-2,2.6)
disk('pin',3.25,2.6,5.5)
sphere('hammer',4.7,20)
disk('lever',1.15,0,18)
orient = atan2(down[0],right[0])
strike = model['strike'] = dict(x=sqrt((17.2+4.7)**2-8**2),y=8,z=5.5,
                               reach=19,radius=4.7,rest=.3,pivot=61.75,yaw=1.03,axis=orient)
model['bells'] = [(-135.5,-45),(162,78)]
for i,at in enumerate(model['bells']):
    group = collection('Bell_'+str(i))
    def local(x,y):
        return (at[0]+x*cos(orient)-y*sin(orient),at[1]+y*cos(orient)+x*sin(orient))
    part('bellFoot',at)
    part('bracket',at,'Bronze',orient-(1-2*i)*strike['yaw'])
    part('bell',at)
    part('joint',at)
    sign = 1-2*i
    x,y = sign*strike['x'],strike['y']
    a = sign*strike['rest']
    foot = local(x,y)
    part('lug',local(x/2,y/2),'Bronze',orient+atan2(y,x))
    part('pin',foot)
    lever = part('lever',foot,'Bronze',z=strike['z'])
    lever.rotation_euler = (Matrix.Rotation(-orient,3,'Z')@Matrix.Rotation(a,3,'Y')).to_euler()
    part('hammer',local(x+sin(a)*strike['reach'],y),'Brass',z=strike['z']+cos(a)*strike['reach'])

# Keep the original glass illustration in the film. The reference sphere
# in the editable model has the same projected diameter and contact height.
group = collection('Marble')
sphere('Glass',glass,32)
part('Glass',cup,'Lacquer',z=ball_z)
camera = bpy.data.cameras.new('Tray')
camera.type, camera.ortho_scale = 'ORTHO', .46
camera.clip_start = .001
scene.camera = eye = bpy.data.objects.new('Tray',camera)
group.objects.link(eye)
eye.location = Vector((right[1]/pitch, -down[1]/pitch, .75*scale))
eye.location.xy *= rise/(.75*scale)
eye.rotation_euler = (-eye.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine = 'BLENDER_WORKBENCH'
scene.world = bpy.data.worlds.new('Studio')
scene.world.color = (.017,.026,.037)
scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.show_cavity = True
scene.display.shading.show_object_outline = True
scene.render.resolution_x, scene.render.resolution_y = 1450,1050
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type == 'VIEW_3D':
        space = area.spaces.active
        space.shading.color_type = 'MATERIAL'
        space.shading.show_cavity = True
        space.clip_start = .001
        space.region_3d.view_distance = .49
        space.region_3d.view_perspective = 'CAMERA'
bpy.context.view_layer.update()

# Export each distinct evaluated extrusion only once. Keep the two levels
# and its XY perimeter. Side faces span corresponding points on the loops.
sections = model['sections'] = {}
deps = bpy.context.evaluated_depsgraph_get()
for name, obj in objects.items():
    if name in ('Glass','hammer'):
        continue
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    coords = [p.co*1000 for p in mesh.vertices]
    if name == 'bracket':
        coords = [Vector((p.y,-p.z,-p.x)) for p in coords]
    if name == 'bell':
        rings = coords[::obj.data['segments']][:obj.data['rings']]
        model['profile'] = [[round(p.x,4),round(p.z,4)] for p in rings]
        evaluated.to_mesh_clear()
        continue
    n = obj.data['points']
    section = sections[name] = dict(bottom=round(coords[0].z,5),top=round(coords[n].z,5))
    if obj.data.get('round'):
        section['radius'] = round(coords[0].x,4)
    else:
        section['xy'] = [[round(v.x,4),round(-v.y,4)] for v in coords[:n]]
    evaluated.to_mesh_clear()

dest = root / 'art/windmill/sections.json'
dest.write_text(json.dumps(model,separators=(',',':'))+'\n')
assert bpy.ops.wm.save_as_mainfile(filepath=str(output/'Mechanism.blend'),
                                 compress=True,copy=True)=={'FINISHED'}
print('Exported',len(objects),'parts and',len(scene.objects),'objects to',dest)
