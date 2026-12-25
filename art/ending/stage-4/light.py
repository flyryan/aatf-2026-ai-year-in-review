"""What the light of the bursts reaches: blender -b --factory-startup -P light.py -- OUT wide|tall [across high [pose [soft]]]
One white sun, no second bounce. Each picture lets one group throw its shadow: nobody, the window with
its wall, the things on the desk, he at the window (or the pose named, or as he is at a second of the film). shadows.py makes the maps out of them."""
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,bpy
from mathutils import Matrix,Vector
import blend,poses,room as R
ROOM=(-760,-350,2320,1305)              # part of the painting on the map of the room
PAGE={'wide':(-760,-90,1570,611),'tall':(-460,-80,950,720)}   # and of the page with last year's leaf open on its left, in the page's own units
def main(out,shape,across,high,pose='window',soft=R.room['burst']['soft']):
    s=blend.Stage(shape,town=False);s.pose(poses.named(pose,shape));s.lever(poses.lever(float(pose) if pose[0].isdigit() else poses.CUES['close'],shape));s.show(dots=0,word=False);s.open(True,True);c=s.scene;c.render.engine='CYCLES'
    q=bpy.context.preferences.addons['cycles'].preferences
    for kind in('OPTIX','CUDA'):
        try:
            q.compute_device_type=kind;q.get_devices()
            for d in q.devices:d.use=d.type==kind
            c.cycles.device='GPU';break
        except TypeError:continue
    c.cycles.samples=128;c.cycles.use_adaptive_sampling=False;c.cycles.use_denoising=False;c.cycles.max_bounces=0;c.view_settings.view_transform='Raw';m=c.render.image_settings;m.file_format='PNG';m.color_mode='BW';m.color_depth='16'
    w=c.world.node_tree
    if w:next(k for k in w.nodes if k.type=='BACKGROUND').inputs[1].default_value=0
    else:c.world.color=(0,0,0)
    n=s.plain.node_tree;d=next(k for k in n.nodes if k.type=='BSDF_DIFFUSE');[n.links.remove(l) for l in list(d.inputs[0].links)];d.inputs[0].default_value=(1,1,1,1)
    sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));c.collection.objects.link(sun);sun.data.energy=math.pi;sun.data.angle=math.radians(2*float(soft));sun.matrix_world=Vector(-R.sky(across,high)).to_track_quat('-Z','Y').to_matrix().to_4x4()
    O={g:list(s.groups[g].objects) for g in('Room','Things','Pad','Skunky')};window=[o for o in O['Room'] if o.name.startswith(('wall','window'))]
    ground=[o for o in O['Room'] if o.name.startswith(('desk','floor','wall'))]+[o for o in O['Pad'] if o.name!='pencil lying'];every=[o for g in O.values() for o in g]
    def take(name,casts,sees,view):
        for o in every:o.visible_shadow=o in casts;o.visible_camera=o in sees
        if view=='room':
            s.size(2720,1530);s.one(*ROOM)
        else:
            x,y,a,b=PAGE[shape];p,ex,ey=R.page(shape);k=np.linalg.norm(ex);s.size(a*2,b*2);d=s.cam.data;d.type='ORTHO';d.ortho_scale=max(a,b)*k;d.shift_x=d.shift_y=0
            M=np.eye(4);M[:3,0],M[:3,1],M[:3,2]=ex/k,-ey/k,R.up;M[:3,3]=R.on_page(shape,x+a/2,y+b/2,2.);s.cam.matrix_world=Matrix(M.tolist())
        s.shot(f'{out}/{shape}-{view}-{name}.png')
    for view in('room','page') if shape=='wide' else('page',):
        for name,casts in(('open',[]),('window',window),('things',O['Things']+[o for o in O['Pad'] if o.name=='pencil lying']),('him',O['Skunky'])):take(name,casts,ground,view)
    if shape=='wide':
        take('all',every,every,'room')
    print('LIGHT',shape,across,high)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];b=R.room['burst'];main(a[0],a[1],*(map(float,a[2:4]) if len(a)>3 else (b['across'],b['high'])),*a[4:6])
