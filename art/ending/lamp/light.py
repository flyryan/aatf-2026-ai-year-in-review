"""The light study of the pressed word, for the film about the film: blender -b --factory-startup -P light.py -- FIELD OUT wide|tall STEPS [WIDTH] [proof]
The page is the one of art/ending/stage-4/imprint (page.py, paper.py): the same paper, the same dents of .06 mm. New is the
light: one lamp, 29 cm from the word, comes down from the height of his lamp to the height of the firework, STEPS pictures long.
Seen from above, so the film can lay each picture on its page. OUT/light-wide.npy: the light alone on white paper, 1 beside the
word. With 'proof' also the finished picture, with the film's page as the colour of the paper, at three heights."""
import sys,os,json,math
import numpy as np,bpy
from mathutils import Vector
field,out,shape,steps=sys.argv[sys.argv.index('--')+1:][:4];rest=sys.argv[sys.argv.index('--')+5:];steps=int(steps);WIDE=int(rest[0]) if rest else 1600;proof='proof' in rest
FINE=.08e-3;PW,PH,WIDTH={'wide':(710,431,.25),'tall':(410,560,.17)}[shape];U=WIDTH/PW;TOP={'wide':60,'tall':61}[shape];DEPTH=.06e-3;DEEPEST=.45
J=json.load(open(f'{field}/field.json'))[shape];S=json.load(open(f'{out}/sheet-{shape}.json'))
# paper.py, with its seeds: the same sheet of paper.
seed=0 if shape=='wide' else 1;nx,ny=int(PW*U/FINE)+1,int(PH*U/FINE)+1
def band(low,high,rms,s):
    n=np.random.default_rng(s).standard_normal((ny,nx)).astype(np.float32);f=np.hypot(np.fft.fftfreq(ny,FINE)[:,None],np.fft.rfftfreq(nx,FINE)[None]);g=np.exp(-(f*low/1.2)**4)*(1-np.exp(-(f*high/1.2)**4))
    h=np.fft.irfft2(np.fft.rfft2(n)*g,(ny,nx));return (h*(rms/h.std())).astype(np.float32)
paper=band(.25e-3,1e-3,1.2e-6,7+seed)+band(2e-3,6e-3,3e-6,17+seed)+band(45e-3,110e-3,40e-6,27+seed)
v=np.fromfile(f'{field}/word-{shape}.f32',np.float32).reshape(J['h'],J['w']);b=J['box'];q=J['texels']
def cubic(a,at,axis):
    """Catmull-Rom along one axis, nothing outside."""
    i=np.floor(at).astype(int);t=(at-i).astype(np.float32);n=a.shape[axis];w=[((-t+2)*t-1)*t/2,((3*t-5)*t*t+2)/2,((-3*t+4)*t+1)*t/2,(t-1)*t*t/2];o=0
    for k in range(4):
        j=i+k-1;ok=(j>=0)&(j<n);x=np.take(a,np.clip(j,0,n-1),axis)*0+np.take(a,np.clip(j,0,n-1),axis);m=(w[k]*ok).astype(np.float32);o=o+x*(m[:,None] if axis==0 else m[None])
    return o
X=np.linspace(0,PW,nx);Y=np.linspace(0,PH,ny);word=cubic(cubic(v,(Y-b['y'])*q-.5,0),(X-b['x'])*q-.5,1)/DEEPEST
bpy.ops.wm.read_factory_settings(use_empty=True);c=bpy.context.scene;c.render.engine='CYCLES';pr=bpy.context.preferences.addons['cycles'].preferences
for kind in('OPTIX','CUDA'):
    try:
        pr.compute_device_type=kind;pr.get_devices()
        for d in pr.devices:d.use=d.type==kind
        c.cycles.device='GPU';break
    except TypeError:continue
def add(name,P,Q,mat,uv=None):
    P=np.asarray(P,np.float32);Q=np.asarray(Q,np.int32);m=bpy.data.meshes.new(name);m.vertices.add(len(P));m.loops.add(Q.size);m.polygons.add(len(Q));m.vertices.foreach_set('co',P.ravel());m.loops.foreach_set('vertex_index',Q.ravel());m.polygons.foreach_set('loop_start',np.arange(0,Q.size,4,dtype=np.int32));m.polygons.foreach_set('use_smooth',np.ones(len(Q),bool));m.materials.append(mat);m.update();m.validate()
    o=bpy.data.objects.new(name,m);c.collection.objects.link(o);return o
