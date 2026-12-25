"""The pressed word in the lights of the room: blender -b --factory-startup -P page.py -- HEIGHTS OUT wide|tall [DEPTHS in mm]
Each light alone, white, linear: lamp, sky (through the window), air (from all round), burst, tube. OUT/wide-burst-0.06.npy"""
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import numpy as np,bpy
from mathutils import Matrix,Vector
import blend,poses,path,lamp,room as R
heights,out,shape=sys.argv[sys.argv.index('--')+1:][:3];depths=[float(x) for x in sys.argv[sys.argv.index('--')+4:]] or [0,.03,.06,.10];os.makedirs(out,exist_ok=True)
SIZE,CUT={'wide':((1920,1080),(140,450,1280,500)),'tall':((1080,1920),(0,820,1080,620))}[shape];AT=27.8   # the camera is over the page, he is at the window
s=blend.Stage(shape,town=False);c=s.scene;s.pose(poses.act(AT,shape));s.show(dots=0,word=False);s.open(True,True);s.lever(R.LEVER['off']);lamp.gpu(c)
for o in s.groups['Pad'].objects:
    if o.name.startswith('print'):o.hide_render=True
paper,word=[np.load(f'{heights}/{shape}-{n}.npy') for n in('paper','word')];ny,nx=paper.shape;W,H=R.room['pad'][shape]['size'];o,ex,ey=R.page(shape);top=R.room['pad']['thick']
X,Y=np.meshgrid(np.linspace(0,W,nx),np.linspace(0,H,ny));P=np.zeros((ny*nx,3),np.float32);P[:,:2]=(o[:2]+X.reshape(-1,1)*ex[:2]+Y.reshape(-1,1)*ey[:2])
i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].reshape(-1);Q=np.stack([i,i+nx,i+nx+1,i+1],1).astype(np.int32)
m=bpy.data.meshes.new('page');m.vertices.add(len(P));m.loops.add(Q.size);m.polygons.add(len(Q));m.loops.foreach_set('vertex_index',Q.ravel());m.polygons.foreach_set('loop_start',np.arange(0,Q.size,4,dtype=np.int32));m.polygons.foreach_set('use_smooth',np.ones(len(Q),bool));m.materials.append(s.plain)
page=bpy.data.objects.new('page',m);s.groups['Pad'].objects.link(page);page.color=(.8,.8,.8,1)
for v in bpy.data.objects['pad'].data.vertices:
    if v.co.z>top-1e-5:v.co.z=top-.0004
def world(q):
    w=c.world.node_tree;a=next((k for k in w.nodes if k.type=='BACKGROUND'),None) if w else None
    if a:a.inputs[0].default_value=(q,q,q,1);a.inputs[1].default_value=1
    else:c.world.color=(q,q,q)
def light(name,kind,place,**k):
    l=bpy.data.lights.new(name,kind);x=bpy.data.objects.new(name,l);c.collection.objects.link(x)
    for a,b in k.items():setattr(l,a,b)
    x.matrix_world=place;return x
look=lambda p,d:Matrix.Translation(Vector(p))@Vector(d).to_track_quat('-Z','Y').to_matrix().to_4x4()
G=R.room['window'];x0=R.room['wall']['x'];T=R.things();b=np.asarray(T['lamp bulb'][0]);mid=b.mean(0);g=np.asarray(T['glass'][0]);gm=g.mean(0);n=R.unit(np.cross(g[14]-g[0],g[-1]-g[0]));n=n if n@R.ahead<0 else -n;B=R.room['burst']
L=dict(lamp=light('L lamp','POINT',Matrix.Translation(Vector(mid)),shadow_soft_size=float(np.linalg.norm(b-mid,axis=1).max()),energy=9),
 sky=light('L sky','AREA',look((x0+.085,(G['from']+G['to'])/2,(G['sill']+G['top'])/2),(-1,0,0)),shape='RECTANGLE',size=G['from']-G['to'],size_y=G['top']-G['sill'],energy=9),
 burst=light('L burst','SUN',look((0,0,3),-R.sky(B['across'],B['high'])),angle=math.radians(2*B['soft']),energy=5),
 tube=light('L tube','AREA',look(gm+n*.03,n),shape='RECTANGLE',size=.24,size_y=.18,energy=1.2))
bpy.data.objects['lamp bulb'].visible_shadow=False
y=c.cycles;y.use_adaptive_sampling=False;y.use_denoising=False;y.max_bounces=4;c.render.use_persistent_data=True;c.view_settings.view_transform='Raw';f=c.render.image_settings;f.file_format='OPEN_EXR';f.color_mode='RGB';f.color_depth='32'
w,h=SIZE;k=path.camera(AT,w,h);s.lens(k,w,h);a,e,d,q=CUT;r=c.render;r.use_border=r.use_crop_to_border=True;r.border_min_x,r.border_max_x=a/w,(a+d)/w;r.border_min_y,r.border_max_y=1-(e+q)/h,1-e/h
SAMPLES=dict(lamp=4096,sky=2048,air=3072,burst=512,tube=1024)
for D in depths:
    P[:,2]=top+(paper-word*D*1e-3).ravel();m.vertices.foreach_set('co',P.ravel());m.update()
    for name in('lamp','sky','air','burst','tube'):
        for z,v in L.items():v.hide_render=z!=name
        for v in s.groups['Skunky'].objects:v.hide_render=name in('lamp','tube') or v.name.startswith('pencil')
        world(1. if name=='air' else 0.);y.samples=SAMPLES[name];F=os.path.abspath(f'{out}/raw-{shape}.exr');s.shot(F)
        z=bpy.data.images.load(F,check_existing=False);v=np.array(z.pixels[:],np.float32).reshape(z.size[1],z.size[0],-1)[::-1,:,:3]@np.array([.2126,.7152,.0722],np.float32);bpy.data.images.remove(z);os.remove(F);np.save(f'{out}/{shape}-{name}-{D:.2f}.npy',v.astype(np.float32));print('IMPRINT',shape,name,D,v.shape,'mean %.4f'%v.mean(),flush=True)
# Where every pixel of the cut lies on the page, in its own units.
inv=np.linalg.inv(np.stack([ex[:2],ey[:2]],1));Px,Py=np.meshgrid(np.arange(a,a+d)+.5,np.arange(e,e+q)+.5);ray=k['R'][0]*((Px-k['ox'])/k['f'])[...,None]-k['R'][1]*((Py-k['oy'])/k['f'])[...,None]+k['R'][2];p=k['pos']+ray*((top-k['pos'][2])/ray[...,2])[...,None]
np.save(f'{out}/{shape}-place.npy',((p[...,:2]-o[:2])@inv.T).astype(np.float32));print('PLACE',shape)
