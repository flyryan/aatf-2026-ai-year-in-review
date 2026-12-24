"""Light and shadow of the room, in Blender:
   blender -b --factory-startup --python-exit-code 1 -P art/ending/dawn/bake.py -- OUT_FOLDER [options]
     --steps N             the sun in N even steps of its way, see sun() in model.py
     --sun A,H[;A,H...]    or these directions
     --box X,Y,W,H         the part of the picture in units     --scale 1   pixels for a unit
     --samples 64
     --layers all,behind,things   everything / only wall, desk and floor, on which all things
                           still throw their shadows / only the things
     --window 0            no window and no wall around it;  --shadows 0   nothing throws a shadow
     --upright 1           him as he sits in the upright painting
     --fill 1              instead: the light that is not sun. bounce.png, what the sunlit desk and
                           walls give to all the rest, and sky.png, the blue of the windows
   Writes OUT_FOLDER/<layer>-<number>.png, 16 bit: how much sun arrives there. 1 is sun straight on."""
import bpy,sys,os,math,json
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import model
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];get=lambda n,d:args[args.index('--'+n)+1] if '--'+n in args else d
out=os.path.abspath(args[0]);os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
white=bpy.data.materials.new('white');b=next(n for n in white.node_tree.nodes if n.type=='BSDF_PRINCIPLED') if white.node_tree else None
t=white.node_tree;t.nodes.clear();d=t.nodes.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(1,1,1,1);o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(d.outputs[0],o.inputs[0])
def put(name,v,q,smooth):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,k)) for k in q]);m.validate();m.materials.append(white)
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    ob=bpy.data.objects.new(name,m);scene.collection.objects.link(ob);return ob
leave=get('without','').split(',') if get('without','') else []
behind,things=[],[];upright=get('upright','')=='1'
for n,(v,q,s) in model.parts(upright).items():
    if any(n.startswith(x) for x in leave):continue
    (behind if n in('wall','side','desk','floor') else things).append(put(n,v,q,s))
frame=[put(n,v,q,False) for n,(v,q) in model.window(upright).items()] if get('window','1')=='1' else []
for ob in frame:ob.visible_camera=bool(get('fill',''))
X,Y,W,H=map(float,get('box','-260,-129.7,1440,810').split(','));k=float(get('scale','1'))
r=scene.render;r.resolution_x,r.resolution_y=round(W*k),round(H*k);r.resolution_percentage=100
c=bpy.data.cameras.new('eye');co=bpy.data.objects.new('eye',c);scene.collection.objects.link(co);scene.camera=co
big=max(W,H);c.sensor_width=36;c.sensor_fit='AUTO';c.lens=model.f/big*36;c.clip_start=.01
c.shift_x=(X+W/2-model.cx)/big;c.shift_y=(model.horizon-(Y+H/2))/big
co.location=Vector(model.eye);co.rotation_euler=Vector(model.ahead).to_track_quat('-Z','Y').to_euler()
sun=bpy.data.lights.new('sun','SUN');sun.energy=math.pi;sun.angle=math.radians(float(get('soft',model.room['sun']['wide'])));sun.use_shadow=get('shadows','1')=='1';so=bpy.data.objects.new('sun',sun);scene.collection.objects.link(so)
w=bpy.data.worlds.new('dark');scene.world=w;w.color=(0,0,0)
if w.node_tree:
    for n in w.node_tree.nodes:
        if n.type=='BACKGROUND':n.inputs[1].default_value=0
r.engine='CYCLES';y=scene.cycles;y.samples=int(get('samples','64'));y.use_denoising=False;y.max_bounces=0;y.use_adaptive_sampling=False;y.seed=1;y.pixel_filter_type='BLACKMAN_HARRIS'
try:
    p=bpy.context.preferences.addons['cycles'].preferences
    for kind in('OPTIX','CUDA','METAL'):
        try:p.compute_device_type=kind;p.get_devices()
        except TypeError:continue
        on=[g for g in p.devices if g.type==kind]
        if on:
            for g in p.devices:g.use=g.type==kind
            y.device='GPU';break
except Exception as e:print('CPU:',e)
r.film_transparent=True;scene.view_settings.view_transform='Raw';r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='16'
def shot(name):r.filepath=out+'/'+name;bpy.ops.render.render(write_still=True)
def see(layer):
    for ob in frame+behind:ob.is_holdout=layer=='things'
    for ob in things:ob.visible_camera=layer!='behind'
if get('fill',''):
    # The same room with its colours, as far as light goes: wood, wall, fur, housing.
    tint={'window':.55,'wall':.55,'side':.55,'floor':.35,'desk':.45,'him':.25,'keys':.7,'lamp':.4,'monitor':.3,'glass':.03}
    for ob in frame+behind+things:
        k=next(v for n,v in tint.items() if ob.name.startswith(n));m=white.copy()
        next(x for x in m.node_tree.nodes if x.type=='BSDF_DIFFUSE').inputs[0].default_value=(k,k,k,1);ob.data.materials[0]=m
    y.use_denoising=True;sun.energy=math.pi*1.2;so.rotation_euler=Vector(model.towards(*model.sun(1))).to_track_quat('-Z','Y').to_euler()
    def both(name):
        for layer in('behind','things'):see(layer);shot(name+'-'+layer)
    for name,b in(('bounce',5),('direct',0)):y.max_bounces=y.diffuse_bounces=b;both(name)
    sun.energy=0;y.max_bounces=y.diffuse_bounces=5;w=model.room['windows']
    for one in w['each']:
        a=bpy.data.lights.new('sky','AREA');a.shape='RECTANGLE';a.size=one['to']-one['from'];a.size_y=w['top']-w['sill'];a.energy=26*a.size*a.size_y
        ao=bpy.data.objects.new('sky',a);scene.collection.objects.link(ao);ao.location=((one['to']+one['from'])/2,w['deep']+.01,(w['top']+w['sill'])/2);ao.visible_camera=False;ao.rotation_euler=Vector((0,-1,0)).to_track_quat('-Z','Z').to_euler()
    both('sky');sys.exit()
n=int(get('steps','2'))
for i,(a,h) in enumerate([map(float,s.split(',')) for s in get('sun','').split(';')] if get('sun','') else [model.sun(i/(n-1)) for i in range(n)]):
    so.rotation_euler=Vector(model.towards(a,h)).to_track_quat('-Z','Y').to_euler()
    for layer in get('layers','all').split(','):
        see(layer);shot('%s-%02d.png'%(layer,i))
print('baked',y.device)