# Matt paper, white; and the film's page as its colour.
m=bpy.data.materials.new('paper');t=m.node_tree;t.nodes.clear();N=lambda k:t.nodes.new(k);O=N('ShaderNodeOutputMaterial');D=N('ShaderNodeBsdfDiffuse');D.inputs[0].default_value=(1,1,1,1);D.inputs[1].default_value=0;t.links.new(D.outputs[0],O.inputs[0])
G=N('ShaderNodeNewGeometry');M=N('ShaderNodeMapping');I=N('ShaderNodeTexImage');I.image=bpy.data.images.load(os.path.abspath(f'{out}/sheet-{shape}.png'));I.interpolation='Cubic';I.extension='EXTEND'
M.vector_type='POINT';M.inputs['Scale'].default_value=(1/(S['w']*U),1/(S['h']*U),1);M.inputs['Location'].default_value=(12/S['w'],1-12/S['h'],0);t.links.new(G.outputs['Position'],M.inputs[0]);t.links.new(M.outputs[0],I.inputs[0])
xx,yy=np.meshgrid(X*U,-Y*U);P=np.stack([xx,yy,paper-word*DEPTH],-1).reshape(-1,3);i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel();add('page',P,np.stack([i+nx,i+nx+1,i+1,i],1),m)
x0,x1,y0,y1=-14*U,(S['w']-10)*U,14*U,-(S['h']-10)*U;low=-.4e-3;add('under it',[(x0,y1,low),(x1,y1,low),(x1,y0,low),(x0,y0,low)],[(0,1,2,3)],m)
# The lamp: its place as in the hall (src/ending/lamp/index.ts), in the measure of the page.
place=json.load(open(f'{out}/place.json'))[shape];W=np.array(place['word'],float);u=np.array(place['to'],float);u/=np.hypot(*u);R=place['far'];reach=place['reach']
L=bpy.data.lights.new('lamp','POINT');L.energy=100;L.shadow_soft_size=.006;o=bpy.data.objects.new('lamp',L);c.collection.objects.link(o)
L.use_nodes=True;n=L.node_tree;n.nodes.clear();E=n.nodes.new('ShaderNodeEmission');F=n.nodes.new('ShaderNodeLightFalloff');A=n.nodes.new('ShaderNodeLightPath');K=n.nodes.new('ShaderNodeOutputLight')
def calc(op,a,b=None,cc=None):
    k=n.nodes.new('ShaderNodeMath');k.operation=op
    for i,v in enumerate((a,b,cc)):
        if v is None:continue
        if isinstance(v,(int,float)):k.inputs[i].default_value=v
        else:n.links.new(v,k.inputs[i])
    return k.outputs[0]
# The hall's lamps do not fade with the plain square: 1/(1+r2/reach2) squared (pages.ts).
r2=calc('MULTIPLY',A.outputs['Ray Length'],A.outputs['Ray Length']);f=calc('ADD',calc('DIVIDE',r2,(reach*U)**2),1.);f=calc('DIVIDE',1.,calc('MULTIPLY',f,f));F.inputs['Strength'].default_value=1;n.links.new(calc('MULTIPLY',F.outputs['Constant'],f),E.inputs['Strength']);n.links.new(E.outputs[0],K.inputs[0])
cam=bpy.data.objects.new('camera',bpy.data.cameras.new('camera'));c.collection.objects.link(cam);c.camera=cam;cam.data.type='ORTHO';cam.data.clip_start=.01;cam.data.clip_end=5
w,h=WIDE,round(WIDE*S['h']/S['w']);cam.data.sensor_fit='HORIZONTAL';cam.data.ortho_scale=S['w']*U;cam.location=((S['w']/2-12)*U,-(S['h']/2-12)*U,1.)
r=c.render;r.resolution_x,r.resolution_y,r.resolution_percentage=w,h,100;r.film_transparent=False;c.view_settings.view_transform='Raw';r.dither_intensity=0;g=r.image_settings;g.file_format='OPEN_EXR';g.color_mode='RGB';g.color_depth='32';r.use_persistent_data=True
y=c.cycles;y.use_adaptive_sampling=False;y.use_denoising=False;y.max_bounces=0;y.samples=512;y.filter_width=1.2
wo=bpy.data.worlds.new('dark');c.world=wo;wo.color=(0,0,0)
wo.use_nodes=True;wo.node_tree.nodes.clear();bg=wo.node_tree.nodes.new('ShaderNodeBackground');bg.inputs[0].default_value=(0,0,0,1);bg.inputs[1].default_value=0;wo.node_tree.links.new(bg.outputs[0],wo.node_tree.nodes.new('ShaderNodeOutputWorld').inputs[0])
def shot():
    p=os.path.abspath(f'{out}/raw-{shape}.exr');r.filepath=p;bpy.ops.render.render(write_still=True);z=bpy.data.images.load(p,check_existing=False);a=np.array(z.pixels[:],np.float32).reshape(z.size[1],z.size[0],-1)[::-1,:,:3].copy();bpy.data.images.remove(z);os.remove(p);return a
px=np.meshgrid((np.arange(w)+.5)*S['w']/w-12,(np.arange(h)+.5)*S['h']/h-12);near=(np.hypot(px[0]-W[0],px[1]-W[1])<PW*.10);on=(px[0]>10)&(px[0]<PW-10)&(px[1]>10)&(px[1]<PH-10)
def even(a):
    k=math.radians(a);z=R*math.sin(k);r2=(px[0]-W[0]-u[0]*R*math.cos(k))**2+(px[1]-W[1]-u[1]*R*math.cos(k))**2+z*z;return z/np.sqrt(r2)/(1+r2/reach**2)**2
def lamp(a):
    k=math.radians(a);p=W+u*R*math.cos(k);o.location=(p[0]*U,-p[1]*U,R*math.sin(k)*U);o.rotation_euler=(0,0,0)
cot=lambda a:1/math.tan(math.radians(a))
angles=np.array([math.degrees(math.atan(1/c)) for c in np.linspace(cot(12),cot(TOP),steps)]);all_=[];norm=[]
for a in angles:
    lamp(float(a));v=shot()@np.array([.2126,.7152,.0722],np.float32)/even(float(a));k=float(np.median(v[near]));norm.append(k);all_.append((v/k).astype(np.float16));print('LIGHT',shape,'%.2f'%a,'beside the word %.4g'%k,'from %.2f to %.2f'%tuple(np.percentile(v[on]/k,[.2,99.8])),flush=True)
np.save(f'{out}/light-{shape}.npy',np.stack(all_));json.dump(dict(angles=angles.tolist(),norm=norm,w=w,h=h),open(f'{out}/light-{shape}.json','w'))
if proof:
    t.links.new(I.outputs[0],D.inputs[0])
    for a in (13.4,24,43):
        lamp(a);v=shot()/norm[0];np.save(f'{out}/proof-{shape}-{a}.npy',v.astype(np.float16));print('PROOF',shape,a,flush=True)
